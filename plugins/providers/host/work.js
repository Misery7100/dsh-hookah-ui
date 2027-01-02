/** One line per model call of this dsh, for what a seller costs and how fast it is (0177 row 6). Times and token counts, never a text. */
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { zstdDecompress } from 'node:zlib'

const DAY = 86400_000
const dayOf = (at) => new Date(at).toISOString().slice(0, 10)
const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/

/** The calls of the last seven days, in a file per day: two dsh may share the folder, and each only adds to it. */
export function openWork(root) {
  const folder = join(root, 'calls'), read = new Map()
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const write = (steps) => { for (const [day, rows] of Map.groupBy(steps, ({ at }) => dayOf(at))) appendFileSync(join(folder, `${day}.jsonl`), rows.map((step) => `${JSON.stringify(step)}\n`).join(''), { mode: 0o600 }) }
  return {
    add: (step) => write([step]),
    /** The calls from before this was there, out of dsh's own sessions: once, and then never again. `kindOf(sessionId)` is the kind of work of a session. */
    async past(sessions, kindOf, now = Date.now()) {
      const done = join(folder, 'past')
      if (existsSync(done)) return
      const until = this.steps(now).reduce((first, { at }) => Math.min(first, at), now), steps = new Map()
      for await (const { id, ...step } of answersIn(sessions, now - 7 * DAY)) {
        // A fork begins with its parent's answers, at their times.
        if (step.at >= now - 7 * DAY && step.at < until) steps.set(`${step.at} ${step.provider} ${step.model} ${step.out}`, { ...step, kind: kindOf(id) })
      }
      writeFileSync(done, '', { mode: 0o600 })
      write([...steps.values()])
    },
    steps(now = Date.now()) {
      const first = dayOf(now - 7 * DAY), all = []
      for (const name of readdirSync(folder).sort()) {
        const day = FILE.exec(name)?.[1], path = join(folder, name)
        if (day === undefined) continue
        if (day < first) { read.delete(name); try { unlinkSync(path) } catch {} ; continue }
        const { size } = statSync(path)
        if (read.get(name)?.size !== size) read.set(name, { size, steps: readFileSync(path, 'utf8').split('\n').flatMap((line) => { try { return line === '' ? [] : [JSON.parse(line)] } catch { return [] } }) })
        all.push(...read.get(name).steps)
      }
      return all
    },
  }
}

/** Characters of one token, about: what English text has with every usual model. */
const CHARS = 4.5
/**
 * How long a call waited and wrote. One that shows less than a third of the tokens it counts thought out of sight (Claude over
 * OpenAI's format, GPT, a summary in place of the thinking): all its time was writing. Else 28,000 tokens in 220 s look like 4,700 a second.
 */
export const paceOf = ({ wait, write, out, chars }) => out >= 20 && chars / CHARS < out / 3 ? { wait: 0, write: wait + write } : { wait, write }
/** The characters an answer shows; undefined where its content is of a kind nobody here knows. */
export const charsOf = (content) => Array.isArray(content) ? content.reduce((sum, { text, arguments: args }) => sum + (text?.length ?? 0) + (args?.length ?? 0), 0) : undefined
/** When the first of an answer came, out of the stream dsh keeps with it. */
export const firstOf = (stream) => stream?.[0]?.time ?? stream?.[0]?.time0
/**
 * The chunks of a call as they come, and once it is over well, `done({ at, wait, write, fresh, cached, out })`.
 * @param enough from how many tokens on a call that breaks off counts too, as one that reached its limit: it was made for its speed,
 * and MartLLM ends every answer that reaches its limit with a line nobody can read.
 */
export async function* timed(chunks, done, enough = Infinity) {
  const at = Date.now()
  let first, usage, ended = false, chars = 0
  for await (const chunk of chunks) {
    if (first === undefined && chunk.type.endsWith('-delta')) first = Date.now()
    if (chunk.type === 'text-delta' || chunk.type === 'reasoning-delta') chars += chunk.text.length
    if (chunk.type === 'tool-call-delta') chars += chunk.argumentsDelta?.length ?? 0
    if (chunk.type === 'usage') usage = chunk.usage
    if (chunk.type === 'finish' && chunk.reason.kind === 'error' && chars / CHARS >= enough) {
      done({ at, wait: first - at, write: Date.now() - first, fresh: 0, cached: 0, out: Math.round(chars / CHARS) })
      yield { type: 'finish', reason: { kind: 'max-tokens' } }
      return
    }
    if (chunk.type === 'finish') ended = chunk.reason.kind !== 'error' && chunk.reason.kind !== 'aborted'
    if (ended && first !== undefined && usage !== undefined) {
      const out = usage.outputTokens ?? 0
      done({ at, ...paceOf({ wait: first - at, write: Date.now() - first, out, chars }), fresh: (usage.inputTokens ?? 0) + (usage.cacheWriteTokens ?? 0), cached: usage.cacheReadTokens ?? 0, out })
      ended = false
    }
    yield chunk
  }
}

const unpack = promisify(zstdDecompress), STEP = /^.{0,40}"type":"(?:step\/start|llm\/retry-started|assistant\/message)"/
/** The answers in dsh's stored sessions that changed since then, as `timed` tells them, with the session's `id`. */
async function* answersIn(folder, since) {
  for (const name of await readdir(folder, { recursive: true }).catch(() => [])) {
    if (!/session\.v\d+\.jsonl\.zstd$/.test(name)) continue
    let lines
    try {
      if ((await stat(join(folder, name))).mtimeMs < since) continue
      lines = (await unpack(await readFile(join(folder, name)))).toString().split('\n')
    } catch { continue }
    const id = name.split(/[\\/]/).at(-2)
    let start
    for (const line of lines) {
      if (!STEP.test(line)) continue
      let event
      try { event = JSON.parse(line) } catch { continue }
      if (event.type !== 'assistant/message') { start = event.time; continue }
      const { message, usage, stream } = event.data ?? {}, { provider, model } = message?.source ?? {}, first = firstOf(stream), out = usage?.outputTokens ?? 0
      // Lanes write down their own calls, and who took them.
      if (start !== undefined && first >= start && usage && typeof provider === 'string' && typeof model === 'string' && !provider.startsWith('hookah-')) {
        yield { id, at: start, ...paceOf({ wait: first - start, write: event.time - first, out, chars: charsOf(message.content) }), fresh: (usage.inputTokens ?? 0) + (usage.cacheWriteTokens ?? 0), cached: usage.cacheReadTokens ?? 0, out, provider, model }
      }
      start = undefined
    }
  }
}
