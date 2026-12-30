/** Threads: starting one now or later, sending it messages, resolving and archiving it. */
import { randomUUID } from 'node:crypto'
import { realpathSync } from 'node:fs'
import {
  CLOSE_TOOL, MESSAGE_TOOL, REVIEW_BRIEF_TOOL, REVIEW_RECORD_TOOL, SPAWN_TOOL, STRING_OUTPUT, openThreadCap, userMessage,
} from './common.js'
import { threadProtocol } from './prompts.js'
import { inTokens, withoutFigures, cheapestStart, checkContract, checkInputs, contractText, nextThreadName, priceAt, prTitle, priceFactor } from './store.js'

export function threads(app) {
  const { ctx, cfg, store } = app

  async function followupTo(sessionId, message) {
    const resolved = await ctx.get('sessionController')?.resolveAgent(sessionId)
    if (resolved?.agent === undefined) throw resolved?.error ?? new Error('it could not be resolved')
    resolved.agent.followup(message)
  }

  // Compaction between rounds (0135): an idle thread past threadCompactTokens is summarized before its next message.
  const COMPACTED_LINE = 'Your earlier work in this session was summarized to save context; read files again before you edit them.'
  /** A thread's context when it is at or past the limit, else undefined. */
  function pastLimit(agent, project) {
    const limit = app.valueOf(project, 'threadCompactTokens')
    if (!(limit > 0)) return undefined
    try {
      const meter = ctx.get('tokenMeter')
      const sent = meter?.contextPressure(agent.session)?.pressureTokens
      if (!Number.isFinite(sent) || sent < limit) return undefined
      // That is what the last request sent, which a summary since then does not change; dsh's measure counts it.
      const used = meter.measure?.(agent.session)?.totalTokens ?? sent
      return used >= limit ? used : undefined
    } catch {
      // A meter that fails gives no figure, and no figure compacts nothing (0135 row 2).
      return undefined
    }
  }
  /**
   * Whether a thread's next step waits for a summary. One attempt that did not bring it below the limit is the last until
   * its next report, so a limit below a fresh context does not stop every step (0173 row 6).
   */
  function contextFull(agent, thread) {
    if (pastLimit(agent, store.data.projects[thread.projectId]) === undefined) {
      delete thread.full
      return false
    }
    if (thread.full === true) return false
    return thread.full = true
  }
  /** DSH's compaction before a message, unless the thread is already being summarized to go on (0173 row 3). */
  const startCompaction = (sessionId, agent, project) => store.data.threads[sessionId]?.goOn === undefined ? compact(sessionId, agent, project)?.used : undefined
  /**
   * Start DSH's compaction of an idle thread past the limit: DSH holds a message sent meanwhile until it settles (0135
   * rows 2-3). Returns the context it started from and whether it leaves a summary, or undefined when nothing was started.
   */
  function compact(sessionId, agent, project) {
    const used = ctx.agents.get(sessionId)?.status === 'running' ? undefined : pastLimit(agent, project)
    if (used === undefined) return undefined
    const failed = (error) => ctx.logger?.warn?.(`hookah-projects: thread ${sessionId} not compacted, its message was delivered as it is: ${error?.message ?? error}`)
    let running
    try {
      // DSH's own /compact: its compaction service lives inside each agent preset, out of this plugin's reach (0135 row 2).
      const commands = ctx.get('commands')
      if (commands?.find(agent, 'compact') === undefined) return undefined
      running = commands.execute(agent, '/compact', [], AbortSignal.timeout(180000))
    } catch (error) {
      failed(error)
      return undefined
    }
    const summarized = Promise.resolve(running).then((settled) => {
      // A busy agent or a failed summary comes back as an error result (0135 row 5); only a summary has a place in the log.
      if (settled?.result?.kind === 'error') return failed(settled.result.text)
      if (settled?.result?.sourceEventSeq === undefined) return
      // Looked up again: a project removed meanwhile counts nothing.
      app.count(store.data.projects[project.id], 'compactions')
      store.save()
      return true
    }, failed).then((summary) => summary === true)
    return { used, summarized }
  }

  /** Threads that go on just now; a second call for one does nothing. */
  const goingOn = new Set()
  /** Whether this instance is over: the next one sends the word, from what store.json kept (0173 row 5). */
  let gone = false
  ctx.effect(() => () => { gone = true }, 'hookah-projects: threads that go on')
  /**
   * Have a thread go on after Hookah stopped its turn, for its context or the first time at the step cap: summarize it
   * when it is past the limit, then send the word and what the stopped step would have read (0173 rows 3, 4, 7).
   */
  async function goOn(sessionId) {
    const thread = store.data.threads[sessionId]
    const stop = thread?.goOn
    if (stop === undefined || goingOn.has(sessionId)) return
    goingOn.add(sessionId)
    try {
      const project = store.data.projects[thread.projectId]
      // Closed or removed meanwhile, or its project is gone: nothing is left to go on with.
      const over = () => gone || project === undefined || store.data.projects[project.id] !== project || project.archivedAt !== undefined || thread.removedAt !== undefined || app.archivedIds().has(sessionId)
      if (over()) return
      const resolved = await ctx.get('sessionController')?.resolveAgent(sessionId)
      if (resolved?.agent === undefined) throw resolved?.error ?? new Error('it could not be resolved')
      const { agent } = resolved
      await agent.whenIdle?.()
      // A paused project starts no model call; its gate holds the messages until Resume. At the step cap a summary that
      // did not help is not tried again (row 6).
      const summary = project.pausedAt === undefined && !(stop.cap !== undefined && thread.full) && await compact(sessionId, agent, project)?.summarized
      if (over()) return
      const text = stop.tokens !== undefined ? `Your task has used ${inTokens(stop.tokens)} tokens, and the owner lets you go on. Go on from where you stopped.`
        : stop.cap === undefined ? 'Go on with your task from where you stopped.'
        : `Hookah stopped this turn after ${stop.cap} model calls. Go on from where you are. If the same thing keeps failing, end with Status: blocked and say what fails.`
      // All in DSH's queue for the next step, and only the last one wakes the thread: its first call reads them all.
      const messages = [app.notice(project, summary ? `${COMPACTED_LINE}\n\n${text}` : text), ...stop.messages]
      const last = messages.pop()
      for (const message of messages) agent.inject(message)
      agent.steer(last)
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: thread ${sessionId} did not go on by itself: ${error?.message ?? error}`)
      if (gone) return
      // One the owner let go on is stopped as before, with all it has not read: its row is there to press again.
      if (stop.tokens !== undefined) {
        thread.stopped = { tokens: stop.tokens, since: stop.since, turn: stop.turn, messages: stop.messages }
        return
      }
      // Nothing else would tell its coordinator that it stands still.
      app.reportTurn(sessionId, thread, { turn: stop.turn, reason: { kind: 'blocked' } },
        `Hookah stopped this turn and could not have the thread go on: ${error?.message ?? error}.${stop.messages.length === 0 ? '' : ` Messages it has not read: ${stop.messages.length}.`} Send it a message to go on.`)
    } finally {
      goingOn.delete(sessionId)
      if (!gone) {
        delete thread.goOn
        store.save()
        store.flush()
      }
    }
  }
  /**
   * Whether a task has used what it may, so that its next step does not run (0173 row 18). Only a thread's own step, with
   * its `payload`, records the stop: a subagent's just ends, and the thread's next one follows.
   */
  function stopForTokens(thread, payload) {
    const limit = app.valueOf(store.data.projects[thread.projectId], 'threadStopTokens')
    // A thread stopped once stays so whatever the setting is now: its messages wait for the owner's press.
    if (thread.stopped === undefined) {
      if (!(limit > 0)) return false
      const tokens = app.tokensOf(thread)
      if (tokens < Math.max(limit, ...chainOf(thread).map((t) => t.tokensAllowed ?? 0))) return false
      if (payload === undefined) return true
      // Told once its first turn is reported; `turn` is the last one refused.
      thread.stopped = { tokens, since: payload.turn, turn: payload.turn, messages: [] }
    }
    if (payload !== undefined) {
      thread.stopped.turn = payload.turn
      thread.stopped.messages.push(...payload.messages ?? [])
      store.save()
      store.flush()
    }
    return true
  }
  const refuseStopped = (thread) => {
    if (thread.stopped !== undefined) throw new Error(`thread ${thread.branch} stopped at ${inTokens(thread.stopped.tokens)} tokens; the owner lets it go on with Go on in the project, or close it`)
  }
  /** The owner's Go on: as many tokens again, and what the thread has not read (0173 rows 19, 20). No tool calls this. */
  async function letGoOn(sessionId) {
    const thread = threadOf(sessionId), stop = thread.stopped
    const check = () => {
      if (stop === undefined || thread.stopped !== stop || app.archivedIds().has(sessionId)) throw new Error(`thread ${sessionId} is not stopped`)
    }
    check()
    // Before anything changes, so that a thread dsh cannot open keeps its stop and the owner reads why.
    const resolved = await ctx.get('sessionController')?.resolveAgent(sessionId)
    if (resolved?.agent === undefined) throw resolved?.error ?? new Error('it could not be resolved')
    check()
    thread.tokensAllowed = app.tokensOf(thread) + app.valueOf(store.data.projects[thread.projectId], 'threadStopTokens')
    thread.goOn = { ...stop }
    delete thread.stopped
    store.save()
    store.flush()
    goOn(sessionId)
    return `thread ${sessionId} goes on`
  }
  /** A thread's record and those it was escalated from, newest first: one task. */
  const chainOf = (thread) => (thread === undefined ? [] : [thread, ...chainOf(store.data.threads[thread.escalatedFrom])])
  /** Whether a thread is at work: its turn runs, or Hookah stopped it only to have it go on. */
  const atWork = (sessionId) => ctx.agents.get(sessionId)?.status === 'running' || store.data.threads[sessionId]?.goOn !== undefined

  function keepEffort() {
    // DSH's summary request names no effort and runs on the model's default. With the effort of the thread's last request it
    // starts like that request, so the provider can read the history from its cache (0155). The object is DSH's own, still unread.
    ctx.on('llm/stream', (options, next) => {
      try {
        if (options.purpose === 'compaction' && options.reasoningEffort === undefined && Object.hasOwn(store.data.threads, options.sessionId)) {
          const last = ctx.agents.get(options.sessionId)?.session.requestHeader()?.config
          if (last?.reasoningEffort && last.provider === options.provider && last.model === options.model) options.reasoningEffort = last.reasoningEffort
        }
      } catch {
        // The request goes out as DSH made it, a frozen one too (0155 rows 2-3).
      }
      return next()
    }, { global: true, prepend: true })
  }

  /** A round's message to its thread, summarizing the thread first when it is past the limit (0135 row 2). */
  async function followupThread(sessionId, project, text, kind) {
    const resolved = await ctx.get('sessionController')?.resolveAgent(sessionId)
    if (resolved?.agent === undefined) throw resolved?.error ?? new Error('it could not be resolved')
    const used = startCompaction(sessionId, resolved.agent, project)
    resolved.agent.followup(userMessage(used === undefined ? text : `${COMPACTED_LINE}\n\n${text}`, kind))
  }

  /** Failed threads an escalation spawn is starting a replacement for. */
  const escalating = new Set()

  /** The failed thread an escalation names, by session id or branch, checked in the order 0120 row 6 gives: [id, thread]. */
  function escalatedThread(project, value, dir) {
    const found = Object.entries(store.data.threads)
      .find(([id, t]) => t.projectId === project.id && t.removedAt === undefined && (id === value || t.branch === value))
    if (found === undefined) throw new Error(`no thread ${value} in project ${project.id}`)
    const [id, thread] = found
    if (app.archivedIds().has(id)) throw new Error(`thread ${thread.branch} is archived; only the owner can unarchive it`)
    if (atWork(id)) throw new Error(`thread ${thread.branch} is working; escalate it once its turn ends`)
    // Its replacement would stop at its first step: the count goes on (0173 row 19).
    refuseStopped(thread)
    // Its replacement carries the task on: a second escalation would run it twice.
    if (thread.escalatedTo !== undefined) {
      throw new Error(`thread ${thread.branch} was already escalated to ${store.data.threads[thread.escalatedTo]?.branch ?? thread.escalatedTo}; escalate that one`)
    }
    if (dir !== undefined && realpathSync(dir) !== thread.dir) throw new Error(`an escalation works in ${thread.dir} of thread ${thread.branch}`)
    return found
  }

  /** What an escalated thread is told of the one it replaces (0120 row 9). */
  const handoff = (failed) => `Escalated from thread ${failed.branch}, which ran on ${app.ranOn(failed)} and did not finish. `
    + `Your worktree starts at its last commit; anything it left uncommitted is not here. Its last report:\n${failed.lastReport === undefined ? 'It sent no report.' : withoutFigures(failed.lastReport)}`

  /** A thread started now, or kept in store.json until its model is at its lowest price (0125 rows 2-4). */
  async function startThread(caller, args, start, by) {
    if (![undefined, 'now', 'cheap'].includes(start)) throw new Error('start must be now or cheap')
    const missing = args.escalates === undefined ? app.cloneFor(store.data.projects[args.projectId], args.dir) : undefined
    if (missing !== undefined) return waitForClone(missing, args, start, by)
    if (start !== 'cheap') return spawnThread(caller, args)
    if (args.escalates !== undefined) throw new Error('an escalation starts now')
    const now = Date.now()
    const { at, price, selection } = await queuedStart(args, now)
    if (at <= now) return spawnThread(caller, args)
    // A random suffix, so a cancelled id is never reused (0125 p1#2).
    const id = `queued-${randomUUID().slice(0, 8)}`
    ;(store.data.queued ??= {})[id] = { projectId: args.projectId, args, queuedAt: new Date(now).toISOString(), by, ...nextStart(at, price, selection) }
    store.save()
    const when = new Date(at).toISOString().slice(0, 16).replace('T', ' ')
    return `queued ${id}: starts at ${when} UTC, when ${selection.provider}/${selection.model} costs ${priceFactor(price, at)}× (${price.hours}); now ${priceFactor(price, now)}×`
  }

  /** A start kept until its repository is cloned, after every check a spawn makes but the cap and budget (0171 row 5). */
  async function waitForClone(clone, args, start, by) {
    const { selection } = await spawnThread(undefined, { ...args, dir: clone.dir, dryRun: true })
    if (!store.data.projects[args.projectId]?.clones?.includes(clone)) throw new Error(`the repository ${clone.name} was removed meanwhile`)
    const id = `queued-${randomUUID().slice(0, 8)}`
    ;(store.data.queued ??= {})[id] = {
      projectId: args.projectId, args: { ...args, dir: clone.dir }, queuedAt: new Date().toISOString(), by, waits: clone.name, ...(start === 'cheap' ? {} : { at: 'once' }),
      ...(selection === undefined ? {} : { model: `${selection.provider}/${selection.model}` }),
    }
    store.save()
    // It may have become whole during the checks above, and its own pass over the queue is past.
    if (clone.state === 'ready') checkQueue()
    return `queued ${id}: ${clone.name} ${clone.state === 'cloning' ? 'is still being cloned' : `is not cloned (${clone.error ?? clone.state})`}; the thread starts once it is`
  }

  /** When a spawn would start at its model's lowest price, after every check a spawn makes but the cap and budget. */
  async function queuedStart(args, now = Date.now()) {
    const { selection } = await spawnThread(undefined, { ...args, dryRun: true })
    const price = selection === undefined ? undefined : priceAt(store.data.prices, `${selection.provider}/${selection.model}`, now)
    return { at: cheapestStart(price, now), price, selection }
  }

  /** What the card shows of a queued start, kept on its entry so a poll runs no dry spawn (0125 p2#2). */
  function nextStart(at, price, selection) {
    return { startsAt: new Date(at).toISOString(), model: `${selection.provider}/${selection.model}`, factor: priceFactor(price, at) }
  }
  function cancelQueued(id) {
    delete store.data.queued[id]
    store.save()
    return `queued ${id} cancelled; it never started`
  }
  /** Whether the project has as many open threads as it may. */
  const isFull = (project) => {
    if (project === undefined) return false
    try { checkOpenThreads(project) } catch { return true }
    return false
  }
  /** Each queued entry whose time has come is spawned; one that fails is dropped and its coordinator told (0125 row 5). */
  async function runQueue() {
    // At boot DSH mounts its services after this plugin: a pass waits until a spawn and its report can work (0125 p1#6).
    if (ctx.get('worktrees') === undefined || ctx.get('sessionController') === undefined) return
    for (const [id, entry] of Object.entries(store.data.queued ?? {})) {
      // A paused project's starts wait; after Resume they are planned again (0126 row 5).
      if (store.data.projects[entry.projectId]?.pausedAt !== undefined || app.cloneFor(store.data.projects[entry.projectId], entry.args.dir) !== undefined) continue
      if (entry.waits !== undefined) {
        delete entry.waits
        store.save()
      }
      let at
      if (entry.at === 'once') at = Date.now()
      else try {
        const next = await queuedStart(entry.args)
        // No model yet (DSH's default model not mounted): the entry waits for a later minute.
        if (next.selection === undefined) continue
        at = next.at
        const fresh = nextStart(at, next.price, next.selection)
        if (Object.keys(fresh).some((key) => entry[key] !== fresh[key])) {
          Object.assign(entry, fresh)
          store.save()
        }
      } catch {
        // A check that fails now fails the spawn below, which tells the coordinator at once (0125 p1#7).
        at = Date.now()
      }
      // It waited for its repository, not for a price, so it goes on waiting for a free place too.
      if (entry.at === 'once' && isFull(store.data.projects[entry.projectId])) continue
      if (at > Date.now() || store.data.queued?.[id] === undefined) continue
      delete store.data.queued[id]
      store.save()
      const project = store.data.projects[entry.projectId]
      // The coordinator's own spawn starts as its child; the owner's command as no one's (0125 p1#3).
      const caller = entry.by === 'tool' && project?.coordinatorSessionId !== undefined ? { id: project.coordinatorSessionId } : undefined
      try {
        await spawnThread(caller, entry.args)
      } catch (error) {
        if (project !== undefined) app.tellCoordinator(project, `queued ${id} did not start: ${error?.message ?? error}. Its task: ${entry.args.task.slice(0, 200)}`, 'queued')
      }
    }
  }

  /** A project removed or archived takes its queued starts with it (0125 row 6). */
  function dropQueued(projectId) {
    for (const [id, entry] of Object.entries(store.data.queued ?? {})) if (entry.projectId === projectId) delete store.data.queued[id]
  }

  /**
   * `caller` is the session that asked; a thread started from the panel has none and is a top-level session.
   * `preset`, `provider` and `model` route this one thread (0109); unset, the project's values apply.
   */
  async function spawnThread(caller, { projectId, dir, title: givenTitle, task, preset: routedPreset, provider, model, effort, escalates, contract: given, via = 'thread', dryRun = false }) {
    const project = store.data.projects[projectId]
    if (project === undefined) throw new Error(`unknown project ${projectId}`)
    if (project.archivedAt !== undefined) throw new Error(`project ${projectId} is archived; unarchive it first`)
    if (project.pausedAt !== undefined) throw new Error(`project ${projectId} is paused; resume it first`)
    const [failedId, failed] = escalates === undefined ? [] : escalatedThread(project, escalates, dir)
    // An escalation keeps the failed thread's contract; the fields it gives replace that field (0122 row 3).
    const merged = failed?.contract === undefined ? given : { ...failed.contract, ...given }
    if (merged !== undefined && merged.criteria === undefined) throw new Error('criteria must list 1 to 30 items')
    const contract = merged === undefined ? undefined
      : { ...(merged.spec === undefined ? {} : { spec: merged.spec }), decisions: merged.decisions ?? [], scope: merged.scope ?? [], criteria: merged.criteria }
    // An escalation's inherited ones too: it starts the task again (0173 row 9).
    if (contract !== undefined) checkInputs(contract.criteria)
    // A dry run checks what does not depend on when the thread starts: the cap and budget wait for its start (0125 row 3).
    if (!dryRun) checkOpenThreads(project, failedId)
    if (via === SPAWN_TOOL && !dryRun) {
      app.checkBudgets(project)
      app.checkThreadCap(project)
    }
    const worktrees = ctx.get('worktrees')
    if (worktrees === undefined) throw new Error('ctx.worktrees is unavailable; mount @deepseek-ai/dsh-experimental-worktree')
    const missing = failed === undefined ? app.cloneFor(project, dir) : undefined
    if (missing !== undefined && !dryRun) throw new Error(`the repository ${missing.name} is not cloned yet`)
    const source = failed?.dir ?? missing?.dir ?? (dir === undefined ? project.dirs[0] : realpathSync(dir))
    if (missing === undefined && !project.dirs.includes(source)) throw new Error(`${dir ?? source} is not a dir of project ${project.id}: ${project.dirs.join(', ')}`)
    const ladder = app.valueOf(project, 'ladder')
    // Read once, to name a default effort; without a catalog an empty effort stays empty.
    const catalog = await ctx.get('modelController')?.catalog().catch(() => undefined)
    const ownModel = app.selectionOf(app.valueOf(project, 'threadModel'))
    const wanted = provider ? { provider, model, reasoningEffort: effort ?? '' }
      : effort !== undefined ? { ...app.fixedModel(ownModel), reasoningEffort: effort }
      : failed !== undefined ? app.nextRung(catalog, ladder, failed)
      : ownModel
    // compose runs before the thread is reserved, so a refused routing leaves nothing behind (0109 row 7).
    // Only a routed value is refused under the router's name; the project's own values keep their wording.
    const { preset, ...composed } = await app.compose(project, wanted, routedPreset || app.valueOf(project, 'preset'), {
      ...(provider || effort || failed ? { modelBy: via } : {}), ...(routedPreset ? { presetBy: via } : {}),
    })
    // What the thread starts on, kept for the panel and for escalation (0120 row 3); its model's declared default for
    // an empty effort (0120 row 13).
    const start = wanted.model === '' ? ctx.get('agentDefaultModel')?.currentSelection() : wanted
    const selection = start === undefined ? undefined
      : { provider: start.provider, model: start.model, reasoningEffort: app.effortOf(catalog, start.provider, start.model, start.reasoningEffort) }
    // The rung it starts on, wherever its model came from, so its own escalation climbs from there (0120 row 7).
    const rung = selection === undefined ? -1 : ladder.findIndex((r) => app.onRung(catalog, r, selection))
    if (dryRun) return { selection }

    // Reserve the name before the first await on creation, so concurrent spawns never pick the same branch.
    const sessionId = `session-${randomUUID()}`
    const home = await app.ensureHome(project)
    // Again here, with no await before the record is stored: two spawns that passed the first check cannot both fit.
    // Two escalations of one thread that both passed the checks: only the first goes on. No await until the try.
    if (failed !== undefined && (escalating.has(failedId) || failed.escalatedTo !== undefined)) throw new Error(`thread ${failed.branch} is already being escalated`)
    checkOpenThreads(project, failedId)
    if (failedId !== undefined) escalating.add(failedId)
    const name = `hookah/${nextThreadName(store.data.threads, project.id)}`
    const createdAt = Date.now()
    const title = givenTitle ?? failed?.title
    const titled = title === undefined ? {} : { title }
    store.data.threads[sessionId] = { projectId: project.id, dir: source, branch: name, ...titled, task, createdAt }
    let handle
    let base = {}
    try {
      handle = await ctx.agents.create({
        sessionId,
        meta: { cwd: home, ...(caller === undefined ? {} : { parentSession: caller.id }), ...(preset === undefined ? {} : { agentPreset: preset }) },
        ...composed,
      })
      // Born in the project's home, so it joins the project's workspace; moved into its repository before the
      // worktree is made, which DSH finds from the working directory (0113 row 5). DSH's worktree runtime needs
      // the working-directory service, so wherever worktrees exists, so does this.
      await ctx.get('workingDirectory')?.set(handle.agent, source)
      // An escalation starts at the failed branch's last commit; that branch and worktree stay as they are (0120 row 8).
      // Any other thread starts at the newest commit of the folder's branch, also when its checkout must stay behind (0146 row 3).
      if (failed === undefined) base = await app.freshen(source)
      const from = failed?.branch ?? base.from
      const worktree = await worktrees.create(handle.agent, { name, ...(from === undefined ? {} : { from }) })
      store.data.threads[sessionId] = {
        // A delete that landed while this spawn ran marked the reservation; the record keeps the mark.
        ...(store.data.threads[sessionId]?.removedAt === undefined ? {} : { removedAt: store.data.threads[sessionId].removedAt }),
        projectId: project.id,
        dir: source,
        branch: worktree.branch,
        worktree: worktree.path,
        baseCommit: worktree.baseCommit,
        ...titled,
        task,
        ...(contract === undefined ? {} : { contract }),
        createdAt,
        ...(selection === undefined ? {} : { selection }),
        ...(rung < 0 ? {} : { rung }),
        ...(failedId === undefined ? {} : { escalatedFrom: failedId }),
      }
      app.count(project, 'threads')
      if (failed !== undefined) {
        app.count(project, 'escalations')
        // Started, so the failed thread gives up its slot, in the same save as the new record (0120 row 10).
        failed.state = 'resolved'
        failed.resolvedAt = Date.now()
        failed.escalatedTo = sessionId
      }
    } catch (error) {
      delete store.data.threads[sessionId]
      await handle?.dispose().catch(() => {})
      throw error
    } finally {
      escalating.delete(failedId)
    }
    store.save()
    // Joined only once the worktree exists: a failed spawn disposes the session, which must not stay in a workspace.
    await app.joinWorkspace(sessionId, home)
    const t = store.data.threads[sessionId]
    if (title !== undefined) nameSession(handle.agent.session, title)
    // The rules as a message too: a preset whose persona is the complete prompt drops the system section (0130 row 1).
    handle.agent.inject?.(userMessage(threadProtocol(project, t, app.pullsOn(project)), 'projects-protocol'))
    // The task, then its contract, criteria last (0122 row 2); an escalation's handoff goes first (0121 row 26).
    const first = contract === undefined ? task : `${task}\n\n${contractText(contract)}`
    handle.agent.followup(userMessage(failed === undefined ? first : `${handoff(failed)}\n\n${first}`, 'user'))
    const said = [...(base.fresh === false ? [base.line] : []), ...await overlaps(sessionId, t)]
    // The model it got, so a coordinator that named none still knows (0120 row 12).
    return `thread ${sessionId} started on ${t.branch} at ${t.worktree} (base ${t.baseCommit.slice(0, 12)})${t.selection === undefined ? '' : ` on ${app.ranOn(t)}`}${said.length === 0 ? '' : `. ${said.join(' ')}`}`
  }

  /**
   * One sentence for each other open work whose scope shares files with this new thread's, the three largest first
   * (0150 rows 1-2): threads of the same folder not resolved, or whose branch has a pull request still followed.
   */
  async function overlaps(sessionId, thread) {
    const project = store.data.projects[thread.projectId]
    const followed = new Set(Object.values(project?.prWaits ?? {}).map((wait) => wait.branch))
    const archived = app.archivedIds()
    const others = Object.entries(store.data.threads).filter(([id, t]) => id !== sessionId && t.projectId === thread.projectId && t.dir === thread.dir
      && t.removedAt === undefined && !archived.has(id) && t.contract?.scope?.length > 0 && (t.state !== 'resolved' || t.pr?.state === 'open' || followed.has(t.branch)))
    if (!(thread.contract?.scope?.length > 0) || others.length === 0) return []
    try {
      // Without the repository's fsmonitor, which a thread can set (as 0146 row 2).
      const { stdout } = await app.git('git', ['-C', thread.worktree, '-c', 'core.fsmonitor=false', 'ls-files', '-z'], { timeout: 5000, maxBuffer: 32 << 20 })
      // Files the owner has reviews skip, such as a changelog, are shared by nature.
      const skip = project.reviewSkip?.[thread.dir] ?? []
      const own = stdout.split('\0').filter((file) => file !== '' && app.matchesAny(file, thread.contract.scope) && !app.matchesAny(file, skip))
      return others.map(([, t]) => ({ branch: t.branch, shared: own.filter((file) => app.matchesAny(file, t.contract.scope)) }))
        .filter(({ shared }) => shared.length > 0).sort((a, b) => b.shared.length - a.shared.length).slice(0, 3)
        .map(({ branch, shared }) => `Its scope shares ${shared.length} ${shared.length === 1 ? 'file' : 'files'} with ${branch}, such as ${shared[0]}: expect a conflict, or let one wait for the other.`)
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: scope of ${sessionId} not compared: ${error?.message ?? error}`)
      return []
    }
  }

  /** Projects whose skipped wake was already logged this host run. */
  const skipLogged = new Set()

  /** Before its first message, or DSH titles it from that; once only, so the owner's own title stays (0145 rows 2, 7). */
  function nameSession(session, title) {
    try {
      ctx.get('sessionTitle')?.rename(session, title)
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: ${session.id} not titled: ${error?.message ?? error}`)
    }
  }

  /**
   * The tool a coordinator starts follow-up threads with: hub and spokes, so threads never get it.
   * `presets` is the roster as the tool is built; without one the tool takes no preset (0109 row 4).
   */
  function spawnTool(project, presets) {
    const offered = presets?.length ? presets : undefined
    return {
      name: SPAWN_TOOL,
      // One line per preset, from the registry, so the coordinator routes without guessing (0109 row 5).
      description: `Start a worktree thread for project ${project.name}: a new session that works on the task on its own git branch, in a worktree of one of the project's repositories. Each turn the thread finishes is reported back to you as a <thread-report>, except one it ends still working (its status working, or its subagents still running): that work arrives in the report of a later turn. Start one thread per repository a change touches.`
        + (offered === undefined ? '' : `\nPresets a thread can run on:\n${offered.map((p) => `- ${p.id}${p.description ? ` — ${p.description}` : ''}`).join('\n')}`),
      parameters: {
        type: 'object',
        properties: {
          dir: { type: 'string', enum: app.placesOf(project), description: `Repository the thread works in.${project.clones === undefined ? '' : ' One the owner has just added may still be on its way here: a thread for it waits and starts once it is cloned.'}` },
          title: { type: 'string', description: "The thread's name, at most 60 characters: what changes, with the issue or pull request number if there is one, such as 'Keep errors when stop() retries (#1233)'. The owner sees it in the sidebar and the panel, and it titles the thread's pull request." },
          task: { type: 'string', description: 'The goal and the context, as paths. The thread sees only this, the contract fields, the project\'s standing rules and its memory.' },
          spec: { type: 'string', description: "The spec's absolute path, or a .telltale/ spec's folder; the reviewer reads it." },
          decisions: {
            type: 'array', description: "Decisions the thread works under, each with its id (D2, or a .telltale/ spec's row number), grade and value.",
            items: { type: 'object', properties: { id: { type: 'string' }, grade: { type: 'string', enum: ['LOCKED', 'ASSUMED', 'OPEN'] }, text: { type: 'string' } }, required: ['id', 'grade', 'text'], additionalProperties: false },
          },
          scope: { type: 'array', items: { type: 'string' }, description: 'Files and folders the thread may change, as globs from the repository root, such as src/**.' },
          criteria: {
            // DSH's tool schemas take no minItems or maxItems: the bound is checked in code (0122 row 1).
            type: 'array',
            description: "Acceptance criteria, A1, A2 and on, 1 to 30 of them, each with the test or command that shows it; written last in the thread's first message. Required unless escalates is set.",
            items: { type: 'object', properties: { id: { type: 'string' }, text: { type: 'string' }, check: { type: 'string' }, inputs: { type: 'string', description: 'For a rule about any input: what really produces it, as callers, fields or files. A security rule names who can send it.' }, by: { type: 'string', enum: ['reviewer', 'ci', 'owner'], description: 'Who settles it: reviewer, the default; ci, when only CI on the pull request can show it; owner, when only the owner can judge it.' } }, required: ['id', 'text', 'check'], additionalProperties: false },
          },
          ...(offered === undefined ? {} : {
            preset: { type: 'string', enum: offered.map((p) => p.id), description: "Preset the thread runs on. Omit it for the project's preset." },
          }),
          provider: { type: 'string', description: "Model provider for this thread, given together with model. Omit both for the project's model." },
          model: { type: 'string', description: 'Model id under provider, given together with provider.' },
          effort: { type: 'string', description: "Reasoning effort for this thread, as the model's catalog names it. Alone, it applies to the project's thread model; with provider and model, to that model. Omit it for the model's default." },
          start: { type: 'string', enum: ['now', 'cheap'], description: "now, the default, or cheap: wait until the thread's model is at its lowest price in the owner's price list; the reply says when it starts." },
          escalates: { type: 'string', description: "Branch of a thread of this project that failed: the new thread restarts its task on the next rung of the owner's ladder, from that branch's last commit. dir may then be omitted." },
        },
        required: ['title', 'task'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args, exec) {
        if (typeof args?.task !== 'string' || args.task.trim() === '') throw new Error('task must be a non-empty string')
        // The contract is checked first, before any session exists (0122 row 1); an escalation may inherit its criteria.
        const contract = checkContract(args)
        if (contract?.criteria === undefined && !args.escalates) throw new Error('criteria must list 1 to 30 items')
        if (typeof args.dir !== 'string' && !args.escalates) throw new Error(`dir must be one of: ${app.placesOf(project).join(', ')}`)
        for (const key of ['title', 'dir', 'preset', 'provider', 'model', 'effort', 'escalates']) {
          if (args[key] !== undefined && typeof args[key] !== 'string') throw new Error(`${key} must be a string`)
        }
        // Checked before any session exists (0109 row 1); an empty string is unset.
        if (Boolean(args.provider) !== Boolean(args.model)) throw new Error(`provider and model go together; ${args.provider ? 'model' : 'provider'} is missing`)
        // DSH does not check required fields, and a coordinator copies its earlier untitled calls (0145 row 1).
        if (prTitle(args.title) === '' && !args.escalates) throw new Error('title is required: name the thread in at most 60 characters, what changes, with the issue or pull request number if there is one')
        return startThread(exec.agent ?? { id: project.coordinatorSessionId }, {
          projectId: project.id, dir: args.dir, title: prTitle(args.title) || undefined, task: args.task.trim(),
          preset: args.preset || undefined, provider: args.provider || undefined, model: args.model || undefined, effort: args.effort || undefined, escalates: args.escalates || undefined, contract, via: SPAWN_TOOL,
        }, args.start || undefined, 'tool')
      },
    }
  }

  /** A thread of `project` by its session id, as the close and message tools take it. */
  function projectThread(project, id) {
    const thread = typeof id === 'string' ? store.data.threads[id] : undefined
    if (thread === undefined || thread.projectId !== project.id || thread.removedAt !== undefined) throw new Error(`${id} is not a thread of project ${project.id}`)
    return thread
  }

  const threadParameter = { type: 'string', description: 'The thread\'s session id, as its <thread-report session="…"> gives it.' }

  /** The coordinator's way to resolve or archive its own threads, through the owner's paths (0117 rows 1-6, 10). */
  function closeTool(project) {
    return {
      name: CLOSE_TOOL,
      description: `Close one of project ${project.name}'s threads. resolve: mark it done; this frees its slot under the open-thread cap and keeps its session and worktree, and it reopens if it starts a new turn (for example when you message it). archive: archive its session in DSH, which removes its worktree if it has no uncommitted changes and always keeps its branch; it takes no step until the owner unarchives it. Only this project's threads can be closed.`,
      parameters: {
        type: 'object',
        properties: {
          thread: { type: 'string', description: 'The thread\'s session id, as its <thread-report session="…"> gives it, or a queued start\'s id (queued-…), which either action cancels.' },
          action: { type: 'string', enum: ['resolve', 'archive'], description: 'resolve or archive.' },
        },
        required: ['thread', 'action'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args) {
        if (args?.action !== 'resolve' && args?.action !== 'archive') throw new Error('action must be resolve or archive')
        const id = args.thread
        if (typeof id === 'string' && store.data.queued?.[id]?.projectId === project.id) return cancelQueued(id)
        const thread = typeof id === 'string' ? store.data.threads[id] : undefined
        if (thread === undefined || thread.projectId !== project.id || thread.removedAt !== undefined) throw new Error(`${id} is not a thread of project ${project.id}`)
        // Accepting work waits for its review; discarding it does not, nor do the owner's own close actions (0122 row 8).
        if (args.action === 'resolve' && app.reviewing.has(id)) throw new Error(`thread ${id} is under review; its report brings the verdict`)
        if (args.action === 'resolve' && app.reviewOwed(thread)) {
          throw new Error(`thread ${id} owes a review of its done report (turn ${thread.reviewOwed}): call ${REVIEW_BRIEF_TOOL}, start the subagent it describes, and record it with ${REVIEW_RECORD_TOOL}; archive discards the work without one`)
        }
        // The coordinator never stops a thread's activity (0117 row 5).
        return args.action === 'resolve' ? resolveThread(id) : archiveThread(id, false, 'wait for its report, or ask the owner to stop it')
      },
    }
  }

  /** The coordinator's way back to its own threads, for answers and rework (0115 rows 6-7); hub to spoke only. */
  function messageTool(project) {
    return {
      name: MESSAGE_TOOL,
      description: `Send a message to one of project ${project.name}'s threads: an answer to its question, or rework after a review. It arrives in the thread's current turn if it is working, or starts a new turn if it is idle. Only this project's open or resolved threads can receive one.`,
      parameters: {
        type: 'object',
        properties: {
          thread: { type: 'string', description: 'The thread\'s session id, as its <thread-report session="…"> gives it.' },
          text: { type: 'string', description: 'The message.' },
        },
        required: ['thread', 'text'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args, exec) {
        if (typeof args?.text !== 'string' || args.text.trim() === '') throw new Error('text must be a non-empty string')
        const id = args.thread
        const thread = typeof id === 'string' ? store.data.threads[id] : undefined
        if (thread === undefined || thread.projectId !== project.id || thread.removedAt !== undefined) throw new Error(`${id} is not a thread of project ${project.id}`)
        const archived = `thread ${id} is archived; unarchive it or start a new thread`
        if (app.archivedIds().has(id)) throw new Error(archived)
        refuseStopped(thread)
        const resolver = ctx.get('sessionController')
        if (resolver === undefined) throw new Error('the sessionController service is unavailable to reach the thread')
        const resolved = await resolver.resolveAgent(id)
        if (resolved.error !== undefined) throw resolved.error
        // Archived while it was being resumed: DSH's own message tool checks again here too.
        if (app.archivedIds().has(id)) throw new Error(archived)
        const used = startCompaction(id, resolved.agent, project)
        const sent = `Your coordinator sent a message:\n${args.text.trim()}`
        // DSH empties a disposed agent's queue, so the message is kept until the thread has read it (0135 p2#10).
        const messageId = randomUUID()
        thread.unread = [...(thread.unread ?? []), { id: messageId, text: sent, at: Date.now() }]
        store.save()
        resolved.agent.steer(Object.freeze({
          id: messageId,
          role: 'user',
          content: [{ type: 'text', text: used === undefined ? sent : `${COMPACTED_LINE}\n\n${sent}` }],
          source: { kind: 'agent-message', form: 'relay', senderSessionId: exec?.agent?.id ?? project.coordinatorSessionId },
        }))
        // Not waited for: the message waits in DSH's queue until the summary is done (0135 row 4).
        return used === undefined ? `message sent to thread ${id}` : `message sent to thread ${id}; its context (${app.kTokens(used)} tokens) is being summarized first`
      },
    }
  }

  // Queued starts: checked once now, then once a minute, one pass at a time (0125 row 5).
  // One asked for during a pass follows it: what that pass went by may be ready now.
  let queuePass, queueAgain = false
  const checkQueue = () => {
    if (queuePass !== undefined) {
      queueAgain = true
      return
    }
    queuePass = runQueue()
      .catch((error) => ctx.logger?.warn?.(`hookah-projects: queued starts not checked: ${error?.message ?? error}`))
      .finally(() => {
        queuePass = undefined
        if (!queueAgain) return
        queueAgain = false
        checkQueue()
      })
  }

  function watchQueue() {
    ctx.effect(() => {
      const timer = setInterval(checkQueue, 60000)
      timer.unref?.()
      checkQueue()
      return () => clearInterval(timer)
    }, 'hookah-projects: queued starts')
  }

  // Resolved threads are archived 24 hours on; a refusal waits an hour, kept in memory only (0130 rows 9-10).
  const STALE_MS = 86_400_000
  const staleRetry = new Map()
  // Archived at the last pass: one archived then and not now was unarchived by the owner (0130 p2#10).
  let lastArchived = new Set()
  let stalePass
  async function archiveStale() {
    const now = Date.now()
    const archived = app.archivedIds()
    let changed = false
    for (const [id, thread] of Object.entries(store.data.threads)) {
      if (thread.state !== 'resolved' || thread.removedAt !== undefined || archived.has(id)) continue
      // Resolved before resolvedAt existed, or unarchived by the owner: its 24 hours start now (0130 p2#9-10).
      if (thread.resolvedAt === undefined || lastArchived.has(id)) { thread.resolvedAt = now; changed = true; continue }
      if (thread.pr?.state === 'opening' || thread.pr?.state === 'open' || ctx.agents.get(id)?.status === 'running') continue
      if (now - thread.resolvedAt < STALE_MS || now < (staleRetry.get(id) ?? 0)) continue
      try {
        ctx.logger?.info?.(`hookah-projects: ${await archiveThread(id, false)} (resolved 24 hours ago)`)
        staleRetry.delete(id)
      } catch (error) {
        staleRetry.set(id, now + 3_600_000)
        ctx.logger?.warn?.(`hookah-projects: thread ${id} not archived after 24 hours resolved, tried again in an hour: ${error?.message ?? error}`)
      }
    }
    lastArchived = archived
    if (changed) store.save()
  }
  const checkStale = () => {
    stalePass ??= archiveStale()
      .catch((error) => ctx.logger?.warn?.(`hookah-projects: resolved threads not checked: ${error?.message ?? error}`))
      .finally(() => { stalePass = undefined })
    return stalePass
  }

  function watchResolved() {
    ctx.effect(() => {
      const timer = setInterval(checkStale, 60000)
      timer.unref?.()
      return () => clearInterval(timer)
    }, 'hookah-projects: archive resolved threads')
  }

  /**
   * Refuse a spawn past the project's open-thread cap; the owner's threads count too (0115 row 8).
   * `except` is a thread an escalation is about to resolve, which does not count (0120 row 10).
   */
  function checkOpenThreads(project, except) {
    const archived = app.archivedIds()
    const open = Object.entries(store.data.threads).filter(([id, t]) => id !== except && t.projectId === project.id && t.removedAt === undefined && t.state !== 'resolved' && !archived.has(id)).length
    const cap = openThreadCap(cfg)
    if (open >= cap) throw new Error(`project ${project.id} has ${open} open threads, its cap of ${cap}; resolve or archive one first`)
  }

  function threadOf(sessionId) {
    const thread = store.data.threads[sessionId]
    if (thread !== undefined) return thread
    if (Object.values(store.data.projects).some((p) => p.coordinatorSessionId === sessionId)) throw new Error(`session ${sessionId} is a coordinator, not a thread`)
    throw new Error(`unknown thread ${sessionId}`)
  }

  function resolveThread(sessionId) {
    const thread = threadOf(sessionId)
    // A running thread is open by the same rule that reopens a resolved one at its next turn.
    if (atWork(sessionId)) throw new Error(`thread ${sessionId} is working; resolve it once its turn ends`)
    thread.state = 'resolved'
    thread.resolvedAt = Date.now()
    // Resolving ends a round in flight; the next poll starts the next one (0105 p2#10).
    if (thread.pr?.round !== undefined) delete thread.pr.round
    store.save()
    // Resolving is the hand-off: the pull request opens after resolve returns (0105 row 5).
    const project = store.data.projects[thread.projectId]
    const wanted = project !== undefined && app.valueOf(project, 'pullRequests') && thread.pr?.state !== 'opening' && thread.pr?.state !== 'open'
    const opens = wanted && ctx.get('forge') !== undefined
    if (opens) app.openPullRequest(sessionId).then((text) => ctx.logger?.info?.(`hookah-projects: thread ${sessionId}: ${text}`))
    const note = opens ? '; its pull request opens if its branch has new commits' : wanted ? "; no pull request: DSH's Change requests & worktrees plugin is off" : ''
    return `thread ${sessionId} resolved; it reopens when it starts a new turn${note}`
  }

  /** Archive through DSH, which also reclaims a clean worktree; Hookah itself deletes nothing (0104 row 1). */
  async function archiveThread(sessionId, stop, busyHint = 'add stop to stop it and archive') {
    const thread = threadOf(sessionId)
    const registry = ctx.get('workspaceRegistry')
    if (registry === undefined) throw new Error('archiving a thread needs the workspaceRegistry service')
    if (app.archivedIds().has(sessionId)) return `thread ${sessionId} was already archived; ${await app.cleanupReport(sessionId, thread)}`
    // Its worktree goes with it, so a reviewer reading it counts as its work (0147 p1#9).
    if (app.reviewing.has(sessionId) && !stop) throw new Error(`thread ${sessionId} is still working (review); ${busyHint}`)
    // Idle to DSH, but only until it goes on (0173).
    if (thread.goOn !== undefined && !stop) throw new Error(`thread ${sessionId} is still working (turn); ${busyHint}`)
    const review = app.reviewing.get(sessionId)
    review?.stop(app.notRun('it was stopped to archive the thread'))
    // A reviewer that does not go holds the archive up for 10 seconds at most.
    if (review !== undefined) await Promise.race([review.gone, new Promise((resolve) => setTimeout(resolve, 10_000).unref?.())])
    try {
      await registry.archiveSession(sessionId, stop ? { stopActivity: true } : {})
    } catch (error) {
      if (!Array.isArray(error?.activity)) throw error
      throw new Error(`thread ${sessionId} is still working (${[...new Set(error.activity.map((a) => a.kind))].join(', ')}); ${busyHint}`)
    }
    return `thread ${sessionId} archived; ${await app.cleanupReport(sessionId, thread)}`
  }

  Object.assign(app, {
    checkQueue,
    followupTo, followupThread, contextFull, goOn, atWork, chainOf, stopForTokens, letGoOn, startThread, cancelQueued, dropQueued, spawnThread, skipLogged, nameSession, spawnTool, projectThread,
    threadParameter, closeTool, messageTool, threadOf, resolveThread, archiveThread, keepEffort, watchQueue, watchResolved,
  })
}
