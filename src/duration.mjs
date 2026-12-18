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
export const TYPE_QUARTERS = {
  breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5,
  '16th': 0.25, '32nd': 0.125, '64th': 0.0625, '128th': 0.03125,
}

// The same names as VexFlow's own duration codes.
export const TYPE_VEX = {
  breve: '1/2', whole: 'w', half: 'h', quarter: 'q', eighth: '8',
  '16th': '16', '32nd': '32', '64th': '64', '128th': '128',
}

export const VEX_TYPE = Object.fromEntries(Object.entries(TYPE_VEX).map(([k, v]) => [v, k]))

// A dot adds half of what precedes it, so n dots multiply by 2 - 2^-n.
export function dotFactor(dots) { return 2 - Math.pow(2, -(dots || 0)) }

export function typeToQuarters(type, dots) {
  const base = TYPE_QUARTERS[type]
  return base === undefined ? null : base * dotFactor(dots)
}

export function typeToVex(type) {
  const v = TYPE_VEX[type]
  return v === undefined ? null : v
}

export function vexToQuarters(vex, dots) {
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
export function quartersToVex(quarters, opts) {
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
export function quartersToVexFloor(quarters, opts) {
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
export function snapTo(quarters, grid) {
  const g = grid || 0.125
  return Math.round(quarters / g) * g
}
