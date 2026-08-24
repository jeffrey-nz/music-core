import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import * as SRC from '../src/index.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)

//[[ THE BUILT COPY IS A COPY, and a copy is a thing that goes stale. procmusic
//   loads dist/music-core.global.js and nothing else; if it drifts from src/,
//   the two consumers of this module are running different music theory and
//   every test in this directory is testing the half nobody is using. ]]
test('dist/music-core.global.js is what src/ would produce right now', () => {
  execFileSync(process.execPath, [join(ROOT, 'build.mjs'), '--check'], { stdio: 'pipe' })
})

test('the global build exports the same names as the modules', () => {
  require(join(ROOT, 'dist', 'music-core.global.js'))
  const G = globalThis.MusicCore
  assert.ok(G, 'the bundle assigned globalThis.MusicCore')
  const missing = Object.keys(SRC).filter((k) => !(k in G))
  assert.deepEqual(missing, [], 'names in src/ but not in the bundle')
})

//[[ AND THAT THEY ANSWER THE SAME. Same names is not the same code -- a
//   concatenation that dropped a line would still export the name and return
//   undefined -- so every function is called both ways over the range that
//   matters and the answers are compared. ]]
test('every function answers identically in both builds', () => {
  const G = globalThis.MusicCore
  for (let m = 0; m <= 127; m++) {
    for (const flats of [false, true]) {
      assert.equal(G.midiToName(m, flats), SRC.midiToName(m, flats), `midiToName ${m}`)
      assert.equal(G.midiToVexKey(m, flats), SRC.midiToVexKey(m, flats), `midiToVexKey ${m}`)
    }
    assert.equal(G.midiToHz(m), SRC.midiToHz(m), `midiToHz ${m}`)
    assert.equal(G.pitchClass(m), SRC.pitchClass(m), `pitchClass ${m}`)
  }
  for (let f = -7; f <= 7; f++) {
    assert.deepEqual(G.alteredLetters(f), SRC.alteredLetters(f), `alteredLetters ${f}`)
    assert.deepEqual(G.alteredPitchClasses(f), SRC.alteredPitchClasses(f), `alteredPitchClasses ${f}`)
    assert.equal(G.fifthsToKeyName(f), SRC.fifthsToKeyName(f), `fifthsToKeyName ${f}`)
    for (const step of SRC.LETTERS) assert.equal(G.keyAlter(f, step), SRC.keyAlter(f, step), `keyAlter ${f} ${step}`)
  }
  for (const q of [0.125, 0.25, 0.375, 0.5, 0.75, 0.9, 1, 1.5, 1.9, 2, 3, 3.5, 4, 7.5, 8]) {
    assert.deepEqual(G.quartersToVex(q), SRC.quartersToVex(q), `quartersToVex ${q}`)
    assert.deepEqual(G.quartersToVexFloor(q), SRC.quartersToVexFloor(q), `quartersToVexFloor ${q}`)
  }
  assert.deepEqual(
    G.semitoneLadder(G.nameToMidi('E2'), G.nameToMidi('C6')),
    SRC.semitoneLadder(SRC.nameToMidi('E2'), SRC.nameToMidi('C6')))
})
