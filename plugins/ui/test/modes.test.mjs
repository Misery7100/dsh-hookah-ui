// Spec 0163 rows 8 to 11: which mode the sidebar is in.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createModes, signOf } from '../client/modes.js'

const store = value => { const heard = new Set(); return { getSnapshot: () => value, set(next) { value = next; for (const tell of [...heard]) tell() }, subscribe(tell) { heard.add(tell); return () => { heard.delete(tell) } }, heard } }

/** The page: `on` puts something in the main view, `owned` are the sessions of projects, undefined before the first answer. */
function page({ kept, before, owned = ['hub', 't1'], everywhere = false, register = true, hide = false, calm } = {}) {
  const saved = before ?? new Map(kept ? [['hookah-harness:mode', kept]] : []), shown = [], opened = []
  const screen = store({ session: undefined, panel: null }), ids = store(owned), waits = store(false), hidden = store(hide)
  const modes = createModes({ storage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => { saved.set(key, value) } }, screen, hidden, calm, all: () => everywhere, show: id => { shown.push(id) } })
  const bring = () => modes.register({ id: 'projects', order: 20, label: () => 'Projects', Icon: null, first: {}, panel: 'board', open: (last, shown) => { opened.push(shown || last === undefined ? 'board' : last); if (shown || last === undefined) screen.set({ ...screen.getSnapshot(), panel: 'board' }); else screen.set({ session: last, panel: null }) }, holds: id => ids.getSnapshot()?.includes(id), heard: ids.subscribe, waits })
  const drop = register ? bring() : undefined
  const stop = modes.start()
  return { modes, hidden, saved, shown, opened, ids, waits, bring, drop, stop, screen, on: (session, panel = null) => { screen.set({ session, panel }) }, mode: () => modes.getSnapshot().mode }
}

test('the mode goes with the session that comes to the main view, and with the mode\'s own page', () => {
  const p = page()
  assert.equal(p.mode(), 'code')
  p.on('t1'); assert.equal(p.mode(), 'projects')
  assert.equal(p.saved.get('hookah-harness:mode'), 'projects')
  p.on('chat'); assert.equal(p.mode(), 'code')
  p.on('chat', 'board'); assert.equal(p.mode(), 'projects', 'its page')
  p.on('chat'); assert.equal(p.mode(), 'code', 'the page closed over the same session')
  p.on('t1', 'plugins'); assert.equal(p.mode(), 'code', 'behind another panel nothing is opened')
  p.on('t1'); assert.equal(p.mode(), 'projects')
  p.on(undefined); assert.equal(p.mode(), 'projects', 'a new session is nobody\'s yet')
})

test('what the reader picks stays until something else comes to the main view', () => {
  const p = page()
  p.on('chat')
  p.modes.pick('projects', true)
  assert.deepEqual([p.mode(), p.opened], ['projects', []], 'quiet: the list only')
  p.on('chat'); assert.equal(p.mode(), 'projects', 'the list of sessions told of something else')
  p.modes.pick('projects', true)
  assert.deepEqual(p.opened, ['board'], 'pressed again it opens the page')
  p.on('hub')
  p.modes.pick('code')
  assert.deepEqual([p.mode(), p.shown], ['code', ['chat']], 'back to the last session of Code')
})

test('a mode comes back to the session it had last; pressed there, or left from its page, to the page (row 36)', () => {
  const p = page()
  p.on('t1'); p.on('chat')
  p.modes.pick('projects')
  assert.deepEqual([p.mode(), p.opened], ['projects', ['t1']])
  p.modes.pick('projects')
  assert.deepEqual(p.opened, ['t1', 'board'])
  p.modes.pick('code'); p.on('chat')
  p.modes.pick('projects')
  assert.deepEqual(p.opened, ['t1', 'board', 'board'], 'it was left from the page')
  p.on('t1'); p.on('t1', 'plugins')
  p.modes.pick('projects')
  assert.deepEqual(p.opened.at(-1), 't1', 'from behind another panel back to the session')
})

test('what Code has no row for is told, and that the answer may have changed', () => {
  const p = page({ owned: undefined }), of = () => ['t1', 'chat'].map(p.modes.elsewhere)
  let told = 0
  p.ids.set(undefined)
  p.modes.learnt(() => { told++ })
  assert.deepEqual(of(), [null, null], 'before the first answer')
  p.ids.set(['t1'])
  assert.deepEqual([of(), told], [[true, false], 1])
  p.drop()
  assert.deepEqual([of(), told], [[false, false], 2])
  assert.deepEqual(['t1'].map(page({ everywhere: true }).modes.elsewhere), [false], 'the setting brings them here')
})

