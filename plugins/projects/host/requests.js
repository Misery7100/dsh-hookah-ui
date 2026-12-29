/** The change requests of a project's open threads, on its coordinator's list too (spec 0159). */

/** What a session's log says when its list may have changed; the last is dsh's own record of one. */
const TELLS = new Set(['tool/result', 'tool/ptc-dispatch', 'turn/end', 'plugin:forge-session/binding'])
/** Several of these come at once, as when a push is followed by dsh's lookup. */
const SOON_MS = 1000

/** One address for the same request, as dsh compares them. */
export const keyOf = (url) => url.replace(/^https?:\/\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase()

export function requests(app) {
  const { ctx, cfg, store } = app
  /** By thread, its list when it was last read; `stale` are those that may have changed since. */
  const lists = new Map(), stale = new Set()
  const due = new Map()
  let last = Promise.resolve(), over = false

  const warn = (what, error) => ctx.logger?.warn?.(`hookah-projects: ${what}: ${error?.message ?? error}`)

  /** A session's requests, read without waking it: a map from key to `{ url, off }`; undefined where dsh does not know them yet. */
  async function listOf(sessionId) {
    const read = await ctx.get('sessionController').projections({ sessionId }, AbortSignal.timeout(30_000))
    const found = read === null ? [] : read?.values?.forgeChangeRequests
    return found && new Map(found.map(({ url, dismissed }) => [keyOf(url), { url, off: dismissed === true }]))
  }

  async function bringInLine(id) {
    const project = store.data.projects[id], hub = app.liveCoordinator(project)
    const binder = ctx.get('forgeSession'), forge = ctx.get('forge')
    if (hub === undefined || binder === undefined || forge === undefined || ctx.get('sessionController') === undefined) return
    const archived = app.archivedIds()
    const open = Object.entries(store.data.threads).filter(([sessionId, t]) => t.projectId === id && t.removedAt === undefined && !archived.has(sessionId)).map(([sessionId]) => sessionId)
    for (const sessionId of open) {
      if (lists.has(sessionId) && !stale.has(sessionId)) continue
      stale.delete(sessionId)
      try {
        const list = await listOf(sessionId)
        if (list !== undefined) lists.set(sessionId, list)
        else stale.add(sessionId)
      } catch (error) {
        stale.add(sessionId)
        warn(`change requests of thread ${sessionId} not read`, error)
      }
    }

    // `from`: the open threads that have it, none once it was taken off; `ours`: attached here, so ours to take off.
    const seen = project.requests?.of === hub ? project.requests.urls : {}
    const wanted = new Map()
    const want = (key, url, sessionId) => { wanted.get(key)?.from.push(sessionId) ?? wanted.set(key, { url, from: [sessionId] }) }
    for (const sessionId of open) {
      const list = lists.get(sessionId)
      if (list !== undefined) { for (const [key, { url, off }] of list) if (!off) want(key, url, sessionId) }
      else for (const [key, { url, from }] of Object.entries(seen)) if (from.includes(sessionId)) want(key, url, sessionId)
    }
    // While no provider reads an address, dsh may leave it out of a thread's list as well.
    const fresh = [...wanted].filter(([key, { url }]) => !(seen[key]?.from.length > 0) && forge.changeRequestFromUrl(url) !== undefined)
    const gone = Object.entries(seen).filter(([key, { url, from }]) => from.length > 0 && !wanted.has(key) && forge.changeRequestFromUrl(url) !== undefined)
    const urls = { ...seen }
    for (const [key, { from }] of wanted) if (seen[key]?.from.length > 0) urls[key] = { ...seen[key], from }
    if (fresh.length + gone.length > 0) {
      const has = await listOf(hub)
      // A turn that a crash cut off is taken up first: dsh closes it once the session is there (0132).
      await app.cutTurnsResumed
      const resolved = has && await ctx.get('sessionController').resolveAgent(hub), session = resolved?.agent?.session
      if (has && session === undefined) warn(`coordinator ${hub} did not resolve`, resolved?.error ?? 'no session')
      // All again with the next change; a coordinator that took over meanwhile has its own turn.
      if (over || session === undefined || project.coordinatorSessionId !== hub) return
      for (const [key, { url, from }] of fresh) {
        // One it has already, or that the owner took off, stays as it is; one taken off here comes back.
        const ours = seen[key]?.ours ?? !has.has(key)
        try {
          if (ours) binder.track(session, url)
          urls[key] = { url, from, ours }
        } catch (error) { warn(`change request ${url} not on the coordinator's list`, error) }
      }
      for (const [key, { url, ours }] of gone) {
        const on = has.get(key)?.off === false
        try {
          if (ours && on) binder.dismiss(session, url)
          urls[key] = { url, from: [], ours: ours && on }
        } catch (error) { warn(`change request ${url} not off the coordinator's list`, error) }
      }
    }
    if (JSON.stringify(urls) === JSON.stringify(seen)) return
    project.requests = { of: hub, urls }
    store.save()
    // Forgotten in a crash, what was attached here would pass for the coordinator's own.
    store.flush()
  }

  function soon(id) {
    if (id === undefined || due.has(id)) return
    const timer = setTimeout(() => {
      due.delete(id)
      last = last.then(() => bringInLine(id)).catch((error) => warn(`change requests of project ${id} not on its coordinator's list`, error))
    }, cfg.requestsSoonMs ?? SOON_MS)
    timer.unref?.()
    due.set(id, timer)
  }

  /** A session of a project that may have changed: a thread is read again. */
  function changed(sessionId) {
    const thread = store.data.threads[sessionId]
    if (thread !== undefined) stale.add(sessionId)
    soon(thread?.projectId ?? app.coordinatedProject(sessionId)?.id)
  }

  function shareRequests() {
    const all = () => {
      for (const id of Object.keys(store.data.threads)) stale.add(id)
      for (const id of Object.keys(store.data.projects)) soon(id)
    }
    ctx.on('session/event', (session, event) => { if (TELLS.has(event.type) && store.data.threads[session.id] !== undefined) changed(session.id) })
    ctx.on('agent/created', ({ agent }) => changed(agent.id))
    ctx.on('workspace/session-archived', ({ sessionId }) => changed(sessionId))
    // Told just before it is back; the pass comes a second later.
    ctx.on('workspace/session-unarchiving', ({ sessionId }) => changed(sessionId))
    // At a dsh start the providers that read the addresses come after the forge.
    ctx.on('forge/providers-changed', all)
    ctx.inject(['forgeSession', 'sessionController', 'workspaceRegistry'], all)
    ctx.effect(() => () => {
      over = true
      for (const timer of due.values()) clearTimeout(timer)
      due.clear()
    }, 'hookah-projects: change requests of the threads')
  }

  Object.assign(app, { shareRequests })
}
