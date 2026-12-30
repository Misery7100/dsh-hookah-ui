/** What a restart of dsh cut off: turns are resumed, and stopped or orphaned subagents are passed on. */
import { userMessage } from './common.js'

export function recovery(app) {
  const { ctx, store } = app

  /** Coordinators whose stopped-subagent check is running; one at a time, the first covers the same cursors. */
  const checkingStops = new Set()
  /** Tell a coordinator which of its subagents a DSH reload stopped mid-turn, once each (0131 rows 9-11). */
  async function checkStops(coordinator) {
    const current = app.coordinatedProject(coordinator)
    // A previous coordinator's subagents outlive the switch (0133 row 3); their stop is told to its successor (0133 p1#2).
    const project = current ?? Object.values(store.data.projects).find((p) => p.previousCoordinators?.includes(coordinator))
    const target = project?.coordinatorSessionId
    // Only one not archived: archiving one stops its children the same way, and it is told nothing (0131 row 9).
    if (project === undefined || target === undefined || project.archivedAt !== undefined || app.archivedIds().has(coordinator) || app.archivedIds().has(target) || checkingStops.has(coordinator)) return
    const since = Date.now() - 86_400_000
    const candidates = Object.entries(store.data.usageCursors)
      .filter(([, c]) => c.parent === coordinator && c.startedAt >= since && c.stopNoticed !== true)
    if (candidates.length === 0) return
    checkingStops.add(coordinator)
    try {
      const stopped = []
      for (const [id, cursor] of candidates) {
        let end
        try {
          await app.scanBack({ kind: 'subagent', parentSessionId: coordinator, childSessionId: id, mode: 'unknown' }, (event) => {
            if (event.type === 'turn/end') end = event
            return end !== undefined
          })
        } catch (error) {
          ctx.logger?.warn?.(`hookah-projects: subagent ${id}'s log not read, tried again at the next check: ${error?.message ?? error}`)
          continue
        }
        const reason = end?.data?.reason
        // A reload's stop reads disposed in DSH's log, a parent's stop parent (0141 row 4).
        if (reason?.kind === 'aborted' && ['parent', 'disposed'].includes(reason.reason?.kind)) stopped.push([id, cursor])
      }
      if (stopped.length === 0) return
      const names = new Map()
      await app.scanBack({ kind: 'session', sessionId: coordinator }, (event) => {
        const entry = event.type === 'subagent/catalog' ? event.data : undefined
        // An older entry has no name and an external child's label is optional (0131 p2#6).
        if (entry?.name && !names.has(entry.childId) && stopped.some(([id]) => id === entry.childId)) names.set(entry.childId, entry.label ? `${entry.name} (${entry.label})` : entry.name)
        return names.size === stopped.length
      })
      const list = stopped.map(([id]) => names.get(id) ?? id).join(', ')
      const whose = current === undefined ? "the previous coordinator's" : 'your'
      // Several make the whole sentence plural (0131 p2#2).
      const text = stopped.length === 1
        ? `DSH reloaded and stopped ${whose} subagent ${list} before it finished; nothing more will come from it. Start it again if you still need its answer.`
        : `DSH reloaded and stopped ${whose} subagents ${list} before they finished; nothing more will come from them. Start them again if you still need their answers.`
      await app.followupTo(target, userMessage(`<projects-notice project="${project.name}">\n${text}\n</projects-notice>`, 'projects-notice'))
      for (const [, cursor] of stopped) cursor.stopNoticed = true
      store.save()
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: stopped subagents of ${coordinator} not reported, tried again at the next check: ${error?.message ?? error}`)
    } finally {
      checkingStops.delete(coordinator)
    }
  }

  function watchCoordinators() {
    ctx.on('agent/created', ({ agent }) => { if (app.coordinatedProject(agent.id) !== undefined) checkStops(agent.id) })
  }

  function findStops() {
    // Once at start, for each coordinator: a reload may have stopped its subagents (0131 row 9).
    ctx.inject(['sessionController'], () => {
      for (const project of Object.values(store.data.projects)) {
        for (const id of [project.coordinatorSessionId, ...(project.previousCoordinators ?? [])]) if (id !== undefined) checkStops(id)
      }
    })
  }

  // A reload of Hookah disposes every session it made (0132): a turn it cut off is resumed, and a subagent that
  // outlives it has its result passed on, since DSH drops a settlement whose parent agent was re-created.
  /**
   * The newest turn/end of a log and the newest text inside that turn; end is undefined before any turn ends. A turn/start
   * newer than any turn/end is a turn still open, or one a kill left without its end (0132 p0#1): its number is `open`.
   */
  async function lastTurn(address) {
    let end
    let text
    let open
    await app.scanBack(address, (event) => {
      if (end === undefined) {
        if (event.type === 'turn/start') open = event.data?.turn
        if (event.type === 'turn/end') end = event
        return open !== undefined
      }
      if (event.type === 'turn/start') return true
      if (event.type !== 'assistant/message') return false
      const found = (event.data?.message?.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('')
      if (found.trim() !== '') text = found
      return text !== undefined
    })
    return { end, text, open }
  }
  /** The coordinators' messages no thread had read when Hookah loaded. */
  let unreadAtStart
  /**
   * Threads a reload caught between Hookah's stop and the word to go on: each gets it now (0173 row 5). Returns them with
   * the ids of the messages that go with it. One whose log has a later turn had the word already.
   */
  async function finishStops() {
    const kept = new Map()
    for (const [id, thread] of Object.entries(store.data.threads)) {
      // One stopped for its tokens keeps what it has not read until the owner's press, and nothing here starts it.
      if (thread.stopped !== undefined) {
        kept.set(id, new Set(thread.stopped.messages.map((m) => m.id)))
        // The reload came before its report.
        if (thread.removedAt === undefined && thread.state !== 'resolved' && !app.archivedIds().has(id)) app.tellStop(id, thread)
      }
      if (thread.goOn === undefined) continue
      try {
        const { end, open } = await lastTurn({ kind: 'session', sessionId: id })
        if ((open ?? end?.data?.turn ?? 0) > thread.goOn.turn) {
          delete thread.goOn
          store.save()
          continue
        }
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: log of ${id} not read, it goes on all the same: ${error?.message ?? error}`)
      }
      kept.set(id, new Set(thread.goOn.messages.map((m) => m.id)))
      app.goOn(id)
    }
    return kept
  }
  /** Once at start: each open thread and current coordinator whose last turn a disposal cut off is resumed (0132 rows 1, 6). */
  async function resumeCutTurns() {
    const archived = app.archivedIds()
    const kept = await finishStops()
    const sessions = Object.entries(store.data.threads)
      .filter(([id, t]) => !kept.has(id) && t.removedAt === undefined && t.state !== 'resolved' && !archived.has(id))
      .map(([id, t]) => [id, store.data.projects[t.projectId], t, 'resumedTurn'])
    for (const project of Object.values(store.data.projects)) {
      // Not mid-rollover: the gate would hold the notice for the successor, and the rollover goes on without a handoff (p1#9).
      if (project.coordinatorSessionId !== undefined && !archived.has(project.coordinatorSessionId) && project.rollover === undefined) sessions.push([project.coordinatorSessionId, project, project, 'coordinatorResumedTurn'])
    }
    for (const [id, project, record, key] of sessions) {
      if (project === undefined || project.pausedAt !== undefined || project.archivedAt !== undefined) continue
      try {
        const { end, open } = await lastTurn({ kind: 'session', sessionId: id })
        // Disposed, or killed with no turn/end at all while nothing runs it now (p0#1).
        const killed = open !== undefined && ctx.agents.get(id)?.status !== 'running'
        const turn = killed ? open : end?.data?.turn
        // A held turn whose subagents or jobs the reload killed ended completed, and nothing will start the next (0141 p1#6).
        const orphaned = !killed && key === 'resumedTurn' && turn !== undefined && record.heldTurn === turn && end?.data?.reason?.kind === 'completed'
          && app.inFlight(id) === 0 && ctx.agents.get(id)?.status !== 'running'
        if (!killed && !orphaned && (end?.data?.reason?.kind !== 'aborted' || end.data.reason.reason?.kind !== 'disposed')) continue
        if (record[key] === turn) continue
        if (key === 'resumedTurn' && turn <= (record.lastReportedTurn ?? 0)) continue
        await app.followupTo(id, app.notice(project, orphaned ? 'A reload stopped the subagents or background jobs your last turn waited on. Check what they finished, then go on.'
          : 'A reload stopped your turn before it finished. Pick up where you left off.'))
        record[key] = turn
        store.save()
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: ${id} not resumed after a reload: ${error?.message ?? error}`)
      }
    }
    // Each is taken off the set, so a service that comes back later sends nothing twice (0135 p2#10).
    const since = Date.now() - 86_400_000
    for (const [id, t] of Object.entries(store.data.threads)) {
      const project = store.data.projects[t.projectId]
      // One the owner took out of DSH's queue is never read, so none is kept past a day.
      if (t.unread?.some((m) => m.at < since)) t.unread = t.unread.filter((m) => m.at >= since)
      // Resume sends what a pause holds.
      const unread = (t.unread ?? []).filter((m) => unreadAtStart.delete(m) && !kept.get(id)?.has(m.id) && !project?.held?.some((h) => h.message.id === m.id))
      if (unread.length === 0 || t.removedAt !== undefined || archived.has(id) || project === undefined || project.archivedAt !== undefined) continue
      const message = app.notice(project, `A reload came before you read this, so it may reach you twice.\n\n${unread.map((m) => m.text).join('\n\n')}`)
      for (const m of unread) m.id = message.id
      store.save()
      await app.followupTo(id, message)
        .catch((error) => ctx.logger?.warn?.(`hookah-projects: message for ${id} not sent again after a reload: ${error?.message ?? error}`))
    }
  }

  /** Subagents running at start whose parent Hookah made: id → parent id (0132 row 2, p1#2). In memory only. */
  const orphans = new Map()
  /** The project an orphan's parent belongs to, and whether that parent was a coordinator. */
  function orphanHome(parent) {
    const thread = store.data.threads[parent]
    if (thread !== undefined) return thread.removedAt === undefined && thread.state !== 'resolved' && !app.archivedIds().has(parent) ? { project: store.data.projects[thread.projectId], coordinator: false } : undefined
    const project = Object.values(store.data.projects).find((p) => p.coordinatorSessionId === parent || p.previousCoordinators?.includes(parent))
    return project === undefined ? undefined : { project, coordinator: true }
  }

  /** Pass on what an orphan ended with, once it is no longer running (0132 rows 3-5). */
  async function passOrphans() {
    for (const [id, parent] of orphans) {
      if (ctx.agents.get(id)?.status === 'running') continue
      const home = orphanHome(parent)
      const target = home?.coordinator ? home.project?.coordinatorSessionId : parent
      // A coordinator archived in DSH counts as none: its archive gate would drop the notice without a word (p1#8).
      if (home?.project === undefined || home.project.archivedAt !== undefined || target === undefined || app.archivedIds().has(target)) { orphans.delete(id); continue }
      try {
        const { end, text } = await lastTurn({ kind: 'subagent', parentSessionId: parent, childSessionId: id, mode: 'unknown' })
        const reason = end?.data?.reason
        // Never ended (p1#4), or stopped with its parent: 0131's notice covers the latter (row 3).
        // A coordinator's orphan a reload stopped (disposed) is 0131's too, so it is told once (0141 p1#3).
        if (end === undefined || (reason?.kind === 'aborted' && (reason.reason?.kind === 'parent' || (home.coordinator && reason.reason?.kind === 'disposed')))) { orphans.delete(id); continue }
        let delivered = false
        let entry
        await app.scanBack({ kind: 'session', sessionId: parent }, (event) => {
          // Delivered, or queued for a turn not yet started (p1#5).
          const sources = event.type === 'user/message' ? [event.data?.source] : event.type === 'agent/inbox/spliced' ? (event.data?.inserted ?? []).map((m) => m.source) : []
          if (sources.some((source) => source?.kind === 'subagent-settled' && source.senderSessionId === id)) delivered = true
          if (event.type === 'subagent/catalog' && event.data?.childId === id) entry = event.data
          return delivered || entry !== undefined
        })
        if (!delivered) {
          const name = entry?.name ? (entry.label ? `${entry.name} (${entry.label})` : entry.name) : id
          const subject = home.coordinator && parent !== target ? "The previous coordinator's subagent" : 'Your subagent'
          const ended = reason?.kind === 'completed' ? 'finished' : `ended (${reason?.kind ?? 'unknown'})`
          const closing = text === undefined ? 'It left no closing message.' : `Its closing message:\n${text}`
          await app.followupTo(target, app.notice(home.project, `${subject} ${name} ${ended} after a reload of Hookah, so DSH could not hand over its result. ${closing}`))
        }
        orphans.delete(id)
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: result of subagent ${id} not passed on, tried again at the next check: ${error?.message ?? error}`)
      }
    }
  }
  let orphanPass
  const checkOrphans = () => {
    orphanPass ??= passOrphans()
      .catch((error) => ctx.logger?.warn?.(`hookah-projects: orphaned subagents not checked: ${error?.message ?? error}`))
      .finally(() => { orphanPass = undefined })
    return orphanPass
  }

  function recover() {
    unreadAtStart = new Set(Object.values(store.data.threads).flatMap((t) => t.unread ?? []))
    ctx.inject(['sessionController', 'workspaceRegistry'], () => app.cutTurnsResumed = resumeCutTurns().catch((error) =>
      ctx.logger?.warn?.(`hookah-projects: cut-off turns not resumed: ${error?.message ?? error}`)))
    for (const agent of ctx.agents?.list?.() ?? []) {
      const header = agent.session?.header
      if (agent.status === 'running' && header?.origin === 'subagent' && orphanHome(header.parentSession) !== undefined) orphans.set(agent.id, header.parentSession)
    }
    ctx.effect(() => {
      const timer = setInterval(checkOrphans, 60000)
      timer.unref?.()
      return () => clearInterval(timer)
    }, 'hookah-projects: orphaned subagents')
  }

  Object.assign(app, {
    watchCoordinators, findStops, recover,
  })
}
