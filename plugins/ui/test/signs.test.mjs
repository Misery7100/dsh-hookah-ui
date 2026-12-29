// Spec 0044: what the session panel's button shows and does, and what a folded section says beside its title.
import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// The component runs once, without a browser: hooks give their first value, elements become plain objects.
const stubs = {
  react: `export const useState = v => [globalThis.huiState?.length ? globalThis.huiState.shift() : v, x => { (globalThis.huiSet ??= []).push(x) }], createContext = value => ({ value }), useContext = c => c.value, useLayoutEffect = f => { f() }, useRef = current => { const made = { current }; if (current instanceof Set) return globalThis.huiRef ??= made; return made }, useEffect = f => { f() }, useMemo = f => f(), useId = () => 'id'`,
  'react/jsx-runtime': `export const Fragment = 'fragment', jsx = (type, props) => typeof type === 'function' ? type(props) : { type, props }, jsxs = jsx`,
  '@deepseek-ai/dsh-client-ui-primitives/client': `export const Button = props => ({ type: 'button', props }), Tooltip = props => ({ type: 'Tooltip', props }), IconFlatListOutlineRegular = props => ({ type: 'list', props })`,
  '@deepseek-ai/dsh-client-store': `export const shallowEqual = () => false; export const createSnapshotStore = value => { const heard = new Set(); return { getSnapshot: () => value, set: next => { value = next; for (const f of [...heard]) f() }, subscribe: f => { heard.add(f); return () => { heard.delete(f) } } } }`,
}
stubs['@deepseek-ai/dsh-client-ui-slots/client'] ??= 'export const resolveSlotLabel = label => label'
const plugin = { name: 'stubs', setup(b) {
  b.onResolve({ filter: /^(react(\/jsx-runtime)?|@deepseek-ai\/.*)$/ }, ({ path }) => ({ path, namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: stubs[path] ?? '' }))
} }
const F = './.forks/dsh-client-ui-session-panel/src/client'
const out = await build({ bundle: true, format: 'esm', write: false, outdir: 'out', jsx: 'automatic', plugins: [plugin], stdin: { resolveDir: 'plugins/ui', loader: 'ts', contents: `
  export { SessionPanelToggle } from '${F}/SessionPanelToggle.tsx'
  export { SessionPanelState } from '${F}/visibility.ts'
  export { insideWords } from '${F}/fold.ts'
  export { sectionSource } from '${F}/sections.ts'
  export { EndedRequests } from '${F}/EndedRequests.tsx'
  export { EndedHeld, PanelFold } from '${F}/PanelFold.tsx'
  export { en } from '${F}/locales.ts'` } })
