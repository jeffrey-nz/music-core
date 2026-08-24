import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/pitch.mjs'

test('middle C is 60, and the octave boundary is at C', () => {
  assert.equal(M.toMidi('C', 4, 0), 60)
  assert.equal(M.toMidi('B', 3, 0), 59)
  assert.equal(M.toMidi('C', -1, 0), 0)
  assert.equal(M.toMidi('G', 9, 0), 127)
})

test('alter is signed semitones, and is not clamped', () => {
  assert.equal(M.toMidi('C', 4, 1), 61)
  assert.equal(M.toMidi('C', 4, -1), 59)
  assert.equal(M.toMidi('F', 4, 2), M.toMidi('G', 4, 0))
  assert.equal(M.toMidi('B', 3, -2), M.toMidi('A', 3, 0))
})

test('a step it does not know is null, never a guess', () => {
  assert.equal(M.toMidi('H', 4, 0), null)
  assert.equal(M.nameToMidi('wat'), null)
  assert.equal(M.nameToMidi(''), null)
})

//[[ THE CLAUSE THAT REPLACES score-reader's PSTEP. That table is the one this
//   function is standing in for, so it is checked against it letter by letter
//   rather than against a few samples. ]]
test('every letter matches the table it replaces', () => {
  const PSTEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  for (const [step, semis] of Object.entries(PSTEP)) {
    assert.equal(M.toMidi(step, 4, 0), 12 * 5 + semis, step)
    assert.equal(M.LETTER_SEMITONE[step], semis, step)
  }
})

test('a name round-trips through a MIDI number, both spellings', () => {
  for (let m = 0; m <= 127; m++) {
    assert.equal(M.nameToMidi(M.midiToName(m, false)), m)
    assert.equal(M.nameToMidi(M.midiToName(m, true)), m)
  }
})

test('fromMidi agrees with midiToName about the same note', () => {
  for (let m = 0; m <= 127; m++) {
    for (const flats of [false, true]) {
      const p = M.fromMidi(m, flats)
      assert.equal(M.toMidi(p.step, p.octave, p.alter), m)
    }
  }
})

test('the five black keys are the only ones spelled two ways', () => {
  const twoWays = []
  for (let pc = 0; pc < 12; pc++) if (M.SHARP_NAMES[pc] !== M.FLAT_NAMES[pc]) twoWays.push(pc)
  assert.deepEqual(twoWays, [1, 3, 6, 8, 10])
})

//[[ AGAINST procmusic's midiToKey, which is the function this replaces there. ]]
test('VexFlow keys are the lowercased name with a slash', () => {
  assert.equal(M.midiToVexKey(60, false), 'c/4')
  assert.equal(M.midiToVexKey(61, false), 'c#/4')
  assert.equal(M.midiToVexKey(61, true), 'db/4')
  assert.equal(M.midiToVexKey(70, true), 'bb/4')
  assert.equal(M.toVexKey('F', 3), 'f/3')
})

test('A4 is 440Hz, and an octave is a doubling', () => {
  assert.equal(M.midiToHz(69), 440)
  assert.equal(M.midiToHz(81), 880)
  assert.equal(M.midiToHz(57), 220)
  assert.ok(Math.abs(M.midiToHz(60) - 261.6255653) < 1e-6)
})

test('a different concert pitch moves everything with it', () => {
  assert.equal(M.midiToHz(69, 415), 415)
  assert.ok(Math.abs(M.hzToMidi(M.midiToHz(60, 415), 415) - 60) < 1e-9)
})

//[[ THE LADDER, AGAINST THE FORTY-FOUR ROWS IT REPLACES. music-app wrote these
//   out by hand; this is the whole of that list, pasted, and asserted equal.
//   Once it passes, the hand-written copy can go — and until it passes, it must
//   not. ]]
test('the generated ladder is exactly music-app SEMITONE_RANGE', () => {
  const HAND_WRITTEN = [
    'C6', 'B5', 'A#5/Bb5', 'A5', 'G#5/Ab5', 'G5',
    'F#5/Gb5', 'F5', 'E5', 'D#5/Eb5', 'D5', 'C#5/Db5',
    'C5', 'B4', 'A#4/Bb4', 'A4', 'G#4/Ab4', 'G4',
    'F#4/Gb4', 'F4', 'E4', 'D#4/Eb4', 'D4', 'C#4/Db4',
    'C4', 'B3', 'A#3/Bb3', 'A3', 'G#3/Ab3', 'G3',
    'F#3/Gb3', 'F3', 'E3', 'D#3/Eb3', 'D3', 'C#3/Db3',
    'C3', 'B2', 'A#2/Bb2', 'A2', 'G#2/Ab2', 'G2',
    'F#2/Gb2', 'F2', 'E2',
  ]
  const generated = M.semitoneLadder(M.nameToMidi('E2'), M.nameToMidi('C6'))
  assert.deepEqual(generated, HAND_WRITTEN)
  assert.equal(generated.length, 45)   // C6 down to E2 inclusive
})

test('both spellings of a black key reach the same row', () => {
  const ladder = M.semitoneLadder(M.nameToMidi('E2'), M.nameToMidi('C6'))
  const idx = M.ladderIndex(ladder)
  assert.equal(idx.get('A#5'), idx.get('Bb5'))
  assert.equal(idx.get('C4'), ladder.indexOf('C4'))
  assert.equal(idx.get('C6'), 0)
  assert.equal(idx.get('E2'), 44)
  assert.equal(idx.get('Fb3'), undefined)   // not a spelling this ladder carries
})
