// Spec 0048 rows 3 and 4: what the start screen lists, from what the page knows without opening a session. No React here.

const DAY = 86_400_000
/** Row 8: a label one can answer with, and all of a question's labels together. */
const SHORT = 24, TOGETHER = 48
/** A question longer than this has to be read in its session. */
const ASKED = 200
const RECOMMENDED = /\s*(?:\((?:recommended|推荐)\)|（(?:recommended|推荐)）)\s*$/i
/** What dsh's sandbox writes before the agent's own reason; its localized sentence cannot be split. */
const ESCALATE = /^escalate sandbox to [\w-]+(?: on [^\n]+? in [^\n]+?)?: /

/** The session a subagent or a side conversation belongs to; any other one is its own. */
export function home(byId, id) {
  const seen = new Set()
  let one = byId[id]
  while (one && (one.origin === 'subagent' || one.origin === 'side') && byId[one.parentId] && !seen.has(one.id)) {
    seen.add(one.id)
    one = byId[one.parentId]
  }
  return one
}

/**
 * Row 4: the answers one press can give.
 * @returns {{ id: string, options: { label: string, value: string, about?: string }[] } | undefined} nothing where the
 * session has to be opened. `value` is what dsh's own card sends: the label without its "(Recommended)", unless another
 * option is called that.
 */
export function quick(pending) {
  const [one, more] = pending.questions ?? []
  // An intent is a decision with a card of its own, a permission among them.
  if (pending.kind !== 'question' || pending.review || !one || more || one.multiSelect || one.detail || one.intent || one.question.length > ASKED) return undefined
  const labels = (one.options ?? []).map(option => option.label), bare = labels.map(label => label.replace(RECOMMENDED, ''))
  if (labels.length < 2 || labels.length > 3 || bare.some(label => label.length > SHORT) || bare.join('').length > TOGETHER) return undefined
  return { id: one.id, options: one.options.map((option, i) => ({ label: bare[i], value: labels.includes(bare[i]) ? option.label : bare[i], ...option.description && { about: option.description } })) }
}

/** What a waiting request says; `words` turns dsh's localized reasons into text. */
function asks(pending, words) {
  if (pending.kind === 'approval') {
    const own = ESCALATE.test(pending.reason ?? '')
    const why = (own ? pending.reason.replace(ESCALATE, '') : pending.displayReason ? words(pending.displayReason) : pending.reason ?? '').trim()
    const tool = pending.toolName.charAt(0).toUpperCase() + pending.toolName.slice(1)
    return why ? `${tool}: ${why}` : tool
  }
  if (pending.kind === 'plan-review') return undefined
  const [first, ...rest] = pending.questions
  const text = first.intent?.display ? words(first.intent.display.question) : first.question
  return rest.length ? `${text} (+${rest.length})` : text
}

/** Why a change request needs somebody, as dsh's own 'blocked' (toneOf in its forge panel); nothing where it does not. */
export function blocked(state) {
  if (!state || state.state !== 'open' || state.draft) return undefined
  return state.checksRollup === 'failure' ? 'checks' : state.mergeability === 'conflicting' ? 'conflict'
    : state.reviewDecision === 'changes-requested' ? 'changes' : undefined
}

