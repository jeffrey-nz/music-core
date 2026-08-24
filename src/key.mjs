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

import { LETTER_SEMITONE } from './pitch.mjs'

/* The order accidentals are added in, which is the whole of the circle of
 * fifths as far as a key signature is concerned. Sharps go up in fifths from F;
 * flats are the same sequence backwards, which is why one list reversed is the
 * other and why they are written out separately anyway — a reader checking a
 * key signature should be able to see both without doing the reversal. */
export const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
export const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F']

// The tonic of each major key, by fifths. Index is the number of accidentals.
export const SHARP_MAJOR = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#']
export const FLAT_MAJOR = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']
// ...and of each minor key, which is the relative minor: three semitones below.
export const SHARP_MINOR = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#']
export const FLAT_MINOR = ['A', 'D', 'G', 'C', 'F', 'Bb', 'Eb', 'Ab']

/* WHAT THE KEY SIGNATURE SUPPLIES FOR A GIVEN LETTER: 1, -1 or 0.
 *
 * This is the function that decides whether an accidental on the page is PRINTED
 * ink or something the key already provides, which is a question score-reader
 * asks of every notehead it reads. Note that it takes a LETTER, not a pitch: a
 * key signature alters every octave of a letter, which is exactly why it can be
 * answered without knowing which octave. */
export function keyAlter(fifths, step) {
  const f = fifths || 0
  const letter = String(step).toUpperCase()
  if (f > 0) return SHARP_ORDER.slice(0, f).includes(letter) ? 1 : 0
  if (f < 0) return FLAT_ORDER.slice(0, -f).includes(letter) ? -1 : 0
  return 0
}

// Which letters this key alters at all, in the order they are printed.
export function alteredLetters(fifths) {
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
export function alteredPitchClasses(fifths) {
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
export function prefersFlats(fifths) { return (fifths || 0) < 0 }

// The tonic, as a name. `minor` gives the relative minor of the same signature.
export function fifthsToKeyName(fifths, minor) {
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
export function keyNameToFifths(name) {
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
export function vexKeySignature(fifths, minor) { return fifthsToKeyName(fifths, minor) }
