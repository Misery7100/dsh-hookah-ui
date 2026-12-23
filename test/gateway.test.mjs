// Spec 0041: Open Artifacts through dsh's own port. A small server plays the artifact server.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gateway, gatewayKey, nameKey, artifactsPort } from '../gateway.js'
import { apply } from '../index.js'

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
  for (const good of [`http://${page}:${at}`, `http://${page}`, 'http://127.0.0.1:4800', 'http://[::1]:4800']) assert.match(good, new RegExp(origin))
  for (const bad of [`http://${page}.evil.example:${at}`, `http://${own}:${at}`, 'http://localhost']) assert.doesNotMatch(bad, new RegExp(origin))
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
  const start = () => {
    const on = []
    apply({ inject: (deps, run) => { if (deps[0] === 'webServer') run({ effect: f => f(), webServer: { registerUpgrade: route => upgrades.push(route) } }) }, on: (name, listener, options) => on.push({ name, listener, options }), get: name => name === 'profileContext' ? { home, dir } : undefined })
    return { hears: on.some(({ name }) => name === 'webserver/request'), on: name => on.find(row => row.name === name), given: (peer) => { const table = []; for (const { name, listener } of on) if (name === 'webserver/index-inject') listener(table, peer); return table.find(row => row.kind === 'global')?.value } }
  }
  assert.deepEqual([start().hears, start().given({ principal: { kind: 'owner' } })], [false, undefined])
  mkdirSync(join(dir, 'node_modules/dsh-open-artifacts'), { recursive: true })
  const dsh = start()
  assert.ok(dsh.hears)
  assert.equal(dsh.given({ principal: { kind: 'owner' } }), nameKey(gatewayKey(home), 'open-artifacts'), 'its name, not the secret')
  // dsh's own listeners would answer first: it knows neither the names nor the sockets.
  for (const name of ['webserver/request', 'webserver/authorize']) assert.equal(dsh.on(name).options?.prepend, true, name)
  for (const peer of [undefined, {}, { principal: { kind: 'viewer' } }]) assert.equal(dsh.given(peer), undefined)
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
  const css = readFileSync(new URL('../src/client/styles.css', import.meta.url), 'utf8'), theirs = readFileSync(new URL('../artifacts.css', import.meta.url), 'utf8')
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
