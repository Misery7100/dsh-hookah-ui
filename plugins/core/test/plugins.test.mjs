// The switches of the settings page (spec 0051 rows 3 and 4).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { pluginSource } from '../client/plugins.js'

/** A plugin manager with our two rows and one of somebody else. */
function world(answer = 'applied') {
  const on = { 'hookah-ui': true, 'hookah-projects': true, other: true }, asked = []
  let changed, reloads = 0
  const manager = {
    listPlugins: async () => ({ ok: true, value: Object.entries(on).map(([id, enabled]) => ({ patchId: id, entryId: `entry:${id}`, enabled })) }),
    setPluginEnabled: async (entryId, enabled) => {
      asked.push([entryId, enabled])
      if (answer === 'lost') throw new Error('connection lost')
      if (answer === 'applied') on[entryId.slice(6)] = enabled
      return answer === 'refused' ? { ok: false } : { ok: true, value: { application: answer } }
    },
  }
  const source = pluginSource([{ id: 'hookah-ui', reloads: true }, { id: 'hookah-projects' }], () => { reloads++ })
  const close = source.open(manager, listener => { changed = listener; return () => { changed = undefined } })
  const settle = () => new Promise(resolve => setTimeout(resolve))
  return { source, close, on, asked, settle, tell: () => changed?.(), get: id => source.face.getSnapshot()[id], reloads: () => reloads }
}

test('a switch writes through dsh and shows what dsh then says', async () => {
  const w = world()
  await w.settle()
  assert.deepEqual(Object.keys(w.source.face.getSnapshot()), ['hookah-ui', 'hookah-projects'])
  const press = w.source.set('hookah-projects', false)
  assert.equal(w.get('hookah-projects').busy, true)
  await w.source.set('hookah-projects', true)
  await press
  assert.deepEqual(w.asked, [['entry:hookah-projects', false]], 'one press at a time')
  const { on, busy, failed, restart } = w.get('hookah-projects')
  assert.deepEqual({ on, busy, failed, restart }, { on: false, busy: false, failed: false, restart: false })
  assert.equal(w.reloads(), 0)
})

test('every open page loads itself again once the look was switched, whoever pressed', async () => {
  const w = world()
  await w.settle()
  w.on['hookah-ui'] = false; w.tell(); await w.settle()
  assert.equal(w.reloads(), 1)
  w.tell(); await w.settle()
  assert.equal(w.reloads(), 1, 'once')
  await w.source.set('hookah-ui', true)
  assert.equal(w.reloads(), 2)
})

test('the manager goes with what is switched and comes again: the page still knows how it began', async () => {
  const w = world()
  await w.settle()
  w.close()
  assert.deepEqual(w.source.face.getSnapshot(), {}, 'without it there is no switch')
  w.source.open({ listPlugins: async () => ({ ok: true, value: [{ patchId: 'hookah-ui', entryId: 'e', enabled: false }] }) }, () => () => {})
  await w.settle()
  assert.equal(w.reloads(), 1)
})

test('what could not be done is said, and a change that waits for a restart keeps the switch where it was put', async () => {
  for (const answer of ['refused', 'lost', 'overridden']) {
    const w = world(answer)
    await w.settle(); await w.source.set('hookah-projects', false)
    assert.deepEqual([w.get('hookah-projects').on, w.get('hookah-projects').failed], [true, true], answer)
  }
  const w = world('restart-required')
  await w.settle(); await w.source.set('hookah-ui', false)
  const is = () => [w.get('hookah-ui').on, w.get('hookah-ui').restart, w.reloads()]
  assert.deepEqual(is(), [false, true, 0])
  w.tell(); await w.settle()
  assert.deepEqual(is(), [false, true, 0], 'whatever else changes')
  await w.source.set('hookah-ui', true)
  assert.deepEqual(is(), [true, false, 0], 'put back: nothing waits any more')
  await w.source.set('hookah-ui', false)
  w.on['hookah-ui'] = false; w.tell(); await w.settle()
  assert.deepEqual(is(), [false, false, 1], 'dsh was restarted')
})

