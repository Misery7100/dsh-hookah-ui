// Spec 0163 rows 12 and 13: the mode Chat, its folder, and where a new window starts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { build } from 'esbuild'
import { chat, chatFolders, folderRoute, makeFolder } from '../host/chat.js'
import { presetOf } from '../host/preset.js'
import { createModes, opens } from '../client/modes.js'

const out = await build({ entryPoints: [new URL('../client/chat.jsx', import.meta.url).pathname], bundle: true, write: false, format: 'esm', external: ['react'] })
const { chatMode, chatTexts, watchPlain } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const store = value => { const heard = new Set(); return { getSnapshot: () => value, set(next) { value = next; for (const tell of [...heard]) tell() }, subscribe(tell) { heard.add(tell); return () => { heard.delete(tell) } } } }
const space = (path, workspaceId, ...sessionIds) => ({ path, workspaceId, sessionIds })

/** A page with Chat's folder /c and a repository; `on` puts something in the main view. */
function page({ kept, opens: at, astray, now, phase = 'ready', chats = ['c1'] } = {}) {
  const saved = new Map(kept ? [['hookah-harness:mode', kept]] : []), shown = [], begun = []
  const screen = store({ panel: null }), workspaces = store({ phase, items: phase === 'ready' ? [space('/repo', 'w1', 's1', 'n1'), space('/c', 'wc', ...chats, 'nc')] : [] }), status = store(new Map())
  const modes = createModes({ storage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => { saved.set(key, value) } }, screen, all: () => false, show: id => { shown.push(id) }, astray, opens: at, now })
  const entry = chatMode({ folders: ['/c', '/old'], workspaces, status, known: id => id !== 'gone', show: id => { shown.push(id) }, begin: id => { begun.push(id) }, t: key => key })
  const stop = modes.start(), bring = () => modes.register(entry)
  return { modes, entry, bring, stop, screen, workspaces, status, shown, begun, on: (session, blank) => { screen.set({ session, blank, panel: null }) }, mode: () => modes.getSnapshot().mode, home: () => modes.getSnapshot().home }
}

test('a chat brings the mode, and a new one its greeting', () => {
  const p = page(); p.bring()
  p.on('s1'); assert.deepEqual([p.mode(), p.home()], ['code', undefined])
  p.on('c1'); assert.deepEqual([p.mode(), p.home().session, p.home().reply()], ['chat', 'c1', 'chatReply'])
  p.on(undefined, 'nc')
  assert.deepEqual([p.home().session, p.home().headline(), p.home().placeholder()], ['nc', 'chatHeadline', 'chatPlaceholder'])
  const was = p.modes.getSnapshot()
  p.on(undefined, 'nc'); assert.equal(p.modes.getSnapshot(), was, 'the same again tells nobody')
  p.on(undefined, 'n1'); assert.equal(p.home(), undefined, 'a new session of Code has Code\'s')
})

test('Chat opens the last chat, or a new one when that is gone', () => {
  const p = page({ chats: ['c1', 'gone'] }); p.bring()
  p.on('s1'); p.modes.pick('chat'); assert.deepEqual([p.begun, p.shown], [['wc'], []])
  p.on('c1'); p.on('s1'); p.modes.pick('chat'); assert.deepEqual(p.shown, ['c1'])
  p.on('gone'); p.on('s1'); p.modes.pick('chat'); assert.deepEqual(p.begun, ['wc', 'wc'])
  p.modes.getSnapshot().modes[0].first.run(); assert.equal(p.begun.length, 3)
})

test('a mode left from its start screen comes back to it, not to the session before (0163 row 36)', () => {
  const p = page(); p.bring()
  p.on('c1'); p.on(undefined, 'nc'); p.on('s1'); p.modes.pick('chat')
  assert.deepEqual([p.begun, p.shown], [['wc'], []], 'Chat')
  p.on(undefined, 'n1'); p.on('c1'); p.modes.pick('code')
  assert.deepEqual(p.shown, [undefined], 'Code')
  p.on('s1'); p.on('c1'); p.modes.pick('code')
  assert.deepEqual(p.shown, [undefined, 's1'], 'a session opened after that counts again')
  // A mode with a page of its own: a session of it that has not begun is a session like any.
  const opened = []
  p.modes.register({ id: 'projects', order: 20, label: () => '', Icon: null, first: {}, panel: 'board', open: (...said) => { opened.push(said) }, holds: id => id === 'hub', heard: () => () => {}, waits: store(false) })
  p.on(undefined, 'hub'); p.on('s1'); p.modes.pick('projects'); p.on(undefined, 'hub'); p.modes.pick('projects')
  assert.deepEqual(opened, [['hub', false], ['hub', true]])
})

