// Package copies (spec 0001 row 8): each copy keeps the stock package name and
// version, cordis.patch.yml swaps it in only while that dsh version is
// installed, and its bundle loads with only the shell's shared modules.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import vm from 'node:vm'

const patch = readFileSync('plugins/ui/cordis.patch.yml', 'utf8')
const SHARED = new Set(['react', 'react-dom', 'react/jsx-runtime', 'zod', '@deepseek-ai/cordis', '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots/client', '@deepseek-ai/dsh-client-ui-primitives/client', '@tanstack/react-virtual'])

for (const pkg of readdirSync('plugins/ui/forks')) {
  test(`${pkg} copy is swapped in under the stock name`, () => {
    const manifest = JSON.parse(readFileSync(`plugins/ui/forks/${pkg}/package.json`, 'utf8'))
    assert.equal(manifest.name, `@deepseek-ai/${pkg}`)
    const upstream = JSON.parse(readFileSync(`plugins/ui/forks/${pkg}/upstream.json`, 'utf8'))
    assert.equal(upstream.version, manifest.version)
    const row = pkg.replace(/^dsh-client-/, '')
    assert.deepEqual(Object.keys(upstream), ['version', 'imports'], 'no build-machine path in upstream.json')
    const guard = `('./copies.cjs'); return c.uiOn(ctx) && c.matches('${pkg}')`
    const stockRow = patch.slice(patch.indexOf(`- id: ${row}\n`)).split('\n- ')[0]
    const copyRow = patch.slice(patch.indexOf(`- id: ${row}-copy\n`)).split('\n- ')[0]
    // dsh's own row for the Browser tab is off on the web and stays so; the copy comes with Open Artifacts (spec 0040 row 1).
    if (row === 'ui-sidebar-browser') assert.ok(!patch.includes(`- id: ${row}\n`) && copyRow.includes("c.beside(baseUrl, 'dsh-open-artifacts')"))
    else assert.ok(stockRow.includes(guard) && stockRow.includes('disabled: !!js "('))
    assert.ok(copyRow.includes(`name: ./forks/${pkg}/lib/index.js`) && copyRow.includes(guard) && copyRow.includes('disabled: !!js "!('))
    assert.doesNotMatch(readFileSync(`plugins/ui/forks/${pkg}/lib/index.js`, 'utf8'), /\b(?:from|import)\s*\(?\s*["'](?![.\/]|node:)/, 'host half imports no dsh package by name')
    assert.doesNotMatch(readFileSync(`plugins/ui/forks/${pkg}/lib/client.js`, 'utf8'), /^\s*\/\/ (?:\.\.\/)+/m, 'no path outside the repo')

    let entry
    vm.runInNewContext(readFileSync(`plugins/ui/forks/${pkg}/lib/client.js`, 'utf8'), { crypto: globalThis.crypto, window: { __ModuleLoader__: { load: e => { entry = e } } } })
    assert.equal(entry.id, manifest.name)
    // What the menus' keys do has no look of its own.
    if (pkg !== 'dsh-client-input-trigger') assert.ok(Object.values(entry.meta().stylesheets)[0].text().length > 0)
    // Every shared module answers with a permissive stub: the copy's module body runs and exports the plugin face.
    const stub = new Proxy(function () {}, { get: (_, key) => key === Symbol.toPrimitive ? () => '' : key === '__esModule' ? false : stub, apply: () => stub, construct: () => stub })
    const mod = entry.factory(() => stub)
    assert.equal(typeof mod.apply, 'function')
    assert.ok(Array.isArray(mod.inject))
    const required = new Set([...readFileSync(`plugins/ui/forks/${pkg}/lib/client.js`, 'utf8').matchAll(/require\("([^"]+)"\)/g)].map(m => m[1]))
    assert.deepEqual([...required].filter(id => !SHARED.has(id)), [])
  })
}
