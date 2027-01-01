/** What the browser half and the /projects command reach. */
import { json, openThreadCap } from './common.js'
import { parseCommand, usageCost, usageSummary } from './store.js'
import { isValue } from './values.js'

export function routes(app) {
  const { ctx, cfg, store } = app

  async function run(agent, command) {
    switch (command.action) {
      case 'thread': {
        const { action, start, ...args } = command
        const text = await app.startThread(agent, args, start, 'command')
        const warning = app.budgetWarning(command.projectId)
        return warning === undefined ? text : `${text.replace(/\.$/, '')}; ${warning}`
      }
      case 'thread-resolve': return app.resolveThread(command.sessionId)
      case 'thread-archive': return app.archiveThread(command.sessionId, command.stop)
      case 'project-coordinator': return app.createCoordinator(agent, command)
      case 'project-edit': return (await app.editProject(command)).text
      case 'memory-set': return app.setMemory(app.projectOf(command.projectId), command.text)
      case 'memory-append': return app.appendMemory(app.projectOf(command.projectId), command.text, command.topic)
      case 'rules-set': return app.setRules(app.projectOf(command.projectId), command.text)
      case 'project-add': return (await app.addProject(command)).text
      case 'project-list': return app.listProjects()
      case 'project-rm': return app.removeProject(command.id)
      case 'project-archive': return app.archiveProject(command.id, command.archived, command.stop)
      case 'project-pause': return command.paused ? app.pauseProject(command.id) : app.resumeProject(command.id)
      case 'project-rollover': return app.startRollover(command.id, 'owner')
      default:
        if (command.error === undefined) return command.usage
        throw new Error(`${command.error}\n${command.usage}`)
    }
  }

  /** One read of everything the panel shows; live fields come from the agent registry and token meter. */
  function panelState() {
    const label = (s) => (s?.model ? `${s.provider}/${s.model}${s.reasoningEffort ? ` · ${s.reasoningEffort}` : ''}` : undefined)
    /** What the registry and token meter say about one session right now; `stored` is its model while it is not loaded. */
    // A live model on its default effort shows the stored selection, which names that default (0120 row 13).
    const shownModel = (live, stored) => live !== undefined && !live.reasoningEffort && stored?.provider === live.provider && stored?.model === live.model
      ? stored : live ?? stored
    const liveFields = (sessionId, stored) => {
      const agent = ctx.agents.get(sessionId)
      const pressure = agent === undefined ? undefined : ctx.get('tokenMeter')?.contextPressure(agent.session)
      return {
        state: app.atWork(sessionId) ? 'working' : 'idle',
        live: agent !== undefined,
        model: label(shownModel(agent?.model.current(), stored)),
        // Before a session's first turn the meter has no counts yet.
        tokens: Number.isFinite(pressure?.pressureTokens) && Number.isFinite(pressure?.contextWindow)
          ? { used: pressure.pressureTokens, window: pressure.contextWindow } : undefined,
      }
    }
    /**
     * The coordinator's tokens: DSH's meter while it is loaded, else its newest call's (0127 row 1); amber at the
     * rollover threshold (0127 p1#2).
     */
    const coordinatorRow = (p, row) => {
      const tokens = row.tokens ?? (p.coordinatorContext === undefined ? undefined : { used: p.coordinatorContext })
      const limit = app.valueOf(p, 'rolloverTokens')
      const subagents = app.runningChildren(row.sessionId), jobs = app.inFlight(row.sessionId) - subagents
      return {
        ...row, tokens,
        // What goes on between its turns.
        ...(subagents > 0 ? { subagents } : {}), ...(jobs > 0 ? { jobs } : {}),
        // Archived in dsh, it gets no reports (0102 row 1): its threads' are the owner's again (0162 row 1).
        ...(archived.has(row.sessionId) ? { state: 'archived' } : {}),
        ...(p.coordinatorContext === undefined ? {} : { context: p.coordinatorContext }),
        // When its last turn ended since this start, for 'Idle <ago>' (0128 p1#5).
        ...(app.turnEnded.has(row.sessionId) ? { lastTurnAt: app.turnEnded.get(row.sessionId) } : {}),
        // The stored figure first, as the automatic rollover reads it (0127 row 5).
        contextHigh: limit > 0 && (p.coordinatorContext ?? tokens?.used ?? 0) >= limit,
      }
    }
    /** { total, cachedShare } and { cost } or { unpriced } over ledgers; undefined while nothing was spent (0106 rows 6, 8). */
    const usageOf = (...ledgers) => {
      const summary = usageSummary(...ledgers)
      return summary && { ...summary, ...usageCost(store.data.prices, ...ledgers) }
    }
    const archived = app.archivedIds()
    const named = threadNames(), watched = Object.assign({}, ...Object.values(store.data.projects).map((project) => app.watchedPulls(project)))
    const threads = Object.entries(store.data.threads).filter(([, thread]) => thread.removedAt === undefined).map(([sessionId, thread]) => ({
      sessionId,
      projectId: thread.projectId,
      // For the opened row's 'no check command set' (0128 p2#4).
      dir: thread.dir,
      branch: thread.branch,
      worktree: thread.worktree,
      // Model-written text names other threads by their tasks, as a report does (0128 row 55).
      ...taskFields(thread, (text) => named(text, sessionId)),
      createdAt: thread.createdAt,
      ...(thread.check === undefined ? {} : { check: thread.check }),
      ...(thread.lastStatus === undefined ? {} : { lastStatus: thread.lastStatus, lastReportAt: thread.lastReportAt }),
      // For the opened row (0128 p1#4).
      ...(thread.lastReport === undefined ? {} : { lastReport: named(thread.lastReport, sessionId), turn: thread.lastReportedTurn }),
      ...(thread.contract === undefined ? {} : {
        criteria: thread.contract.criteria.map((c) => ({ id: c.id, text: named(c.text, sessionId), named: thread.lastNamed?.includes(c.id) ?? false, ...(c.by === undefined ? {} : { by: c.by }) })),
      }),
      ...(thread.stopped === undefined ? {} : { stopped: thread.stopped.tokens }),
      ...(app.liveSteps.has(sessionId) ? { step: app.liveSteps.get(sessionId) } : {}),
      // Nothing is owed by a thread already closed.
      reviewOwed: !archived.has(sessionId) && thread.state !== 'resolved' && app.reviewOwed(thread),
      ...(thread.review === undefined ? {} : { review: thread.review }),
      ...(thread.pr !== undefined ? { pr: app.prState(sessionId, thread.pr) } : watched[sessionId] === undefined ? {} : { pr: watched[sessionId] }),
      ...(thread.usage === undefined ? {} : { usage: usageOf(thread.usage) }),
      // Linked by branch, as the owner reads them (0120 row 10).
      ...(thread.escalatedFrom === undefined ? {} : { escalatedFrom: store.data.threads[thread.escalatedFrom]?.branch }),
      ...(thread.escalatedTo === undefined ? {} : { escalatedTo: store.data.threads[thread.escalatedTo]?.branch }),
      ...liveFields(sessionId, thread.selection),
      // Between turns while its subagents work, it is not idle.
      ...(app.runningChildren(sessionId) > 0 ? { state: 'working' } : {}),
      // Archived is DSH's archive set (0104 row 3); resolved is stored.
      ...(archived.has(sessionId) ? { state: 'archived' }
        : thread.state === 'resolved' ? { state: 'resolved' } : {}),
    }))
    const projects = Object.values(store.data.projects).map((p) => ({
      id: p.id,
      name: p.name,
      dirs: p.dirs, clones: app.clonesOf(p),
      checks: p.checks ?? {}, checkFiles: p.checkFiles ?? {}, reviewSkip: p.reviewSkip ?? {},
      // How many pull requests Hookah watches for the coordinator (0141 row 6).
      prWaits: Object.keys(p.prWaits ?? {}).length,
      // Each named thread as its task, never its session id (0140 row 11).
      ruleProposals: (p.ruleProposals ?? []).map(({ id, rule, why, at, threads, for: reader }) => ({ id, rule: named(rule), why: named(why), at, ...(reader === undefined ? {} : { for: reader }), tasks: threads.map((t) => named(nameOf(store.data.threads[t]))).filter((task) => task) })),
      // What it changed for itself; the rest is in `defaults` below (0165 row 5).
      own: p.own ?? {},
      ...Object.fromEntries(['threadModel', 'coordinatorModel', 'reviewerModel', 'preset', 'coordinatorPreset', 'pauseAtBudget', 'pullRequests', 'rolloverTokens'].map((key) => [key, app.valueOf(p, key)])),
      model: label(app.selectionOf(app.valueOf(p, 'threadModel'))),
      memory: p.memory,
      rules: app.polledRules(p),
      reviewRules: p.reviewRules ?? '',
      home: app.homeOf(p),
      ...(p.archivedAt === undefined ? {} : { archivedAt: p.archivedAt }),
      ...(p.pausedAt === undefined ? {} : { pausedAt: p.pausedAt, pauseReason: p.pauseReason }),
      ...(p.rollover === undefined ? {} : { rollover: p.rollover }),
      stats: p.stats ?? {},
      coordinator: p.coordinatorSessionId === undefined ? undefined
        : coordinatorRow(p, { sessionId: p.coordinatorSessionId, usage: usageOf(p.coordinatorUsage), ...liveFields(p.coordinatorSessionId) }),
      ...(p.draftCoordinator === undefined ? {} : { draft: p.draftCoordinator }),
      // The coordinator and every thread not removed, archived ones included even where the card hides them (0118),
      // so archiving never lowers a project's spend (0106 row 6).
      usage: usageOf(p.coordinatorUsage, ...Object.values(store.data.threads)
        .filter((t) => t.projectId === p.id && t.removedAt === undefined).map((t) => t.usage)),
      threads: threads.filter((t) => t.projectId === p.id).sort((a, b) => b.createdAt - a.createdAt),
      queued: Object.entries(store.data.queued ?? {}).filter(([, e]) => e.projectId === p.id)
        .map(([id, e]) => ({ id, ...taskFields(e.args, named), startsAt: e.startsAt, model: e.model, factor: e.factor, ...(e.waits === undefined ? {} : { waits: e.waits }), ...(e.at === 'once' ? { once: true } : {}) }))
        .sort((a, b) => (a.startsAt ?? '~').localeCompare(b.startsAt ?? '~')),
      maxOpenThreads: openThreadCap(cfg),
      budget: app.budgetOf(p),
      ...(app.valueOf(p, 'maxThreadsPerDay') === null ? {} : { maxThreadsPerDay: app.valueOf(p, 'maxThreadsPerDay') }),
      // Priced only when there is a budget to hold it against (0119 row 4).
      ...(Object.keys(app.budgetOf(p)).length === 0 ? {} : { spend: app.projectSpend(p) }),
      // For the charts, priced with or without a budget (0128 row 22).
      days: app.lastDays(p),
      todayCost: app.projectSpend(p).today.cost,
    }))
    // Left out of the JSON when undefined.
    return { refreshMs: cfg.refreshMs, defaults: app.sharedValues(), forge: ctx.get('forge') !== undefined, subagentModels: app.subagentModels(), projects }
  }

  /**
   * Whose row each session belongs under in the sidebar, for the look's `sessionOwners` (0144 rows 1-2): DSH's own
   * parent only says who created a session, so it is wrong after a rollover and missing for a thread the panel started.
   */
  function sessionOwners() {
    const owners = {}
    // Without a coordinator the project's id stands for it: every session of a project is named, archived ones and former
    // coordinators too, for the mode Code hides what is named (0163 row 11).
    const ownerOf = (project) => project.coordinatorSessionId ?? project.id
    for (const project of Object.values(store.data.projects)) {
      for (const id of [project.coordinatorSessionId, project.draftCoordinator, ...project.previousCoordinators ?? []]) if (id !== undefined) owners[id] = ownerOf(project)
    }
    for (const [sessionId, thread] of Object.entries(store.data.threads)) {
      const project = store.data.projects[thread.projectId]
      if (thread.removedAt === undefined && project !== undefined) owners[sessionId] = ownerOf(project)
    }
    return owners
  }

  /** A project added on the page starts with its coordinator (0110 row 16); one that does not start leaves the project, and a warning. */
  async function addWithCoordinator(request) {
    const { id, text, warning } = await app.addProject(request)
    try {
      return { text: `${text}; ${await app.createCoordinator(undefined, { id, options: {} })}`, ...warning === undefined ? {} : { warning } }
    } catch (error) {
      return { text, warning: [warning, `its coordinator did not start: ${error?.message ?? error}`].filter(Boolean).join('; ') }
    }
  }

  /** Whose session this is, for the way back in DSH's session header (0129 row 3). */
  function sessionRoute(request) {
    const id = new URL(request.url).searchParams.get('id')
    const [owner, key] = app.rootOwner(id) ?? []
    const project = key === 'usage' ? store.data.projects[owner.projectId] : owner
    if (project === undefined) return json({ error: 'not a session of a project' }, 404)
    const lead = app.liveCoordinator(project)
    return json({ projectId: project.id, name: project.name, kind: key === 'usage' ? 'thread' : 'coordinator', ...lead !== undefined && { coordinator: lead } })
  }

  /** The open pull requests of a project's repositories that the signed-in user authored or is asked to review (0105 row 16). */
  async function pullsRoute(request) {
    const forge = ctx.get('forge'), viewer = ctx.get('forge:viewer')
    const id = new URL(request.url).searchParams.get('project')
    const project = store.data.projects[id]
    if (forge === undefined || viewer === undefined) return json({ error: "pull requests need DSH's Change requests & worktrees plugin" }, 503)
    if (project === undefined) return json({ error: `unknown project ${id}` }, 404)
    const repos = new Map()
    for (const slug of project.repos ?? []) {
      const [owner, name] = slug.split('/')
      if (owner && name) repos.set(`github.com/${owner}/${name}`, { forge: 'github', host: 'github.com', owner, name })
    }
    if (repos.size === 0) {
      for (const dir of project.dirs) {
        const origin = await app.quiet('git', ['-C', dir, 'remote', 'get-url', 'origin']).then((r) => r.stdout.trim(), () => undefined)
        const found = origin === undefined ? undefined : forge.repositoryFromRemote(origin)
        if (found !== undefined) repos.set(`${found.host}/${found.owner}/${found.name}`, found)
      }
    }
    const named = threadNames()
    const threads = new Map(Object.entries(store.data.threads)
      .filter(([, t]) => t.projectId === project.id && t.pr?.url !== undefined).map(([sessionId, t]) => [t.pr.url, { sessionId, task: named(nameOf(t)) }]))
    const items = new Map()
    const errors = []
    await Promise.all([...repos.values()].flatMap((repo) => ['authored', 'review-requested'].map(async (filter) => {
      const query = { host: repo.host, filter, repository: { owner: repo.owner, name: repo.name }, limit: 20, state: 'open', order: 'updated', author: null }
      const list = await viewer.list(repo.forge, query, AbortSignal.timeout(30_000)).catch((error) => ({ message: error?.message ?? String(error) }))
      if (list.items === undefined) {
        errors.push(`${repo.owner}/${repo.name}: ${String(list.message ?? list.code).split('\n')[0]}`)
        return
      }
      for (const item of list.items) items.set(item.url, item)
    })))
    return json({
      items: [...items.values()].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).map((item) => ({
        number: item.ref.number, url: item.url, title: item.title, author: item.author?.login ?? null, draft: item.draft,
        checks: item.checksRollup, review: item.reviewDecision, ...(threads.has(item.url) ? { thread: threads.get(item.url) } : {}),
      })),
      ...(errors.length > 0 ? { errors: errors.sort() } : {}),
    })
  }

  /** Every model the live catalog lists, so the client never hardcodes provider or model ids. */
  async function modelsRoute() {
    const controller = ctx.get('modelController')
    if (controller === undefined) return json({ error: 'no model catalog is available' }, 503)
    try {
      const catalog = await controller.catalog()
      const usual = ctx.get('agentDefaultModel')?.currentSelection()
      // Each model's name and efforts as dsh has them, and which one is dsh's default (0120 row 5, 0165 row 13).
      return json(catalog.groups.flatMap((g) => g.models.map((m) => {
        const efforts = m.reasoning?.efforts ?? []
        return {
          provider: g.id, providerName: g.name ?? g.id, model: m.id, name: m.name ?? m.id, efforts: efforts.map((e) => e.id), effortNames: Object.fromEntries(efforts.map((e) => [e.id, e.name ?? e.id])),
          ...(m.reasoning?.defaultEffort === undefined ? {} : { defaultEffort: m.reasoning.defaultEffort }),
          ...(usual?.provider === g.id && usual.model === m.id ? { usual: { effort: usual.reasoningEffort ?? '' } } : {}),
        }
      })))
    } catch (error) {
      return json({ error: `the model catalog failed: ${error?.message ?? error}` }, 503)
    }
  }

  /** A project's memory files with their texts, for its settings to show (0165 row 13). */
  function memoryRoute(request) {
    const project = store.data.projects[new URL(request.url).searchParams.get('project')]
    if (project === undefined) return json({ error: 'unknown project' }, 404)
    return json(app.memoryFiles(project))
  }

  /** Why a clone's files may not be deleted now, for the dialog that offers it (0171 row 12). */
  async function heldRoute(request) {
    const { searchParams } = new URL(request.url), project = store.data.projects[searchParams.get('project')]
    if (project === undefined) return json({ error: 'unknown project' }, 404)
    try { return json({ reason: await app.heldIn(project, app.cloneAt(project, searchParams.get('dir')).dir) }) } catch (error) { return json({ error: error?.message ?? String(error) }, 404) }
  }

  /** `{ projectId, dir, action, erase? }` from a repository's card or row: Try again, Stop or Remove. */
  async function repositoryAct(body) {
    if (typeof body?.projectId !== 'string' || typeof body.dir !== 'string' || !['retry', 'stop', 'remove'].includes(body.action) || (body.erase !== undefined && typeof body.erase !== 'boolean')) throw new Error('body must be { projectId, dir, action, erase? }')
    const project = app.projectOf(body.projectId)
    return { text: await (body.action === 'retry' ? app.retryClone(project, body.dir) : body.action === 'stop' ? app.stopClone(project, body.dir) : app.removeClone(project, body.dir, body.erase === true)) }
  }

  async function presetsRoute() {
    const presets = ctx.get('agentPresets')
    if (presets === undefined) return json({ error: 'no preset registry is available' }, 503)
    const rows = await presets.list()
    return json(rows.filter((p) => p.broken === undefined).map((p) => ({ id: p.id, name: p.name ?? p.id })))
  }

  const EDITABLE = {
    name: 'string', dirs: 'array',
    checks: 'object', checkFiles: 'globs', reviewSkip: 'globs', rules: 'string', reviewRules: 'string',
  }

  /** `{ id, changes, follow? }` from the settings modal, as editProject options; throws on any other shape. A shared value is checked by editProject, which says what each takes. */
  function editRequest(body) {
    if (typeof body?.id !== 'string' || typeof body.changes !== 'object' || body.changes === null) throw new Error('body must be { id, changes }')
    if (body.follow !== undefined && !(Array.isArray(body.follow) && body.follow.every(isValue))) throw new Error('follow must be a list of values')
    for (const [key, value] of Object.entries(body.changes)) {
      if (isValue(key)) continue
      const type = EDITABLE[key]
      if (type === undefined) throw new Error(`unknown change ${key}`)
      const record = typeof value === 'object' && value !== null && !Array.isArray(value)
      const ok = type === 'array' ? Array.isArray(value) && value.every((v) => typeof v === 'string')
        : type === 'object' || type === 'globs' ? record && Object.values(value).every((v) => typeof v === 'string')
          : typeof value === type
      if (!ok) throw new Error(`${key} must be ${type === 'array' ? 'a list of paths' : type === 'object' ? 'an object of commands' : type === 'globs' ? 'an object of comma-separated globs' : 'a string'}`)
    }
    return { id: body.id, options: body.changes, follow: body.follow }
  }

  /** `{ projectId, dir?, task }` from the panel's New thread dialog; throws on any other shape or a blank task. */
  function threadRequest(body) {
    if (typeof body?.projectId !== 'string' || (body.dir !== undefined && typeof body.dir !== 'string') || typeof body.task !== 'string') {
      throw new Error('body must be { projectId, dir?, task }')
    }
    if (body.task.trim() === '') throw new Error('task must not be empty')
    return { projectId: body.projectId, dir: body.dir, task: body.task.trim() }
  }

  /** `{ name, dirs }` from the panel's Add project dialog; throws on any other shape. */
  function projectRequest(body) {
    if (typeof body?.name !== 'string' || !Array.isArray(body.dirs) || !body.dirs.every((d) => typeof d === 'string')) {
      throw new Error('body must be { name, dirs }')
    }
    return { name: body.name.trim(), dirs: body.dirs, options: {} }
  }

  /** `{ sessionId }` from the panel's Resolve button. */
  function resolveRequest(body) {
    if (typeof body?.sessionId !== 'string') throw new Error('body must be { sessionId }')
    return body.sessionId
  }

  /** `{ sessionId, stop? }` from the panel's Archive and Stop and archive buttons. */
  function archiveRequest(body) {
    if (typeof body?.sessionId !== 'string' || (body.stop !== undefined && typeof body.stop !== 'boolean')) throw new Error('body must be { sessionId, stop? }')
    return body
  }

  /** `{ projectId, archived, stop? }` from the panel's Archive, Stop and archive, and Unarchive. */
  function projectArchiveRequest(body) {
    if (typeof body?.projectId !== 'string' || typeof body.archived !== 'boolean' || (body.stop !== undefined && typeof body.stop !== 'boolean')) {
      throw new Error('body must be { projectId, archived, stop? }')
    }
    return body
  }

  /** What the panel calls a thread or a queued start: its title, else its task (0145 row 3). */
  const nameOf = (thread) => thread?.title ?? thread?.task
  /** Its name as task, and its whole task beside a title, for the tooltip; `named` words the ids in both. */
  const taskFields = (thread, named) => ({ task: named(nameOf(thread)), ...(thread.title === undefined ? {} : { fullTask: named(thread.task) }) })

  /**
   * Text a model wrote, for the panel: each stored thread's worktree path, branch and session id in it reads as that
   * thread's task in quotes, except the ids of `self`, which the panel's scrub words itself (0140 row 18, 0128 p0#51).
   * One pass, longest id first, so threads/x-1 is never replaced inside threads/x-12.
   */
  function threadNames() {
    const names = new Map()
    for (const [sessionId, thread] of Object.entries(store.data.threads)) {
      for (const id of [thread.worktree, thread.branch, sessionId]) if (id && !names.has(id)) names.set(id, sessionId)
    }
    if (names.size === 0) return (text) => text
    const pattern = new RegExp([...names.keys()].sort((a, b) => b.length - a.length).map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
    // A quoted task may itself name a thread: its ids read 'a thread' (0128 row 55).
    const quoted = new Map(Object.entries(store.data.threads).map(([sessionId, thread]) => {
      const task = (nameOf(thread) ?? '').replace(pattern, 'a thread')
      return [sessionId, `"${task.length > 40 ? `${task.slice(0, 39)}…` : task}"`]
    }))
    return (text, self) => text?.replace(pattern, (id) => (names.get(id) === self ? id : quoted.get(names.get(id))))
  }

  function projectIdRequest(body) {
    if (typeof body?.projectId !== 'string') throw new Error('body must be { projectId }')
    return body.projectId
  }

  const BODY_LIMIT = 64 * 1024

  /**
   * An owner-only JSON POST route around `act(body)`, which answers { text, warning? } or throws a 400.
   * The Connection has already refused cross-site requests.
   */
  const jsonPost = (act) => async (req, res, peer) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST') {
      res.setHeader('allow', 'POST')
      return send(405, { error: 'POST only' })
    }
    if (peer?.principal?.kind !== 'owner') return send(403, { error: 'owner access required' })
    if (String(req.headers['content-type']).split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return send(415, { error: 'content-type must be application/json' })
    }
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > BODY_LIMIT) return send(413, { error: 'request body is too large' })
      chunks.push(chunk)
    }
    try {
      const { text, warning, run, dirs, sessionId, defaults } = await act(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      send(200, { ok: true, text, sessionId, ...(warning === undefined ? {} : { warning }), ...(run === undefined ? {} : { run }), ...(dirs === undefined ? {} : { dirs }), ...(defaults === undefined ? {} : { defaults }) })
    } catch (error) {
      send(400, { error: error?.message ?? String(error) })
    }
  }

  function serve() {
    ctx.inject(['webServer'], (ctx) => {
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/hookah/projects/state',
        resource: async () => json(panelState()),
      }), 'hookah-projects: state route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/owners', resource: async () => json({ refreshMs: cfg.refreshMs, owners: sessionOwners() }),
      }), 'hookah-projects: owners route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/session', resource: sessionRoute }), 'hookah-projects: session route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/models', resource: modelsRoute }), 'hookah-projects: models route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/pulls', resource: pullsRoute }), 'hookah-projects: pull requests route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/presets', resource: presetsRoute }), 'hookah-projects: presets route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/memory', resource: memoryRoute }), 'hookah-projects: memory route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/repositories', resource: async () => json(await app.repositories()) }), 'hookah-projects: repositories route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/project/held', resource: heldRoute }), 'hookah-projects: held clone route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/repository', auth: 'required', handler: jsonPost(repositoryAct),
      }), 'hookah-projects: repository route')
      ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/tools', resource: () => json(app.toolNames()) }), 'hookah-projects: tools route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project', auth: 'required', handler: jsonPost((body) => app.editProject(editRequest(body))),
      }), 'hookah-projects: project route')
      ctx.effect(() => ctx.webServer.register({
        // It names the folder only: what runs is the command the owner stored (0116 row 1, 0162 row 10).
        kind: 'exact', path: '/hookah/projects/project/check', auth: 'required', handler: jsonPost(async (body) => {
          if (typeof body?.id !== 'string' || typeof body.dir !== 'string') throw new Error('body must be { id, dir }')
          return { text: 'check run', run: await app.trialCheck(body.id, body.dir) }
        }),
      }), 'hookah-projects: tried check route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/defaults', auth: 'required', handler: jsonPost((body) => app.setDefaults(body?.changes)),
      }), 'hookah-projects: defaults route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/thread', auth: 'required', handler: jsonPost(async (body) => {
          const request = threadRequest(body)
          return { text: await app.startThread(undefined, request, undefined, 'command'), warning: app.budgetWarning(request.projectId) }
        }),
      }), 'hookah-projects: thread route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/queued/cancel', auth: 'required', handler: jsonPost(async (body) => {
          const id = body?.id
          const entry = typeof id === 'string' ? store.data.queued?.[id] : undefined
          if (entry === undefined) throw new Error(`unknown queued start ${id}`)
          const text = app.cancelQueued(id)
          // The coordinator queued it and waits for it to start (0125 p2#4).
          const project = store.data.projects[entry.projectId]
          if (entry.by === 'tool' && project !== undefined) {
            app.tellCoordinator(project, `the owner cancelled queued ${id}; it will not start. Its task: ${entry.args.task.slice(0, 200)}`, 'queued')
          }
          return { text }
        }),
      }), 'hookah-projects: queued cancel route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/projects', auth: 'required', handler: jsonPost((body) => addWithCoordinator(projectRequest(body))),
      }), 'hookah-projects: projects route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/thread/resolve', auth: 'required', handler: jsonPost(async (body) => ({ text: app.resolveThread(resolveRequest(body)) })),
      }), 'hookah-projects: thread resolve route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/thread/go-on', auth: 'required', handler: jsonPost(async (body) => ({ text: await app.letGoOn(resolveRequest(body)) })),
      }), 'hookah-projects: thread go on route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/thread/pr', auth: 'required', handler: jsonPost(async (body) => ({ text: await app.retryPullRequest(resolveRequest(body)) })),
      }), 'hookah-projects: thread pull request route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/thread/pr/again', auth: 'required', handler: jsonPost(async (body) => ({ text: app.fixAgain(resolveRequest(body)) })),
      }), 'hookah-projects: thread pull request round route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/archive', auth: 'required',
        handler: jsonPost(async (body) => { const { projectId, archived, stop } = projectArchiveRequest(body); return { text: await app.archiveProject(projectId, archived, stop === true) } }),
      }), 'hookah-projects: project archive route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/pause', auth: 'required',
        handler: jsonPost(async (body) => {
          if (typeof body?.projectId !== 'string' || typeof body.paused !== 'boolean') throw new Error('body must be { projectId, paused }')
          return { text: body.paused ? app.pauseProject(body.projectId) : await app.resumeProject(body.projectId) }
        }),
      }), 'hookah-projects: project pause route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/rollover', auth: 'required',
        handler: jsonPost(async (body) => ({ text: await app.startRollover(projectIdRequest(body), 'owner') })),
      }), 'hookah-projects: project rollover route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/rule', auth: 'required',
        handler: jsonPost(async (body) => ({ text: app.answerRule(body) })),
      }), 'hookah-projects: rule route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/delete', auth: 'required',
        handler: jsonPost(async (body) => ({ text: app.removeProject(projectIdRequest(body)) })),
      }), 'hookah-projects: project delete route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/coordinator', auth: 'required',
        handler: jsonPost(async (body) => ({ text: await app.createCoordinator(undefined, { id: projectIdRequest(body), options: {} }) })),
      }), 'hookah-projects: project coordinator route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/project/draft', auth: 'required',
        handler: jsonPost((body) => app.draftCoordinator(projectIdRequest(body))),
      }), 'hookah-projects: draft coordinator route')
      ctx.effect(() => ctx.webServer.register({
        kind: 'exact', path: '/hookah/projects/thread/archive', auth: 'required',
        handler: jsonPost(async (body) => { const { sessionId, stop } = archiveRequest(body); return { text: await app.archiveThread(sessionId, stop === true) } }),
      }), 'hookah-projects: thread archive route')
    })

    ctx.inject(['commands'], (ctx) => {
      ctx.effect(() => ctx.commands.register({
        name: 'projects',
        description: 'Manage projects and their threads',
        input: { hint: 'project add|list|edit|rm|archive|unarchive|pause|resume|rollover|coordinator …, thread <projectId> <task>, thread resolve|archive <sessionId>, memory set|append <projectId> <text>, rules set <projectId> <text>' },
        handler: async ({ agent, rawInput }) => {
          try {
            return { kind: 'success', text: await run(agent, parseCommand(rawInput)) }
          } catch (error) {
            return { kind: 'error', text: `hookah-projects: ${error?.message ?? error}` }
          }
        },
      }), 'hookah-projects: command')
    })
  }

  Object.assign(app, {
    nameOf, projectIdRequest, serve,
  })
}