/** The built browser half on a page: what it registers, and the settings page drawn as a tree of plain objects. */
function page(access = true, asked, modes = { status: 'loading' }, told) {
  const cells = [], slots = {}, focused = []
  let at = 0, entry, effects = []
  const cell = make => { const i = at++; if (!(i in cells)) cells[i] = make(); return [cells[i], value => { cells[i] = value }] }
  const element = (type, props) => ({ type, props })
  const shared = {
    react: { useState: value => cell(() => typeof value === 'function' ? value() : value), useRef: value => cell(() => ({ current: value }))[0], useId: () => 'id', useEffect: run => { effects.push(run) } },
    'react/jsx-runtime': { jsx: element, jsxs: element, Fragment: 'fragment' },
    '@deepseek-ai/dsh-client-ui-primitives/client': { Switch: 'Switch', IconChevronLeftOutlineRegular: 'svg', IconChevronRightOutlineRegular: 'svg', IconWarningOutlineRegular: 'svg' },
  }
  const styles = [], document = { createElement: () => ({ dataset: {}, remove() {} }), head: { appendChild: style => styles.push(style.textContent) } }
  vm.runInNewContext(readFileSync('plugins/core/lib/client.js', 'utf8'), { window: { __ModuleLoader__: { load: e => { entry = e } } }, document, location: { reload() {} }, __HOOKAH_UI_MODES__: told, ...asked && { [Symbol.for('hookah-harness.settings.page')]: asked } })
  const rows = { 'hookah-ui': true, 'hookah-projects': false }
  const ctx = {
    effect: run => run(), on: () => () => {}, inject: (_, run) => run(ctx),
    configForms: { get: () => ({ getSnapshot: () => modes, subscribe: () => () => {}, set: async (field, value) => { modes.sent = [field, value]; return !modes.refuses } }) },
    slots: { inject: (_, run) => run(), register: (options, component) => { slots[options.name] = { options, component }; return () => {} } },
    remoteAccess: { whenAccess: (_, run) => { if (access) run() } },
    remote: { $on: () => () => {}, pluginManager: {
      listPlugins: async () => ({ ok: true, value: Object.entries(rows).map(([id, enabled]) => ({ patchId: id, entryId: id, enabled })) }),
      setPluginEnabled: async (id, enabled) => { rows[id] = enabled; return { ok: true, value: { application: 'applied' } } },
    } },
  }
  entry.factory(id => shared[id]).apply(ctx)
  /** Every element of the page with its text, components called through. */
  const draw = () => {
    at = 0; effects = []
    const { options, component } = slots['settings.section'], { hooks, ...props } = options.inject(), all = []
    const walk = node => {
      if (node === undefined || node === null || node === false) return ''
      if (Array.isArray(node)) return node.map(walk).join('')
      if (typeof node !== 'object') return String(node)
      if (typeof node.type === 'function') { all.push({ ...node, text: '' }); return walk(node.type(node.props)) }
      const found = { ...node, text: '' }
      all.push(found)
      if (typeof node.props.ref === 'function') node.props.ref({ focus: () => focused.push(node.props.className) })
      else if (node.props.ref) node.props.ref.current = { focus: () => focused.push(node.props.className) }
      return found.text = walk(node.props.children)
    }
    walk(component({ ...props, usePlugins: pick => pick(hooks.plugins.getSnapshot()), useModes: pick => pick(hooks.modes.getSnapshot()), renderSlot: (name, _, { only }) => element('slot', { name, only }) }))
    for (const run of effects) run()
    return { all, find: (type, text = '') => all.find(e => e.type === type && (e.text + (e.props.label ?? '')).includes(text)) }
  }
  return { draw, slots, styles, focused, settle: () => new Promise(resolve => setTimeout(resolve)) }
}

test('a page asked for from elsewhere is open at once, and only that time (0158 row 20)', async () => {
  const p = page(true, 'hookah-ui')
  await p.settle()
  const all = p.draw().all
  assert.deepEqual(all.filter(e => e.type === 'slot').map(e => e.props.only), ['hookah-ui'])
})

test('the page lists each plugin with its switch, and opens what the plugin put there', async () => {
  const p = page()
  await p.settle()
  assert.deepEqual(Object.keys(p.slots['settings.section'].options.children), ['hookah.settings.module'])
  let now = p.draw()
  assert.deepEqual(now.all.filter(e => e.type === 'Switch').map(e => [e.props.label, e.props.checked]), [['Look', true], ['Projects', false]])
  assert.match(now.find('li', 'Projects').text, /Projects, threads and costs are kept\.$/, 'one that is off says what that means')
  assert.equal(now.find('Switch', 'Projects').props.describedBy, 'id')
  now.find('button', 'Look').props.onClick(); now = p.draw()
  assert.equal(now.find('slot').props.only, 'hookah-ui')
  assert.deepEqual(p.focused, ['hui-core-back'])
  now.find('button', 'Hookah Harness').props.onClick(); now = p.draw()
  assert.deepEqual(p.focused, ['hui-core-back', 'hui-core-open'], 'the keyboard is back on the row')
  now.find('button', 'Projects').props.onClick(); now = p.draw()
  assert.equal(now.find('slot'), undefined, 'one that is off has nothing to set')
  now.find('Switch').props.onChange(true); await p.settle(); now = p.draw()
  assert.equal(now.find('slot').props.only, 'hookah-projects')
})

