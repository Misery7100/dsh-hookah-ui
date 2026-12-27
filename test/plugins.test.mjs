// The plugins in the package (specs 0050 and 0051).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
const inner = JSON.parse(readFileSync('plugins/projects/package.json', 'utf8'))
const patch = readFileSync('plugins/projects/cordis.patch.yml', 'utf8')

test('one package brings every plugin, each with what it runs and nothing else of its folder', () => {
  const plugins = readdirSync('plugins')
  assert.deepEqual([...manifest.dsh.bundle.patch].sort(), plugins.map(name => `./plugins/${name}/cordis.patch.yml`).sort(), 'a new plugin is in the package')
  for (const name of plugins) for (const part of ['package.json', 'cordis.patch.yml', 'host/', existsSync(`plugins/${name}/client/index.jsx`) ? 'lib/' : 'client/'].filter(part => existsSync(`plugins/${name}/${part}`))) assert.ok(manifest.files.includes(`plugins/${name}/${part}`), `${name}/${part}`)
  // npm 12 prints an object by package name, older ones a list.
  const [{ files }] = Object.values(JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { encoding: 'utf8' })))
  const paths = files.map(f => f.path)
  assert.deepEqual(paths.filter(f => f.startsWith('plugins/projects/')).sort(), [
    'client/index.js', 'cordis.patch.yml', 'host/index.js', 'host/lock.js', 'host/store.js', 'icon.svg', 'locale/en.json', 'package.json',
  ].map(f => `plugins/projects/${f}`))
  assert.deepEqual([...new Set(paths.filter(f => f.startsWith('plugins/ui/')).map(f => f.split('/')[2]))].sort(),
    ['cordis.patch.yml', 'forks', 'home', 'host', 'lib'])
  assert.deepEqual(paths.filter(f => !f.startsWith('plugins/')).sort(),
    ['LICENSE', 'README.md', 'THIRD_PARTY_NOTICES.md', 'icon.svg', 'locale/en.json', 'package.json'])
})

test("the manifest of projects names its browser half and is not a package of its own", () => {
  assert.equal(inner.private, true)
  assert.equal(inner.dsh.bundle, undefined)
  assert.match(readFileSync('plugins/projects/client/index.js', 'utf8'), new RegExp(`id: '${inner.name}'`))
})

test('projects has a row of its own and its data beside no other plugin\'s (0051 rows 5, 6)', () => {
  assert.deepEqual([...patch.matchAll(/^ +- id: (.+)$/gm)].map(m => m[1]), ['hookah-projects', 'worktree'])
  assert.doesNotMatch(patch, /disabled/)
  assert.match(patch, /root: !!js dshHomePath\('hookah-harness', 'projects'\)/)
})

test('the former name is nowhere in what is published or tested (0051 row 5)', () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'plugins', 'build', 'locale', 'package.json', 'README.md', 'CHANGELOG.md'], { encoding: 'utf8' }).trim().split('\n')
  const former = new RegExp(['sensen', 'cajo'].join(''), 'i')
  assert.deepEqual(files.filter(file => existsSync(file) && former.test(readFileSync(file, 'latin1'))), [])
})
