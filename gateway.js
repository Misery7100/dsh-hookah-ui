/**
 * Host face of spec 0041: dsh's own port as the one way in to the pages of the plugin dsh-open-artifacts, whose server
 * listens on another port of this computer. A browser reaches them under names below `localhost`, on the port it has for
 * dsh, so a forwarded dsh needs no second one, and an artifact never shares dsh's origin. A dsh that is open under a web
 * address has no names below it; there each name has a port of its own that leads to dsh's (`artifactPorts`).
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, linkSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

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
/** An address that is a whole JSON string, with the field it is in. */
const ADDRESS = /(?:"(\w+)"\s*:\s*)?(?<!\\)"((?:https?|wss?):\/\/[^"\\\s]*)"/g
/** Fields for what a person wrote. */
const WRITTEN = /^(?:title|text|prompt|name|note|label|description|request|startRequest)$/
/** Fields only the server fills, with the address of a page that is about to be loaded. */
const OWN = /^(?:page|pageUrl|contentOrigin|shellOrigin)$/
const COLOURS = `<style>${readFileSync(new URL('./artifacts.css', import.meta.url), 'utf8')}</style>`
const LIMIT = 16 * 1024 * 1024
const DAY = 24 * 60 * 60 * 1000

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

/**
 * The ports for a dsh that is open under a web address.
 * @param {unknown} given - the plugin's config `artifactPorts`, such as '8443-8462'.
 * @param {(text: string) => void} warn - told when it is of no use.
 * @returns {{ first: number, last: number } | undefined} the range.
 */
export function artifactPorts(given, warn = () => {}) {
  if (given === undefined || given === null || given === '') return undefined
  const [first, last] = (/^\s*(\d{1,5})\s*-\s*(\d{1,5})\s*$/.exec(String(given)) ?? []).slice(1).map(Number)
  if (first > 0 && last < 65536 && last - first >= 2 && last - first < 1000) return { first, last }
  warn(`dsh-hookah-ui: artifactPorts is a range of at least three ports, for example 8443-8462, not ${JSON.stringify(given)}. Artifacts stay closed outside this computer.`)
  return undefined
}

/**
 * Which port stands for which of the server's names. The first is for its own pages. Every other name gets one when its
 * page is about to be loaded and keeps it, also over a restart: what a page may touch goes by its address. A port changes
 * hands only when all are taken and its name was not asked for in a day; what the last one left in a browser is then
 * cleared whenever a page is loaded from it.
 * @param {{ first: number, last: number }} range - see {@link artifactPorts}.
 * @param {string} [file] - where the list is kept; without one it holds for this run.
 */
export function portList({ first, last }, file, now = Date.now) {
  /** By name: its port, when it was last asked for, and whether another had the port before. */
  const list = new Map()
  let told = false, saved = 0
  // A list that is there and cannot be read: whoever had the ports, it is not known.
  let lost = file !== undefined && existsSync(file)
  try {
    let whole = true
    for (const [name, { port, used, again }] of Object.entries(JSON.parse(readFileSync(file, 'utf8')))) {
      const taken = [...list.values()].some(it => it.port === port)
      if (new RegExp(`^${PART}$`).test(name) && name !== 'open-artifacts' && port > first && port <= last && Number.isInteger(port) && Number.isFinite(used) && !taken) list.set(name, { port, used: Math.min(used, now()), again: again === true })
      else whole = false
    }
    if (whole) lost = false
  } catch { /* none yet, or lost */ }
  const keep = () => {
    if (file === undefined) return
    saved = now()
    try {
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
      writeFileSync(`${file}.new`, JSON.stringify(Object.fromEntries(list)), { mode: 0o600 })
      renameSync(`${file}.new`, file)
    } catch { /* it holds for this run */ }
  }
  const at = port => [...list].find(([, it]) => it.port === port)
  return {
    /** The name a port stands for. */
    nameOf: port => port === first ? 'open-artifacts' : at(port)?.[0],
    /** The port of a name, if it has one. */
    has: name => name === 'open-artifacts' ? first : list.get(name)?.port,
    /** All ports that stand for a name, but the first. */
    all: () => [...list.values()].map(it => it.port),
    /** Whether something of another name may be left in a browser. */
    again: port => at(port)?.[1].again === true,
    /** Someone signed in asked for it. */
    touch(port) {
      const it = at(port)?.[1]
      if (it !== undefined) it.used = now()
      if (now() - saved > DAY / 24) keep()
    },
    /** The port of a name, a new one if it has none; undefined when none is free. */
    portOf(name) {
      if (name === 'open-artifacts') return first
      if (!list.has(name)) {
        const taken = new Set([...list.values()].map(it => it.port))
        let port = first + 1, again = lost
        while (taken.has(port)) port++
        if (port > last) {
          const [oldest, it] = [...list].reduce((a, b) => b[1].used < a[1].used ? b : a)
          if (now() - it.used < DAY) {
            if (!told) console.warn(`dsh-hookah-ui: all artifactPorts (${first}-${last}) are in use, so ${name} cannot be shown outside this computer. Widen the range, or wait a day for one to get free.`)
            told = true
            return undefined
          }
          port = it.port
          again = true
          list.delete(oldest)
        }
        list.set(name, { port, used: now(), again })
        keep()
      }
      return list.get(name).port
    },
  }
}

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