test('the row of project sessions counts with Projects on, and says when a change was not saved (0163 row 13)', async () => {
  const modes = { status: 'ready', writable: true, value: {}, refuses: true }, p = page(true, undefined, modes), LABEL = 'Show project sessions in Code'
  await p.settle()
  assert.equal(p.draw().find('Switch', LABEL).props.disabled, true, 'Projects is off')
  p.draw().find('Switch', 'Projects').props.onChange(true); await p.settle()
  let now = p.draw().find('Switch', LABEL)
  assert.deepEqual([now.props.checked, now.props.disabled], [false, false])
  now.props.onChange(true); await p.settle()
  assert.deepEqual([modes.sent, p.draw().all.some(e => e.props.role === 'alert')], [['projectSessions', true], true])
  Object.assign(modes, { refuses: false, value: { projectSessions: true } })
  p.draw().find('Switch', LABEL).props.onChange(true); await p.settle()
  now = p.draw()
  assert.deepEqual([now.find('Switch', LABEL).props.checked, now.all.some(e => e.props.role === 'alert')], [true, false])
})

test('Modes: Chat with its folder, and Open at offers only what is on (0163 row 13)', async () => {
  const modes = { status: 'ready', writable: true, value: { openAt: 'projects' } }
  const p = page(true, undefined, modes, { chat: true, folders: ['/home/chats'], broken: 'no space left' })
  await p.settle()
  const openAt = () => { const { value, options } = p.draw().all.find(e => e.props.label === 'Open at' && e.props.options).props; return [value, ...options.map(({ id }) => id)] }
  const why = () => p.draw().all.filter(e => e.props.role === 'alert').map(e => e.text), folder = () => p.draw().find('form')?.text
  assert.deepEqual(openAt(), ['last', 'last', 'chat', 'code'], 'Projects is off')
  assert.match(folder(), /\/home\/chats/)
  assert.deepEqual(why(), ['Chat is not in the switch: no space left'])
  modes.value = { openAt: 'chat', chatFolders: ['/other', '/home/chats'] }
  assert.deepEqual([openAt()[0], why()], ['chat', []], 'another folder has not failed')
  assert.match(folder(), /\/other/)
  p.draw().find('Switch', 'Chat').props.onChange(false); await p.settle()
  assert.deepEqual(modes.sent, ['chat', false])
  modes.value = { chat: false, openAt: 'chat' }
  assert.deepEqual(openAt(), ['last', 'last', 'code'])
  assert.match(folder(), /\/home\/chats/, 'kept for when Chat is back')
})

test('Modes: one always stays on, and what belongs to a mode that is off cannot be changed (0163 row 13)', async () => {
  const modes = { status: 'ready', writable: true, value: {} }, p = page(true, undefined, modes, { chat: true, folders: ['/home/chats'] })
  await p.settle()
  const NAMES = ['Chat', 'Code', 'Files and commands in chats', 'Show project sessions in Code']
  // '+' is on, '-' off, and '!' cannot be changed.
  const look = () => { const now = p.draw(); return NAMES.map(name => { const { checked, disabled } = now.find('Switch', name).props; return (checked ? '+' : '-') + (disabled ? '!' : '') }).join(' ') }
  assert.equal(look(), '+ + - -!')
  modes.value = { code: false }; assert.equal(look(), '+! - - -!', 'Chat is the last one')
  modes.value = { chat: false, chatTools: true }; assert.equal(look(), '- +! +! -!', 'Code is the last one')
  modes.value = { chat: false, code: false }; assert.equal(look(), '- +! -! -!', 'without another mode Code is there')
  modes.value = {}; p.draw().find('Switch', 'Code').props.onChange(false); await p.settle()
  assert.deepEqual(modes.sent, ['code', false])
})

test('who may not manage plugins has no such page, and its styles reach no other plugin', () => {
  assert.deepEqual(page(false).slots, {})
  const [css] = page().styles
  for (const [, selectors] of css.matchAll(/(?:^|[{}])([^{}@]+)\{/g)) assert.doesNotMatch(selectors.replace(/:is\([^)]*\)|:not\([^)]*\)/g, ''), /(?:^|[ >+~])(?:button|p|ul|li|h[1-6]|div|header|input)\b/, selectors)
})
