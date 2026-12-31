/** The projects themselves: their folders, workspaces and settings, and adding, pausing, archiving and removing one. */
import { existsSync, realpathSync, statSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { isAbsolute, join, sep } from 'node:path'
import { REVIEW_RULES_MAX } from './common.js'
import { memoryPath, projectHome, slugify } from './store.js'
import { isValue } from './values.js'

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
    const { folders, repositories } = app.splitPlaces(dirs)
    const canonical = checkedDirs(folders, repositories.length > 0)
    if (options.memory !== undefined) app.checkMemoryPath({ id }, options.memory)
    // Made before the project is stored: a home that cannot exist fails the add and leaves nothing behind.
    const home = await ensureHome({ id }), made = await app.newClones({ id }, repositories)
    // Checked again after the await: a concurrent add of the same name may have stored it meanwhile.
    if (store.data.projects[id] !== undefined) throw new Error(`project ${id} already exists`)
    const now = Date.now()
    // It follows the values of all projects; what the command names is its own, checked at the first spawn (0165 row 5).
    const { preset, provider, model, effort } = options
    const base = provider === undefined && model === undefined ? app.valueOf(undefined, 'threadModel') : app.NO_MODEL
    const own = {
      ...([provider, model, effort].every((part) => part === undefined) ? {} : { threadModel: { provider: provider ?? base.provider, model: model ?? base.model, effort: effort ?? base.effort } }),
      ...(preset === undefined ? {} : { preset }),
    }
    store.data.projects[id] = {
      id,
      name,
      dirs: canonical,
      repos: options.repos ? options.repos.split(',').filter(Boolean) : [],
      memory: options.memory ?? 'memory/MEMORY.md',
      ...(Object.keys(own).length === 0 ? {} : { own }),
      createdAt: now,
      updatedAt: now,
    }
    store.save()
    app.takeClones(store.data.projects[id], made)
    // One workspace per project, at its home; its folders get none from Hookah (0113 row 3).
    const notes = await ensureWorkspaces([home])
    return {
      id,
      text: [`project ${id} added; memory: ${memoryPath(cfg.root, store.data.projects[id])}`, ...made.map((clone) => clone.state === 'ready' ? `${clone.name} is cloned already` : `cloning ${clone.name}`), ...notes].join('; '),
      ...(notes.length === 0 ? {} : { warning: notes.join('; ') }),
    }
  }

  /** What a command's preset, provider, model and effort mean as `project`'s own values, checked; an empty model is dsh's default. */
  async function ownOf(project, { preset, provider, model, effort }) {
    const named = Object.fromEntries(Object.entries({ provider, model, reasoningEffort: effort }).filter(([, value]) => value !== undefined))
    const next = await app.nextSelection(project, app.selectionOf(app.valueOf(project, 'threadModel')), named)
    return {
      ...(next === undefined ? {} : { threadModel: { provider: next.provider, model: next.model, effort: next.reasoningEffort } }),
      ...(preset === undefined ? {} : { preset: await app.checkValue('preset', preset, project) }),
    }
  }

  /** After a change of the coordinator's model or preset: a draft has the old ones, a running coordinator takes the model now. */
  async function tellCoordinator(project, { model, preset }) {
    if (model || preset) app.dropDraft(project)
    if (!model || project.coordinatorSessionId === undefined) return undefined
    return app.selectCoordinatorModel(project, app.selectionOf(app.valueOf(project, 'coordinatorModel')))
  }

  /**
   * Change values of all projects, each checked as a project's own would be; null puts one back to what it is by default.
   * Every project without a value of its own follows at once (0165 row 5).
   * @returns {Promise<{ text: string, warning?: string }>}
   */
  async function setDefaults(changes) {
    if (typeof changes !== 'object' || changes === null) throw new Error('body must be { changes }')
    const before = store.data.defaults
    // Keys this edit does not know are kept.
    const next = { ...before }
    for (const [key, value] of Object.entries(changes)) {
      if (!isValue(key)) throw new Error(`unknown change ${key}`)
      if (value === null) delete next[key]
      else next[key] = await app.checkValue(key, value)
    }
    if (store.data.defaults !== before) throw new Error('the defaults changed while this edit was checked; save again')
    store.data.defaults = next
    store.save()
    const failed = []
    for (const project of Object.values(store.data.projects)) {
      // An archived project, or an archived coordinator, is not woken for it.
      if (project.archivedAt !== undefined || archivedIds().has(project.coordinatorSessionId)) continue
      const follows = (key) => Object.hasOwn(changes, key) && !Object.hasOwn(project.own ?? {}, key)
      const told = await tellCoordinator(project, { model: follows('coordinatorModel'), preset: follows('coordinatorPreset') })
      if (told?.ok === false) failed.push(`${project.name}: ${told.text}`)
    }
    return { text: `values of all projects updated: ${Object.keys(changes).join(', ') || 'nothing'}`, defaults: app.sharedValues(), ...(failed.length === 0 ? {} : { warning: failed.join('; ') }) }
  }

  function listProjects() {
    const projects = Object.values(store.data.projects)
    if (projects.length === 0) return 'no projects'
    return projects.map((p) => {
      const thread = app.valueOf(p, 'threadModel'), model = thread.model === '' ? 'inherit' : `${thread.provider}/${thread.model}`
      return `${p.id}  ${[...p.dirs, ...app.clonesOf(p).filter((clone) => clone.state !== 'ready').map((clone) => `${clone.name} (${clone.state})`)].join(', ')}  preset=${app.valueOf(p, 'preset') || 'default'} model=${model}${p.archivedAt === undefined ? '' : '  archived'}`
    }).join('\n')
  }

  const pick = (options, keys) => Object.fromEntries(Object.entries(keys)
    .filter(([key]) => options[key] !== undefined).map(([key, field]) => [field, options[key]]))

  /** Canonical, existing, absolute dirs, duplicates dropped; at least one, unless the project has a repository. */
  function checkedDirs(dirs, none = false) {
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
    if (canonical.length === 0 && !none) throw new Error('a project needs at least one dir')
    return canonical
  }

  /**
   * Change the named fields of a project; every other field, and the id, stays. A shared value among them becomes its
   * own; one in `follow` is that of all projects again (0165 row 5).
   * @returns {Promise<{ text: string, warning?: string }>} warning: the store changed, but the running coordinator kept its model.
   */
  async function editProject({ id, options, follow = [] }) {
    const project = store.data.projects[id]
    if (project === undefined) throw new Error(`unknown project ${id}`)
    if (options.name?.trim() === '') throw new Error('name cannot be empty')
    if (options.memory === '') throw new Error('memory path cannot be empty')
    if (options.memory !== undefined) app.checkMemoryPath(project, options.memory)
    const places = options.dirs === undefined ? undefined : app.splitPlaces(options.dirs)
    // A clone leaves by its own Remove only, so a list that does not know it yet drops nothing (0171 row 7).
    const cloned = () => (project.clones ?? []).filter((clone) => clone.state === 'ready').map((clone) => clone.dir)
    const had = cloned()
    const dirs = places && [...new Set([...checkedDirs(places.folders, places.repositories.length > 0 || project.clones !== undefined), ...cloned()])]
    const checks = options.checks === undefined && dirs === undefined ? undefined : nextChecks(project, dirs ?? project.dirs, options.checks)
    const checkFiles = options.checkFiles === undefined && dirs === undefined ? undefined
      : nextChecks(project, dirs ?? project.dirs, options.checkFiles, 'checkFiles', globList)
    // Only the owner's route sets it; no tool a model can call takes a skip glob (0137 rows 2-3).
    const reviewSkip = options.reviewSkip === undefined && dirs === undefined ? undefined
      : nextChecks(project, dirs ?? project.dirs, options.reviewSkip, 'reviewSkip', globList)
    if (!follow.every(isValue)) throw new Error(`unknown value ${follow.find((key) => !isValue(key))}`)
    const both = follow.find((key) => Object.hasOwn(options, key))
    if (both !== undefined) throw new Error(`${both} is changed and given back at once`)
    // Validated before anything is written; a refused value writes nothing.
    const before = project.own
    const named = await ownOf(project, options)
    for (const [key, value] of Object.entries(options)) if (isValue(key) && key !== 'preset') named[key] = await app.checkValue(key, value, project)
    const made = places === undefined ? [] : await app.newClones(project, places.repositories)
    if (Object.keys(named).some((key) => project.own?.[key] !== before?.[key])) throw new Error(`project ${id} changed while this edit was checked; run it again`)
    app.checkClones(project, made)
    const reviewRules = options.reviewRules?.trim()
    if (reviewRules?.length > REVIEW_RULES_MAX) throw new Error(`the review rules are at most ${REVIEW_RULES_MAX} characters`)
    // Last of the checks and first of the writes: a refused edit writes no rules.
    const rulesNote = options.rules === undefined ? undefined : app.setRules(project, options.rules)
    if (reviewRules !== undefined) project.reviewRules = reviewRules || undefined
    const touched = (key) => Object.hasOwn(named, key) || (follow.includes(key) && Object.hasOwn(before ?? {}, key))
    const own = Object.fromEntries(Object.entries({ ...project.own, ...named }).filter(([key]) => !follow.includes(key)))
    if (Object.keys(own).length === 0) delete project.own
    else project.own = own
    // One that became whole while this was checked stays too.
    if (dirs !== undefined) project.dirs = [...new Set([...dirs, ...cloned()])]
    app.takeClones(project, made)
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
    if (options.name !== undefined) project.name = options.name
    if (options.memory !== undefined) project.memory = options.memory
    // A repository that was removed while this was checked does not come back with it.
    for (const dir of had) if (!cloned().includes(dir)) dropDir(project, dir)
    project.updatedAt = Date.now()
    store.save()
    if (dirs !== undefined) app.renewSpawnTool(project)
    const notes = [`project ${id} updated: ${[...Object.keys(options), ...follow].join(', ')}`]
    if (options.memory !== undefined) notes.push(`memory is now read from ${memoryPath(cfg.root, project)}, and no file was moved`)
    if (rulesNote !== undefined) notes.push(rulesNote)
    const selected = await tellCoordinator(project, { model: touched('coordinatorModel'), preset: touched('coordinatorPreset') })
    if (selected !== undefined) notes.push(selected.text)
    const long = options.rules?.trim().length ?? 0
    const warning = [selected?.ok === false && selected.text, long > cfg.rulesMaxChars && `the rules are ${long} characters and sessions receive the first ${cfg.rulesMaxChars}`].filter(Boolean).join('; ') || undefined
    // dsh changes a session's preset only while it is blank (0112 row 3).
    if (touched('coordinatorPreset') && project.coordinatorSessionId !== undefined) notes.push('the coordinator takes its new preset at the next rollover')
    // As stored: a folder's real path, which may not be the one typed.
    return { text: notes.join('; '), warning, dirs: dirs && project.dirs }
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

  /** One folder leaves the project, with what is set for it. */
  function dropDir(project, dir) {
    project.dirs = project.dirs.filter((one) => one !== dir)
    for (const key of ['checks', 'checkFiles', 'reviewSkip']) {
      if (project[key] === undefined) continue
      delete project[key][dir]
      if (Object.keys(project[key]).length === 0) delete project[key]
    }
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
    const { clones } = store.data.projects[id]
    app.endClones(store.data.projects[id])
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
    return `project ${id} removed; its sessions, worktrees, branches, memory file and DSH workspaces are kept${clones === undefined ? '' : `, and its clones in ${join(cfg.root, 'repos', id)}`}`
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
    // Every reviewer of it, also one that waits to start: the pause holds the report, and its review is the coordinator's to start (0147 row 16).
    for (const [sessionId, { stop }] of app.reviewing) {
      if (store.data.threads[sessionId]?.projectId === id) stop(app.notRun('the project was paused'))
    }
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
      if (withHub) await registry.unarchiveSession(hub)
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
    cwdOf, homeOf, ensureHome, joinWorkspace, addProject, setDefaults, listProjects, editProject, dropDir, count,
    projectOf, removeProject, pauseProject, resumeProject, archiveProject, archivedIds, joinEarlier,
  })
}