test('its folders, old ones too, are its own; new chats go to the first', () => {
  const p = page()
  assert.deepEqual(['/c', '/old', '/repo'].map(path => p.entry.keeps({ path })), [true, true, false])
  assert.equal(p.entry.start(), 'wc')
  assert.equal(page({ phase: 'loading' }).entry.holds('c1'), undefined, 'not known before dsh has told of its workspaces')
  p.status.set(new Map([['c1', { pendingInteraction: {} }]])); assert.equal(p.entry.waits.getSnapshot(), 'asks')
  p.status.set(new Map([['c1', { completionUnread: true }]])); assert.equal(p.entry.waits.getSnapshot(), 'news', 'a chat that ended unread')
  p.status.set(new Map([['s1', { pendingInteraction: {} }]])); assert.equal(p.entry.waits.getSnapshot(), undefined)
})

test('a window that opens in Chat with a new session of Code goes to Chat, once', () => {
  const p = page({ kept: 'chat' })
  p.on(undefined, 'n1'); assert.deepEqual(p.begun, [], 'the mode is not there yet')
  p.bring(); assert.deepEqual([p.mode(), p.begun], ['chat', ['wc']])
  p.on(undefined, 'nc'); p.on(undefined, 'n1'); assert.equal(p.begun.length, 1)
  const q = page({ kept: 'chat' }); q.bring(); q.on('s1')
  assert.deepEqual([q.mode(), q.begun], ['code', []], 'a session that was open stays')
})

test('Open at decides for a new window, whatever was open', () => {
  const p = page({ kept: 'code', opens: 'chat' }); p.on('s1'); p.bring()
  assert.deepEqual([p.mode(), p.begun], ['chat', ['wc']])
  const q = page({ kept: 'chat', opens: 'code' }); q.bring(); q.on('c1')
  assert.deepEqual([q.mode(), q.shown], ['code', [undefined]])
  const r = page({ opens: 'chat' }); r.bring(); r.on('c1'); assert.deepEqual([r.mode(), r.begun, r.shown], ['chat', [], []])
  const kept = new Map(), window = { __HOOKAH_UI_MODES__: { openAt: 'chat' }, sessionStorage: { getItem: key => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, value) } } }
  assert.deepEqual([opens(window), opens(window)], ['chat', undefined], 'a reload is not a new window')
  assert.equal(opens({ __HOOKAH_UI_MODES__: { openAt: 'chat', chat: false }, sessionStorage: { getItem: () => null, setItem() {} } }), undefined, 'Chat is off')
  assert.equal(opens({ __HOOKAH_UI_MODES__: { openAt: 'code', code: false }, sessionStorage: { getItem: () => null, setItem() {} } }), undefined, 'Code is hidden')
  assert.equal(opens({ __HOOKAH_UI_MODES__: { openAt: 'last' }, sessionStorage: { getItem: () => null, setItem() {} } }), undefined)
})

test('the first new session of Code does not stand in a project\'s folder', () => {
  let bad = false
  const p = page({ astray: () => bad }); p.on(undefined, 'n1'); assert.deepEqual(p.shown, [])
  bad = true; p.bring(); assert.deepEqual(p.shown, [undefined])
  p.on(undefined, 'n1'); assert.equal(p.shown.length, 1, 'once')
  const q = page({ astray: () => bad }); bad = false; q.on(undefined, 'n1'); q.on(undefined, 'n2'); bad = true; q.on(undefined, 'n2')
  assert.deepEqual(q.shown, [], 'one the reader opened stays')
})

test('the page is marked while a chat is in the main view', () => {
  const on = store(true), marks = new Set(), root = { toggleAttribute: (name, set) => { if (set) marks.add(name); else marks.delete(name) }, removeAttribute: name => { marks.delete(name) } }
  const stop = watchPlain(root, on); assert.deepEqual([...marks], ['data-hui-plain'])
  on.set(false); assert.equal(marks.size, 0)
  on.set(true); stop(); assert.equal(marks.size, 0)
})

test('every language has every word', () => {
  for (const [lang, words] of Object.entries(chatTexts)) assert.deepEqual(Object.keys(words), Object.keys(chatTexts.en), lang)
})

const dir = realpathSync(mkdtempSync(join(tmpdir(), 'hookah-chat-')))
const ask = async (deps, body, { method = 'POST', kind = 'owner', type = 'application/json' } = {}) => {
  const req = Object.assign(Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]), { method, headers: { 'content-type': type } }), said = {}
  await folderRoute(deps)(req, { setHeader() {}, writeHead: status => { said.status = status }, end: text => { said.body = JSON.parse(text) } }, { principal: { kind } })
  return said
}

