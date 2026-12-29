// What the pages read from the host and send to it.
import { useEffect, useState } from 'react'

export async function getJson(url, signal) {
  const response = await fetch(url, { credentials: 'same-origin', signal })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error ?? `HTTP ${response.status}`)
  return body
}

/** POST `body` as JSON to `url`: the reply, or an Error with the host's refusal. */
export async function post(url, body) {
  const response = await fetch(url, {
    method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
  const reply = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(reply.error ?? `HTTP ${response.status}`)
  return reply
}

/** Read `url` now and again every refreshMs its answer names, 5 seconds after a failure; returns the stop. */
export function poll(url, onData, onError) {
  let timer
  let stopped = false
  const controller = new AbortController()
  const load = async () => {
    let delay = 5000
    try {
      const data = await getJson(url, controller.signal)
      if (stopped) return
      delay = data.refreshMs || delay
      onData(data)
    } catch (error) {
      if (stopped) return
      onError?.(error)
    }
    if (!stopped) timer = setTimeout(load, delay)
  }
  load()
  return () => {
    stopped = true
    clearTimeout(timer)
    controller.abort()
  }
}

/** Who draws from `kept`, told of each change. */
export const told = new Set()

/**
 * What outlives the page: DSH unmounts it when it clears an archived session it last showed, and the panel then
 * selects itself again (0128 rows 1, 29). The view, the archives' jobs, `home`, what of a project is on screen,
 * and how long and for what to hold it (0163 row 5). A project's `dialog` is one opened by name, `show` the
 * coordinator's session that is to come up with the view of its project (0165 row 14), `showChat` the way from there to Chat.
 */
export const kept = {
  view: { view: 'dashboard' }, archive: undefined, bulkArchive: undefined, projectArchive: undefined, dialog: undefined, show: undefined, showChat: undefined, adding: false,
  home: undefined, held: undefined, holdUntil: 0, notify: () => { for (const tell of [...told]) tell() }, reload: () => {},
}

/** Run an archive with what is on screen held while it is in flight and for 3 s after: the page, or a session that `takes` says goes with it. */
const holding = async (run, takes) => {
  const { home } = kept
  kept.held = home && (home.place === 'page' || takes(home)) ? home : Date.now() < kept.holdUntil ? kept.held : undefined
  kept.holdUntil = Infinity
  try { return await run() } finally { kept.holdUntil = Date.now() + 3000 }
}

/** POST `body` as JSON to `url`; resolves to the reply, or undefined after a refusal, which `state.error` holds. */
export function useSave(url) {
  const [state, setState] = useState({ saving: false })
  const save = async (body) => {
    setState({ saving: true })
    try {
      const reply = await post(url, body)
      setState({ saving: false, done: true, warning: reply.warning })
      return reply
    } catch (e) {
      setState({ saving: false, error: String(e?.message ?? e) })
      return undefined
    }
  }
  return [state, save]
}

/**
 * The model catalog and preset list for the dropdowns; each is { error } when its route fails. The providers have their
 * names and what is left from the Providers plugin; none while it is off, and no amount while its own switch hides it.
 */
export function useChoices() {
  const [models, setModels] = useState(undefined)
  const [presets, setPresets] = useState(undefined), [providers, setProviders] = useState([])
  useEffect(() => {
    getJson('/hookah/projects/models').then(setModels, (e) => setModels({ error: String(e?.message ?? e) }))
    getJson('/hookah/projects/presets').then(setPresets, (e) => setPresets({ error: String(e?.message ?? e) }))
    getJson('/hookah/providers/state').then(({ providers: all, menu }) => setProviders((all ?? []).map(({ id, name, left }) => ({ id, name, ...menu && { left } }))), () => {})
  }, [])
  return { models, presets, providers }
}

/** Confirm an archive: what DSH's cleanup will do, then the host's report of what it did. */
export const setArchive = (job) => { kept.archive = job; kept.notify() }

/** The thread archive, run outside the dialog so a remount mid-request keeps its outcome (0128 row 29). */
export async function runArchive(stop) {
  const { thread } = kept.archive
  setArchive({ thread, saving: true })
  try {
    const reply = await holding(() => post('/hookah/projects/thread/archive', { sessionId: thread.sessionId, stop }), home => home.sessionId === thread.sessionId)
    kept.reload()
    // Kept open so the reason a worktree was kept is read, unless the owner closed it or opened another meanwhile.
    if (kept.archive?.thread === thread) setArchive({ thread, report: reply.text })
  } catch (e) {
    if (kept.archive?.thread === thread) setArchive({ thread, error: String(e?.message ?? e) })
  }
}

export const setBulkArchive = (job) => { kept.bulkArchive = job; kept.notify() }

/** Archive every resolved thread a Threads card lists, one at a time, outside the dialog like the thread archive (0130 row 8). */
export async function runBulkArchive() {
  const { threads } = kept.bulkArchive
  const running = { threads, saving: true }
  setBulkArchive(running)
  const refused = []
  await holding(async () => {
    for (const { sessionId, task } of threads) {
      try { await post('/hookah/projects/thread/archive', { sessionId, stop: false }) } catch (e) { refused.push({ task, reason: String(e?.message ?? e) }) }
    }
  }, home => threads.some(thread => thread.sessionId === home.sessionId))
  kept.reload()
  if (kept.bulkArchive === running) setBulkArchive({ threads, archived: threads.length - refused.length, refused })
}

/** Open one of a project's dialogs: { projectId, dialog }, none to close it. */
export const setDialog = (job) => { kept.dialog = job; kept.notify() }

export const setProjectArchive = (job) => { kept.projectArchive = job; kept.notify() }

/** The project archive, run outside its dialog like the thread one, so a remount mid-request keeps a refusal (0128 row 29). */
export async function runProjectArchive(stop) {
  const running = { projectId: kept.projectArchive.projectId, saving: true }
  setProjectArchive(running)
  try {
    await holding(() => post('/hookah/projects/project/archive', { projectId: running.projectId, archived: true, stop }), home => home.projectId === running.projectId)
    kept.reload()
    if (kept.projectArchive === running) setProjectArchive(undefined)
  } catch (e) {
    if (kept.projectArchive === running) setProjectArchive({ projectId: running.projectId, error: String(e?.message ?? e) })
  }
}
