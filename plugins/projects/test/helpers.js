/** Shared stand-ins for the tests: a temp dir, a fake Cordis context, and a hook runtime for the client. */
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const tmp = () => realpathSync(mkdtempSync(join(tmpdir(), 'hui-')))
/** One criterion, as every spawn by the tool must carry (0122 row 1). */
export const CRITERIA = Object.freeze([{ id: 'A1', text: 'it works', check: 'npm test' }])
/** What Hookah steers to a coordinator (0153 row 1); the stand-ins file it with the other messages the coordinator got. */
export const isNews = (m) => ['projects-report', 'projects-pr-wait'].includes(m.source.kind)
// ponytail: a build server is slower and shared, so what these tests give git and timers to finish is longer there; `until` where that fails too.
const PATIENCE = process.env.CI ? 4 : 1
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms * PATIENCE))
/** Waits for what must come, however slow the machine; after five seconds the assertion that follows says what is missing. */
export const until = async (there) => { for (let i = 0; i < 500 && !there(); i++) await wait(10) }

/** A minimal stand-in for the Cordis context apply() receives. */
export function fakeCtx(services = {}) {
  // A service's own parts have names of their own, such as forge:status for ctx.forge.status.
  const get = (name) => services[name] ?? (name.includes(':') ? name.split(':').reduce((of, part) => of?.[part], services) : undefined)
  const listeners = {}
  const handlers = {}
  const disposers = []
  const ctx = {
    logger: { warn: () => {}, info: () => {} },
    effect: (fn) => { disposers.push(fn()) },
    on: (name, fn) => {
      (handlers[name] ??= []).push(fn)
      listeners[name] ??= async (...args) => { for (const handler of handlers[name]) await handler(...args) }
    },
    get,
    inject: (names, fn) => { if (names.every(get)) fn(ctx) },
    ...services,
    listeners,
    // Each event's handlers in order, for a waterfall such as agent/pre-step whose return value matters.
    handlers,
    dispose: () => disposers.forEach((d) => typeof d === 'function' && d()),
  }
  return ctx
}

/** Providers' service with the prices a test gives it; give() waits until those who watch have been told. */
export function pricesStub(...given) {
  const watchers = new Set()
  const full = (list) => list.map((price) => (price.miss === undefined ? price : { hours: '', peakFactor: 1, ...price }))
  return {
    adopted: [],
    prices: async () => full(given),
    async adopt(list) { this.adopted.push(...list); given = [...given, ...list] },
    watch: (fn) => { watchers.add(fn); return () => watchers.delete(fn) },
    give: async (...next) => { given = next; await Promise.all([...watchers].map((fn) => fn())) },
  }
}

/** React hooks per component position, enough to click through the modals; effects run once, cleanups on unmount. */
export function hookRuntime() {
  const states = new Map()
  const cleanups = new Map()
  let current
  let visited
  const slot = (init) => {
    const k = current.i++
    if (!(k in current.slots)) current.slots[k] = init()
    return k
  }
  const React = {
    // As React does, a component receives its children as props.children.
    createElement: (type, props, ...children) => ({ type, props: { ...props, children }, children: children.flat() }),
    useState: (initial) => {
      const { slots } = current
      const k = slot(() => (typeof initial === 'function' ? initial() : initial))
      return [slots[k], (v) => { slots[k] = typeof v === 'function' ? v(slots[k]) : v }]
    },
    // Runs at the mount and when a dependency changed; one without dependencies runs once.
    useEffect: (fn, deps) => {
      const id = current.id
      const k = slot(() => ({ pending: true }))
      if (current.slots[k].pending || deps?.some((dep, i) => !Object.is(dep, current.slots[k].deps[i]))) {
        cleanups.get(`${id}#${k}`)?.()
        cleanups.delete(`${id}#${k}`)
        Object.assign(current.slots[k], { pending: false, deps })
        const cleanup = fn()
        if (typeof cleanup === 'function') cleanups.set(`${id}#${k}`, cleanup)
      }
    },
    get useLayoutEffect() { return React.useEffect },
    useId: () => { const id = current.id; return `${id}#${slot(() => 0)}` },
    useRef: (initial = null) => current.slots[slot(() => ({ current: initial }))],
    // A context holds the last Provider value: the tree has one Provider, expanded depth first.
    createContext: (value) => {
      const context = { value }
      context.Provider = function Provider({ value: next, children }) { context.value = next; return children }
      return context
    },
    useContext: (context) => context.value,
    useSyncExternalStore: (subscribe, getSnapshot) => { React.useEffect(() => subscribe(() => {}), [subscribe]); return getSnapshot() },
    Fragment: function Fragment({ children }) { return children },
  }
  /** The host tree with every function component expanded, each keeping its hooks under its position. */
  const expand = (node, path) => {
    if (node === null || node === undefined || node === false || typeof node !== 'object') return node
    if (Array.isArray(node)) return node.map((child, i) => expand(child, `${path}[${child?.props?.key ?? i}]`))
    if (typeof node.type === 'function') {
      const id = `${path}/${node.type.name}`
      visited.add(id)
      if (!states.has(id)) states.set(id, [])
      const outer = current
      current = { id, slots: states.get(id), i: 0 }
      const out = node.type(node.props)
      current = outer
      return expand(out, id)
    }
    return { ...node, children: node.children.map((child, i) => expand(child, `${path}/${node.type}[${child?.props?.key ?? i}]`)) }
  }
  const unmount = (keep) => {
    for (const id of [...states.keys()].filter((id) => !keep.has(id))) {
      states.delete(id)
      for (const [key, cleanup] of cleanups) if (key.startsWith(`${id}#`)) { cleanups.delete(key); cleanup() }
    }
  }
  return {
    React,
    render: (Page, props) => {
      visited = new Set()
      const tree = expand(React.createElement(Page, props), '')
      unmount(visited)
      return tree
    },
    unmount: () => unmount(new Set()),
  }
}

