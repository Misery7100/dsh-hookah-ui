// Spec 0041: Open Artifacts through dsh's own port. A small server plays the artifact server.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, request } from 'node:http'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gateway, gatewayKey, nameKey, artifactsPort, artifactPorts, portList } from '../gateway.js'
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
  const asked = [], web = { registerUpgrade: route => upgrades.push(route) }
  let admission
  const start = (config) => {
    const on = []
    apply({ inject: (deps, run) => { if (deps[0] === 'webServer') run({ effect: f => f(), webServer: web }) }, on: (name, listener, options) => on.push({ name, listener, options }), get: name => name === 'profileContext' ? { home, dir } : name === 'webServer' ? web : undefined, bail: (...given) => { asked.push(given); return admission } }, config)
    return { hears: on.some(({ name }) => name === 'webserver/request'), on: name => on.find(row => row.name === name), given: (peer) => { const table = []; for (const { name, listener } of on) if (name === 'webserver/index-inject') listener(table, peer); return table.find(row => row.kind === 'global')?.value } }
  }
  assert.deepEqual([start().hears, start().given({ principal: { kind: 'owner' } })], [false, undefined])
  mkdirSync(join(dir, 'node_modules/dsh-open-artifacts'), { recursive: true })
  const dsh = start()
  assert.ok(dsh.hears)
  assert.deepEqual(dsh.given({ principal: { kind: 'owner' } }), { name: nameKey(gatewayKey(home), 'open-artifacts'), port: undefined }, 'its name, not the secret')
  // dsh's own listeners would answer first: it knows neither the names nor the sockets.
  for (const name of ['webserver/request', 'webserver/authorize']) assert.equal(dsh.on(name).options?.prepend, true, name)
  for (const peer of [undefined, {}, { principal: { kind: 'viewer' } }]) assert.equal(dsh.given(peer), undefined)
  // Under a web address: the owner's page is told the port, and dsh is asked who is signed in.
  const far = start({ artifactPorts: '8443-8462' })
  assert.equal(far.given({ principal: { kind: 'owner' } }).port, 8443)
  for (const [answer, passed] of [[undefined, false], [{ kind: 'deny', status: 401 }, false], [{ kind: 'allow' }, false], [{ kind: 'allow', peer: { principal: { kind: 'viewer' } } }, false], [{ kind: 'allow', peer: { principal: { kind: 'owner' } } }, true]]) {
    admission = answer
    const said = {}
    await far.on('webserver/request').listener({ method: 'GET', url: '/none', headers: { host: 'pc.example:8450', cookie: 'dsh-auth=x; hookah-ui-dsh-8443=pc.example' }, socket: 'its socket' }, { writeHead: (status) => { said.status = status }, end() {} }, assert.fail)
    assert.equal(said.status, passed ? 404 : 401, JSON.stringify(answer))
  }
  const [subject, event, sent, policy] = asked[0]
  assert.deepEqual([subject, event, policy, sent.transport, sent.headers], [web, 'webserver/authorize', 'required', 'http', { host: 'pc.example', cookie: 'dsh-auth=x; hookah-ui-dsh-8443=pc.example', 'user-agent': undefined }])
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