test('without a session of Code to go back to, Code opens a new one', () => {
  const p = page()
  p.on('hub')
  p.modes.pick('code')
  assert.deepEqual(p.shown, [undefined])
})

test('a project\'s session that was on screen before its mode was there is not where Code goes back to', () => {
  const p = page({ register: false })
  p.on('t1')
  p.bring()
  assert.equal(p.mode(), 'projects')
  p.on('t1', 'board')
  p.modes.pick('code')
  assert.deepEqual([p.mode(), p.shown], ['code', [undefined]])
})

test('before the owners are known nothing moves; a thread they name later takes the mode along', () => {
  const p = page({ kept: 'projects', owned: null })
  p.ids.set(undefined)
  p.on('hub'); assert.equal(p.mode(), 'projects')
  p.modes.pick('code'); assert.deepEqual(p.shown, ['hub'], 'the session on screen stays')
  p.modes.pick('projects')
  p.on('hub')
  p.ids.set([]); assert.equal(p.mode(), 'code')
  p.ids.set(['hub']); assert.equal(p.mode(), 'projects')
})

test('the mode kept from last time waits for its plugin; without it the sidebar is Code\'s', () => {
  const p = page({ kept: 'projects', register: false })
  p.on('chat')
  assert.deepEqual([p.mode(), p.modes.getSnapshot().modes.length, p.saved.get('hookah-harness:mode')], ['code', 0, 'projects'])
  const drop = p.bring()
  assert.equal(p.mode(), 'code', 'now it follows the session on screen')
  p.on('t1'); assert.equal(p.mode(), 'projects')
  drop()
  assert.deepEqual([p.mode(), p.modes.getSnapshot().modes.length, p.ids.heard.size, p.waits.heard.size], ['code', 0, 0, 0])
})

test('where Code shows every session, a thread opened there leaves it on', () => {
  const p = page({ everywhere: true })
  p.on('t1'); assert.equal(p.mode(), 'code')
  p.modes.pick('projects'); assert.equal(p.mode(), 'projects')
  p.on('chat'); assert.equal(p.mode(), 'code')
})

test('the dot of a mode: who asks before what ended unread, a subagent\'s question but not its end (0163 row 9)', () => {
  const own = id => ({ a: 'a', b: 'b', sub: 'a' })[id], sign = (...all) => signOf(new Map(all), own)
  assert.deepEqual([sign(), sign(['a', {}]), sign(['x', { pendingInteraction: {} }, 'x'])], [undefined, undefined, undefined])
  assert.deepEqual([sign(['a', { completionUnread: true }]), sign(['a', { completionUnread: true }], ['b', { pendingInteraction: {} }])], ['news', 'asks'])
  assert.deepEqual([sign(['sub', { completionUnread: true }]), sign(['sub', { pendingInteraction: {} }])], [undefined, 'asks'])
})

test('Code has a dot for its own sessions alone, and none while it is hidden or the only mode (0163 row 9)', () => {
  const status = store(new Map()), hidden = store(false), ids = store(['t1'])
  const modes = createModes({ storage: { getItem: () => null, setItem() {} }, screen: store({ panel: null }), hidden, all: () => false, show() {}, sign: { getSnapshot: own => signOf(status.getSnapshot(), id => own(id) ? id : undefined), subscribe: status.subscribe } })
  modes.start()
  let told = 0
  const sign = () => modes.getSnapshot().codeSign
  status.set(new Map([['s', { completionUnread: true }]])); assert.equal(sign(), undefined, 'no switch')
  modes.register({ id: 'projects', order: 20, holds: id => ids.getSnapshot()?.includes(id), heard: ids.subscribe, waits: store(undefined), open() {} })
  assert.equal(sign(), 'news')
  modes.subscribe(() => { told++ })
  status.set(new Map([['t1', { pendingInteraction: {} }]])); assert.deepEqual([sign(), told], [undefined, 1], 'a thread is not Code\'s')
  status.set(new Map([['t1', { running: true }]])); assert.equal(told, 1, 'nothing new, nobody told')
  status.set(new Map([['s', { pendingInteraction: {} }]])); assert.equal(sign(), 'asks')
  ids.set(['s']); assert.equal(sign(), undefined, 'its mode has said so since')
  ids.set([]); assert.equal(sign(), 'asks')
  hidden.set(true); assert.equal(sign(), undefined)
})

