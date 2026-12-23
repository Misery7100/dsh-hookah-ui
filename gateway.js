/**
 * Host face of spec 0041: dsh's own port as the one way in to the pages of the plugin dsh-open-artifacts, whose server
 * listens on another port of this computer. A browser reaches them under names below `localhost`, on the port it has for
 * dsh, so a forwarded dsh needs no second one, and an artifact never shares dsh's origin.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { linkSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** What our names stand for: the server's pages, `<label>.type` for its editors, `<id>.frame` for what an artifact is made of. */
const PART = '(open-artifacts|[a-z0-9-]+\\.type|art_[0-9a-z]+\\.frame)'
const NAME = new RegExp(`^${PART}\\.([0-9a-f]{32})\\.localhost(:\\d{1,5})?$`)
/** The answers of the server that name its addresses; all others pass byte for byte. */
const NAMING = /^\/api\/open-artifacts\.(?:artifact|artifacts|artifacts\.boot|embed)$|^\/f\/[^/]+\/api\/frame\/session$/
/** Its library and an artifact's page; an editor's page, `/<kind>/<id>/`. */
const PAGE = /^\/(?:a\/[^/]+\/?|[^/]+\/[^/]+\/)?$/
/** Before a person's page the server puts one script of its own, which names the page around it. */
const PREAMBLE = /<script>window\.__FRAME_PREAMBLE=[^]*?<\/script>/
/** The page around such a page takes this computer's plain names only. */
const LOCAL_ORIGIN = String.raw`/^http:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/`
/** An address that is a whole JSON string, unless it is something a person wrote. */
const ADDRESS = /("(?:title|text|prompt|name|note|label|description|request|startRequest)"\s*:\s*)?(?<!\\)"((?:https?|wss?):\/\/[^"\\\s]*)"/g
const COLOURS = `<style>${readFileSync(new URL('./artifacts.css', import.meta.url), 'utf8')}</style>`
const LIMIT = 16 * 1024 * 1024

/**
 * The secret behind our names, made once: the pages keep small things in the browser by name.
 * @param {string} home - dsh's home folder.
 * @returns {string} 32 hex digits. They stay here; see {@link nameKey}.
 */
export function gatewayKey(home) {
  const dir = join(home, 'hookah-ui'), file = join(dir, 'gateway-key'), key = randomBytes(16).toString('hex')
  const kept = () => { try { return /^[0-9a-f]{32}$/.exec(readFileSync(file, 'utf8').trim())?.[0] } catch { return undefined } }
  const had = kept()
  if (had !== undefined) return had
  // Written whole beside it, then put in its place: another dsh may do the same at this moment, and the first one counts.
  const mine = `${file}.${key.slice(0, 8)}`
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    writeFileSync(mine, `${key}\n`, { mode: 0o600 })
    try { linkSync(mine, file) } catch { if (kept() === undefined) renameSync(mine, file) }
    rmSync(mine, { force: true })
  } catch { /* It cannot be kept: it holds for this run. */ }
  return kept() ?? key
}

/**
 * The key in one name. Each name has its own: a page inside an artifact reads its own address, and browsers count each
 * name as a site of its own. It is no sign-in: the server tells some of these pages the name of the page around them, so
 * what keeps strangers out is that a request has to come here itself, see `direct`.
 * @param {string} key - the secret.
 * @param {string} name - `open-artifacts`, `<label>.type` or `<id>.frame`.
 * @returns {string} 32 hex digits.
 */
export const nameKey = (key, name) => createHmac('sha256', key).update(name).digest('hex').slice(0, 32)

/** The port the artifact server has now, from its own file; undefined while none runs. */
export function artifactsPort(env = process.env, user = homedir()) {
  const old = join(user, '.agents', 'open-artifact')
  const isOld = () => { try { return lstatSync(old).isDirectory() } catch { return false } }
  const named = env.OPEN_ARTIFACTS_HOME || env.OPEN_ARTIFACT_HOME
  const home = named?.replace(/^~(?=\/|$)/, () => user) ?? (isOld() ? old : join(user, '.agents', 'open-artifacts'))
  try {
    const { port, pid } = JSON.parse(readFileSync(join(home, 'daemon.json'), 'utf8'))
    // One that was killed leaves its file behind, and anyone may have its port by now.
    process.kill(pid, 0)
    return Number.isInteger(port) && port > 0 && port < 65536 ? port : undefined
  } catch { return undefined }
}

