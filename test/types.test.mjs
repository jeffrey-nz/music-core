import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import * as SRC from '../src/index.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DTS = readFileSync(join(ROOT, 'types', 'index.d.ts'), 'utf8')

//[[ WHY THIS EXISTS, AND WHAT IT HONESTLY CANNOT DO.
//
//   types/index.d.ts is hand-written -- this package has no build step and
//   adding a TypeScript one to emit typings would be a larger change than the
//   file it produced. The cost of hand-writing them was stated in that file and
//   in music-app's PROVENANCE.json and then left as a warning, which is the
//   weakest possible form of a fix: "a name added to src/ and not added here is
//   invisible to a TypeScript consumer".
//
//   That half IS checkable without a compiler, and this checks it: the set of
//   names is the same in both directions. A function added to src/ and forgotten
//   here now fails, and so does a name declared here that does not exist.
//
//   WHAT IT CANNOT CHECK is the SIGNATURES. Whether toMidi really returns
//   `number | null`, whether `flats` is really optional -- that needs tsc, which
//   is exactly the dependency this package does not take. So a wrong signature
//   here is still only caught by a consumer. That is a smaller hole than a
//   missing name and it is a real one; it is stated rather than papered over. ]]

function declaredNames(dts) {
  const names = new Set()
  //[[ Parsed rather than imported, because a .d.ts has no runtime. Deliberately
  //   a narrow grammar -- the forms this file actually uses -- so a declaration
  //   written some other way FAILS here rather than being silently skipped and
  //   counted as absent. ]]
  const re = /^export\s+(?:declare\s+)?(?:function|const|let|var)\s+([A-Za-z_$][\w$]*)/gm
  let m
  while ((m = re.exec(dts))) names.add(m[1])
  return names
}

// Types-only declarations. Real exports of the .d.ts, and correctly absent from
// the runtime module: `export type Step`, `export interface Pitch`.
function typeOnlyNames(dts) {
  const names = new Set()
  const re = /^export\s+(?:type|interface)\s+([A-Za-z_$][\w$]*)/gm
  let m
  while ((m = re.exec(dts))) names.add(m[1])
  return names
}

test('every runtime export is declared in types/index.d.ts', () => {
  const declared = declaredNames(DTS)
  const missing = Object.keys(SRC).filter((n) => !declared.has(n)).sort()
  assert.deepEqual(missing, [], 'exported by src/ but not declared in the typings')
})

test('every declared value exists at runtime', () => {
  const declared = [...declaredNames(DTS)]
  const absent = declared.filter((n) => !(n in SRC)).sort()
  assert.deepEqual(absent, [], 'declared in the typings but not exported by src/')
})

//[[ THE CLAUSE THAT KEEPS THE TWO ABOVE HONEST. Both compare against a set this
//   file parses out of the .d.ts with a regex, and a regex that matched nothing
//   would make both of them pass vacuously -- the worst way for a check like
//   this to fail. So the count is asserted to be substantial and to cover the
//   three modules. ]]
test('the typings were actually parsed, not silently missed', () => {
  const declared = declaredNames(DTS)
  assert.ok(declared.size >= 40, `only ${declared.size} declarations parsed out of the .d.ts`)
  for (const anchor of ['toMidi', 'keyAlter', 'quartersToVex', 'SHARP_ORDER', 'TYPE_VEX']) {
    assert.ok(declared.has(anchor), `expected ${anchor} among the parsed declarations`)
  }
})

test('the type-only declarations are the ones with no runtime counterpart', () => {
  const typeOnly = typeOnlyNames(DTS)
  assert.ok(typeOnly.size > 0, 'no type/interface declarations found at all')
  for (const n of typeOnly) {
    assert.ok(!(n in SRC), `${n} is declared as a type but also exists at runtime`)
  }
})
