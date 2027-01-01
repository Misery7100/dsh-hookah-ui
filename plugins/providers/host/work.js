/** One line per model call of this dsh, for what a seller costs and how fast it is (0177 row 6). Times and token counts, never a text. */
import { appendFileSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const DAY = 86400_000
const dayOf = (at) => new Date(at).toISOString().slice(0, 10)
const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/

/** The calls of the last seven days, in a file per day: two dsh may share the folder, and each only adds to it. */
export function openWork(root) {
  const folder = join(root, 'calls'), read = new Map()
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  return {
    add(step) {
      const path = join(folder, `${dayOf(step.at)}.jsonl`)
      appendFileSync(path, `${JSON.stringify(step)}\n`, { mode: 0o600 })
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

/** The chunks of a call as they come, and once it is over well, `done({ at, wait, write, fresh, cached, out })`. */
export async function* timed(chunks, done) {
  const at = Date.now()
  let first, usage, ended = false
  for await (const chunk of chunks) {
    if (first === undefined && chunk.type.endsWith('-delta')) first = Date.now()
    if (chunk.type === 'usage') usage = chunk.usage
    if (chunk.type === 'finish') ended = chunk.reason.kind !== 'error' && chunk.reason.kind !== 'aborted'
    if (ended && first !== undefined && usage !== undefined) {
      done({ at, wait: first - at, write: Date.now() - first, fresh: (usage.inputTokens ?? 0) + (usage.cacheWriteTokens ?? 0), cached: usage.cacheReadTokens ?? 0, out: usage.outputTokens ?? 0 })
      ended = false
    }
    yield chunk
  }
}
