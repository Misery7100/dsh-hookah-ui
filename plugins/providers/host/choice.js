/** Who takes a call of a lane, and who the next one when a seller fails (0177 rows 7-9, 15, 18). Kept in memory: what a session has is also in its answers. */
import { ONE, USUAL, WAYS } from './lanes.js'
import { ranked } from './models.js'

const REST_MS = 10 * 60_000, TRY_MS = 3600_000
/** Failures another seller may mend; of the second kind for every seller of that account. Of refused requests only one for want of an offer, and of what dsh has no name for only an answer nobody can read. */
const SELLER = new Set(['EMPTY_RESPONSE', 'INVALID_RESPONSE', 'INVALID_TOOL_ARGUMENTS', 'MALFORMED_RESPONSE', 'MODEL_UNSUPPORTED', 'RATE_LIMIT', 'SERVER', 'STREAM_CLOSED', 'TIMEOUT', 'TRANSPORT', 'UNKNOWN_MODEL'])
const ACCOUNT = new Set(['ACCOUNT_QUOTA', 'ACCOUNT_SIGN_IN_REQUIRED', 'ACCOUNT_TOKEN_INVALID', 'AUTH', 'INVALID_CREDENTIAL', 'MISSING_CREDENTIAL', 'NO_ADAPTER', 'QUOTA'])
/** dsh names some failures only by the number of the answer, in the code or beside it. */
const numberOf = ({ code, status }) => Number(status ?? /^HTTP_(\d{3})$/.exec(code)?.[1])
const ofAccount = (failure) => ACCOUNT.has(failure.code) || [401, 402, 403].includes(numberOf(failure))
const mends = (failure) => SELLER.has(failure.code) || ofAccount(failure) || [404, 408, 429].includes(numberOf(failure)) || numberOf(failure) >= 500 || (failure.code === 'INVALID_REQUEST' && /\bno offer\b/i.test(failure.message)) || (failure.code === 'PI_AI_ERROR' && /\bmalformed\b/i.test(failure.message))

/** Whether an hour of the day is in a night that may go past midnight; from an hour to the same one is the whole day. */
export const inNight = ({ on, from, to }, hour) => on && (from < to ? hour >= from && hour < to : hour >= from || hour < to)

/**
 * @param limits gives what the owner set, as LIMITS.
 * @param empty whether a plan has nothing left now, by its provider.
 * @param kindOf the kind of work of a call, from `{ sessionId, purpose }`.
 */
