import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { hookRuntime, layoutStub, loadClient, menuItems, nodes, pills, settle, textOf } from './helpers.js'
import { EN } from '../client/words.js'
import { USUAL } from '../host/values.js'

const flat = (tree) => textOf(tree).replace(/\s+/g, ' ').trim()
const inClass = (tree, name) => nodes(tree).filter((n) => String(n.props.className ?? '').split(' ').includes(name))
const nameOf = (row) => flat(inClass(row, 'hui-pj-name')[0])
const stateOf = (row) => flat(inClass(row, 'hui-pj-state')[0])
const labelOf = (n) => n.props['aria-label'] ?? flat(n)
const buttonsIn = (tree) => nodes(tree).filter((n) => n.type === 'button')

/** A component of the browser half over a polled state: the page unless `slot` names another. Clicks, picks and what each POST sent. */
/** The words' names in place of the words; a name without a word would reach the owner as it is. */
const named = (key) => { assert.ok(Object.hasOwn(EN, key), `no word for ${key}`); return key }

async function mount(state, { slot = 'main', onPost, t = named, navigatorValue, models = [], providers, presets = [] } = {}) {
  const runtime = hookRuntime(), registered = {}, opened = [], layout = layoutStub(), posted = [], copied = [], said = []
  let dictionary, menu, mode, toView, offView
  loadClient(runtime.React).api.apply({
    effect: (fn) => fn(),
    locale: { register: (_ns, d) => { dictionary = d; return () => {} }, bind: () => (key) => (t === 'en' ? dictionary.en[key] ?? key : key) },
    // What the page has only in a session: its view, made once a test goes there.
    inject: (names, fn) => {
      if (names.join() === 'sidebarRight') toView = fn
      if (names.join() === 'contextMenus') fn({ effect: (run) => run(), contextMenus: { register: (one) => { menu = one; return () => {} }, notify: (text) => { said.push(text) } } })
    },
    slots: { inject: (_owner, fn) => fn(), register: (options, component) => { registered[options.name] = { options, component } } },
    layout,
    // The look's switch, when a test sets a mode.
    get: (name) => (name === 'contextMenus' ? { opener: 'the opener' } : name === 'sessions' ? { list: { getSnapshot: () => ({ byId: Object.fromEntries((page.blank ?? []).map((id) => [id, { blank: true }])) }) } } : name === 'hookahModes' && mode !== undefined ? { getSnapshot: () => ({ mode }) } : undefined),
    uiWorkspace: { openSession: (id) => opened.push(id) },
  })
  const saved = [globalThis.fetch, Object.getOwnPropertyDescriptor(globalThis, 'navigator')]
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: navigatorValue ?? { clipboard: { writeText: async (text) => { copied.push(text) } } } })
  globalThis.fetch = async (url, init) => {
    const reply = (status, body) => ({ ok: status < 300, status, json: async () => body })
    const read = (value) => (value.error === undefined ? reply(200, value) : reply(503, value))
    if (url === '/hookah/projects/state') return reply(200, { refreshMs: 60000, ...state, defaults: { ...USUAL, coordinatorHiddenTools: [], ...state.defaults } })
    if (url === '/hookah/projects/owners') return reply(200, { refreshMs: 60000, owners: state.owners ?? Object.fromEntries((state.projects ?? []).filter((p) => p.coordinator).map(({ coordinator: { sessionId } }) => [sessionId, sessionId])) })
    if (url === '/hookah/projects/models') return read(page.models)
    if (url === '/hookah/projects/presets') return read(presets)
    if (url === '/hookah/projects/repositories') return reply(200, state.repositories ?? { items: [] })
    if (url.startsWith('/hookah/projects/project/held?')) return reply(200, { reason: state.heldBy })
    if (url === '/hookah/projects/tools') return read(state.tools ?? [])
    if (url.startsWith('/hookah/projects/memory?')) return read(state.memory)
    if (url === '/hookah/providers/state') return providers === undefined ? reply(404, {}) : reply(200, providers)
    if (url.startsWith('/hookah/projects/pulls?')) return state.pulls === undefined ? reply(503, { error: 'no forge' }) : reply(200, state.pulls)
    if (url.startsWith('/hookah/projects/session?')) {
      const owner = state.sessions?.[new URL(url, 'http://x').searchParams.get('id')]
      return owner === undefined ? reply(404, { error: 'not a session of a project' }) : reply(200, owner)
    }
    const body = JSON.parse(init.body)
    posted.push([url, body])
    // onPost answers a refusal's text, extra reply fields, or nothing.
    const answer = await onPost?.(url, body)
    return typeof answer === 'string' ? reply(400, { error: answer }) : reply(200, { ok: true, text: 'thread archived; worktree kept at /w/x; it has uncommitted changes', ...answer })
  }
  const Page = registered[slot].component
  // t: 'en' reads the module's own English dictionary.
  // What dsh gives the sidebar's list more than the page.
  const side = slot !== 'hookah.mode' ? {} : {
    usePanelInfo: (select) => select({ activePanelId: null }), useSessions: (select) => select({ byId: {} }), useMenuOpener: (select) => select(null),
    useContextMenu: () => ({ getTriggerProps: (target) => ({ 'data-target': JSON.stringify(target) }) }), renderFactorySlot: (name, { target, label }) => (target ? `${name} ${target.value.projectId} ${label}` : null),
  }
  function Whole(props) { return [runtime.React.createElement(page.Page, props), runtime.React.createElement(registered['shell.overlay'].component, { t: page.props.t, renderFactorySlot: props.renderFactorySlot })] }
  const page = {
    said, menuOf: (projectId) => menu.resolve({ projectId }),
    Page, runtime, posted, copied, opened, layout, registered, dictionary, models, tree: undefined,
    asking: new Map(), inMode: (id) => { mode = id },
    // As dsh gives it to every slot.
    props: { useSessionStatus: (select) => select(page.asking), ...side, ...registered[slot].options.inject(), t: t === 'en' ? (key) => dictionary.en[key] ?? key : t },
    // dsh's layer over everything is there with whatever stands under it.
    render() { page.tree = runtime.render(Whole, page.props); return page.tree },
    async refresh() { await settle(); page.render(); await settle(); return page.render() },
    /** The project as the view of its coordinator's session, in place of the page. */
    async inside(sessionId) {
      runtime.unmount()
      if (offView === undefined) toView({ effect: (fn) => { offView = fn() }, sidebarRight: { mounted: { getSnapshot: () => sessionId, subscribe: () => () => {} } } })
      await settle()
      await settle()
      // The header has the gear, which draws what the settings lead to and the archives (0164 row 6).
      const { options, component: View } = registered['conversation.view'], { options: head, component: Gear } = registered['conversation.session.header.utilities']
      page.Page = (props) => [runtime.React.createElement(Gear, { ...head.inject(sessionId), huiShowView: page.showView, huiShowChat: page.showChat, ...props }), runtime.React.createElement(View, props)]
      page.props = { useSessionStatus: page.props.useSessionStatus, ...options.inject(sessionId), t: page.props.t }
      page.render()
      return page.refresh()
    },
    find: (pred) => nodes(page.tree).find(pred),
    button: (label, tree = page.tree) => buttonsIn(tree).find((n) => labelOf(n) === label || flat(n) === label),
    async press(button) { await button.props.onClick({ target: { closest: () => null } }); return page.refresh() },
    click: (label) => page.press(page.button(label)),
    dialog: () => page.find((n) => n.props.role === 'dialog'),
    footer: () => nodes(page.dialog()).find((n) => n.type === 'footer'),
    /** A button of the open dialog's foot. */
    confirm: (label) => page.press(page.button(label, page.footer())),
    row: (name) => inClass(page.tree, 'hui-pj-row').find((r) => nameOf(r) === name),
    rows: () => inClass(page.tree, 'hui-pj-row').filter((r) => !r.props.className.includes('hui-pj-project')),
    projects: () => inClass(page.tree, 'hui-pj-project'),
    /** The strip's figures as read; one of them. */
    cells: () => inClass(page.tree, 'hui-pj-cell').map(flat),
    cell: (name) => inClass(page.tree, 'hui-pj-cell').find((n) => flat(n).startsWith(name)),
    /** The parts of the state beside the threads; one of them. */
    parts: () => inClass(page.tree, 'hui-pj-part').map(flat),
    part: (name) => inClass(page.tree, 'hui-pj-part').find((n) => flat(n).startsWith(name)),
    /** Give the page room for two columns. */
    async widen() { page.find((n) => n.props.className === 'hui-pj-split').props.ref({ clientWidth: 1200 }); await page.refresh() },
    /** How far a row is, and the colour of its stage. */
    track: (name) => { const { 'aria-label': label, 'data-tone': tone } = inClass(page.row(name), 'hui-pj-track')[0].props; return `${label}, ${tone}` },
    /** A row's line after its title: state, age and cost. */
    facts: (row) => ['state', 'age', 'cost'].flatMap((one) => inClass(row, `hui-pj-${one}`).slice(0, 1)).map(flat).filter(Boolean),
    /** Open or close a thread's row by its title; go to a project's page. */
    toggle: (name) => page.press(inClass(page.row(name), 'hui-pj-name')[0]),
    open: (name) => page.press(page.row(name)),
    more: () => inClass(page.tree, 'hui-pj-more')[0],
    /** The opened row's … menu: press it, giving its rows; press it and choose one. */
    async dots() { await page.press(nodes(page.more()).find((n) => n.props['aria-haspopup'] === 'menu')); return menuItems(page.more()) },
    async fromDots(text) { await page.press((await page.dots()).find((n) => flat(n) === text)) },
    /** The sections' headings as read, without what stands at their end. */
    sections: () => inClass(page.tree, 'hui-pj-sections').flatMap((n) => inClass(n, 'hui-pj-list')).map((n) => [n.props['aria-label'], ...nodes(inClass(n, 'hui-pj-head')[0]).filter((one) => one.type === 'span' && !one.props.className).slice(0, 1).map(flat)].join(' ')),
    field: (label) => page.find((n) => ['input', 'textarea'].includes(n.type) && n.props['aria-label'] === label),
    async enter(label) { page.key(label, 'Enter'); return page.refresh() },
    key(label, key) { let stopped = false; page.field(label).props.onKeyDown({ key, preventDefault() {}, stopPropagation() { stopped = true } }); page.render(); return stopped },
    type(label, value) { page.field(label).props.onChange({ target: { value } }); page.render() },
    pill: (label) => pills(page.tree).find((n) => n.props['aria-label'].startsWith(`${label}: `)),
    menu(label) { page.pill(label).props.onClick(); page.render(); return menuItems(page.tree) },
    pick(label, text) { page.menu(label).find((n) => flat(n) === text).props.onClick(); page.render() },
    switched: (label) => page.find((n) => n.props.role === 'switch' && n.props['aria-label'] === label),
    alerts: () => nodes(page.tree).filter((n) => n.props.role === 'alert').map(flat),
    unmount() {
      runtime.unmount()
      offView?.()
      globalThis.fetch = saved[0]
      if (saved[1]) Object.defineProperty(globalThis, 'navigator', saved[1])
    },
  }
  page.render()
  await settle()
  page.render()
  return page
}
/** Run `body` over a mounted page and put the globals back. */
const over = async (state, options, body) => {
  const page = await mount(state, options)
  try { await body(page) } finally { page.unmount() }
}
const min = 60000
const clockOf = (at) => { const d = new Date(at); return [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':') }
const none = { provider: '', model: '' }
const localDay = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const weekOf = (now, costs, shares = []) => costs.map((cost, i) => {
  const input = shares[i] == null ? 0 : 1000
  return { day: localDay(now - (6 - i) * 86400000), cost, cacheShare: shares[i] ?? null, hit: shares[i] == null ? 0 : shares[i] * 10, input }
})
const projectOf = (id, name, extra = {}) => ({ id, name, dirs: [`/w/${id}`], preset: '', checks: {}, memory: 'MEMORY.md', threadModel: none, coordinatorModel: none, threads: [], own: {}, ...extra })
/** One time for all: threads made a millisecond apart would change places in lists sorted by age. */
const BORN = Date.now()
const threadOf = (sessionId, task, state, extra = {}) => ({ sessionId, task, state, live: true, branch: `hookah/${sessionId}`, worktree: `/w/${sessionId}`, dir: '/w/dot', createdAt: BORN, ...extra })

test('a project in the sidebar has a menu: only what can act, and each entry does what its page does (0165 row 14)', async () => {
  const led = (sessionId, more) => ({ sessionId, state: 'idle', live: true, ...more })
  const projects = [
    projectOf('dot', 'Dot', { coordinator: led('hub', { context: 86200 }), threads: [threadOf('t1', 'a', 'resolved'), threadOf('t2', 'b', 'working'), threadOf('t3', 'c', 'resolved')] }),
    projectOf('new', 'New', { coordinator: led('n1') }), projectOf('own', 'Own', { pausedAt: 1, pauseReason: 'owner', coordinator: led('o1', { context: 9000 }) }),
    projectOf('bare', 'Bare'), projectOf('move', 'Move', { coordinator: led('m1'), rollover: { from: 'm1' } }), projectOf('raw', 'Raw', { coordinator: led('r1') }), projectOf('old', 'Old', { archivedAt: '2026-01-01T00:00:00Z', coordinator: led('x1', { state: 'archived' }), threads: [threadOf('t9', 'z', 'resolved')] }),
  ]
  let refuse
  await over({ projects }, { slot: 'hookah.mode', t: 'en', onPost: () => refuse }, async (page) => {
    page.blank = ['r1']
    assert.deepEqual(page.menuOf('raw').map((one) => one.id), ['settings', 'rollover', 'pause', 'archive', 'delete'], 'nothing to show before its first message')
    const entries = (id) => page.menuOf(id).map(({ id: one, separatorBefore }) => (separatorBefore ? `| ${one}` : one)), choose = async (id, one) => { await page.menuOf(id).find((entry) => entry.id === one).run(); await page.refresh() }
    assert.deepEqual(entries('dot'), ['settings', 'show', '| rollover', 'pause', 'resolved', '| archive', 'delete'])
    assert.deepEqual([entries('new'), entries('own'), entries('bare'), entries('move'), entries('old'), entries('gone')], [
      ['settings', 'show', '| rollover', 'pause', '| archive', 'delete'], ['settings', 'show', '| resume', '| archive', 'delete'], ['settings', 'show', '| pause', '| archive', 'delete'],
      ['settings', 'show'], ['settings', 'show', '| unarchive', 'delete'], [],
    ])
    assert.deepEqual(['rollover', 'resolved'].map((id) => page.menuOf('dot').find((one) => one.id === id).label), ['Roll over now · 86K used', 'Archive 2 resolved threads…'])
    assert.equal(page.menuOf('new').find((one) => one.id === 'rollover').label, 'Roll over now', 'no figure yet')
    assert.equal(page.menuOf('dot').find((one) => one.id === 'delete').danger, true)
    for (const { icon } of page.menuOf('dot')) assert.match(icon.key, /^hookah\.[a-z]+$/)
    // On the row: the gestures and dsh's own button, for the same project.
    const [row] = inClass(page.tree, 'hui-pj-side-row')
    assert.deepEqual([flat(row), row.props['data-target']], ['Bare No coordinator', '{"kind":"hookahProject","value":{"projectId":"bare"}}'])
    assert.equal(flat(inClass(page.tree, 'hui-pj-side-more')[0]), 'contextMenu.button bare More for Bare')
    assert.ok(flat(page.tree).includes('Move Rolling over'))
    // The dialogs stand here, with no page of Projects on screen.
    await choose('dot', 'settings')
    assert.equal(page.dialog().props['aria-label'], 'Project settings')
    await page.click('Close')
    assert.equal(page.dialog(), undefined)
    await choose('dot', 'delete')
    assert.equal(page.dialog().props['aria-label'], 'Delete Dot?')
    await page.confirm('Cancel')
    await choose('dot', 'archive')
    assert.equal(page.dialog().props['aria-label'], 'Archive Dot?')
    await page.confirm('Cancel')
    await choose('dot', 'resolved')
    await page.confirm('Archive')
    await page.refresh()
    assert.deepEqual(page.posted.splice(0).map(([url, body]) => [url, body.sessionId]), ['t1', 't3'].map((id) => ['/hookah/projects/thread/archive', id]))
    await page.confirm('Close')
    for (const [id, one] of [['dot', 'rollover'], ['dot', 'pause'], ['own', 'resume'], ['old', 'unarchive']]) await choose(id, one)
    assert.deepEqual(page.posted.splice(0), [['rollover', { projectId: 'dot' }], ['pause', { projectId: 'dot', paused: true }], ['pause', { projectId: 'own', paused: false }], ['archive', { projectId: 'old', archived: false }]].map(([url, body]) => [`/hookah/projects/project/${url}`, body]))
    assert.deepEqual(page.said, [])
    refuse = 'no turn free'
    await choose('dot', 'rollover')
    assert.deepEqual(page.said, ['Not rolled over: no turn free'])
    // The project: its page, or the coordinator's session with the view chosen in its header, once.
    await choose('bare', 'show')
    assert.deepEqual([page.opened, page.layout.panelInfo.getSnapshot().activePanelId], [[], 'hookah-projects'])
    await choose('dot', 'show')
    assert.deepEqual(page.opened, ['hub'])
    const views = []
    page.showView = (view) => { views.push(view) }
    await page.inside('hub')
    assert.deepEqual(views, ['hookah-project'])
    await page.inside('hub')
    assert.equal(views.length, 1, 'once: the view the reader picks after that stays')
  })
})

test('an archive from the sidebar brings the page only when it takes the session on screen along (0165 row 14)', async () => {
  const projects = ['dot', 'two'].map((id) => projectOf(id, id, { coordinator: { sessionId: `hub-${id}`, state: 'idle', live: true }, threads: [threadOf(`t-${id}`, 'a', 'resolved')] }))
  const archive = async (page, id, one) => {
    await page.menuOf(id).find((entry) => entry.id === one).run()
    await page.refresh()
    await page.confirm('archive')
    page.layout.set(null)
    await new Promise((done) => setTimeout(done, 5))
    const { selected } = page.layout
    page.layout.selected = []
    await page.refresh()
    // What became of the threads stays to be read.
    if (one === 'resolved') await page.confirm('done')
    return selected
  }
  const own = (id) => ({ projectId: id, name: id, coordinator: `hub-${id}` })
  await over({ projects, sessions: { 't-dot': own('dot') } }, { slot: 'hookah.mode' }, async (page) => {
    const { options, component: Back } = page.registered['conversation.session.header.actions'], Side = page.Page, { createElement } = page.runtime.React
    const shows = async (id) => { page.runtime.unmount(); page.Page = (props) => [createElement(Side, props), createElement(Back, { ...options.inject(id), t: props.t })]; page.render(); await page.refresh(); await page.refresh() }
    // Nothing of a project on screen: a chat, or a page of dsh's.
    await shows('other')
    assert.deepEqual([await archive(page, 'dot', 'archive'), await archive(page, 'dot', 'resolved')], [[], []])
    // A thread's session: its own project's archive, or its own, and no other's.
    await shows('t-dot')
    assert.deepEqual([await archive(page, 'two', 'archive'), await archive(page, 'two', 'resolved')], [[], []])
    assert.deepEqual(await archive(page, 'dot', 'resolved'), ['hookah-projects'])
    assert.deepEqual(await archive(page, 'dot', 'archive'), ['hookah-projects'])
  })
})

