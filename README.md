# music-core

Pitch, key signatures and note values — **the tables every music project ends up
writing out again**. Dependency-free ES modules, plus a classic-script build for
pages that cannot take one.

```js
import { toMidi, midiToVexKey, keyAlter, quartersToVex } from '@imprezio/music-core'

toMidi('C', 4, 0)              // 60
midiToVexKey(61, true)         // 'db/4'      — flats, because the key wants flats
keyAlter(-3, 'B')              // -1          — three flats: B is one of them
quartersToVex(1.5)             // { type: 'quarter', vex: 'q', dots: 1, exact: true }
```

## Why

This was not written because the code was hard. It was written because there were
**four copies of the same seven-letter table**, two of them in the same
repository, and none of them wrong yet:

| | pitch | key signature | note values |
| --- | --- | --- | --- |
| `score-reader/dash/server.mjs` | `PSTEP` | `PSHARP`, `PFLAT`, `pAlterFor` | |
| `score-reader/dash/recon-vexflow.js` | | `SHARP_KEYS`, `FLAT_KEYS`, `keyName` | `DUR` |
| `score-reader/src/keySignature.mjs` | | `SHARP_ORDER`, `FLAT_ORDER`, `keyAlter` | |
| `procmusic/.../theory.js` | `NOTE_NAMES`, `NOTE_NAMES_FLAT`, `midiName` | | |
| `procmusic/.../vexsheet.js` | `SHARP_NAMES`, `FLAT_NAMES`, `midiToKey` | `KEY_VEX`, `KS_COUNT`, `KF_COUNT`, `SHARP_PCS`, `FLAT_PCS` | `DUR_TABLE`, `beatsToVexDur` |
| `procmusic/.../bgm-synth.js` | `midiHz` | | |
| `music-app/src/data/music-data.ts` | `SEMITONE_RANGE` (45 rows, by hand), `pitchToSemitoneIndex` | | `NoteDuration` |

`score-reader/src/keySignature.mjs` was already written to stop a *fifth* copy
appearing inside that one repository, and its own header says why: "rather than a
second copy of the same seven-letter table that could drift from it." This is that
argument one level up.

**Enumeration is the thing being replaced.** procmusic's `KS_COUNT` listed twelve
key names against their sharp counts and `KF_COUNT` twelve more against flats —
twenty-four hand-written rows to say what *"the nth key round the circle has n
accidentals"* says. music-app's `SEMITONE_RANGE` was forty-five note names in a
column. Neither had a typo. Both were a place for one.

**Every table it replaces is asserted against, row by row, in `test/`.** Not
sampled — `keyAlter` is checked for all fifteen values of `fifths` × all seven
letters against score-reader's implementation, every row of `KS_COUNT`,
`KF_COUNT`, `KEY_VEX`, `SHARP_PCS`, `FLAT_PCS`, `DUR_TABLE` and `DUR` is checked,
and the generated ladder is compared against all forty-five of music-app's rows
pasted in verbatim. Deleting the originals is a checked change, not a hopeful one.

## Who uses it, and what it found on the way in

| | how it takes it | what it deleted |
| --- | --- | --- |
| `score-reader` | vendored, `vendor/music-core/` plus a byte-identity gate | `PSTEP`, `PSHARP`, `PFLAT`, `SHARP_KEYS`, `FLAT_KEYS`, `keyName`, `DUR`, and `keySignature.mjs`'s own tables |
| `procmusic` | vendored, the classic build, loaded first in `index.html` | `KEY_VEX`, `KS_COUNT`, `KF_COUNT`, `SHARP_PCS`, `FLAT_PCS`, `SHARP_NAMES`, `FLAT_NAMES`, `DUR_TABLE`, `NOTE_NAMES`, `NOTE_NAMES_FLAT`, `midiHz` |
| `music-app` | vendored, directory import; `.mjs` added to Metro and jest | `SEMITONE_RANGE` (45 rows), `pitchToSemitoneIndex` |

**Two real bugs came out with the tables**, both in procmusic, and both found by
a differential test rather than by reading the code:

- **C# major and A# minor drew a key signature they then ignored.** `KEY_VEX`
  carried both and correctly drew seven sharps; `KS_COUNT` stopped at six, so
  `buildKeyAccidentals` answered with an *empty set* — every note in the piece
  was treated as unaltered by the key and got its own printed accidental, on a
  stave whose signature already said so. Two tables that had to agree, one of
  them a row short. Derived from the circle of fifths there is no row to omit.
- **The duration search rounded up at the barline.** A tie went to the longer
  value, and durations reach that search already clamped to the room left in the
  bar — so five values on the sixteenth-grid were written *past* the barline.

Neither was reachable from this module's own tests. That is the argument for
writing a differential test in the **consumer** as well: *"is the circle of fifths
right"* and *"does this repository still get the answers it got yesterday"* are
different questions, and only the second one catches two tables that disagreed
with each other.

## What is deliberately not here

A shared module is only worth having if everything in it is genuinely the same
computation. These are not:

- **Engraving.** score-reader engraves a reading taken off a photograph, with
  diagnostic colours and its own line-breaking; procmusic engraves generated
  material. Same library, different inputs, different purposes. One renderer
  serving both would serve neither.