export function openChoice({ limits, empty = () => false, kindOf, now = Date.now }) {
  /** By session the seller it has: { lane, model, key, provider, name, step, way, left }, `left` the sellers that failed it since its last answer. */
  const sessions = new Map()
  /** When a session was last given a seller nobody has timed, by its key (0178 row 1). */
  const tries = new Map()
  /** When a session last called a plan, and when a seller, or a whole account, last failed somebody. */
  const uses = new Map(), stopped = new Map(), anew = new Set()
  const fresh = (at) => at !== undefined && now() - at < REST_MS
  const account = (provider) => `account ${provider}`, rests = ({ key, provider }) => fresh(stopped.get(key)) || fresh(stopped.get(account(provider)))
  /** A seller failed somebody: it rests, and with it every seller of an account that refuses. Gives those of this model. */
  function stop(model, { key, provider }, failure) {
    stopped.set(key, now())
    if (ofAccount(failure)) stopped.set(account(provider), now())
    return model.sellers.filter((one) => one.key === key || (ofAccount(failure) && one.provider === provider)).map((one) => one.key)
  }

  const use = ({ plan, provider }, sessionId) => { if (plan && sessionId !== undefined) uses.set(JSON.stringify([provider, sessionId]), now()) }
  function full({ plan, provider }, sessionId) {
    if (!plan) return false
    let others = 0
    for (const [key, at] of uses) {
      const [of, session] = JSON.parse(key)
      if (!fresh(at)) uses.delete(key)
      else if (of === provider && session !== sessionId) others++
    }
    return empty(provider) || others >= limits().sessions
  }

  /** The lane a call takes: small jobs follow the table in every lane, and the night counts for work nobody waits for. */
  function wayOf(lane, kind) {
    const { work, night } = limits()
    if (kind === 'small') return work.small
    if (lane !== USUAL) return WAYS[lane]
    return ['threads', 'reviews'].includes(kind) && inNight(night, new Date(now()).getHours()) ? 'cheap' : work[kind]
  }

  /** Who may take the next call of a session, the best of this lane first, each with the lane it comes from. */
  function order(model, kind, way, { effort, sessionId, left = new Set() } = {}) {
    const takes = ({ efforts }) => effort === undefined || efforts?.includes(effort) === true
    const rank = (may) => ranked(model, kind, limits(), (seller) => takes(seller) && may(seller))
    const { ceiling, fast: [top] } = rank(() => true)
    const open = (seller) => !left.has(seller.key)
    // A full plan and a seller that just failed somebody come only when there is nobody else.
    for (const may of [(one) => open(one) && !full(one, sessionId) && !rests(one), (one) => open(one) && !full(one, sessionId), open]) {
      const lanes = rank(may), own = lanes[way].map((one) => ({ ...one, way })), other = way === 'fast' ? 'cheap' : 'fast'
      const rows = [...own, ...lanes[other].filter(({ key }) => !own.some((one) => one.key === key)).map((one) => ({ ...one, way: other }))]
      // Nobody above the limit of Fast stands in for one that failed (row 9).
      const found = rows.filter(({ cost }) => cost <= Math.max(ceiling, top?.cost ?? 0))
      if (found.length > 0) return found
    }
    return []
  }

  /** Whether a lane would have a seller among its own, and it is not far slower than the quickest of them, which Fast alone would not mind. */
  function suits(model, kind, way, key, effort) {
    const own = ranked(model, kind, limits(), ({ efforts }) => effort === undefined || efforts?.includes(effort) === true)[way]
    return own.find((one) => one.key === key)?.step <= limits().cheap * Math.min(...own.map(({ step }) => step))
  }

  /** A seller whose speed is not known, for at most half of what the lane's own would cost: somebody has to find out how fast it is (0178 row 1). */
  function unknown(model, kind, { way, key: own }, { effort, sessionId }) {
    const costOf = ({ plan, kinds }) => plan ? 0 : kinds[kind].cost, top = model.sellers.find(({ key }) => key === own)
    if (top.kinds[kind].step === undefined || (kind !== 'small' && sessionId === undefined)) return undefined
    const [first] = model.sellers.filter((one) => one.used && !one.forbidden && one.kinds[kind].step === undefined && costOf(one) < costOf(top) && costOf(one) <= costOf(top) / 2 && (effort === undefined || one.efforts?.includes(effort))
      && !full(one, sessionId) && !rests(one) && (kind === 'small' || !(now() - tries.get(one.key) < TRY_MS))).sort((a, b) => costOf(a) - costOf(b))
    return first && { key: first.key, way, trying: true }
  }

  return {
    wayOf,
    /** What a session has now: `{ lane, model, way, key }`, or undefined before its first call since dsh started. */
    of: (sessionId) => { const { lane, model, way, key } = sessions.get(sessionId) ?? {}; return way && { lane, model, way, key } },
    /** Whom each lane takes for a new session now: `{ fast, cheap }`, each the key of a seller, or undefined. */
    first: (model, kind) => Object.fromEntries(['fast', 'cheap'].map((way) => [way, order(model, kind, way)[0]?.key])),
    /** The owner takes the lane anew that a session is in: its next call chooses as its first did. */
    again(sessionId) { sessions.delete(sessionId); anew.add(sessionId) },
    /** The seller of a call, with `way`, the lane it comes from, and `trying` when its speed is to be found out. `last` is who gave the newest answer, `{ key, lane, way, trying? }`; `tried` who failed this very call. */
    pick({ lane, model, effort, sessionId, purpose, last, tried }) {
      const kind = kindOf({ sessionId, purpose }), may = model.sellers.filter(({ efforts }) => effort === undefined || efforts?.includes(effort))
      if (may.length === 0) throw new Error(`No seller of ${model.name} in use has the level ${effort}. Choose another level, or switch a seller on in Settings, Models`)
      if (lane === ONE) { use(may[0], sessionId); return may[0] }
      const session = kind === 'small' ? undefined : sessions.get(sessionId), left = new Set([...session?.left ?? [], ...tried ?? []])
      // dsh may ask again for the first call of a session, which has no answer yet to say whom it was given to try.
      const was = last ?? (session?.trying && session.lane === lane && session.model === model.id ? session : undefined)
      const had = kind !== 'small' && !anew.has(sessionId) && was?.lane === lane && !left.has(was.key) ? may.find(({ key }) => key === was.key) : undefined
      // A seller it was given to try is its own once its speed is known and good enough for the lane (0178 row 2).
      const timed = had !== undefined && was.trying === true && had.kinds[kind].step !== undefined, same = timed && !suits(model, kind, was.way, had.key, effort) ? undefined : had
      let [first] = same ? [{ key: same.key, way: was.way, step: same.kinds[kind].step, ...was.trying && !timed && { trying: true } }] : order(model, kind, left.size > 0 && session?.lane === lane && session.model === model.id ? session.way : wayOf(lane, kind), { effort, sessionId, left })
      if (first === undefined) throw new Error(`Nobody in use sells ${model.name} now. Switch a seller on in Settings, Models`)
      if (!same && !timed && left.size === 0) first = unknown(model, kind, first, { effort, sessionId }) ?? first
      const seller = may.find(({ key }) => key === first.key)
      if (first.trying && !same && kind !== 'small') tries.set(seller.key, now())
      use(seller, sessionId)
      // A summary that somebody else had to write does not move the session: its next call does, with a line.
      if (kind !== 'small' && sessionId !== undefined && !tried?.size) { anew.delete(sessionId); sessions.set(sessionId, { lane, model: model.id, key: seller.key, provider: seller.provider, name: seller.name, step: first.step, way: first.way, left, ...first.trying && { trying: true } }) }
      return { ...seller, way: first.way, ...first.trying && { trying: true } }
    },
    /** A call went well: what failed before it is over, and a plan that is called without a lane is in use too. */
    served({ sessionId, purpose }, seller) {
      use(seller, sessionId)
      stopped.delete(seller.key)
      stopped.delete(account(seller.provider))
      if (kindOf({ sessionId, purpose }) !== 'small') sessions.get(sessionId)?.left.clear()
    },
    /** A title, a summary and the like: dsh has no second try for them. Who failed is added to `tried`; gives whether another seller may mend it. */
    failed({ model, seller, failure, tried }) { if (!mends(failure)) return false; for (const key of stop(model, seller, failure)) tried.add(key); return true },
    /** dsh gave up on the seller of a session. Who goes on, for the line in the session; undefined when nobody can. */
    next({ lane, model, effort, sessionId, failure }) {
      const session = sessions.get(sessionId)
      if (session === undefined || !mends(failure)) return undefined
      for (const key of stop(model, session, failure)) session.left.add(key)
      // By the lane it has, not by what the table says since.
      const kind = kindOf({ sessionId }), [to] = order(model, kind, session.lane === lane ? session.way : wayOf(lane, kind), { effort, sessionId, left: session.left })
      // The owner may try again, and then with all of them.
      if (to === undefined) { session.left.clear(); return undefined }
      // Of one that failed while it was tried no speed is known.
      const slower = session.step === undefined ? 1 : to.step / session.step
      return { from: session.name, to: model.sellers.find(({ key }) => key === to.key).name, lane: to.way, ...to.way !== session.way && { other: true, ...slower >= 1.2 && { slower: Number(slower.toFixed(1)) } } }
    },
  }
}
