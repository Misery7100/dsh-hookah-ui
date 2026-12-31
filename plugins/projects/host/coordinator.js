/** A project's coordinator: starting it, telling it things, and rolling it over to a fresh session. */
import { randomUUID } from 'node:crypto'
import { PROPOSE_RULE_TOOL, userMessage } from './common.js'
import { coordinatorBrief } from './prompts.js'
import { inTokens } from './store.js'

export function coordinator(app) {
  const { ctx, store } = app

  // Rollover (0127 P2): the old coordinator writes a handoff, a fresh one starts from it and the project's state.
  const ROLLOVER_IDLE_MS = 10 * 60000
  const HANDOFF_WAIT_MS = 10 * 60000
  /** How long an old coordinator stays before it is archived: a page that shows it goes to its successor meanwhile (0165 row 20). */
  const HANDED_OVER_MS = 4000
  /** The old coordinators in that time. */
  const handedOver = new Set()
  const bootAt = Date.now()
  /** Per project rolling over since this start: { turn, text } of the turn that took the request (0127 rows 7-8). */
  const rollovers = new Map()
  /** Projects whose switch is under way, so none runs twice. */
  const switching = new Set()
  /** Per coordinator session, when its last turn ended (0127 row 5). */
  const turnEnded = new Map()
  /** Per project whose automatic rollover failed, the ids of what the failure sent; cleared by any other message (0127 p2#13). */
  const autoFailed = new Map()
  /** The coordinator's context: its newest stored call, else DSH's meter, else 0 (0127 p2#16). */
  const contextOf = (project) => {
    if (project.coordinatorContext !== undefined) return project.coordinatorContext
    const agent = ctx.agents.get(project.coordinatorSessionId)
    try {
      return (agent && ctx.get('tokenMeter')?.contextPressure(agent.session)?.pressureTokens) || 0
    } catch {
      return 0
    }
  }
  const kTokens = (n) => `${Math.round(n / 1000)}K`

  /** Refused as row 4 lists; otherwise the request goes to the old coordinator (0127 rows 4, 6, 16). */
  async function startRollover(id, by) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    if (project.archivedAt !== undefined) throw new Error(`project ${id} is archived; unarchive it first`)
    if (project.coordinatorSessionId === undefined) throw new Error(`project ${id} has no coordinator`)
    if (project.pausedAt !== undefined) throw new Error(`project ${id} is paused; resume it first`)
    if (project.rollover !== undefined) throw new Error(`project ${id} is already rolling over`)
    const from = project.coordinatorSessionId
    project.rollover = { from, startedAt: new Date().toISOString(), by }
    rollovers.set(id, {})
    store.save()
    store.flush()
    const request = `Hookah is moving project ${project.name} to a fresh coordinator session: this one has grown to ${kTokens(contextOf(project))} tokens. Write a handoff for your successor and end your turn; call no tools.\n`
      + 'In under 400 words: what the owner decided or asked that no spec, memory line or thread task holds yet; what you are waiting on, and from whom; what you meant to do next; '
      + "rules worth proposing that you have not proposed, one line each with the threads: a standing rule two or more threads' reports support, or a review rule for a defect a review missed.\n"
      + 'Leave out what the project state shows: threads, their reports, reviews owed, queued starts, budget.'
    try {
      await app.followupTo(from, userMessage(request, 'projects-rollover'))
    } catch (error) {
      // No turn will take it: on at once, without a handoff (0127 p2#8).
      ctx.logger?.warn?.(`hookah-projects: rollover request to ${from} not sent: ${error?.message ?? error}; going on without a handoff`)
      switchCoordinator(project)
    }
    return `project ${id} is rolling over to a fresh coordinator`
  }

  /** What the successor reads of the project now (0127 row 11, p2#7). */
  function rolloverState(project) {
    const archived = app.archivedIds()
    const threads = Object.entries(store.data.threads)
      .filter(([id, t]) => t.projectId === project.id && t.removedAt === undefined && !archived.has(id))
      .sort(([, a], [, b]) => a.createdAt - b.createdAt)
      .map(([id, t]) => {
        const state = t.state === 'resolved' ? 'resolved' : app.atWork(id) ? 'working' : 'idle'
        const status = /\bstatus="([^"]*)"/.exec(t.lastReport ?? '')?.[1]
        const report = `${t.stopped === undefined ? '' : `stopped at ${inTokens(t.stopped.tokens)} tokens until the owner lets it go on, `}${status === undefined ? 'no report yet' : `last report ${status} on turn ${t.lastReportedTurn}`}`
        return `- ${t.branch} (${id})${t.title === undefined ? '' : ` "${t.title}"`}: ${state}, ${report}${app.reviewing.has(id) ? ', under review, its report comes to you' : state !== 'resolved' && app.reviewOwed(t) ? ', review owed' : ''}${t.check?.passed === false ? ', check failed' : ''}`
      })
    // As the card words them (0125 row 9, 0119 row 4).
    const queued = Object.values(store.data.queued ?? {}).filter((e) => e.projectId === project.id).map((e) => {
      const task = app.nameOf(e.args).replace(/\s+/g, ' ')
      return e.startsAt === undefined ? `- Queued: ${task} — start not checked yet` : `- Queued: ${task} — starts ${e.startsAt.slice(11, 16)} UTC, ${e.model} at ${e.factor}×`
    })
    // What else is in flight, so a successor expects it (0141 row 5).
    const waits = Object.entries(project.prWaits ?? {}).sort(([, a], [, b]) => a.at - b.at)
      .map(([url, { at }]) => `- Watching ${url} since ${new Date(at).toISOString().slice(11, 16)} UTC; Hookah tells you of each change once it settles, and when it merges or closes`)
    // A reviewer Hookah started answers to Hookah (0147 p1#8).
    const own = [...app.reviewing].reduce((sum, [id, { running }]) => sum + (store.data.threads[id]?.projectId === project.id ? running : 0), 0)
    const running = project.rollover === undefined ? 0 : Math.max(0, app.runningChildren(project.rollover.from) - own)
    const children = running === 0 ? [] : [running === 1 ? "- 1 of the previous coordinator's subagents still runs; its answer comes to you"
      : `- ${running} of the previous coordinator's subagents still run; their answers come to you`]
    const limits = app.budgetOf(project), spend = Object.keys(limits).length === 0 ? undefined : app.projectSpend(project)
    const budget = [['daily', 'Today', 'today'], ['weekly', 'week', 'week']].filter(([period]) => limits[period] !== undefined)
      .map(([period, label, key]) => `${label} ${app.usd(spend[key].cost)} of ${app.usd(limits[period])}`)
    return [...(threads.length === 0 ? ['(no open threads)'] : threads), ...waits, ...children, ...queued, ...(budget.length === 0 ? [] : [`- ${budget.join(' · ')}`])].join('\n')
  }

  /**
   * Make the successor, brief it, hand it what was held, archive the old session and clear the record (0127 rows 9-14).
   * A successor already recorded is never made twice (row 15).
   */
  async function switchCoordinator(project, handoff) {
    if (project.rollover === undefined || switching.has(project.id)) return
    switching.add(project.id)
    const { from } = project.rollover
    try {
      if (project.coordinatorSessionId === from) {
        const brief = `You take over as coordinator of the project ${project.name} (id ${project.id}) from session ${from}, which grew to ${kTokens(contextOf(project))} tokens and was archived; the owner can still read it.\n\n`
          + `Its handoff:\n${handoff?.trim() ? handoff.trim().slice(0, 4000) : '(the previous coordinator wrote no handoff)'}\n\n`
          + `Project state now:\n${rolloverState(project)}\n\n`
          // A rule the handoff lists is proposed before the ready line, so it is not lost to the wait (0140 row 7).
          + `Propose with ${PROPOSE_RULE_TOOL} each rule the handoff lists as worth proposing; then reply in one line that you are ready, and wait for the owner or a report.`
        // Before the switch, so the old session's late calls are counted as the coordinator's (row 9).
        const previous = (project.previousCoordinators ??= [])
        previous.push(from)
        try {
          await openCoordinator(project, undefined, brief)
        } catch (error) {
          previous.splice(previous.lastIndexOf(from), 1)
          if (previous.length === 0) delete project.previousCoordinators
          await failRollover(project, error)
          return
        }
        delete project.coordinatorContext
        // The old coordinator's resumed turn says nothing of the successor's (0132 p1#10).
        delete project.coordinatorResumedTurn
        store.save()
      }
      // In order, each removed as it goes; what the gate holds meanwhile is delivered too (row 12).
      for (let i; (i = (project.held ?? []).findIndex((h) => h.sessionId === from)) >= 0;) {
        const [{ message }] = project.held.splice(i, 1)
        if (project.held.length === 0) delete project.held
        store.save()
        await app.followupTo(project.coordinatorSessionId, message)
          .catch((error) => ctx.logger?.warn?.(`hookah-projects: held message for ${from} not sent to ${project.coordinatorSessionId}: ${error?.message ?? error}`))
      }
      // Owed from here on, so a restart meanwhile leaves it to the minute check. Without the registry it is left as it is.
      if (ctx.get('workspaceRegistry') !== undefined) {
        handedOver.add(from)
        project.archiveOwed = [...new Set([...(project.archiveOwed ?? []), from])]
      }
      delete project.rollover
      app.count(project, 'rollovers')
      store.save()
      store.flush()
      setTimeout(() => { handedOver.delete(from); archiveOld(project, from).catch((error) => ctx.logger?.warn?.(`hookah-projects: old coordinator ${from} not archived: ${error?.message ?? error}`)) }, HANDED_OVER_MS).unref?.()
    } finally {
      switching.delete(project.id)
      rollovers.delete(project.id)
    }
  }

  /** The old coordinator stays: it hears why, then gets back what was held for it (0127 row 15, p2#2). */
  async function failRollover(project, error) {
    const { from, by } = project.rollover
    const reason = error?.message ?? String(error)
    const held = (project.held ?? []).filter((h) => h.sessionId === from)
    project.held = (project.held ?? []).filter((h) => h.sessionId !== from)
    if (project.held.length === 0) delete project.held
    delete project.rollover
    store.save()
    store.flush()
    ctx.logger?.warn?.(`hookah-projects: project ${project.id} did not roll over: ${reason}`)
    const note = userMessage(`Hookah could not start a fresh coordinator for project ${project.name}: ${reason}. You stay its coordinator; tell the owner. Held messages follow.`, 'projects-rollover')
    const sent = [note, ...held.map((h) => h.message)]
    if (by === 'auto') autoFailed.set(project.id, new Set(sent.map((m) => m.id)))
    for (const message of sent) {
      await app.followupTo(from, message).catch((e) => ctx.logger?.warn?.(`hookah-projects: message to ${from} not sent: ${e?.message ?? e}`))
    }
  }

  /** Archive one old coordinator; refused as active, it is tried again each minute (0127 row 13, p2#6). */
  async function archiveOld(project, sessionId) {
    const registry = ctx.get('workspaceRegistry')
    if (registry === undefined) return
    const owe = (owed) => {
      project.archiveOwed = [...new Set([...(project.archiveOwed ?? []).filter((s) => s !== sessionId), ...(owed ? [sessionId] : [])])]
      if (project.archiveOwed.length === 0) delete project.archiveOwed
      store.save()
    }
    try {
      await registry.archiveSession(sessionId)
      owe(false)
    } catch (error) {
      owe(Array.isArray(error?.activity))
      if (!Array.isArray(error?.activity) && error?.name !== 'WorkspaceUnknownSessionError') {
        ctx.logger?.warn?.(`hookah-projects: old coordinator ${sessionId} not archived: ${error?.message ?? error}`)
      }
    }
  }

  /** The minute check's rollover part: archives owed, handoffs overdue or lost to a restart, and the automatic start. */
  async function runRollovers() {
    if (ctx.get('sessionController') === undefined) return
    for (const project of Object.values(store.data.projects)) {
      const limit = app.valueOf(project, 'rolloverTokens')
      for (const sessionId of project.archiveOwed ?? []) if (!handedOver.has(sessionId)) await archiveOld(project, sessionId)
      if (project.rollover !== undefined) {
        // Begun before this start, or 10 minutes without its handoff: on without one (0127 rows 7, 15, p2#3).
        if (!rollovers.has(project.id) || Date.now() - Date.parse(project.rollover.startedAt) >= HANDOFF_WAIT_MS) await switchCoordinator(project)
        continue
      }
      const hub = project.coordinatorSessionId
      if (!(limit > 0) || hub === undefined || !(project.coordinatorContext >= limit) || project.pausedAt !== undefined
        || project.archivedAt !== undefined || autoFailed.has(project.id)) continue
      // Idle: no turn end for 10 minutes and not running now (0127 p2#5); its subagents may run on (0133 rows 1, 3).
      if (Date.now() - (turnEnded.get(hub) ?? bootAt) < ROLLOVER_IDLE_MS || ctx.agents.get(hub)?.status === 'running') continue
      await startRollover(project.id, 'auto').catch((error) => ctx.logger?.warn?.(`hookah-projects: ${project.id} did not start a rollover: ${error?.message ?? error}`))
    }
  }

  /** `caller` is the session that ran the command; one started from the panel has none and is a top-level session (0110 row 15). */
  async function createCoordinator(caller, { id, options }) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    if (project.archivedAt !== undefined) throw new Error(`project ${id} is archived; unarchive it first`)
    if (project.coordinatorSessionId !== undefined) {
      const ignored = Object.keys(options).length === 0 ? '' : `; ${Object.keys(options).join(', ')} not applied`
      return `project ${id} already has coordinator ${project.coordinatorSessionId}${ignored}`
    }
    dropDraft(project)
    // What the command names becomes the project's own once the session stands (0165 row 5).
    const stored = app.valueOf(project, 'coordinatorModel')
    const named = {
      ...(options.preset === undefined ? {} : { coordinatorPreset: options.preset }),
      ...([options.provider, options.model, options.effort].every((part) => part === undefined) ? {}
        : { coordinatorModel: { provider: options.provider ?? stored.provider, model: options.model ?? stored.model, effort: options.effort ?? stored.effort ?? '' } }),
    }
    const { sessionId, home } = await openCoordinator(project, caller, coordinatorBrief(project, waitingOf(project)), { named })
    return `coordinator ${sessionId} created for project ${id} in ${home}; its threads now report to it`
  }

  /** Reports made without a coordinator were skipped: only how each ended is stored (0162 row 1). */
  function waitingOf(project) {
    const archived = app.archivedIds()
    return Object.entries(store.data.threads)
      .filter(([id, t]) => t.projectId === project.id && t.removedAt === undefined && t.state !== 'resolved' && !archived.has(id)
        && (t.lastStatus === 'blocked' || t.lastStatus === 'question' || t.check?.passed === false || app.reviewOwed(t)))
      .map(([id, t]) => `- ${t.branch} (${id}): ${t.check?.passed === false ? 'its check failed' : t.lastStatus === 'question' ? 'has a question' : t.lastStatus === 'blocked' ? 'blocked' : 'done, review owed'}`)
  }

  /** Per project, the draft being made. */
  const drafting = new Map()
  /**
   * The session the page's field writes to while the project has no coordinator, or an archived one (0163 row 15). It is
   * kept as draftCoordinator and becomes the coordinator with its first message, so until then every report, review and
   * recovery finds none. A draft dsh no longer has is made again.
   * @returns {Promise<{ sessionId: string }>} the draft, or the coordinator that is there.
   */
  async function draftCoordinator(id) {
    const project = app.projectOf(id)
    if (project.archivedAt !== undefined) throw new Error(`project ${id} is archived; unarchive it first`)
    if (project.coordinatorSessionId !== undefined && !app.archivedIds().has(project.coordinatorSessionId)) return { sessionId: project.coordinatorSessionId }
    if (!drafting.has(id)) {
      drafting.set(id, (async () => {
        const kept = project.draftCoordinator
        if (kept !== undefined && !app.archivedIds().has(kept) && (ctx.agents.get(kept) !== undefined || (await ctx.get('sessionPersistence')?.stat(kept))?.header !== undefined)) return kept
        const { sessionId } = await openCoordinator(project, undefined, undefined, { seat: 'draftCoordinator' })
        return sessionId
      })().finally(() => drafting.delete(id)))
    }
    const sessionId = await drafting.get(id)
    if (store.data.projects[id]?.draftCoordinator === sessionId) return { sessionId }
    // Dropped while it was being made, when dsh had no session to archive yet.
    archiveDraft(sessionId)
    return draftCoordinator(id)
  }

  const archiveDraft = (sessionId) => {
    Promise.resolve(ctx.get('workspaceRegistry')?.archiveSession(sessionId))
      .catch((error) => ctx.logger?.warn?.(`hookah-projects: draft ${sessionId} not archived: ${error?.message ?? error}`))
  }

  /**
   * Forget a draft: another coordinator was started, its preset or model changed, or the project goes. dsh never lists
   * it, for it is blank. A message a pause held for it waits for whoever coordinates at Resume.
   */
  function dropDraft(project) {
    if (project.draftCoordinator === undefined) return
    const sessionId = project.draftCoordinator
    delete project.draftCoordinator
    for (const held of project.held ?? []) if (held.sessionId === sessionId) delete held.sessionId
    store.save()
    archiveDraft(sessionId)
  }

  /** A draft's first step makes it the project's coordinator, and its brief goes before the owner's message (0163 row 15). */
  async function adoptDraft(project, payload, next) {
    const decision = await next()
    if (decision.kind === 'reject' || decision.messages.length === 0 || project.draftCoordinator !== payload.agent.id) return decision
    const brief = coordinatorBrief(project, waitingOf(project), true)
    if (project.coordinatorSessionId !== undefined) (project.previousCoordinators ??= []).push(project.coordinatorSessionId)
    project.coordinatorSessionId = payload.agent.id
    for (const key of ['draftCoordinator', 'coordinatorContext', 'coordinatorResumedTurn']) delete project[key]
    project.updatedAt = Date.now()
    app.skipLogged.delete(project.id)
    store.save()
    store.flush()
    return { ...decision, messages: [userMessage(brief, 'projects-brief'), ...decision.messages] }
  }

  /**
   * Create a project's coordinator session, join it to the workspace, pin it and send it `brief` (0110 row 18, 0113
   * rows 4, 9-10); a rollover's successor is made the same way (0127 row 9). A failed create restores what was stored.
   * Without a brief it is a draft, sent nothing.
   */
  async function openCoordinator(project, caller, brief, { seat = 'coordinatorSessionId', named = {} } = {}) {
    // Recorded before the first await: a concurrent command sees it and creates nothing,
    // and the agent/created listener already knows the session as this project's coordinator.
    const sessionId = `session-${randomUUID()}`
    const before = project[seat]
    project[seat] = sessionId
    let handle
    let home
    try {
      const valueOf = (key) => named[key] ?? app.valueOf(project, key)
      const { preset, ...composed } = await app.compose(project, app.selectionOf(valueOf('coordinatorModel')), valueOf('coordinatorPreset'))
      home = await app.ensureHome(project)
      // Born in the project's home and staying there: its writes go through threads (0113 row 4).
      handle = await ctx.agents.create({
        sessionId,
        meta: { cwd: home, ...(caller === undefined ? {} : { parentSession: caller.id }), ...(preset === undefined ? {} : { agentPreset: preset }) },
        ...composed,
      })
    } catch (error) {
      if (project[seat] === sessionId) {
        if (before === undefined) delete project[seat]
        else project[seat] = before
      }
      throw error
    }
    if (Object.keys(named).length > 0) project.own = { ...project.own, ...named }
    project.updatedAt = Date.now()
    app.skipLogged.delete(project.id)
    store.save()
    await app.joinWorkspace(sessionId, home)
    app.nameSession(handle.agent.session, `${project.name} coordinator`)
    if (brief === undefined) return { sessionId, home }
    // Its first turn takes it out of DSH's blank state, so the sidebar shows it (0110 row 18).
    try {
      handle.agent.followup(userMessage(brief, 'user'))
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: brief not sent to coordinator ${sessionId}: ${error?.message ?? error}`)
    }
    return { sessionId, home }
  }

  /** The project `sessionId` coordinates, or will with its first message, if any. */
  const coordinatedProject = (sessionId) => Object.values(store.data.projects).find((p) => p.coordinatorSessionId === sessionId || p.draftCoordinator === sessionId)
  // Rollovers: the same minute, their own pass (0127 rows 5, 7, 13, 15).
  let rolloverPass
  const checkRollovers = () => {
    rolloverPass ??= runRollovers()
      .catch((error) => ctx.logger?.warn?.(`hookah-projects: rollovers not checked: ${error?.message ?? error}`))
      .finally(() => { rolloverPass = undefined })
    return rolloverPass
  }

  function watchRollovers() {
    ctx.effect(() => {
      const timer = setInterval(checkRollovers, 60000)
      timer.unref?.()
      return () => clearInterval(timer)
    }, 'hookah-projects: rollovers')
  }

  // A rolling coordinator's messages are held for its successor; one not yet archived sends them on (0127 row 8, p2#15).
  async function gateRollover(project, payload, next) {
    const decision = await next()
    if (decision.kind === 'reject') return decision
    const request = (m) => m.source?.kind === 'projects-rollover'
    const live = project.rollover?.from === payload.agent.id ? rollovers.get(project.id) : undefined
    if (live !== undefined && live.turn === undefined && (payload.messages ?? []).some(request)) live.turn = payload.turn
    const moved = (payload.messages ?? []).filter((m) => !request(m))
    if (moved.length === 0) return decision
    if (project.rollover?.from === payload.agent.id) {
      for (const message of moved) (project.held ??= []).push({ sessionId: payload.agent.id, message })
      store.save()
      store.flush()
    } else {
      for (const message of moved) {
        app.followupTo(project.coordinatorSessionId, message)
          .catch((error) => ctx.logger?.warn?.(`hookah-projects: message for ${payload.agent.id} not sent on to ${project.coordinatorSessionId}: ${error?.message ?? error}`))
      }
    }
    const messages = decision.messages.filter((m) => !moved.includes(m))
    // A later step goes on with its tool results; an empty first one would be a turn with nothing to answer (p2#10).
    return messages.length === 0 && payload.step === 1 ? { kind: 'reject' } : { ...decision, messages }
  }

  function watchTurns() {
    // A coordinator's turn ends set its idle clock; the rolling one's request turn gives the handoff (0127 rows 5, 7).
    ctx.on('session/event', (session, event) => {
      if (event.type === 'turn/end') {
        if (coordinatedProject(session.id) !== undefined) turnEnded.set(session.id, Date.now())
      }
      const project = Object.values(store.data.projects).find((p) => p.rollover?.from === session.id)
      const live = project === undefined ? undefined : rollovers.get(project.id)
      if (live?.turn === undefined) return
      if (event.type === 'assistant/message') {
        const text = event.data.message.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
        if (text.trim() !== '') live.text = text
      }
      if (event.type === 'turn/end' && event.data.turn === live.turn) {
        switchCoordinator(project, event.data.reason?.kind === 'error' ? undefined : live.text)
          .catch((error) => ctx.logger?.warn?.(`hookah-projects: ${project.id} did not roll over: ${error?.message ?? error}`))
      }
    })
  }

  /**
   * The project's coordinator, unless it has none or DSH archived it: alerts go nowhere else (0102 row 1, 0119 rows 7-8).
   * Without the workspace registry nobody can tell, so nothing is sent.
   */
  function liveCoordinator(project) {
    const hub = project?.coordinatorSessionId
    return hub === undefined || ctx.get('workspaceRegistry') === undefined || app.archivedIds().has(hub) ? undefined : hub
  }

  /** One budget, runaway or memory message to the project's coordinator; a failed send is logged, not retried. */
  function tellCoordinator(project, text, kind = 'budget') {
    const resolver = ctx.get('sessionController')
    return Promise.resolve(resolver?.resolveAgent(project.coordinatorSessionId)).then((resolved) => {
      if (resolved?.agent === undefined) throw resolved?.error ?? new Error('the coordinator could not be resolved')
      resolved.agent.followup(userMessage(text, `projects-${kind}`))
    }).catch((error) => ctx.logger?.warn?.(`hookah-projects: ${kind} message to ${project.id} not sent: ${error?.message ?? error}`))
  }
  const notice = (project, text) => userMessage(`<projects-notice project="${project.name}">\n${text}\n</projects-notice>`, 'projects-notice')

  Object.assign(app, {
    turnEnded, autoFailed, kTokens, startRollover, createCoordinator, draftCoordinator, dropDraft, adoptDraft, coordinatedProject, gateRollover,
    liveCoordinator, tellCoordinator, notice, watchRollovers, watchTurns,
  })
}