/**
 * Whether a request came here itself: on this computer or through its owner's tunnel, not by way of a web proxy such as
 * `tailscale serve`, which hands on any name a stranger sends. A port that is handed on as plain TCP does not show here.
 */
const direct = ({ headers, socket }) => !Object.keys(headers).some(header => /^(?:x-forwarded-|x-real-ip$|forwarded$|via$|tailscale-)/.test(header))
  && (socket?.remoteAddress === undefined || /^(?:127\.|::1$|::ffff:127\.)/.test(socket.remoteAddress))

/**
 * Passes requests under our names on to the artifact server.
 * @param {{ key: string, port?: () => number | undefined, live?: (path: string, handler: Function) => void }} options - the
 *   secret, where the server is, and how a WebSocket is asked for: dsh closes those of a path it was not told of.
 * @returns {{ request: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => Promise<void>) => Promise<void>, authorize: (request: object) => { kind: 'allow' } | undefined }}
 *   listeners of dsh's `webserver/request` and `webserver/authorize`.
 */
export function gateway({ key, port = artifactsPort, live = () => {} }) {
  const ourName = name => `${name}.${nameKey(key, name)}.localhost`
  const itsName = name => name === 'open-artifacts' ? '127.0.0.1' : `${name}.localhost`
  const own = (name, given) => timingSafeEqual(Buffer.from(given), Buffer.from(nameKey(key, name)))

  /** What a request asks the artifact server, and how its addresses are turned into ours; undefined when it is dsh's. */
  const through = (req) => {
    const [, name, given, at = ''] = NAME.exec(req.headers.host ?? '') ?? []
    if (name === undefined || !own(name, given) || !direct(req)) return undefined
    const theirs = text => text.replace(new RegExp(`//${PART}\\.([0-9a-f]{32})\\.localhost(?![\\w.-])`, 'g'), (all, other, its) => own(other, its) ? `//${itsName(other)}` : all)
    const addresses = new RegExp(`(//|%2F%2F)(127\\.0\\.0\\.1|localhost|[a-z0-9-]+\\.type\\.localhost|art_[0-9a-z]+\\.frame\\.localhost|\\*\\.frame\\.localhost)(${at && `${at}|%3A${at.slice(1)}`})(?!%3A|[\\w.:-])`, 'g')
    const ours = text => text.replace(addresses, (_, slashes, host, its) =>
      slashes + (host.startsWith('*') ? '*.localhost' : ourName(/^(?:127|localhost)/.test(host) ? 'open-artifacts' : host.replace(/\.localhost$/, ''))) + its)
    const headers = { ...req.headers, host: `${itsName(name)}${at}` }
    // dsh's sign-in is not the artifact server's business; its text comes unpacked, to be read here.
    for (const header of ['cookie', 'authorization', 'accept-encoding', 'connection']) delete headers[header]
    for (const header of ['origin', 'referer']) if (headers[header]) headers[header] = theirs(headers[header])
    return { name, ours, options: { host: '127.0.0.1', method: req.method, path: req.url, headers, agent: false } }
  }

  /** The WebSocket of a page that has no other way to hear of changes. */
  const upgrade = (req, socket, head) => {
    const it = through(req), to = port()
    if (it === undefined || to === undefined) { socket.destroy(); return }
    const up = request({ ...it.options, port: to, headers: { ...it.options.headers, connection: 'Upgrade' } })
    up.on('upgrade', (answer, there, first) => {
      const lines = [`HTTP/1.1 101 ${answer.statusMessage}`]
      for (let i = 0; i < answer.rawHeaders.length; i += 2) lines.push(`${answer.rawHeaders[i]}: ${answer.rawHeaders[i + 1]}`)
      socket.write(`${lines.join('\r\n')}\r\n\r\n`)
      if (first.length > 0) socket.write(first)
      if (head.length > 0) there.write(head)
      there.on('error', () => socket.destroy()).on('close', () => socket.destroy()).pipe(socket)
      socket.on('error', () => there.destroy()).on('close', () => there.destroy()).pipe(there)
    }).on('response', () => socket.destroy()).on('error', () => socket.destroy()).end()
    socket.on('close', () => up.destroy())
  }
  const announced = new Set()
  /**
   * The page of an artifact's own HTML, `/f/<id>/`, hears of changes over a WebSocket only; dsh has to know its path first.
   * ponytail: after a restart of dsh one that is still open is not heard until it is loaded again.
   */
  const announce = (page) => {
    const path = `${page}api/frame/events`
    if (page === undefined || announced.has(path)) return
    // The plugin may be on its way out while an answer still comes in.
    try { live(path, upgrade); announced.add(path) } catch { /* it works without, only not live */ }
  }

  // dsh lets a WebSocket in by the name localhost alone, against sites that pose as this computer. Ours has the key, which
  // no such site knows, and has to come from the page itself. Whatever else is asked stays dsh's to decide.
  const authorize = ({ transport, headers, url }) =>
    transport === 'upgrade' && announced.has(url.pathname) && through({ headers }) !== undefined && headers.origin === `http://${headers.host}`
      ? { kind: 'allow' } : undefined

  /** How an answer is changed: a list of what is, so that everything a person or an agent made passes as it is. */
  const change = ({ name, ours }, path, type) => {
    const named = text => text.replace(ADDRESS, (all, written, address) => written === undefined ? `"${ours(address)}"` : all)
    const html = type.startsWith('text/html')
    if (name.endsWith('.frame')) return html ? text => text.replace(PREAMBLE, named) : undefined
    if (NAMING.test(path)) return named
    if (/^\/f\/[^/]+\/shell\.js$/.test(path)) return text => text.replace(LOCAL_ORIGIN, () => String.raw`/^http:\/\/(?:(?:127\.0\.0\.1|localhost|\[::1\]):\d{1,5}|${ourName('open-artifacts').replaceAll('.', '\\.')}(?::\d{1,5})?)$/`)
    // An editor opened by itself, in a tab of the browser, names its inner page in its HTML.
    return html && PAGE.test(path) ? text => named(text).replace(/<\/head>/i, () => `${COLOURS}</head>`) : undefined
  }

  const pass = (req, res, next) => {
    const it = through(req)
    if (it === undefined) return next()
    return new Promise((done) => {
      const gone = () => {
        // Half an answer is no answer; what is cut off has to look cut off.
        if (res.headersSent || res.destroyed) { res.destroy(); done(); return }
        res.writeHead(502, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end('<!doctype html><meta name="color-scheme" content="light dark"><p style="font:14px system-ui;margin:24px">Open Artifacts does not answer on the computer dsh runs on.')
        done()
      }
      const to = port()
      if (to === undefined) { gone(); return }
      const up = request({ ...it.options, port: to }, (answer) => {
        const given = Object.fromEntries(Object.entries(answer.headers).filter(([header]) => !/^(connection|keep-alive|transfer-encoding)$/.test(header))
          .map(([header, value]) => [header, Array.isArray(value) ? value.map(it.ours) : it.ours(value)]))
        const [path] = req.url.split('?')
        if (it.name.endsWith('.type') && answer.statusCode === 200) announce(/^\/f\/[^/]+\//.exec(path)?.[0])
        const changed = req.method === 'HEAD' || answer.statusCode !== 200 ? undefined : change(it, path, answer.headers['content-type'] ?? '')
        res.once('close', done)
        answer.on('error', () => { res.destroy() })
        if (changed === undefined) {
          res.writeHead(answer.statusCode, given)
          answer.pipe(res)
          return
        }
        // Read as bytes: only ASCII is replaced, and the rest may have any encoding. Of an artifact's own page only the
        // start is read, up to the end of the server's script; and nothing is held without end.
        const start = it.name.endsWith('.frame')
        let parts = []
        const send = (whole) => {
          answer.off('data', take).off('end', all)
          const sent = Buffer.concat(parts).toString('latin1'), text = whole || start ? changed(sent) : sent
          parts = []
          if (text !== sent) for (const header of ['content-length', 'etag', 'last-modified']) delete given[header]
          res.writeHead(answer.statusCode, given)
          if (whole) { res.end(text, 'latin1'); return }
          res.write(text, 'latin1')
          answer.pipe(res)
        }
        let size = 0
        const take = (part) => {
          parts.push(part)
          size += part.length
          if (size > LIMIT || (start && (size > 1024 * 1024 || PREAMBLE.test(Buffer.concat(parts).toString('latin1'))))) send(false)
        }
        const all = () => { send(true) }
        answer.on('data', take).on('end', all)
      })
      up.on('error', gone)
      res.on('close', () => { if (!res.writableFinished) up.destroy() })
      req.pipe(up)
    })
  }
  return { request: pass, authorize }
}
