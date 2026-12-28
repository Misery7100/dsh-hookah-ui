// Spec 0041: Open Artifacts through dsh's own port. A small server plays the artifact server.
import { readCss } from '../../../build/css.mjs'
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gateway, gatewayKey, nameKey, artifactsPort, artifactNames } from '../host/gateway.js'
import { apply } from '../host/index.js'

const KEY = '0123456789abcdef0123456789abcdef'
let theirs, ours, up, at, heard, port, authorize
const live = new Map()
const listen = server => new Promise(done => server.listen(0, '127.0.0.1', () => done(server.address().port)))
const NAMES = () => `http://127.0.0.1:${at} http://localhost:${at} http://design.type.localhost:${at} http%3A%2F%2F127.0.0.1%3A${at} http://127.0.0.1:${at}9 http://127.0.0.1:4800`
/** Ask dsh's port under a name; the answer's bytes. */
const ask = (host, path, { method = 'GET', headers = {}, body } = {}) => new Promise((done, failed) => {
  const req = request({ host: '127.0.0.1', port: at, method, path, agent: false, headers: { host: `${host}:${at}`, ...headers } }, (res) => {
    const parts = []
    res.on('data', part => parts.push(part)).on('end', () => done({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(parts), text: Buffer.concat(parts).toString() })).on('error', failed)
  })
  req.on('error', failed); req.end(body)
})
const host = name => `${name}.${nameKey(KEY, name)}.localhost`
const page = host('open-artifacts'), editor = host('design.type'), own = host('art_1a.frame'), room = host('page.type')

