/** A thread's report to its coordinator when a turn ends, and sending it again after a restart. */
import { matchesGlob } from 'node:path'
import { userMessage } from './common.js'
import { criteriaNamed, reportStatus, reportText } from './store.js'

export function reports(app) {
  const { ctx, cfg, store } = app

  /** A coordinator's message to a thread is kept until the thread's log has it (0135 p2#10). */
  function messageRead(sessionId, messageId) {
    const thread = store.data.threads[sessionId]
    if (!thread?.unread?.some((m) => m.id === messageId)) return
    thread.unread = thread.unread.filter((m) => m.id !== messageId)
    if (thread.unread.length === 0) delete thread.unread
    store.save()
  }

  /** The current turn's last non-empty assistant text, per live thread session. */
  const lastText = new Map()

  function watchThreads() {
    ctx.on('session/event', (session, event) => {
      const thread = store.data.threads[session.id]
      // A thread of a deleted project reports to no one, even if a project with its id is added again (0110 row 8).
      if (thread === undefined || thread.removedAt !== undefined) return
      if (event.type === 'turn/start') {
        lastText.delete(session.id)
        // Its files move under the reviewer now (0147 row 6).
        app.newestTurn.set(session.id, event.data.turn)
        app.reviewing.get(session.id)?.stop(app.PUT_OFF)
        // A resolved thread that runs again is open again.
        if (thread.state === 'resolved') {
          delete thread.state
          delete thread.resolvedAt
          store.save()
        }
      }
      if (event.type === 'user/message') messageRead(session.id, event.data?.id)
      if (event.type === 'assistant/message') {
        const text = event.data.message.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
        if (text.trim() !== '') lastText.set(session.id, text)
      }
      if (event.type === 'turn/end') {
        app.liveSteps.delete(session.id)
        const summary = lastText.get(session.id)
        lastText.delete(session.id)
        const gate = app.gates.get(session.id)
        app.gates.delete(session.id)
        // Stopped by Hookah only to go on: no report, and its coordinator hears nothing (0173 rows 5, 7).
        const stop = thread.goOn
        if (stop?.turn === event.data.turn) {
          if (event.data.reason?.kind === 'blocked') {
            if (stop.cap !== undefined) app.count(store.data.projects[thread.projectId], 'stepCaps')
            if (gate !== undefined) app.gates.set(session.id, { ...gate, goesOn: true })
            thread.lastStatus = 'working'
            store.save()
            app.catchUp(session.id).then(() => app.alertRunaway(session.id, thread))
            app.goOn(session.id)
            return
          }
          // Its owner stopped it at the same moment.
          delete thread.goOn
          if (stop.cap !== undefined) delete thread.capped
          store.save()
        }
        // Stopped for its tokens: told once, and a turn refused later is the same stop (0173 row 18).
        const stopped = thread.stopped?.turn === event.data.turn ? thread.stopped : undefined
        if (stopped !== undefined) {
          tellStop(session.id, thread, summary)
          return
        }
        const capped = app.stepCapped.get(session.id)
        app.stepCapped.delete(session.id)
        const stepCap = event.data.reason?.kind === 'blocked' && capped?.turn === event.data.turn ? capped.cap : undefined
        // Counted when the turn ends, so a project with no coordinator to report to counts it too (0126 row 10).
        if (stepCap !== undefined) {
          app.count(store.data.projects[thread.projectId], 'stepCaps')
          store.save()
        }
        // A turn the pause gate refused made no call; its messages are held for Resume, so there is nothing to report (0126 row 3).
        if (event.data.reason?.kind === 'blocked' && store.data.projects[thread.projectId]?.pausedAt !== undefined) return
        wake(session.id, thread, { ...event.data, stepCap }, summary, gate?.turn === event.data.turn && gate.result !== undefined ? { ...gate.result, runs: gate.runs } : undefined).catch((error) => {
          ctx.logger?.warn?.(`hookah-projects: report of ${session.id} turn ${event.data.turn} not delivered: ${error?.message ?? error}`)
        })
      }
    })
  }

  /** Stops whose report is on its way. */
  const telling = new WeakSet()
  /** Tell the coordinator of a thread stopped for its tokens, unless a report of its first refused turn has (0173 row 18). */
  function tellStop(sessionId, thread, summary = '') {
    const stop = thread.stopped
    if (telling.has(stop) || (thread.lastReportedTurn ?? 0) >= stop.since) return
    telling.add(stop)
    wake(sessionId, thread, { turn: stop.turn, reason: { kind: 'blocked' }, tokenStop: stop.tokens }, summary).catch((error) => {
      telling.delete(stop)
      ctx.logger?.warn?.(`hookah-projects: the stop of ${sessionId} not reported: ${error?.message ?? error}`)
    })
  }

  /** Report one finished thread turn to its project's coordinator, at most once per turn. */
  async function wake(sessionId, thread, { turn, reason, stepCap, tokenStop }, summary, check) {
    const cut = stepCap !== undefined || tokenStop !== undefined
    const project = store.data.projects[thread.projectId]
    // A thread mid-task reports when it ends a later turn, but only while something runs that starts that turn: a working turn
    // with nothing in flight would wait forever unheard (0141 row 1, superseding 0115 row 10's hold). A turn the step cap
    // stopped reports whatever it last said: only its coordinator's message starts it again (0126 row 10).
    const said = reportStatus(summary)
    const held = !cut && (said === 'working' || said === 'unknown') && inFlight(sessionId) > 0
    // A round ends at its turn's first end that is not held: a clean done finishes it and wakes nobody; any other end hands the
    // thread to its coordinator with its report, as any thread's (0105 p2#10).
    const round = thread.pr?.round !== undefined && !cut && said === 'done' && check?.status !== 'failed'
    if (thread.pr?.round !== undefined && !round && !held) {
      delete thread.pr.round
      store.save()
    }
    // DSH's archived-session gate would block a follow-up to an archived coordinator without a sound.
    const archived = project?.coordinatorSessionId !== undefined && app.archivedIds().has(project.coordinatorSessionId)
    if (!round && (project?.coordinatorSessionId === undefined || archived)) {
      if (project !== undefined && !app.skipLogged.has(project.id)) {
        app.skipLogged.add(project.id)
        ctx.logger?.info?.(`hookah-projects: ${project.id} ${archived ? 'has an archived coordinator' : 'has no coordinator'}; thread reports are skipped`)
      }
      // Skipped, yet the panel still shows what it said (0128 p1#7).
      thread.lastStatus = cut ? 'working' : reportStatus(summary)
      thread.lastReportAt = Date.now()
      delete thread.capped
      delete thread.full
      store.save()
      return
    }
    if (turn <= (thread.lastReportedTurn ?? 0)) return
    if (held) {
      // Held, so not reported: what it spent so far may be a runaway (0119 row 8). It works on, whatever it said before (0128 p1#7).
      thread.lastStatus = 'working'
      // A reload that kills what it waits on leaves this turn the last: start resumes it (0141 p1#6).
      thread.heldTurn = turn
      store.save()
      app.catchUp(sessionId).then(() => app.alertRunaway(sessionId, thread))
      return
    }
    const chain = app.chainOf(thread)
    // Before the usage read and the checks below, which hold only for what has not changed since.
    const change = await changeOf(sessionId, thread, chain.at(-1).baseCommit)
    // The usage read is whole: the thread's and its subagents' folds, and any recount, even one begun meanwhile, are done (0106 row 10).
    for (let seen = -1; seen !== app.generation;) {
      seen = app.generation
      const subagents = Object.entries(store.data.usageCursors).filter(([id, cursor]) => cursor.root === sessionId && id !== sessionId)
      await Promise.all([app.catchUp(sessionId), app.recounting, ...subagents.map(([id]) => app.catching.get(id))])
    }
    // A turn the step cap or the limit on tokens stopped is mid-task, whatever its last text said: its Status line came before more calls.
    const status = cut ? 'working' : reportStatus(summary)
    const outside = status === 'done' && thread.contract?.scope?.length > 0 ? await outsideScope(sessionId, thread) : undefined
    // A done report that would owe a review carries the last one when nothing it must see changed (0137 row 4).
    const carrying = !round && thread.contract !== undefined && status === 'done' && check?.status !== 'failed' ? await app.carriedReview(thread) : undefined
    // A review recorded while git listed the files is not the one listed against: a review is owed (p1#8).
    const carried = carrying !== undefined && carrying.review === thread.review ? carrying.line : undefined
    if (turn <= (thread.lastReportedTurn ?? 0)) return
    const used = thread.unreported
    // Read as it is said: the review may come before the report goes out.
    const soFar = () => ({
      usage: chain.map((t) => t.usage), change, turns: chain.slice(1).reduce((sum, t) => sum + (t.lastReportedTurn ?? 0), turn),
      reviews: chain.some((t) => t.review !== undefined && t.reviews === undefined) ? undefined : chain.reduce((sum, t) => sum + (t.reviews ?? 0), 0),
    })
    const say = (reviewLine) => reportText({
      sessionId, projectId: project.id, turn, reason: reason?.kind ?? String(reason), dir: thread.dir, branch: thread.branch, task: thread.title ?? thread.task, check, contract: thread.contract,
      outside, usage: used, prices: store.data.prices, stepCap, tokenStop, reviewLine, soFar: soFar(),
    }, summary, cfg.wakeSummaryChars)
    const text = say(carried)
    // Counted once, when the report is recorded, as a review is owed (0122 rows 8, 16): a re-send never counts again.
    if (!round && status === 'done') {
      app.count(project, 'doneReports')
      if (check?.status === 'passed' && check.runs === 1) app.count(project, 'firstTryPasses')
      if (thread.contract !== undefined) {
        app.count(project, 'criteriaNamed', criteriaNamed(thread.contract.criteria, summary).length)
        app.count(project, 'criteriaTotal', thread.contract.criteria.filter((c) => c.by === undefined).length)
      }
    }
    if (!round && status === 'blocked') app.count(project, 'blocked')
    if (!round && status === 'question') app.count(project, 'questions')
    // Recorded with the turn, so a crash before the coordinator has it leaves the report to send at start (0115 row 12).
    const pending = { turn, id: `projects-report-${sessionId}-${turn}`, text, at: Date.now() }
    thread.lastReportedTurn = turn
    delete thread.heldTurn
    // What it said and when, for the panel's signal and its Needs you list (0128 row 19).
    thread.lastStatus = status
    // A round's done end is not a new done report for done today or the Quality card (0105 p3#9).
    if (!round) thread.lastReportAt = pending.at
    if (!round && thread.contract !== undefined) thread.lastNamed = criteriaNamed(thread.contract.criteria, summary)
    // A done report with a contract and no failed check is owed a review until one is recorded (0122 row 8).
    if (!round && thread.contract !== undefined && status === 'done' && check?.status !== 'failed') {
      if (carried === undefined) thread.reviewOwed = turn
      else {
        // The earlier review stands for this report (0137 row 4).
        thread.review.turn = turn
        app.count(project, 'reviewsCarried')
      }
    }
    // Kept for an escalation's handoff (0120 row 9).
    thread.lastReport = text
    // What this report counted is spent: the next counts from where each of the thread's logs stands now.
    delete thread.unreported
    delete thread.runawayAlerted
    // The next step cap or full context is its first again (0173 rows 6, 7).
    delete thread.capped
    delete thread.full
    for (const cursor of Object.values(store.data.usageCursors)) if (cursor.root === sessionId) cursor.reported = cursor.seq
    if (round) {
      store.save()
      await app.finishRound(sessionId, summary)
      return
    }
    thread.pendingReport = pending
    store.save()
    store.flush()
    delivering.add(pending.id)
    try {
      // The coordinator hears once, with the verdict; a crash meanwhile leaves the report as it is to send at start (0147 row 1).
      if (thread.reviewOwed === turn && project.pausedAt === undefined) {
        const part = await app.runReview(sessionId, thread, project, turn)
        if (part === undefined) return
        // The project may be gone or its coordinator archived by now: skipped, as any report is then (0147 p1#15).
        if (thread.removedAt !== undefined || app.archivedIds().has(project.coordinatorSessionId)) {
          delete thread.pendingReport
          store.save()
          return
        }
        thread.lastReport = pending.text = say(part)
      }
      await deliverReport(project, pending)
    } finally {
      delivering.delete(pending.id)
    }
    if (thread.pendingReport === pending) delete thread.pendingReport
    store.save()
  }

  /** Ids of reports a live wake is sending now: the start-up re-send leaves them alone, so none arrives twice. */
  const delivering = new Set()

  /** What will start a thread's next turn: its running subagents and its DSH background jobs not yet settled (0141 row 1). */
  function inFlight(sessionId) {
    let jobs = 0
    try {
      // list also returns unowned jobs: only the thread's own start its next turn (0141 p1#2). An attached one is a command
      // the turn itself waits for (0172 row 5).
      jobs = ctx.get('jobs')?.list(sessionId)?.filter((job) => job.owner === sessionId && !job.attached && (job.status === 'running' || job.status === 'stopping')).length ?? 0
    } catch {
      jobs = 0
    }
    return runningChildren(sessionId) + jobs
  }
  /** Occupied subagent slots in a live session's tree; 0 when it is not loaded or DSH has no subagents. */
  function runningChildren(sessionId) {
    const agent = ctx.agents.get(sessionId)
    try {
      return agent === undefined ? 0 : ctx.get('subagents')?.capacityOf(agent)?.running ?? 0
    } catch {
      return 0
    }
  }

  /**
   * The files a done thread changed that no scope glob matches (0122 rows 18-19): tracked changes since its base commit
   * and untracked files, through git with fixed arguments and no shell. Undefined, and logged, when the listing fails.
   */
  async function outsideScope(sessionId, thread) {
    try {
      return (await changedFiles(thread)).filter((file) => !matchesAny(file, thread.contract.scope))
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: scope of ${sessionId} not checked: ${error?.message ?? error}`)
    }
  }

  /** How large the task's change is since `base`: lines added and removed, and files. Undefined when git cannot say. */
  async function changeOf(sessionId, thread, base) {
    if (base === undefined) return undefined
    try {
      const { stdout } = await app.git('git', ['-C', thread.worktree, 'diff', '--numstat', '--no-renames', '-z', base], { timeout: 5000 })
      const rows = stdout.split('\0').filter(Boolean).map((row) => row.split('\t'))
      // A binary file has a dash for both.
      const sum = (at) => rows.reduce((total, row) => total + (Number(row[at]) || 0), 0)
      return { added: sum(0), removed: sum(1), files: rows.length }
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: size of the change of ${sessionId} not read: ${error?.message ?? error}`)
    }
  }

  /**
   * Tracked changes since a thread's base commit and its untracked files, through git with fixed arguments and no shell.
   * folders: an untracked folder is one entry ending in '/'; without, each file in it (0134 p1#4).
   */
  async function changedFiles(thread, folders = true, base = thread.baseCommit) {
    if (base === undefined) throw new Error('no base commit')
    const [diff, others] = await Promise.all([
      // NUL-separated, so no path comes quoted; a moved file lists both its paths (0134 p1#6).
      app.git('git', ['-C', thread.worktree, 'diff', '--name-only', '--no-renames', '-z', base], { timeout: 5000 }),
      app.git('git', ['-C', thread.worktree, 'ls-files', '--others', '--exclude-standard', ...(folders ? ['--directory'] : []), '-z'], { timeout: 5000 }),
    ])
    return [...new Set(`${diff.stdout}\0${others.stdout}`.split('\0').filter((file) => file !== ''))]
  }

  /** Whether a glob matches the file; matchesGlob never lets * or ** reach a dot-leading segment, and an area includes them. */
  const matchesAny = (file, globs) => globs.some((glob) => matchesGlob(file, glob) || matchesGlob(file.replace(/(^|\/)\./g, '$1_'), glob))

  /**
   * Hand a message to the coordinator: a running turn takes it at its next step, an idle coordinator starts one (0153
   * row 1). While it rolls over the message queues instead, so that none joins the turn that writes the handoff (row 2).
   */
  function joinTurn(project, agent, message) {
    if (project.rollover === undefined) agent.steer(message)
    else agent.followup(message)
  }

  /** Wake the coordinator with one stored report, under the report's own message id. */
  async function deliverReport(project, report) {
    const resolver = ctx.get('sessionController')
    if (resolver === undefined) throw new Error('the sessionController service is unavailable to wake the coordinator')
    const resolved = await resolver.resolveAgent(project.coordinatorSessionId)
    if (resolved.error !== undefined) throw resolved.error
    joinTurn(project, resolved.agent, userMessage(report.text, 'projects-report', report.id))
  }

  /**
   * Send, once, each report a crash left pending: only when the coordinator's log has no record of its id, so no
   * report arrives twice (0102 row 2, 0115 row 12). The log is read backward and only as far as the report's time.
   */
  async function resendReports() {
    const controller = ctx.get('sessionController')
    for (const thread of Object.values(store.data.threads)) {
      const report = thread.pendingReport
      if (report === undefined || delivering.has(report.id)) continue
      const project = store.data.projects[thread.projectId]
      const hub = project?.coordinatorSessionId
      try {
        if (thread.removedAt === undefined && hub !== undefined && !app.archivedIds().has(hub) && !(await logHas(controller, hub, report))) {
          await deliverReport(project, report)
        }
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: pending report ${report.id} not re-sent: ${error?.message ?? error}`)
      }
      // Sent, found or failed, it is tried once (0115 row 12); a newer report a live wake stored meanwhile stays.
      if (thread.pendingReport === report) delete thread.pendingReport
      store.save()
    }
    store.flush()
  }

  /**
   * Whether a session's stored events hold `report.id`, as a user message or as one queued for it, at or after the
   * report's time. DSH's page records are { type: 'event', event: { seq, time, data } }.
   */
  async function logHas(controller, sessionId, report) {
    const id = JSON.stringify(report.id)
    let beforeSeq
    for (;;) {
      const page = await controller.events({ address: { kind: 'session', sessionId }, maxMessages: 50, ...(beforeSeq === undefined ? {} : { beforeSeq }) }, new AbortController().signal)
      const events = page.records.map((record) => record.event)
      if (events.some((event) => JSON.stringify(event?.data ?? null).includes(id))) return true
      if (!page.hasMore || events.length === 0 || !(events[0].time >= report.at)) return false
      beforeSeq = events[0].seq
    }
  }

  function sendPending() {
    // The resend reads the archived ids before its first await, and needs the registry for them.
    ctx.inject(['sessionController', 'workspaceRegistry'], () => resendReports().catch((error) =>
      ctx.logger?.warn?.(`hookah-projects: pending reports not re-sent: ${error?.message ?? error}`)))
  }

  /** Report a turn that ended without a word of its own; a failure is logged. */
  const reportTurn = (sessionId, thread, turn, summary) => wake(sessionId, thread, turn, summary)
    .catch((error) => ctx.logger?.warn?.(`hookah-projects: report of ${sessionId} turn ${turn.turn} not delivered: ${error?.message ?? error}`))

  Object.assign(app, {
    reportTurn, tellStop, lastText, inFlight, runningChildren, changeOf, changedFiles, matchesAny, joinTurn, watchThreads, sendPending,
  })
}