test('a listener is told of a mode, of what waits and of nothing else; a storage that refuses costs only the memory', () => {
  const p = page(); let told = 0
  p.modes.subscribe(() => { told += 1 })
  p.waits.set(false); assert.equal(told, 0)
  p.waits.set(true); assert.deepEqual([told, p.modes.getSnapshot().modes[0].waits], [1, true])
  p.on('chat'); assert.equal(told, 1)
  const before = p.modes.getSnapshot(); assert.equal(p.modes.getSnapshot(), before)
  const no = () => { throw new Error('refused') }
  const modes = createModes({ storage: { getItem: no, setItem: no }, screen: store({ session: undefined, panel: null }), all: () => false, show() {} })
  modes.pick('projects')
  assert.equal(modes.getSnapshot().mode, 'code')
})

test('a reload on a mode\'s page comes back to the page, not to the session behind it', () => {
  const p = page()
  p.on('t1'); p.on('t1', 'board')
  const again = page({ before: p.saved, register: false })
  assert.deepEqual(again.opened, [], 'its plugin is not there yet')
  again.bring()
  assert.deepEqual([again.opened, again.mode()], [['board'], 'projects'])
  again.on('t1', 'board'); assert.deepEqual(again.opened, ['board'], 'once')
  again.on('t1')
  const third = page({ before: p.saved })
  third.on('t1')
  assert.deepEqual([third.opened, third.mode()], [[], 'projects'], 'left on the session it stays there')
})

test('hidden, Code gives way to another mode and is in no switch; back, it is one again (row 13)', () => {
  const p = page(), now = () => { const { mode, code } = p.modes.getSnapshot(); return [mode, code] }
  p.on('chat'); assert.deepEqual(now(), ['code', true])
  p.hidden.set(true)
  assert.deepEqual([now(), p.opened, p.saved.get('hookah-harness:mode')], [['projects', false], ['board'], 'projects'])
  p.modes.pick('code'); assert.deepEqual([now(), p.shown], [['projects', false], []])
  p.on('chat'); assert.equal(p.mode(), 'projects', 'a session the search found stands in the main view alone')
  p.hidden.set(false); assert.equal(now()[1], true)
  p.modes.pick('code'); assert.equal(p.mode(), 'code')
  // Behind an open page nothing is opened.
  p.on('chat', 'plugins'); p.hidden.set(true); assert.deepEqual([p.mode(), p.opened.length], ['projects', 1])
  p.stop(); assert.equal(p.hidden.heard.size, 0)
})

test('Code stands in while a hidden one would be the only mode', () => {
  const p = page({ hide: true, register: false })
  p.on('chat'); assert.deepEqual([p.mode(), p.modes.getSnapshot().code, p.modes.instead()], ['code', true, false])
  const drop = p.bring()
  assert.deepEqual([p.mode(), p.modes.getSnapshot().code], ['projects', false], 'the mode came after the page')
  drop(); assert.deepEqual([p.mode(), p.modes.getSnapshot().code], ['code', true])
})

test('with Code hidden a new session nobody named a workspace for is the mode\'s start screen', () => {
  const p = page({ hide: true })
  p.on('t1'); assert.equal(p.modes.instead(), true); assert.deepEqual(p.opened, ['board'])
  p.hidden.set(false); assert.equal(p.modes.instead(), false)
})

test('under the settings the main view waits, and Code hidden and back changes nothing', () => {
  const waiting = [], p = page({ calm: run => { waiting.push(run) } })
  p.on('chat'); p.hidden.set(true)
  assert.deepEqual([p.mode(), p.opened], ['projects', []])
  p.hidden.set(false); for (const run of waiting.splice(0)) run()
  assert.deepEqual([p.mode(), p.opened], ['code', []])
  p.hidden.set(true); for (const run of waiting.splice(0)) run()
  assert.deepEqual([p.mode(), p.opened], ['projects', ['board']])
})

test('a mode that goes while Code is hidden takes its session from the main view', () => {
  const p = page({ hide: true }), opened = []
  const off = p.modes.register({ id: 'chat', order: 0, label: () => 'Chat', first: {}, open: () => { opened.push('chat') }, holds: id => id === 'c1', heard: () => () => {}, waits: store(false) })
  p.on('c1'); assert.equal(p.mode(), 'chat')
  off(); assert.deepEqual([p.mode(), p.opened, p.saved.get('hookah-harness:mode')], ['projects', ['board'], 'projects'])
})