// ---- a dsh under a web address
const AT = port => `https://pc.example:${port}`, SIGNED = 'dsh-auth=good; hookah-ui-dsh-8443=pc.example'
/** A gateway with ports, before a server that answers as the artifact server does with its own port. */
const far = async (answer, range = { first: 8443, last: 8450 }) => {
  const said = [], at = [], theirs = createServer((req, res) => { said.push({ url: req.url, ...req.headers }); answer(req, res, at[0]) })
  theirs.on('upgrade', (req, socket) => { said.push({ url: req.url, ...req.headers }); socket.end('HTTP/1.1 101 x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n') })
  at[0] = await listen(theirs)
  const live = new Map(), list = portList(range), { request: handle, authorize } = gateway({ key: KEY, port: () => at[0], ports: { ...range, ...list }, live: (path, handler) => live.set(path, handler), signedIn: ({ host, cookie }) => /^pc\.example(?::80)?$/.test(host) && /dsh-auth=good/.test(cookie) })
  const dsh = createServer((req, res) => { void handle(req, res, async () => { const self = `http://127.0.0.1:${at[0]}`, text = JSON.stringify({ url: `${self}/a/art_1a`, title: `${self}/x` }); res.writeHead(200, { 'content-type': 'application/json', 'content-length': text.length }); res.write(text.slice(0, 9)); res.end(text.slice(9)) }) })
  dsh.on('upgrade', (req, socket, head) => { const handler = live.get(req.url.split('?')[0]); if (handler && authorize({ transport: 'upgrade', headers: req.headers, url: new URL(req.url, 'http://x') })) handler(req, socket, head); else socket.destroy() })
  at[1] = await listen(dsh)
  for (const server of [theirs, dsh]) { server.unref(); server.on('connection', it => it.unref()) }
  const get = (place, path, { method = 'GET', cookie = SIGNED, ...headers } = {}) => new Promise((done, failed) => { request({ host: '127.0.0.1', port: at[1], method, path, agent: false, headers: { host: typeof place === 'number' ? `pc.example:${place}` : place, 'x-forwarded-for': '100.64.0.9', 'tailscale-user-login': 'x', cookie, ...headers } }, (res) => { let text = ''; res.on('data', (part) => { text += part }).on('end', () => done({ status: res.statusCode, headers: res.headers, text })).on('error', failed) }).on('error', failed).end() })
  const socket = (place, path, headers) => new Promise((done, failed) => { request({ host: '127.0.0.1', port: at[1], path, agent: false, headers: { host: `pc.example:${place}`, origin: AT(place), cookie: SIGNED, connection: 'Upgrade', upgrade: 'websocket', ...headers } }).on('upgrade', (_, there) => { there.on('end', done).resume() }).on('error', failed).end() })
  return { get, socket, said, list, port: at[0], last: () => said.at(-1), close: () => { theirs.close(); dsh.close() } }
}

test('a range of ports, or none', () => {
  const said = [], read = given => artifactPorts(given, text => said.push(text))
  assert.deepEqual([read('8443-8462'), read(' 8443 - 8445 ')], [{ first: 8443, last: 8462 }, { first: 8443, last: 8445 }])
  assert.deepEqual([read(undefined), read(null), read('')], [undefined, undefined, undefined]); assert.equal(said.length, 0)
  for (const given of ['8443', 8443, '8443-8444', '8462-8443', '0-9', '65530-65540', '1-60000', ['8443-8462'].concat('x'), { first: 1 }, 'x']) assert.equal(read(given), undefined, String(given))
  assert.equal(said.length, 10); assert.match(said[0], /8443-8462, not "8443"/)
})

test('a name keeps its port, and gives it up only after a day unasked', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'ports-')), 'hookah-ui', 'ports.json'), range = { first: 10, last: 12 }, HOUR = 3600e3
  let clock = 1e12
  const read = () => portList(range, file, () => clock)
  let list = read()
  assert.deepEqual([list.portOf('open-artifacts'), list.nameOf(10), list.has('design.type')], [10, 'open-artifacts', undefined])
  assert.deepEqual([list.portOf('design.type'), list.portOf('art_1.frame'), list.portOf('design.type'), list.nameOf(12), list.all()], [11, 12, 11, 'art_1.frame', [11, 12]])
  assert.equal(list.portOf('art_2.frame'), undefined, 'all in use')
  assert.deepEqual([list.again(11), list.again(12)], [false, false])
  // The day goes on over restarts, and only for what is asked for.
  clock += 20 * HOUR; list = read(); assert.equal(list.portOf('art_2.frame'), undefined); list.touch(11)
  clock += 5 * HOUR; list = read(); assert.deepEqual([list.has('design.type'), list.has('art_1.frame')], [11, 12])
  assert.equal(list.portOf('art_2.frame'), 12, 'the one nobody asked for'); assert.deepEqual([list.portOf('art_1.frame'), list.nameOf(12), list.again(12), list.again(11)], [undefined, 'art_2.frame', true, false])
  assert.equal(read().again(12), true)
  const used = 1e12
  for (const text of ['{', '[1]', '{"design.type":null}', 'null']) { writeFileSync(file, text); const it = read(); assert.equal(it.portOf('docs.type'), 11, text); assert.equal(it.again(11), true, 'nobody knows who had it') }
  writeFileSync(file, JSON.stringify({ 'design.type': { port: 11, used }, 'docs.type': { port: 11, used }, evil: { port: 12, used }, 'x.type': { port: 99, used }, 'y.type': { port: 10, used }, 'z.type': { port: 12, used: 'x' }, 'open-artifacts': { port: 12, used } }))
  assert.deepEqual([read().nameOf(11), read().nameOf(12)], ['design.type', undefined])
})