const { SessionPanelToggle, SessionPanelState, sectionSource, insideWords, EndedRequests, EndedHeld, PanelFold, en } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles.find(file => file.path.endsWith('.js')).text).toString('base64')}`)

const t = (key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), en[key])
const walk = node => Array.isArray(node) ? node.flatMap(walk) : node === null || typeof node !== 'object' ? [node] : [node, ...walk(node.props.children)]
const items = (...states) => states.map((status, id) => ({ id: String(id), status, text: 'x' }))

const button = ({ subagents = [], there = true, pinned = false, ...over } = {}) => {
  const did = []
  const tree = SessionPanelToggle({
    sessionId: 's', t, huiShowChat: () => did.push('chat'), toggle: () => did.push('toggle'), reveal: () => did.push('reveal'), watchIsland: () => {},
    useDockable: f => f(new Map(there ? [['s', true]] : [])), useVisibility: f => f({ pinned, overlay: null }),
    useIsland: f => f(new Map([['s', [{ id: 'subagents', title: 'Subagents', count: subagents.filter(({ status }) => status === 'running' || status === 'attention').length }]]])),
    useActivityItems: f => f(new Map([['s', new Map([['subagents', subagents]])]])),
    useBlank: f => f(new Set()), useChat: f => f({ legacy: { runningCalls: [] } }), useSession: f => f({ openState: 'open' }), ...over,
  })
  const { props } = walk(tree).find(x => x?.type === 'button')
  return { hint: tree.props.label, sign: props['data-hui-work'], off: props['aria-disabled'], icons: walk(tree).filter(x => x?.type === 'list').length, press: () => { props.onClick(); return did } }
}

test('the panel\'s button is the list icon in every state, with a dot while something runs unseen', () => {
  const quiet = button()
  assert.deepEqual([quiet.hint, quiet.sign, quiet.icons], ['Show session panel', undefined, 1])
  const runs = button({ subagents: items('running', 'running', 'done') })
  assert.deepEqual([runs.hint, runs.sign, runs.icons], ['Show session panel\n2 subagents working', 'running', 1])
  const asks = button({ subagents: items('running', 'attention') })
  assert.deepEqual([asks.hint, asks.sign], ['Show session panel\n2 subagents working\nAction required', 'attention'])
  const open = button({ subagents: items('running'), pinned: true })
  assert.deepEqual([open.hint, open.sign], ['Hide session panel', undefined], 'the panel lists it')
  assert.deepEqual(open.press(), ['toggle'])
})

test('on another page it leads to the chat with the panel; without a way there it is out of use and shows nothing', () => {
  const away = button({ subagents: items('running'), there: false })
  assert.deepEqual([away.sign, away.off, away.hint], ['running', undefined, 'Show session panel\n1 subagent working'])
  assert.deepEqual(away.press(), ['chat', 'reveal'])
  const stuck = button({ subagents: items('running'), there: false, huiShowChat: undefined })
  assert.deepEqual([stuck.sign, stuck.off, stuck.hint], [undefined, true, en['toggle.unavailable']])
  assert.deepEqual(stuck.press(), [])
})

test('the panel opens once the chat stands there, by the room it has then', () => {
  const observed = []; let frames = [], at = 0
  globalThis.requestAnimationFrame = f => { frames.push([++at, f]); return at }
  globalThis.cancelAnimationFrame = id => { frames = frames.filter(([other]) => other !== id) }
  globalThis.ResizeObserver = class { constructor(f) { this.f = f } observe() { observed.push(width => this.f([{ contentRect: { width } }])) } disconnect() {} }
  const draw = () => { for (const [, f] of frames.splice(0)) f() }
  for (const [room, pinned, then] of [[1, false, { pinned: true, overlay: null }], [1, true, { pinned: true, overlay: null }], [0, true, { pinned: true, overlay: 's' }]]) {
    const state = new SessionPanelState()
    const seen = state.createProbeRef('s', 'p')
    seen({}); observed.pop()(1); if (!pinned) state.toggle('s'); seen(null)
    state.reveal('s'); draw(); draw()
    assert.equal(state.visibility.getSnapshot().overlay, null, 'not before the chat is there')
    seen({}); draw(); observed.pop()(room); draw()
    assert.deepEqual(state.visibility.getSnapshot(), then, `room ${room}, docked before ${pinned}`)
    state.toggle('s'); draw(); draw()
    assert.notDeepEqual(state.visibility.getSnapshot(), then, 'once: the reader may close it')
  }
  const state = new SessionPanelState(), seen = state.createProbeRef('s', 'p')
  seen({}); observed.pop()(1); state.toggle('s'); state.reveal('s'); draw(); state.toggle('s'); state.toggle('s'); draw(); draw()
  assert.equal(state.visibility.getSnapshot().pinned, false, 'a press of the reader in between counts')
  seen(null); mock.timers.enable({ apis: ['setTimeout'] }); state.reveal('s'); mock.timers.tick(5000); mock.timers.reset()
  seen({}); draw(); observed.pop()(1); draw(); draw()
  assert.equal(state.visibility.getSnapshot().pinned, false, 'the chat did not come in time')
})

test('a folded section says what runs and what failed, else what has ended', () => {
  const says = (ongoing, settled) => insideWords(items(...ongoing), items(...settled)).map(({ key, n }) => t(key, { n })).join(', ')
  assert.equal(says(['running', 'attention'], ['done', 'done']), '2 running')
  assert.equal(says(['running'], ['done', 'failed']), '1 running, 1 failed')
  assert.equal(says([], ['done', 'failed']), '1 failed')
  assert.equal(says([], ['done', 'canceled']), '2 finished')
  assert.equal(says(['waiting', 'done'], []), '', 'open tasks and paused apps do not run')
})

// Spec 0045 row 4.
test('merged and closed change requests are held back from the first one on, by the state dsh\'s rows show', () => {
  const row = (forgeChange, state) => ({ dataset: { forgeChange }, state, querySelector() { return this.state === undefined ? null : { dataset: { forgeGlyph: this.state } } } })
  const rows = [row('a', 'open'), row('b', 'merged'), row('c', 'blocked'), row('d', 'closed'), row('e', 'merged'), row('f'), row('g', 'unknown')]
  let seen, heard
  globalThis.document = { getElementById: () => ({ closest: () => ({ querySelectorAll: () => rows }) }) }
  globalThis.MutationObserver = class { constructor(f) { heard = f } observe() {} disconnect() {} }
  const pressed = []
  const draw = (expanded, counts) => {
    globalThis.huiState = [counts]; globalThis.huiSet = []; globalThis.huiRef = seen
    const tree = EndedRequests({ titleId: 'x', title: 'Change requests', expanded, onExpandedChange: (...to) => pressed.push(to), t }); seen = globalThis.huiRef
    return { counted: globalThis.huiSet.at(-1), says: walk(tree).filter(x => typeof x === 'string').join(''), press: () => walk(tree).find(x => x?.type === 'button').props.onClick() }
  }
  const marks = () => rows.map(({ dataset }) => dataset.huiEnded ?? '-').join(' ')
  const held = draw(false, '2 1')
  assert.deepEqual([held.counted, held.says, marks()], ['2 1', 'Show 2 merged, 1 closed', '- held - held held - -'])
  rows[0].state = 'merged'; rows[6].state = 'merged'; heard()
  assert.deepEqual([globalThis.huiSet.at(-1), marks()], ['3 1', '- held - held held - held'], 'merged before the reader\'s eyes: it stays; one whose state came late does not')
  held.press(); const open = draw(true, '3 1')
  assert.deepEqual([open.says, marks()], ['Show less', '- shown - shown shown - shown'])
  open.press(); assert.deepEqual([draw(false, '4 1').counted, marks()], ['4 1', 'held held - held held - held'], 'after Show less all are held')
  assert.deepEqual(pressed, [['change-requests', true], ['change-requests', false]])
  assert.equal(draw(false, '1 0').says, 'Show 1 merged'); assert.equal(draw(false, '0 0').says, '')
})

test('dsh\'s own fold of the change requests opens by itself and is not drawn', () => {
  let pressed = 0
  const fold = expanded => PanelFold({ expanded, label: 'Show 2 more', name: 'x', onToggle: () => { pressed++ } })
  assert.notEqual(fold(false), null); assert.equal(pressed, 0, 'every other list keeps its line')
  EndedHeld.value = true
  assert.equal(fold(false), null); assert.equal(fold(true), null); assert.equal(pressed, 1)
})

test('without Environment the panel starts with the next section, and it comes back at once (0045)', () => {
  let shows = false
  const heard = new Set(), entries = ['environment', 'change-requests'].map((id, order) => ({ options: { id, order, label: id } }))
  const ctx = { slots: { getVersion: () => 1, entriesOfSlot: () => entries, subscribe: () => () => {} }, locale: { getSnapshot: () => ({ revision: 1 }), subscribe: () => () => {} } }
  const ids = source => source.getSnapshot().map(({ id }) => id)
  const source = sectionSource(ctx, undefined, { getSnapshot: () => shows, subscribe: listener => { heard.add(listener); return () => heard.delete(listener) } })
  const stop = source.subscribe(() => {})
  assert.deepEqual([ids(source), heard.size], [['change-requests'], 1])
  shows = true
  assert.deepEqual(ids(source), ['environment', 'change-requests'])
  stop()
  assert.equal(heard.size, 0)
  assert.deepEqual(ids(sectionSource(ctx)), ['environment', 'change-requests'], 'without the setting it is as dsh has it')
})

test('a docked panel with nothing in it: the button says so and does nothing until something comes (0045)', () => {
  const state = new SessionPanelState()
  state.setBlank('s', true)
  const blanks = state.blank.getSnapshot()
  state.setBlank('s', true)
  assert.equal(state.blank.getSnapshot(), blanks, 'said twice it is no news')
  const useBlank = f => f(state.blank.getSnapshot())
  const idle = button({ pinned: true, useBlank })
  assert.deepEqual([idle.hint, idle.off, idle.press()], ['Nothing here yet', true, []])
  // Closed, it is a button as ever: nobody has looked what the panel has.
  const closed = button({ useBlank })
  assert.deepEqual([closed.hint, closed.off, closed.press()], ['Show session panel', undefined, ['toggle']])
  state.setBlank('s', false)
  assert.equal(button({ pinned: true, useBlank }).hint, 'Hide session panel')
})