test('a rollover puts the new coordinator where the old one was on screen, in its view and with what was typed (0165 row 20)', async () => {
  // Each time a coordinator on screen, then what the reader does; its successor starts blank and is opened with its first message.
  const roll = async ({ viewed = true, meanwhile = () => {} }) => {
    const out = {}
    const byId = { hub: { id: 'hub' }, w1: { id: 'w1' }, fresh: { id: 'fresh', blank: true } }, told = new Set(), moved = [], released = []
    const change = async () => { for (const fn of [...told]) fn(); await settle() }
    const sessions = { list: { getSnapshot: () => ({ byId }), subscribe: (fn) => { told.add(fn); return () => told.delete(fn) } }, retain: (id) => { if (!byId[id]) throw new Error('unknown'); return { release: () => released.push(id) } } }
    await inSession({ project: ledOf(), owners: { hub: 'hub' }, sessions }, async ({ ctx, slots, mounted, opened, runtime, said }) => {
      ctx.layout.set(null)
      mounted.set('hub')
      await settle()
      const { component: Gear, options: head } = slots.get('conversation.session.header.utilities'), view = slots.get('conversation.view')
      const { createElement } = runtime.React, shown = []
      const draw = (id, withView) => runtime.render(() => [createElement(Gear, { ...head.inject(id), huiMoveDraft: (to) => moved.push([id, to]), huiShowView: (one) => shown.push(one) }),
        withView && createElement(view.component, { ...view.options.inject(id), useSessionStatus: (select) => select(new Map()) })], {})
      draw('hub', viewed)
      await settle()
      draw('hub', viewed)
      said.owners = { hub: 'next', next: 'next' }
      byId.next = { id: 'next', blank: true }
      await change()
      await new Promise((done) => setTimeout(done, 20))
      assert.deepEqual(opened, [], 'not before its first message')
      await meanwhile({ mounted, layout: ctx.layout })
      byId.next = { id: 'next', blank: false }
      await change()
      await new Promise((done) => setTimeout(done, 350))
      await settle()
      runtime.unmount()
      draw('next', false)
      await settle()
      Object.assign(out, { opened: [...opened], moved, released, shown })
    })
    return out
  }
  const went = { opened: ['next'], moved: [['hub', 'next']], released: ['next'], shown: ['hookah-project'] }, stayed = { opened: [], moved: [], released: [], shown: [] }
  assert.deepEqual(await roll({}), went)
  assert.deepEqual(await roll({ viewed: false }), { ...went, shown: [] }, 'from Chat to Chat')
  assert.deepEqual(await roll({ meanwhile: ({ mounted }) => mounted.set('fresh') }), { ...went, moved: [] }, 'dsh left the archived one for a blank one first')
  assert.deepEqual(await roll({ meanwhile: ({ mounted }) => mounted.set('w1') }), stayed, 'the reader opened another session')
  assert.deepEqual(await roll({ meanwhile: ({ layout }) => layout.set('settings') }), stayed, 'or a page')
})

test('client module: React and dsh\'s controls come from the module table; the slots it registers', () => {
  const required = [], registered = {}
  const { id, api } = loadClient(hookRuntime().React, required)
  assert.equal(id, 'hookah-projects')
  assert.deepEqual([...new Set(required)].sort(), ['@deepseek-ai/dsh-client-ui-primitives/client', 'react', 'react/jsx-runtime'])
  let dictionary
  api.apply({
    effect: (fn) => fn(), inject: () => {}, layout: layoutStub(),
    locale: { register: (_ns, d) => { dictionary = d; return () => {} }, bind: () => (key) => key },
    slots: { inject: (_owner, fn) => fn(), register: (options, component) => { registered[options.name] = { options, component } } },
  })
  assert.deepEqual([registered['sidebar.panellist'].options.id, registered['sidebar.panellist'].options.label()], ['hookah-projects', 'title'])
  assert.equal(dictionary.en.title, 'Projects', 'the sidebar label')
  assert.equal(registered.main.options.key, 'hookah-projects')
  assert.equal(registered['hookah.settings.module'].options.id, 'hookah-projects', 'its part of the package\'s settings page (0051 row 3)')
  assert.equal(registered['settings.section'], undefined, 'and no page of its own')
})

test('in the look\'s sidebar Projects is a mode, and an entry of the list only without it (0163 rows 9, 11, 16)', async () => {
  const saved = globalThis.fetch, listed = new Set(), slots = {}, panels = [], opened = [], logged = mock.method(console, 'error', () => {})
  const state = { projects: [projectOf('dot', 'Dot', { coordinator: { sessionId: 'c1', state: 'idle' }, threads: [threadOf('t1', 'a', 'idle'), threadOf('t9', 'b', 'archived')] }), projectOf('new', 'New', { coordinator: { sessionId: 'new', state: 'idle' }, threads: [] })] }
  let mode, over, gone = 0
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => ({ refreshMs: 60000, ...url.endsWith('/owners') ? { owners: { c1: 'c1', t1: 'c1' } } : structuredClone(state) }) })
  const marks = new Map(), status = { getSnapshot: () => marks, subscribe: () => () => {} }
  const ctx = {
    effect: (fn) => fn(), layout: { ...layoutStub(), selectPanel: (id) => { panels.push(id) } }, uiWorkspace: { openSession: (id) => { opened.push(id) } },
    locale: { register: () => () => {}, bind: () => (key) => key },
    slots: { inject: (_owner, fn) => fn(), register: (options, component) => { slots[options.name] = { options, component }; listed.add(options.name); return () => { listed.delete(options.name) } } },
    inject: (names, fn) => { if (names[0] === 'hookahModes') fn({ ...ctx, effect: (run) => { over = run() }, uiSession: { sessionStatus: status }, hookahModes: { register: (entry) => { mode = entry; return () => { gone += 1 } } } }) },
  }
  try {
    loadClient(hookRuntime().React).api.apply(ctx)
    assert.deepEqual([listed.has('sidebar.panellist'), slots['hookah.mode'].options.id, mode.id, mode.panel, mode.label(), mode.first.label()], [false, 'projects', 'projects', 'hookah-projects', 'title', 'newProject'])
    assert.equal(mode.holds('t1'), undefined, 'not known yet')
    const stops = [mode.heard(() => {}), mode.waits.subscribe(() => {})]
    await settle()
    assert.deepEqual(['t1', 'c1', 'new', 'chat', 'toString'].map(mode.holds), [true, true, true, false, false], 'one that has its row before its owner too')
    assert.equal(mode.waits.getSnapshot(), undefined)
    marks.set('t1', { pendingInteraction: 'question' })
    assert.equal(mode.waits.getSnapshot(), 'asks', 'a thread asks')
    mode.open()
    mode.first.run()
    assert.deepEqual([panels, opened], [['hookah-projects', 'hookah-projects'], []])
    mode.top.run()
    assert.deepEqual([mode.top.label(), panels.pop()], ['title', 'hookah-projects'], 'the name above: the start screen, no dialog (row 8)')
    // Back to the session it had, unless that is on screen or archived (row 36).
    for (const [last, shown] of [['t1', false], ['c1', false], ['t1', true], ['t9', false]]) mode.open(last, shown)
    assert.deepEqual([panels.length, opened], [4, ['t1', 'c1']])
    for (const stop of stops) stop()
    over()
    assert.deepEqual([gone, listed.has('sidebar.panellist')], [1, true], 'the look is off: the entry is back')
  } finally {
    globalThis.fetch = saved
    logged.mock.restore()
  }
})

test('the page with no projects, and when the host cannot be read', async () => {
  await over({ projects: [] }, {}, (page) => assert.match(textOf(page.tree), /empty/))
  await over({ get projects() { throw new Error('gone') } }, {}, (page) => assert.deepEqual(page.alerts(), ['loadFailed']))
})

test('session owners: read only while the sidebar has the service, set at each read, kept over a failure, cleared at the end (0144 rows 3-4)', async () => {
  const start = (service) => {
    const disposers = []
    const ctx = {
      effect: (fn) => { disposers.push(fn()) },
      locale: { register: () => () => {}, bind: () => (key) => key },
      slots: { inject: (_owner, fn) => fn(), register: () => {} },
      layout: layoutStub(),
      inject: (names, fn) => { if (names.every((n) => n === 'sessionOwners' && service !== undefined)) fn({ ...ctx, sessionOwners: service }) },
    }
    loadClient(hookRuntime().React).api.apply(ctx)
    return () => disposers.forEach((dispose) => dispose?.())
  }
  const saved = globalThis.fetch
  const reads = []
  let reply = async () => ({ ok: true, status: 200, json: async () => ({ refreshMs: 50, owners: { t1: 'c1', c1: 'c1' } }) })
  globalThis.fetch = (url, init) => { reads.push([url, init.signal]); return reply() }
  const logged = mock.method(console, 'error', () => {})
  mock.timers.enable({ apis: ['setTimeout'] })
  const next = async (ms) => { mock.timers.tick(ms); await settle() }
  try {
    start(undefined)()
    assert.equal(reads.length, 0, 'nothing is asked without the service')

    const said = []
    const stop = start({ set: (source, owners) => { said.push([source, owners]); return () => said.push('cleared') } })
    await settle()
    assert.deepEqual([reads.map(([url]) => url), said], [['/hookah/projects/owners'], [['hookah-projects', { t1: 'c1', c1: 'c1' }]]], 'at once, with no panel open')

    reply = async () => ({ ok: true, status: 200, json: async () => ({ refreshMs: 50, owners: { t1: 'c2', c2: 'c2' } }) })
    await next(49)
    assert.equal(reads.length, 1)
    await next(1)
    assert.deepEqual(said.at(-1), ['hookah-projects', { t1: 'c2', c2: 'c2' }], 'again every refreshMs')

    reply = async () => ({ ok: false, status: 503, json: async () => ({}) })
    await next(50)
    assert.deepEqual([reads.length, said.length], [3, 2], 'a failed read keeps the last map')
    assert.deepEqual(logged.mock.calls.map(({ arguments: [text, error] }) => [text, error.message]), [['hookah-projects: session owners not set:', 'HTTP 503']])
    await next(4999)
    assert.equal(reads.length, 3)
    let answer
    reply = () => new Promise((resolve) => { answer = resolve })
    await next(1)
    assert.equal(reads.length, 4, 'tried again after 5 seconds')

    stop()
    assert.deepEqual([said.length, said.at(-1), reads.at(-1)[1].aborted], [3, 'cleared', true])
    answer({ ok: true, status: 200, json: async () => ({ refreshMs: 50, owners: { t1: 'c3' } }) })
    await settle()
    await next(5000)
    assert.deepEqual([said.length, reads.length], [3, 4], 'a read that ends late sets nothing, and none follows')

    reply = async () => ({ ok: true, status: 200, json: async () => ({ refreshMs: 50, owners: {} }) })
    start({ set: () => { throw new Error('changed') } })
    await settle()
    assert.equal(logged.mock.calls.at(-1).arguments[1].message, 'changed', 'an error of the service itself is not lost')
  } finally {
    mock.timers.reset()
    logged.mock.restore()
    globalThis.fetch = saved
  }
})

test('session owners: read at once when dsh has a session they may name (0163 row 11)', async () => {
  const saved = globalThis.fetch, told = new Set(), said = []
  let reads = 0, byId = { old: { id: 'old' } }, owners = { c1: 'c1' }
  globalThis.fetch = async () => { reads += 1; return { ok: true, status: 200, json: async () => ({ refreshMs: 60000, owners }) } }
  const has = async (id, more) => { byId = { ...byId, [id]: { ...byId[id], id, ...more } }; for (const tell of told) tell(); await settle(); return reads }
  const stops = [], ctx = {
    effect: (fn) => { stops.push(fn()) }, locale: { register: () => () => {}, bind: () => (key) => key }, layout: layoutStub(),
    slots: { inject: (_owner, fn) => fn(), register: () => {} },
    inject: (names, fn) => { if (names[0] === 'sessionOwners') fn({ ...ctx, sessionOwners: { set: (_source, map) => { said.push(map); return () => {} } }, sessions: { list: { getSnapshot: () => ({ byId }), subscribe: (tell) => { told.add(tell); return () => told.delete(tell) } } } }) },
  }
  try {
    loadClient(hookRuntime().React).api.apply(ctx)
    await settle()
    assert.equal(reads, 1, 'those there from the start are in the first read')
    owners = { c1: 'c1', t1: 'c1' }
    assert.equal(await has('t1', { blank: true }), 2)
    assert.deepEqual(said.at(-1), owners)
    assert.equal(await has('t1', { blank: false }), 2, 'named already')
    assert.equal(await has('chat', { blank: true }), 3)
    assert.equal(await has('chat', { title: 'x' }), 3, 'seen')
    assert.equal(await has('chat', { blank: false }), 4, 'its first message')
    assert.equal(await has('sub', { origin: 'subagent' }), 4, 'never a row')
    for (const stop of stops) stop?.()
    assert.equal(told.size, 0)
  } finally {
    globalThis.fetch = saved
  }
})

