/** What people and agents said in a project's past sessions, found through the index that DSH keeps (0176). */
import { readdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { subagentAddress } from './common.js'
import { wordTest } from './store.js'

const SHOWN = 5
const EXCERPT = 1200
const LEAD = 200
const WORDS = 8
const LIMIT = 100
const PATIENCE = 10_000
// Messages read for one search, where hits are left out for a number that is only a part of a longer one.
const READS = 30

/** Groups one word longer than these, each of them made only when all the groups it holds are among these. */
export function longerGroups(groups) {
  const known = new Set(groups.map((group) => group.join('\0')))
  return groups.flatMap((group) => groups.filter((other) => other.at(-1) > group.at(-1) && group.every((word, i) => i === group.length - 1 || word === other[i]))
    .map((other) => [...group, other.at(-1)])
    .filter((longer) => longer.every((_, i) => known.has(longer.toSpliced(i, 1).join('\0')))))
}

/** At most `max` characters of a text, from where most of the words stand together, on one line (0176 row 5). */
export function excerptOf(text, words, length = EXCERPT) {
  // Room for the two marks of what is left out.
  const max = length - 2
  const low = text.toLowerCase()
  let from = 0
  let most = 0
  for (const word of words) {
    // ponytail: only a word's first 200 places; a common word in a huge message may have a better one later.
    for (let at = low.indexOf(word), n = 0; at >= 0 && n < 200; at = low.indexOf(word, at + word.length), n++) {
      const start = Math.max(0, at - LEAD)
      const part = low.slice(start, start + max)
      const has = words.filter((one) => part.includes(one)).length
      if (has > most) [most, from] = [has, start]
    }
  }
  // A cut through a letter of two code units leaves half of it.
  const part = text.slice(from, from + max).replace(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g, '')
  return `${from > 0 ? '…' : ''}${part.trim().replace(/\s*\n\s*/g, ' ')}${from + max < text.length ? '…' : ''}`
}

export function said(app) {
  const { ctx, store } = app
  const index = () => {
    const search = ctx.get('sessionSearch')
    try { return search?.capabilities().enabled ? search : undefined } catch { return undefined }
  }

  /**
   * The folders this project's sessions began in: its home, and the same one under any other folder of the DSH home. A session
   * keeps the folder it began in, and the plugin's own folder had another name once (row 7).
   */
  function homesOf(project) {
    const homes = new Set([app.homeOf(project)])
    const dsh = process.env.DSH_HOME || join(homedir(), '.dsh')
    let names = []
    try { names = readdirSync(dsh) } catch {}
    for (const name of names) try { homes.add(realpathSync(join(dsh, name, 'projects', project.id))) } catch {}
    return [...homes]
  }

  // DSH also calls its index incomplete when a look through the stored sessions takes longer than a query waits, so that
  // counts only until it was complete once, or while DSH says how much is missing (row 8).
  let covered = false
  /** All hits of one query, and whether DSH's index may miss sessions. */
  async function ask(search, project, self, query, signal) {
    const items = []
    let done
    const request = { query, scope: { kind: 'workspace', paths: homesOf(project) }, fields: ['prompt', 'response'], excludeSessionIds: [self], limit: Math.min(LIMIT, search.capabilities().maxLimit) }
    for await (const frame of search.stream(request, { signal })) {
      // A fork's history begins with its parent's messages; those are the parent's, also when that is the session that searches.
      if (frame.type === 'matches') items.push(...frame.items.filter((hit) => hit.match.time >= hit.createdAt))
      else done = frame
    }
    covered ||= done?.complete === true
    const counts = done?.progress?.state === 'indexing' ? done.progress.counts : undefined
    return { items, more: done?.hasMore === true, complete: covered && counts === undefined, counts }
  }

  /** The messages with every word, else those with the most of them (row 4); `sure` when none can have more. */
  async function find(search, project, self, words, signal) {
    // In quotes a word is taken as it is.
    const askFor = (group) => ask(search, project, self, group.map((word) => `"${word}"`).join(' '), signal)
    const all = await askFor(words)
    if (all.items.length > 0 || words.length === 1) return { ...all, has: words.length, sure: true }
    const until = Date.now() + PATIENCE / 2
    let best = { ...all, has: 0, sure: true }
    let groups = words.slice(0, WORDS).sort().map((word) => [word])
    // Every word at once found nothing, so a group of all of them needs no second query.
    for (let has = 1; groups.length > 0 && has < words.length; has++) {
      const found = []
      const met = []
      for (const group of groups) {
        // What is known by now is worth more than the last word on it.
        if (has > 1 && Date.now() > until) { best.sure = false; break }
        const one = await askFor(group)
        if (one.items.length > 0) { met.push(group); found.push(one) }
      }
      if (found.length > 0) {
        const items = new Map()
        for (const hit of found.flatMap((one) => one.items)) if (!(items.get(hit.sessionId)?.match.time >= hit.match.time)) items.set(hit.sessionId, hit)
        best = { items: [...items.values()], more: found.some((one) => one.more), complete: found.every((one) => one.complete), counts: found.at(-1).counts, has, sure: best.sure }
      }
      if (!best.sure) break
      groups = longerGroups(met)
    }
    return best
  }

  /** The whole message of a hit and whether a person wrote it (row 6); DSH's own excerpt when it can't be read. */
  async function messageOf(hit, signal) {
    const controller = ctx.get('sessionController')
    // A hit names its parent, which a fork has as well as a subagent, and each is read by an address of its own.
    const addresses = [...(hit.parentSession === undefined ? [] : [subagentAddress(hit.sessionId, hit.parentSession)]), { kind: 'session', sessionId: hit.sessionId }]
    for (const address of addresses) {
      try {
        const page = await controller.events({ address, maxMessages: 1, beforeSeq: hit.match.seq + 1 }, signal)
        const event = page.records.map((record) => record.event).find((one) => one?.seq === hit.match.seq)
        const text = (event?.data?.message ?? event?.data)?.content?.filter((block) => block.type === 'text').map((block) => block.text).join('\n')
        // What a plugin sends in the owner's name, such as the brief of a new coordinator, has no request of a client.
        if (text) return { text, owner: event.type === 'user/message' && event.data.source?.kind === 'user' && event.data.source.rpcId !== undefined }
      } catch {}
    }
    return { text: hit.match.snippet, owner: false }
  }

  /** Whether an agent's searches look through sessions: a coordinator's and the owner's own do (row 2). */
  function hearsSessions(agent, project) {
    if (index() === undefined) return false
    if (app.coordinatedProject(agent.id) !== undefined) return true
    const header = agent.session?.header
    // A side conversation of a thread has the thread as its parent.
    return header?.origin !== 'subagent' && [agent.id, header?.parentSession].every((id) => store.data.threads[id] === undefined) && app.cwdOf(agent.session) === app.homeOf(project)
  }

  /** The second part of a search: up to five excerpts, newest first, after a line that says what they are (rows 1, 5, 6 and 8). */
  async function searchSaid(project, self, query, signal) {
    const words = [...new Set(query.toLowerCase().replace(/["\0]/g, ' ').split(/\s+/).filter(Boolean))]
    const search = index()
    if (search === undefined || words.length === 0) return ''
    const limit = AbortSignal.any([AbortSignal.timeout(PATIENCE), ...(signal === undefined ? [] : [signal])])
    try {
      const { items, more, complete, counts, has, sure } = await find(search, project, self, words, limit)
      const wait = complete ? '' : `; ${counts === undefined ? 'some sessions may be missing' : `DSH has read ${counts.indexed} of ${counts.total} sessions so far`}`
      if (items.length === 0) return `[no message in past sessions has ${words.length === 1 ? 'the word' : words.length > WORDS ? `any of the first ${WORDS} words` : 'any of the words'}${wait}]`
      items.sort((a, b) => b.match.time - a.match.time)
      // DSH finds #12 in #129 too; as in the memory files, a number counts only when it stands whole.
      const numbers = words.filter((word) => /^\d|\d$/.test(word))
      const lines = []
      let read = 0
      for (; read < Math.min(items.length, READS) && lines.length < SHOWN; read++) {
        const hit = items[read]
        const { text, owner } = await messageOf(hit, limit)
        const low = text.toLowerCase()
        if (numbers.some((word) => low.includes(word) && !wordTest(word).test(low))) continue
        // DSH also matches letters that are only alike, such as ß and ss: then its own excerpt has the place.
        const part = words.some((word) => low.includes(word)) ? text : hit.match.snippet
        lines.push(`${new Date(hit.match.time).toISOString().slice(0, 10)}, ${owner ? 'owner' : 'agent'}: ${excerptOf(part, words)}`)
      }
      signal?.throwIfAborted()
      const dropped = read - lines.length
      const total = items.length - dropped
      if (lines.length === 0) return `[past sessions have ${numbers.join(', ')} only inside longer numbers${wait}]`
      const one = total === 1 && !more
      const what = `${one ? 'has' : 'have'} ${has === words.length ? 'every word' : `${has} of the ${words.length > WORDS ? `first ${WORDS}` : words.length} words${sure ? ', none has more' : ''}`}`
      // Of more than DSH gives at once these are its best matches, not the newest of all.
      const cut = more ? `; ${lines.length} of them follow, add words to narrow it` : lines.length < total ? `; the newest ${lines.length} follow, add words to narrow it` : ', newest first'
      return [`[${more ? `${total} or more` : dropped > 0 && read < items.length ? `up to ${total}` : total} past ${one ? 'session' : 'sessions'} ${what}${cut}${wait}]`, ...lines].join('\n')
    } catch (error) {
      if (signal?.aborted) throw error
      ctx.logger?.warn?.(`hookah-projects: the sessions of ${project.id} were not searched: ${error?.message ?? error}`)
      return '[the past sessions could not be searched]'
    }
  }

  let woken = false
  /** DSH builds its index only once somebody searches, so a coordinator's start does (row 8). */
  function wakeIndex() {
    const search = woken ? undefined : index()
    if (search === undefined) return
    woken = true
    Promise.resolve().then(() => search.search({ query: 'memory', limit: 1 })).catch((error) => ctx.logger?.warn?.(`hookah-projects: the session index did not start: ${error?.message ?? error}`))
  }

  Object.assign(app, { hearsSessions, searchSaid, wakeIndex })
}
