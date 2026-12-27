// The coordinator in the package (spec 0050).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
const inner = JSON.parse(readFileSync('coordinator/package.json', 'utf8'))
const patch = readFileSync('coordinator/cordis.patch.yml', 'utf8')

test('one package brings the look and the coordinator, and nothing else of its folder', () => {
  assert.deepEqual(manifest.dsh.bundle.patch, ['./cordis.patch.yml', './coordinator/cordis.patch.yml'])
  // npm 12 prints an object by package name, older ones a list.
  const [{ files }] = Object.values(JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf8' })))
  assert.deepEqual(files.map(f => f.path).filter(f => f.startsWith('coordinator/')).sort(), [
    'client.js', 'cordis.patch.yml', 'icon.svg', 'index.js', 'locale/en.json', 'package.json', 'store.js',
  ].map(f => `coordinator/${f}`))
})

test("the coordinator's manifest names its browser half and is not a package of its own", () => {
  assert.equal(inner.private, true)
  assert.equal(inner.dsh.bundle, undefined)
  assert.match(readFileSync('coordinator/client.js', 'utf8'), new RegExp(`id: '${inner.name}'`))
})

// dsh runs one row per id: with the former package beside this one, one coordinator still writes store.json (row 4).
test('its rows keep the ids of the former package, and none is switched off', () => {
  assert.deepEqual([...patch.matchAll(/^ +- id: (.+)$/gm)].map(m => m[1]), ['sensencajo', 'worktree'])
  assert.doesNotMatch(patch, /disabled/)
  assert.match(patch, /root: !!js dshHomePath\('sensencajo'\)/)
})
