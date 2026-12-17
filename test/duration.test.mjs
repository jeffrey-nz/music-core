import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as D from '../src/duration.mjs'

test('the type names are powers of two around the quarter', () => {
  assert.equal(D.TYPE_QUARTERS.quarter, 1)
  assert.equal(D.TYPE_QUARTERS.whole, 4)
  assert.equal(D.TYPE_QUARTERS.eighth, 0.5)
  assert.equal(D.TYPE_QUARTERS['16th'], 0.25)
  assert.equal(D.TYPE_QUARTERS.breve, 8)
})

//[[ AGAINST score-reader/dash/recon-vexflow.js's DUR, the map this replaces
//   there — every row of it. ]]
test('typeToVex is exactly score-reader DUR', () => {
  const DUR = {
    whole: 'w', half: 'h', quarter: 'q', eighth: '8',
    '16th': '16', '32nd': '32', '64th': '64',
  }
  for (const [type, code] of Object.entries(DUR)) assert.equal(D.typeToVex(type), code, type)
})

test('a type it does not know is null, never a crotchet', () => {
  assert.equal(D.typeToVex('semihemidemi'), null)
  assert.equal(D.typeToQuarters('nonsense'), null)
  assert.equal(D.vexToQuarters('zz'), null)
})

test('a dot adds half, and two dots add three quarters', () => {
  assert.equal(D.dotFactor(0), 1)
  assert.equal(D.dotFactor(1), 1.5)
  assert.equal(D.dotFactor(2), 1.75)
  assert.equal(D.typeToQuarters('half', 1), 3)
  assert.equal(D.typeToQuarters('half', 2), 3.5)
  assert.equal(D.typeToQuarters('quarter', 1), 1.5)
})

test('vex and type round-trip', () => {
  for (const type of Object.keys(D.TYPE_QUARTERS)) {
    for (const dots of [0, 1, 2]) {
      assert.equal(D.vexToQuarters(D.typeToVex(type), dots), D.typeToQuarters(type, dots), type)
    }
  }
})

//[[ AGAINST procmusic's DUR_TABLE + beatsToVexDur. Every row of that table, and
//   it is the assertion that lets it be deleted. ]]
test('quartersToVex reproduces every row of procmusic DUR_TABLE', () => {
  const DUR_TABLE = [
    [4, 'w', 0], [3, 'h', 1], [2, 'h', 0], [1.5, 'q', 1], [1, 'q', 0],
    [0.75, '8', 1], [0.5, '8', 0], [0.375, '16', 1], [0.25, '16', 0], [0.125, '32', 0],
  ]
  for (const [beats, vex, dots] of DUR_TABLE) {
    const got = D.quartersToVex(beats)
    assert.equal(got.vex, vex, `${beats} quarters`)
    assert.equal(got.dots, dots, `${beats} quarters`)
    assert.equal(got.exact, true, `${beats} quarters`)
  }
})

//[[ THE TWO THINGS procmusic's TABLE DID SILENTLY, both now sayable. ]]
test('a double-dotted value is reachable when asked for, and rounded when not', () => {
  // 3.5 quarters is a double-dotted minim. The ten-row table stopped at one dot,
  // so it came out a dotted minim -- an eighth of its length lost, silently.
  const oneDot = D.quartersToVex(3.5, { maxDots: 1 })
  assert.equal(oneDot.quarters, 3)
  assert.equal(oneDot.exact, false, 'and it SAYS it is not exact')

  const twoDots = D.quartersToVex(3.5, { maxDots: 2 })
  assert.equal(twoDots.vex, 'h')
  assert.equal(twoDots.dots, 2)
  assert.equal(twoDots.exact, true)
})

test('shorter than the table went is reachable, and rounding is reported', () => {
  assert.equal(D.quartersToVex(0.0625).vex, '64')
  assert.equal(D.quartersToVex(0.0625).exact, true)
  const odd = D.quartersToVex(0.9)
  assert.equal(odd.vex, 'q')
  assert.equal(odd.exact, false)
})

//[[ THE FLOOR, and the reason it exists: a note rounded UP at the end of a bar
//   is a note past the barline. ]]
test('the floor never overruns what it was given', () => {
  assert.equal(D.quartersToVexFloor(0.9).quarters, 0.75)
  assert.equal(D.quartersToVexFloor(0.9).exact, false)
  assert.equal(D.quartersToVexFloor(1).quarters, 1)
  assert.equal(D.quartersToVexFloor(1).exact, true)
  for (const q of [0.13, 0.4, 1.2, 2.9, 3.9, 7.5]) {
    assert.ok(D.quartersToVexFloor(q).quarters <= q + 1e-9, `${q}`)
  }
})

//[[ THE TIE GOES TO THE SHORTER VALUE WHEREVER IT FALLS, not only between two
//   types. Within one type the dots count up, so walking in order and keeping
//   the later of two equals handed every tie between a value and its own dotted
//   form to the LONGER one: 1.25 came out a dotted crotchet, 2.5 a dotted minim,
//   5 a dotted semibreve -- each overrunning what was asked for. ]]
test('a tie breaks toward the shorter value, between types and within one', () => {
  for (const [asked, want] of [[1.25, 1], [2.5, 2], [5, 4], [0.625, 0.5], [3.5, 3]]) {
    assert.equal(D.quartersToVex(asked).quarters, want, `${asked} quarters`)
  }
  // ...and whatever order the caller lists the types in.
  assert.equal(D.quartersToVex(1.25, { types: ['quarter', 'half'] }).quarters, 1)
  assert.equal(D.quartersToVex(3, { types: ['half', 'whole'], maxDots: 0 }).quarters, 2)
  assert.equal(D.quartersToVex(3, { types: ['whole', 'half'], maxDots: 0 }).quarters, 2)
})

test('the floor honours a restricted list of types', () => {
  assert.equal(D.quartersToVexFloor(0.9, { types: ['quarter', 'half'] }), null, 'nothing allowed fits')
  assert.equal(D.quartersToVexFloor(1.9, { types: ['quarter', 'half'] }).quarters, 1.5)
  assert.equal(D.quartersToVexFloor(0.2).quarters, 0.1875, 'a dotted 32nd, unrestricted')
  assert.equal(D.quartersToVexFloor(0.2, { types: ['eighth', '16th'] }), null, 'but not when 32nds are ruled out')
})

test('the nearest answer can overrun and the floor cannot — on the same input', () => {
  assert.ok(D.quartersToVex(1.9).quarters > 1.9)     // rounds up to a minim
  assert.ok(D.quartersToVexFloor(1.9).quarters <= 1.9)
})

test('snapping keeps a 32nd where it is', () => {
  assert.equal(D.snapTo(1.37, 0.125), 1.375)
  assert.equal(D.snapTo(1.375, 0.125), 1.375)
  // On a coarser grid the same position is rounded away, which is the fault the
  // 32nd grid was chosen to avoid.
  assert.equal(D.snapTo(1.375, 0.5), 1.5)
})