- **Transports.** score-reader's plays a parsed MusicXML over ragged bars whose
  durations do not always sum; procmusic's is an FL-Studio-style bar over a
  uniform metre. Both answer "which bar is it" — from different things.
- **Synthesis.** procmusic's `bgm-synth` is an offline WAV renderer ported from
  C#; score-reader's player is a sine per note in Web Audio. The one line they
  share is MIDI → Hz, and that line *is* here.

## The three vocabularies

Durations exist in three, and they are different questions rather than three
names for one thing — which is why this converts between them rather than
picking one:

| | example | who speaks it |
| --- | --- | --- |
| MusicXML `<type>` | `"quarter"`, `"16th"` | what score-reader reads and writes |
| quarters | `1`, `0.25` | the only one you can add up; what a transport counts in |
| VexFlow | `"q"` + a dot count | what an engraver is told to draw |

Before this, score-reader could not turn `1.5` into a dotted crotchet and
procmusic could not turn the word `"quarter"` into anything at all.

## Two things it does differently from the code it replaces

Both are deliberate, both are in the safe direction, and both are in `test/`:

- **A tie in `quartersToVex` breaks toward the shorter value.** 3.5 quarters is
  exactly half a beat from a dotted minim and from a semibreve. procmusic's
  search kept the first row it met and its table ran longest-first, so the tie
  went to the *semibreve* — half a beat longer than asked for, which at the end
  of a bar is a note past the barline. Coming up short leaves a visible gap;
  overrunning produces a bar that cannot be laid out.
- **`exact` is reported.** procmusic's table stopped at one dot and at a 32nd,
  both silently: a double-dotted minim came out a dotted minim and lost an eighth
  of its length with nothing said. Here the limits are arguments, and the answer
  says whether it is the value you asked for or the nearest one writeable.

## Two builds, one source

```
src/*.mjs                    the source. ES modules, no dependencies.
dist/music-core.global.js    GENERATED. The sources with the word "export"
                             removed, concatenated, wrapped in an IIFE that
                             assigns globalThis.MusicCore.
```

The bundle exists for **procmusic's dashboard, which is twenty classic scripts
loaded in order**. Adding a deferred module script to that page changes *when*
this code exists relative to the nineteen files that want it — the kind of change
that works on the machine it was written on. A classic script in the existing
order cannot.

`node build.mjs` writes it; `node build.mjs --check` fails if it is stale, and
`npm test` runs that check first. `test/global.test.mjs` then calls **every**
function in both builds over the range that matters and compares the answers —
because identical exported *names* is not identical code, and a concatenation
that dropped a line would still export the name.

## Install

On npm the package is `@imprezio/music-core`: the bare name was taken.

```sh
npm install @imprezio/music-core
```

Or copy `src/` in — it is four files and has no dependencies. That is what
score-reader does, under `vendor/music-core/`, because that project takes no npm
dependencies at all; a gate there fails if the copy drifts from this source.

```js
import * as MC from '@imprezio/music-core'          // ES module
import { keyAlter } from '@imprezio/music-core/key' // or one module at a time
```

```html
<script src="node_modules/@imprezio/music-core/dist/music-core.global.js"></script>
<script>MusicCore.midiToVexKey(61, true)</script>
```

TypeScript typings are hand-written in `types/index.d.ts` — small enough to read,
which is the point. `test/types.test.mjs` checks the **names** both ways: a
function exported by `src/` and not declared there fails, and so does a name
declared there that does not exist. That clause was planted against, by deleting
the `midiToHz` declaration, and it named it.

It does **not** check the signatures — that needs `tsc`, which is the dependency
this package does not take. A wrong type here is still only caught by a consumer.

## API

**pitch** — `LETTERS`, `LETTER_SEMITONE`, `SHARP_NAMES`, `FLAT_NAMES`, `A4_HZ`,
`A4_MIDI`, `toMidi`, `pitchClass`, `octaveOf`, `fromMidi`, `midiToName`,
`midiToVexKey`, `toVexKey`, `nameToMidi`, `midiToHz`, `hzToMidi`,
`semitoneLadder`, `ladderIndex`

**key** — `SHARP_ORDER`, `FLAT_ORDER`, `SHARP_MAJOR`, `FLAT_MAJOR`,
`SHARP_MINOR`, `FLAT_MINOR`, `keyAlter`, `alteredLetters`,
`alteredPitchClasses`, `prefersFlats`, `fifthsToKeyName`, `keyNameToFifths`,
`vexKeySignature`

**duration** — `TYPE_QUARTERS`, `TYPE_VEX`, `VEX_TYPE`, `dotFactor`,
`typeToQuarters`, `typeToVex`, `vexToQuarters`, `quartersToVex`,
`quartersToVexFloor`, `snapTo`

MIDI is scientific pitch throughout: **middle C is C4, and C4 is 60.** Both
projects this came from already agreed on that, so it is a statement of the shared
convention rather than a new choice.

**Anything it cannot read returns `null`, never a guess.** `toMidi('H', ...)`,
`nameToMidi('wat')`, `keyNameToFifths('A Hijaz')`, `typeToVex('semihemidemi')`
— all `null`. A parser that silently answers middle C, or no accidentals, is how
a wrong note gets into a score with nothing to show for it.

## Licence

MIT.
