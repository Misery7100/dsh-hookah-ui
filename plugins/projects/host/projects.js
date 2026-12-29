/** The projects themselves: their folders, workspaces and settings, and adding, pausing, archiving and removing one. */
import { existsSync, realpathSync, statSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { isAbsolute, join, sep } from 'node:path'
import { COORDINATOR_HIDDEN_TOOLS, REVIEW_RULES_MAX } from './common.js'
import { memoryPath, projectHome, slugify } from './store.js'

export function projects(app) {
  const { ctx, cfg, store } = app

  /** The session's current directory, as the working-directory service records it. */
  const cwdOf = (session) => ctx.get('workingDirectory')?.get(session) ?? session.header?.cwd

  /** A project's home folder (0113 row 1), canonical once it exists, as DSH records directories. */
  const homeOf = (project) => {
    const home = projectHome(cfg.root, project)
    try { return realpathSync(home) } catch { return home }
  }

  /** Make the project's home folder (0113 row 2); every session Hookah creates for the project starts there. */
  async function ensureHome(project) {
    const home = projectHome(cfg.root, project)
    try {
      await mkdir(home, { recursive: true })
    } catch (error) {
      throw new Error(`project ${project.id} home folder ${home} not created: ${error?.message ?? error}`)
    }
    return realpathSync(home)
  }

  /**
   * Create or reuse DSH's workspace at each folder: a project's home (0113 row 3); Hookah never deletes,
   * retitles or reorders one (0110 row 1).
   * @returns one note per folder whose workspace could not be created.
   */
  async function ensureWorkspaces(dirs) {
    const registry = ctx.get('workspaceRegistry')
    if (registry === undefined) return []
    const notes = []
    for (const dir of dirs) {
      try {
        await registry.create(dir)
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: DSH workspace for ${dir} not created: ${error?.message ?? error}`)
        notes.push(`DSH workspace for ${dir} not created: ${error?.message ?? error}`)
      }
    }
    return notes
  }

  /**
   * Put a session Hookah created into DSH's workspace at its creation folder, created if missing,
   * as DSH's own session controller does (0110 rows 3-4). A failure is logged, never thrown: the session works,
   * it only misses the sidebar.
   */
  async function joinWorkspace(sessionId, dir) {
    const registry = ctx.get('workspaceRegistry')
    if (registry === undefined) return
    try {
      await (await registry.create(dir)).attachSession(sessionId)
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: session ${sessionId} did not join the DSH workspace at ${dir}: ${error?.message ?? error}`)
    }
  }

  async function addProject({ name, dirs, options }) {
    const id = slugify(name)
    if (id === '') throw new Error(`project name "${name}" has no letters or digits`)
    if (store.data.projects[id] !== undefined) throw new Error(`project ${id} already exists`)
    const canonical = checkedDirs(dirs)
    if (options.memory !== undefined) app.checkMemoryPath({ id }, options.memory)
    // Made before the project is stored: a home that cannot exist fails the add and leaves nothing behind.
    const home = await ensureHome({ id })
    // Checked again after the await: a concurrent add of the same name may have stored it meanwhile.
    if (store.data.projects[id] !== undefined) throw new Error(`project ${id} already exists`)
    const now = Date.now()
    // The global defaults are copied, never followed: changing them later leaves this project as it is.
    const defaults = globalDefaults()
    const thread = options.provider === undefined && options.model === undefined ? defaults.defaultThreadModel : options
    const coordinator = defaults.defaultCoordinatorModel
    store.data.projects[id] = {
      id,
      name,
      dirs: canonical,
      repos: options.repos ? options.repos.split(',').filter(Boolean) : [],
      memory: options.memory ?? 'memory/MEMORY.md',
      threadDefaults: { provider: thread.provider ?? '', model: thread.model ?? '', reasoningEffort: options.effort ?? (thread === options ? '' : thread.effort ?? '') },
      preset: options.preset ?? defaults.defaultPreset,
      ...(coordinator.model === '' && defaults.defaultCoordinatorPreset === ''
        ? {}
        : { coordinatorDefaults: { preset: defaults.defaultCoordinatorPreset, provider: coordinator.provider, model: coordinator.model, reasoningEffort: coordinator.effort ?? '' } }),
      createdAt: now,
      updatedAt: now,
    }
    store.save()
    // One workspace per project, at its home; its folders get none from Hookah (0113 row 3).
    const notes = await ensureWorkspaces([home])
    return {
      id,
      text: [`project ${id} added; memory: ${memoryPath(cfg.root, store.data.projects[id])}`, ...notes].join('; '),
      ...(notes.length === 0 ? {} : { warning: notes.join('; ') }),
    }
  }

  /** The values `project add` copies into a new project; empty strings mean inherit. */
  function globalDefaults() {
    const stored = store.data.defaults
    return {
      defaultThreadModel: stored.defaultThreadModel ?? app.NO_MODEL,
      defaultCoordinatorModel: stored.defaultCoordinatorModel ?? app.NO_MODEL,
      // The model a thread's fresh review runs on; read at each brief, never copied into projects (0131 rows 4, 12).
      reviewerModel: stored.reviewerModel ?? app.NO_MODEL,
      defaultPreset: stored.defaultPreset ?? '',
      defaultCoordinatorPreset: stored.defaultCoordinatorPreset ?? '',
      // Tell a thread's coordinator once past this much spend without a report; 0 is off (0119 row 8).
      runawayUsd: stored.runawayUsd ?? 1,
      // A thread's turn stops after this many model calls; 0 is off (0126 row 9).
      maxStepsPerTurn: stored.maxStepsPerTurn ?? 100,
      // A coordinator past this many tokens of context is due a rollover; 0 is never (0127 row 2).
      rolloverTokens: stored.rolloverTokens ?? 150000,
      // An idle thread past this many tokens of context is summarized before its next message; 0 is never (0135 row 1).
      threadCompactTokens: stored.threadCompactTokens ?? 150000,
      // The rungs an escalation climbs, in order (0120 row 4).
      ladder: stored.ladder ?? [],
    }
  }

  /** The tools a coordinator does without: the owner's list, else the default, which stays out of the store (0148 row 1). */
  const hiddenTools = () => store.data.defaults.coordinatorHiddenTools ?? COORDINATOR_HIDDEN_TOOLS

  /** Change the named global defaults, each checked as a project's would be; no project changes. */
  async function setDefaults(changes) {
    if (typeof changes !== 'object' || changes === null) throw new Error('body must be { changes }')
    const before = store.data.defaults
    // Keys this edit does not know are kept.
    const next = { ...store.data.defaults, ...globalDefaults() }
    for (const [key, value] of Object.entries(changes)) {
      if (key === 'ladder') {
        next.ladder = await app.checkLadder(value)
        continue
      }
      if (key === 'runawayUsd') {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('runawayUsd must be a number >= 0, 0 for off')
        next.runawayUsd = value
        continue
      }
      if (key === 'maxStepsPerTurn' || key === 'rolloverTokens' || key === 'threadCompactTokens') {
        if (!Number.isInteger(value) || value < 0) throw new Error(`${key} must be a whole number >= 0, 0 for off`)
        next[key] = value
        continue
      }
      if (key === 'coordinatorHiddenTools') {
        if (!Array.isArray(value) || value.some((name) => typeof name !== 'string')) throw new Error('coordinatorHiddenTools must be a list of tool names')
        next[key] = [...new Set(value.map((name) => name.trim()).filter((name) => name !== ''))]
        const own = next[key].find((name) => name.startsWith('projects_'))
        if (own !== undefined) throw new Error(`${own} is one the coordinator needs`)
        // Empty is the default list again, as the other empty fields are (0148 p1#3).
        if (next[key].length === 0) delete next[key]
        continue
      }
      if (key === 'defaultPreset' || key === 'defaultCoordinatorPreset') {
        if (typeof value !== 'string') throw new Error(`${key} must be a string`)
        if (value !== '') await ctx.get('agentPresets')?.resolve(value)
        next[key] = value
        continue
      }
      if (key !== 'defaultThreadModel' && key !== 'defaultCoordinatorModel' && key !== 'reviewerModel') throw new Error(`unknown change ${key}`)
      if (typeof value?.provider !== 'string' || typeof value.model !== 'string' || (value.effort !== undefined && typeof value.effort !== 'string')) {
        throw new Error(`${key} must be { provider, model, effort? }`)
      }
      // DSH's default model carries its own effort (0120 row 14).
      if (value.model === '' && value.effort) throw new Error(`${key}: an effort needs a model`)
      const pair = value.model === '' ? app.NO_MODEL : { provider: value.provider, model: value.model, effort: value.effort ?? '' }
      if (pair.model !== '') await app.modelOptions(undefined, { ...pair, reasoningEffort: pair.effort }, key === 'reviewerModel' ? 'the reviewer model' : `the default ${key === 'defaultThreadModel' ? 'thread' : 'coordinator'} model`)
      next[key] = pair
    }
    if (store.data.defaults !== before) throw new Error('the defaults changed while this edit was checked; save again')
    store.data.defaults = next
    store.save()
    return `defaults updated: ${Object.keys(changes).join(', ') || 'nothing'}; existing projects keep their values`
  }

  function listProjects() {
    const projects = Object.values(store.data.projects)
    if (projects.length === 0) return 'no projects'
    return projects.map((p) => {
      const model = p.threadDefaults.model === '' ? 'inherit' : `${p.threadDefaults.provider}/${p.threadDefaults.model}`
      return `${p.id}  ${p.dirs.join(', ')}  preset=${p.preset || 'default'} model=${model}${p.archivedAt === undefined ? '' : '  archived'}`
    }).join('\n')
  }

  const pick = (options, keys) => Object.fromEntries(Object.entries(keys)
    .filter(([key]) => options[key] !== undefined).map(([key, field]) => [field, options[key]]))

  /** Canonical, existing, absolute dirs, duplicates dropped; at least one. */
  function checkedDirs(dirs) {
    const canonical = [...new Set(dirs.map((dir) => {
      if (!isAbsolute(dir)) throw new Error(`dir must be absolute: ${dir}`)
      if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`not a directory: ${dir}`)
      const real = realpathSync(dir)
      // Project homes live there; a project folder among them would make projectForCwd ambiguous (0113 §5.5).
      const homes = join(cfg.root, 'projects')
      const realHomes = existsSync(homes) ? realpathSync(homes) : homes
      if (real === realHomes || real.startsWith(realHomes + sep)) throw new Error(`not a project folder: ${dir} is inside Hookah's data folder ${homes}`)
      return real
    }))]
    if (canonical.length === 0) throw new Error('a project needs at least one dir')
    return canonical
  }

  /**
   * Change the named fields of a project; every other field, and the id, stays.
   * @returns {Promise<{ text: string, warning?: string }>} warning: the store changed, but the running coordinator kept its model.
   */
  async function editProject({ id, options }) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    if (options.name === '') throw new Error('name cannot be empty')
    if (options.memory === '') throw new Error('memory path cannot be empty')
    if (options.memory !== undefined) app.checkMemoryPath(project, options.memory)
    const dirs = options.dirs === undefined ? undefined : checkedDirs(options.dirs)
    const checks = options.checks === undefined && dirs === undefined ? undefined : nextChecks(project, dirs ?? project.dirs, options.checks)
    const checkFiles = options.checkFiles === undefined && dirs === undefined ? undefined
      : nextChecks(project, dirs ?? project.dirs, options.checkFiles, 'checkFiles', globList)
    // Only the owner's route sets it; no tool a model can call takes a skip glob (0137 rows 2-3).
    const reviewSkip = options.reviewSkip === undefined && dirs === undefined ? undefined
      : nextChecks(project, dirs ?? project.dirs, options.reviewSkip, 'reviewSkip', globList)
    const budget = options.budget === undefined ? undefined : nextBudget(project, options.budget)
    const threadCap = options.maxThreadsPerDay
    if (threadCap !== undefined && threadCap !== null && !(Number.isInteger(threadCap) && threadCap >= 1)) {
      throw new Error('maxThreadsPerDay must be a whole number >= 1, or null to remove it')
    }
    if (options.pauseAtBudget !== undefined && typeof options.pauseAtBudget !== 'boolean') throw new Error('pauseAtBudget must be true or false')
    if (options.pullRequests !== undefined && typeof options.pullRequests !== 'boolean') throw new Error('pullRequests must be true or false')
    if (options.pullRequests === true && ctx.get('forge') === undefined) throw new Error("pull requests need DSH's Change requests & worktrees plugin")
    // An unknown preset is refused here rather than at the next spawn; an empty one means the default.
    if (options.preset) await ctx.get('agentPresets')?.resolve(options.preset)
    if (options.coordinatorPreset) await ctx.get('agentPresets')?.resolve(options.coordinatorPreset)
    const threadBefore = project.threadDefaults
    const coordinatorBefore = project.coordinatorDefaults
    // Validated before anything is written; a rejected override writes nothing.
    const thread = await app.nextSelection(project, threadBefore, pick(options, { provider: 'provider', model: 'model', effort: 'reasoningEffort' }))
    const coordinator = await app.nextSelection(project, coordinatorBefore,
      pick(options, { coordinatorProvider: 'provider', coordinatorModel: 'model', coordinatorEffort: 'reasoningEffort' }))
    // The project's own reviewer model; an empty one means the one in Settings (0131 row 17).
    const reviewerBefore = project.reviewerDefaults
    const reviewer = await app.nextSelection(project, reviewerBefore, pick(options, { reviewerProvider: 'provider', reviewerModel: 'model', reviewerEffort: 'reasoningEffort' }))
    if (project.threadDefaults !== threadBefore || project.coordinatorDefaults !== coordinatorBefore || project.reviewerDefaults !== reviewerBefore) {
      throw new Error(`project ${id} changed while this edit was checked; run it again`)
    }
    // After every await: a coordinator started meanwhile has its preset. DSH changes a session's preset only while it is blank (0112 row 3).
    if (options.coordinatorPreset !== undefined && project.coordinatorSessionId !== undefined) {
      throw new Error(`project ${id} already has a coordinator; its preset is set when it starts`)
    }
    const reviewRules = options.reviewRules?.trim()
    if (reviewRules?.length > REVIEW_RULES_MAX) throw new Error(`the review rules are at most ${REVIEW_RULES_MAX} characters`)
    // Last of the checks and first of the writes: a refused edit writes no rules.
    const rulesNote = options.rules === undefined ? undefined : app.setRules(project, options.rules)
    if (thread !== undefined) project.threadDefaults = thread
    if (coordinator !== undefined) project.coordinatorDefaults = { preset: coordinatorBefore?.preset ?? '', ...coordinator }
    if (reviewer !== undefined) project.reviewerDefaults = reviewer
    if (reviewRules !== undefined) project.reviewRules = reviewRules || undefined
    if (options.coordinatorPreset !== undefined) {
      project.coordinatorDefaults = { provider: '', model: '', reasoningEffort: '', ...project.coordinatorDefaults, preset: options.coordinatorPreset }
    }
    // A draft has the old ones; the page asks for another.
    if (coordinator !== undefined || options.coordinatorPreset !== undefined) app.dropDraft(project)
    if (dirs !== undefined) project.dirs = dirs
    if (checks !== undefined) {
      if (Object.keys(checks).length === 0) delete project.checks
      else project.checks = checks
    }
    if (checkFiles !== undefined) {
      if (Object.keys(checkFiles).length === 0) delete project.checkFiles
      else project.checkFiles = checkFiles
    }
    if (reviewSkip !== undefined) {
      if (Object.keys(reviewSkip).length === 0) delete project.reviewSkip
      else project.reviewSkip = reviewSkip
    }
    if (budget !== undefined) {
      if (Object.keys(budget).length === 0) delete project.budget
      else project.budget = budget
    }
    // Absent means no cap and off (0126 rows 11-12).
    if (threadCap === null) delete project.maxThreadsPerDay
    else if (threadCap !== undefined) project.maxThreadsPerDay = threadCap
    if (options.pauseAtBudget === false) delete project.pauseAtBudget
    else if (options.pauseAtBudget) project.pauseAtBudget = true
    // Absent means off (0105 row 3).
    if (options.pullRequests === false) delete project.pullRequests
    else if (options.pullRequests) project.pullRequests = true
    if (options.name !== undefined) project.name = options.name
    if (options.preset !== undefined) project.preset = options.preset
    if (options.memory !== undefined) project.memory = options.memory
    project.updatedAt = Date.now()
    store.save()
    const notes = [`project ${id} updated: ${Object.keys(options).join(', ')}`]
    if (options.memory !== undefined) notes.push(`memory is now read from ${memoryPath(cfg.root, project)}, and no file was moved`)
    if (rulesNote !== undefined) notes.push(rulesNote)
    let warning
    if (coordinator !== undefined && project.coordinatorSessionId !== undefined) {
      const selected = await app.selectCoordinatorModel(project, coordinator)
      notes.push(selected.text)
      if (!selected.ok) warning = selected.text
    }
    // As stored: a folder's real path, which may not be the one typed.
    return { text: notes.join('; '), warning, dirs }
  }

  /** The project's budget after an edit: each USD amount above 0, null removing it (0119 row 3). */
  function nextBudget(project, changes) {
    const next = { ...project.budget }
    for (const [period, amount] of Object.entries(changes)) {
      if (period !== 'daily' && period !== 'weekly') throw new Error(`unknown budget ${period}; it is daily or weekly`)
      if (amount === null) delete next[period]
      else if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) next[period] = amount
      else throw new Error(`budget.${period} must be a number above 0, or null to remove it`)
    }
    return next
  }

  /** Globs separated by commas or newlines, trimmed, blanks dropped (0139 row 6). */
  const globList = (text) => text.split(/[,\n]/).map((glob) => glob.trim()).filter((glob) => glob !== '')

  /**
   * The project's checks, or check files (0134 row 2), after an edit (0116 row 2): `changes` merged in, a blank value
   * deleting its folder's entry; a folder no longer among `dirs` loses its entry, and a change naming one is refused.
   */
  function nextChecks(project, dirs, changes = {}, field = 'checks', parse = (text) => text.trim()) {
    const next = Object.fromEntries(Object.entries(project[field] ?? {}).filter(([dir]) => dirs.includes(dir)))
    for (const [dir, text] of Object.entries(changes)) {
      if (!dirs.includes(dir)) throw new Error(`${dir} is not a dir of project ${project.id}`)
      const value = parse(text)
      if (value.length === 0) delete next[dir]
      else next[dir] = value
    }
    return next
  }

  /** Grow one of a project's counters, which only grow; the caller saves with the event (0122 row 16). */
  function count(project, name, n = 1) {
    if (project === undefined || n === 0) return
    const stats = project.stats ??= {}
    stats[name] = (stats[name] ?? 0) + n
  }

  function projectOf(id) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    return project
  }

  /**
   * Forget a project; everything on disk and in DSH stays (0110 row 7). Its thread records are kept, marked removed:
   * they still deny each thread session_send_message and rtk_run when it resumes (0102 row 12, 0123 row 1), and still count in branch numbers,
   * so a project re-added under the same id never reuses a kept branch.
   */
  function removeProject(id) {
    if (store.data.projects[id] === undefined) throw new Error(`unknown project ${id}`)
    if (store.data.projects[id].rollover !== undefined) throw new Error(`project ${id} is rolling over; remove it when that is done`)
    app.dropDraft(store.data.projects[id])
    delete store.data.projects[id]
    app.dropQueued(id)
    const removedAt = new Date().toISOString()
    for (const thread of Object.values(store.data.threads)) {
      if (thread.projectId === id && thread.removedAt === undefined) thread.removedAt = removedAt
    }
    for (const [sessionId, { stop }] of app.reviewing) {
      if (store.data.threads[sessionId]?.projectId === id) stop(undefined)
    }
    store.save()
    return `project ${id} removed; its sessions, worktrees, branches, memory file and DSH workspaces are kept`
  }

  /** Stop every running turn of a project; the pre-step gate holds what would start the next (0126 rows 1-2). */
  function pauseProject(id, reason = 'owner') {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    if (project.archivedAt !== undefined) throw new Error(`project ${id} is archived; unarchive it first`)
    if (project.pausedAt !== undefined) return `project ${id} is already paused`
    if (project.rollover !== undefined) throw new Error(`project ${id} is rolling over; pause it when that is done`)
    project.pausedAt = new Date().toISOString()
    project.pauseReason = reason
    project.pauseStopped = []
    for (const agent of ctx.agents?.list?.() ?? []) {
      if (agent.status !== 'running' || (app.projectOfAgent(agent) !== project && !project.archiveOwed?.includes(agent.id))) continue
      try {
        agent.cancel({ kind: 'hook', reason: `hookah-projects: project ${id} paused` }, { keepInbox: true })
        project.pauseStopped.push(agent.id)
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: ${agent.id} of project ${id} not stopped: ${error?.message ?? error}`)
      }
    }
    store.save()
    store.flush()
    return `project ${id} paused; ${project.pauseStopped.length} turns stopped`
  }
  function clearPause(project) {
    for (const key of ['pausedAt', 'pauseReason', 'pauseStopped', 'held']) delete project[key]
  }
  /** The coordinator hears first which turns stopped, then every held message goes on in order (0126 row 6). */
  async function resumeProject(id) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    if (project.pausedAt === undefined) throw new Error(`project ${id} is not paused`)
    const { pausedAt, pauseReason, pauseStopped = [], held = [] } = project
    clearPause(project)
    store.save()
    const hhmm = (time) => new Date(time).toISOString().slice(11, 16)
    const stopped = [...pauseStopped.filter((s) => store.data.threads[s] !== undefined).map((s) => store.data.threads[s].branch),
      ...(pauseStopped.includes(project.coordinatorSessionId) ? ['yours'] : [])]
    await app.tellCoordinator(project, `The owner resumed project ${project.name}, paused ${hhmm(pausedAt)} to ${hhmm(Date.now())} UTC (${pauseReason}). Turns the pause stopped: ${stopped.join(', ') || 'none'}. Held messages follow; a stopped thread continues only when you message it.`, 'pause')
    let delivered = 0
    for (const { sessionId, message } of held) {
      // One without a session was held for a draft that is gone.
      if (await Promise.resolve(sessionId ?? app.draftCoordinator(id).then((made) => made.sessionId)).then((to) => app.followupTo(to, message)).then(() => true, (error) => {
        ctx.logger?.warn?.(`hookah-projects: held message to ${sessionId ?? 'the coordinator'} not sent: ${error?.message ?? error}`)
      })) delivered++
    }
    return `project ${id} resumed; ${delivered} held messages delivered`
  }

  /**
   * Archive a project after archiving its threads, then its coordinator, one by one in DSH (0110 rows 5-6);
   * never archiveAllSessions, which would take the owner's other sessions in that folder (row 1).
   * Unarchive brings its coordinator back, so reports reach it again; finished threads stay archived.
   */
  async function archiveProject(id, archived, stop) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    const registry = ctx.get('workspaceRegistry')
    const hub = project.coordinatorSessionId
    if (!archived) {
      if (project.archivedAt === undefined) return `project ${id} is not archived`
      // The coordinator first: if DSH refuses, the project stays archived rather than open with a deaf coordinator.
      const withHub = hub !== undefined && archivedIds().has(hub)
      if (withHub) {
        await registry.unarchiveSession(hub)
        // DSH's archive dropped its pin; restore it only if it had one, so the owner's unpin stands (0113 rows 10-11).
        if (project.coordinatorPinned) await app.pinCoordinator(hub)
      }
      delete project.coordinatorPinned
      delete project.archivedAt
      project.updatedAt = Date.now()
      store.save()
      return withHub ? `project ${id} unarchived, and its coordinator with it` : `project ${id} unarchived`
    }
    if (project.archivedAt !== undefined) return `project ${id} was already archived`
    // Held messages wait for the successor (0127 p2#14).
    if (project.rollover !== undefined) throw new Error(`project ${id} is rolling over; archive it when that is done`)
    const done = archivedIds()
    const sessions = [...Object.keys(store.data.threads).filter((s) => store.data.threads[s].projectId === id && store.data.threads[s].removedAt === undefined), hub]
      .filter((s) => s !== undefined && !done.has(s))
    if (sessions.length > 0 && registry === undefined) throw new Error('archiving a project with sessions needs the workspaceRegistry service')
    const reviewed = sessions.find((s) => app.reviewing.has(s))
    if (reviewed !== undefined && !stop) throw new Error(`project ${id} not archived: thread ${reviewed} is still working (review); add stop to stop it and archive`)
    // Read before archiving, which drops the pin; unarchive restores it (0113 row 10).
    const hubPinned = sessions.includes(hub) && registry.pinnedSessionIds?.includes(hub) === true
    let gone = 0
    for (const [i, sessionId] of sessions.entries()) {
      try {
        await registry.archiveSession(sessionId, stop ? { stopActivity: true } : {})
      } catch (error) {
        // A session deleted in DSH has nothing left to archive.
        if (error?.name === 'WorkspaceUnknownSessionError') { gone++; continue }
        if (!Array.isArray(error?.activity)) throw error
        const what = sessionId === hub ? 'its coordinator' : `thread ${sessionId}`
        const before = i === 0 ? '' : `; ${i} of its sessions were archived before it`
        throw new Error(`project ${id} not archived: ${what} is still working (${[...new Set(error.activity.map((a) => a.kind))].join(', ')}); add stop to stop it and archive${before}`)
      }
    }
    project.archivedAt = new Date().toISOString()
    app.dropDraft(project)
    // DSH stopped the reviewers with the coordinator; no one is left to read their reports (0147 p1#15).
    for (const sessionId of sessions) app.reviewing.get(sessionId)?.stop(undefined)
    app.dropQueued(id)
    // An archived session runs nothing; nothing is left to hold or resume (0126 row 8).
    clearPause(project)
    if (hubPinned) project.coordinatorPinned = true
    project.updatedAt = Date.now()
    store.save()
    const count = sessions.length - gone
    return `project ${id} archived; ${count} ${count === 1 ? 'session' : 'sessions'} archived in DSH${gone === 0 ? '' : `; ${gone} no longer in DSH`}`
  }

  function joinEarlier() {
    /** Sessions created before 0110 join their workspace once, when the registry is up (0110 row 4). */
    ctx.inject(['workspaceRegistry', 'sessionPersistence'], () => backfillWorkspaces().catch((error) =>
      ctx.logger?.warn?.(`hookah-projects: attaching earlier sessions to DSH workspaces failed: ${error?.message ?? error}`)))
  }
  async function backfillWorkspaces() {
    const registry = ctx.get('workspaceRegistry')
    const attached = new Set(registry.list().flatMap((workspace) => workspace.sessionIds))
    const owned = [
      ...Object.values(store.data.projects).map((p) => p.coordinatorSessionId),
      ...Object.entries(store.data.threads).filter(([, t]) => t.removedAt === undefined && store.data.projects[t.projectId] !== undefined).map(([id]) => id),
    ].filter((id) => id !== undefined && !attached.has(id))
    for (const sessionId of owned) {
      // The stored header names the folder DSH checks; a session with none was deleted, and gets no workspace.
      const cwd = (await ctx.get('sessionPersistence').stat(sessionId))?.header?.cwd
      if (cwd !== undefined) await joinWorkspace(sessionId, cwd)
    }
  }

  /** Session ids in DSH's archive set; empty without the workspaceRegistry service. */
  const archivedIds = () => new Set(ctx.get('workspaceRegistry')?.archivedSessionIds ?? [])

  Object.assign(app, {
    cwdOf, homeOf, ensureHome, joinWorkspace, addProject, globalDefaults, hiddenTools, setDefaults, listProjects, editProject, count,
    projectOf, removeProject, pauseProject, resumeProject, archiveProject, archivedIds, joinEarlier,
  })
}