test('the ports let in whom dsh knows, under the address dsh is open there', async () => {
  const it = await far((_, res) => { res.end('theirs') })
  for (const place of [8443, 8444, 8450]) for (const cookie of ['', 'dsh-auth=good', 'hookah-ui-dsh-8443=pc.example', 'dsh-auth=bad; hookah-ui-dsh-8443=pc.example', 'dsh-auth=good; hookah-ui-dsh-8443=evil.example', 'dsh-auth=good; hookah-ui-dsh-9000=pc.example']) {
    const { status, text } = await it.get(place, '/a/art_1a', { cookie }); assert.equal(status, 401, cookie); assert.doesNotMatch(text, /theirs/)
  }
  assert.equal(it.said.length, 0)
  assert.equal((await it.get(8444, '/')).status, 404, 'nobody has this port yet')
  const { status, headers } = await it.get('PC.example:8443', '/a/art_1a', { cookie: `hookah-ui-dsh-8443=shadow; ${SIGNED}` })
  assert.deepEqual([status, headers['x-frame-options']], [200, undefined])
  assert.deepEqual([it.last().host, it.last().cookie, it.last()['x-forwarded-for'], it.last()['tailscale-user-login']], [`127.0.0.1:${it.port}`, undefined, undefined, undefined])
  // Every address dsh knows the sign-in under may show them, whoever wrote it down; and asking keeps no port without it.
  assert.match((await it.get(8443, '/a/art_1a', { cookie: `hookah-ui-dsh-8443=pc.example:80; a=1; hookah-ui-dsh-8443=x; hookah-ui-dsh-8443=y; hookah-ui-dsh-8443=z; ${SIGNED}` })).text, /theirs/)
  assert.equal((await it.get(8443, '/sw.js', { 'service-worker': 'script' })).status, 403)
  for (const near of ['localhost:8450', '127.0.0.1:8450', 'dsh.localhost:8450']) assert.match((await it.get(near, '/', { cookie: '' })).text, /"url"/, near)
  assert.match((await it.get(8451, '/')).text, /"url"/, 'beyond the range it is dsh\'s'); assert.match((await it.get('pc.example', '/')).text, /"url"/)
  it.close()
})