const NOTE = text => `<!doctype html><meta name="color-scheme" content="light dark"><p style="font:14px system-ui;margin:24px">${text}`

/**
 * Whether a request came here itself: on this computer or through its owner's tunnel, not by way of a web proxy such as
 * `tailscale serve`, which hands on any name a stranger sends. A port that is handed on as plain TCP does not show here.
 */
const direct = ({ headers, socket }) => !Object.keys(headers).some(header => /^(?:x-forwarded-|x-real-ip$|forwarded$|via$|tailscale-)/.test(header))
  && (socket?.remoteAddress === undefined || /^(?:127\.|::1$|::ffff:127\.)/.test(socket.remoteAddress))

/** The address of a request without what follows it; '' for what is none. */
const pathOf = (url) => { try { return new URL(url, 'http://x').pathname } catch { return '' } }
/** The addresses in a JSON text changed, but not what a person wrote. */
const readdress = (text, change) => text.replace(ADDRESS, (all, field, address) => WRITTEN.test(field) ? all : `${all.slice(0, -address.length - 1)}${change(address, field)}"`)
/** Change the text of an answer that somebody else gives: it is held back until it is whole. */
const reword = (res, change) => {
  const { writeHead, write, end } = res, parts = []
  let head = []
  const add = (part) => { if (part !== undefined && part !== null && typeof part !== 'function') parts.push(Buffer.from(part)) }
  res.writeHead = (...given) => { head = given; return res }
  res.write = (part, ...rest) => { add(part); rest.findLast(it => typeof it === 'function')?.(); return true }
  res.end = (part, ...rest) => {
    add(part)
    Object.assign(res, { writeHead, write, end })
    if (head.length > 0) res.writeHead(...head.map(it => typeof it === 'object' && !Array.isArray(it) ? Object.fromEntries(Object.entries(it).filter(([name]) => name.toLowerCase() !== 'content-length')) : it))
    else res.removeHeader('content-length')
    return res.end(change(Buffer.concat(parts).toString()), ...rest.filter(it => typeof it === 'function'))
  }
}
/**
 * Passes requests under our names on to the artifact server.
 * @param {{ key: string, port?: () => number | undefined, live?: (path: string, handler: Function) => void, ports?: ReturnType<typeof portList> & { first: number, last: number }, signedIn?: (headers: object, socket: object) => boolean }} options -
 *   the secret; where the server is; how a WebSocket is asked for, since dsh closes those of a path it was not told of; and
 *   for a dsh under a web address the ports, and dsh's own word on whether a request with these headers is its owner's.
 * @returns {{ request: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => Promise<void>) => Promise<void>, authorize: (request: object) => { kind: 'allow' } | undefined }}
 *   listeners of dsh's `webserver/request` and `webserver/authorize`.
 */