test('a mode that never comes does not hold the switch, and a window that opens in Code leaves a project\'s folder', () => {
  let time = 0
  const p = page({ kept: 'projects', now: () => time }); p.bring()
  p.on('c1'); assert.equal(p.mode(), 'code', 'Projects may still come')
  time = 10001
  p.on('s1'); p.on('c1'); assert.deepEqual([p.mode(), p.shown], ['chat', []])
  const q = page({ opens: 'code', astray: id => id === 'n1' }); q.bring(); q.on(undefined, 'n1')
  assert.deepEqual([q.mode(), q.shown], ['code', [undefined]])
})

test('another folder is made with its workspace, for the owner only', async () => {
  const made = [], deps = { folders: () => ['/was'], create: async path => { made.push(path) } }, next = join(dir, 'a', 'chats')
  assert.deepEqual(await ask(deps, { folder: next }), { status: 200, body: { folders: [next, '/was'] } })
  assert.deepEqual(made, [next])
  assert.deepEqual((await ask({ ...deps, folders: () => ['/was', next] }, { folder: next })).body.folders, [next, '/was'], 'back to an old one')
  for (const [options, status] of [[{ method: 'GET' }, 405], [{ kind: 'guest' }, 403], [{ type: 'text/plain' }, 415]]) assert.equal((await ask(deps, { folder: next }, options)).status, status)
  assert.equal((await ask(deps, 'x'.repeat(20000))).status, 413)
  writeFileSync(join(dir, 'file'), '')
  for (const folder of ['', 'chats', undefined, join(dir, 'file')]) assert.equal((await ask(deps, { folder })).status, 400, String(folder))
  assert.equal(made.length, 2)
  await assert.rejects(makeFolder('../x'), /whole path/)
  // A repository's sessions would become chats.
  const used = { ...deps, used: path => path === next }
  assert.match((await ask(used, { folder: next })).body.error, /has sessions|sessions of its own/)
  assert.equal((await ask({ ...used, folders: () => [next] }, { folder: next })).status, 200, 'its own')
})

test('the host makes the folder while Chat is on, and tells the owner\'s page', async () => {
  assert.deepEqual(chatFolders({}, dir), [join(dir, 'hookah-harness', 'chat')])
  assert.deepEqual(chatFolders({ chatFolders: { get: () => ['/x', '/y'] } }, dir), ['/x', '/y'])
  const made = [], heard = {}, config = { chat: false }
  const ctx = { on: (name, fn) => { heard[name] = fn }, inject: (names, fn) => { fn(ctx) }, effect: fn => fn(), workspaceRegistry: { create: async path => { made.push(path) }, list: () => [{ defaultEnvironmentId: 'e1', sessionIds: ['s1'] }], environments: { mainDirectory: id => id === 'e1' ? join(dir, 'busy') : undefined } }, webServer: { register: route => { heard.route = route; return () => {} } } }
  chat(ctx, config, dir)
  await new Promise(done => setTimeout(done, 20)); assert.deepEqual(made, [])
  config.chat = true; heard['settings/document-updated']('other'); heard['settings/document-updated']('hookah-ui')
  await new Promise(done => setTimeout(done, 50)); assert.deepEqual(made, [join(dir, 'hookah-harness', 'chat')])
  assert.deepEqual([heard.route.path, heard.route.auth], ['/hookah/ui/chat-folder', 'required'])
  const asked = Object.assign(Readable.from([Buffer.from(JSON.stringify({ folder: join(dir, 'busy') }))]), { method: 'POST', headers: { 'content-type': 'application/json' } })
  let said; await heard.route.handler(asked, { writeHead: status => { said = [status] }, end: body => { said.push(JSON.parse(body).error) } }, { principal: { kind: 'owner' } })
  assert.equal(said[0], 400); assert.match(said[1], /is a workspace with sessions of its own/, 'a workspace is found by the folder of its environment (0172 row 5)')
  const table = []; heard['webserver/index-inject'](table, { principal: { kind: 'guest' } }); assert.equal(table.length, 0)
  heard['webserver/index-inject'](table, { principal: { kind: 'owner' } }); assert.deepEqual(table[0].value, { chat: true, folders: [join(dir, 'hookah-harness', 'chat')], openAt: undefined, preset: 'chat' })
})

test('new chats get dsh\'s preset for conversation, or by the setting the one with files and commands', () => {
  assert.deepEqual([undefined, {}, { chatTools: false }, { chatTools: true }].map(presetOf), ['chat', 'chat', 'chat', 'standard'])
  const heard = {}, table = []
  chat({ on: (name, run) => { heard[name] = run }, inject() {} }, { chatTools: { get: () => true } }, dir)
  heard['webserver/index-inject'](table, { principal: { kind: 'owner' } })
  assert.equal(table[0].value.preset, 'standard', 'the page knows it before its settings come')
  chat({ on: (name, run) => { heard[name] = run }, inject() {} }, { code: { get: () => false } }, dir)
  heard['webserver/index-inject'](table, { principal: { kind: 'owner' } })
  assert.equal(table[0].value.code, false, 'and that Code is hidden')
})