/** An address as dsh compares them. */
const bare = url => url.replace(/^https?:\/\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase()

/** When a task runs next: dsh holds an occurrence back until its shortest interval is over. */
const due = task => Math.max(Date.parse(task.scheduledAt), Date.parse(task.deliveryFloorEndsAt ?? '') || 0)

/**
 * @param {object} from - `sessions`, `status` and `spaces` as dsh's hooks give them, `requests` (change request states by
 * address), `tasks` (automation), `now`, `words` for a localized reason, `ownerOf`, the session another plugin has one belong under,
 * and `elsewhere`, whether another mode has the session, null while that is not known: Code lists none of those, as its sidebar does.
 */
export function deskOf({ sessions: { ids, byId }, status, spaces, requests, tasks, now, words, ownerOf = () => undefined, elsewhere = () => false }) {
  const archived = new Set(spaces.archivedSessionIds)
  const space = new Map(spaces.items.flatMap(one => one.sessionIds.map(id => [id, one.title])))
  const newest = (a, b) => b.at - a.at
  const waits = [], since = [], blockedOnes = new Map(), asking = new Set(), working = new Set()
  let bound = false, unknown = false
  const away = id => { const is = elsewhere(id); unknown ||= is === null; return is === null || is === true }
  const linked = id => byId[id]?.projectionValues?.forgeChangeRequests ?? []
  // Spec 0159 row 5: a coordinator has its threads' requests too, and they are the threads'.
  const given = new Set(ids.filter(id => ![undefined, id].includes(ownerOf(id)) && !archived.has(id)).flatMap(id => linked(id).filter(one => !one.dismissed).map(one => `${ownerOf(id)} ${bare(one.url)}`)))
  for (const [id, { pendingInteraction: pending, running }] of status) {
    const one = (pending || running) && home(byId, id)
    if (!one || archived.has(one.id)) continue
    if (running) working.add(one.id)
    if (!pending || away(one.id)) continue
    asking.add(one.id)
    waits.push({ id, key: pending.key, name: one.displayTitle, space: space.get(one.id), at: one.updatedAt, pending, text: asks(pending, words), quick: quick(pending) })
  }
  for (const id of ids) {
    const one = byId[id], its = status.get(id)
    if (!one || archived.has(id) || one.blank || one.origin === 'subagent' || one.origin === 'side' || away(id)) continue
    // Unread stays unread while it goes on: dsh wakes a session for a short turn each time a subagent of it ends.
    if (its?.completionUnread && its.pendingInteraction === undefined) since.push({ id, key: id, name: one.displayTitle, space: space.get(id), at: one.updatedAt, failed: its.completionFailed, busy: working.has(id) })
    for (const { url, dismissed } of linked(id)) {
      bound ||= !dismissed
      if (given.has(`${id} ${bare(url)}`)) continue
      const state = requests.get(url), why = dismissed || asking.has(id) || working.has(id) ? undefined : blocked(state), had = blockedOnes.get(url)
      if (why && !(had?.at > one.updatedAt)) blockedOnes.set(url, { id, key: url, name: state.title, why, number: state.number, at: one.updatedAt })
    }
  }
  const soon = tasks.filter(task => task.status === 'active' && due(task) <= now + DAY)
    .map(task => ({ key: task.id, name: task.title, task: true, at: due(task) })).sort((a, b) => a.at - b.at)
  // dsh keeps the time of a session's last message, not when it began to wait or ended: the sidebar's time, too. `unsure`:
  // there are change requests whose states are not here yet, or sessions of which no one can say whose they are.
  return { waits: waits.sort((a, b) => a.at - b.at), since: since.sort(newest), next: [...[...blockedOnes.values()].sort(newest), ...soon], unsure: unknown || (bound && !requests.size) }
}

/** By session, when this page saw it stop. dsh's list has only the time of the last message, which can be long before. */
const ENDS = new Map()
/** Of the failures seen here: up to which time all have been told, from after when to when those he fell apart for beside a question,
 * and the sessions that failed before the page was opened, once his ash has told of them. */
export const NEWS = { shown: 0, played: [], old: new Set() }

/** Notes the ends; `status` is dsh's status table. The returned function stops it. */
export function watchEnds(status, ends = ENDS, now = Date.now) {
  let was = status.getSnapshot()
  return status.subscribe(() => {
    const is = status.getSnapshot()
    for (const [id, its] of is) if (its.running === false && was.get(id)?.running) ends.set(id, now())
    was = is
  })
}

/**
 * Row 2: the one state Mr. Coal shows for all sessions. What needs you comes first, then what runs, then what ended unseen.
 * A failure told beside a question, by his fall or his ash, does not make him fall apart again.
 * @returns {{ state: 'wait' | 'work' | 'fail' | 'done' | 'cold', at?: number }} `at`: when the last of the unseen ones ended.
 */
export function coalOf({ sessions: { ids, byId }, status, spaces }, ends = ENDS, { played, old } = NEWS) {
  const archived = new Set(spaces.archivedSessionIds)
  let running = false, failed = false, at
  for (const [id, its] of status) {
    const one = home(byId, id)
    if (!one || archived.has(one.id)) continue
    if (its.pendingInteraction !== undefined) return { state: 'wait' }
    running ||= Boolean(its.running)
  }
  if (running) return { state: 'work' }
  for (const id of ids) {
    const one = byId[id], its = status.get(id)
    if (!one || !its?.completionUnread || archived.has(id) || one.blank || one.origin === 'subagent' || one.origin === 'side') continue
    if (its.completionFailed && (ends.has(id) ? played.some(([after, to]) => ends.get(id) > after && ends.get(id) <= to) : old.has(id))) continue
    failed ||= Boolean(its.completionFailed)
    at = Math.max(at ?? 0, one.updatedAt, ends.get(id) ?? 0)
  }
  return failed ? { state: 'fail', at } : at !== undefined ? { state: 'done', at } : { state: 'cold' }
}

/** The sessions that failed and have not been looked at since. */
function brokenOf({ sessions: { ids, byId }, status, spaces }) {
  const archived = new Set(spaces.archivedSessionIds)
  return ids.filter(id => {
    const one = byId[id], its = status.get(id)
    return its?.completionFailed && its.completionUnread && !its.running && !archived.has(id) && !one?.blank && one?.origin !== 'subagent' && one?.origin !== 'side'
  })
}

/** When the last of them was seen to stop; none for one that failed before the page was opened. */
export function brokeOf(all, ends = ENDS) {
  const at = brokenOf(all).filter(id => ends.has(id)).map(id => ends.get(id))
  return at.length ? Math.max(...at) : undefined
}

/** Those of them that failed before the page was opened. */
export const leftOf = (all, ends = ENDS) => brokenOf(all).filter(id => !ends.has(id))

/** The question comes first, but his ash tells of the sessions in `left`: once. @returns {boolean} Whether he starts with it. */
export const ashFirst = (him, left, { old } = NEWS) => left.length > 0 && !old.size && him.remains(() => { for (const id of left) old.add(id) })

/** Whether `one` is session `id`, or a subagent or side conversation somewhere under it. */
function belongs(byId, one, id) {
  for (let left = 32; left && one !== id; left--) {
    const its = byId[one]
    if (its?.origin !== 'subagent' && its?.origin !== 'side') return false
    one = its.parentId
  }
  return one === id
}

/** Ends that are nobody's work: stopped, cut off, refused before it began, or closed by a fork. */
const NO_END = new Set([undefined, 'aborted', 'interrupted', 'blocked', 'forked'])
/** How long he stays up after a finish, in milliseconds. */
const UP = 7000

/** Row 11: for how long he stands up in a state that has lasted `age` milliseconds. */
export const upFor = (state, age) => state === 'wait' || state === 'fail' ? Infinity : state === 'done' ? Math.max(0, UP - age) : 0

/**
 * Row 11: the state he shows in session `id`. `turn` is its last one from the chat's timeline: dsh's status table holds back
 * how a session ended while one looks at it.
 * @returns {{ state?: 'wait' | 'work' | 'fail' | 'done' | 'cold', at?: number }} no state while it is not known yet; `at`:
 * when the turn ended.
 */
export function sessionCoal({ id, byId, status, open, running, turn }) {
  for (const [other, its] of status) {
    if (!belongs(byId, other, id)) continue
    const asks = its.pendingInteraction !== undefined
    // A subagent's question is its own small coal's.
    if (asks && (other === id || byId[other]?.origin !== 'subagent')) return { state: 'wait' }
    running ||= asks || Boolean(its.running)
  }
  if (running) return { state: 'work' }
  // The history is on its way, or the word that the turn is over. A turn dsh knows neither start nor end of gets none.
  if (!open || turn && !turn.end && turn.status !== 'unknown') return {}
  const why = turn?.end?.data.reason.kind
  if (NO_END.has(why)) return { state: 'cold' }
  return { state: why === 'error' ? 'fail' : 'done', at: turn.end.time }
}

/**
 * The subagents under session `id`, at any depth, and what each shows. dsh says of an end only whether the turn was completed.
 * @returns {Map<string, 'wait' | 'work' | 'done' | 'fail' | undefined>} undefined: it does not run, and dsh has not said how it ended.
 */
export function crewOf({ id, byId, status }) {
  const all = new Map()
  for (const [other, its] of status) {
    if (other === id || byId[other]?.origin !== 'subagent' || !belongs(byId, other, id)) continue
    const well = byId[other].projectionValues?.subagentTiming?.lastTurnCompleted
    all.set(other, its.pendingInteraction !== undefined ? 'wait' : its.running ? 'work' : well === undefined ? undefined : well ? 'done' : 'fail')
  }
  return all
}

/** A value to subscribe to, for a slot's hooks. `first` runs with the first listener; what it returns, after the last. */
export function holder(value, first) {
  const listeners = new Set()
  let stop
  return {
    listeners,
    set(next) { value = next; for (const listener of [...listeners]) listener() },
    face: {
      getSnapshot: () => value,
      subscribe(listener) {
        listeners.add(listener)
        if (listeners.size === 1) stop = first()
        return () => { if (listeners.delete(listener) && !listeners.size) { stop?.(); stop = undefined } }
      },
    },
  }
}

/** The automation tasks, read while the start screen shows them. dsh's own catalog is not shared. */
export function taskSource() {
  let read, turn = 0
  const load = async () => {
    const mine = ++turn
    const items = await read?.()
    if (mine === turn && items) held.set({ items, ready: true })
  }
  const held = holder({ items: [], ready: false }, () => void load())
  return {
    face: held.face,
    /** Starts reading with `list`; the returned function ends it. */
    open(list, changed) {
      read = async () => { try { const result = await list(); return result.ok ? result.value : undefined } catch { return undefined } }
      const stop = changed(() => { if (held.listeners.size) load() })
      if (held.listeners.size) load()
      return () => { stop(); read = undefined; turn++; held.set({ items: [], ready: false }) }
    },
  }
}

const NONE = new Map()
const ROW = 'sidebar.session.row.trailing'
/** Which session one belongs under, by dsh's `sessionOwners` once there is one (spec 0159); a new function when that changed. */
export function ownerSource() {
  const nobody = () => undefined, held = holder(nobody, nobody)
  const from = owners => {
    const read = () => { held.set(id => owners.ownerOf(id)) }, stop = owners.subscribe(read)
    read()
    return () => { stop(); held.set(nobody) }
  }
  return { face: held.face, from }
}

/** The change request states, by address: the ones the sidebar's icons have. dsh gives them to its entry there only. */
export function requestSource(slots) {
  const held = holder(NONE, () => {
    let from, stop
    const read = () => { held.set(from?.getSnapshot().state ?? NONE) }
    const find = () => {
      let next
      try { next = slots.entries(ROW).find(entry => entry.options.id === 'forge-panel.row')?.inject?.().hooks?.states } catch {}
      if (next === from) return
      stop?.()
      from = next
      stop = from?.subscribe(read)
      read()
    }
    const off = slots.subscribe(ROW, find)
    find()
    return () => { off(); stop?.() }
  })
  return held.face
}
