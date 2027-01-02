/** The fresh review of a finished thread: the brief, the reviewer, and the record. */
import { randomUUID } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { REVIEW_BRIEF_TOOL, REVIEW_RECORD_TOOL, STRING_OUTPUT, checkOf } from './common.js'
import { REVIEWERS, TESTER, listLines, mustOf, numberLines, parseReview, parseSort, readLater, readTests, reviewBrief, reviewLines, sortBrief, sortedLine, testerBrief, withFindings, withoutTests, writeAtomic } from './store.js'

export function reviews(app) {
  const { ctx, store } = app

  /** Where a thread's review files are: its brief and the reviewer's last reply, and with several reviewers each one's of both. */
  const reviewFile = (project, sessionId, ending = '.md') => join(app.homeOf(project), 'reviews', `${sessionId}${ending}`)

  /** Where a thread's tester writes its tests, and nothing else is (0179 row 4). */
  const testsFolder = (project, sessionId) => reviewFile(project, sessionId, '.tests')
  /** That folder when there is one, for who is to run a test in it. */
  const testsOf = (project, sessionId) => (existsSync(testsFolder(project, sessionId)) ? testsFolder(project, sessionId) : undefined)
  /** Removes what an earlier tester wrote. Some tools leave folders nothing can be removed from, as Go does with its packages. */
  function removeTests(folder) {
    const open = (dir) => {
      chmodSync(dir, 0o700)
      for (const entry of readdirSync(dir, { withFileTypes: true })) if (entry.isDirectory()) open(join(dir, entry.name))
    }
    if (existsSync(folder)) open(folder)
    rmSync(folder, { recursive: true, force: true })
  }
  /** The testers at work, by session id: they may write, and only there (0179 row 5). Unknown after a reload, so it is read-only then. */
  const testers = new Set()

  /** Write the brief a fresh reviewer reads to its file, so no one copies it (0131 row 3, 0147 row 3); returns the path. `reviewers`: one brief for each. */
  async function writeBriefs(project, sessionId, thread, reviewers = REVIEWERS.slice(0, 1)) {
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
    // A later review reads what changed since the last one, and answers on what that one left to fix (0137 row 6, 0174 row 16);
    // a first review reads it all (0137 row 8), and so do several after a rewrite (0174 row 17).
    const seen = reviewOwed(thread) && await lastSeen(thread)
    const { review } = thread, last = review === undefined || thread.contract === undefined || reviewers.length > 1 ? undefined
      // One kept before must lines were: what it found is not known here, so the whole change is read again.
      : { ...review, head: review.must === undefined && review.departures > 0 ? undefined : seen || undefined, tests: testsOf(project, sessionId) }
    // What M1 is, however many reviews are recorded before the answer comes.
    if (last === undefined) delete thread.briefMust
    else thread.briefMust = last.must ?? []
    store.save()
    const rules = app.projectOf(project.id).reviewRules
    return reviewers.map(({ focus, tests }, i) => {
      const at = i === 0 ? path : reviewFile(project, sessionId, `.r${i + 1}.md`)
      writeAtomic(at, `${tests ? testerBrief(thread, testsFolder(project, sessionId), rules) : reviewBrief(thread, ran, last, rules, focus)}\n`)
      return at
    })
  }

  /** The commit of a thread's last review, when its branch still has it. */
  const lastSeen = async ({ worktree, review }) => (review?.head !== undefined && await app.isAncestor(worktree, review.head) ? review.head : undefined)

  /**
   * Whether at least half of a thread's change is newer than its last review (0174 row 17).
   * ponytail: a merge of the base branch counts as change too; leave its files out if large merges bring four reviewers for nothing.
   */
  async function rewritten(sessionId, thread) {
    const seen = await lastSeen(thread)
    if (seen === undefined) return false
    const [since, whole] = await Promise.all([seen, thread.baseCommit].map((from) => app.changeOf(sessionId, thread, from)))
    if (since === undefined || whole === undefined) return false
    const lines = ({ added, removed }) => added + removed
    return lines(since) > 0 && lines(since) * 2 >= lines(whole)
  }

  /** A single reviewer's reply, read as its brief asked: { review, rest, plain }, as readLater has them; undefined when it has no verdict (0174 row 16). */
  const readReply = (thread, reply) => {
    const criteria = thread.contract?.criteria ?? []
    if (thread.briefMust !== undefined) return readLater(reply, criteria, thread.briefMust)
    const review = parseReview(reply, criteria)
    return review && { review: thread.contract === undefined ? review : { ...review, must: mustOf(reply, criteria) }, rest: [], plain: reply }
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
        const [path] = await writeBriefs(project, args.thread, thread)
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

  /** A verdict kept on its thread and counted; it ends the review owed (0122 rows 7-8). `rest`: what is not to be sent back, added to the thread's file of it (0174 row 13). */
  function keepReview(project, sessionId, thread, review, rest) {
    const path = reviewFile(project, sessionId, '.minor.md'), before = existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean) : []
    // One found again, or recorded twice, stands there once.
    const all = [...new Set([...before, ...rest.map(sortedLine)])]
    if (all.length > before.length) writeAtomic(path, `${all.join('\n')}\n`)
    const reviewedBefore = thread.review !== undefined
    const minor = review.minor === undefined && all.length === 0 ? undefined : all.filter((line) => line.startsWith('minor')).length
    thread.review = { at: Date.now(), turn: thread.lastReportedTurn ?? 0, ...review, ...(minor === undefined ? {} : { minor }), ...(thread.briefHead === undefined ? {} : { head: thread.briefHead }) }
    // One brief's commit for one record: a second record with no new brief keeps no commit (p1#7).
    delete thread.briefHead
    // Counted from its first review on: one reviewed before the count began has none to tell (0173 p2).
    if (thread.reviews !== undefined || !reviewedBefore) thread.reviews = (thread.reviews ?? 0) + 1
    const stored = app.projectOf(project.id)
    app.count(stored, 'reviews')
    app.count(stored, 'broken', review.broken.length)
    app.count(stored, 'unproven', review.unproven.length)
    app.count(stored, 'departures', review.departures)
    app.count(stored, 'minor', review.minor ?? 0)
    store.save()
  }

  /** What a record comes to, as its tool says it. */
  const recordLine = (project, sessionId, thread, review) => {
    const later = review.minor !== undefined, minorPath = reviewFile(project, sessionId, '.minor.md'), tests = testsOf(project, sessionId)
    const parts = [
      review.held.length && `${review.held.length} held`,
      review.broken.length && `${review.broken.length} broken (${review.broken.join(', ')})`,
      review.unproven.length && `${review.unproven.length} unproven`,
      ...(review.minor === undefined ? [review.departures && `${review.departures} departures`] : [review.must.length && `${review.must.length} must fix`, review.minor && `${review.minor} minor`]),
    ].filter(Boolean)
    return `review of ${thread.branch} recorded: ${parts.join(', ') || 'no departures'}${review.missing.length ? `; not named: ${review.missing.join(', ')}` : ''}${later ? [...review.must, ...(tests !== undefined && review.must.some((line) => withoutTests(line) !== line) ? [`Tests that show it: ${tests}`] : []), ...(existsSync(minorPath) ? [`Minor, not to be sent back: ${minorPath}`] : [])].map((line) => `\n${line}`).join('') : ''}`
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
        // Overtaken by a review of Hookah's own, whose brief and commit the thread has now.
        if (reviewing.has(id)) return
        if (text === undefined || thread === undefined || thread.removedAt !== undefined || store.data.projects[project.id] === undefined) return
        const read = readReply(thread, text)
        if (read === undefined) return
        keepReview(project, id, thread, read.review, read.rest)
        heard.set(id, { text, at: thread.review.at, line: recordLine(project, id, thread, read.review) })
      }
    })
  }

  const REVIEW_MS = 45 * 60000, ALL_MS = 90 * 60000
  /** How long after an error a reviewer is started again, and once more (0174 row 7): a provider's limit passes. */
  const AGAIN_MS = [60000, 5 * 60000]
  /** How long one waits that DSH had no place for. */
  const PLACE_MS = 30000
  /**
   * Per thread under review by Hookah: { stop, gone, running }. stop(part) ends the review with that Review part, or with
   * none sends no report; gone settles once its reviewers have left (0147 row 6); running is how many of them work now.
   */
  const reviewing = new Map()
  /** Per thread, its newest review, until its reviewers have left: they may still write in the folder of the tests. */
  const newestRun = new Map()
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
   * Per project, the places for subagents Hookah's reviewers have, and who waits for one: { used, waiting }. By project, so
   * that a rollover in between counts for the old coordinator and the new one alike.
   */
  const places = new Map()
  let asked = 0
  /** A place for one more subagent of the project's coordinator, the review that began first before the others, always two short of what DSH allows (0174 row 6); returns what gives it back, or nothing when the review ended first. */
  function takePlace(projectId, run) {
    const held = places.get(projectId) ?? { used: 0, waiting: [] }
    places.set(projectId, held)
    const next = () => {
      const most = Math.max(1, (ctx.get('subagents')?.maxActiveSubagents ?? 8) - 2)
      while (held.used < most && held.waiting.length > 0) {
        held.used += 1
        held.waiting.shift().take()
      }
    }
    return new Promise((resolve) => {
      const turn = { began: run.began, take: () => resolve(() => { held.used -= 1; next() }) }
      const later = held.waiting.findIndex((other) => other.began > run.began)
      held.waiting.splice(later === -1 ? held.waiting.length : later, 0, turn)
      run.over.then(() => {
        const at = held.waiting.indexOf(turn)
        if (at !== -1) held.waiting.splice(at, 1)
        resolve(undefined)
      })
      next()
    })
  }
  /** Whether the review ended before `ms` were over. */
  const endsWithin = (run, ms) => new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), ms)
    timer.unref?.()
    run.over.then(() => { clearTimeout(timer); resolve(true) })
  })

  /**
   * Have one fresh subagent of the coordinator, heard by Hookah alone, do what the brief at `path` says (0147 row 2).
   * `folder`: where it starts and may write, for the tester. Returns { reply } or { why, reply?, failed? }; failed: it broke, and DSH may be stopping. Never throws.
   */
  async function ask(run, project, label, path, folder) {
    for (let tries = 0; ;) {
      if (run.why !== undefined) return { why: run.why }
      const free = await takePlace(project.id, run)
      if (free === undefined) return { why: run.why }
      let said, gone
      // Without room in DSH it asks again and keeps its place meanwhile, so no later review gets ahead.
      do said = await askOnce(run, project, label, path, folder, (leaving) => { gone = leaving })
      while (said.full && !await endsWithin(run, PLACE_MS))
      // DSH counts one that was ended until it has left; 10 seconds at most, so that one that never leaves costs no place.
      if (gone === undefined) free()
      else Promise.race([gone, new Promise((resolve) => { setTimeout(resolve, 10_000).unref?.() })]).then(free)
      if (said.full) return { why: run.why }
      const again = said.again ? AGAIN_MS[tries++] : undefined
      if (again === undefined || await endsWithin(run, again)) return said
    }
  }
  async function askOnce(run, project, label, path, folder, leaves) {
    const cancel = new AbortController()
    // Its rights are set as it is made, so its id is known before.
    const own = folder === undefined ? {} : { childId: randomUUID(), cwd: folder }
    let activation, timer, began = false
    try {
      const { provider, model, effort } = app.reviewerModel(project)
      // DSH gives a subagent its parent's model unless told; its own default holds only for its tool (0147 p1#5).
      const route = model ? { provider, model, ...(effort ? { reasoningEffort: effort } : {}) } : ctx.get('subagentModelSelection')?.defaultRoute?.()
      const resolved = await Promise.race([ctx.get('sessionController')?.resolveAgent(app.projectOf(project.id).coordinatorSessionId), run.over])
      if (run.why !== undefined) return { why: run.why }
      if (resolved?.agent === undefined) throw resolved?.error ?? new Error('the coordinator could not be loaded')
      const limit = new Promise((resolve) => { timer = setTimeout(() => resolve({ why: 'it took longer than 45 minutes' }), REVIEW_MS) })
      timer.unref?.()
      run.running += 1
      if (folder !== undefined) testers.add(own.childId)
      activation = ctx.get('subagents').startActivation({
        provider: 'spawn', label, prompt: [{ type: 'text', text: `Read ${path} and do what it says.` }],
        parent: resolved.agent, delivery: 'caller', signal: cancel.signal, ...own, ...(route === undefined ? {} : { agentOptions: route }),
      }).then((started) => {
        began = true
        // Hookah ends it itself, so the coordinator is never told that a reload stopped it (0147 p1#8).
        const cursor = store.data.usageCursors[started.childId]
        if (cursor !== undefined) cursor.stopNoticed = true
        return started
      })
      const ended = await Promise.race([activation.then((started) => started.result), limit, run.over.then(() => ({ why: run.why }))])
      if ('why' in ended) return ended
      activation = undefined
      const reply = ended.output.filter((block) => block.type === 'text').map((block) => block.text).join('')
      return ended.stopReason === 'completed' ? { reply } : { reply, why: `the reviewer ended with ${ended.stopReason}`, failed: true, again: ended.stopReason === 'error' }
    } catch (error) {
      if (error?.code === 'ACTIVATION_LIMIT_REACHED') return { full: true }
      // One that started and broke is tried again like one that ended with an error; one DSH refused to start is not.
      return { why: error?.message ?? String(error), failed: true, again: began }
    } finally {
      testers.delete(own.childId)
      if (timer !== undefined) {
        clearTimeout(timer)
        run.running -= 1
      }
      // Not waited for: the report does not depend on how long a stopped reviewer takes to go.
      if (activation !== undefined) {
        cancel.abort()
        const gone = activation.then((started) => started.dispose()).catch((error) => {
          if (began) ctx.logger?.warn?.(`hookah-projects: a reviewer of ${project.id} not stopped: ${error?.message ?? error}`)
        })
        run.leaving.push(gone)
        leaves(gone)
      }
    }
  }

  /**
   * Review a thread's done turn, with subagents of its coordinator that only Hookah hears from (0147 rows 1-3): several for
   * a first review or after a rewrite, whose findings become one list, and one for any other (0174 rows 1, 17).
   * Returns the report's Review part, or undefined when no report may go out. Never throws.
   */
  async function runReview(sessionId, thread, project, turn) {
    // Unloaded before it began, so nothing was stored for the next start (p1#13).
    if (reviewsOver) return notRun('Hookah was reloaded')
    if ((newestTurn.get(sessionId) ?? turn) > turn) return PUT_OFF
    let end, left, stopped
    // `why` once it is over: no reviewer starts or is waited for after that. `stopped` when someone stopped it, with what the report says.
    const run = { began: asked++, running: 0, leaving: [], why: undefined, over: new Promise((resolve) => { end = resolve }), gone: new Promise((resolve) => { left = resolve }) }
    const finish = (why) => { run.why ??= why; end() }
    run.stop = (part) => { stopped ??= { part }; finish('it was stopped') }
    const before = newestRun.get(sessionId)
    newestRun.set(sessionId, run)
    run.gone.then(() => { if (newestRun.get(sessionId) === run) newestRun.delete(sessionId) })
    reviewing.set(sessionId, run)
    const timer = setTimeout(() => finish('the review took longer than 90 minutes'), ALL_MS)
    timer.unref?.()
    // DSH ends its subagents first when it stops: a report sent then goes into a queue it is about to empty (p1#2).
    const settled = async (answers) => { if (stopped === undefined && answers.some((a) => a.failed)) await endsWithin(run, 2000) }
    try {
      const file = (ending) => reviewFile(project, sessionId, ending)
      const saved = file('.reply.md'), minorPath = file('.minor.md')
      // The minor findings of an earlier review stay: the owner hears of them when the work is finished (0174 row 15).
      for (const ending of ['.reply.md', '.sort.md', ...[...REVIEWERS, TESTER].flatMap((_, i) => [`.r${i + 1}.md`, `.r${i + 1}.reply.md`])]) rmSync(file(ending), { force: true })
      if (typeof ctx.get('subagents')?.startActivation !== 'function') return notRun('DSH offers no subagents')
      const most = app.valueOf(app.projectOf(project.id), 'reviewers'), tests = app.valueOf(app.projectOf(project.id), 'tester')
      const whole = thread.review === undefined || ((most > 1 || tests) && await rewritten(sessionId, thread))
      const reviewers = [...REVIEWERS.slice(0, whole ? most : 1), ...(whole && tests ? [TESTER] : [])]
      // What the tester of an earlier first review wrote goes; a later review still runs it (0179 row 4). A folder that stays costs the tester, not the review.
      const folder = testsFolder(project, sessionId)
      let noFolder
      if (whole) {
        // The tests the last review's lines name go with the folder, whatever becomes of this review.
        if (thread.review?.must !== undefined) thread.review.must = thread.review.must.map(withoutTests)
        store.save()
        try {
          if (before !== undefined && existsSync(folder)) await Promise.race([before.gone, endsWithin(run, 10_000)])
          removeTests(folder)
          if (tests) mkdirSync(folder, { recursive: true })
        } catch (error) {
          noFolder = `its folder could not be emptied: ${error?.message ?? error}`
        }
      }
      const paths = await writeBriefs(project, sessionId, thread, reviewers)
      const answers = await Promise.all(reviewers.map(({ name, tests }, i) => (tests && noFolder !== undefined ? { why: noFolder }
        : ask(run, project, `Review of ${thread.branch}${i === 0 ? '' : `: ${name}`}`, paths[i], tests ? folder : undefined))))
      await settled(answers)
      if (stopped !== undefined) return stopped.part
      const { criteria } = thread.contract, several = reviewers.length > 1
      const said = answers.map((a) => a.reply?.trim() ? a.reply : '')
      const kept = said.every((reply) => reply === '') ? '' : `\n${several ? 'Full replies' : 'Full reply'}: ${saved}`
      const replies = several ? said.map((reply, i) => `# ${reviewers[i].name}${answers[i].why === undefined ? '' : ` (${answers[i].why})`}\n\n${reply || '(no answer)'}\n`).join('\n') : `${said[0]}\n`
      if (kept !== '') writeAtomic(saved, replies)
      // A reviewer that broke off is not heard: its last words may be half a thought.
      const heardOf = answers.map((a, i) => (a.why === undefined ? said[i] : ''))
      const tested = reviewers.at(-1) === TESTER ? readTests(heardOf.at(-1), criteria) : undefined
      const first = thread.briefMust === undefined
      const read = answers[0].why !== undefined ? undefined : several ? { review: parseReview(said[0], criteria) } : readReply(thread, said[0])
      const review = read?.review
      // After a rewrite, what the last review left to fix is sorted with the rest, so none of it goes without a word (0174 row 17).
      const old = several ? (thread.review?.must ?? []).map((line, i) => ({ id: `R0.${i + 1}`, reviewer: 0, line: line.replace(/^must:? /, '') })) : []
      const lines = several ? [...old, ...numberLines(heardOf.map((reply, i) => (reviewers[i] === TESTER ? { reply: tested.reply, tests: true } : { reply })), criteria)] : []
      if (review === undefined) {
        const others = lines.filter((l) => l.reviewer > 1).map((l) => l.line).join('\n')
        return `${notRun(answers[0].why ?? 'its reply names no criterion as held, broken or unproven')}${others === '' ? '' : `\nThe other reviewers found, not sorted:\n${others.slice(0, 4000)}${lines.some((l) => l.test !== undefined) ? `\nThe tests they name are in: ${folder}` : ''}`}${kept}`
      }
      const keep = (found, rest) => {
        if ((several || !first) && found.must.length > 0) writeAtomic(saved, `# One list\n\n${found.must.join('\n')}\n\n${replies}`)
        keepReview(project, sessionId, thread, found, rest)
        return { review: found, first: read.plain ?? said[0], criteria, asked: reviewers.length, path: saved, minorPath: existsSync(minorPath) ? minorPath : undefined, tests: testsOf(project, sessionId) }
      }
      if (!several) {
        const kept = keep(review, read.rest)
        return first ? reviewLines(said[0], review, criteria, saved) : listLines(kept)
      }
      const sort = async () => ask(run, project, `Review of ${thread.branch}: one list`, writeSorting(thread, lines, reviewers, heardOf, file, folder))
      // A tester's line is not taken on its word, not even the only one: the sorter runs its test (0179 row 8).
      const sorter = lines.length > 1 || old.length > 0 || lines.some((l) => l.test !== undefined) ? await sort().catch((error) => ({ why: error?.message ?? String(error) })) : {}
      await settled([sorter])
      if (stopped !== undefined) return stopped.part
      const list = parseSort(sorter.why === undefined ? sorter.reply : '', lines, criteria), found = withFindings(review, list)
      const missing = reviewers.flatMap(({ name, tests }, i) => {
        const why = tests ? answers[i].why ?? tested.why : undefined
        return heardOf[i] === '' || why !== undefined ? [why === undefined ? name : `${name} (${why})`] : []
      })
      return listLines({ ...keep(found, list.rest), left: list.left, total: lines.length, missing })
    } catch (error) {
      await settled([{ failed: true }])
      return stopped === undefined ? notRun(error?.message ?? String(error)) : stopped.part
    } finally {
      clearTimeout(timer)
      if (reviewing.get(sessionId) === run) reviewing.delete(sessionId)
      Promise.all(run.leaving).then(left)
    }
  }

  /** The sorter's brief, and each reply in a file of its own for it to read (0174 row 10); returns the brief's path. */
  function writeSorting(thread, lines, reviewers, replies, file, tests) {
    const from = reviewers.map(({ name }, i) => {
      if (replies[i] === '') return { name }
      const path = file(`.r${i + 1}.reply.md`)
      writeAtomic(path, `${replies[i]}\n`)
      return { name, path }
    })
    writeAtomic(file('.sort.md'), `${sortBrief(thread, lines, from, tests)}\n`)
    return file('.sort.md')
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
        const read = readReply(thread, typeof reply === 'string' ? reply : '')
        if (read === undefined) throw new Error(fromLog ? `subagent ${args.subagent}'s reply names no criterion as held, broken or unproven; start the review again` : "no line names a criterion as held, broken or unproven; pass the reviewer's reply as it is")
        // Recorded already when the reviewer finished: a second record would lose the commit it saw (0137 row 10).
        const kept = heard.get(args.thread)
        if (kept !== undefined && kept.at === thread.review?.at && !reviewOwed(thread) && kept.text.trim() === reply.trim()) return kept.line
        keepReview(project, args.thread, thread, read.review, read.rest)
        return recordLine(project, args.thread, thread, read.review)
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
    // Only a review that held every criterion and left nothing to fix stands for a later report (p1#6, 0174 row 13).
    if (seen === undefined || review.must?.length || review.broken?.length || review.unproven?.length || review.missing?.length) return undefined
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
    endReviews, hearReviewers, testers,
  })
}
