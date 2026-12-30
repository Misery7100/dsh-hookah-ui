// host/copies.cjs finds the running dsh's packages from its bin (spec 0007 rows 1-2).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const { dshPackage, installed, matches, beside, uiOn, dshImport } = createRequire(import.meta.url)('../host/copies.cjs')

// A dsh install: <root>/dsh/lib/bin.js with its packages nested in <root>/dsh/node_modules.
const root = mkdtempSync(join(tmpdir(), 'hookah-ui-'))
const bin = join(root, 'dsh/lib/bin.js')
mkdirSync(join(root, 'dsh/lib'), { recursive: true })
writeFileSync(bin, '')
const pkg = (name, manifest) => {
  mkdirSync(join(root, 'dsh/node_modules', name), { recursive: true })
  writeFileSync(join(root, 'dsh/node_modules', name, 'package.json'), JSON.stringify({ name, ...manifest }))
}
const { version } = JSON.parse(readFileSync('plugins/ui/forks/dsh-client-ui-workspace/upstream.json', 'utf8'))
pkg('@deepseek-ai/dsh-client-ui-workspace', { version })
pkg('@deepseek-ai/schemastery', { exports: { '.': { types: './a.d.ts', import: './lib/index.mjs', require: './lib/index.cjs' } } })

test('walks up from the bin to the nested package', () => {
  assert.equal(dshPackage('@deepseek-ai/dsh-client-ui-workspace', bin), join(root, 'dsh/node_modules/@deepseek-ai/dsh-client-ui-workspace'))
  assert.equal(installed('dsh-client-ui-workspace', bin), version)
})

test('a package dsh does not have: null, not a throw', () => {
  assert.equal(installed('dsh-client-ui-nothing', bin), null)
  assert.equal(installed('dsh-client-ui-workspace', join(root, 'missing.js')), null)
})

test('beside looks in the profile the patch is read for', () => {
  const profile = pathToFileURL(join(root, 'dsh/')).href
  assert.equal(beside(profile, '@deepseek-ai/schemastery'), true)
  assert.equal(beside(profile, 'dsh-open-artifacts'), false)
  assert.equal(beside(undefined, 'dsh-open-artifacts'), false)
})

test('dshImport picks the ESM entry', () => {
  const argv = process.argv[1]
  process.argv[1] = bin
  try { assert.equal(fileURLToPath(dshImport('@deepseek-ai/schemastery')), join(root, 'dsh/node_modules/@deepseek-ai/schemastery/lib/index.mjs')) }
  finally { process.argv[1] = argv }
})

test('matches needs the version and every host import in dsh', () => {
  const built = JSON.parse(readFileSync('plugins/ui/forks/dsh-client-ui-workspace/upstream.json', 'utf8'))
  assert.deepEqual(built.imports, ['@deepseek-ai/schemastery'])
  assert.equal(matches('dsh-client-ui-workspace', bin), true)
  // The same tree without schemastery: the stock row must stay on.
  const bare = join(mkdtempSync(join(tmpdir(), 'hookah-ui-')), 'dsh/lib/bin.js')
  mkdirSync(join(bare, '..'), { recursive: true }); writeFileSync(bare, '')
  mkdirSync(join(bare, '../../node_modules/@deepseek-ai/dsh-client-ui-workspace'), { recursive: true })
  writeFileSync(join(bare, '../../node_modules/@deepseek-ai/dsh-client-ui-workspace/package.json'), JSON.stringify({ version: built.version }))
  assert.equal(matches('dsh-client-ui-workspace', bare), false)
})

test('no copy runs while the look is switched off, whichever patch file says so (0051 row 4)', () => {
  const on = data => uiOn({ [Symbol.for('cordis.entry')]: { parent: { tree: { root: { data } } } } })
  assert.equal(on([{ id: 'ui-chat' }, { id: 'hookah-ui', name: 'x' }]), true)
  assert.equal(on([{ id: 'ui-chat' }, { id: 'hookah-ui', disabled: false }]), true)
  assert.equal(on([{ id: 'ui-chat' }, { id: 'hookah-ui', disabled: true }]), false)
  assert.equal(on([{ id: 'g', group: true, config: [{ id: 'hookah-ui', disabled: true }] }, { id: 'hookah-projects' }]), false, 'inside a group')
  assert.equal(on([{ id: 'hookah-projects', disabled: true }]), true)
  assert.equal(uiOn({}), true, 'a dsh that keeps its rows elsewhere')
  const guards = readFileSync('plugins/ui/cordis.patch.yml', 'utf8').split('\n').filter(line => line.includes('c.matches('))
  assert.ok(guards.length > 0 && guards.every(line => line.includes('return c.uiOn(ctx) && c.matches(')), 'every guard asks')
})