test('every name has a port of its own there', async () => {
  const it = await far((req, res, port) => {
    const json = it => { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': `http://127.0.0.1:${port}`, 'content-security-policy': `connect-src ws://127.0.0.1:${port}; frame-src http://*.frame.localhost:${port}` }); res.end(JSON.stringify(it)) }
    if (req.url === '/api/open-artifacts.artifacts.boot?id=own') return json({ pageUrl: `http://t-0a.type.localhost:${port}/f/tok/` })
    if (req.url === '/redirect') { res.writeHead(302, { location: `/_f/1/?http://x0.type.localhost:${port}&http://x1.type.localhost:${port}`, link: `<http://design.type.localhost:${port}/>` }); return res.end() }
    if (req.url.startsWith('/api/open-artifacts.artifacts.boot')) return json({ page: `http://design.type.localhost:${port}/design/9f/?shell=http%3A%2F%2F127.0.0.1%3A${port}`, origins: [`http://x2.type.localhost:${port}`], page_url: `http://x3.type.localhost:${port}/`, ws: `ws://127.0.0.1:${port}`, title: `http://docs.type.localhost:${port}/x` })
    if (req.url === '/f/tok/api/frame/session') return json({ id: 'art_1a', contentOrigin: `http://art_1a.frame.localhost:${port}` })
    if (/\/(page|_f\/1)\/(\?.*)?$/.test(req.url)) { res.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "default-src 'self'" }); return res.end('<html><head></head></html>') }
    res.end(req.headers.host)
  })
  const at = `:${it.port}`
  const boot = await it.get(8443, '/api/open-artifacts.artifacts.boot?id=art_1a', { origin: AT(8443), referer: `${AT(8443)}/a/art_1a` })
  assert.deepEqual(JSON.parse(boot.text), { page: `${AT(8444)}/design/9f/?shell=${encodeURIComponent(AT(8443))}`, origins: [`http://x2.type.localhost${at}`], page_url: `http://x3.type.localhost${at}/`, ws: 'wss://pc.example:8443', title: `http://docs.type.localhost${at}/x` })
  assert.deepEqual([boot.headers['access-control-allow-origin'], boot.headers['content-security-policy']], [AT(8443), 'connect-src wss://pc.example:8443; frame-src https://pc.example:*'])
  assert.deepEqual([it.last().origin, it.last().referer], [`http://127.0.0.1${at}`, `http://127.0.0.1${at}/a/art_1a`])
  assert.deepEqual(JSON.parse((await it.get(8443, '/api/open-artifacts.artifacts.boot?id=own')).text), { pageUrl: `${AT(8445)}/f/tok/` })
  assert.deepEqual([(await it.get(8444, '/any/path')).text, (await it.get(8445, '/any/path')).text], [`design.type.localhost${at}`, `t-0a.type.localhost${at}`])

  // Only where the server says that a page is about to be loaded does a name get a port.
  const { headers: moved } = await it.get(8444, '/redirect')
  assert.deepEqual([moved.location, moved.link], [`/_f/1/?http://x0.type.localhost${at}&http://x1.type.localhost${at}`, `<${AT(8444)}/>`]); assert.deepEqual(it.list.all(), [8444, 8445])

  // The server's page asks an editor across origins: with the cookie, and before that without one.
  const asked = await it.get(8444, '/x', { origin: AT(8443), 'sec-fetch-site': 'same-site' })
  assert.deepEqual([it.last().origin, it.last()['sec-fetch-site']], [`http://127.0.0.1${at}`, 'cross-site'], 'as it is between its own names'); assert.equal(asked.status, 200)
  assert.equal((await it.get(8445, '/f/tok/api/frame/session', { origin: AT(8443) })).headers['access-control-allow-credentials'], 'true')
  assert.equal((await it.get(8444, '/x', { method: 'OPTIONS', cookie: '', origin: AT(8443) })).status, 200)
  for (const headers of [{ method: 'OPTIONS', origin: AT(8446) }, { method: 'OPTIONS' }, { origin: AT(8443) }]) assert.equal((await it.get(8444, '/x', { cookie: '', ...headers })).status, 401)

  // What an artifact is made of has a port for itself: nothing else is of its origin, and it is nobody else to the server.
  assert.equal((await it.get(8446, '/_blob/x')).text, `art_1a.frame.localhost${at}`)
  await it.get(8443, '/x', { method: 'POST', origin: AT(8446) }); assert.equal(it.last().origin, `http://art_1a.frame.localhost${at}`)
  await it.get(8443, '/x', { method: 'POST', origin: 'https://pc.example' }); assert.equal(it.last().origin, 'https://pc.example', 'dsh\'s own page is a stranger too')
  await it.get(8443, '/x', { method: 'POST', origin: 'https://evil.example:8443' }); assert.equal(it.last().origin, 'https://evil.example:8443')

  // Who may show them.
  const dshs = 'https://pc.example', all = [8444, 8445, 8446].map(AT).join(' ')
  const shown = async (place, path) => { const { headers } = await it.get(place, path); return [headers['content-security-policy'], headers['cross-origin-opener-policy']] }
  assert.deepEqual(await shown(8443, '/page/'), ["default-src 'self', frame-ancestors 'self' https://pc.example", 'same-origin-allow-popups'])
  for (const [place, path] of [[8444, '/page/'], [8446, '/_f/1/']]) assert.deepEqual(await shown(place, path), [`default-src 'self', frame-ancestors 'self' ${dshs} ${AT(8443)} ${all}`, 'same-origin-allow-popups'])
  assert.equal((await shown(8443, '/a/x/page/?open_artifacts_embed=1'))[0], `default-src 'self', frame-ancestors 'self' ${dshs} ${all}`, 'a live card in another artifact')
  assert.equal((await it.get(8443, '/page/', { cookie: `hookah-ui-dsh-8443=pc.example:80; ${SIGNED}` })).headers['content-security-policy'], "default-src 'self', frame-ancestors 'self' https://pc.example:80 https://pc.example")
  assert.equal((await it.get(8446, '/_f/1/')).headers['clear-site-data'], undefined)

  // No port free: the server's own page says so, instead of the server's 'Not found'.
  for (const path of ['/_f/1/', '/sheets/9f/', '/f/tok/']) { const { status, text } = await it.get(8443, path); assert.equal(status, 503, path); assert.match(text, /artifactPorts/) }
  for (const path of ['/', '/a/art_1a/', '/api/open-artifacts.events', '/_open-artifacts/shell/assets/x.js']) assert.equal((await it.get(8443, path)).status, 200, path)

  await assert.rejects(it.socket(8445, '/f/tok/api/frame/events', { cookie: '' })); await assert.rejects(it.socket(8445, '/f/tok/api/frame/events', { origin: AT(8446) }))
  await it.socket(8445, '/f/tok/api/frame/events'); assert.deepEqual([it.last().host, it.last().origin], [`t-0a.type.localhost${at}`, `http://t-0a.type.localhost${at}`])
  it.close()
})

