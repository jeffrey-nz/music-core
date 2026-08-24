import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as K from '../src/key.mjs'

test('the two orders are one sequence read both ways', () => {
  assert.deepEqual(K.FLAT_ORDER, [...K.SHARP_ORDER].reverse())
})

//[[ AGAINST score-reader/src/keySignature.mjs, which is the function this
//   replaces there. Its own header argues at length that a second copy of this
//   table is the fault to avoid, so it is checked exhaustively rather than by
//   sample: every fifths from -7 to 7, every letter. ]]
test('keyAlter matches score-reader keySignature.mjs everywhere', () => {
  const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
  const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F']
  const theirs = (fifths, step) => {
    const sharped = fifths > 0 ? SHARP_ORDER.slice(0, fifths) : []
    const flatted = fifths < 0 ? FLAT_ORDER.slice(0, -fifths) : []
    return sharped.includes(step) ? 1 : flatted.includes(step) ? -1 : 0
  }
  for (let f = -7; f <= 7; f++) {
    for (const step of ['C', 'D', 'E', 'F', 'G', 'A', 'B']) {
      assert.equal(K.keyAlter(f, step), theirs(f, step), `fifths ${f} step ${step}`)
    }
  }
})

test('C major alters nothing', () => {
  assert.deepEqual(K.alteredLetters(0), [])
  assert.deepEqual(K.alteredPitchClasses(0), [])
  assert.equal(K.prefersFlats(0), false)
})

test('the nth key round the circle alters n letters, in order', () => {
  assert.deepEqual(K.alteredLetters(2), ['F', 'C'])
  assert.deepEqual(K.alteredLetters(-3), ['B', 'E', 'A'])
  assert.equal(K.alteredLetters(7).length, 7)
  assert.equal(K.alteredLetters(-7).length, 7)
})

//[[ AGAINST procmusic's SHARP_PCS / FLAT_PCS, which were two hand-written lists
//   of seven pitch classes. This is the assertion that lets those be deleted. ]]
test('the altered pitch classes are procmusic SHARP_PCS / FLAT_PCS', () => {
  const SHARP_PCS = [6, 1, 8, 3, 10, 5, 0]
  const FLAT_PCS = [10, 3, 8, 1, 6, 11, 4]
  assert.deepEqual(K.alteredPitchClasses(7), SHARP_PCS)
  assert.deepEqual(K.alteredPitchClasses(-7), FLAT_PCS)
  for (let n = 1; n <= 7; n++) {
    assert.deepEqual(K.alteredPitchClasses(n), SHARP_PCS.slice(0, n), `${n} sharps`)
    assert.deepEqual(K.alteredPitchClasses(-n), FLAT_PCS.slice(0, n), `${n} flats`)
  }
})

//[[ AND AGAINST procmusic's KS_COUNT / KF_COUNT / KEY_VEX, the twenty-four hand
//   written rows this replaces. Every row of all three, so deleting them is a
//   checked change rather than a hopeful one. ]]
test('every row of procmusic KS_COUNT and KF_COUNT is derived correctly', () => {
  const KS_COUNT = {
    'G Major': 1, 'E Minor': 1, 'D Major': 2, 'B Minor': 2, 'A Major': 3, 'F# Minor': 3,
    'E Major': 4, 'C# Minor': 4, 'B Major': 5, 'G# Minor': 5, 'F# Major': 6, 'D# Minor': 6,
  }
  const KF_COUNT = {
    'F Major': 1, 'D Minor': 1, 'Bb Major': 2, 'G Minor': 2, 'Eb Major': 3, 'C Minor': 3,
    'Ab Major': 4, 'F Minor': 4, 'Db Major': 5, 'Bb Minor': 5, 'Gb Major': 6, 'Eb Minor': 6,
  }
  for (const [name, n] of Object.entries(KS_COUNT)) assert.equal(K.keyNameToFifths(name), n, name)
  for (const [name, n] of Object.entries(KF_COUNT)) assert.equal(K.keyNameToFifths(name), -n, name)
})

test('every row of procmusic KEY_VEX is the tonic of its own signature', () => {
  const KEY_VEX = {
    'C Major': 'C', 'A Minor': 'C', 'G Major': 'G', 'E Minor': 'G',
    'D Major': 'D', 'B Minor': 'D', 'A Major': 'A', 'F# Minor': 'A',
    'E Major': 'E', 'C# Minor': 'E', 'B Major': 'B', 'G# Minor': 'B',
    'F# Major': 'F#', 'D# Minor': 'F#', 'C# Major': 'C#', 'A# Minor': 'C#',
    'F Major': 'F', 'D Minor': 'F', 'Bb Major': 'Bb', 'G Minor': 'Bb',
    'Eb Major': 'Eb', 'C Minor': 'Eb', 'Ab Major': 'Ab', 'F Minor': 'Ab',
    'Db Major': 'Db', 'Bb Minor': 'Db', 'Gb Major': 'Gb', 'Eb Minor': 'Gb',
  }
  for (const [name, vex] of Object.entries(KEY_VEX)) {
    const f = K.keyNameToFifths(name)
    assert.notEqual(f, null, name)
    assert.equal(K.vexKeySignature(f), vex, name)
  }
})

//[[ AND AGAINST score-reader/dash/recon-vexflow.js's own SHARP_KEYS/FLAT_KEYS
//   and keyName, which is a third enumeration of the same circle. ]]
test('fifthsToKeyName matches score-reader recon-vexflow keyName', () => {
  const SHARP_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#']
  const FLAT_KEYS = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']
  const theirs = (n) => (n > 0 ? SHARP_KEYS[Math.min(n, 7)] : n < 0 ? FLAT_KEYS[Math.min(-n, 7)] : 'C')
  for (let f = -7; f <= 7; f++) assert.equal(K.fifthsToKeyName(f), theirs(f), String(f))
})

test('a relative minor has the same signature as its major', () => {
  for (let f = -7; f <= 7; f++) {
    const maj = K.fifthsToKeyName(f, false)
    const min = K.fifthsToKeyName(f, true)
    assert.equal(K.keyNameToFifths(maj + ' Major'), f, maj)
    assert.equal(K.keyNameToFifths(min + ' Minor'), f, min)
  }
})

test('a key name it cannot read is null, never C', () => {
  assert.equal(K.keyNameToFifths('A Hijaz'), null)
  assert.equal(K.keyNameToFifths('H Major'), null)
  assert.equal(K.keyNameToFifths(''), null)
  assert.equal(K.keyNameToFifths(undefined), null)
})

test('flats are preferred exactly when the signature has them', () => {
  assert.equal(K.prefersFlats(-1), true)
  assert.equal(K.prefersFlats(1), false)
  assert.equal(K.prefersFlats(0), false)
})
