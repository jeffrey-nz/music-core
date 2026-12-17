/* music-core — GENERATED, DO NOT EDIT.
 *
 * node build.mjs, from src/pitch.mjs, src/key.mjs, src/duration.mjs.
 * The sources with the word "export" removed, concatenated, wrapped in an IIFE.
 * Edit src/ and rebuild; an edit here is lost on the next build and is invisible
 * to test/, which tests the sources.
 *
 * For consumers that load classic scripts in order and cannot take a deferred
 * module -- procmusic's dashboard is twenty of them. Everyone else imports
 * src/index.mjs.
 */
;(function (global) {
  'use strict'

  // ── src/pitch.mjs ───────────────────────────────────────────────────
  /* pitch — letters, semitones, MIDI numbers and how a pitch is spelled.
   *
   * WHY THIS EXISTS. Four copies of this table were in this author's projects
   * before it did, and two of them were in the same repository:
   *
   *   score-reader/dash/server.mjs      PSTEP = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }
   *   procmusic/dashboard/src/js/theory.js    NOTE_NAMES, NOTE_NAMES_FLAT, midiName
   *   procmusic/dashboard/src/js/vexsheet.js  SHARP_NAMES, FLAT_NAMES, midiToKey
   *   music-app/src/data/music-data.ts        SEMITONE_RANGE, 44 hand-written rows
   *
   * None of them was wrong. That is the point: a table nobody has got wrong yet is
   * still four chances to get it wrong later, and the fourth of those is a
   * hand-written ladder of forty-four note names where a typo would look exactly
   * like music.
   *
   * MIDI IS SCIENTIFIC PITCH: middle C is C4 and C4 is 60. Both projects already
   * agreed on that ("MIDI numbers are note + octave*12 + 12 (so C4 = 60)"), so
   * this is a statement of the shared convention rather than a new choice.
   *
   * A NOTE HAS A SPELLING AND A SOUND, and they are different questions. C#4 and
   * Db4 are one MIDI number and two notes; going from a name to a number always
   * works, and going back requires being told which way to spell it. Every
   * function here that returns a name takes that choice as an argument rather than
   * picking one, because picking one silently is how a flat key ends up written in
   * sharps.
   */

  // The seven letters, and where each sits in the octave. This is the whole of
  // what "a letter" means; everything else here is arithmetic on it.
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
  const LETTER_SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

  // Pitch class to a name, spelled one way or the other.
  const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

  // Concert A. An argument everywhere it is used, because ensembles disagree
  // about it and a constant nobody can reach is a constant somebody will fork.
  const A4_HZ = 440
  const A4_MIDI = 69

  /* A letter, an octave and an alteration, as a MIDI number.
   *
   * `alter` is in SEMITONES and signed, which is MusicXML's own convention: 1 is a
   * sharp, -1 a flat, 2 a double sharp. It is not clamped, because a double flat
   * is a real thing and so, occasionally, is a triple. */
  function toMidi(step, octave, alter) {
    const s = LETTER_SEMITONE[String(step).toUpperCase()]
    if (s === undefined) return null
    return 12 * (octave + 1) + s + (alter || 0)
  }

  function pitchClass(midi) { return ((midi % 12) + 12) % 12 }

  // The octave a MIDI number is in, scientific: 60 is C4.
  function octaveOf(midi) { return Math.floor(midi / 12) - 1 }

  /* A MIDI number as a letter, an octave and an alteration.
   *
   * `flats` decides the spelling of the five black keys and nothing else — the
   * seven white ones have only one name. See keyAlter/prefersFlats in ./key.mjs
   * for deciding which way a given key signature wants. */
  function fromMidi(midi, flats) {
    const pc = pitchClass(midi)
    const name = (flats ? FLAT_NAMES : SHARP_NAMES)[pc]
    return {
      step: name[0],
      alter: name.length > 1 ? (name[1] === '#' ? 1 : -1) : 0,
      octave: octaveOf(midi),
    }
  }

  // "C#4", "Bb2", "G9". The form every one of these projects already writes.
  function midiToName(midi, flats) {
    return (flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(midi)] + octaveOf(midi)
  }

  /* "c#/4" — VexFlow's key format, which is the name lowercased with a slash.
   *
   * Kept here rather than in a VexFlow adapter because it is a spelling of a
   * pitch, not a piece of engraving: no VexFlow object is touched and the string
   * is meaningful without the library. */
  function midiToVexKey(midi, flats) {
    return (flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(midi)].toLowerCase() + '/' + octaveOf(midi)
  }

  function toVexKey(step, octave) {
    return String(step).toLowerCase() + '/' + octave
  }

  /* "C#4" / "Bb2" / "F##3" / "Ebb1" back to a MIDI number, or null.
   *
   * Null rather than a throw, and null rather than a guess: this is the function
   * that meets whatever a file or a text field contains, and a parser that
   * silently returns middle C for an unparseable name is how a wrong note gets
   * into a score with nothing to show for it. */
  function nameToMidi(name) {
    const m = /^([A-Ga-g])([#b]*)(-?\d+)$/.exec(String(name).trim())
    if (!m) return null
    const step = m[1].toUpperCase()
    let alter = 0
    for (const c of m[2]) alter += c === '#' ? 1 : -1
    return toMidi(step, parseInt(m[3], 10), alter)
  }

  // Equal temperament. a4 is an argument for the reason A4_HZ is exported: 440 is
  // a convention, not a fact, and baroque pitch is a real request.
  function midiToHz(midi, a4) {
    return (a4 || A4_HZ) * Math.pow(2, (midi - A4_MIDI) / 12)
  }

  function hzToMidi(hz, a4) {
    return A4_MIDI + 12 * Math.log2(hz / (a4 || A4_HZ))
  }

  /* EVERY SEMITONE BETWEEN TWO PITCHES, HIGHEST FIRST, each labelled with both of
   * its names where it has two: "A#5/Bb5".
   *
   * This is music-app's SEMITONE_RANGE, which was forty-four rows written out by
   * hand. Generating it is not tidiness — a ladder of note names is a thing a
   * reader's eye slides over, so a transposed row or a missing octave in it looks
   * exactly like music and would misplace every note drawn against it. Given two
   * ends, there is exactly one right answer and this computes it. */
  function semitoneLadder(lowMidi, highMidi) {
    const out = []
    for (let m = highMidi; m >= lowMidi; m--) {
      const sharp = SHARP_NAMES[pitchClass(m)] + octaveOf(m)
      const flat = FLAT_NAMES[pitchClass(m)] + octaveOf(m)
      out.push(sharp === flat ? sharp : sharp + '/' + flat)
    }
    return out
  }

  /* A lookup from every spelling in a ladder to its index in that ladder.
   *
   * Both names of a black key map to the same row, which is the property the
   * caller actually wants and the one a hand-built map is most likely to miss on
   * one entry out of forty-four. */
  function ladderIndex(ladder) {
    const m = new Map()
    ladder.forEach((entry, i) => { for (const name of entry.split('/')) m.set(name, i) })
    return m
  }


  // ── src/key.mjs ─────────────────────────────────────────────────────
  /* key — the circle of fifths, and what a key signature actually alters.
   *
   * WHY THIS EXISTS. `fifths` is what MusicXML records and what every one of these
   * projects has independently expanded into its own tables:
   *
   *   score-reader/src/keySignature.mjs       SHARP_ORDER, FLAT_ORDER, keyAlter
   *   score-reader/dash/recon-vexflow.js      SHARP_KEYS, FLAT_KEYS, keyName
   *   score-reader/dash/server.mjs            PSHARP, PFLAT, pAlterFor
   *   procmusic/.../vexsheet.js               KEY_VEX, KS_COUNT, KF_COUNT,
   *                                           SHARP_PCS, FLAT_PCS, buildKeyAccidentals
   *
   * Six tables, three of them enumerated by hand key-by-key, all of them saying
   * the same two sequences. score-reader's own keySignature.mjs was already
   * written to stop a fifth copy appearing inside that one repository, and its
   * header says why: "rather than a second copy of the same seven-letter table
   * that could drift from it." This is that argument one level up.
   *
   * ENUMERATION IS THE THING BEING REPLACED. procmusic's KS_COUNT lists twelve
   * key names against their sharp counts and KF_COUNT twelve more against flats —
   * twenty-four hand-written rows to say what "the nth key round the circle has n
   * sharps" says. A wrong row there is a wrong key signature on the page and
   * nothing to catch it. Derived, there is nothing to get wrong.
   */

  // (import satisfied by concatenation: import { LETTER_SEMITONE } from './pitch.mjs')

  /* The order accidentals are added in, which is the whole of the circle of
   * fifths as far as a key signature is concerned. Sharps go up in fifths from F;
   * flats are the same sequence backwards, which is why one list reversed is the
   * other and why they are written out separately anyway — a reader checking a
   * key signature should be able to see both without doing the reversal. */
  const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
  const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F']

  // The tonic of each major key, by fifths. Index is the number of accidentals.
  const SHARP_MAJOR = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#']
  const FLAT_MAJOR = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']
  // ...and of each minor key, which is the relative minor: three semitones below.
  const SHARP_MINOR = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#']
  const FLAT_MINOR = ['A', 'D', 'G', 'C', 'F', 'Bb', 'Eb', 'Ab']

  /* WHAT THE KEY SIGNATURE SUPPLIES FOR A GIVEN LETTER: 1, -1 or 0.
   *
   * This is the function that decides whether an accidental on the page is PRINTED
   * ink or something the key already provides, which is a question score-reader
   * asks of every notehead it reads. Note that it takes a LETTER, not a pitch: a
   * key signature alters every octave of a letter, which is exactly why it can be
   * answered without knowing which octave. */
  function keyAlter(fifths, step) {
    const f = fifths || 0
    const letter = String(step).toUpperCase()
    if (f > 0) return SHARP_ORDER.slice(0, f).includes(letter) ? 1 : 0
    if (f < 0) return FLAT_ORDER.slice(0, -f).includes(letter) ? -1 : 0
    return 0
  }

  // Which letters this key alters at all, in the order they are printed.
  function alteredLetters(fifths) {
    const f = fifths || 0
    if (f > 0) return SHARP_ORDER.slice(0, Math.min(f, 7))
    if (f < 0) return FLAT_ORDER.slice(0, Math.min(-f, 7))
    return []
  }

  /* The PITCH CLASSES a key signature alters — procmusic's buildKeyAccidentals,
   * which had them as two hand-written lists of seven numbers each.
   *
   * Those lists are correct and also opaque: SHARP_PCS ended [5, 0], which is E#
   * and B# written as F and C, and nothing beside them said so. Derived from the
   * letters and their own alteration, the wrap is arithmetic rather than a pair of
   * numbers a reader has to recognise. */
  function alteredPitchClasses(fifths) {
    const dir = (fifths || 0) > 0 ? 1 : -1
    return alteredLetters(fifths).map((L) => ((LETTER_SEMITONE[L] + dir) % 12 + 12) % 12)
  }

  /* Whether this key is written in flats. The one question a renderer has to ask
   * before spelling any black key, and the reason every function in ./pitch.mjs
   * that returns a name takes the answer as an argument.
   *
   * C major (0) answers false, which is a choice rather than a fact: a piece in C
   * has no key signature to prefer either way and its accidentals could be
   * spelled either. Sharps is the conventional default and is what all three of
   * these projects already did. */
  function prefersFlats(fifths) { return (fifths || 0) < 0 }

  // The tonic, as a name. `minor` gives the relative minor of the same signature.
  function fifthsToKeyName(fifths, minor) {
    const f = Math.max(-7, Math.min(7, fifths || 0))
    const table = f < 0
      ? (minor ? FLAT_MINOR : FLAT_MAJOR)
      : (minor ? SHARP_MINOR : SHARP_MAJOR)
    return table[Math.abs(f)]
  }

  /* A key name back to its number of accidentals, or null.
   *
   * Accepts what these projects already write: "C", "Bb", "F# Minor", "G Major",
   * "eb minor". Null for anything else rather than a guess of C, because a key
   * name this cannot read is a key nobody has told it about, and silently
   * answering "no accidentals" would print a piece in the wrong key. */
  function keyNameToFifths(name) {
    const m = /^\s*([A-Ga-g])([#b]?)\s*(major|minor|maj|min|m)?\s*$/i.exec(String(name || ''))
    if (!m) return null
    const tonic = m[1].toUpperCase() + (m[2] || '').toLowerCase()
    const q = (m[3] || '').toLowerCase()
    const minor = q === 'minor' || q === 'min' || q === 'm'
    const tables = minor
      ? [[SHARP_MINOR, 1], [FLAT_MINOR, -1]]
      : [[SHARP_MAJOR, 1], [FLAT_MAJOR, -1]]
    for (const [table, sign] of tables) {
      const i = table.indexOf(tonic)
      if (i >= 0) return i * sign
    }
    return null
  }

  /* VexFlow names a key by its tonic, which is fifthsToKeyName's answer already —
   * so this is here to be FOUND rather than to compute anything. procmusic's
   * KEY_VEX was a twenty-four row map from "G Major"/"E Minor" to "G", and every
   * row of it was this. */
  function vexKeySignature(fifths, minor) { return fifthsToKeyName(fifths, minor) }


  // ── src/duration.mjs ────────────────────────────────────────────────
  /* duration — note values, in the three vocabularies these projects speak.
   *
   * There are three, and they are genuinely different rather than three names for
   * one thing, which is why this converts between them rather than picking one:
   *
   *   MusicXML   "quarter", "16th"      what a <type> element says, and what
   *                                     score-reader reads and writes
   *   quarters   1, 0.25                the arithmetic unit; the only one you can
   *                                     add up, and the one a transport counts in
   *   VexFlow    "q" + dots             what an engraver is told to draw
   *
   * Before this:
   *   score-reader/dash/recon-vexflow.js   DUR, MusicXML type -> VexFlow code
   *   procmusic/.../vexsheet.js            DUR_TABLE + beatsToVexDur, quarters ->
   *                                        VexFlow code and a dot count
   *   music-app/src/data/music-data.ts     NoteDuration, the VexFlow codes as a
   *                                        TypeScript union
   *
   * Three tables, no two of which could answer each other's question: score-reader
   * could not turn 1.5 quarters into a dotted crotchet and procmusic could not
   * turn the word "quarter" into anything at all.
   */

  /* The MusicXML type names, longest first, and what each is worth. Powers of two
   * all the way down, so the table is a statement of the names rather than of the
   * arithmetic — but written out, because "breve" being 2 and not 0.5 is exactly
   * the kind of thing a reader should be able to check by looking. */
  const TYPE_QUARTERS = {
    breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5,
    '16th': 0.25, '32nd': 0.125, '64th': 0.0625, '128th': 0.03125,
  }

  // The same names as VexFlow's own duration codes.
  const TYPE_VEX = {
    breve: '1/2', whole: 'w', half: 'h', quarter: 'q', eighth: '8',
    '16th': '16', '32nd': '32', '64th': '64', '128th': '128',
  }

  const VEX_TYPE = Object.fromEntries(Object.entries(TYPE_VEX).map(([k, v]) => [v, k]))

  // A dot adds half of what precedes it, so n dots multiply by 2 - 2^-n.
  function dotFactor(dots) { return 2 - Math.pow(2, -(dots || 0)) }

  function typeToQuarters(type, dots) {
    const base = TYPE_QUARTERS[type]
    return base === undefined ? null : base * dotFactor(dots)
  }

  function typeToVex(type) {
    const v = TYPE_VEX[type]
    return v === undefined ? null : v
  }

  function vexToQuarters(vex, dots) {
    const type = VEX_TYPE[vex]
    return type === undefined ? null : typeToQuarters(type, dots)
  }

  /* THE NEAREST WRITEABLE NOTE VALUE to a number of quarters — procmusic's
   * beatsToVexDur, which searched a ten-row table of hand-paired
   * value/code/dot-count triples.
   *
   * Generated instead, from the types above crossed with a dot count, for the
   * reason the table was a liability rather than merely long: it stopped at one
   * dot and at a 32nd, both silently. A double-dotted minim (3.5 quarters) came
   * out as a dotted minim and lost an eighth of its length with nothing said, and
   * anything shorter than a 32nd came out as a 32nd. Here the limits are
   * arguments, so a caller that wants two dots asks for two.
   *
   * `exact` reports whether the answer is the value asked for or the closest one
   * writeable — because a caller placing a note read off a photograph, where the
   * value is a measurement, wants to know that it was rounded. */
  function quartersToVex(quarters, opts) {
    const o = opts || {}
    const maxDots = o.maxDots == null ? 1 : o.maxDots
    const types = o.types || Object.keys(TYPE_QUARTERS)
    let best = null
    for (const type of types) {
      for (let d = 0; d <= maxDots; d++) {
        const q = typeToQuarters(type, d)
        if (q == null) continue
        const err = Math.abs(quarters - q)
        //[[ A TIE BREAKS TOWARD THE SHORTER VALUE, and this is a deliberate
        //   difference from the table it replaces. 3.5 quarters is exactly half a
        //   quarter from a dotted minim and from a semibreve; procmusic search
        //   kept the first row it met and its table is ordered longest-first, so
        //   the tie went to the semibreve -- a note HALF A BEAT LONGER than asked
        //   for, which at the end of a bar is a note past the barline. Overrunning
        //   is the failure that cannot be recovered from (see quartersToVexFloor
        //   below for the same argument); coming up short leaves a visible gap.
        //   The tie is broken on the VALUES, not on the order they are met in:
        //   "<= with the types walked longest-first" held between types but not
        //   within one, where the dots count UP -- 1.25 tied a crotchet and a
        //   dotted crotchet and the dotted one, met second, won. A caller's own
        //   `types` list can come in any order too. ]]
        if (!best || err < best.err || (err === best.err && q < best.quarters)) {
          best = { type: type, vex: TYPE_VEX[type], dots: d, quarters: q, err: err }
        }
      }
    }
    if (!best) return null
    return { type: best.type, vex: best.vex, dots: best.dots, quarters: best.quarters, exact: best.err < 1e-9 }
  }

  /* THE LARGEST WRITEABLE VALUE THAT FITS INSIDE `quarters`, never one that
   * overruns it — procmusic's snapDurFloor, which exists because a note rounded UP
   * at the end of a bar is a note past the barline, and an engraver given one
   * either drops it or draws it outside the staff. Rounding down leaves a gap,
   * which is visible and recoverable; rounding up produces a bar that does not
   * sum and cannot be laid out. */
  function quartersToVexFloor(quarters, opts) {
    const o = opts || {}
    const maxDots = o.maxDots == null ? 1 : o.maxDots
    const tol = o.tolerance == null ? 1e-9 : o.tolerance
    // `types` restricts this search as it does quartersToVex's: an engraver that cannot draw a 64th
    // must not be handed one because it was the largest value that fitted.
    const types = o.types || Object.keys(TYPE_QUARTERS)
    let best = null
    for (const type of types) {
      for (let d = 0; d <= maxDots; d++) {
        const q = typeToQuarters(type, d)
        if (q == null || q > quarters + tol) continue
        if (!best || q > best.quarters) best = { type: type, vex: TYPE_VEX[type], dots: d, quarters: q }
      }
    }
    if (!best) return null
    return { type: best.type, vex: best.vex, dots: best.dots, quarters: best.quarters, exact: Math.abs(best.quarters - quarters) < tol }
  }

  /* Round a position onto a grid, in quarters. procmusic snapped onsets to a 32nd
   * for a reason worth carrying: a coarser grid rounds a 32nd's position up to the
   * barline, where it is dropped. The grid is an argument so that reason stays
   * visible at every call site rather than living in one shared constant. */
  function snapTo(quarters, grid) {
    const g = grid || 0.125
    return Math.round(quarters / g) * g
  }


  global.MusicCore = {
    LETTERS: LETTERS,
    LETTER_SEMITONE: LETTER_SEMITONE,
    SHARP_NAMES: SHARP_NAMES,
    FLAT_NAMES: FLAT_NAMES,
    A4_HZ: A4_HZ,
    A4_MIDI: A4_MIDI,
    toMidi: toMidi,
    pitchClass: pitchClass,
    octaveOf: octaveOf,
    fromMidi: fromMidi,
    midiToName: midiToName,
    midiToVexKey: midiToVexKey,
    toVexKey: toVexKey,
    nameToMidi: nameToMidi,
    midiToHz: midiToHz,
    hzToMidi: hzToMidi,
    semitoneLadder: semitoneLadder,
    ladderIndex: ladderIndex,
    SHARP_ORDER: SHARP_ORDER,
    FLAT_ORDER: FLAT_ORDER,
    SHARP_MAJOR: SHARP_MAJOR,
    FLAT_MAJOR: FLAT_MAJOR,
    SHARP_MINOR: SHARP_MINOR,
    FLAT_MINOR: FLAT_MINOR,
    keyAlter: keyAlter,
    alteredLetters: alteredLetters,
    alteredPitchClasses: alteredPitchClasses,
    prefersFlats: prefersFlats,
    fifthsToKeyName: fifthsToKeyName,
    keyNameToFifths: keyNameToFifths,
    vexKeySignature: vexKeySignature,
    TYPE_QUARTERS: TYPE_QUARTERS,
    TYPE_VEX: TYPE_VEX,
    VEX_TYPE: VEX_TYPE,
    dotFactor: dotFactor,
    typeToQuarters: typeToQuarters,
    typeToVex: typeToVex,
    vexToQuarters: vexToQuarters,
    quartersToVex: quartersToVex,
    quartersToVexFloor: quartersToVexFloor,
    snapTo: snapTo,
  }
})(typeof window !== 'undefined' ? window : globalThis)