test('dsh itself is not shown in another page, and tells where an artifact is from there', async () => {
  const it = await far((_, res) => { res.end() })
  const { headers, text } = await it.get('pc.example', '/')
  assert.equal(headers['x-frame-options'], 'SAMEORIGIN'); assert.match(text, /"url":"http:\/\/127/)
  const open = '/api/open-artifacts.artifacts.open?id=art_1a'
  assert.deepEqual(JSON.parse((await it.get('pc.example', open, { method: 'POST' })).text), { url: `${AT(8443)}/a/art_1a`, title: `http://127.0.0.1:${it.port}/x` })
  for (const near of ['localhost:3181', '127.0.0.1:3181', 'dsh.localhost:3181']) assert.match((await it.get(near, open, { method: 'POST' })).text, /"url":"http:\/\/127/)
  assert.equal(it.said.length, 0)
  it.close()
})

test('an answer nobody can send ends itself, not dsh', async () => {
  // The headers of an answer are sent from inside a callback: what fails there would be nobody's to catch.
  const it = await far((_, res) => { res.end('x') }), { request: handle } = gateway({ key: KEY, port: () => it.port })
  const broken = createServer((req, res) => { res.writeHead = () => { throw new Error('no') }; void handle(req, res, assert.fail) }); broken.unref()
  const at = await listen(broken)
  await assert.rejects(new Promise((done, failed) => { request({ host: '127.0.0.1', port: at, path: '/', agent: false, headers: { host: `${page}:${at}` } }, done).on('error', failed).end() }))
  broken.close(); it.close()
})

test('a port that another had before is cleared in the browser at every page', async () => {
  const it = await far((_, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<p>') })
  const list = portList({ first: 8443, last: 8450 }, join(tmpdir(), 'none', 'x')), { request: handle } = gateway({ key: KEY, port: () => it.port, signedIn: () => true, ports: { first: 8443, last: 8450, ...list, again: port => port === 8444 } })
  list.portOf('design.type'); list.portOf('docs.type')
  const server = createServer((req, res) => { void handle(req, res, assert.fail) }); server.unref()
  const at = await listen(server), ask = port => new Promise((done) => { request({ host: '127.0.0.1', port: at, path: '/x/', agent: false, headers: { host: `pc.example:${port}`, cookie: SIGNED } }, res => { res.resume(); done(res.headers['clear-site-data']) }).end() })
  assert.deepEqual([await ask(8444), await ask(8445)], ['"storage"', undefined])
  server.close(); it.close()
})
