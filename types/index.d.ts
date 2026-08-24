/* music-core — hand-written typings.
 *
 * Hand-written rather than generated, because the source is plain ES modules
 * with no build step and adding one to emit these would be a larger change than
 * the file it produced. Small enough to read, which is the point: a consumer in
 * TypeScript (music-app) should be able to see the whole contract here.
 *
 * KEEP IN STEP WITH src/. test/types.test.mjs checks the NAMES both ways — a
 * function exported by src/ and not declared here fails, and so does a name
 * declared here that does not exist. That clause was planted against (the
 * midiToHz declaration removed) and named it.
 *
 * IT DOES NOT CHECK THE SIGNATURES. Whether toMidi really returns a number or
 * null, whether the flats argument is really optional — that needs tsc, which is
 * the dependency this package does not take. A wrong signature here is still
 * only caught by a consumer, and that is a real hole, smaller than a missing
 * name and stated rather than papered over.
 */

export type Step = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'

/** A letter, an octave and a signed alteration in semitones (MusicXML's own). */
export interface Pitch {
  step: Step
  octave: number
  /** 1 = sharp, -1 = flat, 2 = double sharp. Not clamped. */
  alter: number
}

/** What a note value is, in all three vocabularies at once. */
export interface NoteValue {
  /** The MusicXML <type> name: "quarter", "16th". */
  type: string
  /** The VexFlow duration code: "q", "16". */
  vex: string
  dots: number
  /** What it is worth, in quarter notes, dots included. */
  quarters: number
  /** False when this is the closest writeable value rather than the one asked for. */
  exact: boolean
}

// ── pitch ───────────────────────────────────────────────────────────────────
export const LETTERS: Step[]
export const LETTER_SEMITONE: Record<Step, number>
export const SHARP_NAMES: string[]
export const FLAT_NAMES: string[]
export const A4_HZ: number
export const A4_MIDI: number

/** Null for a letter it does not know, never a guess. */
export function toMidi(step: string, octave: number, alter?: number): number | null
export function pitchClass(midi: number): number
export function octaveOf(midi: number): number
export function fromMidi(midi: number, flats?: boolean): Pitch
export function midiToName(midi: number, flats?: boolean): string
/** "c#/4" — VexFlow's key format. */
export function midiToVexKey(midi: number, flats?: boolean): string
export function toVexKey(step: string, octave: number): string
/** "C#4", "Bb2", "F##3". Null for anything it cannot parse. */
export function nameToMidi(name: string): number | null
export function midiToHz(midi: number, a4?: number): number
export function hzToMidi(hz: number, a4?: number): number
/** Every semitone from high to low, each labelled "A#5/Bb5" where it has two names. */
export function semitoneLadder(lowMidi: number, highMidi: number): string[]
/** Both spellings of a black key map to the same row. */
export function ladderIndex(ladder: string[]): Map<string, number>

// ── key ─────────────────────────────────────────────────────────────────────
export const SHARP_ORDER: Step[]
export const FLAT_ORDER: Step[]
export const SHARP_MAJOR: string[]
export const FLAT_MAJOR: string[]
export const SHARP_MINOR: string[]
export const FLAT_MINOR: string[]

/** What the key signature supplies for a letter: 1, -1 or 0. */
export function keyAlter(fifths: number, step: string): number
export function alteredLetters(fifths: number): Step[]
export function alteredPitchClasses(fifths: number): number[]
export function prefersFlats(fifths: number): boolean
export function fifthsToKeyName(fifths: number, minor?: boolean): string
/** "Bb Major", "F# Minor", "C". Null for anything it cannot read. */
export function keyNameToFifths(name: string): number | null
export function vexKeySignature(fifths: number, minor?: boolean): string

// ── duration ────────────────────────────────────────────────────────────────
export const TYPE_QUARTERS: Record<string, number>
export const TYPE_VEX: Record<string, string>
export const VEX_TYPE: Record<string, string>
export function dotFactor(dots: number): number
export function typeToQuarters(type: string, dots?: number): number | null
export function typeToVex(type: string): string | null
export function vexToQuarters(vex: string, dots?: number): number | null

export interface NoteValueOptions {
  /** Default 1. Two dots are needed for 3.5 quarters and are not reachable below that. */
  maxDots?: number
  /** Restrict the search, e.g. to what a given engraver can draw. */
  types?: string[]
  tolerance?: number
}

/** The nearest writeable value. A tie breaks toward the SHORTER one. */
export function quartersToVex(quarters: number, opts?: NoteValueOptions): NoteValue | null
/** The largest writeable value that fits inside `quarters`, never one that overruns it. */
export function quartersToVexFloor(quarters: number, opts?: NoteValueOptions): NoteValue | null
export function snapTo(quarters: number, grid?: number): number
