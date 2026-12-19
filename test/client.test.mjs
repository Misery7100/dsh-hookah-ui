// lib/client.js loads under a stub ModuleLoader, and apply/dispose leave the page as found (row 3).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

// Split a selector list on commas outside parentheses.
function topLevel(list) {
  const out = ['']
  let depth = 0
  for (const ch of list) {
    depth += ch === '(' ? 1 : ch === ')' ? -1 : 0
    if (ch === ',' && depth === 0) out.push('')
    else out[out.length - 1] += ch
  }
  return out
}

test('bundle registers, scopes, and cleans up', () => {
  let entry
  const head = { children: [], appendChild(el) { this.children.push(el); el.remove = () => head.children.splice(head.children.indexOf(el), 1) } }
  const document = { documentElement: { dataset: {} }, head, createElement: () => ({ dataset: {} }) }
  const window = { __ModuleLoader__: { load: e => { entry = e } } }
  vm.runInNewContext(readFileSync('lib/client.js', 'utf8'), { window, document })

  assert.equal(entry.id, 'dsh-claude-ui')
  const shared = { 'react': { useEffect() {}, useState() {} }, 'react/jsx-runtime': { jsx() {}, jsxs() {}, Fragment: {} } }
  const mod = entry.factory(id => {
    if (id in shared) return shared[id]
    throw new Error(`unexpected require ${id}`)
  })
  assert.equal(JSON.stringify(mod.inject), '["slots"]')

  let dispose
  const cells = []
  const slots = { inject: (key, fn) => fn(), register: (options, component) => cells.push([options.name, typeof component]) }
  mod.apply({ effect: fn => { dispose = fn() }, slots })
  assert.deepEqual(cells.map(c => c.join(' ')), [
    'sidebar.brand.mark function', 'sidebar.brand.name function',
    'sidebar.session.action function', 'sidebar.session.row.trailing function',
  ])
  assert.equal(document.documentElement.dataset.claudeUi, '')
  assert.equal(head.children.length, 1)
  assert.equal(head.children[0].dataset.plugin, 'claude-ui')
  const css = head.children[0].textContent
  for (const [, prelude] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)) {
    const p = prelude.trim()
    if (p.startsWith('@keyframes')) assert.match(p, /^@keyframes claude-ui-/)
    if (p.startsWith('@') || /^(from|to|\d+%)$/.test(p)) continue
    for (const selector of topLevel(p))
      assert.match(selector.trim(), /^html\[data-claude-ui\]/, `unscoped rule: ${selector.trim().slice(0, 60)}`)
  }

  dispose()
  assert.equal(head.children.length, 0)
  assert.equal('claudeUi' in document.documentElement.dataset, false)
})