export function gateway({ key, port = artifactsPort, live = () => {}, ports, signedIn = () => false }) {
  const itsName = name => name === 'open-artifacts' ? '127.0.0.1' : `${name}.localhost`

  /** The server's addresses in a text, each turned into the origin that stands for it. */
  const turn = (text, at, origin) => text.replace(new RegExp(`(http|ws)(://|%3A%2F%2F)(127\\.0\\.0\\.1|localhost|[a-z0-9-]+\\.type\\.localhost|art_[0-9a-z]+\\.frame\\.localhost|\\*\\.frame\\.localhost)(?:${at && `${at}|%3A${at.slice(1)}`})(?!%3A|[\\w.:-])`, 'g'), (all, scheme, slashes, host) => {
    const ours = origin(/^(?:127|localhost)/.test(host) ? 'open-artifacts' : host.replace(/\.localhost$/, ''))?.replace(/^http/, scheme)
    return ours === undefined ? all : slashes === '://' ? ours : encodeURIComponent(ours)
  })

  /** Under a name below localhost: the name is in the host, with a key of its own. */
  const near = (req) => {
    const [, name, given, at = ''] = NAME.exec(req.headers.host ?? '') ?? []
    const own = (other, its) => timingSafeEqual(Buffer.from(its), Buffer.from(nameKey(key, other)))
    if (name === undefined || !own(name, given) || !direct(req)) return undefined
    return {
      name, host: `${itsName(name)}${at}`, self: `http://${req.headers.host}`,
      ours: text => turn(text, at, other => `http://${other.startsWith('*') ? '*' : `${other}.${nameKey(key, other)}`}.localhost${at}`),
      theirs: text => text.replace(new RegExp(`//${PART}\\.([0-9a-f]{32})\\.localhost(?![\\w.-])`, 'g'), (all, other, its) => own(other, its) ? `//${itsName(other)}` : all),
    }
  }

  /**
   * The origin that stands for a name under a web address, where it has a port. Where the server says that its page is
   * about to be loaded it gets one, and when none is free the server's own page, which then says so.
   */
  const farOrigin = (hostname, field) => (name) => {
    const its = name.startsWith('*') ? '*' : OWN.test(field) ? ports.portOf(name) ?? ports.first : ports.has(name)
    return its === undefined ? undefined : `https://${hostname}:${its}`
  }
  const isNear = hostname => /^127\.|(?:^|\.)localhost$/.test(hostname)
  /** Under a web address: the name is told by the port. A browser sends dsh's cookie to every port of its host, so dsh is asked. */
  const far = (req) => {
    const [, hostname, its] = /^([\w.-]+):(\d{1,5})$/.exec((req.headers.host ?? '').toLowerCase()) ?? []
    if (ports === undefined || !(its >= ports.first && its <= ports.last) || isNear(hostname)) return undefined
    const name = ports.nameOf(Number(its)), at = `:${port()}`, self = `https://${hostname}:${its}`
    // dsh's page says under which address it is open. A script of an artifact can say so too; what counts is only where
    // dsh knows the sign-in, and every such address does.
    const told = [...(req.headers.cookie ?? '').matchAll(new RegExp(`(?:^|;\\s*)hookah-ui-dsh-${ports.first}=([\\w.:-]*)`, 'g'))].map(([, host]) => host)
    const dsh = [...new Set(told)].filter(host => host.replace(/:\d+$/, '') === hostname && signedIn({ host, cookie: req.headers.cookie, 'user-agent': req.headers['user-agent'] }, req.socket))
    // A preflight comes without a cookie. It asks for nothing, and only the server's own page has one to make.
    const preflight = req.method === 'OPTIONS' && req.headers.upgrade === undefined && req.headers.origin === `https://${hostname}:${ports.first}`
    if (dsh.length === 0 && !preflight) return { status: 401 }
    // One worker would stand between a port and everything that is ever shown on it.
    if (req.headers['service-worker'] !== undefined) return { status: 403 }
    ports.touch(Number(its))
    if (name === undefined) return { status: 404 }
    // What no port was free for is asked here, where the server does not know it.
    if (name === 'open-artifacts' && /^\/(?:_f\/|(?!a\/|api\/)[a-z0-9-]+\/[^/]+\/)/.test(pathOf(req.url))) return { status: 503 }
    // Who may show them: dsh, the server's page its editors, and those what they are made of. An artifact that another one
    // holds as a live card is asked for as such, and may be shown there, as on this computer.
    const first = name === 'open-artifacts', card = /[?&]open_artifacts_(?:embed|card)=/.test(req.url)
    const around = [...dsh.map(host => `https://${host}`), ...first ? [] : [`https://${hostname}:${ports.first}`], ...first && !card ? [] : ports.all().map(other => `https://${hostname}:${other}`)]
    return {
      name, host: `${itsName(name)}${at}`, self, far: true,
      ours: (text, field) => turn(text, at, farOrigin(hostname, field)),
      theirs: (text) => {
        const [, from, rest] = new RegExp(`^https://${hostname.replaceAll('.', '\\.')}:(\\d+)(/.*)?$`).exec(text) ?? []
        const other = from >= ports.first && from <= ports.last ? ports.nameOf(Number(from)) : undefined
        return other === undefined ? text : `http://${itsName(other)}${at}${rest ?? ''}`
      },
      // These are of one site, and dsh with them: nobody else may show the server's pages, or keep hold of a window of theirs.
      guard: { 'content-security-policy': `frame-ancestors 'self' ${around.join(' ')}`, 'cross-origin-opener-policy': 'same-origin-allow-popups', ...ports.again(Number(its)) && { 'clear-site-data': '"storage"' } },
    }
  }

  /** What a request asks the artifact server, or how it is answered here (`status`); undefined when it is dsh's. */
  const through = (req) => {
    const it = near(req) ?? far(req)
    if (it === undefined || it.status !== undefined) return it
    const headers = { ...req.headers, host: it.host }
    // Its own names are no neighbours of each other, and it goes by that.
    if (it.far && headers['sec-fetch-site'] === 'same-site') headers['sec-fetch-site'] = 'cross-site'
    // dsh's sign-in is not the artifact server's business; its text comes unpacked, to be read here.
    for (const header of ['cookie', 'authorization', 'accept-encoding', 'connection']) delete headers[header]
    for (const header of Object.keys(headers)) if (/^(?:x-forwarded-|tailscale-)/.test(header)) delete headers[header]
    for (const header of ['origin', 'referer']) if (headers[header]) headers[header] = it.theirs(headers[header])
    return { ...it, options: { host: '127.0.0.1', method: req.method, path: req.url, headers, agent: false } }
  }

  /** The WebSocket of a page that has no other way to hear of changes. */
  const upgrade = (req, socket, head) => {
    const it = through(req), to = port()
    if (it?.options === undefined || to === undefined) { socket.destroy(); return }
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
  const authorize = ({ transport, headers, url }) => {
    const it = transport === 'upgrade' && announced.has(url.pathname) ? through({ headers, url: url.pathname }) : undefined
    return it?.options !== undefined && headers.origin === it.self ? { kind: 'allow' } : undefined
  }

  /** How an answer is changed: a list of what is, so that everything a person or an agent made passes as it is. */
  const change = ({ name, host, ours }, path, type) => {
    const named = text => readdress(text, ours)
    const html = type.startsWith('text/html')
    if (name.endsWith('.frame')) return html ? text => text.replace(PREAMBLE, named) : undefined
    if (NAMING.test(path)) return named
    const outer = ours(`http://127.0.0.1${/:\d+$/.exec(host)?.[0] ?? ''}`)
    if (/^\/f\/[^/]+\/shell\.js$/.test(path)) return text => text.replace(LOCAL_ORIGIN, () => String.raw`/^(?:http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d{1,5}|${outer.replace(/[/.]/g, '\\$&')})$/`)
    // An editor opened by itself, in a tab of the browser, names its inner page in its HTML.
    // Its dark colours for documents are in a layer, its light ones in none: where dsh is dark and the system light, light won.
    if (/\/editors\/docs\/assets\/[^/]+\.css$/.test(path)) return text => text.replace(':root{--doc-ground:', ':root:not([data-theme=dark]){--doc-ground:')
    return html && PAGE.test(path) ? text => named(text).replace(/<\/head>/i, () => `${COLOURS}</head>`) : undefined
  }

  const pass = (req, res, next) => {
    const it = through(req)
    if (it === undefined) {
      // An artifact's page is of dsh's site there, and would be shown a signed-in dsh to put its own things over.
      if (ports !== undefined) {
        res.setHeader('X-Frame-Options', 'SAMEORIGIN')
        // The plugin's own library and cards open an artifact in a new window from another device, by the address told here.
        const [, hostname] = /^([\w.-]+)(?::\d+)?$/.exec((req.headers.host ?? '').toLowerCase()) ?? []
        if (hostname !== undefined && !isNear(hostname) && pathOf(req.url) === '/api/open-artifacts.artifacts.open') {
          reword(res, text => readdress(text, address => turn(address, `:${port()}`, farOrigin(hostname))))
        }
      }
      return next()
    }
    if (it.status !== undefined) {
      res.writeHead(it.status, { 'Cache-Control': 'no-store', 'Content-Type': 'text/html; charset=utf-8' })
      res.end(NOTE({ 401: 'Open this from dsh, where you are signed in.', 404: 'Not found. Close this and open the artifact again.', 503: 'All ports for artifacts are in use. Widen <code>artifactPorts</code>, or come back tomorrow.' }[it.status] ?? 'Refused.'))
      return Promise.resolve()
    }
    return new Promise((done) => {
      res.once('close', done)
      // Whatever an answer holds, it is one answer that fails, not dsh.
      const safely = run => (...given) => { try { run(...given) } catch { res.destroy() } }
      const gone = () => {
        // Half an answer is no answer; what is cut off has to look cut off.
        if (res.headersSent || res.destroyed) { res.destroy(); done(); return }
        res.writeHead(502, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        res.end(NOTE('Open Artifacts does not answer on the computer dsh runs on.'))
        done()
      }
      const to = port()
      if (to === undefined) { gone(); return }
      const up = request({ ...it.options, port: to }, safely((answer) => {
        const given = Object.fromEntries(Object.entries(answer.headers).filter(([header]) => !/^(connection|keep-alive|transfer-encoding)$/.test(header))
          .map(([header, value]) => [header, Array.isArray(value) ? value.map(text => it.ours(text)) : it.ours(value)]))
        // An editor is asked across origins there, with the cookie, as the server's own page does between ports of one host.
        if (it.far && given['access-control-allow-origin'] === `https://${it.self.slice(8).replace(/:\d+$/, '')}:${ports.first}`) given['access-control-allow-credentials'] = 'true'
        if (it.far && /^text\/html/.test(given['content-type'] ?? '')) {
          Object.assign(given, it.guard, { 'content-security-policy': [given['content-security-policy'], it.guard['content-security-policy']].flat().filter(Boolean).join(', ') })
        }
        const [path] = req.url.split('?')
        if (it.name.endsWith('.type') && answer.statusCode === 200) announce(/^\/f\/[^/]+\//.exec(path)?.[0])
        const changed = req.method === 'HEAD' || answer.statusCode !== 200 ? undefined : change(it, path, answer.headers['content-type'] ?? '')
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
        const take = safely((part) => {
          parts.push(part)
          size += part.length
          if (size > LIMIT || (start && (size > 1024 * 1024 || PREAMBLE.test(Buffer.concat(parts).toString('latin1'))))) send(false)
        })
        const all = safely(() => { send(true) })
        answer.on('data', take).on('end', all)
      }))
      up.on('error', gone)
      res.on('close', () => { if (!res.writableFinished) up.destroy() })
      req.pipe(up)
    })
  }
  return { request: pass, authorize }
}
