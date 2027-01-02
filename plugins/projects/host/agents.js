/** What each live session may do: its tools, its sandbox, and the steps it may take. */
import { CHECKLIST_TOOL, STRING_OUTPUT, SUBAGENT_DENIED_TOOLS, THREAD_DENIED_TOOLS, promptSection } from './common.js'
import { CHECKLISTS, coordinatorProtocol, threadProtocol } from './prompts.js'
import { projectForCwd } from './store.js'
import { COORDINATOR_HIDDEN_TOOLS } from './values.js'

export function agents(app) {
  const { ctx, cfg, store } = app

  /** The non-broken presets the spawn tool offers, as { id, description }; undefined without a preset registry. */
  let roster
  async function loadRoster() {
    const presets = ctx.get('agentPresets')
    roster = presets === undefined ? undefined
      : (await presets.list()).filter((p) => p.broken === undefined).map((p) => ({ id: p.id, ...(p.description === undefined ? {} : { description: p.description }) }))
    return roster
  }

  function readPresets() {
    loadRoster().catch((error) => ctx.logger?.warn?.(`hookah-projects: the preset list failed: ${error?.message ?? error}`))
  }

  /** One kind of task's checklist, for the coordinator before it writes criteria (0122 row 20). */
  function checklistTool() {
    return {
      name: CHECKLIST_TOOL,
      description: "The checklist to read before you write the criteria for one kind of task. Read only the kind at hand; its words are for you, not for the thread's task.",
      parameters: {
        type: 'object',
        properties: { type: { type: 'string', enum: Object.keys(CHECKLISTS), description: 'The kind of task.' } },
        required: ['type'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args) {
        if (typeof args?.type !== 'string' || !Object.hasOwn(CHECKLISTS, args.type)) throw new Error(`type must be one of: ${Object.keys(CHECKLISTS).join(', ')}`)
        return CHECKLISTS[args.type]
      },
    }
  }

  // Per-agent registrations live on agent.ctx; their disposers are also kept here, so unloading the plugin removes them.
  const toolDisposers = new Map()
  /** Per coordinator, what builds its spawn tool again: the tool names the project's folders as they were (0171 row 6). */
  const renew = new Map()
  const renewSpawnTool = (project) => { for (const one of renew.values()) if (one.project === project) one.again() }
  /** Coordinators get the spawn tool; threads lose session_send_message and rtk_run, so no thread reaches another session or works outside its worktree; a coordinator's subagents are read-only. */
  function equip(agent) {
    if (toolDisposers.has(agent.id) || ctx.get('tools') === undefined) return
    const project = app.coordinatedProject(agent.id)
    if (project !== undefined) {
      toolDisposers.set(agent.id, agent.ctx.effect(() => {
        let hidden = () => {}
        try {
          hidden = agent.ctx.tools.restrict({ deny: [...app.valueOf(project, 'coordinatorHiddenTools')] })
        } catch (error) {
          // DSH refuses some names outright; a coordinator that starts matters more than its tokens (0148 p1#2).
          ctx.logger?.warn?.(`hookah-projects: no tool hidden from coordinator ${agent.id}: ${error?.message ?? error}`)
        }
        // Registered at once from the cached roster, so the first turn has the tool; swapped if a fresh read differs.
        const built = JSON.stringify(roster)
        let spawn = agent.ctx.tools.register(app.spawnTool(project, roster))
        const memory = agent.ctx.tools.register(app.memoryTool(project))
        const rewrite = agent.ctx.tools.register(app.memoryRewriteTool(project))
        const message = agent.ctx.tools.register(app.messageTool(project))
        const close = agent.ctx.tools.register(app.closeTool(project))
        const checklist = agent.ctx.tools.register(checklistTool())
        const brief = agent.ctx.tools.register(app.reviewBriefTool(project))
        const record = agent.ctx.tools.register(app.reviewRecordTool(project))
        const watch = agent.ctx.tools.register(app.watchTool(project))
        const propose = agent.ctx.tools.register(app.proposeRuleTool(project))
        const prompt = promptSection(agent, { name: 'projects-coordinator', order: 9500, text: () => coordinatorProtocol(project, cfg, app.pullsOn(project)) })
        let live = true
        loadRoster().then((fresh) => {
          if (!live || JSON.stringify(fresh) === built) return
          spawn()
          spawn = agent.ctx.tools.register(app.spawnTool(project, fresh))
        }).catch((error) => ctx.logger?.warn?.(`hookah-projects: the preset list failed: ${error?.message ?? error}`))
        renew.set(agent.id, { project, again: () => { spawn(); spawn = agent.ctx.tools.register(app.spawnTool(project, roster)) } })
        return () => {
          live = false
          renew.delete(agent.id)
          spawn()
          memory()
          rewrite()
          message()
          close()
          checklist()
          brief()
          record()
          watch()
          propose()
          prompt()
          hidden()
        }
      }, 'hookah-projects: coordinator tools'))
    } else if (store.data.threads[agent.id] !== undefined) {
      const thread = store.data.threads[agent.id]
      toolDisposers.set(agent.id, agent.ctx.effect(() => {
        const isolation = agent.ctx.tools.restrict({ deny: [...THREAD_DENIED_TOOLS] })
        // A removed thread keeps its isolation but has no project left to work for (0115 row 3).
        const project = thread.removedAt === undefined ? store.data.projects[thread.projectId] : undefined
        const prompt = project === undefined ? () => {} : promptSection(agent, { name: 'projects-thread', order: 9500, text: () => threadProtocol(project, thread, app.pullsOn(project)) })
        return () => {
          isolation()
          prompt()
        }
      }, 'hookah-projects: thread isolation'))
    } else {
      // A subagent is made in DSH's subagent context, outside its parent's scope, so it is restricted on its own.
      const root = subagentRootOf(agent)
      if (root?.kind === 'thread') {
        // The thread's deny (0102 row 12, 0123 row 1).
        toolDisposers.set(agent.id, agent.ctx.effect(() => agent.ctx.tools.restrict({ deny: [...THREAD_DENIED_TOOLS] }), 'hookah-projects: thread isolation'))
      } else if (root?.kind === 'coordinator') {
        // The deny first: a sandbox that cannot be set only warns (0124 p1#3). A tester writes files only where its sandbox holds (0179 row 5).
        const writes = app.testers.has(agent.id) && sandbox(agent, 'workspace-write')
        toolDisposers.set(agent.id, agent.ctx.effect(() => agent.ctx.tools.restrict({ deny: SUBAGENT_DENIED_TOOLS.filter((name) => !writes || !TESTER_TOOLS.includes(name)) }), `hookah-projects: ${writes ? 'tester' : 'read-only subagent'}`))
        if (!writes) sandbox(agent, 'read-only')
      }
    }
  }
  /** The tools that write files, which a tester has: its sandbox lets them write in its own folder alone. */
  const TESTER_TOOLS = ['write', 'edit', 'apply_patch']
  /** Puts a coordinator's subagent in one of DSH's sandboxes, once: the event stays in its own log (0124 row 3). Returns whether it is in it. */
  function sandbox(agent, mode) {
    const policy = ctx.get('sandboxPolicy')
    let reason
    try {
      if (policy === undefined) reason = 'DSH has no sandbox policy'
      else if (typeof agent.session?.append !== 'function') reason = 'its session takes no events'
      else if (policy.overrideOf?.(agent.session) !== mode) agent.session.append('sandbox/mode', { mode })
    } catch (error) {
      reason = error?.message ?? String(error)
    }
    if (reason !== undefined) ctx.logger?.warn?.(`hookah-projects: subagent ${agent.id} of a coordinator has no ${mode} sandbox: ${reason}`)
    return reason === undefined
  }
  /** The first recorded thread or project coordinator a subagent chain started from, walking parentSession while the origin is subagent. */
  function subagentRootOf(agent) {
    const seen = new Set([agent.id])
    let header = agent.session?.header
    while (header?.origin === 'subagent' && header.parentSession !== undefined && !seen.has(header.parentSession)) {
      const id = header.parentSession
      if (store.data.threads[id] !== undefined) return { kind: 'thread', id }
      if (app.coordinatedProject(id) !== undefined) return { kind: 'coordinator', id }
      seen.add(id)
      header = ctx.agents.get?.(id)?.session?.header
    }
    return undefined
  }
  /** The project an agent belongs to: as its coordinator, as a thread not removed, or as a subagent of either. */
  function projectOfAgent(agent) {
    const own = (id) => {
      const thread = store.data.threads[id]
      return thread === undefined ? app.coordinatedProject(id) : thread.removedAt === undefined ? store.data.projects[thread.projectId] : undefined
    }
    if (store.data.threads[agent.id] !== undefined || app.coordinatedProject(agent.id) !== undefined) return own(agent.id)
    const root = subagentRootOf(agent)
    return root === undefined ? undefined : own(root.id)
  }

  /** The read tool goes to every session that receives the project's memory (0111 row 3). */
  const readDisposers = new Map()
  function equipRead(agent) {
    if (readDisposers.has(agent.id) || ctx.get('tools') === undefined) return
    // A coordinator or thread by its record, wherever its folder is; any other session by its folder, as memory goes.
    const thread = store.data.threads[agent.id]
    const project = app.coordinatedProject(agent.id) ?? (thread?.removedAt === undefined ? store.data.projects[thread?.projectId] : undefined)
      ?? projectForCwd(store.data.projects, app.cwdOf(agent.session), app.homeOf)
    if (project === undefined) return
    if (app.coordinatedProject(agent.id) !== undefined) app.wakeIndex()
    readDisposers.set(agent.id, agent.ctx.effect(() => agent.ctx.tools.register(app.memoryReadTool(project, agent)), 'hookah-projects: memory read'))
  }

  function equipAll() {
    ctx.effect(() => () => {
      for (const dispose of toolDisposers.values()) dispose()
      toolDisposers.clear()
    }, 'hookah-projects: coordinator tools')
    ctx.effect(() => () => {
      for (const dispose of readDisposers.values()) dispose()
      readDisposers.clear()
    }, 'hookah-projects: memory read')
    ctx.on('agent/created', ({ agent }) => {
      equip(agent)
      equipRead(agent)
    })
    ctx.on('agent/disposed', ({ agent }) => {
      toolDisposers.delete(agent.id)
      readDisposers.delete(agent.id)
    })
    for (const sessionId of [...Object.values(store.data.projects).flatMap((p) => [p.coordinatorSessionId, p.draftCoordinator]), ...Object.keys(store.data.threads)]) {
      const live = sessionId === undefined ? undefined : ctx.agents.get?.(sessionId)
      if (live !== undefined) equip(live)
    }
    // Every live agent, so subagents that outlive a reload are restricted again (0124 p1#4).
    for (const agent of ctx.agents?.list?.() ?? []) {
      equip(agent)
      equipRead(agent)
    }
  }

  function guardSteps() {
    // While a project is paused no step of its sessions runs, whatever woke them; the messages that would have entered
    // the step are held for Resume, since DSH ends a rejected step's messages there (0126 row 3).
    ctx.on('agent/pre-step', async (payload, next) => {
      // Another turn, one the failure's own messages did not start, lets an automatic rollover try again (0127 p2#13).
      if (app.autoFailed.size > 0) {
        const hub = app.coordinatedProject(payload.agent.id)
        const sent = hub === undefined ? undefined : app.autoFailed.get(hub.id)
        if (sent !== undefined && (payload.messages ?? []).some((m) => !sent.has(m.id))) app.autoFailed.delete(hub.id)
      }
      const rolled = Object.values(store.data.projects)
        .find((p) => p.rollover?.from === payload.agent.id || p.archiveOwed?.includes(payload.agent.id))
      if (rolled !== undefined) return app.gateRollover(rolled, payload, next)
      if (Object.values(store.data.projects).some((p) => p.pausedAt !== undefined)) {
        const project = projectOfAgent(payload.agent)
        if (project?.pausedAt !== undefined) {
          for (const message of payload.messages ?? []) (project.held ??= []).push({ sessionId: payload.agent.id, message })
          store.save()
          store.flush()
          return { kind: 'reject' }
        }
      }
      const drafted = Object.values(store.data.projects).find((p) => p.draftCoordinator === payload.agent.id)
      if (drafted !== undefined) return app.adoptDraft(drafted, payload, next)
      // DSH numbers a turn's steps from 1 and asks again only when the turn goes on, so a turn that ends at the cap is
      // never stopped. A thread and each of its subagents count their own turns; the coordinator's side is not capped (0126 row 9).
      const { agent } = payload
      if (agent === undefined) return next()
      const own = store.data.threads[agent.id]
      const root = own === undefined ? subagentRootOf(agent) : undefined
      const thread = own ?? (root?.kind === 'thread' ? store.data.threads[root.id] : undefined)
      // Before the cap and the summary, which would spend more on it.
      if (thread !== undefined && thread.removedAt === undefined && app.stopForTokens(thread, own === undefined ? undefined : payload)) return { kind: 'reject' }
      const cap = thread === undefined ? 0 : app.valueOf(store.data.projects[thread.projectId], 'maxStepsPerTurn')
      if (!(cap > 0) || !(payload.step > cap)) {
        // Past the context limit the turn ends here, and goes on once the thread is summarized (0173 row 2).
        if (own !== undefined && own.removedAt === undefined && app.contextFull(agent, own)) {
          own.goOn = { turn: payload.turn, messages: payload.messages ?? [] }
          store.save()
          store.flush()
          return { kind: 'reject' }
        }
        // A thread's own step the cap let through, for the panel; kept in memory only (0128 row 21, p1#8).
        if (own !== undefined) liveSteps.set(agent.id, payload.step)
        return next()
      }
      if (thread.removedAt !== undefined) return next()
      // The first cap since its last report: Hookah has it go on; the next one is its coordinator's (0173 row 7).
      if (own !== undefined && own.capped !== true) {
        own.capped = true
        own.goOn = { turn: payload.turn, messages: payload.messages ?? [], cap }
        store.save()
        store.flush()
      } else if (own !== undefined) stepCapped.set(agent.id, { turn: payload.turn, cap })
      return { kind: 'reject' }
    })
  }
  /** Per thread: the turn the step cap stopped and the cap, for its report (0126 row 10). */
  const stepCapped = new Map()
  /** Per thread session: its current turn's latest step, until the turn ends (0128 row 21). */
  const liveSteps = new Map()

  /**
   * What a coordinator can do without: every tool dsh has for all sessions or for one that runs now, and those hidden from
   * the start. `tokens` is what the tool adds to each request, by dsh's own measure of four characters a token; none for a
   * tool that no session has now.
   */
  function toolNames() {
    const sizes = new Map()
    for (const agent of [undefined, ...ctx.agents?.list?.() ?? []]) {
      try {
        for (const { name, description, parameters } of ctx.get('tools')?.getAll?.(agent) ?? []) if (!sizes.has(name)) sizes.set(name, Math.ceil(JSON.stringify({ name, description, parameters }).length / 4))
      } catch (error) { ctx.logger?.warn?.(`hookah-projects: the tools were not read: ${error?.message ?? error}`) }
    }
    return [...new Set([...COORDINATOR_HIDDEN_TOOLS, ...sizes.keys()])].filter((name) => !name.startsWith('projects_')).sort().map((name) => ({ name, tokens: sizes.get(name) }))
  }

  Object.assign(app, { renewSpawnTool,
    toolNames, projectOfAgent, stepCapped, liveSteps, readPresets, equipAll, guardSteps,
  })
}
