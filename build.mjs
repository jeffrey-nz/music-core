#!/usr/bin/env node
/* build — make the classic-script copy, for consumers that cannot use modules.
 *
 * WHY A BUILD STEP IN A PROJECT WITH NO DEPENDENCIES. Two of the three consumers
 * load this with <script type="module"> and import it directly; the third,
 * procmusic's dashboard, is twenty classic scripts loaded in order, each one an
 * IIFE hanging itself on `window`. Adding a deferred module script to that
 * page changes WHEN this code exists relative to the nineteen files that want
 * it, which is exactly the kind of change that works on the machine it was
 * written on. A classic script in the existing order cannot.
 *
 * SO THE BUILD IS A CONCATENATION AND NOTHING ELSE. It strips the `export `
 * keyword, joins the modules in dependency order and wraps the result in an
 * IIFE that assigns globalThis.MusicCore. No bundler, no transform, no minifier
 * -- the output is the sources with one word removed, so a person debugging
 * procmusic is reading the same code a person debugging score-reader is.
 *
 * It refuses rather than guesses: any import between the modules other than the
 * one known pair, or an export form it does not recognise, stops the build with
 * the line that caused it. A concatenation that silently dropped a declaration
 * would produce a file that loads and is missing a function.
 *
 *     node build.mjs        writes dist/music-core.global.js
 *     node build.mjs --check  exits 1 if that file is not what this would write
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
// Dependency order: key.mjs imports LETTER_SEMITONE from pitch.mjs.
const MODULES = ['pitch.mjs', 'key.mjs', 'duration.mjs']
const OUT = join(ROOT, 'dist', 'music-core.global.js')

const names = []
const bodies = []

for (const file of MODULES) {
  const src = readFileSync(join(ROOT, 'src', file), 'utf8')
  const out = []
  for (const line of src.split(/\r?\n/)) {
    //[[ THE ONE IMPORT THIS TOLERATES, named rather than pattern-matched: the
    //   concatenation is what makes it unnecessary, and any OTHER import means a
    //   dependency this build does not know how to order. ]]
    if (/^\s*import\s/.test(line)) {
      if (/from '\.\/pitch\.mjs'/.test(line)) { out.push('  // (import satisfied by concatenation: ' + line.trim() + ')'); continue }
      console.error(`build REFUSES: ${file} has an import this build cannot order:\n  ${line.trim()}`)
      process.exit(1)
    }
    const m = /^export\s+(const|function|let|var)\s+([A-Za-z_$][\w$]*)/.exec(line)
    if (m) { names.push(m[2]); out.push('  ' + line.replace(/^export\s+/, '')); continue }
    if (/^\s*export\s/.test(line)) {
      console.error(`build REFUSES: ${file} has an export form this build does not handle:\n  ${line.trim()}`)
      process.exit(1)
    }
    out.push(line ? '  ' + line : '')
  }
  bodies.push(`  // ── src/${file} ` + '─'.repeat(Math.max(0, 60 - file.length)) + '\n' + out.join('\n'))
}

const banner = `/* music-core — GENERATED, DO NOT EDIT.
 *
 * node build.mjs, from src/${MODULES.join(', src/')}.
 * The sources with the word "export" removed, concatenated, wrapped in an IIFE.
 * Edit src/ and rebuild; an edit here is lost on the next build and is invisible
 * to test/, which tests the sources.
 *
 * For consumers that load classic scripts in order and cannot take a deferred
 * module -- procmusic's dashboard is twenty of them. Everyone else imports
 * src/index.mjs.
 */
`

const text = banner + ';(function (global) {\n  \'use strict\'\n\n'
  + bodies.join('\n\n')
  + '\n\n  global.MusicCore = {\n'
  + names.map((n) => `    ${n}: ${n},`).join('\n')
  + '\n  }\n})(typeof window !== \'undefined\' ? window : globalThis)\n'

if (process.argv.includes('--check')) {
  const have = existsSync(OUT) ? readFileSync(OUT, 'utf8') : ''
  if (have === text) { console.log(`build --check: dist/music-core.global.js is current (${names.length} exports)`); process.exit(0) }
  console.error('build --check REFUSES: dist/music-core.global.js is not what src/ would produce. Run: node build.mjs')
  process.exit(1)
}

writeFileSync(OUT, text)
//[[ dist/ IS COMMONJS, AND SAYING SO IS NOT BOOKKEEPING. This package is
//   "type": "module", which makes node read every .js in it as an ES module --
//   including this one, which is a classic browser script and has no exports at
//   all. A node consumer doing require('music-core/global') got ERR_REQUIRE_ESM
//   and a browser consumer got a file that worked; the two disagreed about what
//   the same bytes were. One field in one file scoped to this directory settles
//   it, and it is written by the build so it cannot be the thing somebody
//   forgets when dist/ is regenerated from scratch. ]]
writeFileSync(join(ROOT, 'dist', 'package.json'),
  JSON.stringify({ type: 'commonjs' }, null, 2) + '\n')
console.log(`build: dist/music-core.global.js  ${text.length} bytes, ${names.length} exports`)
console.log(`       ${names.join(', ')}`)