before(async () => {
  theirs = createServer((req, res) => {
    const body = []
    req.on('data', part => body.push(part)).on('end', () => {
      heard = { method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(body) }
      const path = req.url.split('?')[0], send = (type, text, more = {}) => { res.writeHead(200, { 'content-type': type, etag: '"1"', 'access-control-allow-origin': `http://127.0.0.1:${at}`, 'set-cookie': ['a=1', 'b=2'], ...more }); res.end(text) }
      if (path === '/a/art_1a' || path === '/design/9f/') return send('text/html; charset=utf-8', `<html><head><title>x</title></head><body>${NAMES()}<script>b={"page":"http://docs.type.localhost:${at}/docs/9f/index.html"}</script></body></html>`)
      if (path === '/api/open-artifacts.artifacts.boot') return send('application/json', JSON.stringify({ page: `http://design.type.localhost:${at}/design/9f/?shell=http%3A%2F%2F127.0.0.1%3A${at}&x=1`, origins: [`http://127.0.0.1:${at}`, `ws://localhost:${at}`, `http://*.frame.localhost:${at}`, `http://art_1a.frame.localhost:${at}/`], other: ['http://127.0.0.1:4800/a/art_1a', `http://127.0.0.1:${at}9`, 'http://localhost.example.com/'], title: `http://127.0.0.1:${at}/x`, note: `Runs on "http://localhost:${at}/" and design.type.localhost 🎨` }))
      if (path === '/api/open-artifacts.artifact') return send('application/json', JSON.stringify({ a: 'http://127.0.0.1/a/art_1a', b: 'http://design.type.localhost/x', c: 'http://localhost.example.com/', d: 'http://127.0.0.1:4800/', e: 'http://x.example/?u=http%3A%2F%2F127.0.0.1%3A4800' }))
      if (path === '/_f/parts/') { res.writeHead(200, { 'content-type': 'text/html' }); res.write('<!doctype html><script>1</script>'); setTimeout(() => res.end(`<script>window.__FRAME_PREAMBLE={"origins":["http://page.type.localhost:${at}"]};</script>`), 40); return }
      if (path === '/_f/big/') { res.writeHead(200, { 'content-type': 'text/html' }); res.write('<p>first'); let n = 0; const more = () => { while (n++ < 640) if (!res.write(Buffer.alloc(65536, 97))) { res.once('drain', more); return } res.end() }; setTimeout(more, 60); return }
      if (path === '/f/x/shell.js') return send('text/javascript', String.raw`const LOCAL_ORIGIN = /^http:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/;`)
      if (path === '/_f/1/') return send('text/html', Buffer.concat([Buffer.from(`<!doctype html><script>window.__FRAME_PREAMBLE={"origins":["http://page.type.localhost:${at}"]};</script><p>${NAMES()} `), Buffer.from([0xe9, 0xff, 0x00])]))
      if (path === '/events') { res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write('data: 1\n\n'); setTimeout(() => res.end('data: 2\n\n'), 80); return }
      if (path === '/cut') { res.writeHead(200, { 'content-type': 'text/plain', 'content-length': 100 }); res.write('half'); setTimeout(() => res.destroy(), 20); return }
      return send(/json/.test(path) ? 'application/json' : 'text/html', NAMES())
    })
  })
  theirs.on('upgrade', (req, socket) => { heard = { url: req.url, headers: req.headers }; socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\nhello '); socket.on('data', part => socket.end(`you said ${part}`)) })
  up = await listen(theirs); port = () => up
  const { request: handle, authorize: decide } = gateway({ key: KEY, port: () => port(), live: (path, handler) => { assert.ok(!live.has(path)); live.set(path, handler) } })
  authorize = decide
  ours = createServer((req, res) => { void handle(req, res, async () => { res.writeHead(418); res.end('dsh') }) })
  // As dsh does it: a path nobody announced is closed, and so is one nobody lets in.
  ours.on('upgrade', (req, socket, head) => { const handler = live.get(req.url.split('?')[0]); if (handler && authorize({ transport: 'upgrade', headers: req.headers, url: new URL(req.url, 'http://x') })?.kind === 'allow') handler(req, socket, head); else socket.destroy() })
  at = await listen(ours)
})
after(() => { theirs.close(); ours.close() })

test('only our names with the key are passed on; anything else is dsh\'s', async () => {
  const known = nameKey(KEY, 'art_1a.frame')
  for (const name of ['127.0.0.1', 'localhost', 'open-artifacts.localhost', `open-artifacts.${KEY}.localhost`, `x.${known}.localhost`, `${known}.localhost`, `${page}.evil.example`, `a.${editor}`, page.replace('localhost', 'example')]) {
    assert.equal((await ask(name, '/a/art_1a')).text, 'dsh', name)
  }
  // What a page inside an artifact reads in its own address opens nothing else.
  for (const name of ['open-artifacts', 'design.type', 'art_2b.frame']) assert.equal((await ask(`${name}.${known}.localhost`, '/a/art_1a')).text, 'dsh', name)
  for (const name of [page, editor, own]) assert.equal((await ask(name, '/x')).status, 200, name)
  // Tailscale and other web proxies hand on whatever name a stranger sends.
  for (const header of ['x-forwarded-for', 'x-forwarded-host', 'forwarded', 'x-real-ip', 'via', 'tailscale-user-login']) assert.equal((await ask(page, '/x', { headers: { [header]: 'x' } })).text, 'dsh', header)
})

test('the artifact server sees its own names and nothing of dsh\'s sign-in', async () => {
  const headers = { cookie: 'dsh=secret', authorization: 'Bearer secret', 'accept-encoding': 'gzip', 'x-kept': 'yes' }
  await ask(page, '/x?q=1', { method: 'POST', headers: { ...headers, origin: `http://${page}:${at}`, referer: `http://${editor}:${at}/design/9f/` }, body: 'body' })
  assert.equal(heard.headers.host, `127.0.0.1:${at}`)
  assert.equal(heard.headers.origin, `http://127.0.0.1:${at}`)
  assert.equal(heard.headers.referer, `http://design.type.localhost:${at}/design/9f/`)
  assert.deepEqual([heard.headers.cookie, heard.headers.authorization, heard.headers['accept-encoding'], heard.headers['x-kept']], [undefined, undefined, undefined, 'yes'])
  assert.deepEqual([heard.method, heard.url, heard.body.toString()], ['POST', '/x?q=1', 'body'])
  await ask(editor, '/x', { headers: { origin: 'https://evil.example' } })
  assert.deepEqual([heard.headers.host, heard.headers.origin], [`design.type.localhost:${at}`, 'https://evil.example'], 'a foreign origin stays foreign')
  const posing = `http://open-artifacts.${nameKey(KEY, 'art_1a.frame')}.localhost:${at}`
  await ask(page, '/x', { headers: { origin: posing } }); assert.equal(heard.headers.origin, posing, 'and so does one with another name\'s key')
  await ask(own, '/x'); assert.equal(heard.headers.host, `art_1a.frame.localhost:${at}`)
})

test('its answers name our addresses, but keep what a person wrote; its pages take our colours', async () => {
  const { text, headers } = await ask(page, '/a/art_1a')
  assert.ok(text.includes(`<body>${NAMES()}<script>b={"page":"http://${host('docs.type')}:${at}/docs/9f/index.html"}</script>`)); assert.match(text, /--open-artifacts-canvas: #191919;[^]*<\/style><\/head>/)
  assert.deepEqual([headers['access-control-allow-origin'], headers.etag, headers['set-cookie']], [`http://${page}:${at}`, undefined, ['a=1', 'b=2']])
  assert.match((await ask(editor, '/design/9f/')).text, /<\/style><\/head>/)
  assert.deepEqual(JSON.parse((await ask(page, '/api/open-artifacts.artifacts.boot')).text), {
    page: `http://${editor}:${at}/design/9f/?shell=http%3A%2F%2F${page}%3A${at}&x=1`, origins: [`http://${page}:${at}`, `ws://${page}:${at}`, `http://*.localhost:${at}`, `http://${own}:${at}/`],
    other: ['http://127.0.0.1:4800/a/art_1a', `http://127.0.0.1:${at}9`, 'http://localhost.example.com/'], title: `http://127.0.0.1:${at}/x`, note: `Runs on "http://localhost:${at}/" and design.type.localhost 🎨`,
  })
  const origin = /LOCAL_ORIGIN = \/(.*)\/;/.exec((await ask(room, '/f/x/shell.js')).text)[1]
  for (const good of [`http://${page}:${at}`, 'http://127.0.0.1:4800', 'http://[::1]:4800']) assert.match(good, new RegExp(origin))
  for (const bad of [`http://${page}`, `http://${page}.evil.example:${at}`, `http://${own}:${at}`, 'http://localhost']) assert.doesNotMatch(bad, new RegExp(origin))
})

test('on port 80 an address has no port', async () => {
  const bare = (name, path) => new Promise((done, failed) => { request({ host: '127.0.0.1', port: at, path, agent: false, headers: { host: name } }, (res) => { let text = ''; res.on('data', (part) => { text += part }).on('end', () => done(text)) }).on('error', failed).end() })
  const text = await bare(page, '/api/open-artifacts.artifact')
  assert.deepEqual(JSON.parse(text), { a: `http://${page}/a/art_1a`, b: `http://${editor}/x`, c: 'http://localhost.example.com/', d: 'http://127.0.0.1:4800/', e: 'http://x.example/?u=http%3A%2F%2F127.0.0.1%3A4800' })
})

test('what an artifact is made of passes byte for byte', async () => {
  for (const [host, path] of [[editor, '/design/9f/_api/file?path=a.html'], [editor, '/data/9f/_api/db/list.json'], [page, '/api/open-artifacts.comments.json'], [own, '/index.html']]) {
    const { text, headers } = await ask(host, path)
    assert.equal(text, NAMES(), path); assert.equal(headers.etag, '"1"')
  }
  const { bytes } = await ask(own, '/_f/1/')
  assert.ok(bytes.toString('latin1').startsWith(`<!doctype html><script>window.__FRAME_PREAMBLE={"origins":["http://${room}:${at}"]};</script><p>${NAMES()} `))
  assert.deepEqual([...bytes.subarray(-3)], [0xe9, 0xff, 0x00])
  assert.ok((await ask(own, '/_f/parts/')).text.includes(`["http://${room}:${at}"]`), 'a script of the person before it, in a piece of its own')
})

test('a stream comes as it is sent; a cut answer is cut; a server that is gone says so', async () => {
  const first = await new Promise((done) => { const begun = Date.now(); request({ host: '127.0.0.1', port: at, path: '/events', headers: { host: `${page}:${at}` }, agent: false }, res => res.once('data', part => done([String(part), Date.now() - begun]))).end() })
  assert.equal(first[0], 'data: 1\n\n'); assert.ok(first[1] < 70, `${first[1]} ms`)
  await assert.rejects(ask(page, '/cut'))
  const before = process.memoryUsage.rss(), big = await ask(own, '/_f/big/')
  assert.equal(big.bytes.length, 8 + 640 * 65536); assert.ok(process.memoryUsage.rss() - before < 400e6)
  port = () => undefined
  assert.deepEqual((await ask(page, '/a/art_1a')).status, 502)
  port = () => 1
  assert.match((await ask(page, '/a/art_1a')).text, /does not answer/)
  port = () => up
})

test('a page that needs a WebSocket gets it once it has been asked for, with the key only', async () => {
  const socket = (host, path, from = host) => new Promise((done, failed) => {
    const req = request({ host: '127.0.0.1', port: at, path, agent: false, headers: { host: `${host}:${at}`, origin: `http://${from}:${at}`, connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-protocol': 'baoyu-sse' } })
    req.on('upgrade', (_, there, first) => { const said = [first]; there.on('data', part => said.push(part)).on('end', () => done(Buffer.concat(said).toString())); there.write('hi') }).on('error', failed).end()
  })
  await assert.rejects(socket(room, '/f/new/api/frame/events'))
  await ask(room, '/f/new/'); await ask(room, '/f/new/api/frame/session')
  assert.equal(await socket(room, '/f/new/api/frame/events?c=1'), 'hello you said hi')
  assert.deepEqual([heard.url, heard.headers.host, heard.headers.origin, heard.headers['sec-websocket-protocol']], ['/f/new/api/frame/events?c=1', `page.type.localhost:${at}`, `http://page.type.localhost:${at}`, 'baoyu-sse'])
  await assert.rejects(socket('127.0.0.1', '/f/new/api/frame/events')); await assert.rejects(socket(`page.type.${nameKey(KEY, 'art_1a.frame')}.localhost`, '/f/new/api/frame/events')); await assert.rejects(socket(room, '/f/new/api/frame/events', 'evil.example'))
  const headers = { host: `${room}:${at}`, origin: `http://${room}:${at}` }, url = path => new URL(path, 'http://x')
  for (const [transport, path] of [['http', '/f/new/api/frame/events'], ['upgrade', '/api/remote.mux'], ['upgrade', '/f/other/api/frame/events']]) assert.equal(authorize({ transport, headers, url: url(path) }), undefined, path)
})

test('the secret is made once, kept to this user, and mended when it is damaged', () => {
  const home = mkdtempSync(join(tmpdir(), 'hookah-')), dir = join(home, 'hookah-ui'), file = join(dir, 'gateway-key'), key = gatewayKey(home)
  assert.match(key, /^[0-9a-f]{32}$/); assert.equal(gatewayKey(home), key)
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600)
  for (const text of ['', 'half']) { writeFileSync(file, text); const next = gatewayKey(home); assert.notEqual(next, key); assert.equal(gatewayKey(home), next) }
  assert.deepEqual(readdirSync(dir), ['gateway-key'])
  assert.match(gatewayKey(join(file, 'no-folder')), /^[0-9a-f]{32}$/, 'nowhere to keep it: one for this run')
})

test('the key goes into the owner\'s page, and only beside the plugin it is for', async () => {
  const home = mkdtempSync(join(tmpdir(), 'hookah-')), dir = join(home, 'profiles', 'web')
  const upgrades = []
  const asked = [], web = { registerUpgrade: route => upgrades.push(route), register() {} }
  let admission
  const start = (config) => {
    const on = []
    apply({ inject: (deps, run) => { if (deps[0] === 'webServer') run({ effect: f => f(), webServer: web }) }, on: (name, listener, options) => on.push({ name, listener, options }), get: name => name === 'profileContext' ? { home, dir } : name === 'webServer' ? web : undefined, bail: (...given) => { asked.push(given); return admission } }, config)
    return { hears: on.some(({ name }) => name === 'webserver/request'), on: name => on.find(row => row.name === name), given: (peer) => { const table = []; for (const { name, listener } of on) if (name === 'webserver/index-inject') listener(table, peer); return table.find(row => row.name === '__HOOKAH_UI_GATEWAY__')?.value } }
  }
  assert.deepEqual([start().hears, start().given({ principal: { kind: 'owner' } })], [false, undefined])
  mkdirSync(join(dir, 'node_modules/dsh-open-artifacts'), { recursive: true })
  const dsh = start()
  assert.ok(dsh.hears)
  assert.deepEqual(dsh.given({ principal: { kind: 'owner' } }), { name: nameKey(gatewayKey(home), 'open-artifacts'), host: undefined }, 'its name, not the secret')
  // dsh's own listeners would answer first: it knows neither the names nor the sockets.
  for (const name of ['webserver/request', 'webserver/authorize']) assert.equal(dsh.on(name).options?.prepend, true, name)
  for (const peer of [undefined, {}, { principal: { kind: 'viewer' } }]) assert.equal(dsh.given(peer), undefined)
  // Under a domain: the owner's page is told the name, and dsh is asked who is signed in.
  const named = start({ artifactNames: 'dev-*.dsh.example.com' })
  assert.deepEqual([named.given({ principal: { kind: 'owner' } }).host, named.given({ principal: { kind: 'viewer' } })], ['dev-open-artifacts.dsh.example.com', undefined])
  for (const [answer, passed] of [[undefined, false], [{ kind: 'deny', status: 401 }, false], [{ kind: 'allow' }, false], [{ kind: 'allow', peer: { principal: { kind: 'viewer' } } }, false], [{ kind: 'allow', peer: { principal: { kind: 'owner' } } }, true]]) {
    admission = answer
    const cookies = []
    await named.on('webserver/request').listener({ method: 'GET', url: '/', headers: { host: 'dev.dsh.example.com', cookie: 'dsh-auth-1=x', accept: 'text/html' }, socket: 'its socket' }, { setHeader() {}, appendHeader: (...given) => cookies.push(given) }, async () => {})
    assert.equal(cookies.length, passed ? 1 : 0, JSON.stringify(answer))
    if (passed) assert.match(cookies[0].join(), /^Set-Cookie,hookah-ui-[0-9a-f]{8}-[0-9a-f]{8}=[\w-]+; Domain=dsh\.example\.com;/)
  }
  const [subject, event, sent, policy] = asked[0]
  assert.deepEqual([subject, event, policy, sent.transport, sent.headers], [web, 'webserver/authorize', 'required', 'http', { host: 'dev.dsh.example.com', cookie: 'dsh-auth-1=x', 'user-agent': undefined }])
  assert.equal(sent.socket, 'its socket')
  // As it is wired: a page that is passed on has its socket registered with dsh, to be let in by us.
  const was = process.env.OPEN_ARTIFACTS_HOME, wired = createServer((req, res) => { void dsh.on('webserver/request').listener(req, res, async () => { res.end('dsh') }) })
  writeFileSync(join(home, 'daemon.json'), JSON.stringify({ port: up, pid: process.pid })); process.env.OPEN_ARTIFACTS_HOME = home
  const its = await listen(wired), name = `page.type.${nameKey(gatewayKey(home), 'page.type')}.localhost`
  await new Promise(done => { request({ host: '127.0.0.1', port: its, path: '/f/wired/', agent: false, headers: { host: name } }, res => res.resume().on('end', done)).end() })
  wired.close(); if (was === undefined) delete process.env.OPEN_ARTIFACTS_HOME; else process.env.OPEN_ARTIFACTS_HOME = was
  assert.deepEqual(upgrades.map(({ path, auth, handler }) => [path, auth, typeof handler]), [['/f/wired/api/frame/events', 'anonymous', 'function']])
  assert.deepEqual(dsh.on('webserver/authorize').listener({ transport: 'upgrade', headers: { host: name, origin: `http://${name}` }, url: new URL('http://x/f/wired/api/frame/events') }), { kind: 'allow' })
})

test('the artifact server\'s port comes from its own file, where that server keeps it, while it runs', () => {
  const user = mkdtempSync(join(tmpdir(), 'artifacts-')), pid = process.pid
  const set = (folder, text) => { mkdirSync(join(user, folder), { recursive: true }); writeFileSync(join(user, folder, 'daemon.json'), text) }
  const read = (env = {}) => artifactsPort(env, user)
  assert.equal(read(), undefined)
  set('.agents/open-artifacts', JSON.stringify({ port: 4801, pid, token: 'x' })); assert.equal(read(), 4801)
  set('mine', JSON.stringify({ port: 4802, pid }))
  for (const env of [{ OPEN_ARTIFACTS_HOME: join(user, 'mine') }, { OPEN_ARTIFACTS_HOME: '~/mine' }, { OPEN_ARTIFACT_HOME: '~/mine' }]) assert.equal(read(env), 4802)
  for (const text of [{ port: '4801', pid }, { port: 0, pid }, { port: 70000, pid }, { port: 4801 }, { port: 4801, pid: 2 ** 30 }, ...(process.getuid?.() ? [{ port: 4801, pid: 1 }] : []), null]) { set('.agents/open-artifacts', JSON.stringify(text)); assert.equal(read(), undefined, JSON.stringify(text)) }
  set('.agents/open-artifact', JSON.stringify({ port: 4803, pid })); assert.equal(read(), 4803, 'its first name, which it keeps where it is')
})

test('the colours are the palette\'s', () => {
  const css = readCss('plugins/ui/client/styles.css'), theirs = readFileSync(new URL('../host/artifacts.css', import.meta.url), 'utf8')
  assert.match(theirs, /^[\x00-\x7f]*$/, 'it is put into bytes')
  const dark = css.indexOf('html[data-hookah-ui] body[data-ds-dark-theme] {')
  const value = (text, name) => new RegExp(`${name}:\\s*([^;]+);`).exec(text)?.[1]
  const GROUND = { light: { canvas: '--dsw-alias-bg-layer-2', surface: '--dsw-alias-bg-base', 'surface-2': '--dsw-specific-sidebar-fill' }, dark: { canvas: '--dsw-alias-bg-base', surface: '--dsw-specific-sidebar-fill', 'surface-2': '--dsw-alias-bg-layer-2' } }
  const FROM = { hover: '--hui-hover', line: '--hui-line-bar', 'line-strong': '--hui-ring', fg: '--dsw-alias-label-primary', 'fg-muted': '--dsw-alias-label-secondary', 'fg-subtle': '--dsw-alias-label-tertiary', accent: '--hui-blue', 'accent-soft': '--hui-blue-tint', danger: '--dsw-alias-state-error-primary', warning: '--hui-amber', success: '--dsw-alias-state-success-primary', select: '--hui-blue' }
  const [light, chosen, system] = theirs.split(/html:root[^{]*\{/).slice(1)
  for (const [name, from] of Object.entries({ ...FROM, ...GROUND.light })) assert.equal(value(light, `--open-artifacts-${name}`), value(css.slice(0, dark), from), `light ${name}`)
  for (const [name, from] of Object.entries({ ...FROM, ...GROUND.dark })) {
    for (const text of [chosen, system]) assert.equal(value(text, `--open-artifacts-${name}`), value(css.slice(dark), from), `dark ${name}`)
  }
})

// ---- a dsh under a domain with names for artifacts
const DSH = 'dsh.example.com:9443', named = label => `${label}.dsh.example.com:9443`
/** A gateway with names, before a server that answers as the artifact server does with its own port; dsh knows the cookies in `good`, on its own host only. */
const below = async (answer, home = DSH) => {
  const said = [], asked = [], good = new Set(['dsh-auth-1=good']), hosts = new Set([home]), live = new Map(), at = []
  const theirs = createServer((req, res) => { said.push({ url: req.url, ...req.headers }); answer(req, res, at[0]) })
  theirs.on('upgrade', (req, socket) => { said.push({ url: req.url, ...req.headers }); socket.end('HTTP/1.1 101 x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n') })
  at[0] = await listen(theirs)
  const signedIn = ({ host, cookie }) => { asked.push(cookie); return hosts.has(host) && cookie !== undefined && cookie.split('; ').some(one => good.has(one)) }
  const { request: handle, authorize } = gateway({ key: KEY, port: () => at[0], names: artifactNames('*.dsh.example.com'), live: (path, handler) => live.set(path, handler), signedIn })
  const dsh = createServer((req, res) => { void handle(req, res, async () => { const self = `http://127.0.0.1:${at[0]}`, text = JSON.stringify({ url: `${self}/a/art_1a`, title: `${self}/x` }); res.writeHead(200, { 'content-type': 'application/json', 'content-length': text.length }); res.write(text.slice(0, 9)); res.end(text.slice(9)) }) })
  dsh.on('upgrade', (req, socket, head) => { const handler = live.get(req.url.split('?')[0]); if (handler && authorize({ transport: 'upgrade', headers: req.headers, url: new URL(req.url, 'http://x') })) handler(req, socket, head); else socket.destroy() })
  at[1] = await listen(dsh)
  for (const server of [theirs, dsh]) { server.unref(); server.on('connection', it => it.unref()) }
  const get = (host, path, { method = 'GET', ...headers } = {}) => new Promise((done, failed) => { request({ host: '127.0.0.1', port: at[1], method, path, agent: false, headers: { host, 'x-forwarded-for': '100.64.0.9', 'tailscale-user-login': 'x', ...headers } }, (res) => { let text = ''; res.on('data', (part) => { text += part }).on('end', () => done({ status: res.statusCode, headers: res.headers, text })).on('error', failed) }).on('error', failed).end() })
  const socket = (host, path, headers) => new Promise((done, failed) => { request({ host: '127.0.0.1', port: at[1], path, agent: false, headers: { host, origin: `https://${host}`, connection: 'Upgrade', upgrade: 'websocket', ...headers } }).on('upgrade', (_, there) => { there.on('end', done).resume() }).on('error', failed).end() })
  /** dsh's page as a browser asks for it; the cookies it was given. */
  const visit = async (cookie, host = home) => (await get(host, '/', { cookie, accept: 'text/html,*/*' })).headers['set-cookie'] ?? []
  return { get, socket, said, good, hosts, asked, visit, sign: async (cookie = 'dsh-auth-1=good') => (await visit(cookie))[0]?.split(';')[0], port: at[0], last: () => said.at(-1), close: () => { theirs.close(); dsh.close() } }
}

test('from outside dsh itself is not shown in another page, and takes an artifact\'s for another site', async () => {
  const it = await below((_, res) => { res.end() })
  // Also where dsh is open beside or above the domain: that is one site with it.
  for (const host of [DSH, 'home.example.com', 'example.com']) { const { headers } = await it.get(host, '/'); assert.deepEqual([headers['x-frame-options'], headers['cross-origin-resource-policy']], ['SAMEORIGIN', 'same-origin'], host) }
  for (const host of ['localhost:3181', 'dsh.localhost:3181', '127.0.0.1:3181']) { const { headers } = await it.get(host, '/'); assert.deepEqual([headers['x-frame-options'], headers['cross-origin-resource-policy']], [undefined, undefined], host) }
  // An artifact's page is of dsh's site there, and dsh refuses only another one. Names below localhost are other sites already.
  for (const [host, said, heard] of [[DSH, 'same-site', 'cross-site'], [DSH, 'same-origin', 'same-origin'], [DSH, 'none', 'none'], [DSH, 'cross-site', 'cross-site'], ['home.example.com', 'same-site', 'cross-site'], ['localhost:3181', 'same-site', 'same-site']]) {
    const req = { url: '/api/file', method: 'GET', headers: { host, 'sec-fetch-site': said } }; let to
    await gateway({ key: KEY, names: artifactNames('*.dsh.example.com') }).request(req, { setHeader() {} }, async () => { to = req.headers['sec-fetch-site'] }); assert.equal(to, heard, `${host} ${said}`)
  }
  it.close()
})

test('its pages keep their own colours while the reader wants that, and still name our addresses (spec 0051 row 17)', async () => {
  let ours = false
  const it = await below((_, res) => { res.writeHead(200, { 'content-type': 'text/html', etag: '"1"' }); res.end('<html><head></head><body>x</body></html>') }), { request: handle } = gateway({ key: KEY, port: () => it.port, coloured: () => ours })
  const dsh = createServer((req, res) => { void handle(req, res, assert.fail) }); dsh.unref()
  const at = await listen(dsh), get = () => new Promise((done, failed) => { request({ host: '127.0.0.1', port: at, path: '/a/art_1a', agent: false, headers: { host: `${page}:${at}` } }, res => { assert.equal(res.headers.etag, undefined, 'an old copy is not called current after the switch'); let text = ''; res.on('data', part => { text += part }).on('end', () => done(text)) }).on('error', failed).end() })
  assert.doesNotMatch(await get(), /<style>/)
  ours = true
  assert.match(await get(), /--open-artifacts-canvas/)
  dsh.close(); it.close?.()
})

test('an answer nobody can send ends itself, not dsh', async () => {
  // The headers of an answer are sent from inside a callback: what fails there would be nobody's to catch.
  const it = await below((_, res) => { res.end('x') }), { request: handle } = gateway({ key: KEY, port: () => it.port })
  const broken = createServer((req, res) => { res.writeHead = () => { throw new Error('no') }; void handle(req, res, assert.fail) }); broken.unref()
  const at = await listen(broken)
  await assert.rejects(new Promise((done, failed) => { request({ host: '127.0.0.1', port: at, path: '/', agent: false, headers: { host: `${page}:${at}` } }, done).on('error', failed).end() }))
  broken.close(); it.close()
})

test('a name with a star, or none', () => {
  const said = [], read = given => artifactNames(given, text => said.push(text))
  const web = read(' *.DSH.example.com '), dev = read('dev-*.dsh.example.com')
  for (const [name, label] of [['open-artifacts', 'open-artifacts'], ['design.type', 'type-design'], ['t-0a.type', 'type-t-0a'], ['art-gallery.type', 'type-art-gallery'], ['type-x.type', 'type-type-x'], ['art_1a.frame', 'art-1a']]) {
    assert.deepEqual([web.hostOf(name), dev.hostOf(name)], [`${label}.dsh.example.com`, `dev-${label}.dsh.example.com`])
    assert.deepEqual([web.nameOf(web.hostOf(name)), dev.nameOf(dev.hostOf(name)), web.nameOf(dev.hostOf(name)), dev.nameOf(web.hostOf(name))], [name, name, undefined, undefined])
  }
  for (const host of ['dsh.example.com', 'dev.dsh.example.com', 'x.dsh.example.com', 'type-.dsh.example.com', 'design.type.dsh.example.com', 'a.type-design.dsh.example.com', 'type-design.example.com', 'type-designdsh.example.com', 'type-design.dsh.example.com.evil.example', 'art-1A.dsh.example.com', '']) assert.equal(web.nameOf(host), undefined, host)
  assert.deepEqual(['dsh.example.com', 'dev.dsh.example.com', 'evildsh.example.com', 'example.com'].map(web.holds), [true, true, false, false])
  assert.equal(web.hostOf(`${'a'.repeat(59)}.type`), undefined, 'a label has 63 characters at most')
  assert.ok(read(`${'a'.repeat(49)}*.dsh.example.com`))
  assert.deepEqual([read(undefined), read(null), read(''), said.length], [undefined, undefined, undefined, 0])
  for (const given of ['dsh.example.com', '*', '*.com', '*.*.example.com', 'a.*.example.com', '*.a.localhost', '*.10.0.0.1', '*-dev.example.com', 'https://*.dsh.example.com', '*.dsh.example.com:9443', `${'a'.repeat(50)}*.dsh.example.com`, 7, {}]) assert.equal(read(given), undefined, String(given))
  assert.equal(said.length, 13); assert.match(said[0], /\*\.dsh\.example\.com, not "dsh\.example\.com"/)
})

test('dsh\'s page brings a cookie for the names, sealed, and takes it back from who is not signed in', async () => {
  const it = await below((_, res) => { res.end('theirs') })
  const [given, ...more] = await it.visit('a=1; dsh-auth-0=old; dsh-auth-1=good; dsh-remote-1=x')
  assert.match(given, /^hookah-ui-[0-9a-f]{8}-[0-9a-f]{8}=[\w-]{60,}; Domain=dsh\.example\.com; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict$/); assert.equal(more.length, 0)
  const [sign] = given.split(';'), [mark, sealed] = sign.split('=')
  assert.doesNotMatch(Buffer.from(sealed, 'base64url').toString('latin1'), /good|example/)
  // Once is enough, until dsh knows this browser by another cookie.
  assert.deepEqual(await it.visit(`dsh-auth-1=good; ${sign}`), [])
  it.good.add('dsh-remote-2=new')
  assert.equal((await it.visit(`dsh-remote-2=new; ${sign}`)).length, 1); assert.equal((await it.visit(`dsh-auth-1=good; ${mark}=forged`)).length, 1)
  // Nobody is let in by it at dsh itself, and whoever is not signed in there loses it.
  for (const cookie of [sign, `dsh-auth-1=bad; ${sign}`, `${mark}=forged`]) assert.deepEqual(await it.visit(cookie), [`${mark}=; Domain=dsh.example.com; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`])
  assert.deepEqual([await it.visit(''), await it.visit('dsh-auth-1=bad')], [[], []])
  // Anyone may send a thousand of dsh's cookies.
  const many = Array.from({ length: 400 }, (_, i) => `dsh-auth-${i}=x`).join('; ')
  it.asked.length = 0; await it.visit(many); assert.equal(it.asked.length, 1)
  assert.equal((await it.visit(`${many}; dsh-auth-1=good`)).length, 1, 'and an artifact\'s page can put as many before the good one')
  // Only with a page, and only below the domain.
  assert.equal((await it.get(DSH, '/api/x', { cookie: 'dsh-auth-1=good', accept: 'application/json' })).headers['set-cookie'], undefined)
  for (const host of ['pc.example', 'localhost:9443', 'evildsh.example.com:9443']) assert.deepEqual(await it.visit('dsh-auth-1=good', host), [], host)
  it.close()
})

test('the cookie is renewed every day, holds for thirty, and is one for each host dsh is open under', async (t) => {
  const it = await below((_, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end() }), sign = await it.sign(), start = Date.now()
  const ask = async cookie => { const { status, headers } = await it.get(named('type-design'), '/x/', { cookie }); return status === 200 ? headers['content-security-policy'] : status }
  let now = start; t.mock.method(Date, 'now', () => now)
  now = start + 23 * 3600e3; assert.deepEqual(await it.visit(`dsh-auth-1=good; ${sign}`), [])
  now = start + 25 * 3600e3; assert.equal((await it.visit(`dsh-auth-1=good; ${sign}`)).length, 1)
  now = start + 29 * 24 * 3600e3; assert.match(await ask(sign), /frame-ancestors/)
  now = start + 31 * 24 * 3600e3; assert.equal(await ask(sign), 401, 'a copy that a browser would have dropped')
  now = start
  it.hosts.add('b.dsh.example.com:9443'); it.good.add('dsh-auth-2=b')
  const [other] = (await it.visit('dsh-auth-2=b', 'b.dsh.example.com:9443'))[0].split(';')
  assert.notEqual(other.split('=')[0], sign.split('=')[0])
  assert.match(await ask(`${sign}; ${other}`), /^frame-ancestors 'self' https:\/\/dsh\.example\.com:9443 https:\/\/b\.dsh\.example\.com:9443 /)
  // Signed out at one, or a page of dsh under a name nobody uses: the other stays.
  it.good.delete('dsh-auth-2=b'); assert.match((await it.visit(`${sign}; ${other}`, 'b.dsh.example.com:9443')).join(), new RegExp(`^${other.split('=')[0]}=; .*Max-Age=0`))
  assert.deepEqual(await it.visit(sign, 'foo.dsh.example.com:9443'), []); assert.match(await ask(sign), /frame-ancestors/)
  it.close()
})

test('the names let in whom dsh knows, for as long as it does', async () => {
  const it = await below((_, res) => { res.end('theirs') }), sign = await it.sign(), [mark, sealed] = sign.split('=')
  const flip = at => { const all = Buffer.from(sealed, 'base64url'); all[at] ^= 1; return `${mark}=${all.toString('base64url')}` }
  for (const label of ['open-artifacts', 'type-design', 'art-1a']) for (const cookie of ['', 'dsh-auth-1=good', `${mark}=`, `${mark}=x`, `${mark}=${sealed.slice(0, 40)}`, `${mark}=${sealed.slice(0, -4)}`, flip(0), flip(20), flip(-1 + Buffer.from(sealed, 'base64url').length), `x${sign}`, `hookah-ui-00000000=${sealed}`]) {
    const { status, text } = await it.get(named(label), '/a/art_1a', { cookie }); assert.equal(status, 401, `${label} ${cookie}`); assert.doesNotMatch(text, /theirs/)
  }
  assert.equal(it.said.length, 0)
  // A page can put cookies of its own beside it, not in its place.
  const { status, headers } = await it.get(named('Open-Artifacts'), '/a/art_1a', { cookie: `${mark}=x; ${sign}; ${mark}=y` })
  assert.deepEqual([status, headers['x-frame-options'], it.last().host, it.last().cookie, it.last()['x-forwarded-for'], it.last()['tailscale-user-login']], [200, undefined, `127.0.0.1:${it.port}`, undefined, undefined, undefined])
  assert.equal((await it.get(named('art-1a'), '/sw.js', { 'service-worker': 'script', cookie: sign })).status, 200, 'the name is this artifact\'s for good')
  for (const other of [DSH, 'dev.dsh.example.com:9443', named('x')]) assert.match((await it.get(other, '/', { cookie: sign })).text, /"url"/, `${other} is dsh's`)
  it.good.clear()
  assert.equal((await it.get(named('open-artifacts'), '/a/art_1a', { cookie: sign })).status, 401, 'signed out')
  it.close()
})

test('every name has one below the domain, and none is dsh\'s', async (t) => {
  const it = await below((req, res, port) => {
    if (/index-other/.test(req.url)) return res.end('x')
    if (/\.js$/.test(req.url)) { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'public, max-age=31536000, immutable' }); return res.end('{withCredentials:!M&&new URL(e).protocol==="https:"&&new URL(e).hostname===location.hostname&&new URL(e).port!==location.port,x:1}') }
    const type = /^\/(page|_f\/1)\//.test(req.url) ? 'text/html' : 'application/json'
    res.writeHead(200, { 'content-type': type, 'access-control-allow-origin': `http://127.0.0.1:${port}`, 'content-security-policy': `frame-src http://*.frame.localhost:${port}` })
    res.end(JSON.stringify({ page: `http://design.type.localhost:${port}/design/9f/?shell=http%3A%2F%2F127.0.0.1%3A${port}`, contentOrigin: `http://art_1a.frame.localhost:${port}`, ws: `ws://127.0.0.1:${port}`, title: `http://docs.type.localhost:${port}/x` }))
  })
  const cookie = await it.sign(), at = `:${it.port}`, AT = label => `https://${named(label)}`
  const boot = await it.get(named('open-artifacts'), '/api/open-artifacts.artifacts.boot?id=art_1a', { cookie, origin: AT('open-artifacts'), referer: `${AT('open-artifacts')}/a/art_1a` })
  assert.deepEqual(JSON.parse(boot.text), { page: `${AT('type-design')}/design/9f/?shell=${encodeURIComponent(AT('open-artifacts'))}`, contentOrigin: AT('art-1a'), ws: 'wss://open-artifacts.dsh.example.com:9443', title: `http://docs.type.localhost${at}/x` })
  assert.deepEqual([boot.headers['access-control-allow-origin'], boot.headers['access-control-allow-credentials'], boot.headers['content-security-policy']], [AT('open-artifacts'), 'true', 'frame-src https://*.dsh.example.com:9443'])
  assert.deepEqual([it.last().origin, it.last().referer], [`http://127.0.0.1${at}`, `http://127.0.0.1${at}/a/art_1a`])

  // To the server each is what it is on this computer; dsh's own page, another port and another site stay strangers.
  for (const [origin, theirs] of [[AT('art-1a'), `http://art_1a.frame.localhost${at}`], [AT('type-design'), `http://design.type.localhost${at}`], ...[`https://${DSH}`, 'https://open-artifacts.dsh.example.com', 'https://open-artifacts.dsh.example.com:1', 'https://open-artifacts.evil.example:9443', 'null'].map(same => [same, same])]) {
    await it.get(named('open-artifacts'), '/x', { method: 'POST', cookie, origin, 'sec-fetch-site': 'same-site' }); assert.deepEqual([it.last().origin, it.last()['sec-fetch-site']], [theirs, 'cross-site'])
  }
  const reached = it.said.length
  for (const label of ['type-design', 'open-artifacts', 'art-1a']) {
    const { status, headers } = await it.get(named(label), '/api/open-artifacts.tools.call', { method: 'OPTIONS', cookie: '', origin: AT('open-artifacts'), 'content-type': 'application/json' })
    assert.deepEqual([status, headers['access-control-allow-origin'], headers['access-control-allow-credentials'], headers['access-control-allow-methods'], headers['access-control-allow-headers']], [204, AT('open-artifacts'), 'true', 'GET, POST, HEAD', 'content-type'])
  }
  assert.equal(it.said.length, reached, 'to that server OPTIONS is a request that may change things')
  for (const headers of [{ method: 'OPTIONS', origin: AT('art-1a') }, { method: 'OPTIONS' }, { origin: AT('open-artifacts') }]) assert.equal((await it.get(named('type-design'), '/x', { cookie: '', ...headers })).status, 401)

  // Its script sends no cookie to another host by itself.
  const script = await it.get(named('open-artifacts'), '/_open-artifacts/shell/assets/index-x.js', { cookie })
  assert.match(script.text, /"https:"&&new URL\(e\)\.hostname\.endsWith\("\.dsh\.example\.com"\)&&new URL\(e\)\.host!==location\.host,/)
  assert.equal(script.headers['cache-control'], 'private, max-age=86400', 'what is changed here may change')
  const said = []; t.mock.method(console, 'warn', text => said.push(text))
  for (let i = 0; i < 2; i++) assert.equal((await it.get(named('open-artifacts'), '/_open-artifacts/shell/assets/index-other.js', { cookie })).text, 'x')
  assert.equal(said.length, 1); assert.match(said[0], /not known here/)

  // Who may show them.
  const shown = async (label, path) => { const { headers } = await it.get(named(label), path, { cookie }); assert.equal(headers['cross-origin-opener-policy'], 'same-origin-allow-popups'); const [its, ours] = headers['content-security-policy'].split(', '); assert.equal(its, 'frame-src https://*.dsh.example.com:9443', 'the server\'s own stays'); return ours }
  assert.equal(await shown('open-artifacts', '/page/'), `frame-ancestors 'self' https://${DSH}`)
  for (const [label, path] of [['type-design', '/page/'], ['art-1a', '/_f/1/']]) assert.equal(await shown(label, path), `frame-ancestors 'self' https://${DSH} ${AT('open-artifacts')} https://*.dsh.example.com:9443`)
  for (const kind of ['card', 'embed']) assert.equal(await shown('open-artifacts', `/page/?open_artifacts_${kind}=1`), `frame-ancestors 'self' https://${DSH} https://*.dsh.example.com:9443`)
  assert.equal((await it.get(DSH, '/', { cookie })).headers['x-frame-options'], 'SAMEORIGIN')

  await it.get(named('type-t-0a'), '/f/tok/page', { cookie }); const live = '/f/tok/api/frame/events'
  for (const headers of [{ cookie: '' }, { cookie, origin: AT('art-1a') }]) await assert.rejects(it.socket(named('type-t-0a'), live, headers))
  await it.socket(named('type-t-0a'), live, { cookie }); assert.deepEqual([it.last().host, it.last().origin], [`t-0a.type.localhost${at}`, `http://t-0a.type.localhost${at}`])

  // What opens an artifact in a window of its own is told where it is from there, and only there.
  const open = '/api/open-artifacts.artifacts.open?id=art_1a'
  assert.deepEqual(JSON.parse((await it.get(DSH, open, { method: 'POST' })).text), { url: `${AT('open-artifacts')}/a/art_1a`, title: `http://127.0.0.1${at}/x` })
  for (const other of ['localhost:3181', 'pc.example']) assert.match((await it.get(other, open, { method: 'POST' })).text, /"url":"http:\/\/127/)
  it.close()
})

test('without a port in the address there is none in theirs', async () => {
  const it = await below((_, res, port) => { res.writeHead(200, { location: `http://design.type.localhost:${port}/x`, 'content-type': 'text/html' }); res.end() }, 'dsh.example.com')
  const answer = await it.get('open-artifacts.dsh.example.com', '/x', { cookie: await it.sign(), origin: 'https://type-design.dsh.example.com' })
  assert.deepEqual([answer.headers.location, answer.headers['content-security-policy'], it.last().origin], ['https://type-design.dsh.example.com/x', "frame-ancestors 'self' https://dsh.example.com", `http://design.type.localhost:${it.port}`])
  it.close()
})