export const nodes = (tree) => (tree === null || typeof tree !== 'object' ? [] : Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...tree.children.flatMap(nodes)])
export const textOf = (tree) => (tree === null || tree === undefined || tree === false ? '' : typeof tree !== 'object' ? String(tree)
  : Array.isArray(tree) ? tree.map(textOf).join(' ') : tree.type === 'style' ? '' : tree.children.map(textOf).join(' '))
export const settle = () => new Promise((resolve) => setImmediate(resolve))
/** ctx.layout as the panel uses it: the selected main panel, its listeners, and every selectPanel call. */
export function layoutStub() {
  const listeners = new Set()
  const layout = {
    active: 'hookah-projects', selected: [],
    panelInfo: { subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn) }, getSnapshot: () => ({ activePanelId: layout.active }) },
    selectPanel: (id) => { layout.selected.push(id); layout.active = id },
    // What DSH does on its own, such as clearing an archived session it last showed.
    set: (id) => { layout.active = id; for (const fn of listeners) fn() },
  }
  return layout
}
export const pills = (tree) => nodes(tree).filter((n) => n.props['aria-haspopup'] === 'menu')
export const menuItems = (tree) => nodes(tree).filter((n) => n.props.role === 'menuitem')

/** dsh's shared controls as the page sees them: plain elements with the same props, no portal and no keyboard handling. */
const controls = (h) => new Proxy({
  Button: function Button({ variant = 'primary', size: _size, icon, children, ...rest }) { return h('button', { ...rest, 'data-variant': variant }, icon, children) },
  Input: function Input({ icon, className, ...rest }) { return h('span', { className }, icon, h('input', rest)) },
  // As dsh's: true only when the browser took the text.
  MarkdownText: function MarkdownText({ text }) { return h('article', null, text) },
  writeClipboard: async (text) => { try { await navigator.clipboard.writeText(text); return true } catch { return false } },
  Switch: function Switch({ checked, onChange, label, ...rest }) { return h('button', { ...rest, role: 'switch', 'aria-label': label, 'aria-checked': checked, onClick: () => onChange(!checked) }) },
  // Headings as they stand; a row's submenu right after it, as if open.
  Menu: function Menu({ open, anchor, items, footer = [], search, selectedId, selectedIds = [selectedId], onSelect }) {
    const rows = [...items, ...footer].flatMap((item) => [item, ...item.submenu ?? []]).filter(({ type }) => type !== 'separator')
    return [anchor, open && search && h('input', { 'aria-label': search.label, value: search.value, onChange: (event) => search.onChange(event.target.value) }), open && h('div', { role: 'menu' }, rows.map(({ id, type, text, label, disabled }) => type === 'label' ? h('div', { key: id, role: 'presentation' }, text)
      : h('div', { key: id, role: 'menuitem', disabled, 'data-selected': selectedIds.includes(id), onClick: () => onSelect(id) }, label)))]
  },
  Tooltip: function Tooltip({ label, children }) { return [children, h('span', { role: 'tooltip' }, label)] },
  Modal: function Modal({ title, closeLabel, onClose, footer, className, headless, children }) {
    if (headless) return h('div', { role: 'dialog', className, 'aria-label': title }, children)
    return h('div', { role: 'dialog', className, 'aria-label': title }, title, h('button', { 'aria-label': closeLabel, onClick: onClose }), h('div', {}, children), h('footer', {}, footer))
  },
}, { get: (own, name) => own[name] ?? (String(name).startsWith('Icon') ? () => h('svg', {}) : undefined) })

/** The built browser half, evaluated anew, over `React`; `required` lists what it asked the module table for. */
export function loadClient(React, required = [], built = new URL('../lib/client.js', import.meta.url)) {
  // apply() puts the stylesheet on the page.
  globalThis.document ??= { querySelectorAll: () => [], createElement: () => ({ dataset: {}, remove() {} }), head: { appendChild() {} } }
  let mod
  new Function('window', readFileSync(built, 'utf8'))({ __ModuleLoader__: { load: (m) => { mod = m } } })
  const jsx = (type, props, key) => ({ type, props: key === undefined ? props : { ...props, key }, children: [props.children].flat() })
  const table = { react: React, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: React.Fragment }, '@deepseek-ai/dsh-client-ui-primitives/client': controls(React.createElement) }
  return { id: mod.id, api: mod.factory((name) => { required.push(name); return table[name] }) }
}