test('panel state: a read its own unmount aborted shows no error, then or when the page is back', async () => {
  const runtime = hookRuntime(), { React } = runtime
  let Page
  loadClient(React).api.apply({
    effect: (fn) => fn(), inject: () => {},
    locale: { register: () => () => {}, bind: () => (key) => key },
    slots: { inject: (_owner, fn) => fn(), register: (options, component) => { if (options.name === 'main') Page = component } },
    layout: layoutStub(),
  })
  const saved = globalThis.fetch
  globalThis.fetch = (_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
  try {
    runtime.render(Page, { useSessionStatus: () => new Map(), t: (key) => key })
    runtime.unmount()
    await settle()
    const alerts = nodes(runtime.render(Page, { useSessionStatus: () => new Map(), t: (key) => key })).filter((n) => n.props?.role === 'alert')
    assert.deepEqual(alerts, [])
    runtime.unmount()
    await settle()
  } finally {
    globalThis.fetch = saved
  }
})

/** The settings of the first project: its pages, and what they sent. */
const settingsOf = (page) => {
  const nav = () => nodes(page.dialog()).find((n) => n.type === 'nav')
  return {
    nav, go: (id) => page.press(buttonsIn(nav()).find((n) => flat(n).startsWith(id))),
    start: async () => { await page.open('Dot'); await page.click('settingsOf') },
    sent: () => page.posted.splice(0).map(([url, { id, ...body }]) => { assert.deepEqual([url, id], ['/hookah/projects/project', 'dot']); return body.follow ? body : body.changes }),
    leave: async (label) => { page.field(label).props.onBlur(); await page.refresh() },
    choose: async (label, text) => { page.pick(label, text); await page.refresh() },
    back: (name) => page.button(`useShared: ${name}`, page.dialog()),
  }
}

test('project settings: six pages, saved as you go: a choice at once, a text when it is left or the window closes; a refusal is told and a refused choice goes back (0165 row 8)', async () => {
  const project = projectOf('dot', 'Dot', {
    dirs: ['/r', '/s'], home: '/h/dot', checks: { '/r': 'npm test', '/s': 'make' },
    checkFiles: { '/r': ['jest.config.js'], '/s': ['Makefile'] }, reviewSkip: { '/s': ['CHANGELOG.md', 'NEWS.md'] }, own: { budgetDaily: 5, budgetWeekly: 3, threadModel: { provider: 'p', model: 'm1', effort: '' } },
  })
  let answer
  const options = { models: [{ provider: 'p', model: 'm1' }, { provider: 'q', model: 'flash', efforts: ['high', 'max'] }], presets: { error: 'no preset registry is available' }, onPost: (url) => { if (url.endsWith('/check')) return { run: options.run }; const reply = answer; answer = undefined; return reply }, run: { passed: true, seconds: 38, output: '412 passed' } }
  await over({ forge: true, pulls: { items: [], errors: [] }, subagentModels: ['p/m1'], projects: [project] }, options, async (page) => {
    const { nav, go, start, sent, leave, choose } = settingsOf(page)
    await start()
    assert.deepEqual(buttonsIn(nav()).map((n) => [flat(n), n.props['aria-current']]),
      [['generalGroup 2', 'page'], ['coordinator', undefined], ['threadList 1', undefined], ['checksGroup', undefined], ['rulesGroup', undefined], ['memory', undefined]], 'with the number of values of its own (row 9)')

    // General: the name, the folders, the budgets as texts (0119 row 3), then what ends the project.
    for (const expected of ['/h/dot', 'placesLabel', '/r', '/s', 'archiveProjectHint', 'deleteProjectHint']) assert.ok(textOf(page.dialog()).includes(expected), expected)
    page.type('name', ' Dotted ')
    assert.deepEqual(sent(), [], 'nothing is sent while it is typed')
    await leave('name')
    assert.deepEqual([sent(), page.field('name').props.value, textOf(page.dialog()).includes('saved')], [[{ name: 'Dotted' }], 'Dotted', true])
    await leave('name')
    assert.deepEqual(sent(), [], 'left unchanged, it sends nothing')
    page.type('placePlaceholder', '/half-typed')
    assert.deepEqual(['budgetDaily', 'budgetWeekly'].map((key) => [page.field(key).props.value, page.field(key).props.type]), [['$5.00', undefined], ['$3.00', undefined]])
    answer = 'daily must be a number'
    page.type('budgetDaily', 'seven')
    await leave('budgetDaily')
    assert.deepEqual([page.alerts(), page.field('budgetDaily').props.value], [['saveFailed'], 'seven'], 'what is refused stays to be mended')
    page.type('budgetDaily', ' 7.5 ')
    await leave('budgetDaily')
    page.type('budgetWeekly', '')
    await leave('budgetWeekly')
    await page.press(page.switched('pauseAtBudget'))
    assert.deepEqual([sent(), page.field('budgetDaily').props.value], [[{ budgetDaily: 'seven' }, { budgetDaily: 7.5 }, { budgetWeekly: null }, { pauseAtBudget: true }], '$7.50'])

    // Coordinator: the preset, a text while there is no list.
    await go('coordinator')
    assert.equal(page.button('rolloverOf', page.dialog()), undefined, 'there is nobody yet')
    page.type('preset', ' review ')
    await leave('preset')
    assert.deepEqual([sent(), textOf(page.dialog()).includes('presetsUnavailable')], [[{ coordinatorPreset: 'review' }], true])

    // Models: under their provider, the effort in the same menu (0162 row 21, 0131 row 17).
    assert.deepEqual(page.menu('model').map((n) => [flat(n), n.props['data-selected']]), [['inheritModel', true], ['m1', false], ['flash', false], ['rungEffort effortDefault', false]])
    assert.deepEqual(nodes(page.tree).filter((n) => n.props.role === 'presentation').map(flat), ['p', 'q'])
    menuItems(page.tree)[2].props.onClick()
    await page.refresh()
    // The keyboard starts on the chosen row: dsh's Tab picks the row it is on, so another start would change the setting.
    const focused = [], query = globalThis.document.querySelectorAll
    globalThis.document.querySelectorAll = () => [0, 1, 2].map((row) => ({ focus: () => focused.push(row) }))
    assert.deepEqual(page.menu('model').map(flat), ['inheritModel', 'm1', 'flash', 'rungEffort effortDefault', 'effortDefault', 'high', 'max'])
    await settle()
    globalThis.document.querySelectorAll = query
    assert.deepEqual(focused, [2])
    menuItems(page.tree).at(-1).props.onClick()
    await page.refresh()
    assert.equal(page.pill('model').props['aria-label'], 'model: flash · q · max')
    assert.deepEqual(sent(), [{ coordinatorModel: { provider: 'q', model: 'flash', effort: '' } }, { coordinatorModel: { provider: 'q', model: 'flash', effort: 'max' } }])
    await go('threadList')
    answer = 'unknown model'
    await choose('model', 'flash')
    assert.deepEqual([page.alerts(), page.pill('model').props['aria-label']], [['saveFailed'], 'model: m1 · p'], 'a refused choice goes back')
    sent()

    // Checks: a group per folder: the script with its numbers, check files, skip review (0139 rows 2-5, 0134 row 7, 0137 row 3).
    await go('checksGroup')
    assert.deepEqual(inClass(page.dialog(), 'hui-kit-group-title').map(flat), ['/r', '/s', 'reviewTitle', 'acceptTitle'])
    page.type('checkCommandLabel: /s', ' make check\nmake lint \n')
    assert.equal(flat(inClass(page.dialog(), 'hui-pj-script')[1].children[0]), '1 2 3')
    // Run it now saves what the field holds first; the host is told only the folder.
    const run = () => buttonsIn(page.dialog()).filter((n) => flat(n) === 'runNow')[1]
    await page.press(run())
    await page.refresh()
    assert.deepEqual(page.posted.splice(0), [['/hookah/projects/project', { id: 'dot', changes: { checks: { '/s': 'make check\nmake lint' } } }], ['/hookah/projects/project/check', { id: 'dot', dir: '/s' }]])
    options.run = { passed: false, seconds: 3, exitCode: 2, output: 'Error: no port' }
    await page.press(run())
    await page.refresh()
    assert.deepEqual([page.alerts(), flat(inClass(page.dialog(), 'hui-pj-output')[0])], [['checkFailedNow'], 'Error: no port'])
    page.posted.splice(0)
    page.type('checkFilesLabel: /r', '')
    await leave('checkFilesLabel: /r')
    page.type('reviewSkipLabel: /s', ' CHANGELOG.md ,\n\nNEWS.md,')
    await leave('reviewSkipLabel: /s')
    assert.deepEqual(sent(), [{ checkFiles: { '/r': '' } }], 'spacing and separators alone send nothing')
    // A model dsh keeps from agents says so (0147 p1#10); a warning of the host is told and the choice stays.
    answer = { warning: 'the review that runs keeps its model' }
    await choose('reviewer', 'flash')
    assert.deepEqual([nodes(page.tree).filter((n) => n.props.role === 'note').map(flat), page.alerts()], [['reviewerRefused'], ['savedWithWarning', 'checkFailedNow']])
    await page.press(page.switched('pullRequests'))
    assert.deepEqual(sent(), [{ reviewerModel: { provider: 'q', model: 'flash', effort: '' } }, { pullRequests: true }])

    // A folder removed takes its check with it; one not added yet outlives the look at other pages.
    await go('generalGroup')
    assert.equal(page.field('placePlaceholder').props.value, '/half-typed')
    await page.press(buttonsIn(page.dialog()).find((n) => n.props['aria-label'] === 'removeDir'))
    await go('checksGroup')
    assert.equal(page.field('checkCommandLabel: /r'), undefined)
    assert.deepEqual(sent(), [{ dirs: ['/s'] }])
  })
})

test('a value follows all projects until it is the project\'s own, and again by the arrow back; an emptied one goes back too (0165 row 9)', async () => {
  const shared = { rolloverTokens: 150000, maxStepsPerTurn: 100, ladder: [{ provider: 'p', model: 'm1', effort: '' }] }
  await over({ defaults: shared, projects: [projectOf('dot', 'Dot', { own: { maxStepsPerTurn: 40 } })] }, { models: [{ provider: 'p', model: 'm1' }] }, async (page) => {
    const { go, start, sent, leave, back } = settingsOf(page), greys = () => nodes(page.dialog()).filter((n) => n.props['data-follows'] === '').length
    await start()
    await go('coordinator')
    assert.deepEqual([page.field('rolloverLabel').props.value, back('rolloverLabel'), greys()], ['150K', undefined, 4], 'all four are grey, with no way back')
    page.type('rolloverLabel', '200k')
    await leave('rolloverLabel')
    assert.deepEqual([sent(), page.field('rolloverLabel').props.value, greys()], [[{ rolloverTokens: 200000 }], '200K', 3])
    await page.press(back('rolloverLabel'))
    assert.deepEqual([sent(), page.field('rolloverLabel').props.value, greys()], [[{ changes: {}, follow: ['rolloverTokens'] }], '150K', 4])
    await go('threadList')
    page.type('stepsLabel', ' ')
    await leave('stepsLabel')
    assert.deepEqual([sent(), page.field('stepsLabel').props.value], [[{ changes: {}, follow: ['maxStepsPerTurn'] }], '100'])
    // The list as a whole: a row out of it makes it the project's own, also when none is left (0165 row 6).
    await page.click('rungRemoveOf')
    assert.deepEqual([sent(), inClass(page.dialog(), 'hui-pj-ladder').length], [[{ ladder: [] }], 0])
    await page.press(back('ladderTitle'))
    assert.deepEqual([sent(), inClass(page.dialog(), 'hui-pj-ladder').length], [[{ changes: {}, follow: ['ladder'] }], 1])
  })
})

test('the arrow back stands over a save still on its way, and over a model typed by hand (0165 row 9)', async () => {
  let open
  const gate = new Promise((done) => { open = done })
  await over({ defaults: { rolloverTokens: 150000 }, projects: [projectOf('dot', 'Dot', { own: { coordinatorModel: { provider: 'p', model: 'mine', effort: '' }, rolloverTokens: 90000 } })] }, { models: { error: 'no catalog' }, onPost: () => gate }, async (page) => {
    const { go, start, sent, back } = settingsOf(page)
    await start()
    await go('coordinator')
    page.type('rolloverLabel', '200000')
    page.field('rolloverLabel').props.onBlur()
    back('rolloverLabel').props.onClick()
    open()
    await page.refresh()
    await page.refresh()
    assert.equal(page.field('rolloverLabel').props.value, '150K')
    assert.equal(page.field('model').props.value, 'p/mine')
    await page.press(back('model'))
    assert.equal(page.field('model').props.value, '')
    sent()
    await page.click('close')
    assert.deepEqual([sent(), page.dialog()], [[], undefined], 'nothing is left to save')
  })
})

test('rules: a line each, added, changed and removed in place; stored as one text; one being written is saved as the window closes (0165 row 10)', async () => {
  let answer
  const onPost = () => { const reply = answer; answer = undefined; return reply }
  await over({ projects: [projectOf('dot', 'Dot', { rules: 'Never push.\n\nRun tests first.', reviewRules: '' })] }, { onPost }, async (page) => {
    const { go, start, sent } = settingsOf(page), lines = () => inClass(page.dialog(), 'hui-pj-rules').map((list) => nodes(list).filter((n) => n.type === 'li').map(flat)), key = async (name, more) => { let stopped = false; const event = { key: name, preventDefault: () => {}, stopPropagation: () => { stopped = true }, ...more }; page.field('ruleText').props.onKeyDown(event); inClass(page.dialog(), 'hui-pj-editing')[0].props.onKeyDown(event); await page.refresh(); return stopped }
    await start()
    await go('rulesGroup')
    assert.deepEqual(lines(), [['Never push.', 'Run tests first.']])
    await page.press(buttonsIn(page.dialog()).filter((n) => n.props['aria-label'] === 'editRule')[1])
    assert.equal(page.field('ruleText').props.value, 'Run tests first.')
    page.type('ruleText', 'Run the tests.')
    await key('Enter', { shiftKey: true })
    assert.deepEqual(sent(), [], 'Shift and Enter is a new line')
    await key('Enter')
    assert.deepEqual([sent(), lines()], [[{ rules: 'Never push.\n\nRun the tests.' }], [['Never push.', 'Run the tests.']]])
    await page.click('addRule: reviewRulesLabel')
    page.type('ruleText', 'Is it tested?')
    assert.equal(await key('Escape'), true, 'the window does not hear it')
    assert.deepEqual([sent(), page.field('ruleText')], [[], undefined])
    await page.press(buttonsIn(page.dialog()).filter((n) => n.props['aria-label'] === 'removeRule')[0])
    assert.deepEqual([sent(), lines()], [[{ rules: 'Run the tests.' }], [['Run the tests.']]])
    // Enter pressed twice saves once, so it never reaches the rule that took the place of an emptied one.
    await page.click('addRule: rulesLabel')
    page.type('ruleText', 'Ask first.')
    await key('Enter')
    await page.press(buttonsIn(page.dialog()).filter((n) => n.props['aria-label'] === 'editRule')[0])
    page.type('ruleText', '')
    page.field('ruleText').props.onKeyDown({ key: 'Enter', preventDefault: () => {} })
    await key('Enter')
    assert.deepEqual([sent(), lines()], [[{ rules: 'Run the tests.\n\nAsk first.' }, { rules: 'Ask first.' }], [['Ask first.']]])
    // Another begun saves the first; the Escape of an input method drops nothing.
    await page.click('addRule: rulesLabel')
    page.type('ruleText', 'Be brief.')
    await key('Escape', { nativeEvent: { isComposing: true } })
    await page.press(buttonsIn(page.dialog()).filter((n) => n.props['aria-label'] === 'editRule')[0])
    assert.deepEqual([sent(), page.field('ruleText').props.value], [[{ rules: 'Ask first.\n\nBe brief.' }], 'Ask first.'])
    await key('Escape')
    // Closing with the keyboard leaves no field: what is written goes then, and a refusal is read before the window closes on it.
    await page.click('addRule: reviewRulesLabel')
    page.type('ruleText', 'Is it tested?')
    answer = 'too long'
    await page.click('close')
    assert.deepEqual([page.alerts(), page.field('ruleText').props.value], [['saveFailed'], 'Is it tested?'])
    await page.click('close')
    assert.equal(page.dialog(), undefined)
    assert.deepEqual(sent(), [{ reviewRules: 'Is it tested?' }, { reviewRules: 'Is it tested?' }])
  })
})

test('the coordinator\'s tools: groups with a switch each, opening to their tools; names stored under no group stay (0165 row 12)', async () => {
  const defaults = { coordinatorHiddenTools: ['Artifact', 'ArtifactData', 'mcp__github__merge_pull_request', 'my_tool'] }
  const tools = ['Artifact', 'ArtifactData', 'bash', 'mcp__github__actions_list', 'mcp__github__get_me', 'mcp__github__issue_read', 'mcp__github__merge_pull_request', 'mcp__shop__orders'].map((name) => ({ name, tokens: name === 'mcp__shop__orders' ? 1200 : 100 }))
  await over({ defaults, tools, projects: [projectOf('dot', 'Dot')] }, {}, async (page) => {
    const { go, start, sent, back } = settingsOf(page), on = () => nodes(page.dialog()).filter((n) => n.props.role === 'switch').map((n) => [n.props['aria-label'], n.props['aria-checked']])
    await start()
    await go('coordinator')
    await page.click('changeTools')
    await page.refresh()
    assert.match(flat(page.dialog()), /toolsSome[^·]* · 1\.2K tokens/, 'what the group adds to each request')
    assert.deepEqual(on(), [['toolGroup_readGithub', true], ['toolGroup_changeGithub', false], ['toolGroup_artifacts', false], ['shop', true], ['toolGroup_others', false]], 'what every coordinator needs is not listed')
    await page.press(page.switched('toolGroup_artifacts'))
    assert.deepEqual(sent(), [{ coordinatorHiddenTools: ['mcp__github__merge_pull_request', 'my_tool'] }])
    await page.press(buttonsIn(page.dialog()).find((n) => flat(n).startsWith('toolGroup_readGithub')))
    assert.deepEqual(on().slice(0, 4), [['toolGroup_readGithub', true], ['mcp__github__actions_list', true], ['mcp__github__get_me', true], ['mcp__github__issue_read', true]])
    await page.press(page.switched('mcp__github__get_me'))
    assert.deepEqual(sent(), [{ coordinatorHiddenTools: ['mcp__github__merge_pull_request', 'my_tool', 'mcp__github__get_me'] }])
    assert.equal(page.switched('toolGroup_readGithub').props['aria-checked'], true, 'on while one of it is')
    // One of no group stays on the page once it is on, to be switched off again.
    await page.press(page.switched('toolGroup_others'))
    await page.press(page.switched('toolGroup_others'))
    assert.deepEqual(sent().map((one) => one.coordinatorHiddenTools.includes('my_tool')), [false, true])
    await page.press(page.switched('toolGroup_readGithub'))
    assert.deepEqual(sent().map(({ coordinatorHiddenTools: all }) => ({ coordinatorHiddenTools: all.toSorted() })), [{ coordinatorHiddenTools: ['mcp__github__actions_list', 'mcp__github__get_me', 'mcp__github__issue_read', 'mcp__github__merge_pull_request', 'my_tool'] }], 'reading of CI runs among them')
    await page.press(back('tools'))
    assert.deepEqual(sent(), [{ changes: {}, follow: ['coordinatorHiddenTools'] }])
    await page.press(buttonsIn(page.dialog()).find((n) => flat(n) === 'coordinator' && n.props.className === 'hui-pj-return'))
    assert.ok(page.field('rolloverLabel'), 'back on the page')
  })
})

test('memory: its files with their sizes and one opened, read only; the path as text (0165 row 13)', async () => {
  const memory = { path: '/h/dot/MEMORY.md', most: 8000, files: [{ name: 'MEMORY.md', text: 'x'.repeat(3100) }, { name: 'release.md', text: 'Tag first.' }] }
  await over({ memory, projects: [projectOf('dot', 'Dot', { home: '/h/dot' })] }, {}, async (page) => {
    const { go, start } = settingsOf(page)
    await start()
    await go('memory')
    await page.refresh()
    assert.deepEqual(nodes(inClass(page.dialog(), 'hui-pj-files')[0]).filter((n) => n.type === 'li').map(flat), ['MEMORY.md memoryMain sizeOf', 'release.md memoryTopic 10'])
    assert.deepEqual(nodes(inClass(page.dialog(), 'hui-pj-path')[0]).filter((n) => n.type === 'code').map((n) => [flat(n), n.props.title]), [['MEMORY.md', '/h/dot/MEMORY.md']], 'from the project\'s folder')
    assert.equal(nodes(page.dialog()).some((n) => ['input', 'textarea'].includes(n.type)), false)
    await page.click('copyMemoryPath')
    assert.deepEqual(page.copied, ['/h/dot/MEMORY.md'], 'a copy has it in full')
    await page.press(buttonsIn(page.dialog()).find((n) => flat(n).startsWith('release.md')))
    assert.ok(textOf(page.dialog()).includes('Tag first.'))
    await page.press(buttonsIn(page.dialog()).find((n) => n.props.className === 'hui-pj-return'))
    assert.equal(inClass(page.dialog(), 'hui-pj-files').length, 1)
  })
})

test('settings save one field at a time: a refusal holds up no other field, stands until it is mended, and is seen before the window closes (0162 row 20)', async () => {
  const project = projectOf('dot', 'Dot', { dirs: ['/r', '/s'], checks: { '/r': 'npm test' }, own: { budgetDaily: 5 } })
  const refuse = {}, replies = {}, gates = {}
  const onPost = async (url, { changes }) => {
    const key = url.endsWith('/check') ? 'run' : Object.keys(changes)[0]
    const said = refuse[key] ?? replies[key]
    await gates[key]
    return said
  }
  await over({ forge: true, pulls: { items: [], errors: [] }, projects: [project] }, { models: [{ provider: 'p', model: 'm1' }, { provider: 'p', model: 'm2' }], onPost }, async (page) => {
    const { go, start, leave } = settingsOf(page)
    const sent = () => page.posted.splice(0).map(([, body]) => body.changes ?? body.dir)
    const hold = (key) => { let open; gates[key] = new Promise((done) => { open = done }); return () => { delete gates[key]; open() } }
    await start()

    // A folder is kept as the host stores it; one refused comes back to the field; one removed and added again has no check.
    replies.dirs = { dirs: ['/r', '/s', '/real'] }
    page.type('placePlaceholder', '/link/')
    await page.enter('placePlaceholder')
    await page.refresh()
    assert.ok(textOf(page.dialog()).includes('/real') && !textOf(page.dialog()).includes('/link/'))
    delete replies.dirs
    refuse.dirs = 'not a directory: /typo'
    page.type('placePlaceholder', '/typo')
    await page.enter('placePlaceholder')
    await page.refresh()
    assert.deepEqual([page.field('placePlaceholder').props.value, page.alerts()], ['/typo', ['saveFailed']])
    delete refuse.dirs
    await page.press(buttonsIn(page.dialog()).find((n) => n.props['aria-label'] === 'removeDir'))
    page.type('placePlaceholder', '/r')
    await page.enter('placePlaceholder')
    await page.refresh()
    sent()
    await go('checksGroup')
    assert.equal(page.field('checkCommandLabel: /r').props.value, '', 'the host dropped it with the folder')

    // Run it now: named for its folder; a result is of the script that ran, and outlives the look at another page.
    page.type('checkCommandLabel: /s', 'make')
    replies.run = { run: { passed: true, seconds: 2, output: 'ok' } }
    const named = () => buttonsIn(page.dialog()).find((n) => n.props['aria-label'] === 'runNow: /s')
    const open = hold('run'), running = named().props.onClick()
    await page.refresh()
    assert.deepEqual([named().props['aria-disabled'], named().props.disabled], [true, false], 'it keeps the keyboard')
    named().props.onClick()
    await go('rulesGroup')
    open()
    await running
    await go('checksGroup')
    assert.ok(textOf(page.dialog()).includes('checkPassed'))
    assert.deepEqual(sent(), [{ checks: { '/s': 'make' } }, '/s'], 'one run at a time')
    page.type('checkCommandLabel: /s', 'make all')
    assert.equal(textOf(page.dialog()).includes('checkPassed'), false)
    page.type('checkCommandLabel: /s', 'make')

    // A refused text stands at the head whatever else is saved, until it is put back.
    refuse.budgetDaily = 'daily must be a number'
    await go('generalGroup')
    page.type('budgetDaily', 'seven')
    await leave('budgetDaily')
    await page.press(page.switched('pauseAtBudget'))
    assert.deepEqual(page.alerts(), ['saveFailed'])
    page.type('budgetDaily', '5')
    await leave('budgetDaily')
    assert.deepEqual(page.alerts(), [])
    sent()

    // Two choices in a row, the first refused: the second stays.
    await go('threadList')
    refuse.threadModel = 'unknown model'
    const answer = hold('threadModel')
    page.pick('model', 'm1')
    page.pick('model', 'm2')
    await settle()
    assert.equal(page.posted.length, 1)
    answer()
    delete refuse.threadModel
    await page.refresh()
    await page.refresh()
    assert.equal(page.pill('model').props['aria-label'], 'model: m2 · p')
    sent()

    // Closing: what is refused holds up nothing else, and a refusal not seen yet keeps the window, however fast the second press.
    await go('generalGroup')
    page.type('budgetDaily', 'seven')
    page.type('budgetWeekly', '9')
    await page.click('close')
    await page.click('close')
    assert.ok(page.dialog(), 'a double press does not go past it')
    assert.deepEqual(sent().filter((changes) => changes.budgetWeekly !== undefined), [{ budgetWeekly: 9 }])
    await go('generalGroup')
    page.type('budgetDaily', 'eight')
    await new Promise((done) => setTimeout(done, 850))
    await page.click('close')
    assert.ok(page.dialog(), 'another text, another refusal')
    await new Promise((done) => setTimeout(done, 850))
    await page.click('close')
    assert.equal(page.dialog(), undefined)

    // A warning that comes while the window closes is read first.
    delete refuse.budgetDaily
    await page.click('settingsOf')
    await go('coordinator')
    replies.coordinatorModel = { warning: 'the running coordinator keeps its model' }
    const reply = hold('coordinatorModel')
    page.pick('model', 'm1')
    const closing = page.button('close', page.dialog()).props.onClick()
    reply()
    await closing
    await page.refresh()
    assert.deepEqual(page.alerts(), ['savedWithWarning'])
    await page.click('close')
    assert.equal(page.dialog(), undefined)
  })
})

test('the menu of models: dsh\'s names, its default model with a tag, the effort always, the providers\' own names and what is left (0162 row 21, 0165 row 13)', async () => {
  const providers = { menu: true, providers: [{ id: 'q', name: 'My plan', left: { at: Date.now(), windows: [{ name: 'week', left: 54 }] } }] }
  const models = [{ provider: 'p', model: 'm1', name: 'Model One', efforts: ['high', 'max'], effortNames: { high: 'High', max: 'Max' }, defaultEffort: 'high', usual: { effort: 'max' } }, { provider: 'q', model: 'flash', name: 'Flash', efforts: [] }]
  const project = projectOf('dot', 'Dot', { own: { threadModel: { provider: 'q', model: 'gone', effort: 'low' } } })
  await over({ projects: [project] }, { models, providers }, async (page) => {
    const { go, start, sent, choose } = settingsOf(page)
    await start()
    await go('threadList')
    assert.deepEqual(page.menu('model').map(flat), ['notInList', 'Model One byDefault', 'Flash', 'rungEffort low', 'effortDefault', 'low'], 'what is set stays choosable')
    assert.deepEqual(nodes(page.tree).filter((n) => n.props.role === 'presentation').map(flat), ['p', 'My plan · 46% used'])
    // Where nothing is chosen, dsh's default model is, with the effort dsh has for it; another effort names the model too.
    await go('coordinator')
    assert.equal(page.pill('model').props['aria-label'], 'model: Model One · p · Max')
    assert.deepEqual(page.menu('model').map((n) => [flat(n), n.props['data-selected']]), [['Model One byDefault', true], ['Flash', false], ['rungEffort Max', false], ['High', false], ['Max byDefault', true]])
    menuItems(page.tree)[3].props.onClick()
    await page.refresh()
    assert.deepEqual([sent(), page.pill('model').props['aria-label']], [[{ coordinatorModel: { provider: 'p', model: 'm1', effort: 'high' } }], 'model: Model One · p · High'])
    // Chosen by name, dsh's default model has the check, and its row leads back to following dsh.
    assert.deepEqual(page.menu('model').map((n) => [flat(n), n.props['data-selected']]).slice(0, 2), [['Model One byDefault', true], ['Flash', false]])
    menuItems(page.tree)[0].props.onClick()
    await page.refresh()
    assert.deepEqual([sent(), page.pill('model').props['aria-label']], [[{ coordinatorModel: { provider: '', model: '', effort: '' } }], 'model: Model One · p · Max'])
    await choose('model', 'Flash')
    assert.deepEqual(page.menu('model').map((n) => [flat(n), n.props.disabled === true]).at(-1), ['rungEffort effortDefault', true], 'a model without efforts says so')
  })
})

test('Settings › Hookah Harness › Projects: the values of all projects, saved as you go, and which projects have their own (0165 row 8)', async () => {
  const defaults = { coordinatorModel: { provider: 'p', model: 'm1', effort: '' }, threadCompactTokens: 120000, threadStopTokens: 30000000, reviewers: 4, ladder: [{ provider: 'p', model: 'pro', effort: 'high' }] }
  const names = ['One', 'Two', 'Three', 'Four', 'Five']
  const state = { defaults, subagentModels: null, forge: true, projects: [...names.map((name, i) => projectOf(name.toLowerCase(), name, { own: { ...i === 0 && { coordinatorPreset: 'plan', ladder: [] }, ...i < 2 && { pauseAtBudget: true }, runawayUsd: 2 } })), projectOf('old', 'Old', { archivedAt: 'x', own: { maxThreadsPerDay: 3 } })] }
  const page = await mount(state, {
    slot: 'hookah.settings.module', models: [{ provider: 'p', model: 'm1', efforts: [] }, { provider: 'p', model: 'flash', efforts: ['high', 'max'] }, { provider: 'p', model: 'pro', efforts: ['high', 'max'], defaultEffort: 'high' }], presets: [{ id: 'plan', name: 'Plan' }],
    // As the host answers: with the values as they now are, a cleared one with its usual value.
    onPost: (_url, { changes }) => { for (const [key, value] of Object.entries(changes)) defaults[key] = value ?? USUAL[key]; return { defaults: { ...USUAL, coordinatorHiddenTools: [], ...defaults } } },
  })
  const sent = () => page.posted.splice(0).map(([url, { changes }]) => { assert.equal(url, '/hookah/projects/defaults'); return changes })
  const notes = () => nodes(page.tree).filter((n) => n.props.role === 'note').map(flat)
  const choose = async (label, text) => { page.pick(label, text); await page.refresh() }
  const leave = async (label, text) => { page.type(label, text); page.field(label).props.onBlur(); await page.refresh() }
  const row = (title) => flat(inClass(page.tree, 'hui-kit-row').find((n) => flat(n).startsWith(title)))
  try {
    assert.equal(page.pill('coordinator · model').props['aria-label'], 'coordinator · model: m1 · p', 'while the list is read')
    await page.refresh()
    assert.ok(textOf(page.tree).includes('defaultsHint'))
    assert.deepEqual(pills(page.tree).map((n) => n.props['aria-label']),
      ['coordinator · model: m1 · p', 'coordinator · preset: inheritPreset', 'threadList · model: inheritModel', 'threadList · preset: inheritPreset', 'addRung: chooseModel', 'rungN: pro · p · high', 'reviewer: reviewerUsual'])
    assert.equal(nodes(page.tree).some((n) => n.props['data-follows'] === '' || String(n.props['aria-label']).startsWith('useShared')), false, 'nothing here follows')
    // One project with another value is named with it, several by name; an archived one is not.
    assert.deepEqual([row('preset').includes('ownOne'), row('pauseAtBudget').includes('ownSome'), row('runawayLabel').includes('ownMore'), row('threadsPerDay').includes('own'), textOf(page.tree).split('ownOne').length], [true, true, true, false, 3])
    // The default thread effort (0120 row 14) stands in the model's menu; another model starts on its default.
    await choose('threadList · model', 'flash')
    await choose('threadList · model', 'max')
    await choose('coordinator · preset', 'Plan')
    assert.deepEqual([sent(), page.pill('threadList · model').props['aria-label']], [[{ threadModel: { provider: 'p', model: 'flash', effort: '' } }, { threadModel: { provider: 'p', model: 'flash', effort: 'max' } }, { coordinatorPreset: 'plan' }], 'threadList · model: flash · p · max'])
    assert.equal(flat(page.find((n) => n.props.role === 'status')), 'saved')

    // Reviewer model (0131 row 12); dsh's switch for agents' models is off: said at once, and saving still works (0131 p0#4).
    assert.deepEqual(notes(), [])
    await choose('reviewer', 'flash')
    assert.deepEqual([notes(), sent()], [['reviewerRefused'], [{ reviewerModel: { provider: 'p', model: 'flash', effort: '' } }]])

    // Numbers show the host's value, go as numbers, and as typed when they are none (0119 row 8, 0126 row 9, 0127 row 2, 0135 row 1); emptied, the usual one (0165 row 16).
    for (const [label, key, shown, typed] of [['runawayLabel', 'runawayUsd', '$1.00', [[' 0.5 ', 0.5], ['$2', 2], ['abc', 'abc']]], ['rolloverLabel', 'rolloverTokens', '150K', [[' 200000 ', 200000], ['180.5K', 180500]]],
      ['compactLabel', 'threadCompactTokens', '120K', [[' 0 ', 0]]], ['stopLabel', 'threadStopTokens', '30M', [['45M', 45000000], ['2.5m', 2500000]]], ['stepsLabel', 'maxStepsPerTurn', '100', [[' 3 ', 3], ['', null]]], ['reviewers', 'reviewers', '4', [['2', 2]]], ['budgetDaily', 'budgetDaily', '', [['12', 12], ['', null]]]]) {
      assert.equal(page.field(label).props.value, shown)
      for (const [text, value] of typed) {
        await leave(label, text)
        assert.deepEqual(sent(), [{ [key]: value }])
      }
    }
    await page.press(page.switched('pullRequests'))
    assert.deepEqual(sent(), [{ pullRequests: true }])
    // On unless turned off (0179 rows 2, 13).
    assert.deepEqual([page.switched('tester').props.checked ?? page.switched('tester').props['aria-checked'], row('tester').includes('testerHint')], [true, true])
    await page.press(page.switched('tester'))
    assert.deepEqual(sent(), [{ tester: false }])
    // The prices are Providers' (0158 row 7).
    assert.ok(textOf(page.tree).includes('pricesHint'))

    // The models after a failure (0120 row 5): one more comes from the menu, with an effort of its own; each step posts the list.
    // A default effort named is the same as none, so the same model comes with another.
    await choose('addRung', 'pro')
    assert.deepEqual(sent()[0].ladder.map((rung) => rung.effort), ['high', 'max'])
    await page.click('rungRemoveOf')
    await page.click('rungRemoveOf')
    sent()
    await choose('addRung', 'flash')
    await choose('rungN', 'high')
    await choose('addRung', 'flash')
    await choose('addRung', 'm1')
    const one = { provider: 'p', model: 'flash', effort: 'high' }, again = { ...one, effort: '' }, two = { provider: 'p', model: 'm1', effort: '' }
    assert.deepEqual(sent(), [{ ladder: [again] }, { ladder: [one] }, { ladder: [one, again] }, { ladder: [one, again, two] }], 'a model there already comes with an effort that is not')
    const act = (label) => buttonsIn(page.tree).filter((n) => n.props['aria-label'] === label)
    assert.deepEqual([act('rungUpOf').map((n) => n.props.disabled), act('rungDownOf').map((n) => n.props.disabled)], [[true, false, false], [false, false, true]], 'the ends cannot move out')
    await page.press(act('rungUpOf')[2])
    await page.press(act('rungDownOf')[0])
    await page.press(act('rungRemoveOf')[1])
    assert.deepEqual(sent(), [{ ladder: [one, two, again] }, { ladder: [two, one, again] }, { ladder: [two, again] }])

    // Closing dsh's settings leaves a field without a word: what is typed goes then.
    page.type('budgetWeekly', '30')
    page.runtime.unmount()
    await settle()
    assert.deepEqual(sent(), [{ budgetWeekly: 30 }])

    // Without a catalog the model is a text field, and its stored effort goes along unchanged (0120 row 15).
    page.models = { error: 'no model catalog' }
    defaults.coordinatorModel = { provider: 'p', model: 'm1', effort: 'max' }
    page.render()
    await page.refresh()
    // Letter by letter the text stays as typed, also while it is no model yet.
    for (const text of ['p', 'p/', 'p/flash']) {
      page.type('coordinator · model', text)
      assert.equal(page.field('coordinator · model').props.value, text)
    }
    page.field('coordinator · model').props.onBlur()
    await page.refresh()
    assert.deepEqual(sent(), [{ coordinatorModel: { provider: 'p', model: 'flash', effort: 'max' } }])

    // A dsh that does not say which models it allows gets no warning; a stored model it refuses shows one on load (0131 p0#4).
    defaults.reviewerModel = { provider: 'p', model: 'flash', effort: '' }
    for (const [allowed, shown] of [[undefined, []], [['p/m1'], ['reviewerRefused']]]) {
      page.runtime.unmount()
      state.subagentModels = allowed
      page.render()
      await page.refresh()
      assert.deepEqual(notes(), shown)
    }
  } finally {
    page.unmount()
  }
})

test('the overview: figures, only what the owner can do under Needs you, the projects that need them first, and what works now (0162 rows 1, 2, 7)', async () => {
  const now = Date.now()
  const base = (id, extra = {}) => projectOf(id, id, { days: weekOf(now, [0, 0, 0, 0, 0, 0, 0]), todayCost: 0, ...extra })
  const thread = (sessionId, task, extra = {}) => threadOf(sessionId, task, 'idle', { branch: `b/${sessionId}`, createdAt: now - 99 * min, ...extra })
  const projects = [
    base('alpha', {
      days: weekOf(now, [2, 1, 0, 0, 0, 3, 4], [50, 60, null, null, null, 70, 80]), todayCost: 4, budget: { daily: 5 }, stats: { firstTryPasses: 3, doneReports: 5 },
      coordinator: { sessionId: 'hub-a', state: 'idle', context: 152000, contextHigh: true, lastTurnAt: now - 40 * min },
      threads: [
        thread('r1', 'in review', { reviewOwed: true, lastStatus: 'done', lastReportAt: now - 4 * min }),
        thread('r2', 'failed alpha', { lastStatus: 'done', lastReportAt: now - 3 * min, check: { at: now - 2 * min, passed: false, exitCode: 1 } }),
        thread('r3', 'busy', { state: 'working', step: 14, usage: { unpriced: ['q/secret-model'] } }),
        thread('r4', 'quiet', { lastStatus: 'done', lastReportAt: now - 2 * 86400000 }),
        thread('r5', 'closed', { state: 'resolved', lastStatus: 'done', lastReportAt: now - 5 * min }),
      ],
      queued: [{ id: 'q1', task: 'later', startsAt: new Date(now + 60 * min).toISOString(), model: 'q/flash', factor: 0.5 }],
    }),
    base('bravo', {
      days: weekOf(now, [1, 1, 1, 1, 1, 1, 2], [null, null, null, null, null, null, 40]), todayCost: 2, pausedAt: new Date(now - 30 * min).toISOString(), pauseReason: 'daily budget', stats: { firstTryPasses: 2, doneReports: 3 },
      threads: [
        thread('b4', 'review me', { reviewOwed: true, lastStatus: 'done', lastReportAt: now - 4 * min, usage: { total: 117000, cachedShare: 67, cost: 0.01 }, model: 'p/m1' }),
        thread('b5', 'failed bravo', { lastStatus: 'done', lastReportAt: now - 3 * min, check: { at: now - 2 * min, passed: false, exitCode: 1 } }),
        thread('b1', 'which port', { lastStatus: 'question', lastReportAt: now - 9 * min }),
        // A question after a failed check asks the owner: the check is older than the report.
        thread('b2', 'which branch', { lastStatus: 'question', lastReportAt: now - 20 * min, check: { at: now - 30 * min, passed: false, exitCode: 1 } }),
        thread('b3', 'stuck', { lastStatus: 'blocked', lastReportAt: now - 1 * min }),
      ],
    }),
    base('charlie'), base('delta'), base('echo'),
    base('old', { archivedAt: '2026-12-01T00:00:00.000Z', threads: [thread('o1', 'gone', { state: 'archived', lastReportAt: now - 3 * 86400000 })] }),
  ]
  await over({ projects }, { t: 'en' }, async (page) => {
    // 0128 row 3: the header has Add project only.
    assert.deepEqual(buttonsIn(inClass(page.tree, 'hui-pj-top')[0]).map(flat), ['Add project'])
    // Cached: today's share over every project's input. First try: every project's reports (0163 row 14).
    assert.deepEqual(page.cells(), ['Today $6.00', 'Last 7 days $18.00', 'Cache hit 60% today', 'First-try passes 5 of 8'])
    // 0169 rows 3, 6: numbers only above; each project's row has the week, a capsule for each day and nothing in one that cost nothing.
    assert.equal(inClass(inClass(page.tree, 'hui-pj-strip')[0], 'hui-pj-week').length, 0)
    const week = inClass(page.tree, 'hui-pj-week')[0], days = nodes(week).filter((n) => n.type === 'i')
    assert.equal(days.length, 7)
    assert.deepEqual(days.map((n) => nodes(n).some((m) => m.type === 'b')), days.map((n) => !n.props.title.endsWith('$0.00')))
    assert.ok(week.props['aria-label'].includes('$'), 'the values are read out')

    assert.deepEqual(nodes(page.tree).filter((n) => n.type === 'section').map((n) => n.props['aria-label']), ['Needs you', 'Projects', 'Working now'])
    // In its order, oldest first within a state; the project named; the state in words and colour.
    const sub = (name) => flat(inClass(page.row(name), 'hui-pj-sub')[0])
    const paused = 'Paused: daily budget reached', mark = (name) => inClass(page.row(name), 'hui-pj-mark')[0].props['data-tone']
    // alpha has a coordinator, which gets its threads' reports; a rollover that is due starts by itself. bravo has none.
    assert.deepEqual(page.rows().map(nameOf), ['failed bravo', 'review me', 'which branch', 'which port', 'stuck', paused, 'busy'], 'what rests or is the coordinator\'s stands on its project\'s page')
    assert.deepEqual(['failed bravo', 'review me', 'which port', 'stuck', 'busy'].map(sub),
      ['Check failed · bravo · exit 1 · 2 min ago', 'Review owed · bravo · done 4 min ago', 'Asks you · bravo · 9 min ago', 'Blocked · bravo · 1 min ago', 'Working · alpha · step 14'])
    assert.deepEqual(['review me', 'failed bravo', 'busy'].map(mark), ['ask', 'bad', 'work'])
    // 0162 row 4: nothing spent is $0.00; calls without a price say so, and the tooltip names no model.
    const cost = (name) => inClass(page.row(name), 'hui-pj-cost')[0]
    assert.deepEqual(['review me', 'stuck', 'busy'].map((name) => flat(cost(name))), ['$0.01', '$0.00', 'no price'])
    assert.ok(cost('busy').props.title && !cost('busy').props.title.includes('secret-model'))
    // One action a row, Review the only filled one (0128 row 11).
    const act = (name) => buttonsIn(inClass(page.row(name), 'hui-pj-act')[0]).map((n) => [flat(n), n.props['data-variant']])
    assert.deepEqual(['review me', 'failed bravo', 'which port', 'stuck', 'busy', paused].map(act),
      [[['Review', 'primary']], [['See failure', 'outline']], [['Open session', 'outline']], [['Start coordinator', 'outline']], [], [['Resume', 'outline']]])
    // No model, session id, branch, path or Message anywhere.
    for (const hidden of ['p/m1', 'secret-model', 'b/b4', '/w/b4', 'hub-a', 'Message']) assert.ok(!textOf(page.tree).includes(hidden), hidden)

    // 0128 row 2: opening one row closes the other; the opened row carries its action once.
    const expanded = (name) => inClass(page.row(name), 'hui-pj-name')[0].props['aria-expanded']
    await page.toggle('review me')
    assert.equal(expanded('review me'), true)
    assert.deepEqual(buttonsIn(page.row('review me')).filter((n) => flat(n) === 'Review').length, 1)
    assert.equal(page.button('Open session', page.more()), undefined, 'Review already opens the session')
    assert.equal(act('review me').length, 1, 'the row keeps its button, so nothing on it moves')
    // A click anywhere on the row toggles it, but not one on its buttons or inside its opened part.
    const inside = (selector) => ({ target: { closest: (s) => (s.split(',').map((x) => x.trim()).includes(selector) ? {} : null) } })
    page.row('review me').props.onClick(inside('button'))
    page.row('review me').props.onClick(inside('.hui-pj-more'))
    page.render()
    assert.equal(expanded('review me'), true)
    await page.open('review me')
    assert.equal(expanded('review me'), false)
    await page.toggle('review me')
    await page.press(page.button('See failure', page.row('failed bravo')))
    assert.deepEqual([expanded('review me'), expanded('failed bravo')], [false, true])

    // The projects: what needs the owner first, then by name; Archived n switches the list.
    assert.deepEqual(page.projects().map(nameOf), ['bravo', 'alpha', 'charlie', 'delta', 'echo'])
    assert.deepEqual(['bravo', 'alpha', 'charlie'].map(sub), ['Paused: daily budget reached · 5 need you', '1 working · 1 queued · 2 in progress · 1 idle', 'No open threads'])
    assert.equal(flat(cost('alpha')), '$4.00 of $5.00')
    // 0162 row 2: dsh's question card in the coordinator's session is the owner's to answer, and so is a thread's own.
    page.asking = new Map([['hub-a', { pendingInteraction: { kind: 'question', questions: [{ question: 'Keep the old\nendpoint?' }] } }], ['r4', { pendingInteraction: { kind: 'approval' } }], ['b1', { running: true }]])
    page.render()
    assert.deepEqual(page.rows().slice(0, 2).map((row) => [nameOf(row), stateOf(row), mark(nameOf(row))]), [['quiet', 'Asks you', 'ask'], ['Keep the old endpoint?', 'The coordinator asks you', 'ask']])
    await page.press(page.button('Answer', page.row('Keep the old endpoint?')))
    await page.press(page.button('Answer', page.row('quiet')))
    assert.deepEqual(page.opened.slice(-2), ['hub-a', 'r4'])
    page.asking = new Map([['hub-a', { pendingInteraction: { kind: 'plan-review' } }]])
    page.render()
    assert.equal(nameOf(page.rows()[0]), 'The coordinator waits for you')
    page.asking = new Map()
    page.render()

    await page.click('Archived 1')
    assert.deepEqual(page.projects().map(nameOf), ['old'])
    await page.click('Active projects')

    // 0128 row 1: a click on the row opens the project, Projects leads back; one gone from the poll shows the overview.
    const title = () => flat(page.find((n) => n.type === 'h1'))
    await page.open('charlie')
    assert.equal(title(), 'charlie')
    await page.click('Projects')
    assert.equal(title(), 'Projects')
    await page.open('charlie')
    projects.splice(projects.findIndex((p) => p.id === 'charlie'), 1)
    page.runtime.unmount()
    page.render()
    await page.refresh()
    assert.equal(title(), 'Projects')
  })
})

const ARCHIVED = 'thread archived; worktree kept at /w/x; it has uncommitted changes'
test('a project\'s threads: an opened row\'s report, criteria and copies; Resolve; Archive and its dialog, which outlives the page; Cancel; History', async () => {
  const now = Date.now()
  const project = projectOf('dot', 'Dot', {
    threads: [
      threadOf('s1', 'busy', 'working', { step: 3 }),
      threadOf('s2', 'quiet', 'idle', {
        turn: 4, lastStatus: 'done', lastReportAt: now - 60000, usage: { total: 117000, cachedShare: 67, cost: 0.01 }, tokens: { used: 40000, window: 128000 },
        lastReport: '<thread-report session="s2" turn="4">\nTask: quiet\n- **Status:** done\nDid the thing in /w/s2/src on hookah/s2.\nTask: a line of its own\nVerified: A1\n\n \n\nMore.\n\nNot named under Verified: A2\n\nNo result under Verified: A2\n\nReview: none owed, nothing changed since the review of abcdef0.\nUsage since the last report: 1 uncached, 2 cached, 3 out\n</thread-report>',
        criteria: [{ id: 'A1', text: 'it works', named: true }, { id: 'A2', text: 'it is fast', named: false }, { id: 'A3', text: 'is covered', named: false, by: 'ci' }, { id: 'A4', text: 'reads well', named: false, by: 'owner' }],
      }),
      threadOf('s3', 'done', 'resolved', { lastReportAt: now - 120000 }),
      threadOf('s4', 'dirty', 'archived', { lastReportAt: now - 180000 }),
    ],
    queued: [{ id: 'queued-0a1b2c3d', task: 'sweep\n  deps', startsAt: new Date(now + 3600000).toISOString(), model: 'q/flash', factor: 0.5 }, { id: 'queued-9f9f9f9f', task: 'new' }],
  })
  let refuse, dropPanel = false, cancelMidway = false
  const onPost = (url, body) => {
    if (refuse) return refuse
    // As dsh does when the archived session is the one it last showed: back to the conversation, the page unmounted.
    if (dropPanel) { page.layout.set(null); page.runtime.unmount() }
    if (cancelMidway) page.button('Cancel', page.footer()).props.onClick()
    if (url === '/hookah/projects/thread/archive') project.threads.find((x) => x.sessionId === body.sessionId).state = 'archived'
    if (url === '/hookah/projects/queued/cancel') project.queued = project.queued.filter((q) => q.id !== body.id)
    return undefined
  }
  const page = await mount({ projects: [project] }, { t: 'en', onPost })
  const later = () => new Promise((resolve) => setTimeout(resolve))
  const status = () => flat(nodes(page.dialog()).find((n) => n.props.role === 'status'))
  const expanded = (name) => inClass(page.row(name), 'hui-pj-name')[0].props['aria-expanded']
  // The actions of the opened row that end a thread.
  const ends = async () => {
    const own = [...buttonsIn(page.more()), ...await page.dots()].map(flat).filter((text) => ['Resolve', 'Archive…'].includes(text))
    await page.dots()
    return own
  }
  try {
    // 0128 row 29: outside an archive the panel leaves dsh's choice alone.
    page.layout.set(null)
    await later()
    assert.deepEqual(page.layout.selected, [])
    page.layout.set('hookah-projects')
    await page.open('Dot')
    assert.equal(flat(page.find((n) => n.type === 'h1')), 'Dot')
    assert.deepEqual(page.sections(), ['In progress 4', 'Done 2'])
    assert.deepEqual(page.rows().map(stateOf), ['Working, step 3', 'Done', 'Queued · 0.5×', 'Queued · not checked', 'Resolved', ''], 'what is archived says no state (0167 row 6)')
    assert.ok(page.rows().every((row) => !flat(row).includes('Dot')), 'the project is not named on its own page')
    assert.deepEqual(page.rows().slice(0, 4).map(page.facts).map((facts) => facts.slice(1)), [['now', '$0.00'], ['1m ago', '$0.01'], [`at ${clockOf(project.queued[0].startsAt)}`], []], 'its age and its cost; a queued start has none (0164 row 2)')
    assert.equal(nodes(page.tree).find((n) => n.type === 'section' && n.props['aria-label'] === 'Needs you'), undefined)
    assert.deepEqual(['busy', 'quiet', 'sweep deps'].map(page.track), ['Stage 1 of 4: work, work', 'Stage 3 of 4: review, done', 'Not started, clock'])
    assert.equal(page.row('sweep deps').props.onClick, undefined, 'a queued start opens nothing')

    // An opened row: the report without its tag, its Task and Status lines and what Hookah appends; no path or branch (0128 rows 12, 13).
    await page.toggle('quiet')
    assert.equal(textOf(nodes(page.more()).find((n) => n.type === 'pre')), 'Did the thing in its worktree/src on its branch.\nTask: a line of its own\nVerified: A1\n\nMore.')
    // 0143 rows 8, 11: which criteria are shown, and who settles the others.
    assert.deepEqual(nodes(page.more()).filter((n) => n.type === 'li').map((n) => [n.props['data-named'], flat(n)]),
      [['', 'shown A1 · it works'], [undefined, 'not shown A2 · it is fast'], [undefined, 'A3 · is covered · settled by CI'], [undefined, 'A4 · reads well · settled by the owner']])
    assert.equal(flat(inClass(page.more(), 'hui-pj-when')[0]), 'Done when, 1 of 4 shown')
    const facts = () => nodes(page.more()).filter((n) => n.type === 'dt' || n.type === 'dd').map(flat).join(' · ')
    assert.equal(facts(), 'Turn · 4, 1 min ago · Used · 117K tokens, 67% cached, $0.01 · Context · 40K · Check · no check command set')
    assert.deepEqual((await page.dots()).map(flat), ['Copy branch', 'Copy worktree path', 'Copy session ID', 'Archive…'])
    await page.dots()
    for (const label of ['Copy branch', 'Copy worktree path', 'Copy session ID']) await page.fromDots(label)
    assert.deepEqual(page.copied, ['hookah/s2', '/w/s2', 's2'])
    assert.equal(flat(nodes(page.more()).find((n) => n.props.role === 'status')), 'Copied')
    await page.press(page.button('Open session', page.more()))
    assert.deepEqual(page.opened, ['s2'])
    // A folder with a check command set drops the note about it.
    project.checks = { '/w/dot': 'npm test' }
    await page.press(page.button('Resolve', page.more()))
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/thread/resolve', { sessionId: 's2' }])
    assert.ok(!facts().includes('no check command set'))
    refuse = 'thread s2 is working; resolve it once its turn ends'
    await page.press(page.button('Resolve', page.more()))
    assert.deepEqual(page.alerts(), ['Not resolved: this thread is working; resolve it once its turn ends'], 'no session id in a refusal')
    refuse = undefined

    // Opening busy closes quiet; a working thread offers Archive, not Resolve.
    await page.toggle('busy')
    assert.deepEqual([expanded('quiet'), expanded('busy'), await ends()], [false, true, ['Archive…']])
    await page.fromDots('Archive…')
    assert.ok(textOf(page.dialog()).includes('busy') && textOf(page.dialog()).includes('hookah/s1'))
    const buttons = () => buttonsIn(page.footer()).map(flat)
    assert.deepEqual(buttons(), ['Cancel', 'Stop and archive', 'Archive'])
    await page.confirm('Stop and archive')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/thread/archive', { sessionId: 's1', stop: true }])
    assert.equal(stateOf(page.row('busy')), '', 'the reload moves the archived thread to Done')
    assert.equal(status(), ARCHIVED, 'the report outlives the row')
    assert.deepEqual(buttons(), ['Close'])
    await page.confirm('Close')
    assert.equal(page.dialog(), undefined)

    // A queued start's Cancel posts its id; a refusal shows beside it; the reload drops it (0125 row 9).
    refuse = 'unknown queued start queued-0a1b2c3d'
    await page.press(page.button('Cancel', page.row('sweep deps')))
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/queued/cancel', { id: 'queued-0a1b2c3d' }])
    assert.deepEqual(page.alerts(), ['Not cancelled: unknown queued start queued-0a1b2c3d'])
    refuse = undefined
    await page.press(page.button('Cancel', page.row('sweep deps')))
    assert.equal(page.row('sweep deps'), undefined)

    // History, newest first: an archived thread offers no end, a resolved one Archive on its row and in it (0130 row 7).
    const ended = () => inClass(page.find((n) => n.type === 'section' && n.props['aria-label'] === 'Done'), 'hui-pj-row')
    assert.deepEqual(ended().map((r) => [stateOf(r), nameOf(r)]), [['', 'busy'], ['Resolved', 'done'], ['', 'dirty']])
    assert.deepEqual(['dirty', 'done'].map((name) => buttonsIn(inClass(page.row(name), 'hui-pj-act')[0]).map(flat)), [[], ['Archive']])
    await page.toggle('dirty')
    assert.deepEqual(await ends(), [])
    await page.toggle('done')
    assert.deepEqual(await ends(), ['Archive…'])
    await page.toggle('done')
    assert.equal(page.more(), undefined, 'a second click closes the open row')

    // 0128 row 29: dsh unmounting the page mid-archive loses neither the project nor the dialog, and the panel selects itself again.
    await page.press(page.button('Archive', page.row('done')))
    dropPanel = true
    await page.button('Archive', page.footer()).props.onClick()
    dropPanel = false
    await later()
    assert.deepEqual(page.layout.selected, ['hookah-projects'])
    page.render()
    await page.refresh()
    assert.equal(flat(page.find((n) => n.type === 'h1')), 'Dot')
    assert.equal(status(), ARCHIVED)
    await page.confirm('Close')
    // dsh's update can land after the reply: within 3 s the panel still comes back; past them it stays where dsh put it.
    page.layout.selected.length = 0
    page.layout.set(null)
    await later()
    assert.deepEqual(page.layout.selected, ['hookah-projects'])
    page.inMode('code')
    page.layout.set(null)
    await later()
    assert.deepEqual(page.layout.selected, ['hookah-projects'], 'nor once the reader pressed Code')
    page.inMode()
    const realNow = Date.now
    Date.now = () => realNow() + 3001
    try { page.layout.set(null); await later() } finally { Date.now = realNow }
    assert.deepEqual(page.layout.selected, ['hookah-projects'], 'the hold ran out')
    // Within the 3 s, opening a session from the page ends the hold: dsh showing it is not undone.
    page.layout.set('hookah-projects')
    await page.toggle('quiet')
    await page.press(page.button('Open session', page.more()))
    assert.equal(page.opened.at(-1), 's2')
    await page.toggle('quiet')
    page.layout.set(null)
    await later()
    assert.deepEqual(page.layout.selected, ['hookah-projects'], 'no pull back after Open')
    page.layout.set('hookah-projects')

    // A dialog closed while its archive runs stays closed when the reply lands.
    await page.toggle('quiet')
    await page.fromDots('Archive…')
    cancelMidway = true
    await page.confirm('Archive')
    cancelMidway = false
    assert.equal(page.dialog(), undefined)
  } finally {
    page.unmount()
  }
})

test("a thread's own branch, path and id in its task and criteria are worded, as in its report (0128 row 55)", async () => {
  const project = projectOf('dot', 'Dot', {
    threads: [
      threadOf('s-own', 'push hookah/s-own', 'idle', { criteria: [{ id: 'A1', text: 'built in /w/s-own by thread s-own', named: false }] }),
      // 0145 row 3: a titled row reads its title, with the whole task as its tooltip.
      threadOf('s-two', 'Push s-two', 'idle', { fullTask: 'push hookah/s-two, then stop', createdAt: Date.now() + 1000 }),
    ],
    queued: [{ id: 'queued-1', task: 'Sweep', fullTask: 'sweep the deps' }],
  })
  await over({ projects: [project] }, {}, async (page) => {
    await page.open('Dot')
    assert.deepEqual(page.rows().map((row) => [nameOf(row), inClass(row, 'hui-pj-name')[0].props.title]),
      [['push its branch', 'push its branch'], ['Push this thread', 'push its branch, then stop'], ['Sweep', 'sweep the deps']])
    await page.toggle('push its branch')
    assert.deepEqual(nodes(page.more()).filter((n) => n.type === 'li').map(flat), ['notNamed A1 · built in its worktree by this thread'])
  })
})

test('a project\'s actions: Unarchive when archived; Add project; Pause and Resume; New thread; Archive and Delete; Start coordinator and Roll over', async () => {
  const projects = [
    projectOf('dot', 'Dot', { dirs: ['/w/a/app', '/w/b/app'], threads: [threadOf('s1', 'busy', 'working')] }),
    projectOf('old', 'Old', { archivedAt: '2026-12-01T00:00:00.000Z' }),
  ]
  let refuse, gate, warning, dropPanel = false
  const page = await mount({ projects }, { t: 'en', onPost: async (url, body) => {
    await gate
    // As dsh does when the archived coordinator is the session it last showed: the page unmounted mid-request.
    if (dropPanel) { page.layout.set(null); page.runtime.unmount() }
    if (refuse) return refuse
    const project = projects.find((p) => p.id === body.projectId)
    if (url === '/hookah/projects/project/pause') {
      if (body.paused) Object.assign(project, { pausedAt: '2026-12-18T22:40:00.000Z', pauseReason: 'owner' })
      else { delete project.pausedAt; delete project.pauseReason }
    }
    return url === '/hookah/projects/thread' && warning ? { warning } : undefined
  } })
  const header = () => buttonsIn(inClass(page.tree, 'hui-pj-top')[0]).map(flat)
  const inDialog = (label) => page.button(label, page.dialog())
  try {
    await page.click('Archived 1')
    await page.open('Old')
    assert.deepEqual(header(), ['Settings'])
    await page.click('Settings')
    assert.deepEqual(['Archive…', 'Delete…'].map((name) => page.button(name, page.dialog()) !== undefined), [false, true], 'an archived project can be edited and deleted, not archived again')
    await page.click('Close')
    await page.click('Unarchive')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/archive', { projectId: 'old', archived: false }])
    await page.click('Projects')

    // Add project: its button waits for a name and a place; Browse… opens dsh's folder picker when the host has one (0114).
    await page.click('Add project')
    const add = () => page.button('Add project', page.footer()), path = 'Repository, address or folder'
    assert.equal(add().props.disabled, true)
    page.type('Name', 'New')
    page.type(path, '/w/new')
    assert.equal(add().props.disabled, false, 'what is typed counts')
    await page.enter(path)
    assert.equal(inDialog('Browse…'), undefined, 'no renderFactorySlot, no Browse…')
    const factory = []
    page.props = { ...page.props, renderFactorySlot: (name, own, options) => { factory.push([name, own, options]); return null } }
    page.render()
    await page.press(inDialog('Browse…'))
    assert.deepEqual([factory.at(-1)[0], factory.at(-1)[1].open], ['directory.browser', true])
    const pick = async (act) => { await page.press(inDialog('Browse…')); assert.equal(factory.at(-1)[1].open, true); act(factory.at(-1)[1]); page.render(); page.render() }
    await pick((p) => p.onPicked('/w/picked'))
    assert.equal(factory.at(-1)[1].open, false, 'a pick closes the picker')
    await pick((p) => p.onPicked('/w/new'))
    assert.equal(buttonsIn(page.dialog()).filter((n) => flat(n) === 'Remove').length, 2, 'a listed folder is not added twice')
    await pick((p) => p.onCancel())
    assert.equal(factory.at(-1)[1].open, false)
    await pick((p) => p.onError('denied'))
    assert.ok(page.alerts()[0].includes('denied'), 'a failed picker says why')
    // A host without a picker: the fallback renders, and Browse… goes away.
    page.props = { ...page.props, renderFactorySlot: (_name, _own, options) => options.fallback }
    page.render()
    page.render()
    assert.equal(inDialog('Browse…'), undefined)
    await page.press(add())
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/projects', { name: 'New', dirs: ['/w/new', '/w/picked'] }])
    page.props = { ...page.props, renderFactorySlot: undefined }
    await page.refresh()

    // Pause posts at once; while paused Resume takes its place and New thread is gone (0126 row 7).
    await page.open('Dot')
    assert.deepEqual([header(), page.button('Pause project') !== undefined], [['Settings', 'New thread'], true])
    await page.click('Pause project')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/pause', { projectId: 'dot', paused: true }])
    assert.deepEqual([header(), page.button('Pause project')], [['Settings'], undefined])
    refuse = 'project dot is not paused'
    await page.click('Resume project')
    assert.deepEqual(page.alerts(), ['Not resumed: project dot is not paused'])
    refuse = undefined
    await page.click('Resume project')
    assert.deepEqual([header(), page.button('Pause project') !== undefined], [['Settings', 'New thread'], true])

    // New thread: the folder for a project with two, Start once a task is typed.
    await page.click('New thread')
    assert.equal(page.button('Start', page.footer()).props.disabled, true)
    assert.deepEqual([page.pill('Works in').props['aria-label'], page.pill('Works in').props.title], ['Works in: a/app', '/w/a/app'])
    page.pick('Works in', 'b/app')
    const task = () => nodes(page.dialog()).find((n) => n.type === 'textarea').props['aria-label']
    page.type(task(), 'do it')
    await page.confirm('Start')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/thread', { projectId: 'dot', dir: '/w/b/app', task: 'do it' }])
    assert.equal(page.dialog(), undefined, 'a started thread closes the dialog')
    // Started past a budget (0119 row 6): the dialog stays on the warning, with Start spent.
    warning = 'over budget: $3.00 of $2.00 today'
    await page.click('New thread')
    page.type(task(), 'more')
    await page.confirm('Start')
    assert.ok(page.alerts()[0].includes(warning))
    assert.equal(page.button('Start', page.footer()).props.disabled, true, 'Start is spent')
    await page.confirm('Cancel')
    warning = undefined

    // Settings › Archive: the confirmation, a refusal, then Stop and archive.
    await page.click('Settings')
    assert.deepEqual(['Archive…', 'Delete…'].map((name) => page.button(name, page.dialog()) !== undefined), [true, true])
    // Without dsh's forge the pull requests cannot be turned on, and it says why (0105 row 4).
    await page.press(inDialog('Checks and review'))
    assert.equal(page.switched(page.dictionary.en.pullRequests).props.disabled, true)
    assert.ok(textOf(page.dialog()).includes(page.dictionary.en.pullsNeedForge))
    await page.press(inDialog('General'))
    await page.press(page.button('Archive…', page.dialog()))
    assert.equal(page.dialog().props['aria-label'], 'Archive Dot?')
    assert.ok(textOf(page.dialog()).includes('1 session'))
    refuse = 'project dot not archived: thread s1 is still working (turn); add stop to stop it and archive'
    // dsh unmounting the page mid-request keeps the dialog and its refusal (0128 p0#11).
    dropPanel = true
    await page.button('Archive', page.footer()).props.onClick()
    dropPanel = false
    await new Promise((resolve) => setTimeout(resolve))
    assert.deepEqual(page.layout.selected, ['hookah-projects'], 'the panel selects itself again')
    page.render()
    await page.refresh()
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/archive', { projectId: 'dot', archived: true, stop: false }])
    assert.deepEqual(page.alerts(), [`Not saved: ${refuse}`])
    refuse = undefined
    await page.confirm('Stop and archive')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/archive', { projectId: 'dot', archived: true, stop: true }])
    assert.equal(page.dialog(), undefined)
    await page.click('Settings')
    await page.press(inDialog('Delete…'))
    assert.equal(page.dialog().props['aria-label'], 'Delete Dot?')
    await page.confirm('Delete')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/delete', { projectId: 'dot' }])
    assert.equal(page.dialog(), undefined)

    // Start coordinator cannot be pressed twice; a refusal stands beside it.
    let open
    gate = new Promise((resolve) => { open = resolve })
    refuse = 'no model'
    const pending = page.button('Start a coordinator for Dot').props.onClick()
    await settle()
    page.render()
    assert.equal(page.button('Starting…').props.disabled, true)
    open()
    gate = undefined
    await pending
    await page.refresh()
    assert.deepEqual(page.alerts(), ['Not started: no model'])
    refuse = undefined
    projects[0].coordinator = { sessionId: 'c1', state: 'idle', live: true, context: 152000, contextHigh: true }
    await page.click('Start a coordinator for Dot')
    // Led, a project has no page of its own: its row opens its coordinator (0163 rows 5, 16).
    assert.equal(flat(page.find((n) => n.type === 'h1')), 'Projects')
    await page.open('Dot')
    assert.deepEqual(page.opened, ['c1'])
    await page.inside('c1')
    // Roll over while due posts at once; while it runs the page says so and offers no second one (0127 row 17).
    await page.click('Roll over the coordinator of Dot')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/rollover', { projectId: 'dot' }])
    projects[0].rollover = { from: 'c1', startedAt: '2026-12-18T10:00:00.000Z', by: 'owner' }
    await page.inside('c1')
    assert.equal(page.button('Roll over the coordinator of Dot'), undefined)
    assert.ok(textOf(page.tree).includes(page.dictionary.en.takingOver))
    // With a coordinator, a new preset waits for the next rollover, which a button brings now (0165 rows 7, 18).
    await page.click('Settings for Dot')
    await page.press(inDialog('Coordinator'))
    assert.ok(textOf(page.dialog()).includes(page.dictionary.en.fromNextRollover))
    assert.ok(textOf(page.dialog()).includes(page.dictionary.en.rollingOver))
    delete projects[0].rollover
    page.render()
    page.posted.splice(0)
    await page.press(page.button('Roll over the coordinator of Dot', page.dialog()))
    assert.deepEqual(page.posted.splice(0), [['/hookah/projects/project/rollover', { projectId: 'dot' }]])
  } finally {
    page.unmount()
  }
})

test('the state of one project beside its threads, in its coordinator\'s session and on its own page (0167 row 3)', async () => {
  const now = Date.now()
  const done = (i, check) => threadOf(`d${i}`, `job ${i}`, 'resolved', {
    createdAt: now - 500 * min, lastStatus: 'done', lastReportAt: now - (100 - i) * min, turn: i, ...(check === undefined ? {} : { check: { at: now - (99 - i) * min, passed: check, exitCode: check ? 0 : 1 } }),
  })
  const project = projectOf('dot', 'Dot', {
    dirs: ['/w/app', '/w/lib'], checks: { '/w/app': 'npm test' }, budget: { daily: 5, weekly: 20 }, pauseAtBudget: true, maxOpenThreads: 8,
    // Each day's coordinator part: none, all, a quarter, …, and today $1.25 of $4.50.
    days: weekOf(now, [1, 1, 1, 1, 1, 1, 4.5]).map((d, i) => ({ ...d, coordinator: [0, 1, 0.25, 0, 0, 0, 1.25][i] })), todayCost: 4.5,
    stats: { firstTryPasses: 3, doneReports: 5 }, coordinator: { sessionId: 'c1', state: 'idle', live: true, context: 152000, contextHigh: true, lastTurnAt: now - 12 * min },
    // Ten done reports: the newest 8 show, oldest first; d9 passed, d8 failed, d7 had no check. The working thread owes its review all the same.
    threads: [...Array.from({ length: 10 }, (_, i) => done(i, i === 7 ? undefined : i !== 8)), threadOf('r1', 'review me', 'working', { createdAt: now - 50 * min, reviewOwed: true })],
  })
  await over({ projects: [project] }, { t: 'en' }, async (page) => {
    await page.inside('c1')
    const level = (name) => nodes(page.part(name)).find((n) => n.type === 'b').props['data-level'], sums = () => nodes(page.part('Spent')).filter((n) => n.type === 'dt' || n.type === 'dd').map(flat).join(' ')
    const buttons = () => buttonsIn(nodes(page.tree).find((n) => n.type === 'aside')).map(flat)
    const again = async (changes) => { Object.assign(project, changes); page.runtime.unmount(); page.render(); await page.refresh() }
    assert.match(page.parts()[0], /^Spent today \$4\.50 of \$5\.00/)
    assert.equal(sums(), '7 days $10.50 Coordinator’s part $2.50')
    assert.match(page.parts()[1], /^Coordinator 152K of 150K context .*Waits for 1 thread\. A new one takes over at 150K\.$/)
    assert.match(page.parts()[2], /^First-try passes 60% of 5 done reports/)
    assert.deepEqual([page.cells(), buttons()], [[], ['Roll over', 'Pause project']], 'due: Roll over before Pause')
    assert.deepEqual(['Coordinator', 'Spent'].map(level), ['cap', 'soft'], 'amber from 80% of a limit, red at it')
    for (const [prWaits, text] of [[1, 'It watches 1 pull request.'], [3, 'It watches 3 pull requests.']]) {
      await again({ prWaits })
      assert.ok(page.parts()[1].endsWith(`A new one takes over at 150K. ${text}`))
    }
    const ten = project.threads.pop()
    await again({})
    assert.match(page.parts()[1], /Idle, last at work 12 min ago\. A new one/)
    project.threads.push(ten)
    // 0128 row 17: a square per report, coloured by its check.
    const squares = nodes(inClass(page.tree, 'hui-pj-squares')[0]).filter((n) => n.type === 'i')
    assert.deepEqual(squares.map((n) => n.props.title.split(':')[0]), ['job 2', 'job 3', 'job 4', 'job 5', 'job 6', 'job 7', 'job 8', 'job 9'])
    assert.deepEqual(squares.slice(-3).map((n) => [n.props['data-check'], n.props.title]),
      [['none', 'job 7: no check · turn 7'], ['failed', 'job 8: check failed · turn 8'], ['passed', 'job 9: check passed · turn 9']])
    // Red at the daily budget; no check anywhere, no figure for it.
    await again({ todayCost: 5, checks: {} })
    assert.deepEqual([level('Spent'), page.parts().length], ['cap', 2])
    await again({ checks: { '/w/app': 'npm test' }, stats: {}, budget: undefined, coordinator: { sessionId: 'c1', state: 'working', live: true } })
    assert.match(page.parts()[0], /^Spent today \$5\.00 no daily budget/)
    assert.match(page.parts()[1], /^Coordinator Working/)
    // Archived, its coordinator's session still has the view: Unarchive is what the host takes.
    await again({ archivedAt: '2026-12-29T08:00:00.000Z', coordinator: { sessionId: 'c1', state: 'archived', live: false } })
    assert.match(page.parts()[1], /^Coordinator Archived/)
    assert.deepEqual(buttons(), ['Unarchive'])
    await page.click('Unarchive Dot')
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project/archive', { projectId: 'dot', archived: false }])
  })
  await over({ projects: [{ ...project, archivedAt: undefined, coordinator: undefined }] }, { t: 'en' }, async (page) => {
    await page.open('Dot')
    assert.match(page.parts()[1], /^Coordinator None .*What threads report reaches nobody but you\.$/)
    assert.deepEqual(buttonsIn(nodes(page.tree).find((n) => n.type === 'aside')).map(flat), ['Start coordinator', 'Pause project'])
  })
})

test('what a thread reports is the coordinator\'s turn while there is one (0162 row 1)', async () => {
  const now = Date.now(), thread = (id, task, extra) => threadOf(id, task, 'idle', { createdAt: now, lastReportAt: now - 2 * min, ...extra })
  const project = projectOf('dot', 'Dot', { coordinator: { sessionId: 'c1', state: 'idle', live: true }, threads: [
    thread('t1', 'failed', { lastStatus: 'done', check: { at: now - min, passed: false, exitCode: 1 } }), thread('t2', 'finished', { lastStatus: 'done', reviewOwed: true }),
    thread('t3', 'asking', { lastStatus: 'question' }), thread('t4', 'stuck', { lastStatus: 'blocked' })] })
  await over({ projects: [project] }, { t: 'en' }, async (page) => {
    await page.inside('c1')
    assert.equal(page.find((n) => n.props['aria-label'] === 'Needs you'), undefined)
    assert.deepEqual(page.rows().map((row) => [...page.facts(row), inClass(row, 'hui-pj-state')[0].props.title]), [
      ['Check failed', '1m ago', '$0.00', 'the coordinator decides · 1 min ago'], ['In review', '2m ago', '$0.00', 'in review · 2 min ago'],
      ['Asks the coordinator', '2m ago', '$0.00', '2 min ago'], ['Blocked', '2m ago', '$0.00', 'the coordinator answers · 2 min ago']])
    assert.ok(page.rows().every((row) => buttonsIn(inClass(row, 'hui-pj-act')[0]).length === 0))
    assert.deepEqual(['failed', 'finished', 'asking', 'stuck'].map(page.track), ['Stage 2 of 4: check, rest', 'Stage 3 of 4: review, work', 'Stage 1 of 4: work, rest', 'Stage 1 of 4: work, rest'])
    await page.toggle('stuck')
    assert.match(flat(page.more()), /the coordinator answers · 2 min ago/, 'whose turn it is, where there is no pointer (0164 row 3)')
    assert.deepEqual(buttonsIn(page.more()).map(flat), ['Open session', 'Resolve', ''], 'its session stays within reach')
    // Archived in dsh, a coordinator gets no reports: they are the owner's again.
    project.coordinator = { sessionId: 'c1', state: 'archived', live: false }
    await page.refresh()
    assert.match(page.parts()[1], /^Coordinator Archived/)
    assert.deepEqual(page.rows().map((row) => flat(inClass(row, 'hui-pj-act')[0])), ['See failure', 'Review', 'Open session', 'Open session'])
  })
  delete project.coordinator
  await over({ projects: [project] }, { t: 'en' }, async (page) => {
    await page.open('Dot')
    assert.equal(flat(inClass(page.row('stuck'), 'hui-pj-act')[0]), 'Start coordinator')
  })
})

test('a thread stopped for its tokens needs its owner, who lets it go on from its row (0173 row 20)', async () => {
  const project = projectOf('dot', 'Dot', { threads: [
    threadOf('s1', 'climbing', 'working', { createdAt: 1, lastReportAt: 2, lastStatus: 'working', stopped: 157200000 }),
    threadOf('s2', 'closed', 'resolved', { createdAt: 1, stopped: 30000000 }),
  ] })
  await over({ projects: [project] }, { t: 'en', onPost: () => 'thread s1 is not stopped' }, async (page) => {
    await page.open('Dot')
    const needs = inClass(page.find((n) => n.type === 'section' && n.props['aria-label'] === 'Needs you'), 'hui-pj-row')
    assert.deepEqual(needs.map(stateOf), ['Used 157M tokens'], 'a closed one asks nothing')
    await page.press(page.button('Go on', page.row('climbing')))
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/thread/go-on', { sessionId: 's1' }])
    assert.deepEqual(page.alerts().filter((text) => !text.startsWith('Not read')), ['Not let go on: this thread is not stopped'])
  })
})

test('pull requests: a thread\'s states, number, signals and actions; the section with the open ones (0105 P3)', async () => {
  const now = Date.now()
  const url = (n) => `https://github.com/o/r/pull/${n}`
  const thread = (sessionId, task, state, pr, extra = {}) => threadOf(sessionId, task, state, { createdAt: now, lastReportAt: now - 60000, pr, ...extra })
  const project = projectOf('dot', 'Dot', {
    checks: { '/w/dot': 'npm test' }, pullRequests: true,
    threads: [
      thread('r1', 'ready', 'resolved', { url: url(1), number: 1, state: 'open', rounds: 0, checks: 'success', mergeReady: true, mergeability: 'mergeable' }),
      thread('r2', 'stuck', 'resolved', { url: url(2), number: 2, state: 'open', rounds: 3, stuck: 'checks', checks: 'failure' }),
      thread('r3', 'conflicted', 'resolved', { url: url(3), number: 3, state: 'open', rounds: 3, stuck: 'conflict' }),
      thread('r4', 'failed', 'resolved', { state: 'failed', error: 'Command failed: git -C /w/r4 push origin hookah/r4:hookah/r4' }),
      thread('r5', 'fixing', 'working', { url: url(5), number: 5, state: 'open', rounds: 1, round: { k: 1 }, checks: 'failure' }),
      thread('r6', 'due', 'resolved', { url: url(6), number: 6, state: 'open', rounds: 1, checks: 'failure' }),
      thread('r7', 'running', 'resolved', { url: url(7), number: 7, state: 'open', rounds: 0, checks: 'pending' }),
      thread('r8', 'waiting', 'resolved', { url: url(8), number: 8, state: 'open', rounds: 0, checks: 'success', mergeReady: false, error: 'push refused' }),
      thread('r9', 'asking', 'idle', { url: url(9), number: 9, state: 'open', rounds: 2 }, { lastStatus: 'question' }),
      thread('r10', 'merged', 'archived', { url: url(10), number: 10, state: 'merged', rounds: 0 }),
      thread('r11', 'closed', 'resolved', { url: url(11), number: 11, state: 'closed', rounds: 0 }),
      thread('r12', 'opening', 'resolved', { state: 'opening' }),
      thread('r13', 'kept', 'archived', { url: url(13), number: 13, state: 'open', rounds: 0 }),
      thread('r14', 'spent', 'resolved', { url: url(14), number: 14, state: 'open', rounds: 3, checks: 'failure' }),
    ],
  })
  const pulls = {
    items: [
      { number: 1, url: url(1), title: 'Ready thing', author: 'me', draft: false, checks: 'success', review: 'approved', thread: { sessionId: 'r1', task: 'ready\n  now' } },
      { number: 20, url: url(20), title: 'Someone else', author: 'bob', draft: true, checks: 'none', review: 'review-required' },
    ],
    errors: ['o/x: not found'],
  }
  const tabs = [], savedOpen = globalThis.open
  globalThis.open = (...args) => tabs.push(args)
  try {
    await over({ forge: true, projects: [project], pulls }, { t: 'en', onPost: (path) => (path === '/hookah/projects/thread/pr' ? 'thread r4 is not resolved' : undefined) }, async (page) => {
      // p3#6: a thread working in a round counts as working.
      assert.ok(flat(page.projects()[0]).includes('1 working'))
      await page.open('Dot')
      const section = (title) => inClass(page.find((n) => n.type === 'section' && n.props['aria-label'] === title), 'hui-pj-row').map(stateOf)
      assert.deepEqual(section('Needs you'), ['Ready to merge', 'CI failed', 'CI failed', 'Merge conflict', 'PR not opened', 'Asks you'])
      assert.deepEqual(section('In progress'), ['Fixing', 'Fixing', 'Opening PR', 'Checks running', 'Awaiting review'])
      assert.deepEqual(['ready', 'stuck', 'conflicted', 'fixing', 'running', 'waiting'].map(page.track), ['Stage 4 of 4: merge, ask', 'Stage 2 of 4: check, bad', 'Stage 4 of 4: merge, bad', 'Stage 2 of 4: check, work', 'Stage 2 of 4: check, work', 'Stage 3 of 4: review, rest'])
      const sub = (name) => [stateOf(page.row(name)), flat(inClass(page.row(name), 'hui-pj-nr')[0]), inClass(page.row(name), 'hui-pj-state')[0].props.title].filter(Boolean).join(' · ')
      // p3#6: rounds used up reads CI failed before the server marks it stuck; p3#7: no branch or worktree path in an error.
      assert.deepEqual(['stuck', 'spent', 'conflicted', 'failed', 'fixing', 'due'].map(sub), [
        'CI failed · #2 · after 3 rounds', 'CI failed · #14 · after 3 rounds', 'Merge conflict · #3 · after 3 rounds', 'PR not opened · Command failed: git -C its worktree push origin its branch:its branch',
        'Fixing · #5 · round 1 of 3', 'Fixing · #6 · round 2 of 3 due'])
      const act = (name, label) => page.press(page.button(label, inClass(page.row(name), 'hui-pj-act')[0]))
      assert.deepEqual(['ready', 'waiting', 'spent', 'stuck', 'failed', 'asking'].map((name) => buttonsIn(inClass(page.row(name), 'hui-pj-act')[0]).map((n) => [flat(n), n.props['data-variant']])[0]),
        [['Open PR', 'primary'], ['Open PR', 'outline'], ['Open PR', 'outline'], ['Fix again', 'outline'], ['Retry PR', 'outline'], ['Open session', 'outline']])
      await act('ready', 'Open PR')
      assert.deepEqual(tabs, [[url(1), '_blank', 'noopener']])
      await act('stuck', 'Fix again')
      assert.deepEqual(page.posted.at(-1), ['/hookah/projects/thread/pr/again', { sessionId: 'r2' }])
      await act('failed', 'Retry PR')
      assert.deepEqual(page.posted.at(-1), ['/hookah/projects/thread/pr', { sessionId: 'r4' }])
      const refused = () => page.alerts().filter((text) => !text.startsWith('Not read'))
      assert.deepEqual(refused(), ['Not done: this thread is not resolved'])
      await page.toggle('failed')
      assert.deepEqual([refused(), buttonsIn(page.row('failed')).filter((n) => flat(n) === 'Retry PR').length], [['Not done: this thread is not resolved'], 1], 'the refusal and its one button outlive opening the row')
      // An opened row has Open PR once, whatever the row's own action is; a failed push's line.
      const prs = (name) => buttonsIn(page.row(name)).filter((n) => flat(n) === 'Open PR').length
      await page.toggle('asking')
      assert.equal(prs('asking'), 1)
      await page.press(page.button('Open PR', page.more()))
      assert.deepEqual(tabs.at(-1), [url(9), '_blank', 'noopener'])
      await page.toggle('waiting')
      assert.equal(prs('waiting'), 1)
      assert.match(flat(page.more()), /#8, Checks passed .*Last push failed: push refused/)
      // p3#6: an archived thread whose pull request is still open reads Archived.
        assert.deepEqual(section('Done'), ['', 'PR closed', ''])
      assert.deepEqual(buttonsIn(inClass(page.row('merged'), 'hui-pj-act')[0]).map((n) => [flat(n), n.props['data-variant']]), [['Open PR', 'ghost']])
      // p3#6: with the setting off, a failed opening is Resolved and a failed check is CI failed with nothing due.
      project.pullRequests = false
      page.runtime.unmount()
      page.render()
      await page.refresh()
      assert.equal(stateOf(page.row('failed')), 'Resolved')
      assert.equal(sub('due'), 'CI failed · #6')

      // 0105 row 16: the open ones the owner wrote or is asked to review.
      // The first stands for a thread already in the list: its number, checks and review are there (0167 row 5).
      assert.deepEqual(page.sections().slice(2), ['Pull requests 1', 'Done 4'])
      const theirs = inClass(page.find((n) => n.type === 'section' && n.props['aria-label'] === 'Pull requests'), 'hui-pj-row')
      assert.deepEqual(theirs.map((row) => [nameOf(row), flat(inClass(row, 'hui-pj-nr')[0]), flat(inClass(row, 'hui-pj-stands')[0])]), [['Someone else', '#20', 'Review required · Draft · by bob']])
      await page.toggle('ready')
      assert.match(flat(page.more()), /Pull request #1, Approved, Checks passed/)
      assert.deepEqual(page.alerts(), ['Not read: o/x: not found'])
      await page.press(page.button('Open PR', page.row('Someone else')))
      assert.deepEqual(tabs.at(-1), [url(20), '_blank', 'noopener'])
    })
  } finally {
    globalThis.open = savedOpen
  }
  // Without the forge there is no such section.
  await over({ forge: false, projects: [project] }, { t: 'en' }, async (page) => {
    await page.open('Dot')
    assert.equal(page.sections().length, 3)
  })
})

test('way back: a thread\'s session leads to its coordinator\'s, or without one to the project\'s page (0129 rows 1-4, 0163 row 7)', async () => {
  const project = projectOf('dot', 'Dot', { threads: [threadOf('w1', 'working one', 'working')] })
  const owner = (kind, coordinator) => ({ projectId: 'dot', name: 'Dot', kind, coordinator }), sessions = { w1: owner('thread', 'hub'), old: owner('coordinator', 'hub'), alone: owner('thread') }
  await over({ projects: [project], sessions, owners: { hub: 'hub', w1: 'hub' } }, { t: 'en' }, async (page) => {
    // Row 1: dsh's session header seat, left of agent-preset's -10, given the session id.
    const seat = page.registered['conversation.session.header.actions']
    assert.deepEqual([seat.options.id, seat.options.order], ['hookah-projects', -20])
    const header = async (sessionId) => {
      const props = { ...seat.options.inject(sessionId), t: page.props.t }
      page.runtime.render(seat.component, props)
      await settle()
      return page.runtime.render(seat.component, props)
    }
    const back = async (sessionId) => { const [button] = buttonsIn(await header(sessionId)); button.props.onClick(); return button }
    // Rows 2, 4: the project's name after a chevron, named in full for screen readers.
    const button = await back('w1')
    assert.deepEqual([button.props['aria-label'], button.props.title, flat(button)], ['Back to Dot in Projects', 'Back to Dot in Projects', 'Dot'])
    assert.ok(nodes(button).some((n) => n.type === 'svg'), 'the chevron')
    assert.deepEqual([page.opened, page.layout.selected], [['hub'], []])
    await back('old')
    assert.deepEqual(page.opened, ['hub', 'hub'], 'a former coordinator\'s too')
    // The coordinator has its project as a view, and no way back; a session of no project has neither.
    for (const id of ['hub', 'stranger']) assert.equal(await header(id), null, id)
    await back('alone')
    assert.equal(page.layout.selected.at(-1), 'hookah-projects')
    page.render()
    await page.refresh()
    assert.equal(flat(page.find((n) => n.type === 'h1')), 'Dot')
  })
})

test('under the field of a project\'s session stands the project, elsewhere what dsh has there (0163 row 42)', async () => {
  const sessions = { w1: { projectId: 'dot', name: 'Dot', kind: 'thread' }, hub: { projectId: 'dot', name: 'Dot', kind: 'coordinator' } }
  await over({ projects: [projectOf('dot', 'Dot')], sessions, owners: { hub: 'hub', w1: 'hub', gone: 'hub' } }, { t: 'en' }, async (page) => {
    const seat = page.registered['hookah.composer.place']
    const place = async (sessionId) => {
      const props = { ...seat.options.inject(sessionId), draw: (icon, name) => ['icon', name] }, seen = []
      const Seat = () => page.runtime.React.createElement(seat.component, props, 'the folder')
      for (let i = 0; i < 4; i += 1) { seen.push(flat(page.runtime.render(Seat, {}))); await settle() }
      return seen
    }
    await place('hub')
    for (const id of ['hub', 'w1']) { const seen = await place(id); assert.deepEqual([seen.at(-1), seen.includes('the folder')], ['icon Dot', false], id) }
    assert.deepEqual(new Set(await place('stranger')), new Set(['the folder']))
    assert.equal((await place('gone')).at(-1), 'the folder', 'the host knows it no more')
  })
})

test('Archive resolved, at Done: every resolved thread of the project, one at a time, and what was refused (0130 P2)', async () => {
  const long = `long ${'x'.repeat(100)}`, at = Date.now() - 60000, thread = (sessionId, task, state) => threadOf(sessionId, task, state, { lastReportAt: at })
  const project = projectOf('dot', 'dot', { threads: [thread('r1', 'alpha', 'resolved'), thread('a1', 'gone', 'archived'), thread('w1', 'working one', 'working'), thread('r2', long, 'resolved')] })
  const onPost = (_url, { sessionId }) => {
    if (sessionId === 'r2') return 'thread r2 is still working (turn); add stop to stop it and archive'
    project.threads.find((x) => x.sessionId === sessionId).state = 'archived'
    return undefined
  }
  await over({ projects: [project, projectOf('cog', 'cog', { threads: [thread('c2', 'of another project', 'resolved')] })] }, { t: 'en', onPost }, async (page) => {
    await page.open('dot')
    await page.click('Archive resolved')
    assert.equal(page.dialog().props['aria-label'], 'Archive resolved threads')
    assert.ok(textOf(page.dialog()).includes('Archive 2 resolved threads? Each worktree is removed if it has no uncommitted changes; every branch is kept.'))
    await page.confirm('Archive')
    await page.refresh()
    assert.deepEqual(page.posted, ['r1', 'r2'].map((sessionId) => ['/hookah/projects/thread/archive', { sessionId, stop: false }]), 'one at a time, in the listed order')
    const status = flat(nodes(page.dialog()).find((n) => n.props.role === 'status'))
    assert.ok(status.includes('Archived 1 of 2.'))
    assert.ok(status.includes(`${long.slice(0, 79)}…: thread r2 is still working (turn); add stop to stop it and archive`), 'the task cut to 80 characters')
    await page.confirm('Close')
    await page.click('Archive resolved')
    assert.ok(textOf(page.dialog()).includes('Archive 1 resolved thread? Its worktree is removed'))
    await page.confirm('Cancel')
    project.threads.find((x) => x.sessionId === 'r2').state = 'archived'
    page.runtime.unmount()
    page.render()
    await page.refresh()
    assert.equal(page.button('Archive resolved'), undefined, 'none left')
  })
})

test('Done stands in days, shows nine until all are asked for, and is searched by title and number (0167 row 6)', async () => {
  const day = 24 * 60 * min, noon = new Date().setHours(0, 0, 0, 0) + 1, over1 = (i, at, extra) => threadOf(`d${i}`, `job ${i}`, 'archived', { lastReportAt: at, ...extra })
  const project = projectOf('dot', 'Dot', { coordinator: { sessionId: 'c1', state: 'idle', live: true }, threads: [] })
  await over({ projects: [project] }, { t: 'en' }, async (page) => {
    page.showChat = () => { page.chats = (page.chats ?? 0) + 1 }
    await page.inside('c1')
    // Nothing at work: what comes next is said in Chat (0167 row 8).
    assert.match(flat(page.tree), /Nothing at work Tell the coordinator in Chat what comes next\./)
    await page.click('Go to Chat')
    assert.equal(page.chats, 1)
    project.threads = [over1(0, noon), over1(1, noon - 1000), over1(2, noon - 3 * day), ...Array.from({ length: 9 }, (_, i) => over1(i + 3, noon - (20 + i) * day, i === 8 ? { pr: { number: 77, state: 'merged', url: 'u' } } : {}))]
    await page.click('Pause Dot')
    const days = () => inClass(page.tree, 'hui-pj-day').map(flat)
    assert.deepEqual([page.sections(), days(), page.rows().length], [['Done 12'], ['Today', 'Yesterday', 'This week', 'Earlier'], 9])
    await page.click('Find in Done')
    page.type('Find in Done', '#77')
    assert.deepEqual(page.rows().map(nameOf), ['job 11'], 'among all of them')
    page.type('Find in Done', 'nowhere')
    assert.match(flat(page.tree), /Nothing found\./)
    page.field('Find in Done').props.onKeyDown({ key: 'Escape', stopPropagation() {} })
    page.render()
    assert.equal(page.rows().length, 9)
    await page.click('Show all 12')
    assert.deepEqual([page.rows().length, page.button('Show all 12')], [12, undefined])
  })
})

test('with room for two columns a thread opens beside the list, in place of the project\'s state (0167 rows 2, 7)', async () => {
  const saved = globalThis.ResizeObserver
  globalThis.ResizeObserver = class { observe() {} disconnect() {} }
  try {
    const project = projectOf('dot', 'Dot', { coordinator: { sessionId: 'c1', state: 'idle', live: true }, threads: [threadOf('w1', 'one', 'working', { step: 4, criteria: [{ id: 'A1', text: 'it works', named: true }] }), threadOf('w2', 'two', 'idle'), threadOf('w3', 'three', 'resolved')] })
    await over({ projects: [project] }, { t: 'en' }, async (page) => {
      await page.inside('c1')
      await page.widen()
      const aside = () => nodes(page.tree).find((n) => n.type === 'aside')
      assert.match(flat(aside()), /^Spent today .*Waits for 1 thread\./)
      assert.equal(stateOf(page.row('one')), 'Working, step 4')
      await page.toggle('one')
      assert.match(flat(aside()), /^one .*Working, step 4 .*A1 · it works/)
      assert.equal(inClass(page.row('one'), 'hui-pj-more').length, 0, 'not under its row as well')
      assert.equal(page.button('Open session', aside()).props['data-variant'], 'primary')
      await page.click('Back to the project')
      assert.match(flat(aside()), /^Spent today/)
      // What is over has no bar, there or on its row.
      await page.toggle('three')
      assert.match(flat(aside()), /^three .*Resolved/)
      assert.equal(inClass(aside(), 'hui-pj-track').length, 0)
      // dsh tells first that the coordinator works.
      await page.toggle('three')
      page.asking.set('c1', { running: true })
      await page.refresh()
      assert.match(flat(page.part('Coordinator')), /Working\./)
    })
  } finally { globalThis.ResizeObserver = saved }
})

test('proposed rules: on the project\'s page with Add to rules and Dismiss, and in its row on the overview (0140 P1)', async () => {
  const proposal = (id, rule) => ({ id, rule, why: 'Both threads hit it.', at: Date.now(), tasks: ['fix the parser', 'x'.repeat(80)] })
  const projects = [
    projectOf('aaa', 'Aaa'),
    projectOf('dot', 'Dot', { ruleProposals: [proposal(1, 'Unset every proxy variable\nbefore tests.'), { ...proposal(2, 'Copy _version.py.'), for: 'reviews' }] }),
    projectOf('one', 'One', { ruleProposals: [proposal(1, 'One rule.')] }),
  ]
  await over({ projects }, { t: 'en' }, async (page) => {
    // Row 10: said in the project's row, and those projects sort with what needs the owner.
    assert.deepEqual(page.projects().map((row) => [nameOf(row), flat(inClass(row, 'hui-pj-sub')[0])]), [['Dot', '2 rules proposed'], ['One', '1 rule proposed'], ['Aaa', 'No open threads']])
    await page.open('Dot')
    // Row 8: above the threads; the rule as written, why, the tasks cut at 60; who it is for (0149 row 6).
    const rules = inClass(page.tree, 'hui-pj-rule')
    assert.deepEqual(rules.map((r) => textOf(nodes(r).find((n) => n.type === 'p'))), ['Unset every proxy variable\nbefore tests.', 'Copy _version.py.'])
    assert.equal(flat(inClass(rules[0], 'hui-pj-note')[0]), `For threads · Why: Both threads hit it. · Seen in: fix the parser; ${'x'.repeat(59)}…`)
    assert.ok(flat(inClass(rules[1], 'hui-pj-note')[0]).startsWith('For reviews'))
    await page.press(page.button('Add to rules', rules[0]))
    await page.press(page.button('Dismiss', rules[1]))
    assert.deepEqual(page.posted, [['/hookah/projects/rule', { projectId: 'dot', id: 1, action: 'add' }], ['/hookah/projects/rule', { projectId: 'dot', id: 2, action: 'dismiss' }]])
  })
  await over({ projects: [projectOf('dot', 'Dot')] }, { t: 'en' }, async (page) => {
    await page.open('Dot')
    assert.equal(page.find((n) => n.props['aria-label'] === 'Proposed rules'), undefined)
  })
})

/** A store as dsh's services are: a value, its listeners, and how often it is watched. */
const store = (value) => {
  const told = new Set()
  return { told, getSnapshot: () => value, subscribe: (fn) => { told.add(fn); return () => told.delete(fn) }, set: (next) => { value = next; for (const fn of [...told]) fn() } }
}

/** The browser half in a session: dsh's services, the state and owners it reads, and what it registered there. */
async function inSession({ project, owners, sessions }, body) {
  const runtime = hookRuntime(), slots = new Map(), disposers = [], reads = [], opened = [], logged = mock.method(console, 'error', () => {})
  const mounted = store(undefined), status = store(new Map()), locale = store({ revision: 1 })
  const services = {
    sessionPanelActivities: { register: (activity) => { services.activity = activity; return () => { services.activity = undefined } } },
    'uiSession:sessionStatus': status, uiSession: { sessionStatus: status },
    sidebarRight: { mounted, openResource: (...args) => { if (services.noTab) throw new Error('no type'); opened.push(args) } },
    ...sessions && { sessions, sessionOwners: { set: () => () => {} } },
  }
  let dictionary
  const t = (key) => dictionary.en[key] ?? key
  const ctx = {
    get: (name) => services[name],
    effect: (fn) => { const off = fn(); disposers.push(off); return off },
    // As dsh's: a service that was not asked for by its name is not there.
    inject: (names, fn) => { if (names.every((n) => services[n] !== undefined)) fn({ effect: ctx.effect, ...Object.fromEntries(names.map((n) => [n, services[n]])) }) },
    locale: { ...locale, register: (_ns, d) => { dictionary = d; return () => {} }, bind: () => t },
    slots: { inject: (_owner, fn) => fn(), register: (options, component) => { slots.set(options.name, { options, component }); return () => slots.delete(options.name) } },
    layout: layoutStub(), uiWorkspace: { openSession: (id) => opened.push(id) },
  }
  const saved = globalThis.fetch, reply = (value) => ({ ok: true, status: 200, json: async () => value })
  const said = { project, owners }
  globalThis.fetch = async (url, init) => {
    reads.push(url)
    if (init?.method === 'POST' && said.refuse !== undefined && url.endsWith('/project/archive')) return { ok: false, status: 409, json: async () => ({ error: said.refuse }) }
    return reply(url === '/hookah/projects/owners' ? { refreshMs: 60000, owners: said.owners } : { refreshMs: 60000, defaults: {}, projects: [structuredClone(said.project)] })
  }
  try {
    loadClient(runtime.React).api.apply(ctx)
    await settle()
    // Whatever the body watches ends with it, also when an assertion fails: a poll's timer would keep the run alive.
    const watch = (source, fn) => { const off = source.subscribe(fn); disposers.push(off); return off }
    await body({ ctx, watch, runtime, slots, services, reads, opened, mounted, status, locale, said, logged, t })
  } finally {
    runtime.unmount()
    for (const off of disposers) off?.()
    logged.mock.restore()
    globalThis.fetch = saved
  }
}
const ledOf = () => projectOf('dot', 'Dot', {
  coordinator: { sessionId: 'hub', state: 'idle', live: true }, queued: [{ id: 'q1', task: 'wait for it', startsAt: new Date(2026, 11, 29, 18, 5).toISOString(), factor: 2 }, { id: 'q2', task: 'no time yet' }],
  threads: [
    threadOf('w1', 'write it', 'working', { step: 13, usage: { cost: 0.45 } }),
    threadOf('m1', 'ready\none', 'resolved', { fullTask: 'ready one, in full', pr: { number: 214, state: 'open', checks: 'success', mergeReady: true }, usage: { total: 117000, cost: 1.5 } }),
    threadOf('c1', 'red one', 'resolved', { pr: { number: 9, state: 'open', checks: 'failure', stuck: 'checks', rounds: 3 } }),
    threadOf('b1', 'stuck one', 'idle', { lastStatus: 'blocked', lastReportAt: 5 }),
    threadOf('a1', 'old one', 'archived'), threadOf('d1', 'over one', 'resolved', { lastReportAt: 7 }), threadOf('i1', 'told one', 'idle', { lastStatus: 'done', lastReportAt: 9 }),
  ],
})

test('Threads in a coordinator\'s panel: a line each for what is open, in dsh\'s order, with a word at its end (0163 rows 1-4)', async () => {
  await inSession({ project: ledOf(), owners: { hub: 'hub', w1: 'hub', m1: 'hub' } }, async ({ watch, slots, services, reads, opened, status, locale, runtime, logged, t }) => {
    const { activity } = services
    assert.deepEqual([activity.id, activity.title(), activity.order > 100 && activity.order < 200], ['hookah-threads', 'Threads', true], 'after change requests, before subagents')
    // A thread's own panel has no such section, and reads no projects for it.
    const other = activity.observe('w1'), offOther = watch(other, () => {})
    assert.deepEqual([other.getSnapshot(), reads.filter((url) => url.endsWith('/state')).length], [[], 0])
    assert.equal(other.getSnapshot(), other.getSnapshot(), 'the same list while nothing changed')

    let told = 0
    const hub = activity.observe('hub'), off = watch(hub, () => { told++ })
    await settle()
    const lines = hub.getSnapshot()
    assert.ok(told > 0)
    assert.deepEqual(lines.map(({ id, status: at, time }) => [id, at, time]), [
      ['m1', 'attention', 'ready'], ['c1', 'attention', 'CI failed'],
      ['w1', 'running', 'step 13'], ['b1', 'waiting', 'blocked'], ['i1', 'waiting', 'done'], ['queued:q1', 'waiting', 'at 18:05'], ['queued:q2', 'waiting', 'queued'],
      // Resolved, not archived: finished, with its time, which dsh folds away.
      ['d1', 'done', 7],
    ])
    assert.equal(hub.getSnapshot(), lines)
    // The card has a subagent's parts (row 32): the name stands for the title, the whole task is not in it, an age is said once.
    assert.deepEqual([lines[0].text, lines[0].details], ['ready one', { statusText: 'Ready to merge', description: ['PR #214', '$1.50'], usage: { tokens: 117000 } }])
    const card = (key) => lines.find(({ id }) => id === key).details.statusText
    assert.equal(card('d1'), 'Resolved', 'dsh adds the time of a finished one')
    assert.match(card('i1'), /^Done · \d+d ago$/)
    assert.doesNotMatch(JSON.stringify(lines), /hookah\/|\/w\//, 'no branch and no path (0128 row 13)')

    // Row 3: beside the coordinator; a start in the queue opens nothing.
    lines[0].action.onClick()
    assert.deepEqual(opened, [['dsh-resource://subagentchat/session/m1', { kind: 'subagentchat', destination: 'sidebar' }]])
    assert.equal(lines[5].action, undefined)
    services.noTab = true
    lines[0].action.onClick()
    assert.deepEqual([opened.at(-1), logged.mock.calls.length], ['m1', 1], 'without dsh\'s tab, in the main view')

    // The icon is a subagent's (row 30): what became of it, not whose turn it is.
    assert.deepEqual(Object.fromEntries(lines.map(({ id, glyph }) => [id, glyph])),
      { m1: 'done', c1: 'failed', w1: 'running', b1: 'waiting', i1: 'done', 'queued:q1': 'waiting', 'queued:q2': 'waiting', d1: 'done' })
    assert.equal(slots.get('conversation.session.panel.activity.item.status'), undefined)

    // A dialog makes a thread the owner's; its click stays the same one.
    status.set(new Map([['w1', { pendingInteraction: {} }]]))
    const asks = hub.getSnapshot().find(({ id }) => id === 'w1')
    assert.deepEqual([asks.status, asks.glyph, asks.time, asks.action.onClick === lines[2].action.onClick], ['attention', 'attention', 'asks you', true])
    // dsh knows of a run before the host's next answer: the line says so, and the answer is asked for (row 30).
    const asked = () => reads.filter((url) => url.endsWith('/state')).length, sofar = asked()
    status.set(new Map([['i1', { running: true }]]))
    assert.deepEqual(hub.getSnapshot().filter(({ id }) => id === 'i1').map(({ status: at, time }) => [at, time]), [['running', 'working']])
    assert.equal(asked(), sofar + 1)
    status.set(new Map([['i1', { running: true, completionUnread: true }]]))
    assert.equal(asked(), sofar + 1, 'only a start or an end asks')
    await settle()

    const before = hub.getSnapshot()
    locale.set({ revision: 2 })
    assert.notEqual(hub.getSnapshot(), before, 'worded again in another language')
    assert.equal(t('threadsTitle'), 'Threads')

    off(); offOther()
  })
})

test('the view Project: there only while a coordinator is on screen; no title, no way back, and its question on top (0163 row 6, 0167 row 8)', async () => {
  const project = ledOf(), asking = new Map([['hub', { pendingInteraction: { questions: [{ question: 'Which one?' }] } }]])
  await inSession({ project, owners: { hub: 'hub', w1: 'hub' } }, async ({ ctx, watch, services, slots, mounted, opened, runtime, said }) => {
    const view = () => slots.get('conversation.view'), show = async (id) => { mounted.set(id); await settle() }
    assert.equal(view(), undefined)
    await show('w1')
    assert.equal(view(), undefined, 'not in a thread')
    await show('hub')
    assert.deepEqual([view().options.id, view().options.label()], ['hookah-project', 'Project'])
    const { component, options } = view()
    const props = { ...options.inject('hub'), useSessionStatus: (select) => select(asking) }
    const render = async () => { runtime.render(component, props); await settle(); return runtime.render(component, props) }
    const tree = await render()
    const text = flat(tree)
    assert.deepEqual(inClass(tree, 'hui-pj-head').map(flat).map((one) => one.replace(/( \d+).*/, '$1')), ['Needs you 2', 'In progress 5', 'Done 2'])
    assert.equal(buttonsIn(tree).some((n) => flat(n) === 'Settings'), false, 'the header has them (0164 row 6)')
    assert.equal(buttonsIn(tree).some((n) => flat(n) === 'New thread'), false, 'threads start through the coordinator')
    assert.match(text, /The coordinator asks you Which one\?/, 'the field that has the question is hidden')
    assert.equal(buttonsIn(tree).some((n) => flat(n) === 'Answer in Chat'), false, 'no look, no way there')
    assert.deepEqual([inClass(tree, 'hui-pj-back').length, inClass(tree, 'hui-pj-to').length, inClass(tree, 'hui-pj-split').length], [0, 0, 1])
    assert.match(readFileSync(new URL('../client/page.css', import.meta.url), 'utf8'), /^\.hui-pj-view \{[^}]*flex: 1 1 0; min-height: 0; height: auto \}/m, 'it takes the height of the pane, no more (0172 row 5)')
    assert.equal(opened.length, 0)

    // An archive of the project takes the session on screen along: the page comes, with the outcome (0128 row 29).
    // From the gear in the header, whatever the view (0164 row 6); a thread's session has none.
    const { component: Gear, options: head } = slots.get('conversation.session.header.utilities'), gearOf = (id) => ({ ...head.inject(id), useSessionStatus: props.useSessionStatus })
    runtime.unmount()
    assert.deepEqual(buttonsIn(runtime.render(Gear, gearOf('w1'))), [])
    runtime.unmount()
    const pressIn = (Part, given) => async (label) => { buttonsIn(runtime.render(Part, given)).find((n) => labelOf(n) === label || flat(n) === label).props.onClick({}); await settle(); return runtime.render(Part, given) }
    // dsh's layer over everything has what the gear opens.
    const { component: Over } = slots.get('shell.overlay'), Both = (given) => [runtime.React.createElement(Gear, given), runtime.React.createElement(Over, given)]
    const press = pressIn(Both, gearOf('hub'))
    runtime.render(Both, gearOf('hub'))
    await settle()
    await press('Settings for Dot')
    await press('Archive…')
    said.refuse = 'a thread still works'
    await press('Stop and archive')
    ctx.layout.set(null)
    await new Promise((resolve) => setTimeout(resolve, 5))
    assert.deepEqual(ctx.layout.selected, ['hookah-projects'])

    // A new coordinator took over: read again at once, the old one's view goes.
    const lines = services.activity.observe('hub')
    watch(lines, () => {})
    assert.equal(lines.getSnapshot().length, 8)
    said.owners = { new: 'new', hub: 'new' }
    runtime.unmount()
    runtime.render(component, props)
    await settle()
    await pressIn(component, props)('Pause project')
    await settle()
    assert.equal(view(), undefined, 'the session on screen coordinates nothing now')
    assert.deepEqual(lines.getSnapshot(), [], 'nor has it threads, though the projects as read still name it')
    await show('new')
    assert.equal(view().options.id, 'hookah-project')
    await show('w1')
    assert.equal(view(), undefined, 'gone with the coordinator')
  })
})

/** The page in the look: its field stands as an element that keeps what it was given. */
const inLook = async (state, options, body) => over(state, { t: 'en', ...options }, async (page) => {
  const held = [], given = {}
  page.inMode('projects')
  Object.assign(page.props, {
    retain: (id, got) => { held.push(id); got({ id, release: () => held.splice(held.indexOf(id), 1) }) },
    SessionProvider: ({ session, children }) => [`<${session.id}>`, children],
    renderSlot: (name, props) => { Object.assign(given, props, { name }); return [props.home.headline(), props.home.placeholder(), props.home.note, props.home.row, props.home.after] },
  })
  page.runtime.unmount()
  page.render()
  await page.refresh()
  await body(page, { held, given })
})

test('a proposed rule stands under Needs you on the start screen, opens to its reason and is answered there (0163 row 14)', async () => {
  const rule = { id: 4, rule: 'Unset every proxy variable\nbefore tests.', why: 'Both threads hit it.', at: Date.now() - 5 * 60000, tasks: ['fix the parser'] }
  const projects = [projectOf('a', 'Alpha', { coordinator: { sessionId: 'ca', state: 'idle', live: true } }), projectOf('b', 'Bravo', { coordinator: { sessionId: 'cb', state: 'idle', live: true }, ruleProposals: [rule] })]
  await inLook({ projects }, {}, async (page, { held }) => {
    assert.deepEqual(held, ['cb'], 'it counts as something to answer')
    assert.deepEqual(nodes(page.tree).filter((n) => n.type === 'section').map((n) => n.props['aria-label']), ['Needs you'])
    const [row] = inClass(page.tree, 'hui-pj-row')
    assert.match(flat(row), /Unset every proxy variable before tests\..*Rule proposed · Bravo · 5 min ago/)
    await page.press(page.button('Review', row))
    const [opened] = inClass(page.tree, 'hui-pj-row')
    assert.match(flat(opened), /For threads · Why: Both threads hit it\. · Seen in: fix the parser/)
    assert.equal(flat(opened).match(/Unset every proxy/g).length, 1, 'the title is the rule, once')
    await page.press(page.button('Add to rules', opened))
    assert.deepEqual(page.posted.filter(([url]) => url.endsWith('/rule')), [['/hookah/projects/rule', { projectId: 'b', id: 4, action: 'add' }]])
  })
})

test('the start screen: a field to the coordinator chosen, what waits, what works, the figures (0163 row 14)', async () => {
  const lead = (sessionId) => ({ sessionId, state: 'idle', live: true })
  const projects = [
    projectOf('a', 'Alpha', { coordinator: lead('ca'), threads: [threadOf('a1', 'busy', 'working'), threadOf('a2', 'its review', 'idle', { reviewOwed: true, lastStatus: 'done' }), threadOf('a3', 'rests', 'idle'),
      threadOf('a4', 'watched', 'idle', { lastStatus: 'done', pr: { state: 'open', watched: true, url: 'w1', number: 1 } }), threadOf('a5', 'watched, closed', 'resolved', { lastStatus: 'done', pr: { state: 'open', watched: true, url: 'w2', number: 2 } })] }),
    projectOf('b', 'Bravo', { coordinator: lead('cb'), threads: [threadOf('b1', 'merge me', 'resolved', { pr: { number: 7, url: 'u', state: 'open', checks: 'success', mergeReady: true } })] }),
    projectOf('c', 'Charlie'), projectOf('old', 'Old', { archivedAt: '2026-12-01T00:00:00.000Z' }),
  ]
  await inLook({ projects }, {}, async (page, { held, given }) => {
    // The one with something to answer, until another is chosen.
    assert.deepEqual([held, given.name, given.home.headline(), given.home.lists], [['cb'], 'hookah.projects.field', 'What are we building?', true])
    assert.deepEqual(nodes(page.tree).filter((n) => n.type === 'section').map((n) => n.props['aria-label']), ['Needs you', 'Working now', 'In review'])
    // In review: one Hookah reviews, and those whose pull request the coordinator had opened, resolved ones too; what merely rests is not listed.
    assert.deepEqual(['its review', 'watched', 'watched, closed', 'rests'].map((name) => page.row(name) !== undefined), [true, true, true, false])
    assert.deepEqual(buttonsIn(page.row('watched, closed')).map(flat).filter((text) => text.includes('PR')).length > 0 || nodes(page.row('watched, closed')).some((n) => n.props?.href === 'w2'), true, 'it opens')
    assert.deepEqual(page.cells().map((text) => text.split(' ')[0]), ['Today', 'Last', 'Cache', 'First-try'])
    // It stays the one, whoever waits next.
    projects[0].threads.push(threadOf('a2', 'merge me too', 'resolved', { pr: { number: 8, url: 'u', state: 'open', checks: 'success', mergeReady: true } }), threadOf('a3', 'and me', 'resolved', { pr: { number: 9, url: 'u', state: 'open', checks: 'success', mergeReady: true } }))
    await page.refresh()
    assert.deepEqual(held, ['cb'])
    const moved = []
    given.home.mover((id) => moved.push(id))
    assert.deepEqual(page.menu('Project').map(flat), ['Alpha', 'Bravo', 'Charlie', 'New project…'])
    // By name or folder; the way to a new one stays (row 42).
    const look = (value) => { page.find((n) => n.props['aria-label'] === 'Search projects').props.onChange({ target: { value } }); page.render(); return menuItems(page.tree).map(flat) }
    assert.deepEqual([look('RAV'), look('nowhere'), look('')], [['Bravo', 'New project…'], ['New project…'], ['Alpha', 'Bravo', 'Charlie', 'New project…']])
    menuItems(page.tree).find((n) => flat(n) === 'Alpha').props.onClick()
    await page.refresh()
    assert.deepEqual([held, moved], [['ca'], ['ca']], 'the session before is let go, after what was typed went to the next')
    page.menu('Project').at(-1).props.onClick()
    page.render()
    assert.equal(page.dialog().props['aria-label'], 'New project')
    await page.confirm('Cancel')
    assert.deepEqual(held, ['ca'])
    given.onSent('ca')
    assert.deepEqual(page.opened, ['ca'])
    page.runtime.unmount()
    assert.deepEqual(held, [])
  })
  // A coordinator that cannot start leaves the choice of another project.
  await inLook({ projects: [projectOf('c', 'Charlie')] }, { onPost: () => 'no model' }, async (page, { held }) => {
    assert.deepEqual([page.alerts(), held], [['Not started: no model'], []])
    assert.deepEqual([page.menu('Project').map(flat), page.find((n) => n.props['aria-label'] === 'Search projects')], [['Charlie', 'New project…'], undefined], 'nothing to search in')
  })
  for (const [list, text] of [[[], 'A project is a name and one or more folders or repositories.'], [[projects[3]], 'Every project is archived.']]) {
    await inLook({ projects: list }, {}, async (page, { held }) => {
      assert.ok(flat(page.tree).includes(text))
      assert.deepEqual(held, [])
      await page.click('New project')
      assert.equal(page.dialog().props['aria-label'], 'New project')
      await page.confirm('Cancel')
    })
  }
})

test('a project nobody coordinates: a field over the session the host makes, its settings and a thread without one (0163 row 15)', async () => {
  const project = projectOf('dot', 'Dot', { dirs: ['/w/photos'] })
  let refuse
  await inLook({ projects: [project] }, { onPost: (url) => refuse ?? (url.endsWith('/draft') ? { sessionId: 'd1' } : undefined) }, async (page, { held, given }) => {
    page.registered['hookah.mode'].options.inject().openPage('dot')
    await page.refresh()
    await page.refresh()
    assert.deepEqual([page.posted.at(-1), held], [['/hookah/projects/project/draft', { projectId: 'dot' }], ['d1']])
    assert.deepEqual([given.home.headline(), given.home.placeholder(), flat(given.home.note), given.home.lists], ['Dot', 'What should this project do first?', 'It has no coordinator yet. Your first message starts one.', false])
    assert.ok(flat(page.tree).includes('photos'))
    await page.click('Start a thread without one')
    assert.equal(page.dialog().props['aria-label'], 'New thread in Dot')
    await page.confirm('Cancel')
    // Paused it starts no thread; with threads it lists them.
    Object.assign(project, { pausedAt: '2026-12-18T22:40:00.000Z', pauseReason: 'owner', coordinator: { sessionId: 'c0', state: 'archived' }, threads: [threadOf('t1', 'left over', 'idle')] })
    page.runtime.unmount()
    page.render()
    await page.refresh()
    assert.equal(page.button('Start a thread without one'), undefined)
    assert.ok(page.button('Resume the project Dot') ?? page.button('Resume'))
    assert.deepEqual([given.home.lists, page.rows().map(nameOf)], [true, ['left over']])
    // A refusal says why, and leaves the rest of the page.
    refuse = 'no model'
    page.runtime.unmount()
    page.render()
    await page.refresh()
    assert.deepEqual(page.alerts(), ['Not started: no model'])
    assert.ok(page.button('Settings'))
  })
})

test('the field: dsh\'s start screen with our words, and a message on its way leads to its session', () => {
  const runtime = hookRuntime(), registered = {}, sent = [], drawn = []
  loadClient(runtime.React).api.apply({
    effect: (fn) => fn(), inject: () => {}, layout: layoutStub(), locale: { register: () => () => {}, bind: () => (key) => key },
    slots: { inject: (_owner, fn) => fn(), register: (options, component) => { registered[options.name] = { options, component } } },
  })
  assert.deepEqual(registered.main.options.children, { 'hookah.projects.field': { kind: 'single', scope: 'session' } })
  let pending = [{ requestId: 'old' }]
  const home = { headline: () => 'Hello' }
  const render = () => runtime.render(registered['hookah.projects.field'].component, { sessionId: 's1', home, onSent: (id) => sent.push(id), useSession: (select) => select({ pendingSubmissions: pending }), renderFactorySlot: (...given) => { drawn.push(given); return null } })
  render()
  assert.deepEqual([drawn[0][0], drawn[0][1].variant, drawn[0][1].hero, drawn[0][1].huiHome], ['conversation.content', 'embedded', true, home])
  assert.deepEqual(sent, [], 'one from before is not news')
  pending = [...pending, { requestId: 'new' }]
  render()
  assert.deepEqual(sent, ['s1'])
  pending = []
  render()
  assert.deepEqual(sent, ['s1'])
})

test('folders and repositories: one field finds what the owner has on GitHub, takes an address or a path, and names the project (0171 rows 9, 10)', async () => {
  const items = ['acme/web-shop', 'acme/web-api', 'acme/import-jobs', 'acme/web-docs', 'x/web1', 'x/web2', 'x/web3'].map((name, i) => ({ name, about: name === 'acme/import-jobs' ? 'Nightly web imports' : '', private: i === 0, at: Date.now() - 3600000 }))
  const field = 'Repository, address or folder'
  await over({ repositories: { items }, projects: [projectOf('dot', 'Dot')] }, { t: 'en' }, async (page) => {
    const options = () => nodes(page.dialog()).filter((n) => n.props.role === 'option'), names = () => options().map((n) => flat(inClass(n, 'hui-pj-repo')[0]))
    const chosen = () => options().findIndex((n) => n.props['aria-selected']), add = () => page.button('Add project', page.footer())
    await page.click('Add project')
    assert.equal(options().length, 0, 'nothing before something is typed')
    page.field(field).props.onFocus()
    page.type(field, 'web')
    assert.ok(textOf(page.dialog()).includes('Reading your GitHub repositories'))
    await page.refresh()
    assert.deepEqual([names().map((name) => name.replaceAll(' ', '')), chosen()], [['acme/web-shopPrivate', 'acme/web-api', 'acme/import-jobs', 'acme/web-docs', 'x/web1'], 0], 'five, by name or description')
    assert.ok(textOf(page.dialog()).includes('Or paste an address or a path.'))
    page.key(field, 'ArrowUp')
    assert.equal(chosen(), 4)
    page.key(field, 'ArrowDown')
    assert.deepEqual([chosen(), page.key(field, 'Escape'), options().length, page.key(field, 'Escape')], [0, true, 0, false], 'the first Escape is the list\'s')
    await page.enter(field)
    assert.equal(page.field(field).props.value, 'web', 'a closed list adds nothing')
    page.type(field, '')
    await page.enter(field)
    assert.equal(page.button('Remove', page.dialog()), undefined, 'nor does an empty field')
    page.type(field, 'x/web3')
    assert.deepEqual([names()[0], options().length], ['x/web3', 1])
    page.type(field, 'acme/web')
    assert.equal(add().props.disabled, false, 'its name is the project\'s')
    page.type(field, 'web shop')
    assert.equal(options().length, 1, 'every word counts')
    await page.enter(field)
    assert.deepEqual([page.field('Name').props.value, page.field(field).props.value], ['web-shop', ''])
    assert.ok(textOf(page.dialog()).includes('Is cloned when you add the project'))
    page.type(field, 'nothing like it')
    assert.ok(textOf(page.dialog()).includes('No GitHub repository of yours has that'))
    await page.enter(field)
    assert.equal(page.field(field).props.value, 'nothing like it', 'what is no place stays in the field')
    page.type(field, 'https://github.com/other/tool/tree/main')
    assert.deepEqual(names(), ['other/tool'])
    await page.press(options()[0])
    page.type(field, '/w/photos')
    assert.deepEqual(names(), ['photos'])
    await page.press(add())
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/projects', { name: 'web-shop', dirs: ['acme/web-shop', 'https://github.com/other/tool/tree/main', '/w/photos'] }], 'what still stands in the field goes too')
  })
  await over({ repositories: { items: [], reason: 'gh is not installed on this computer' }, projects: [projectOf('dot', 'Dot')] }, { t: 'en' }, async (page) => {
    await page.click('Add project')
    page.field(field).props.onFocus()
    page.type(field, 'web')
    await page.refresh()
    assert.ok(textOf(page.dialog()).includes('were not read: gh is not installed on this computer. An address, owner/name or a path still works.'))
  })
})

test('a repository on its way: its card, what waits for it, what failed; and its rows in the settings with Remove (0171 rows 11, 12)', async () => {
  const at = (name, state, more) => ({ name: `acme/${name}`, dir: `/h/repos/dot/${name}`, state, ...more })
  const clones = [at('web', 'ready'), at('api', 'cloning', { percent: 62, amount: '148.03 MiB' }), at('jobs', 'failed', { error: 'github.com did not find it' }), at('docs', 'stopped')]
  const queued = [{ id: 'q', task: 'Add search', waits: 'acme/api', once: true }]
  const project = projectOf('dot', 'Dot', { dirs: ['/w/photos', '/h/repos/dot/web'], clones, queued })
  const state = { projects: [project] }
  let after
  await over(state, { t: 'en', onPost: () => { after?.() } }, async (page) => {
    await page.open('Dot')
    const cards = () => inClass(page.tree, 'hui-pj-clone'), sent = () => page.posted.splice(0).map(([url, { projectId, dir, ...body }]) => [url.split('/').at(-1), dir, body])
    assert.deepEqual(cards().map((n) => flat(inClass(n, 'hui-pj-clone')[0] ?? n)).map((said) => said.replace(/\s+/g, ' ')), [
      'Cloning acme/api 62% 148 MiB so far. Threads for it start when it is done. You can close this page; it goes on. Stop',
      'acme/jobs was not cloned github.com did not find it. Threads for it wait. Remove Try again',
      'acme/docs was not cloned You stopped it. Threads for it wait until you try again. Remove Try again',
    ])
    assert.equal(nodes(cards()[0]).find((n) => n.props.role === 'progressbar').props['aria-valuenow'], 62)
    assert.ok(flat(page.row('Add search')).includes('Waits for acme/api'))
    await page.click('Stop cloning acme/api')
    await page.click('Clone again: acme/jobs')
    await page.click('Remove acme/docs')
    assert.deepEqual(sent(), [['repository', '/h/repos/dot/api', { action: 'stop' }], ['repository', '/h/repos/dot/jobs', { action: 'retry' }], ['repository', '/h/repos/dot/docs', { action: 'remove' }]])
    await page.click('New thread')
    page.pick('Works in', 'acme/api')
    await page.confirm('Cancel')

    await page.click('Settings')
    const said = textOf(page.dialog()).replace(/\s+/g, ' ')
    for (const text of ['acme/web Cloned by Hookah', 'Cloning · 62%', 'github.com did not find it', 'photos /w/photos']) assert.ok(said.includes(text), text)
    state.heldBy = '2 branches have commits that its origin has not'
    await page.click('Remove acme/web')
    const tick = () => nodes(page.dialog()).find((n) => n.props.label === 'Delete the clone too' || n.props.type === 'checkbox')
    assert.deepEqual([page.dialog().props['aria-label'], tick().props.disabled, textOf(page.dialog()).includes('Not possible now: 2 branches have commits')], ['Remove acme/web?', true, true])
    await page.confirm('Cancel')
    assert.equal(page.dialog().props['aria-label'], 'Project settings', 'back where it was opened')
    delete state.heldBy
    await page.click('Remove acme/web')
    tick().props.onChange(true)
    page.render()
    after = () => Object.assign(project, { dirs: ['/w/photos'], clones: clones.filter(({ name }) => name !== 'acme/web') })
    await page.confirm('Remove')
    assert.deepEqual(sent(), [['repository', '/h/repos/dot/web', { action: 'remove', erase: true }]])
    assert.deepEqual([page.dialog().props['aria-label'], textOf(page.dialog()).includes('acme/web ')], ['Project settings', false], 'the settings open without it')
    // One that is cloned while the window is open has its check there.
    clones[1].state = 'ready'
    project.dirs = ['/w/photos', '/h/repos/dot/api']
    await page.click('Clone again: acme/docs')
    sent()
    await page.press(page.button('Checks and review', page.dialog()))
    page.type('Check command: /h/repos/dot/api', 'npm test')
    await page.field('Check command: /h/repos/dot/api').props.onBlur()
    await page.refresh()
    assert.deepEqual(page.posted.at(-1), ['/hookah/projects/project', { id: 'dot', changes: { checks: { '/h/repos/dot/api': 'npm test' } } }])
  })
  await over({ projects: [projectOf('dot', 'Dot', { dirs: [], clones: [at('jobs', 'failed', { error: 'x' })] })] }, { t: 'en' }, async (page) => {
    await page.open('Dot')
    assert.deepEqual([page.button('Remove acme/jobs'), page.button('Clone again: acme/jobs') !== undefined], [undefined, true], 'the only place of a project stays')
  })
})
