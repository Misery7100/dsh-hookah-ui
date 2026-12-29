// lib/client.js loads under a stub ModuleLoader, and apply/dispose leave the page as found (row 3),
// icon sprite included (P9).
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
  // A sprite with two weights of a swapped glyph and one glyph the active theme draws itself.
  const symbol = id => {
    const a = new Map([['id', id], ['viewBox', '0 0 16 16']])
    return { get id() { return a.get('id') }, isConnected: true, innerHTML: '<path d="dsh"></path>', attr: k => a.get(k),
      get attributes() { return [...a].map(([name, value]) => ({ name, value })) }, setAttribute: (k, v) => a.set(k, String(v)), removeAttribute: k => a.delete(k) }
  }
  const sprite = { children: ['copy-outline-regular', 'copy-outline-medium', 'like-outline-regular', 'like-fill-regular', 'tree-corner-regular'].map(g => symbol(`dsw-icon-${g}`)) }
  const [copyRegular, copyMedium, likeRegular, likeFill, treeCorner] = sprite.children
  const tabTitle = {}, tabIcon = { href: './favicon.svg', getAttribute() { return this.href }, setAttribute(name, value) { this[name] = value } }
  // What iOS reads when the page goes to the home screen (spec 0042 row 29).
  const homeTags = new Map([['meta[name="apple-mobile-web-app-title"]', new Map([['content', 'DSH']])], ['link[rel="apple-touch-icon"]', new Map([['href', './apple-touch-icon.png']])]])
  const homeTag = map => map && { getAttribute: name => map.get(name) ?? null, setAttribute: (name, value) => { map.set(name, value) } }
  const home = () => [...homeTags.values()].flatMap(map => [...map.values()])
  const listening = new Set()
  const document = { documentElement: { dataset: {}, toggleAttribute() {}, removeAttribute() {} }, head, body: {}, createElement: () => ({ dataset: {} }), title: 'DeepSeek Harness',
    addEventListener: (name, run) => { listening.add(run) }, removeEventListener: (name, run) => { listening.delete(run) },
    querySelector: s => s === 'svg[data-dsh-icon-sprite]' ? sprite : s === 'title' ? tabTitle : homeTag(homeTags.get(s)) ?? null, querySelectorAll: s => s === 'link[rel="icon"]' ? [tabIcon] : [] }
  const watchers = []
  const MutationObserver = class { constructor(fn) { this.fn = fn; watchers.push(this) } observe(target) { this.target = target } disconnect() { this.target = null } }
  const window = { __ModuleLoader__: { load: e => { entry = e } }, addEventListener: (name, run) => { listening.add(run) }, removeEventListener: (name, run) => { listening.delete(run) } }
  const timers = { setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, performance: { now: () => 0 } }
  // The phone's colour scheme, which picks the icon it is offered.
  const scheme = { matches: false, heard: new Set(), addEventListener(_, run) { this.heard.add(run) }, removeEventListener(_, run) { this.heard.delete(run) } }
  vm.runInNewContext(readFileSync('plugins/ui/lib/client.js', 'utf8'), { window, document, MutationObserver, matchMedia: () => scheme, ...timers })

  assert.equal(entry.id, 'hookah-ui')
  const shared = { 'react': { useEffect() {}, useState() {} }, 'react/jsx-runtime': { jsx() {}, jsxs() {}, Fragment: {} } }
  Object.assign(shared.react, { memo: component => component, createContext: () => ({}) })
  shared['@deepseek-ai/dsh-client-ui-primitives/client'] = {}
  const mod = entry.factory(id => {
    if (id in shared) return shared[id]
    throw new Error(`unexpected require ${id}`)
  })
  assert.equal(JSON.stringify(mod.inject), '["slots"]')

  const disposers = []
  const cells = []
  const slots = { inject: (key, fn) => { fn(); return () => {} }, register: (options, component) => cells.push([options.name, typeof component, options.priority ?? '']) }
  const heard = new Set(), form = { now: { status: 'loading' }, getSnapshot: () => form.now, subscribe: listener => { heard.add(listener); return () => heard.delete(listener) }, tell(status, stockLook) { form.now = { status, value: { stockLook } }; heard.forEach(listener => listener()) } }
  const theme = { getTheme: () => ({ active: { icons: { 'dsw-icon-like-outline-regular': '<svg viewBox="0 0 16 16"></svg>' } } }) }
  const ctx = { effect: fn => { disposers.push(fn()) }, slots, inject: (deps, fn) => { assert.match(JSON.stringify(deps), /^\["(theme|sessions|configForms|locale|sessionOwners|hookahModes)"\]$|^\["locale","connection"\]$|^\["theme","uiSession","uiSession.sessionStatus"\]$|^\["remote","remote.schedule","remoteAccess"\]$|^\["locale","layout","uiWorkspace","uiSession","uiSession.sessionStatus"\]$|^\["locale","layout","remote","remote.pluginManager","remoteAccess"\]$|^\["locale","hookahModes","sessions","workspaces","uiWorkspace","configForms","uiSession","uiSession.sessionStatus"\]$/); fn({ sessionOwners: { subscribe: () => () => {}, ownerOf: () => undefined }, hookahModes: { learnt: () => () => {}, elsewhere: () => false }, ...ctx, theme, locale: { register: () => () => {}, bind: () => key => key }, connection: {}, remote: { pluginManager: {}, $on: () => () => {} }, layout: { panelInfo: { getSnapshot: () => ({}), subscribe: () => () => {} } }, remoteAccess: { whenAccess: (action, use) => { assert.match(action, /^(schedule\/catalog|pluginManager\/listVersions)$/); if (action !== 'schedule/catalog') disposers.push(use()) } }, uiSession: { sessionStatus: { getSnapshot: () => new Map(), subscribe: () => () => {} } }, configForms: { get: () => form, whileServed: (ids, register) => { assert.equal(ids[0], 'hookah-ui'); register(); return () => {} } } }) } }
  mod.apply(ctx)
  assert.equal(copyRegular.attr('viewBox'), '0 0 24 24')
  assert.equal(copyRegular.attr('stroke-width'), '1.75')
  assert.equal(copyMedium.attr('stroke-width'), '2')
  assert.equal(copyRegular.innerHTML, JSON.parse(readFileSync(new URL('../client/icons-open.json', import.meta.url), 'utf8')).copy, 'our own drawing goes before Lucide\'s')
  assert.equal(likeRegular.innerHTML, '<path d="dsh"></path>')
  assert.equal(likeFill.attr('fill'), 'currentColor')
  assert.equal(copyRegular.attr('fill'), 'none')
  assert.equal(treeCorner.innerHTML, '<path d="dsh"></path>')
  // ui-theme re-creates a symbol (a theme switch): the sprite watch swaps the new one.
  const recreated = symbol('dsw-icon-copy-outline-regular')
  sprite.children[0] = recreated
  copyRegular.isConnected = false
  watchers.find(w => w.target === sprite).fn()
  assert.equal(recreated.attr('viewBox'), '0 0 24 24')
  // Spec 0002 row 5: no Search row. Spec 0013 row 1: the hookah shadows brand-official's whale.
  assert.deepEqual(cells.map(c => c.join(' ').trim()), ['sidebar.session.row.trailing function', 'conversation.chat.markdown.fence function',
    'hookah.settings.module function', 'sidebar.session.row.trailing function', 'sidebar.session.row.hover function', 'forge.change-request.card.actions function',
    'sidebar.footer.action function', 'conversation.input.dock function', 'hookah.composer.facts function', 'conversation.hero.desk function', 'sidebar.panellist.trailing function',
    'sidebar.brand.mark function -1', 'sidebar.brand.name function -1', 'conversation.input.overlay function', 'conversation.hero.frame function -1'])
  assert.ok(watchers.some(w => w.target === document.body), 'the working-group watch observes the page')
  // The browser tab: dsh writes its product name behind every session title.
  assert.equal(document.title, 'Hookah Harness')
  document.title = 'DeepSeek Harness notes — DeepSeek Harness'
  watchers.find(w => w.target === tabTitle).fn()
  assert.equal(document.title, 'DeepSeek Harness notes — Hookah Harness')
  assert.deepEqual(home(), ['Hookah', './apple-touch-icon.png?light'])
  scheme.matches = true
  for (const run of scheme.heard) run()
  assert.deepEqual(home(), ['Hookah', './apple-touch-icon.png?dark'])
  assert.match(tabIcon.href, /^data:image\/svg\+xml.*prefers-color-scheme/)
  // Spec 0051 row 17: a plugin that keeps its own look loses its word, and all of them have one until the setting is known.
  const worn = () => document.documentElement.dataset.hookahUi
  assert.equal(worn(), 'requests insights')
  for (const [status, stock, left] of [['loading', ['insights'], 'requests insights'], ['ready', ['insights', 'artifacts', 'other'], 'requests'], ['ready', ['requests', 'insights'], ''], ['ready', undefined, 'requests insights']]) { form.tell(status, stock); assert.equal(worn(), left) }
  assert.equal(head.children.length, 1)
  assert.equal(head.children[0].dataset.plugin, 'hookah-ui')
  const css = head.children[0].textContent
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
  // Spec 0009 row 1: one unbalanced brace or :is( list swallows every later rule.
  const count = (s, ch) => s.split(ch).length - 1
  assert.equal(count(bare, '{'), count(bare, '}'), 'unbalanced braces')
  for (const [, prelude] of bare.matchAll(/([^{}]+)\{/g)) {
    const p = prelude.trim()
    assert.equal(count(p, '('), count(p, ')'), `unbalanced parentheses: ${p.slice(0, 60)}`)
    if (p.startsWith('@keyframes')) assert.match(p, /^@keyframes hookah-ui-/)
    if (p.startsWith('@') || /^(from|to|\d+%)(\s*,\s*(from|to|\d+%))*$/.test(p)) continue
    for (const selector of topLevel(p))
      assert.match(selector.trim(), /^html\[data-hookah-ui(~=(requests|insights))?\]/, `unscoped rule: ${selector.trim().slice(0, 60)}`)
  }

  disposers.forEach(dispose => dispose())
  assert.equal(document.title, 'DeepSeek Harness notes — DeepSeek Harness')
  assert.equal(tabIcon.href, './favicon.svg')
  assert.deepEqual([home(), scheme.heard.size], [['DSH', './apple-touch-icon.png'], 0])
  assert.equal(head.children.length, 0)
  for (const s of sprite.children) {
    assert.equal(s.innerHTML, '<path d="dsh"></path>')
    assert.equal(s.attributes.map(a => a.name).join(), 'id,viewBox')
  }
  assert.equal(recreated.attr('viewBox'), '0 0 16 16')
  assert.equal('hookahUi' in document.documentElement.dataset, false)
  assert.equal(heard.size, 0)
  assert.equal(listening.size, 0, 'no listener is left on the page')
  assert.equal(watchers.some(w => w.target === document.body), false)
})
