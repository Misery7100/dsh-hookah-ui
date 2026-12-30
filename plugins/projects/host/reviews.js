/** The fresh review of a finished thread: the brief, the reviewer, and the record. */
import { mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { REVIEW_BRIEF_TOOL, REVIEW_RECORD_TOOL, STRING_OUTPUT, checkOf } from './common.js'
import { parseReview, reviewBrief, reviewLines, writeAtomic } from './store.js'

export function reviews(app) {
  const { ctx, store } = app

  /** Where a thread's review files are: its brief, and the reviewer's last reply. */
  const reviewFile = (project, sessionId, ending = '.md') => join(app.homeOf(project), 'reviews', `${sessionId}${ending}`)

  /** Write the brief a fresh reviewer reads to its file, so no one copies it (0131 row 3, 0147 row 3); returns the path. */
  async function writeBrief(project, sessionId, thread) {
    if (thread.baseCommit === undefined) throw new Error(`thread ${sessionId} has no base commit; review it from its task`)
    const path = reviewFile(project, sessionId)
    mkdirSync(dirname(path), { recursive: true })
    // Hookah's own passing run on this very commit, so the reviewer does not repeat it (0136 rows 5, 7: the
    // folder's command as it is now, since the record keeps none).
    const command = checkOf(app.projectOf(project.id), thread.dir)
    const head = await app.cleanHead(thread.worktree)
    const ran = thread.check?.passed === true && thread.check.head !== undefined && command !== undefined && head === thread.check.head
      ? { command, head: thread.check.head } : undefined
    // The commit this review sees, when nothing uncommitted rides along (0137 row 1).
    if (head === undefined) delete thread.briefHead
    else thread.briefHead = head
    store.save()
    // A later review reads what changed since the last one first (0137 rows 6, 8); a first review reads it all.
    const last = reviewOwed(thread) && thread.review?.head !== undefined && await app.isAncestor(thread.worktree, thread.review.head) ? thread.review : undefined
    writeAtomic(path, `${reviewBrief(thread, ran, last, app.projectOf(project.id).reviewRules)}\n`)
    return path
  }

  /** The brief a fresh reviewer gets, printed from the stored contract, never the thread's account (0122 row 6). */
  function reviewBriefTool(project) {
    return {
      name: REVIEW_BRIEF_TOOL,
      description: `Write the brief for reviewing a thread of project ${project.name} that reported done to a file, and say how to start the subagent that reviews it.`,
      parameters: { type: 'object', properties: { thread: app.threadParameter }, required: ['thread'], additionalProperties: false },
      output: STRING_OUTPUT,
      async execute(args, exec) {
        const thread = app.projectThread(project, args?.thread)
        if (reviewing.has(args.thread)) throw new Error(underReview(thread))
        const path = await writeBrief(project, args.thread, thread)
        const { provider, model, effort } = app.reviewerModel(project)
        // DSH refuses a model its subagent setting does not allow, so such a model is not named (0131 p0#3).
        const lead = exec?.agent?.model.current() ?? ctx.get('agentDefaultModel')?.currentSelection()
        const allowed = app.subagentModels()
        const refused = model !== '' && allowed !== undefined && !(allowed ?? [`${lead?.provider}/${lead?.model}`]).includes(`${provider}/${model}`)
        const warning = refused ? ` DSH does not let subagents run on the reviewer model ${provider}/${model}, so name no provider or model: DSH's default subagent model reviews this time. Tell the owner to allow it in DSH under Plugins, Subagent.` : ''
        const on = model === '' || refused ? '' : `, with provider "${provider}" and model "${model}"${effort ? ` and reasoning_effort "${effort}"` : ''},`
        return `The brief for ${thread.branch} is in ${path}. Start one fresh read-only subagent (spawn, never fork)${on} with exactly this prompt: Read ${path} and do what it says. Its verdict is recorded when it finishes, with no call. Only if closing the thread then still says that a review is owed, call ${REVIEW_RECORD_TOOL} with thread "${args.thread}" and subagent set to the name you gave it.${warning}`
      },
    }
  }

  /** A session's log entries newest first, a page at a time, until `visit` returns true. */
  async function scanBack(address, visit) {
    const controller = ctx.get('sessionController')
    if (typeof controller?.events !== 'function') throw new Error('the sessionController service is unavailable to read session logs')
    let beforeSeq
    for (;;) {
      const page = await controller.events({ address, maxMessages: 200, ...(beforeSeq === undefined ? {} : { beforeSeq }) }, new AbortController().signal)
      const events = page.records.map((record) => record.event).filter((event) => Number.isFinite(event?.seq))
      for (let i = events.length - 1; i >= 0; i--) if (visit(events[i])) return
      if (!page.hasMore || events.length === 0) return
      beforeSeq = events[0].seq
    }
  }

  /** The newest subagent/catalog entry of the coordinator's log naming `name`, by name or session id. */
  async function catalogEntry(coordinator, name) {
    let entry
    await scanBack({ kind: 'session', sessionId: coordinator }, (event) => {
      if (event.type === 'subagent/catalog' && (event.data?.name === name || event.data?.childId === name)) entry = event.data
      return entry !== undefined
    })
    return entry
  }

  /** A reviewer's reply: the last text before its last turn's end, which must have completed (0131 rows 5-6). */
  async function reviewerReply(project, name) {
    const coordinator = app.projectOf(project.id).coordinatorSessionId
    const entry = coordinator === undefined ? undefined : await catalogEntry(coordinator, name)
    if (entry === undefined) throw new Error(`no subagent ${name} of this coordinator`)
    let end
    let text
    await scanBack({ kind: 'subagent', parentSessionId: coordinator, childSessionId: entry.childId, mode: 'unknown' }, (event) => {
      if (end === undefined) {
        if (event.type === 'turn/end') end = event
        return end !== undefined && end.data?.reason?.kind !== 'completed'
      }
      if (event.type === 'turn/start') return true
      if (event.type !== 'assistant/message') return false
      const found = (event.data?.message?.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('')
      if (found.trim() !== '') text = found
      return text !== undefined
    })
    if (end === undefined) throw new Error(`subagent ${name} has not finished a turn`)
    if (end.data?.reason?.kind !== 'completed') throw new Error(`subagent ${name}'s last turn was stopped (${end.data?.reason?.kind ?? 'unknown'}); start the review again`)
    return text ?? ''
  }

  /** A reviewer's verdict kept on its thread and counted; it ends the review owed (0122 rows 7-8). */
  function keepReview(project, thread, review) {
    const reviewedBefore = thread.review !== undefined
    thread.review = { at: Date.now(), turn: thread.lastReportedTurn ?? 0, ...review, ...(thread.briefHead === undefined ? {} : { head: thread.briefHead }) }
    // One brief's commit for one record: a second record with no new brief keeps no commit (p1#7).
    delete thread.briefHead
    // Counted from its first review on: one reviewed before the count began has none to tell (0173 p2).
    if (thread.reviews !== undefined || !reviewedBefore) thread.reviews = (thread.reviews ?? 0) + 1
    const stored = app.projectOf(project.id)
    app.count(stored, 'reviews')
    app.count(stored, 'broken', review.broken.length)
    app.count(stored, 'unproven', review.unproven.length)
    app.count(stored, 'departures', review.departures)
    store.save()
  }

  /** What a record comes to, as its tool says it. */
  const recordLine = (thread, review) => {
    const parts = [
      review.held.length && `${review.held.length} held`,
      review.broken.length && `${review.broken.length} broken (${review.broken.join(', ')})`,
      review.unproven.length && `${review.unproven.length} unproven`,
      review.departures && `${review.departures} departures`,
    ].filter(Boolean)
    return `review of ${thread.branch} recorded: ${parts.join(', ') || 'no departures'}${review.missing.length ? `; not named: ${review.missing.join(', ')}` : ''}`
  }

  /** Subagents of a coordinator that were given a brief to read: { id: the thread, text: what they last said in this turn }. */
  const reviewers = new Map()
  /** Per thread, the reply recorded without a call: { text, at, line }. */
  const heard = new Map()
  /**
   * Record what a reviewer the coordinator started says, when its turn ends (0131 row 18): neither it nor the coordinator
   * has to call a tool. Heard as it happens, so it is there before the coordinator reads the answer; after a reload in
   * between, or when the reply names no criterion, the review stays owed and the coordinator's tool records it.
   */
  function hearReviewers() {
    ctx.on('session/event', (session, event) => {
      const { origin, parentSession } = session.header ?? {}
      if (origin !== 'subagent' || !['user/message', 'turn/start', 'assistant/message', 'turn/end'].includes(event.type)) return
      const textOf = (content) => (content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('')
      if (event.type === 'user/message') {
        const project = app.coordinatedProject(parentSession), prompt = project === undefined ? '' : textOf(event.data?.content)
        // Hookah's own reviewer reads the same file; its answer goes to runReview.
        const id = prompt === '' ? undefined : Object.keys(store.data.threads).find((id) => store.data.threads[id].projectId === project.id && !reviewing.has(id) && prompt.includes(reviewFile(project, id)))
        if (id !== undefined) reviewers.set(session.id, { id, project })
        return
      }
      const reviewer = reviewers.get(session.id)
      if (reviewer === undefined) return
      if (event.type === 'turn/start') delete reviewer.text
      else if (event.type === 'assistant/message') {
        const text = textOf(event.data?.message?.content)
        if (text.trim() !== '') reviewer.text = text
      } else if (event.data?.reason?.kind === 'completed') {
        reviewers.delete(session.id)
        const { id, project, text } = reviewer, thread = store.data.threads[id]
        if (text === undefined || thread === undefined || thread.removedAt !== undefined || store.data.projects[project.id] === undefined) return
        const review = parseReview(text, thread.contract?.criteria ?? [])
        if (review === undefined) return
        keepReview(project, thread, review)
        heard.set(id, { text, at: thread.review.at, line: recordLine(thread, review) })
      }
    })
  }

  const REVIEW_MS = 45 * 60000
  /**
   * Per thread under review by Hookah: { stop, gone }. stop(part) ends the review with that Review part, or with none
   * sends no report; gone settles once the reviewer has left (0147 row 6).
   */
  const reviewing = new Map()
  /** Per thread, the newest turn it started; DSH starts one right after another when a message waits. */
  const newestTurn = new Map()
  const PUT_OFF = 'Review: put off, the thread started another turn; its next done report brings one.'
  const notRun = (why) => `Review: not run, ${why}.`
  let reviewsOver = false

  function endReviews() {
    ctx.effect(() => () => {
      reviewsOver = true
      for (const { stop } of reviewing.values()) stop(undefined)
    }, 'hookah-projects: reviews')
  }
  const underReview = (thread) => `Hookah is reviewing ${thread.branch}; its report brings the verdict`

  /**
   * Review a thread's done turn, as a subagent of its coordinator that only Hookah hears from (0147 rows 1-3).
   * Returns the report's Review part, or undefined when no report may go out. Never throws.
   */
  async function runReview(sessionId, thread, project, turn) {
    // Unloaded before it began, so nothing was stored for the next start (p1#13).
    if (reviewsOver) return notRun('Hookah was reloaded')
    if ((newestTurn.get(sessionId) ?? turn) > turn) return PUT_OFF
    let stop
    let left
    const stopped = new Promise((resolve) => { stop = (part) => resolve({ part }) })
    const entry = { stop, gone: new Promise((resolve) => { left = resolve }) }
    reviewing.set(sessionId, entry)
    const timer = setTimeout(() => stop(notRun('it took longer than 45 minutes')), REVIEW_MS)
    timer.unref?.()
    // DSH ends the reviewer first when it stops: a report sent then goes into a queue it is about to empty (p1#2).
    const failed = async (part) => {
      const early = await Promise.race([new Promise((resolve) => setTimeout(resolve, 2000)), stopped])
      return early === undefined ? part : early.part
    }
    const cancel = new AbortController()
    let activation
    try {
      const saved = reviewFile(project, sessionId, '.reply.md')
      rmSync(saved, { force: true })
      const subagents = ctx.get('subagents')
      if (typeof subagents?.startActivation !== 'function') return notRun('DSH offers no subagents')
      const path = await writeBrief(project, sessionId, thread)
      const { provider, model, effort } = app.reviewerModel(project)
      // DSH gives a subagent its parent's model unless told; its own default holds only for its tool (p1#5).
      const route = model ? { provider, model, ...(effort ? { reasoningEffort: effort } : {}) } : ctx.get('subagentModelSelection')?.defaultRoute?.()
      const resolved = await ctx.get('sessionController')?.resolveAgent(app.projectOf(project.id).coordinatorSessionId)
      if (resolved?.agent === undefined) throw resolved?.error ?? new Error('the coordinator could not be loaded')
      activation = subagents.startActivation({
        provider: 'spawn', label: `Review of ${thread.branch}`, prompt: [{ type: 'text', text: `Read ${path} and do what it says.` }],
        parent: resolved.agent, delivery: 'caller', signal: cancel.signal, ...(route === undefined ? {} : { agentOptions: route }),
      }).then((started) => {
        // Hookah ends it itself, so the coordinator is never told that a reload stopped it (p1#8).
        const cursor = store.data.usageCursors[started.childId]
        if (cursor !== undefined) cursor.stopNoticed = true
        return started
      })
      const ended = await Promise.race([activation.then((started) => started.result), stopped])
      if ('part' in ended) return ended.part
      activation = undefined
      const reply = ended.output.filter((block) => block.type === 'text').map((block) => block.text).join('')
      const kept = reply.trim() === '' ? '' : `\nFull reply: ${saved}`
      if (kept !== '') writeAtomic(saved, `${reply}\n`)
      if (ended.stopReason !== 'completed') return await failed(`${notRun(`the reviewer ended with ${ended.stopReason}`)}${kept}`)
      const review = parseReview(reply, thread.contract.criteria)
      if (review === undefined) return `${notRun('its reply names no criterion as held, broken or unproven')}${kept}`
      keepReview(project, thread, review)
      return reviewLines(reply, review, thread.contract.criteria, saved)
    } catch (error) {
      return await failed(notRun(error?.message ?? String(error)))
    } finally {
      clearTimeout(timer)
      if (reviewing.get(sessionId) === entry) reviewing.delete(sessionId)
      // Not waited for: the report does not depend on how long a stopped reviewer takes to go.
      if (activation !== undefined) cancel.abort()
      Promise.resolve(activation).then((started) => started?.dispose().catch((error) =>
        ctx.logger?.warn?.(`hookah-projects: the reviewer of ${sessionId} not stopped: ${error?.message ?? error}`)), () => {}).then(left)
    }
  }

  /** The reviewer's reply as the coordinator hands it over, counted per criterion (0122 row 7). */
  function reviewRecordTool(project) {
    return {
      name: REVIEW_RECORD_TOOL,
      description: `Record the reply of the subagent that reviewed a thread of project ${project.name}, as it is.`,
      parameters: {
        type: 'object',
        properties: {
          thread: app.threadParameter,
          subagent: { type: 'string', description: 'The name you gave the reviewer subagent; Hookah reads its reply.' },
          reply: { type: 'string', description: "The reviewer's reply, as it is, when you have no subagent name." },
        },
        required: ['thread'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args) {
        const thread = app.projectThread(project, args?.thread)
        if (reviewing.has(args.thread)) throw new Error(underReview(thread))
        if ((args.reply === undefined) === (args.subagent === undefined)) throw new Error("give the reviewer's reply or its subagent name, not both")
        // Read from the reviewer's own log, so the coordinator never copies it (0131 row 5).
        const reply = args.subagent === undefined ? args.reply : await reviewerReply(project, String(args.subagent))
        // A thread with no contract is reviewed against its task: only departures are counted (0130 row 13).
        // A reply read from the log is never handed back to copy: the review starts again (0131 p1#2).
        const fromLog = args.subagent !== undefined
        if (thread.contract === undefined && (typeof reply !== 'string' || reply.trim() === '')) throw new Error(fromLog ? `subagent ${args.subagent}'s last turn gave no reply; start the review again` : "the reply is empty; pass the reviewer's reply as it is")
        const review = parseReview(typeof reply === 'string' ? reply : '', thread.contract?.criteria ?? [])
        if (review === undefined) throw new Error(fromLog ? `subagent ${args.subagent}'s reply names no criterion as held, broken or unproven; start the review again` : "no line names a criterion as held, broken or unproven; pass the reviewer's reply as it is")
        // Recorded already when the reviewer finished: a second record would lose the commit it saw (0137 row 10).
        const kept = heard.get(args.thread)
        if (kept !== undefined && kept.at === thread.review?.at && !reviewOwed(thread) && kept.text.trim() === reply.trim()) return kept.line
        keepReview(project, thread, review)
        return recordLine(thread, review)
      },
    }
  }

  /**
   * The report line when a done report owes no new review: nothing changed since the commit the last review saw, or only
   * files its list of those that need no second review names (0137 rows 4-5), with the review it stands on. Undefined when a review is owed, or when anything cannot be listed.
   */
  async function carriedReview(thread) {
    const review = thread.review
    const seen = review?.head
    // Only a review that held every criterion stands for a later report; broken or unproven ones are reviewed again (p1#6).
    if (seen === undefined || review.broken?.length || review.unproven?.length || review.missing?.length) return undefined
    if (!await app.isAncestor(thread.worktree, seen)) return undefined
    let files
    try {
      // Each file of a new folder, so a skip glob can match it (0137 p1#5, as 0134 p1#4).
      files = await app.changedFiles(thread, false, seen)
    } catch {
      return undefined
    }
    const sha = seen.slice(0, 7)
    if (files.length === 0) return { review, line: `Review: none owed, nothing changed since the review of ${sha}.` }
    const skip = store.data.projects[thread.projectId]?.reviewSkip?.[thread.dir] ?? []
    if (skip.length === 0 || !files.every((file) => app.matchesAny(file, skip))) return undefined
    const listed = `${files.slice(0, 5).join(', ')}${files.length > 5 ? ` and ${files.length - 5} more` : ''}`
    return { review, line: `Review: none owed, only ${listed} changed since the review of ${sha}, which the project lists as needing no second review.` }
  }

  /** Whether a thread owes a review of a done report: none recorded for that turn or a later one (0122 row 8). */
  function reviewOwed(thread) {
    return thread.reviewOwed !== undefined && (thread.review?.turn ?? 0) < thread.reviewOwed
  }

  Object.assign(app, {
    reviewBriefTool, scanBack, reviewing, newestTurn, PUT_OFF, notRun, runReview, reviewRecordTool, carriedReview, reviewOwed,
    endReviews, hearReviewers,
  })
}
