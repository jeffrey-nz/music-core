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
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const LETTER_SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

// Pitch class to a name, spelled one way or the other.
export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

// Concert A. An argument everywhere it is used, because ensembles disagree
// about it and a constant nobody can reach is a constant somebody will fork.
export const A4_HZ = 440
export const A4_MIDI = 69

/* A letter, an octave and an alteration, as a MIDI number.
 *
 * `alter` is in SEMITONES and signed, which is MusicXML's own convention: 1 is a
 * sharp, -1 a flat, 2 a double sharp. It is not clamped, because a double flat
 * is a real thing and so, occasionally, is a triple. */
export function toMidi(step, octave, alter) {
  const s = LETTER_SEMITONE[String(step).toUpperCase()]
  if (s === undefined) return null
  return 12 * (octave + 1) + s + (alter || 0)
}

export function pitchClass(midi) { return ((midi % 12) + 12) % 12 }

// The octave a MIDI number is in, scientific: 60 is C4.
export function octaveOf(midi) { return Math.floor(midi / 12) - 1 }

/* A MIDI number as a letter, an octave and an alteration.
 *
 * `flats` decides the spelling of the five black keys and nothing else — the
 * seven white ones have only one name. See keyAlter/prefersFlats in ./key.mjs
 * for deciding which way a given key signature wants. */
export function fromMidi(midi, flats) {
  const pc = pitchClass(midi)
  const name = (flats ? FLAT_NAMES : SHARP_NAMES)[pc]
  return {
    step: name[0],
    alter: name.length > 1 ? (name[1] === '#' ? 1 : -1) : 0,
    octave: octaveOf(midi),
  }
}

// "C#4", "Bb2", "G9". The form every one of these projects already writes.
export function midiToName(midi, flats) {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(midi)] + octaveOf(midi)
}

/* "c#/4" — VexFlow's key format, which is the name lowercased with a slash.
 *
 * Kept here rather than in a VexFlow adapter because it is a spelling of a
 * pitch, not a piece of engraving: no VexFlow object is touched and the string
 * is meaningful without the library. */
export function midiToVexKey(midi, flats) {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(midi)].toLowerCase() + '/' + octaveOf(midi)
}

export function toVexKey(step, octave) {
  return String(step).toLowerCase() + '/' + octave
}

/* "C#4" / "Bb2" / "F##3" / "Ebb1" back to a MIDI number, or null.
 *
 * Null rather than a throw, and null rather than a guess: this is the function
 * that meets whatever a file or a text field contains, and a parser that
 * silently returns middle C for an unparseable name is how a wrong note gets
 * into a score with nothing to show for it. */
export function nameToMidi(name) {
  const m = /^([A-Ga-g])([#b]*)(-?\d+)$/.exec(String(name).trim())
  if (!m) return null
  const step = m[1].toUpperCase()
  let alter = 0
  for (const c of m[2]) alter += c === '#' ? 1 : -1
  return toMidi(step, parseInt(m[3], 10), alter)
}

// Equal temperament. a4 is an argument for the reason A4_HZ is exported: 440 is
// a convention, not a fact, and baroque pitch is a real request.
export function midiToHz(midi, a4) {
  return (a4 || A4_HZ) * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function hzToMidi(hz, a4) {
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
export function semitoneLadder(lowMidi, highMidi) {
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
export function ladderIndex(ladder) {
  const m = new Map()
  ladder.forEach((entry, i) => { for (const name of entry.split('/')) m.set(name, i) })
  return m
}
