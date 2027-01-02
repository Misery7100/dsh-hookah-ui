// What the server half says, read when the page asks and kept for the page and the model menu.

const URL = '/hookah/providers/'

async function call(path, body) {
  const response = await fetch(URL + path, { credentials: 'same-origin', ...body !== undefined && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } })
  const reply = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(reply.error ?? `HTTP ${response.status}`), { status: response.status })
  return reply
}

/** How often an open page asks; the server half reads anew what is older than ten minutes (0158 row 9). */
const AGAIN_MS = 5 * 60_000, BUSY_MS = 1500

/** A question that changes nothing: what models a provider has to offer (`found`), which levels one takes (`efforts`). */
export const question = (path, body) => call(path, body)

/** The formats a provider is asked in, as the server half said last (0180). */
export const placesOf = (source, provider) => source.get()?.providers?.find(({ id }) => id === provider)?.formats?.places

/**
 * After models were added: most such services have both formats and few say so, and one word tells. Each is asked once; what cannot be asked
 * now stays as it is, and its line offers it again. Nobody waits for it: the models are there already.
 */
export async function lookAt(source, providers) {
  for (const one of new Set(providers)) { const { looks, tried, off } = source.get()?.providers?.find(({ id }) => id === one)?.formats ?? {}; if (looks && !tried && !off) try { await source.send('look', { provider: one }) } catch {} }
}

/** Every model with its sellers, read while somebody looks at it. */
function openFacts() {
  let state, timer, turn = 0
  const listeners = new Set()
  async function load() {
    clearTimeout(timer)
    if (listeners.size === 0) return
    const mine = ++turn
    let next
    try { next = await call('models') } catch (error) { next = state?.models ? state : { error: error.message } }
    if (mine !== turn) return
    state = next
    for (const listener of [...listeners]) listener(next)
    if (next.reading && listeners.size > 0) timer = setTimeout(load, BUSY_MS)
  }
  return { get: () => state, load, watch(listener) { listeners.add(listener); return () => { listeners.delete(listener); if (listeners.size === 0) clearTimeout(timer) } } }
}

/** What a subagent has cost so far, or undefined without a price for its model. */
export const spentOf = async (session, parent) => (await call(`spent?${new URLSearchParams({ session, parent })}`)).cost

export function openSource(page = document) {
  let state, timer, over = false, guest = false, turn = 0, sending = 0
  const listeners = new Set(), facts = openFacts()
  const take = next => { state = next; for (const listener of [...listeners]) listener(next); wait(next.busy ? BUSY_MS : AGAIN_MS) }
  const wait = ms => { clearTimeout(timer); if (!over) timer = setTimeout(load, ms) }
  /** An answer to an earlier question than the last one says nothing new. */
  async function ask(path, body) {
    const mine = ++turn, next = await call(path, body)
    if (!over && mine === turn) take(next)
  }
  async function load() {
    // What is being sent answers with the state too; a question beside it would only make its answer an old one.
    if (page.hidden || guest || sending > 0) return
    try { await ask('state') } catch (error) {
      // A guest of a shared session: there is nothing here for them.
      guest = error.status === 403
      if (!guest) wait(AGAIN_MS)
      if (state === undefined && !over) for (const listener of [...listeners]) listener({ error: error.message })
    }
  }
  /** Ask the server half to do something; rejects with why not. */
  async function send(path, body) {
    sending++
    // Refused, it has made an answer on its way an old one: ask again soon.
    try { await ask(path, body) } catch (error) { wait(BUSY_MS); throw error } finally { sending-- }
    await facts.load()
  }
  const seen = () => { if (!page.hidden) load() }
  page.addEventListener('visibilitychange', seen)
  load()
  return {
    get: () => state,
    watch(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    load,
    send,
    facts,
    stop() { over = true; clearTimeout(timer); page.removeEventListener('visibilitychange', seen); listeners.clear() },
  }
}
