/** Hookah store: store.json persistence and the pure helpers the host uses. */
import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, sep } from 'node:path'
import { shareValues } from './values.js'

export const FORMAT = 1
const SAVE_DELAY_MS = 250

/**
 * Write `text` to `file` whole or not at all: a temporary file beside it, then a rename.
 * A symlink is followed, so the link stays and its target gets the text; an existing file keeps its mode.
 */
export function writeAtomic(file, text) {
  let target = file
  let mode
  try {
    target = realpathSync(file)
    mode = statSync(target).mode & 0o7777
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  mkdirSync(dirname(target), { recursive: true })
  const tmp = `${target}.${process.pid}.tmp`
  writeFileSync(tmp, text)
  if (mode !== undefined) chmodSync(tmp, mode)
  renameSync(tmp, target)
}

/**
 * Load `<root>/store.json` and return it with a coalescing writer.
 * @param {string} root - plugin data directory.
 */
export function openStore(root) {
  const file = join(root, 'store.json')
  let data = { format: FORMAT, projects: {}, threads: {}, defaults: {}, usageCursors: {}, prices: [] }
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    if (parsed?.format !== FORMAT) throw new Error(`hookah-projects: ${file} has format ${parsed?.format}, expected ${FORMAT}`)
    data = {
      format: FORMAT, projects: parsed.projects ?? {}, threads: parsed.threads ?? {}, defaults: parsed.defaults ?? {}, usageCursors: parsed.usageCursors ?? {},
      // The one-time spend recount is done (0119 row 1).
      ...(parsed.spendCounted === true ? { spendCounted: true } : {}),
      // And the one-time count of coordinators' past spend by day (0128 p0#10).
      ...(parsed.coordinatorSpendCounted === true ? { coordinatorSpendCounted: true } : {}),
      // Starts waiting for their model's cheapest period, kept across restarts (0125 row 4).
      ...(parsed.queued && typeof parsed.queued === 'object' ? { queued: parsed.queued } : {}),
      // Every price that counted, oldest first; those typed into Projects itself, before Providers, are the first (0158 row 7).
      prices: parsed.prices ?? (parsed.defaults?.prices ?? []).map((price) => ({ ...price, hours: price.hours ?? parsed.defaults.peakHours ?? DEFAULT_PEAK_HOURS })),
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  // Brought to shared values once; the file as it was stays beside it (0165 row 6).
  if (shareValues(data)) {
    // An older Hookah may have run in between: the first copy stays, and this one is beside it.
    const first = join(root, 'store.before-0165.json')
    writeAtomic(existsSync(first) ? join(root, `store.before-0165-${Date.now()}.json`) : first, readFileSync(file, 'utf8'))
    writeAtomic(file, JSON.stringify(data, null, 2) + '\n')
  }
  let timer
  let closed = false
  const write = () => {
    clearTimeout(timer)
    timer = undefined
    writeAtomic(file, JSON.stringify(data, null, 2) + '\n')
  }
  return {
    data,
    /** Schedule one write; calls within 250 ms share it. */
    save() {
      if (!closed) timer ??= setTimeout(write, SAVE_DELAY_MS)
    },
    /** Write now if a write is pending. */
    flush() {
      if (timer !== undefined) write()
    },
    /** Write now if a write is pending, and nothing after: the copy a reload starts owns the file (0135 p2#8). */
    close() {
      this.flush()
      closed = true
    },
  }
}

/** DeepSeek's peak windows, in UTC: the default peak hours (0106 row 5). */
export const DEFAULT_PEAK_HOURS = 'Mon-Fri 01:00-04:00, 06:00-10:00'

/** A standing rule's text as compared: lower case, every run of whitespace one space, trimmed (0140 row 4). */
export const normalizeRule = (text) => String(text ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
/** A proposed rule's words together with who reads it, so the same words may wait once for threads and once for reviews (0149 p1). */
export const ruleKey = (proposal) => `${proposal.for === 'reviews' ? 'reviews\n' : ''}${normalizeRule(proposal.rule)}`
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/**
 * Hours as { days, ranges }: days a Set of UTC weekdays (0 is Sunday), ranges [from, to) in minutes of the UTC day, a
 * range whose end is not after its start crossing midnight; undefined when `text` does not parse. Grammar: an optional
 * day range ('Mon-Fri' or 'Sat'; absent is every day), then comma-separated HH:MM-HH:MM ranges (0106 row 5). Days are
 * checked against each minute's own day.
 */
export function parsePeakHours(text) {
  const match = /^\s*(?:([A-Z][a-z]{2})(?:-([A-Z][a-z]{2}))?\s+)?(\S.*)$/.exec(String(text ?? ''))
  if (match === null) return undefined
  const from = match[1] === undefined ? 0 : DAYS.indexOf(match[1])
  const to = match[1] === undefined ? 6 : DAYS.indexOf(match[2] ?? match[1])
  if (from < 0 || to < 0) return undefined
  const days = new Set()
  for (let day = from; ; day = (day + 1) % 7) {
    days.add(day)
    if (day === to) break
  }
  const ranges = []
  for (const part of match[3].split(',')) {
    const range = /^\s*(\d\d):([0-5]\d)-(\d\d):([0-5]\d)\s*$/.exec(part)
    const start = range && Number(range[1]) * 60 + Number(range[2])
    const end = range && Number(range[3]) * 60 + Number(range[4])
    if (range === null || start >= 1440 || end > 1440) return undefined
    ranges.push([start, end])
  }
  return { days, ranges }
}

/** A price's hours, parsed, with the days on which they do not count; undefined without any (0158 row 16). */
const hoursOf = (price) => {
  const hours = price?.hours ? parsePeakHours(price.hours) : undefined
  return hours && { ...hours, except: new Set(price.except) }
}

/** Whether epoch-ms `time` falls inside parsed peak hours. */
export function isPeak(time, peak) {
  const date = new Date(time)
  const minute = date.getUTCHours() * 60 + date.getUTCMinutes()
  return peak.days.has(date.getUTCDay()) && !peak.except?.has(date.toISOString().slice(0, 10)) && peak.ranges.some(([start, end]) => (start < end ? minute >= start && minute < end : minute >= start || minute < end))
}

/** The factor a price pays at `time`: its peakFactor inside its hours, 1 outside them or without hours. */
export function priceFactor(price, time) {
  const hours = hoursOf(price)
  return hours !== undefined && isPeak(time, hours) ? price.peakFactor : 1
}

/**
 * The first minute from `now` on at which `price` pays its lowest factor (0125 row 1): `now` when every minute costs
 * the same (no price, no hours, peakFactor 1) or when `now` is already in the cheapest period; otherwise the start of
 * the next such minute within 8 days, and `now` when none comes within them.
 */
export function cheapestStart(price, now) {
  const hours = hoursOf(price)
  if (hours === undefined || price.peakFactor === 1) return now
  const cheap = (time) => isPeak(time, hours) === price.peakFactor < 1
  if (cheap(now)) return now
  // isPeak only changes at a UTC midnight or where a range starts or ends, so only those minutes are checked (0125 p0#3).
  const edges = [0, ...hours.ranges.flat()]
  const midnight = Math.floor(now / 86400000) * 86400000
  const times = []
  for (let day = 0; day <= 8; day += 1) for (const minute of edges) times.push(midnight + day * 86400000 + minute * 60000)
  return times.filter((time) => time > now && time <= now + 8 * 86400000).sort((a, b) => a - b).find(cheap) ?? now
}

const tokenCount = (n) => (Number.isFinite(n) && n > 0 ? n : 0)

/**
 * Add one model call's DSH TokenUsage to a ledger { '<provider>/<model>': { [periodOf] } }: inputTokens is the
 * uncached input, cache counts absent count 0 (0106 rows 1, 3).
 */
export function foldUsage(ledger, model, period, usage) {
  const bucket = ((ledger[model] ??= {})[period] ??= { miss: 0, hit: 0, write: 0, out: 0, calls: 0 })
  bucket.miss += tokenCount(usage.inputTokens)
  bucket.hit += tokenCount(usage.cacheReadTokens)
  bucket.write += tokenCount(usage.cacheWriteTokens)
  bucket.out += tokenCount(usage.outputTokens)
  bucket.calls += 1
}

/** { total, cachedShare } over ledgers, cachedShare in whole percent of input; undefined when nothing was spent (0106 row 6). */
export function usageSummary(...ledgers) {
  let miss = 0, hit = 0, write = 0, out = 0
  for (const ledger of ledgers) {
    for (const periods of Object.values(ledger ?? {})) {
      for (const bucket of Object.values(periods)) {
        miss += bucket.miss
        hit += bucket.hit
        write += bucket.write
        out += bucket.out
      }
    }
  }
  const input = miss + hit + write
  return input + out === 0 ? undefined : { total: input + out, cachedShare: input === 0 ? 0 : Math.floor((100 * hit) / input) }
}

/**
 * The price that counts for a call at `time`: the model's latest entry that had begun by then, else its first. Entries are
 * { provider, model, miss, hit, output, hours, peakFactor, except?, from? }, oldest first; the first of a model has no `from`, and one
 * without numbers says that the model has no price since then.
 */
export const priceAt = (prices, name, time) => {
  const own = prices.filter((price) => `${price.provider}/${price.model}` === name)
  return own.findLast((price) => (price.from ?? 0) <= time) ?? own[0]
}

/** The ledger's key for calls at `time` under `price`: 'peak' or 'offPeak', with when the price began (0158 design 5.3). */
export function periodOf(price, time) {
  const hours = hoursOf(price), period = hours !== undefined && isPeak(time, hours) ? 'peak' : 'offPeak'
  return price?.from === undefined ? period : `${period}@${price.from}`
}

/**
 * The cost of ledgers in USD: per bucket (miss + write) * miss + hit * hit + out * output per 1M tokens, the peak
 * bucket times peakFactor (0106 row 8). { cost } when every model is priced, else { unpriced: ['<provider>/<model>'] }.
 */
export function usageCost(prices, ...ledgers) {
  const { cost, unpriced } = pricedCost(prices, ...ledgers)
  return unpriced.length > 0 ? { unpriced } : { cost }
}

/** The cost of the priced models alone, and the sorted names of the others: a budget counts those as $0 (0119 row 2). */
export function pricedCost(prices, ...ledgers) {
  const byKey = new Map((prices ?? []).map((price) => [`${price.provider}/${price.model}@${price.from ?? ''}`, price]))
  const unpriced = new Set()
  let cost = 0
  for (const ledger of ledgers) {
    for (const [name, periods] of Object.entries(ledger ?? {})) {
      for (const [key, b] of Object.entries(periods)) {
        const [period, from = ''] = key.split('@')
        const price = byKey.get(`${name}@${from}`)
        if (price?.miss === undefined) {
          unpriced.add(name)
          continue
        }
        const usd = ((b.miss + b.write) * price.miss + b.hit * price.hit + b.out * price.output) / 1e6
        cost += period === 'peak' ? usd * price.peakFactor : usd
      }
    }
  }
  return { cost, unpriced: [...unpriced].sort() }
}

/** A time's calendar day on this machine, as 'YYYY-MM-DD' (0119 row 1). */
export function localDay(time) {
  const date = new Date(time)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Today's day key, the week's (the latest Monday through today), and the oldest day kept, 13 days before today (0119 rows 1, 2). */
export function periodDays(now) {
  const date = new Date(now)
  const day = (offset) => localDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset))
  const sinceMonday = (date.getDay() + 6) % 7
  return { today: day(0), week: Array.from({ length: sinceMonday + 1 }, (_, i) => day(i - sinceMonday)), oldest: day(-13) }
}

/** Lowercase slug usable in a branch name. */
export function slugify(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

/**
 * The project whose dir, or home folder (0113 row 6), equals or contains `cwd`; the longest one wins.
 * @param {Record<string, any>} projects
 * @param {string | undefined} cwd - absolute, canonical directory.
 * @param {(project: any) => string} [homeOf] - a project's home folder, canonical.
 */
export function projectForCwd(projects, cwd, homeOf) {
  if (typeof cwd !== 'string' || cwd === '') return undefined
  let best
  let bestLength = -1
  for (const project of Object.values(projects)) {
    for (const dir of homeOf === undefined ? project.dirs : [...project.dirs, homeOf(project)]) {
      if ((cwd === dir || cwd.startsWith(dir.endsWith(sep) ? dir : dir + sep)) && dir.length > bestLength) {
        best = project
        bestLength = dir.length
      }
    }
  }
  return best
}

/** `<projectId>-<n>` with n one past the largest n any recorded thread of the project used. */
export function nextThreadName(threads, projectId) {
  let max = 0
  const prefix = `${projectId}-`
  for (const thread of Object.values(threads)) {
    if (thread.projectId !== projectId) continue
    const tail = thread.branch.slice(thread.branch.lastIndexOf('/') + 1)
    if (!tail.startsWith(prefix)) continue
    const n = Number(tail.slice(prefix.length))
    if (Number.isInteger(n) && n > max) max = n
  }
  return `${projectId}-${max + 1}`
}

/**
 * A project's home folder, `<root>/projects/<id>/`: every session Hookah creates for it starts there, in its
 * DSH workspace (0113 row 1). Derived from the id, which never changes, so it never moves.
 * @param {string} root @param {{ id: string }} project
 */
export function projectHome(root, project) {
  return join(root, 'projects', project.id)
}

/**
 * Resolve a project's memory file: absolute as is, relative under its home folder.
 * @param {string} root @param {{ id: string, memory: string }} project
 */
export function memoryPath(root, project) {
  return isAbsolute(project.memory) ? project.memory : join(projectHome(root, project), project.memory)
}

const USAGE = [
  'Usage:',
  '  /projects project add <name> <dir or repository> [<dir or repository>...] [memory=<path>] [preset=<id>] [provider=<id>] [model=<id>] [effort=<id>] [repos=<owner/repo,...>]',
  '  /projects project list',
  '  /projects project rm <projectId>',
  '  /projects project archive <projectId> [stop]',
  '  /projects project unarchive <projectId>',
  '  /projects project pause <projectId>',
  '  /projects project resume <projectId>',
  '  /projects project rollover <projectId>',
  '  /projects project edit <projectId> [name=<text>] [provider=<id>] [model=<id>] [effort=<id>] [preset=<id>] [memory=<path>] [pullRequests=on|off]',
  '  /projects project coordinator <projectId> [preset=<id>] [provider=<id>] [model=<id>] [effort=<id>]',
  '  /projects memory set <projectId> <text>',
  '  /projects memory append <projectId> [topic=<topic>] <text>',
  '  /projects rules set <projectId> [<text>]',
  '  /projects thread <projectId> [dir=<dir>] [preset=<id>] [provider=<id> model=<id>] [effort=<id>] [escalates=<branch>] [start=cheap] <task>',
  '  /projects thread resolve <sessionId>',
  '  /projects thread archive <sessionId> [stop]',
  'A name, folder or value with spaces goes in double quotes: dir="/path/with spaces".',
].join('\n')

/**
 * The input's words, each { text, at }: whitespace splits them except inside "double quotes", which join a word and are
 * dropped from its text, so dir="/a b" reads dir=/a b; a lone " stays as written. at is where the word starts.
 */
function words(input) {
  return [...input.matchAll(/(?:[^\s"]+|"[^"]*"|")+/g)].map((match) => ({ text: match[0].replace(/"([^"]*)"/g, '$1'), at: match.index }))
}

/**
 * Parse the /projects command's raw input into one action. A value with spaces is written in double quotes.
 * @param {string} rawInput
 * @returns {{ action: string, [key: string]: any } | { action: 'usage', error?: string, usage: string }}
 */
export function parseCommand(rawInput) {
  // Memory text is taken from the raw input as written, so its line breaks survive.
  const memory = /^\s*memory\s+(set|append)(?:\s+(\S+))?(?:\s+([^]*))?$/.exec(String(rawInput))
  if (memory !== null) {
    const [, verb, projectId, rest = ''] = memory
    // Only append files under a topic, named right after the project id (0111 row 6).
    const filed = verb === 'append' ? /^topic=(\S*)(?:\s+([^]*))?$/.exec(rest) : null
    const [topic, text] = filed === null ? [undefined, rest] : [filed[1], filed[2] ?? '']
    if (projectId === undefined || text.trim() === '') return { action: 'usage', error: `memory ${verb} needs a project id and text`, usage: USAGE }
    return { action: `memory-${verb}`, projectId, text: text.trim(), ...(topic === undefined ? {} : { topic }) }
  }
  // Rules text likewise; no text removes the rules (0111 row 7).
  const rules = /^\s*rules\s+set(?:\s+(\S+))?(?:\s+([^]*))?$/.exec(String(rawInput))
  if (rules !== null) {
    const [, projectId, text = ''] = rules
    if (projectId === undefined) return { action: 'usage', error: 'rules set needs a project id', usage: USAGE }
    return { action: 'rules-set', projectId, text: text.trim() }
  }
  const raw = String(rawInput)
  const split = words(raw)
  const tokens = split.map((word) => word.text)
  const usage = (error) => ({ action: 'usage', error, usage: USAGE })
  const [group, verb, ...rest] = tokens
  if (group === 'project' && verb === 'list' && rest.length === 0) return { action: 'project-list' }
  if (group === 'project' && verb === 'rm') {
    return rest.length === 1 ? { action: 'project-rm', id: rest[0] } : usage('project rm takes one project id')
  }
  if (group === 'project' && verb === 'rollover') {
    return rest.length === 1 ? { action: 'project-rollover', id: rest[0] } : usage('project rollover takes one project id')
  }
  if (group === 'project' && (verb === 'pause' || verb === 'resume')) {
    return rest.length === 1 ? { action: 'project-pause', id: rest[0], paused: verb === 'pause' } : usage(`project ${verb} takes one project id`)
  }
  if (group === 'project' && (verb === 'archive' || verb === 'unarchive')) {
    const [id, flag, ...extra] = rest
    if (id === undefined || extra.length > 0 || (flag !== undefined && (verb === 'unarchive' || flag !== 'stop'))) {
      return usage(verb === 'archive' ? 'project archive takes one project id and an optional stop' : 'project unarchive takes one project id')
    }
    return { action: 'project-archive', id, archived: verb === 'archive', stop: flag === 'stop' }
  }
  if (group === 'project' && verb === 'add') {
    const [name, ...args] = rest
    if (name === undefined) return usage('project add needs a name and at least one dir')
    const parsed = keyValues(args, ['memory', 'preset', 'provider', 'model', 'effort', 'repos'])
    if (parsed.error !== undefined) return usage(parsed.error)
    if (parsed.positional.length === 0) return usage('project add needs at least one dir')
    return { action: 'project-add', name, dirs: parsed.positional, options: parsed.options }
  }
  if (group === 'project' && verb === 'edit') {
    const [id, ...args] = rest
    if (id === undefined) return usage('project edit needs a project id')
    const parsed = keyValues(args, ['name', 'provider', 'model', 'effort', 'preset', 'memory', 'pullRequests'])
    if (parsed.error !== undefined) return usage(parsed.error)
    if (parsed.positional.length > 0) return usage(`project edit takes only key=value options, not ${parsed.positional[0]}`)
    if (Object.keys(parsed.options).length === 0) return usage('project edit needs at least one key=value option')
    const { pullRequests } = parsed.options
    if (pullRequests !== undefined && pullRequests !== 'on' && pullRequests !== 'off') return usage('pullRequests is on or off')
    const options = pullRequests === undefined ? parsed.options : { ...parsed.options, pullRequests: pullRequests === 'on' }
    return { action: 'project-edit', id, options }
  }
  if (group === 'project' && verb === 'coordinator') {
    const [id, ...args] = rest
    if (id === undefined) return usage('project coordinator needs a project id')
    const parsed = keyValues(args, ['preset', 'provider', 'model', 'effort'])
    if (parsed.error !== undefined) return usage(parsed.error)
    if (parsed.positional.length > 0) return usage(`project coordinator takes only key=value options, not ${parsed.positional[0]}`)
    return { action: 'project-coordinator', id, options: parsed.options }
  }
  // resolve and archive are verbs here, so a project with either id gets no threads through the command.
  if (group === 'thread' && verb === 'resolve') {
    return rest.length === 1 ? { action: 'thread-resolve', sessionId: rest[0] } : usage('thread resolve takes one session id')
  }
  if (group === 'thread' && verb === 'archive') {
    const [sessionId, flag, ...extra] = rest
    if (sessionId === undefined || extra.length > 0 || (flag !== undefined && flag !== 'stop')) return usage('thread archive takes one session id and an optional stop')
    return { action: 'thread-archive', sessionId, stop: flag === 'stop' }
  }
  if (group === 'thread' && verb !== undefined) {
    // Leading dir=, preset=, provider=, model=, effort=, escalates= and start= tokens, in any order; the rest is the task.
    const routing = {}
    let args = rest
    while (/^(dir|preset|provider|model|effort|escalates|start)=/.test(args[0] ?? '')) {
      const at = args[0].indexOf('=')
      routing[args[0].slice(0, at)] = args[0].slice(at + 1)
      args = args.slice(1)
    }
    if (Boolean(routing.provider) !== Boolean(routing.model)) return usage(`thread takes provider= and model= together; ${routing.provider ? 'model' : 'provider'}= is missing`)
    // The task as written, quotes and spacing kept: quoting only groups the options before it.
    const task = args.length === 0 ? '' : raw.slice(split[tokens.length - args.length].at).trim()
    if (task === '') return usage('thread needs a task')
    // An empty value is unset, dir= included: an empty dir would resolve to the host's working directory.
    return { action: 'thread', projectId: verb, dir: routing.dir || undefined, task, preset: routing.preset || undefined, provider: routing.provider || undefined, model: routing.model || undefined, effort: routing.effort || undefined, escalates: routing.escalates || undefined, start: routing.start || undefined }
  }
  return usage(tokens.length === 0 ? undefined : `unknown command: ${tokens.slice(0, 2).join(' ')}`)
}

/** Split tokens into key=value options, limited to `allowed`, and the remaining positional tokens. */
function keyValues(tokens, allowed) {
  const positional = []
  const options = {}
  for (const token of tokens) {
    const eq = token.indexOf('=')
    if (eq === -1) {
      positional.push(token)
      continue
    }
    const key = token.slice(0, eq)
    if (!allowed.includes(key)) return { error: `unknown option ${key}` }
    options[key] = token.slice(eq + 1)
  }
  return { positional, options }
}

/** `text` cut at `max` characters, with a marker naming the cut. */
function cut(text, max, what) {
  return text.length > max ? `${text.slice(0, max)}\n[${what} cut at ${max} characters]` : text
}

/** Memory or rules text cut at `max` characters with the marker injection and memory set share. */
export function cutMemory(text, max, what = 'memory') {
  return text.length > max ? `${text.slice(0, max)}\n\n[${what} cut at ${max} characters]` : text
}

/**
 * Memory as injected: the newest whole lines that fit in `max`, after a count of the older ones left out; a single line
 * longer than `max` is cut at its end (0111 row 2).
 */
export function newestMemory(text, max) {
  const lines = text.split('\n')
  let start = 0
  let length = text.length
  while (length > max && start < lines.length - 1) length -= lines[start++].length + 1
  while (start > 0 && start < lines.length - 1 && lines[start].trim() === '') start++
  const omitted = lines.slice(0, start).filter((line) => line.trim() !== '').length
  const rest = cutMemory(lines.slice(start).join('\n'), max)
  return omitted === 0 ? rest : `[${omitted} older lines omitted; read them with projects_memory_read]\n${rest}`
}

/** A memory file's lines without the blank ones; none for a missing file. */
export const memoryLines = (text) => (text ?? '').split('\n').filter((line) => line.trim() !== '')
const memoryDate = (line) => /^- (\d{4}-\d\d-\d\d)\b/.exec(line)?.[1] ?? ''

/** The longest page and search reply, in characters: below what dsh cuts in the middle (0175 rows 2, 6). */
export const MEMORY_PAGE = 12_000
const SEARCH_LINES = 20
/** A topic longer than this moves its oldest lines aside, until one page is left (0175 rows 7-8). */
const TOPIC_MAX = 2 * MEMORY_PAGE

/** `text` split where its oldest lines move aside, blank lines and all: { older: string[], text }, or undefined while it is short enough. */
export function splitTopic(text, max = TOPIC_MAX, keep = MEMORY_PAGE) {
  if (text.trim().length <= max) return undefined
  const lines = text.trim().split('\n')
  let start = lines.length - 1
  let length = lines[start].length
  while (start > 0 && length + 1 + lines[start - 1].length <= keep) length += lines[--start].length + 1
  while (lines[start].trim() === '') start++
  return start === 0 ? undefined : { older: lines.slice(0, start), text: `${lines.slice(start).join('\n')}\n` }
}

/** The archive `text` with `older` added at its end; lines a move that stopped halfway had added already are not repeated. */
export function addOlder(text, older) {
  const lines = text === '' ? [] : text.replace(/\n$/, '').split('\n')
  let same = Math.min(lines.length, older.length)
  while (same > 0 && !older.slice(0, same).every((line, n) => line === lines[lines.length - same + n])) same--
  return `${[...lines, ...older.slice(same)].join('\n')}\n`
}

/**
 * One page of a memory file: the newest whole lines before line `before` that fit in `max`, at least one, after a line
 * naming what is left out (0175 rows 2-3). `archived` counts the topic's lines in the archive.
 */
export function memoryPage(text, { before, archived = 0, max = MEMORY_PAGE } = {}) {
  const lines = memoryLines(text)
  const end = Math.min(before === undefined ? lines.length : before - 1, lines.length)
  if (end < 1) return `[no lines before line 1 of ${lines.length}]`
  let start = end - 1
  let length = lines[start].length
  while (start > 0 && length + 1 + lines[start - 1].length <= max) length += lines[--start].length + 1
  const notes = []
  if (start > 0) {
    const dates = lines.slice(0, start).map(memoryDate).filter(Boolean).sort()
    const when = dates.length === 0 ? '' : `, ${dates[0]} to ${dates.at(-1)},`
    notes.push(`[lines ${start + 1}-${end} of ${lines.length}; ${start} older ${start === 1 ? 'line' : 'lines'}${when} left out. Turn back with before: ${start + 1}, or find one with search]`)
  } else if (end < lines.length) notes.push(`[lines 1-${end} of ${lines.length}]`)
  if (end === lines.length && archived > 0) {
    notes.push(archived === 1 ? '[1 older line of this topic is in the archive; find it with search]' : `[${archived} older lines of this topic are in the archive; find them with search]`)
  }
  return [...notes, start === 0 && end === lines.length && text.length <= max ? text : lines.slice(start, end).join('\n')].join('\n')
}

/** Finds a word in lowercase text; a number is matched whole: #12 is not in #129. */
export const wordTest = (word) => new RegExp(`${/^\d/.test(word) ? '(?<!\\d)' : ''}${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${/\d$/.test(word) ? '(?!\\d)' : ''}`)

/**
 * The lines of `files` ([{ name, text }]) that have every word of `query`, or else the most of them, newest first, as
 * '<name>: <line>' after a line that counts them (0175 rows 4-6). A line without a date counts as written on the day of the
 * dated line above it.
 */
export function searchMemory(files, query, max = MEMORY_PAGE) {
  const words = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))]
  const tests = words.map(wordTest)
  let most = 1
  let found = []
  for (const { name, text } of files) {
    let date = ''
    for (const line of memoryLines(text)) {
      date = memoryDate(line) || date
      const low = line.toLowerCase()
      const has = tests.filter((test) => test.test(low)).length
      if (has < most) continue
      if (has > most) [most, found] = [has, []]
      found.push({ date, at: found.length, text: `${name}: ${line}` })
    }
  }
  if (found.length === 0) return `[no line has ${words.length === 1 ? 'the word' : 'any of the words'}: ${words.join(', ')}]`
  // Of one day, the line written last comes first.
  found.sort((a, b) => a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1)
  const shown = []
  let length = 0
  for (const { text } of found.slice(0, SEARCH_LINES)) {
    if (shown.length > 0 && length + text.length + 1 > max) break
    length += text.length + 1
    shown.push(text.length > max ? `${text.slice(0, max)}…` : text)
  }
  const one = found.length === 1
  const what = `${one ? 'has' : 'have'} ${most === words.length ? 'every word' : `${most} of the ${words.length} words, none has more`}`
  const cut = shown.length < found.length ? `; the newest ${shown.length} follow, add words to narrow it` : ', newest first'
  return [`[${found.length} ${one ? 'line' : 'lines'} ${what}${cut}]`, ...shown].join('\n')
}

/** A memory topic name: 1-40 lowercase letters, digits or hyphens, never `rules` (0111 row 4). */
export function checkTopic(topic) {
  if (typeof topic !== 'string' || !/^[a-z0-9-]{1,40}$/.test(topic) || topic === 'rules') {
    throw new Error('topic must be 1-40 lowercase letters, digits or hyphens, and not rules')
  }
  return topic
}

/** One memory line: `- YYYY-MM-DD: text`, UTC date, the text's line breaks joined by spaces. */
export function datedLine(text, date = new Date()) {
  return `- ${date.toISOString().slice(0, 10)}: ${text.trim().split(/\s*\n\s*/).join(' ')}`
}

const attr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/**
 * The wake envelope a coordinator receives when one of its project's threads ends a turn.
 * @param {{ sessionId: string, projectId: string, turn: number, reason: string, dir: string, branch: string, task: string }} report
 * @param {string | undefined} summary - the turn's last assistant text.
 * @param {number} max - longest summary, in characters; the task is named by its title (0156 row 1).
 */
export function reportText(report, summary, max) {
  const all = report.contract?.criteria ?? []
  const named = criteriaNamed(all, summary)
  // What CI or the owner settles is not the thread's to show (0143 row 7).
  const criteria = all.filter((c) => c.by === undefined)
  const cut = report.stepCap !== undefined || report.tokenStop !== undefined
  const open = reportStatus(summary) === 'done' && !cut ? all.filter((c) => c.by !== undefined) : []
  // Files changed outside the contract's scope are told, never refused (0122 row 19).
  const outside = report.outside ?? []
  const fields = { ...report, status: cut ? 'working' : reportStatus(summary), criteria: `${named.length}/${criteria.length}`, scope: `${outside.length} outside` }
  const check = report.check
  const head = ['session', 'project', 'turn', 'reason', 'status', ...(check === undefined ? [] : ['check']), ...(criteria.length === 0 ? [] : ['criteria']), ...(outside.length === 0 ? [] : ['scope']), 'dir', 'branch']
    .map((key) => `${key}="${attr(key === 'check' ? check.status : fields[key === 'session' ? 'sessionId' : key === 'project' ? 'projectId' : key])}"`)
    .join(' ')
  const body = summary?.trim() ? cutSummary(summary.trim(), max) : '(the turn produced no assistant text)'
  // What the Verified line gives no result for is told, not hidden in a count (0122 row 4, 0143 row 10).
  const missing = criteria.filter((c) => !named.includes(c.id)).map((c) => c.id)
  const unnamed = (missing.length === 0 ? '' : `\n\nNo result under Verified: ${missing.join(', ')}`)
    + (open.length === 0 ? '' : `\n\nNot settled yet: ${open.map((c) => `${c.id} (${SETTLERS[c.by]})`).join(', ')}`)
    + (outside.length === 0 ? '' : `\n\nChanged outside scope: ${outside.slice(0, 20).join(', ')}${outside.length > 20 ? `, … and ${outside.length - 20} more` : ''}`)
  // The done gate's verdict follows the summary (0116 row 6).
  const verdict = check?.status === 'failed' ? `\n\nCheck failed: ${check.command}\n${check.exit}\n${check.output}`
    : check?.status === 'not-run' ? `\n\nCheck not run: ${check.reason}` : ''
  // Right after the opening tag, so the coordinator reads why the turn ended first (0126 row 10).
  const stopped = report.tokenStop !== undefined ? `Stopped: ${inTokens(report.tokenStop)} tokens used on this task; only the owner lets it go on\n` : report.stepCap === undefined ? '' : `Stopped: the step cap of ${report.stepCap} model calls in one turn\n`
  // An earlier review that stands for this report (0137 row 5).
  const review = report.reviewLine === undefined ? '' : `\n\n${report.reviewLine}`
  return `<thread-report ${head}>\n${stopped}Task: ${prTitle(report.task)}\n\n${body}${unnamed}${verdict}${review}${usageLine(report.usage, report.prices)}${soFarLine(report.soFar, report.prices)}\n</thread-report>`
}

/**
 * Who reviews a change the first time, in the order they are added (0174 rows 2, 3): today's reviewer, then three who each
 * look for one kind of defect. `name` is what a report calls them. The words are those of the pilot that measured them.
 */
export const REVIEWERS = Object.freeze([
  { name: 'the contract' },
  { name: 'unusual data', focus: 'unusual but real data. For every collection, row or entry the change handles, take none, one, many, duplicates, and a mix of old and new ones: which one is handled wrongly?' },
  { name: 'two at once', focus: 'two at once. For every piece of state the change reads and then writes, take two callers in the middle of each other: which order gives a wrong result?' },
  { name: 'callers', focus: 'callers and siblings. For every changed function, read every caller and every other function that does the same job elsewhere: which one now disagrees with the change?' },
])

/** Who tries the change beside them with tests written from the contract, before it reads the change (0179). */
export const TESTER = Object.freeze({ name: 'the tester', tests: true })

/**
 * The tester's brief (0179 row 6), in the words of the trial that measured it. How the contract checks a criterion is left
 * out: the thread has that test already.
 * @param {string} folder where it writes its tests, the only place it can write to but the computer's own for temporary files
 */
export function testerBrief({ worktree, baseCommit, contract }, folder, rules = '') {
  const text = contractText({ ...contract, criteria: undefined, spec: undefined })
  return [
    'Try to break one finished change with tests you write from its rules.',
    `Worktree: ${worktree}. You can read it and run its code, not change it.`,
    `Your folder: ${folder}. Write your tests there and nowhere else. Run them against the worktree, with the worktree's own packages and test settings.`,
    `Base commit: ${baseCommit}`,
    ...(contract.spec ? [`Spec: ${contract.spec}`] : []),
    ...(text === '' ? [] : [text]),
    'Acceptance criteria:',
    ...contract.criteria.map((c) => `${c.id}: ${c.text}${c.inputs === undefined ? '' : `; inputs: ${c.inputs}`}`),
    '',
    ...(rules === '' ? [] : ['Earlier reviews in this project missed these, so have cases for them where they fit:', rules, '']),
    'Work in this order:',
    // Told of a spec where there is none, a tester spent eight steps looking for it (0179 p1).
    `1. Read the rules${contract.spec ? ' and the spec' : ': the criteria above and what stands with them, there is no other spec'}. Do not open the change yet: no git diff, and none of the tests it added.`,
    `2. For each rule, list the cases its words promise: every way to do it that the text names, every way the public API lets a user do the same, every value the text calls right or wrong, and each rule together with every other rule it can meet. Read the public API as it was at the base commit (git -C ${worktree} show ${baseCommit}:path) to learn those ways, not to learn how the change works.`,
    "3. Write one small test for each case, with what the rule's words say must happen. A thing that worked at the base commit and that no rule changes must still work: add tests for those near the change too.",
    '4. Run them.',
    `5. Only now read the change (git -C ${worktree} diff ${baseCommit}, and git -C ${worktree} status for files not committed), and only to tell for each failing test whether the test is wrong or the change is. Correct a wrong test. Never weaken one because the code disagrees with the rule.`,
    '',
    "Answer with one line for each case where the change is wrong: 'A1: broken — what goes wrong and when, test: file::name', or, when it breaks no criterion, 'defect: what goes wrong and when, test: file::name'. Put the worst first. Then one line: 'tests: how many written, how many fail'. A case without a failing test does not count. Finding nothing is a valid answer.",
    "If no test can be run here, answer only: 'tests: none could run, and why'.",
    'Your last message is the whole answer: Hookah reads it from there.',
  ].join('\n')
}

/** What must, minor and known mean, for the sorter and for a later reviewer (0174 row 11). */
const MEANINGS = [
  'must: real callers or real data reach it, and it loses or damages data, gives a wrong result, lets in what must be refused, stops the work, or goes against a criterion or a decision.',
  'minor: it is true, and none of these.',
  'known: a decision of the contract or a comment in the code chose it; name the decision or the line.',
]

/**
 * The review brief for a thread with a contract (0122 row 6): where the change is, the contract as the thread got it,
 * and how to answer. Nothing of the thread's reports enters it.
 * @param {{ worktree: string, baseCommit: string, contract: { spec?: string, decisions?: readonly object[], scope?: readonly string[], criteria: readonly object[] } }} thread
 * @param {{ command: string, head: string }} [ran] Hookah's passing check on the commit under review
 * @param {{ head: string, held?: readonly string[], broken?: readonly string[] }} [last] the earlier review, when its commit is an ancestor of HEAD
 * @param {string} [rules] the project's review rules, which only the owner writes (0149 row 4)
 */
export function reviewBrief(thread, ran, last, rules = '', focus) {
  const { worktree, baseCommit, contract, task } = thread
  // A later review reads what changed since the last one alone; only a review with criteria has verdicts to carry (0137 row 6, 0174 row 16).
  const verdict = (id) => (last.held?.includes(id) ? 'held' : last.broken?.includes(id) ? 'broken' : 'unproven')
  const later = last !== undefined && contract !== undefined, since = later ? last.head : undefined
  const delta = since === undefined ? [] : [
    `The last review saw ${since.slice(0, 7)} and found: ${contract.criteria.filter((c) => c.by === undefined || last.broken?.includes(c.id)).map((c) => `${c.id} ${verdict(c.id)}`).join(', ')}.`,
    `Read what changed since: git -C ${worktree} diff ${since}. A criterion that review held and the delta does not touch may be answered 'held: unchanged since ${since.slice(0, 7)}'. Check every broken or unproven criterion again.`,
  ]
  const left = !later || !last.must?.length ? [] : ['', 'The last review left these to fix:', ...last.must.map((line, i) => `M${i + 1} ${line}`),
    ...(last.tests !== undefined && last.must.some(isShown) ? [`'[test: …]' at the end of a line names a test in ${last.tests}. Run that test alone, against the worktree: when it still fails, the line is still there.`] : []),
    "First answer one line for each: 'M1: fixed | still there | minor | known | wrong — evidence'. wrong: the code shows that it does not happen. When nothing else breaks a criterion than one that is still there, write 'A1: broken — M1', and report no problem twice.", '']
  // One full run of the suite per reviewer at most (0136 row 6).
  const targeted = focus === undefined ? 'Run the tests nearest the change first, and the whole suite at most once.' : 'Run only the tests nearest what you check, never the whole suite.'
  const missed = rules === '' ? [] : ['Look for these in the changed code, one by one; earlier reviews in this project missed them:', rules, '']
  // A thread with no contract is reviewed against its task alone (0130 row 13).
  const against = contract === undefined
    ? ['Review one change against its task. You are read-only: change nothing.']
    : ['Review one change against its contract. You are read-only: change nothing.']
  return [
    ...against,
    `Worktree: ${worktree}`,
    `Base commit: ${baseCommit}`,
    `${since === undefined ? 'Read the change with' : 'The whole change, to look things up in'}: git -C ${worktree} diff ${baseCommit}, and git -C ${worktree} status for files not committed.`,
    ...delta,
    ...left,
    // Hookah's own passing run of the check on this commit (0136 row 5); never the thread's claim (0122 row 6).
    ...(ran === undefined ? [] : [`Hookah ran the project's check on this commit (${ran.head.slice(0, 7)}) after the thread's last turn, and it passed: ${ran.command}. Do not run it again; a criterion whose check is the project check is held by that run.`]),
    ...(contract === undefined
      ? [`Task:\n${task}`, targeted, '', ...missed]
      : [
          ...(contract.spec ? [`Spec: ${contract.spec}`] : []),
          contractText({ ...contract, spec: undefined }),
          '',
          ...missed,
          `Treat each criterion as failing until evidence shows otherwise; run its check when your tools allow it. ${targeted}`,
          "Answer one line per criterion: 'A1: held | broken | unproven — evidence'. A broken line cites a failing check, an input that fails, or the spec line and the code line that disagree; a broken line without one does not count.",
          ...(contract.criteria.some((c) => c.by !== undefined) ? ['Give no verdict on a criterion settled by CI or the owner, unless you can show it broken.'] : []),
          // Without the bound, reviewers of one contract tried classes changed at runtime for ten rounds (0173 row 10).
          "A criterion that says 'for every' is not held by the listed cases alone: try other inputs that what it names under inputs can produce, or, where it names none, that the code's real callers can. When one breaks it, name the whole class it belongs to. An input none of those can produce breaks no criterion: give it one line, 'note: the input, and why nothing real makes it'.",
        ]),
    `${contract === undefined ? 'Answer one line for each departure from the task' : 'Then one line for each departure no criterion covers'}: 'contradicts | omits | adds | settles: what, path:line'. contradicts: the change goes against a decision. omits: it leaves out what the task or the spec requires. adds: it does what nothing asked for. settles: it decides an OPEN decision, or a choice no decision covers, without saying so.`,
    "Also one line for each change that weakens a test or check: a test deleted, skipped or loosened, or a test script, check configuration or baseline changed: 'weakens: what, path:line'.",
    // In a replay of twelve reviews this line raised the known defects found from 9% to 29% at the same cost (0151 row 3).
    "Also one line for each defect the change has or leaves in the code it edits, whether or not a criterion names it: 'defect: what goes wrong and when, path:line'.",
    ...(since === undefined ? [] : ['Look for all of these in what changed since the last review. Do not look for defects elsewhere; when you meet one that is must, report it.']),
    ...(later ? ["Begin each of these lines with must, minor or known: 'must defect: what goes wrong and when, path:line', 'minor adds: what, path:line'. One without counts as must.", ...MEANINGS] : []),
    'Finding nothing is a valid answer. Skip style.',
    // Reviewers looked for a tool to record it with, which only the coordinator has (0131 row 18).
    'Your last message is the whole answer: Hookah records it from there, so look for no tool to record it with.',
    ...(focus === undefined ? [] : [`Your focus: ${focus} Other reviewers take the rest, so spend everything on this. Criterion verdicts are optional; report what you find as defect lines, each with the input or order that shows it.`]),
  ].join('\n')
}

// A line's first word with the Markdown a reviewer may put around it: indent, quote, bullet or number, emphasis, code.
const LEAD = String.raw`^[\s>]*(?:[-*+][ \t]+|\d+[.)][ \t]+)?[*_\x60]*`
// 'defect (minor): …' and 'contradicts D3: …' are lines reviewers write (0174 p1). 'defect: none' reports nothing, but 'defect: None is passed ...' does: only the whole text counts as none (0151 p1#2).
const DEPARTURE_LINE = new RegExp(String.raw`${LEAD}(contradicts|omits|adds|settles|weakens|defect)[*_\x60]*(?:[ \t]+(?:\([^()]*\)|[A-Z]?\d+)[*_\x60]*)?[ \t]*:(?![\s*_\x60]*none(?: found)?[\s.;*_\x60]*$)`, 'i')
/** A line that gives one of these criteria its verdict: the id, then the verdict. */
const verdictLine = (criteria) => {
  // Built from the contract's own ids, which may hold any character but whitespace (0122 row 1).
  const alternatives = criteria.map((c) => c.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return new RegExp(String.raw`${LEAD}(${alternatives})[*_\x60]*[ \t]*:[\s*_\x60]*(held|broken|unproven)\b`, 'i')
}

/**
 * A reviewer's reply read line by line (0122 row 7): each criterion's verdict from the first line that names it, the
 * criteria no line names, and how many lines report a departure. Undefined when no line names a criterion.
 * One CI or the owner settles counts only when it is shown broken (0143 row 5).
 * @param {string} reply
 * @param {readonly { id: string, by?: string }[]} criteria
 */
export function parseReview(reply, criteria) {
  const ids = new Set(criteria.map((c) => c.id))
  const VERDICT_LINE = verdictLine(criteria)
  // A held or unproven on what CI or the owner settles is no verdict: it neither stands nor hides a later broken one (0143 row 5).
  const own = new Set(criteria.filter((c) => c.by === undefined).map((c) => c.id))
  const verdicts = new Map()
  let departures = 0
  for (const line of String(reply).split('\n')) {
    const verdict = VERDICT_LINE.exec(line)
    if (verdict !== null && !own.has(verdict[1]) && verdict[2].toLowerCase() !== 'broken') continue
    if (verdict !== null && ids.has(verdict[1]) && !verdicts.has(verdict[1])) verdicts.set(verdict[1], verdict[2].toLowerCase())
    else if (DEPARTURE_LINE.test(line)) departures += 1
  }
  // With no criteria (a thread with no contract) the departures are the whole review (0130 row 13).
  if (verdicts.size === 0 && ids.size > 0) return undefined
  const named = (kind) => [...ids].filter((id) => verdicts.get(id) === kind)
  return { held: named('held'), broken: named('broken'), unproven: named('unproven'), missing: [...own].filter((id) => !verdicts.has(id)), departures }
}

/** A reply's lines that need an answer, as the reviewer wrote them: { line, broken?: its criterion, unproven?: its criterion }. */
function openLines(reply, criteria) {
  const verdict = verdictLine(criteria)
  // As the contract writes it: 'a1: broken' is about A1, unless the contract has an a1 of its own.
  const idOf = (id) => (criteria.find((c) => c.id === id) ?? criteria.find((c) => c.id.toLowerCase() === id.toLowerCase())).id
  return String(reply).split('\n').flatMap((line) => {
    const [, id, word] = verdict.exec(line) ?? [], said = word?.toLowerCase()
    if (said === undefined ? !DEPARTURE_LINE.test(line) : said === 'held') return []
    return [{ line: line.trim(), ...(said === 'broken' ? { broken: idOf(id) } : {}), ...(said === 'unproven' ? { unproven: idOf(id) } : {}) }]
  })
}

/** The test a finding names, as its tester wrote it: 'test: file::name', 'tests: a::b, a::c' or 'failing test a::b'. 'test: none' names none. */
const NAMED_TEST = /\btests?[*_\x60]*[ \t]*:[\s*_\x60]*(?!(?:none|no|n\/a|nothing)\b)[\w./[]|\btests?\b.*\w::\w/i
/** What it names, up to the end of the line: a test's name may have spaces. 'tests::a' and 'Test::a' are parts of a name. */
function testOf(line) {
  const after = [...line.matchAll(/(?<![\w:.])tests?[*_\x60]*[ \t]*:(?!:)[\s*_\x60]*/gi)].map((m) => line.slice(m.index + m[0].length))
  const at = after.find((text) => text.includes('::')) ?? /\btests?\b.*?([^\s:()'"\x60]+::.+)$/i.exec(line)?.[1] ?? after.at(-1)
  // In code marks, the name ends where they do.
  const name = at !== undefined && line.at(line.lastIndexOf(at) - 1) === '`' ? at.split('`')[0] : at
  return name?.replace(/[\s.,;*_\x60]+$/, '').replace(/^([^(]*)\)$/, '$1').slice(0, 300)
}
/**
 * The tests that show a must line, at its end and in Hookah's own form, so that what a reviewer says of a test is never taken
 * for one of them (0179 row 10): 'must A1: no rows [test: a.js::none]'.
 */
const SHOWN = / \[test: (.+)\](?=$| \(not answered in this review\)$)/
export const withoutTests = (line) => line.replace(SHOWN, '')
const isShown = (line) => SHOWN.test(line)
/** The line with its tests, three at most; where it ends with nothing but them already, they stand there once. */
function withTests(text, tests) {
  if (tests.length === 0) return text
  const at = text.search(/[\s,;([*_\x60]*(?<![\w:.])tests?[*_\x60]*[ \t]*:(?!:)/i), said = at > 0 ? text.slice(at) : ''
  const rest = tests.reduce((left, test) => left.replaceAll(test, ''), said).replace(/tests?[*_\x60]*[ \t]*:/i, '')
  const own = said !== '' && !/\w/.test(rest) ? text.slice(0, at) : text
  return `${own.replace(/[\s.;,]+$/, '')} [test: ${tests.slice(0, 3).join('; ')}${tests.length > 3 ? `; and ${tests.length - 3} more` : ''}]`
}
/** The line that counts the tests, or says that none could run; 'tests: a::b' below a finding names its tests. */
const COUNT_LINE = new RegExp(String.raw`${LEAD}tests[*_\x60]*[ \t]*:[\s*_\x60]*(?!\s*\S*::)(.*)$`, 'i')
const NONE_RAN = /(?:\b(?:none|no tests?|nothing) (?:could|can)(?: be)? run\b|^(?:could not|cannot|can't|couldn't) (?:be )?run\b)(?:[\s,:;.*_\x60—–-]*(?:and why\b|because\b)?)*(.*)$/i
/**
 * The tester's reply (0179 rows 7-9): { reply: its findings that name a test, one a line, why? } — why when it found none and
 * could run none, or says that some fail and names none of them.
 * A finding may go on in the lines below it, up to an empty one, and its test may stand below that.
 */
export function readTests(reply, criteria) {
  const found = []
  let last, open = false, why
  for (const line of String(reply).split(/\r?\n/)) {
    const count = COUNT_LINE.exec(line)?.[1], [finding] = openLines(line, criteria)
    if (count !== undefined) {
      const none = NONE_RAN.exec(count)?.[1].trim(), fail = /\b([1-9]\d*)\D{0,12}\bfail/i.exec(count)?.[1]
      if (none !== undefined) why = `no test could be run${none === '' ? '' : `: ${none.slice(0, 200)}`}`
      else if (fail !== undefined) why ??= `it says that ${fail} of its tests fail, and names none of them in a form Hookah reads`
      open = false
    } else if (finding !== undefined || verdictLine(criteria).test(line)) {
      // What it could not test is no finding of its tests.
      open = finding !== undefined && finding.unproven === undefined
      if (open) found.push(last = [line.trim()])
      else last = undefined
    } else if (line.trim() === '') open = false
    else if (open || new RegExp(`${LEAD}tests?[*_\x60]*[ \t]*:`, 'i').test(line)) last?.push(line.trim())
  }
  const named = found.map((lines) => lines.join(' ')).filter((line) => NAMED_TEST.test(line))
  return { reply: named.join('\n'), ...(why === undefined || named.length > 0 ? {} : { why }) }
}

/**
 * What several reviewers of one change found, numbered for the sorter (0174 row 10): R2.3 is the third line of reviewer 2.
 * An unproven criterion is no finding, so it has no number.
 * @param {readonly { reply: string, tests?: boolean }[]} replies in the order of the reviewers; one that gave none has an empty reply; `tests`: the tester's, whose lines name a test
 * @param {readonly { id: string }[]} criteria
 */
export const numberLines = (replies, criteria) => replies.flatMap(({ reply, tests }, i) =>
  openLines(reply, criteria).filter((l) => !l.unproven).map((l, n) => ({ id: `R${i + 1}.${n + 1}`, reviewer: i + 1, ...l, ...(tests ? { test: testOf(l.line) } : {}) })))

/**
 * The brief of the sorter, who makes one list of what several reviewers found (0174 rows 10, 11).
 * @param {ReturnType<typeof numberLines>} lines
 * @param {readonly { name: string, path?: string }[]} replies each reviewer's name, and where its full reply is
 * @param {string} [tests] the folder of the tests the tester's lines name
 */
export function sortBrief({ worktree, baseCommit, contract }, lines, replies, tests) {
  const old = lines.some((l) => l.reviewer === 0)
  return [
    'Several reviewers read one change. Make one list of what they found. You are read-only: change nothing.',
    `Worktree: ${worktree}`,
    `Read the change with: git -C ${worktree} diff ${baseCommit}, and git -C ${worktree} status for files not committed.`,
    contractText(contract),
    '',
    'What they found, each line with its number:',
    ...lines.map(({ id, line }) => `${id} ${line}`),
    '',
    `Their full replies, with the evidence: ${replies.flatMap(({ name, path }, i) => (path === undefined ? [] : [`R${i + 1} (${name}): ${path}`])).join('; ')}.`,
    ...(old ? ['The lines R0 are what the review before these left to fix: one that is fixed since is wrong.'] : []),
    '',
    'Check each line against the code. Look for nothing new, and run no test suite.',
    ...(lines.some((l) => l.test !== undefined) ? [`A line of the tester names a test in ${tests}. Run that test alone. It is wrong when the test passes, or asks for something neither the contract nor the spec says and the base commit did not do.`] : []),
    "Answer one line for each problem, and put the numbers of all lines that report the same problem in it: 'must | minor | known | wrong (R1.2, R3.1): what goes wrong and when, path:line'. When it breaks an acceptance criterion, put the criterion's id before the colon: 'must (R1.2) A3: what goes wrong and when, path:line'.",
    ...MEANINGS,
    'wrong: the code shows that it does not happen; name the line that shows it.',
    'When you cannot tell, write must. Two problems with one cause but different fixes are two lines.',
    'Every number is in at least one line; a number you leave out counts as must.',
    'Your last message is the whole answer: Hookah reads it from there.',
  ].join('\n')
}

// The word, then nothing but numbers in brackets: 'wrong (R2.1, not R2.2)' says something else, so it sorts neither.
const SORTED_LINE = new RegExp(String.raw`^[#|]*[ \t]*${LEAD.slice(1)}(must|minor|known|wrong)[*_\x60]*[ \t]*:?[ \t]*[([]((?:[\s,;&*_\x60]|and|R\d+\.\d+)+)[)\]](.*)$`, 'i')

/**
 * The sorter's answer as one list (0174 row 12). Nothing it leaves out is lost: a number it does not name, or names with
 * no words, comes back as must in the reviewer's own, and so does every line when it sorted none. So does a criterion
 * reviewer 1 called broken when the sorter calls it anything but must.
 * @param {ReturnType<typeof numberLines>} lines
 * @param {readonly { id: string }[]} criteria
 * @returns {{ must: object[], rest: object[], left: number }} each entry { word, ids, criteria, text }; left: how many lines the answer did not sort
 */
export function parseSort(answer, lines, criteria) {
  const byId = new Map(lines.map((l) => [l.id, l])), said = []
  let last
  for (const line of String(answer ?? '').split(/\r?\n/)) {
    const [, word, numbers, text] = SORTED_LINE.exec(line) ?? []
    if (word !== undefined) said.push(last = { word: word.toLowerCase(), numbers: numbers.toUpperCase().match(/R\d+\.\d+/g) ?? [], text })
    // A problem may go on in the lines below it, up to an empty one.
    else if (line.trim() === '') last = undefined
    else if (last !== undefined) last.text += ` ${line.trim()}`
  }
  const seen = new Set(), entries = []
  for (const { word, numbers, text } of said) {
    const ids = [...new Set(numbers)].filter((id) => byId.has(id) && (word === 'must' || byId.get(id).reviewer !== 1 || byId.get(id).broken === undefined))
    const [named, words] = namedFirst(text, criteria)
    if (ids.length === 0 || words === '') continue
    ids.forEach((id) => seen.add(id))
    const broken = word === 'must' ? ids.map((id) => byId.get(id).broken) : []
    // The test that shows it goes to the thread with it, whatever the sorter wrote (0179 row 10).
    const shown = withTests(words, word === 'must' ? [...new Set(ids.flatMap((id) => byId.get(id).test ?? []))] : [])
    entries.push({ word, ids, criteria: criteria.map((c) => c.id).filter((id) => named.includes(id) || broken.includes(id)), text: shown })
  }
  const left = lines.filter((l) => !seen.has(l.id)).map((l) => ({ word: 'must', ids: [l.id], criteria: l.broken === undefined ? [] : [l.broken], text: withTests(l.line, l.test === undefined ? [] : [l.test]) }))
  const all = [...entries, ...left]
  return { must: all.filter((e) => e.word === 'must'), rest: all.filter((e) => e.word !== 'must'), left: left.length }
}

/** The criteria a sorted line starts with, as in 'A1, A3: what goes wrong', and the words after them. */
function namedFirst(text, criteria) {
  const EDGE = /^[\s:,;/&()[\]*_\x60—–-]+/, named = []
  let rest = text.replace(EDGE, '')
  for (;;) {
    const found = criteria.find((c) => rest.slice(0, c.id.length).toLowerCase() === c.id.toLowerCase() && !/^[\w.]*\w/.test(rest.slice(c.id.length)))
    // Only what stands apart from the words: 'A1 is red' is a sentence, 'A1: red' names a criterion.
    if (found === undefined || !/^[*_\x60)\]]*[ \t]*(?:[:,/&—–-]|and\b)/.test(rest.slice(found.id.length))) return [named, rest.trim()]
    named.push(found.id)
    rest = rest.slice(found.id.length).replace(EDGE, '').replace(/^and\b\s*/, '')
  }
}

/** What a single reviewer of a first review left to fix, in the form of a list's must lines, for the next brief (0174 row 13). */
export const mustOf = (reply, criteria) => openLines(reply, criteria).filter((l) => l.unproven === undefined)
  .map((l) => sortedLine({ word: 'must', criteria: l.broken === undefined ? [] : [l.broken], text: withoutBullet(l.line) }))

const withoutBullet = (line) => line.replace(/^[\s>|#]*(?:(?:[-*+]|\d+[.)])\s+)?/, '').trim()
const KIND = '(?:contradicts|omits|adds|settles|weakens|defect)'
// A line that says there is nothing. 'None is passed ...' and 'no check on ...' say something.
const NOTHING = new RegExp(String.raw`^(?:${KIND}[*_\x60]*[ \t]*:)?[\s*_\x60]*(?:n/a|\d+[ \t]*(?:[,;.][ \t]*(?:must|minor|known)\b.*)?|(?:none|nothing|no (?:new |other |further )?(?:defects?|findings?|issues?|problems?|departures?))(?: (?:found|new|else|left|were found|in what changed|since\b.*))*)?[\s.;*_\x60|]*$`, 'i')
// The word a line begins with, and what follows it: 'must defect: ...', '[minor] adds: ...', '| must | ...'.
const WORDED_LINE = /^[\s>|#]*(?:(?:[-*+]|\d+[.)])\s+)?[[(*_`]*(must|minor|known)\b[\])*_`]*(.*)$/i
// 'defect (minor): ...', 'defect [must]: ...'
const WORD_INSIDE = /^([^:]{0,40}?)[ \t]*[[(][ \t]*(must|minor|known)[ \t]*[\])]/i
const NAMES = String.raw`M\d+[*_\x60]*(?:(?:[ \t]*(?:,|/|&|\band\b|\bto\b|[-–]))+[ \t]*[*_\x60]*M\d+[*_\x60]*)*`
const ANSWER_LINE = new RegExp(String.raw`^[\s>|#([*_\x60]*(?:(?:[-*+]|\d+[.)])[ \t]+)?[([*_\x60]*(${NAMES})(?![\w.])(.*)$`, 'i')
const NEXT_ANSWER = /[,;][ \t]*(?=[*_`]*M\d+[*_`]*[ \t]*[:—–-])/i
const UNANSWERED = ' (not answered in this review)'

/** 'M1-M3 and M5' as its names. */
const namesOf = (text) => text.toUpperCase().replace(/M(\d+)[*_`\s]*(?:-|–|TO)[*_`\s]*M(\d+)/g, (all, from, to) => (
  to - from > 0 && to - from < 100 ? Array.from({ length: to - from + 1 }, (_, i) => `M${+from + i}`).join() : all)).match(/M\d+/g)
/** What an answer on a must line comes to: fixed only when it says so without reserve. */
function answerOf(said) {
  const text = said.replace(/^[\s*_`]*\([^)]*\)/, '').replace(/^[\s*_`]*must\b[^:]*:/i, '').replace(/^[\s*_`:|=—–-]+/, '')
  const fixed = /^(?:(?:is|are|all|both|now|has|have|been|was)\s+)*fixed\b(.*)$/i.exec(text)
  if (fixed !== null) return /^[\s*_`]*\?|\b(?:in part|partly|partially|but|except|however|still (?:there|open|wrong|broken|fails?|crash\w*))\b/i.test(fixed[1]) ? 'still' : 'fixed'
  if (/^not an? (?:defect|bug|problem|issue)\b/i.test(text)) return 'wrong'
  return /^(minor|known|wrong)\b/i.exec(text)?.[1].toLowerCase() ?? (/^(?:still|not|no|partly|partially|unfixed|open)\b/i.test(text) ? 'still' : 'other')
}

/**
 * A later reviewer's reply (0174 rows 13, 16): { review, as withFindings gives it, rest, its lines not to be sent back, and
 * plain, the reply without the words before its lines }. A must line of the last review stays until the reply says that it
 * is fixed, minor, known or wrong, or holds the criteria it names. A new line is must unless it says otherwise, and a broken
 * criterion always is. Undefined when no line names a criterion.
 * @param {readonly string[]} lastMust the must lines its brief listed, M1 first
 */
export function readLater(reply, criteria, lastMust = []) {
  const verdict = verdictLine(criteria), answers = new Map(), fresh = [], rest = []
  const ids = criteria.map((c) => c.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')
  const idsOf = (text) => [...new Set((text.match(new RegExp(ids, 'gi')) ?? []).map((id) => (criteria.find((c) => c.id === id) ?? criteria.find((c) => c.id.toLowerCase() === id.toLowerCase())).id))]
  const NAMED = new RegExp(String.raw`^((?:${KIND}[*_\x60]*[ \t]*:?)?)[\s([*_\x60]*((?:${ids})(?:(?:,| and)[ \t]*(?:${ids}))*)[)\]*_\x60]*[ \t]*[:|—–][ \t]*(?=\S)(.*)$`, 'i')
  const add = (word, text) => {
    if (NOTHING.test(text)) return
    const [, id, said] = verdict.exec(text) ?? []
    if (id !== undefined && said.toLowerCase() !== 'broken') return
    // 'A1: broken — M1' tells of a line that is answered on its own.
    if (id !== undefined && lastMust.length > 0 && /broken[\s*_`:—–-]*(?:see |by |as )?\(?M\d+(?:(?:,| and|\s)+M\d+)*[\s.)*_`]*$/i.test(text)) return
    const [, kind, named, what] = (id === undefined ? NAMED.exec(text) : null) ?? []
    const entry = { word: id === undefined ? word : 'must', criteria: idsOf(id ?? named ?? ''), text: named === undefined ? text : kind === '' ? what : `${kind.replace(/[\s:]+$/, '')}: ${what}` }
    const list = entry.word === 'must' ? fresh : rest
    if (!list.some((e) => sortedLine(e) === sortedLine(entry))) list.push(entry)
  }
  // A test's name may be a sentence: 'fixed — a.js::keeps all but the last passes' has no reserve.
  const tests = lastMust.flatMap((line) => SHOWN.exec(line)?.[1].split('; ') ?? []).flatMap((test) => [test, ...test.split('::').slice(-1).filter((name) => name.includes(' '))])
  const unnamed = (said) => tests.reduce((left, test) => left.replaceAll(test, ''), said)
  // A word, or a kind, with nothing after it: what follows is its text, or its bullets.
  let head
  const plain = String(reply).split(/\r?\n/).map((line) => {
    if (line.trim() === '') { if (head !== undefined) head.gap = true; return '' }
    if (MEANINGS.includes(line.trim())) return ''
    if (lastMust.length > 0 && ANSWER_LINE.test(line) && !verdict.test(line)) {
      let names = []
      for (const part of line.split(NEXT_ANSWER)) {
        const [, named = '', said = ''] = ANSWER_LINE.exec(part) ?? []
        names.push(...namesOf(named) ?? [])
        if (!/\w/.test(said)) continue
        const answer = answerOf(unnamed(said))
        for (const name of names) if (!answers.has(name) || answers.get(name) === 'other' || answer === 'still') answers.set(name, answer)
        names = []
      }
      head = undefined
      return ''
    }
    const [, word, after] = WORDED_LINE.exec(line) ?? []
    // After the word: a kind, a criterion, 'fix', then a colon, a dash or the next cell. Without one it is prose.
    const [, label, said] = /^[\s,/-]*((?:(?!\s[—–-]\s)[^:|—–]){0,60}?)[ \t]*(?:[:|—–]|\s-\s)[ \t]*(.*)$/.exec(after ?? '') ?? []
    if (word !== undefined && (said !== undefined || after.trim() === '')) {
      const kind = new RegExp(String.raw`^(?:new |another )?[([]?(${KIND})[)\]]?((?:[ \t].*)?)$`, 'i').exec(label ?? ''), named = NAMED.exec(withoutBullet(after))
      const text = named !== null ? withoutBullet(after) : kind !== null ? `${kind[1]}${kind[2]}: ${said}` : /^(?:fix)?$/i.test(label ?? '') ? said ?? '' : `${label}: ${said}`
      head = /^[\s*_`]*$/.test(said ?? '') ? { word: word.toLowerCase(), kind: kind?.[1] } : undefined
      if (head === undefined) add(word.toLowerCase(), text.trim())
      return text.trim()
    }
    const inside = WORD_INSIDE.exec(line)
    const text = withoutBullet(inside === null ? line : line.replace(WORD_INSIDE, '$1')), bullet = /^[\s>]*(?:[-*+]|\d+[.)])\s/.test(line)
    const under = head !== undefined && (bullet || !head.gap) ? head : undefined
    if (openLines(text, criteria).length > 0) add(inside?.[2].toLowerCase() ?? under?.word ?? 'must', text)
    else if (under !== undefined && !verdict.test(text)) add(under.word, under.kind === undefined ? text : `${under.kind}: ${text}`)
    // A kind has one text, a word as many bullets as come.
    if (under === undefined || under.kind !== undefined || !bullet) head = undefined
    return text
  }).join('\n')
  const review = parseReview(plain, criteria)
  if (review === undefined) return undefined
  const LAST = new RegExp(String.raw`^must(?: ((?:${ids})(?:, (?:${ids}))*))?: ([^]*)$`)
  const still = lastMust.flatMap((line, i) => {
    const answer = answers.get(`M${i + 1}`), [, named = '', text = line.replace(/^must:? /, '')] = LAST.exec(line) ?? []
    const entry = { word: 'must', criteria: named === '' ? [] : named.split(', '), text: text.replace(UNANSWERED, '') }
    if (['minor', 'known', 'wrong'].includes(answer)) rest.push({ ...entry, word: answer })
    // A verdict of held on all it names answers for one that got no answer.
    else if (answer === undefined && (entry.criteria.length === 0 || !entry.criteria.every((id) => review.held.includes(id)))) return [{ ...entry, text: `${entry.text}${UNANSWERED}` }]
    else if (answer === 'still' || answer === 'other') return [entry]
    return []
  })
  const own = fresh.filter((e) => !still.some((s) => sortedLine(s) === sortedLine(e)))
  // Counted as this review's are its own findings, not what an earlier one counted.
  return { review: { ...withFindings(review, { must: [...still, ...own], rest }), departures: own.filter((e) => e.criteria.length === 0).length }, rest, plain }
}

/** Several reviewers' findings on top of what reviewer 1 said of each criterion: what a must line names is broken (0174 rows 12, 13). */
export function withFindings(review, list) {
  const broken = new Set([...review.broken, ...list.must.flatMap((e) => e.criteria)])
  const but = (ids) => ids.filter((id) => !broken.has(id))
  return {
    held: but(review.held), broken: [...broken], unproven: but(review.unproven), missing: but(review.missing),
    departures: list.must.filter((e) => e.criteria.length === 0).length, must: list.must.map(sortedLine), minor: list.rest.filter((e) => e.word === 'minor').length,
  }
}

/** One entry of the list as a line: 'must A3: what goes wrong'. */
export const sortedLine = ({ word, criteria, text }) => {
  const ids = criteria.join(', ')
  return ids === '' ? `${word}: ${text}` : text.startsWith(`${ids}:`) ? `${word} ${text}` : `${word} ${ids}: ${text}`
}

const atMost4000 = (text) => (text.length > 4000 ? `${text.slice(0, 4000)} […]` : text)

/**
 * The Review part when several reviewed, or one later (0174 rows 9, 12-14): the counts, who did not answer, the must lines, what
 * reviewer 1 could not prove, and where the rest is.
 * @param {{ review: ReturnType<typeof withFindings>, first: string, criteria: readonly { id: string }[], left: number, total: number,
 *   missing: readonly string[], asked: number, minorPath?: string, path: string, tests?: string }} of `tests`: the folder of the tester's tests; `first` is reviewer 1's reply; `left` of
 *   the `total` numbered lines the sorter did not sort
 */
export function listLines({ review, first, criteria, left = 0, total = 0, missing = [], asked, minorPath, path, tests }) {
  const unproven = openLines(first, criteria).filter((l) => review.unproven.includes(l.unproven)).map((l) => l.line)
  // Whole lines only: each must line is to be sent back, so one that has no room here is named as missing.
  const all = [...review.must, ...unproven]
  let room = 12000
  const shown = all.filter((line) => (room -= line.length + 1) >= 0)
  return [
    `Review: ${reviewCounts(review, [review.must.length && `${review.must.length} must fix`, review.minor && `${review.minor} minor`])}.`,
    ...(missing.length === 0 ? [] : [`Reviewers: ${asked - missing.length} of ${asked} answered; missing: ${missing.join(', ')}.`]),
    ...(total < 2 || left === 0 ? [] : [left === total ? 'Not sorted: these are the reviewers\' own lines, and some may be minor or tell of the same problem.' : `${left} of the reviewers' ${total} lines were not sorted and stand here in their own words.`]),
    ...shown,
    ...(shown.length === all.length ? [] : [`${all.length - shown.length} more lines are in the full ${asked === 1 ? 'reply, the must lines at its' : 'replies, the must lines at their'} top.`]),
    ...(tests !== undefined && review.must.some(isShown) ? [`Tests that show it: ${tests}`] : []),
    ...(minorPath === undefined ? [] : [`Minor, not to be sent back: ${minorPath}`]),
    `Full ${asked === 1 ? 'reply' : 'replies'}: ${path}`,
  ].join('\n')
}

/** What a review comes to, as the first line of a Review part says it; `found`: how it counts what no criterion covers. */
const reviewCounts = (review, found) => [
  review.held.length && `${review.held.length} held (${review.held.join(', ')})`,
  review.broken.length && `${review.broken.length} broken`,
  review.unproven.length && `${review.unproven.length} unproven`,
  ...found,
  review.missing.length && `not named: ${review.missing.join(', ')}`,
].filter(Boolean).join(', ') || 'nothing found'

/**
 * The Review part of a done report Hookah had reviewed (0147 row 4): the counts, then the reply's lines that need an
 * answer, as the reviewer wrote them, then where the whole reply is.
 * @param {string} reply @param {ReturnType<typeof parseReview>} review @param {readonly { id: string }[]} criteria @param {string} path
 */
export function reviewLines(reply, review, criteria, path) {
  const counts = reviewCounts(review, [review.departures && `${review.departures} departure${review.departures === 1 ? '' : 's'}`])
  const open = openLines(reply, criteria).map(({ line }) => line).join('\n')
  return [`Review: ${counts}.`, ...(open === '' ? [] : [atMost4000(open)]), `Full reply: ${path}`].join('\n')
}

// A line that reports a failure in common test runners' output (0122 row 11).
const FAILING_LINE = /\b(not ok|fail(ed|ure|s)?|error|assert\w*|expected|actual|received)\b|[✗✖×]/i

/**
 * A failed check's output in at most 2000 characters (0122 row 11): its failing lines, each with the line before and
 * the two after, then its last 15 lines; the failing lines give way first. Stdout, a '[stderr]' line and stderr are
 * read as one stream; with no failing line it is that stream's last 2000 characters.
 * @param {string} stdout
 * @param {string} stderr
 */
export function failurePacket(stdout, stderr) {
  const text = `${stdout}${stderr === '' ? '' : `\n[stderr]\n${stderr}`}`
  const lines = text.replace(/\n+$/, '').split('\n')
  const picked = new Set()
  lines.forEach((line, i) => {
    if (FAILING_LINE.test(line)) for (let j = i - 1; j <= i + 2; j++) if (j >= 0 && j < lines.length) picked.add(j)
  })
  if (picked.size === 0) return text.slice(-2000)
  const failing = [...picked].sort((a, b) => a - b).slice(0, 40).map((i) => lines[i].slice(0, 200))
  const last = `Last lines:\n${lines.slice(-15).join('\n').slice(-1988)}`
  while (failing.length > 0 && `Failing lines:\n${failing.join('\n')}\n${last}`.length > 2000) failing.pop()
  return failing.length === 0 ? last : `Failing lines:\n${failing.join('\n')}\n${last}`
}

// The report's Verified line, with the Markdown STATUS_LINE tolerates.
const VERIFIED_LINE = /^[ \t]*(?:[-*>][ \t]+)?[*_]{0,2}Verified[*_]{0,2}:/gim

// Not \b: Markdown's _not run_ has no word boundary at its underscores.
const NOT_RUN = /(?<!\p{L})(?:can)?not[ -]run(?!\p{L})/iu

/**
 * Ids of the thread's own criteria the summary's Verified section gives a result for (0143 rows 7, 9): the text from its
 * last Verified line to its end, where each id, a whole word (A1 is not A10), is answered by the text up to the next id.
 * @param {readonly { id: string, by?: string }[]} criteria
 * @param {string | undefined} text - the turn's last assistant text.
 */
export function criteriaNamed(criteria, text) {
  const line = [...String(text ?? '').matchAll(VERIFIED_LINE)].at(-1)
  if (line === undefined || criteria.length === 0) return []
  const section = text.slice(line.index + line[0].length)
  if (/^[^\p{L}\p{N}]*not[ -]run(?!\p{L})/iu.test(section)) return []
  // The longest id first, so an id that begins another never cuts it short.
  const any = criteria.map((c) => c.id).sort((a, b) => b.length - a.length).map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const found = [...section.matchAll(new RegExp(`(?<![\\p{L}\\p{N}_])(?:${any})(?![\\p{L}\\p{N}_])`, 'gu'))]
  const shown = new Set()
  let result = false
  for (let i = found.length - 1; i >= 0; i--) {
    const said = section.slice(found[i].index + found[i][0].length, found[i + 1]?.index)
    // Ids in a row (A1/A2/A3 pass) share the answer after the last of them.
    if (/[\p{L}\p{N}]/u.test(said.replace(/\b(?:and|to)\b/gi, ''))) {
      // Its first clause answers for it, or a later one that opens with 'not run'; other prose may say it of something else
      // (p1#5). A quoted command is one word: its own ';' ends no clause.
      const [answer, ...later] = said.replace(/`[^`\n]*`/g, 'command').replace(/^[^\p{L}\p{N}]+/u, '').split(/[;\n]|\.(?=\s|$)/)
      const notRun = NOT_RUN.test(answer) || later.some((clause) => /^[^\p{L}\p{N}]*(?:(?:was|did|could) )?(?:can)?not[ -]run(?!\p{L})/iu.test(clause))
      // Hookah runs the project's check, not the thread (0136 row 3).
      result = !notRun || /project check/i.test(answer)
    }
    if (result) shown.add(found[i][0])
  }
  return criteria.filter((c) => c.by === undefined && shown.has(c.id)).map((c) => c.id)
}

const GRADES = ['LOCKED', 'ASSUMED', 'OPEN']

// Who settles a criterion the reviewer does not, by criteria[].by (0143 row 1).
const SETTLERS = Object.freeze({ ci: 'CI', owner: 'the owner' })

/**
 * A spawn's contract fields, checked (0122 row 1): only the fields given, so an escalation can replace some of a
 * failed thread's; undefined when none is given. An empty spec is unset.
 * @param {{ spec?: unknown, decisions?: unknown, scope?: unknown, criteria?: unknown }} args
 * @returns {{ spec?: string, decisions?: { id: string, grade: string, text: string }[], scope?: string[], criteria?: { id: string, text: string, check: string, by?: 'ci' | 'owner' }[] } | undefined}
 */
export function checkContract({ spec, decisions, scope, criteria }) {
  const contract = {}
  if (spec !== undefined && spec !== '') {
    if (typeof spec !== 'string' || spec.trim() === '') throw new Error('spec must be a path')
    contract.spec = spec.trim()
  }
  if (decisions !== undefined) {
    if (!Array.isArray(decisions)) throw new Error('decisions must be a list')
    contract.decisions = items(decisions, 'decision', (d, id) => {
      if (!GRADES.includes(d.grade)) throw new Error(`decision ${id} needs a grade of LOCKED, ASSUMED or OPEN`)
      if (!filled(d.text)) throw new Error(`decision ${id} needs its text`)
      return { id, grade: d.grade, text: d.text.trim() }
    })
  }
  if (scope !== undefined) {
    if (!Array.isArray(scope) || !scope.every(filled)) throw new Error('scope must be a list of globs')
    contract.scope = scope.map((glob) => glob.trim())
  }
  if (criteria !== undefined) {
    if (!Array.isArray(criteria) || criteria.length < 1 || criteria.length > 30) throw new Error('criteria must list 1 to 30 items')
    contract.criteria = items(criteria, 'criteria', (c, id) => {
      if (!filled(c.text) || !filled(c.check)) throw new Error(`criteria ${id} needs text and a check`)
      if (![undefined, '', 'reviewer', 'ci', 'owner'].includes(c.by)) throw new Error(`criteria ${id}: by must be reviewer, ci or owner`)
      if (c.inputs !== undefined && typeof c.inputs !== 'string') throw new Error(`criteria ${id}: inputs must be text`)
      return { id, text: c.text.trim(), check: c.check.trim(), ...(filled(c.inputs) ? { inputs: c.inputs.trim() } : {}), ...(c.by === 'ci' || c.by === 'owner' ? { by: c.by } : {}) }
    })
    if (contract.criteria.every((c) => c.by !== undefined)) throw new Error('criteria must leave at least one to the reviewer')
  }
  return Object.keys(contract).length === 0 ? undefined : contract
}

/** Refuses a rule for any input that does not say which inputs are real: no change can be shown to meet it (0173 row 9). */
export function checkInputs(criteria) {
  const open = criteria.find((c) => c.by === undefined && c.inputs === undefined && /\bfor (every|any|all)\b/i.test(c.text))
  if (open !== undefined) throw new Error(`criterion ${open.id} speaks for any input: name in inputs what really produces them, or state the cases it is for`)
}

const filled = (value) => typeof value === 'string' && value.trim() !== ''

/** A list's entries, each with a non-empty id without whitespace, unique in the list, then shaped by `entry`. */
function items(list, kind, entry) {
  const seen = new Set()
  return list.map((item) => {
    const id = typeof item?.id === 'string' ? item.id : ''
    if (id === '' || /\s/.test(id)) throw new Error(`${kind} id must be non-empty, without spaces`)
    if (seen.has(id)) throw new Error(`${kind} id ${id} is used twice`)
    seen.add(id)
    return entry(item, id)
  })
}

/**
 * The contract as the thread's first message gives it after the task, criteria last (0122 row 2); '' without one.
 * @param {{ spec?: string, decisions?: readonly { id: string, grade: string, text: string }[], scope?: readonly string[], criteria?: readonly { id: string, text: string, check: string, by?: string }[] } | undefined} contract
 */
export function contractText(contract) {
  if (contract === undefined) return ''
  return [
    contract.decisions?.length ? ['Decisions:', ...contract.decisions.map((d) => `${d.id} ${d.grade}: ${d.text}`)].join('\n') : '',
    contract.scope?.length ? `Change only: ${contract.scope.join(', ')}` : '',
    contract.spec ? `Spec: ${contract.spec}` : '',
    contract.criteria?.length ? ['Acceptance criteria (name each under Verified):', ...contract.criteria.map((c) => `${c.id}: ${c.text}; check: ${c.check}${c.inputs === undefined ? '' : `; inputs: ${c.inputs}`}${c.by === undefined ? '' : `; settled by ${SETTLERS[c.by]}`}`)].join('\n') : '',
  ].filter(Boolean).join('\n')
}

/** The report's usage line for a ledger delta, or '' when it counts nothing (0106 row 10). */
function usageLine(delta, prices) {
  let uncached = 0, hit = 0, out = 0
  for (const periods of Object.values(delta ?? {})) {
    for (const b of Object.values(periods)) {
      uncached += b.miss + b.write
      hit += b.hit
      out += b.out
    }
  }
  if (uncached + hit + out === 0) return ''
  const { cost } = usageCost(prices, delta)
  return `\nUsage since the last report: ${uncached} uncached, ${hit} cached, ${out} out${cost === undefined ? '' : `, $${cost.toFixed(4)}`}`
}

/** 157M, 5.6M or 160K. */
export const inTokens = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace(/\.0$/, '')}M` : `${Math.round(n / 1000)}K`)
/** Every token some ledgers count: sent, from the cache or not, and received. */
export const allTokens = (...ledgers) => ledgers.flatMap((ledger) => Object.values(ledger ?? {}).flatMap((periods) => Object.values(periods)))
  .reduce((sum, b) => sum + b.miss + b.hit + b.write + b.out, 0)

// The line below as it can read, so that a thread's own words that begin the same stay.
const SO_FAR = /^So far: (?:[\d.]+[MK] tokens, (?:\$[\d.]+, )?)?\d+ turns?(?:, \d+ reviews?)?(?:; the change is \+\d+ -\d+ in \d+ files?)?$/
/** A report without what the work has cost: for a thread, whose words reach commits and pull requests. */
export const withoutFigures = (text) => text.split('\n').filter((line) => !SO_FAR.test(line) && !line.startsWith('Usage since the last report: ')).join('\n')

/** What the task has taken since it began, for whoever weighs one more round (0173 row 16); a figure not known is left out. */
function soFarLine(soFar, prices) {
  if (soFar === undefined) return ''
  const { usage, turns, reviews, change } = soFar
  const { cost } = usageCost(prices, ...usage)
  const tokens = allTokens(...usage), many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
  const figures = [tokens > 0 && `${inTokens(tokens)} tokens`, tokens > 0 && cost !== undefined && `$${cost.toFixed(2)}`, many(turns, 'turn'), reviews !== undefined && many(reviews, 'review')].filter(Boolean).join(', ')
  return `\nSo far: ${figures}${change === undefined ? '' : `; the change is +${change.added} -${change.removed} in ${many(change.files, 'file')}`}`
}

/** A summary cut to `max`, keeping its report block whole: the prose before the last Status line is what gives way. */
function cutSummary(text, max) {
  const at = text.length > max ? [...text.matchAll(STATUS_LINE)].at(-1)?.index : undefined
  if (at === undefined) return cut(text, max, 'summary')
  const block = text.slice(at)
  const room = max - block.length
  // A block that alone fills the bound is cut like any summary, so a report never grows past it.
  if (room <= 0) return cut(block, max, 'summary')
  const prose = text.slice(0, at).trimEnd()
  return prose === '' ? block : `${cut(prose, room, 'summary')}\n${block}`
}

// Tolerates the Markdown a model may wrap the line in: indent, bullet or quote, emphasis, code.
const STATUS_LINE = /^[ \t]*(?:[-*>][ \t]+)?[*_]{0,2}Status:[*_]{0,2}[ \t]*[*_`]{0,2}(done|blocked|question|working)\b/gim

/**
 * A report as the owner reads it: no tag lines, not the header's Task line, no Status line, no lines Hookah
 * appended, one blank line at most between paragraphs (0128 row 12); client/state.js keeps the same for the opened row.
 */
export function reportBody(text) {
  const lines = String(text ?? '').split('\n')
    .filter((line) => !/^<\/?thread-report\b/.test(line) && !new RegExp(STATUS_LINE.source, 'i').test(line) && !/^(No result under Verified|Not named under Verified|Usage since the last report): /.test(line) && !SO_FAR.test(line))
  const task = lines.findIndex((line) => line.startsWith('Task: '))
  return lines.filter((_, i) => i !== task).join('\n').replace(/\n\s*\n(\s*\n)+/g, '\n\n').trim()
}

/** A thread's or a pull request's title: the text's first non-empty line, whitespace collapsed, 72 characters at most (0105 row 6, 0145 row 1). */
export function prTitle(text) {
  const line = String(text ?? '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).find((l) => l !== '') ?? ''
  return line.length > 72 ? `${line.slice(0, 71)}…` : line
}

/**
 * A pull request's body: the last report as the opened row shows it, the criteria ticked where named, and where it came
 * from (0105 rows 6, 17).
 * @param {{ branch: string, lastReport?: string, lastNamed?: string[], contract?: { criteria: { id: string, text: string, by?: string }[] } }} thread
 */
export function prBody(projectName, thread) {
  const parts = [reportBody(thread.lastReport)]
  if (thread.contract !== undefined) {
    parts.push(['Criteria', ...thread.contract.criteria.map((c) => `- [${thread.lastNamed?.includes(c.id) ? 'x' : ' '}] ${c.text}${c.by === undefined ? '' : ` (settled by ${SETTLERS[c.by]})`}`)].join('\n'))
  }
  parts.push(`Opened by Hookah Harness for thread ${thread.branch} of project ${projectName}.`)
  return parts.filter((part) => part !== '').join('\n\n')
}

/** What every reply Hookah posts to a review thread starts with, before the thread's branch (0105 row 11). */
export const REPLY_PREFIX = 'Hookah (thread '

/** A review thread a round answers: unresolved, and its last comment, pending ones left out, not Hookah's reply (0105 row 9). */
export function unanswered(thread) {
  const last = thread.comments.filter((c) => !c.pending).at(-1)
  return !thread.resolved && last !== undefined && !last.body.startsWith(REPLY_PREFIX)
}

/**
 * A round's message to the thread (0105 row 10): failed checks, the conflict's base branch, and each unanswered review
 * thread under its short id, comments cut to 1,500 characters.
 * @param {{ url: string, round: number, limit: number, checks?: { name: string, workflow: string | null, state: string, url: string | null }[],
 *   base?: string, threads?: { rid: string, path: string, line?: number, comments: { author: string, body: string }[] }[] }} round
 */
export function roundText({ url, round, limit, checks = [], base, threads = [] }) {
  const lines = [`<pr-feedback pr="${url}" round="${round}" of="${limit}">`]
  if (checks.length > 0) lines.push('Failed checks:', ...checks.map((c) => `- ${c.name}${c.workflow ? ` (${c.workflow})` : ''}: ${c.state}${c.url ? `, ${c.url}` : ''}`))
  if (base !== undefined) lines.push(`Merge conflict with ${base}: merge origin/${base} into your branch and resolve it.`)
  if (threads.length > 0) lines.push('Review threads:')
  for (const t of threads) {
    lines.push(`[${t.rid}] ${t.path}${t.line ? `:${t.line}` : ''}`)
    for (const c of t.comments) lines.push(`  ${c.author}: ${c.body.length > 1500 ? `${c.body.slice(0, 1499)}…` : c.body}`)
  }
  lines.push(`Fix what is right and commit on your branch; do not push.${threads.length > 0
    ? ' In your report, under "Replies:", give one line per review thread: [R<n>] what you changed, or why not.' : ''}`, '</pr-feedback>')
  return lines.join('\n')
}

/** A round's report's 'Replies:' lines, '[R<n>] text', by id; the first line for an id wins (0105 row 11). */
export function prReplies(text) {
  const lines = String(text ?? '').split('\n')
  const at = lines.findIndex((line) => /^\s*(?:[-*]\s+)?[*_]{0,2}Replies:/i.test(line))
  const replies = new Map()
  for (const line of at < 0 ? [] : lines.slice(at + 1)) {
    const m = /^\s*(?:[-*]\s+)?\[(R\d+)\]\s*(\S.*)$/.exec(line)
    if (m !== null && !replies.has(m[1])) replies.set(m[1], m[2].trim())
  }
  return replies
}

/**
 * The status a thread's report block gives: the last `Status:` line's value, or 'unknown' (0115 row 5).
 * @param {string | undefined} text - the turn's last assistant text.
 */
export function reportStatus(text) {
  const matches = [...String(text ?? '').matchAll(STATUS_LINE)]
  return matches.length === 0 ? 'unknown' : matches.at(-1)[1].toLowerCase()
}

/**
 * Check a model override against the catalog's provider groups.
 * @param {{ groups: readonly { id: string, models: readonly { id: string, reasoning?: { efforts: readonly { id: string }[] } }[] }[] }} catalog
 * @param {{ provider: string, model: string, reasoningEffort?: string }} selection
 * @returns {string | undefined} the reason it is rejected, or undefined when the catalog lists it.
 */
export function catalogRejects(catalog, selection) {
  const group = catalog.groups.find((g) => g.id === selection.provider)
  const failure = catalog.failures?.find((f) => f.id === selection.provider)
  if (group === undefined && failure !== undefined) {
    return `provider "${selection.provider}" could not list its models: ${failure.message}`
  }
  if (group === undefined) {
    return `unknown provider "${selection.provider}"; available: ${catalog.groups.map((g) => g.id).join(', ') || 'none'}`
  }
  const model = group.models.find((m) => m.id === selection.model)
  if (model === undefined) {
    return `unknown model "${selection.model}" for provider "${selection.provider}"; available: ${group.models.map((m) => m.id).join(', ') || 'none'}`
  }
  const efforts = model.reasoning?.efforts?.map((e) => e.id) ?? []
  if (selection.reasoningEffort && !efforts.includes(selection.reasoningEffort)) {
    return `unknown reasoning effort "${selection.reasoningEffort}" for ${selection.provider}/${selection.model}; available: ${efforts.join(', ') || 'none'}`
  }
  return undefined
}
