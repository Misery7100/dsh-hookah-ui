/** Pull requests: opening a thread's own, watching it to its merge, and the waits of a coordinator. */
import { existsSync } from 'node:fs'
import { STRING_OUTPUT, WATCH_TOOL, userMessage } from './common.js'
import { keyOf } from './requests.js'
import { REPLY_PREFIX, prBody, prReplies, prTitle, roundText, unanswered } from './store.js'

export function pulls(app) {
  const { ctx, store } = app

  /** The coordinator's wait on a pull request, kept by Hookah through DSH's forge with no model (0138 row 1). */
  function watchTool(project) {
    return {
      name: WATCH_TOOL,
      description: 'Have Hookah follow one pull request until it merges or closes. It tells you once the checks are done and it has been quiet for 5 minutes, again after each later change, once if it has not settled after 2 hours, and when it merges or closes. One call per pull request is enough. Costs no model calls; end your turn after calling it.',
      parameters: { type: 'object', properties: { url: { type: 'string', description: "The pull request's URL." } }, required: ['url'], additionalProperties: false },
      output: STRING_OUTPUT,
      async execute(args) {
        const forge = ctx.get('forge')
        if (forge === undefined) throw new Error("watching a pull request needs DSH's Change requests & worktrees plugin; ask the owner to turn it on")
        const url = typeof args?.url === 'string' ? args.url.trim() : ''
        if (refOf(forge, url) === undefined) throw new Error(`${url} is not a pull request DSH's forge can read`)
        const stored = app.projectOf(project.id)
        if (stored.prWaits?.[url] !== undefined) return `already watching ${url} until it merges or closes; no new call is needed`
        ;(stored.prWaits ??= {})[url] = { at: Date.now() }
        app.count(stored, 'prWaits')
        store.save()
        waitOn(project.id, url)
        return `watching ${url} until it merges or closes: Hookah tells you once its checks are done and it has been quiet for 5 minutes, again after each later change, and when it merges or closes`
      },
    }
  }

  const PR_URL = /https?:\/\/[^\s'"]+\/pull\/(\d+)/
  /** DSH's forge once it can watch pull requests: its parts are services of their own, which come and go one by one (0172 row 4). */
  function watchable() { return ctx.get('forge:status') === undefined ? undefined : ctx.get('forge') }
  /** Whether a project's resolves open pull requests now: its setting on and DSH's forge there (0105 p1#8). */
  function pullsOn(project) { return project !== undefined && app.valueOf(project, 'pullRequests') && ctx.get('forge') !== undefined }
  /** Watched pull requests by thread: the forge's ref and the watch's disposer. */
  const prWatches = new Map()
  // The coordinator's pull request waits (0138).
  const PR_WAIT_MS = 2 * 3600_000
  /** Running waits by `${projectId} ${url}`: the forge watch's stop, and whether a look is in flight. */
  const waits = new Map()

  /** Push a thread's own branch to origin: never forced, never the default branch (0105 row 1). Returns origin's repository. */
  async function pushBranch(thread) {
    const { branch, worktree } = thread
    if (typeof branch !== 'string' || branch === '' || /^[+-]/.test(branch)) throw new Error(`branch ${branch} cannot be pushed`)
    // Named for gh by origin itself: gh's own pick prefers an upstream remote over origin (0105 p1#10).
    const origin = (await app.quiet('git', ['-C', worktree, 'remote', 'get-url', 'origin'])).stdout.trim()
    const found = ctx.get('forge')?.repositoryFromRemote(origin)
    if (found === undefined) throw new Error(`origin ${origin} is not a repository DSH's forge serves`)
    const repo = `${found.host}/${found.owner}/${found.name}`
    const { stdout } = await app.quiet('gh', ['repo', 'view', repo, '--json', 'defaultBranchRef', '--jq', '.defaultBranchRef.name'], { cwd: worktree })
    if (stdout.trim() === branch) throw new Error(`${branch} is the repository's default branch; Hookah pushes only a thread's own branch`)
    await app.quiet('git', ['-C', worktree, 'push', 'origin', `${branch}:${branch}`])
    return repo
  }

  /** Push a resolved thread's branch and open its pull request, then bind and watch it (0105 rows 5-8, 17). */
  async function openPullRequest(sessionId) {
    const thread = store.data.threads[sessionId]
    const project = store.data.projects[thread.projectId]
    const openedAt = Date.now()
    // Set before the first await, so a second resolve meanwhile opens nothing.
    thread.pr = { state: 'opening', openedAt }
    store.save()
    try {
      const { stdout: ahead } = await app.quiet('git', ['-C', thread.worktree, 'rev-list', '--count', `${thread.baseCommit}..${thread.branch}`])
      if (Number(ahead.trim()) === 0) {
        delete thread.pr
        store.save()
        return 'no commits after its base; no pull request'
      }
      const repo = await pushBranch(thread)
      let url
      try {
        const { stdout } = await app.quiet('gh', ['pr', 'create', `--repo=${repo}`, `--head=${thread.branch}`, `--title=${prTitle(thread.title ?? thread.task)}`, '--body-file', '-'],
          { cwd: thread.worktree, input: prBody(project.name, thread) })
        url = PR_URL.exec(stdout)?.[0]
      } catch (error) {
        // gh names the pull request the branch already has: that one is the thread's (0105 p1#3).
        const said = String(error?.stderr || error?.message)
        url = /already exists/.test(said) ? PR_URL.exec(said)?.[0] : undefined
        if (url === undefined) throw error
      }
      if (url === undefined) throw new Error('gh printed no pull request URL')
      thread.pr = { url, number: Number(PR_URL.exec(url)[1]), state: 'open', rounds: 0, openedAt }
      store.save()
      try {
        const session = (await ctx.get('sessionController')?.resolveAgent(sessionId))?.agent?.session
        const binder = ctx.get('forgeSession')
        if (session === undefined || binder === undefined) throw new Error(binder === undefined ? 'no forgeSession service' : 'its session did not resolve')
        binder.track(session, url)
      } catch (error) {
        ctx.logger?.warn?.(`hookah-projects: pull request ${url} not bound to thread ${sessionId}: ${error?.message ?? error}`)
      }
      watchPullRequest(sessionId)
      return `pull request ${url} opened`
    } catch (error) {
      const reason = String(error?.stderr || error?.message || error).trim().split('\n')[0]
      thread.pr = { state: 'failed', openedAt, error: reason }
      store.save()
      return `pull request not opened: ${reason}`
    }
  }

  /** The owner's retry of a failed opening, or a first opening for a thread resolved before pull requests were on (0105 p1#2). */
  async function retryPullRequest(sessionId) {
    const thread = app.threadOf(sessionId)
    const project = store.data.projects[thread.projectId]
    if (project === undefined || !app.valueOf(project, 'pullRequests')) throw new Error(`project ${thread.projectId} has pull requests off`)
    if (ctx.get('forge') === undefined) throw new Error("pull requests need DSH's Change requests & worktrees plugin")
    if (thread.state !== 'resolved') throw new Error(`thread ${sessionId} is not resolved; resolve it to open its pull request`)
    if (thread.pr?.state === 'opening') throw new Error(`thread ${sessionId}'s pull request is being opened`)
    if (thread.pr?.state === 'open') throw new Error(`thread ${sessionId} already has pull request ${thread.pr.url}`)
    if (thread.pr?.state === 'merged' || thread.pr?.state === 'closed') throw new Error(`thread ${sessionId}'s pull request ${thread.pr.url} is ${thread.pr.state}`)
    return openPullRequest(sessionId)
  }

  /** Watch an open pull request through DSH's forge until it merges or closes (0105 row 8). */
  function watchPullRequest(sessionId) {
    const forge = watchable()
    const url = store.data.threads[sessionId]?.pr?.url
    if (forge === undefined || url === undefined || prWatches.has(sessionId)) return
    const ref = forge.changeRequestFromUrl(url)
    if (ref === undefined) return
    const watch = { ref }
    prWatches.set(sessionId, watch)
    watch.stop = ctx.get('forge:status').watch(ref, (update) => {
      if (update.snapshot === undefined) return
      settlePullRequest(sessionId, update.snapshot.state)
      considerRound(sessionId, update.snapshot).catch((error) => ctx.logger?.warn?.(`hookah-projects: thread ${sessionId}'s pull request round: ${error?.message ?? error}`))
    })
  }

  /** Merged archives the thread, keeping its branch; closed unmerged leaves it resolved (0105 row 13). */
  function settlePullRequest(sessionId, state) {
    const thread = store.data.threads[sessionId]
    if (state === 'open' || thread?.pr?.state !== 'open') return
    // A round in flight stays, so its done end resolves the thread without pushing (0105 p2#10).
    thread.pr = { ...thread.pr, state }
    delete thread.pr.stuck
    store.save()
    prWatches.get(sessionId)?.stop?.()
    prWatches.delete(sessionId)
    if (state === 'merged') {
      archiveMerged(sessionId)
      const project = store.data.projects[thread.projectId]
      if (project?.archivedAt === undefined && project?.dirs.includes(thread.dir)) void app.freshen(thread.dir)
    }
  }

  // Rounds (0105 P2): failed checks, a conflict and unanswered review threads go back to the thread that made the change.
  const QUIET_MS = 5 * 60_000
  /** Threads whose pull request is being looked at for a round, so one poll's look does not overlap the next. */
  const rounding = new Set()
  /** Per thread, what the last look that started no round saw, so a poll with no news reads nothing; a check's result does not move updatedAt. */
  const quietSeen = new Map()
  /** Start a round when the pull request has been quiet for 5 minutes and something calls for one (0105 rows 9, 10, 12). */
  async function considerRound(sessionId, snapshot) {
    const thread = store.data.threads[sessionId]
    const pr = thread?.pr
    const project = store.data.projects[thread?.projectId]
    if (pr?.state !== 'open' || pr.round !== undefined || snapshot.state !== 'open' || rounding.has(sessionId)) return
    // A thread its coordinator reopened is the coordinator's again: only a resolved one is sent a round (0105 p2#8).
    if (thread.state !== 'resolved' || thread.removedAt !== undefined || app.archivedIds().has(sessionId)) return
    if (!pullsOn(project) || project.pausedAt !== undefined || project.archivedAt !== undefined) return
    if (snapshot.checksRollup === 'pending' || ctx.agents.get(sessionId)?.status === 'running') return
    if (Date.now() - Date.parse(snapshot.updatedAt) < QUIET_MS) return
    const seen = `${snapshot.updatedAt} ${snapshot.headSha} ${snapshot.checksRollup} ${snapshot.mergeability} ${snapshot.unresolvedThreads}`
    if (quietSeen.get(sessionId) === seen) return
    const forge = watchable()
    const ref = prWatches.get(sessionId)?.ref
    if (forge === undefined || ref === undefined) return
    rounding.add(sessionId)
    try {
      const failed = snapshot.checksRollup === 'failure'
      const conflict = snapshot.mergeability === 'conflicting'
      let threads = []
      if (snapshot.unresolvedThreads > 0) {
        const review = await ctx.get('forge:review').read(ref, snapshot.headSha, AbortSignal.timeout(60_000))
        if (review.threads === undefined) throw new Error(`review threads not read: ${review.message ?? review.code}`)
        threads = review.threads.filter(unanswered)
      }
      if (!failed && !conflict && threads.length === 0) {
        quietSeen.set(sessionId, seen)
        if (pr.stuck !== undefined) {
          delete pr.stuck
          store.save()
        }
        return
      }
      if ((pr.rounds ?? 0) >= (pr.limit ?? 3)) {
        quietSeen.set(sessionId, seen)
        const stuck = failed ? 'checks' : conflict ? 'conflict' : 'review'
        if (pr.stuck !== stuck) {
          pr.stuck = stuck
          store.save()
        }
        return
      }
      const failing = (c) => c.state === 'failure' || c.state === 'cancelled'
      let checks = failed ? snapshot.checks.filter(failing) : []
      if (failed && (checks.length === 0 || snapshot.checksTruncated)) {
        const full = await ctx.get('forge:status').fetchChecks(ref, AbortSignal.timeout(60_000))
        if (full.checks !== undefined) checks = full.checks.filter(failing)
      }
      // A failed rollup with no check to name still says where to look (0105 p2#11).
      if (failed && checks.length === 0) checks = [{ name: 'checks', workflow: null, state: 'failure', url: `${pr.url}/checks` }]
      if (conflict) await app.quiet('git', ['-C', thread.worktree, 'fetch', 'origin', snapshot.baseBranch])
      // Looked again after the awaits: a merge, a pause or a reopen meanwhile sends nothing.
      if (thread.pr !== pr || pr.state !== 'open' || pr.round !== undefined || thread.state !== 'resolved' || project.pausedAt !== undefined) return
      const k = (pr.rounds ?? 0) + 1
      const ids = {}
      const listed = threads.map((t, i) => {
        ids[`R${i + 1}`] = t.id
        return {
          rid: `R${i + 1}`, path: t.path, line: (t.current ?? t.original)?.startLine,
          comments: t.comments.filter((c) => !c.pending).map((c) => ({ author: c.author?.login ?? 'ghost', body: c.body })),
        }
      })
      pr.rounds = k
      pr.round = { k, threads: ids, at: Date.now() }
      delete pr.stuck
      store.save()
      store.flush()
      const text = roundText({ url: pr.url, round: k, limit: pr.limit ?? 3, checks, base: conflict ? snapshot.baseBranch : undefined, threads: listed })
      try {
        await app.followupThread(sessionId, project, text, 'projects-pr-feedback')
      } catch (error) {
        pr.rounds = k - 1
        delete pr.round
        store.save()
        throw error
      }
    } finally {
      rounding.delete(sessionId)
    }
  }

  /** A done round: push the fixes, answer each review thread it named, and hand the thread back resolved (0105 row 11). */
  async function finishRound(sessionId, summary) {
    const thread = store.data.threads[sessionId]
    const pr = thread.pr
    const round = pr.round
    delete pr.round
    thread.state = 'resolved'
    thread.resolvedAt = Date.now()
    store.save()
    // Merged or closed mid-round: nothing to push to (0105 p2#10).
    if (pr.state !== 'open') return
    try {
      await pushBranch(thread)
      const forge = ctx.get('forge')
      const ref = prWatches.get(sessionId)?.ref ?? forge?.changeRequestFromUrl(pr.url)
      const head = (await app.quiet('git', ['-C', thread.worktree, 'rev-parse', thread.branch])).stdout.trim()
      for (const [rid, text] of prReplies(summary)) {
        const id = round.threads[rid]
        if (id === undefined || forge === undefined || ref === undefined) continue
        // Not posted is not lost: the review thread stays unanswered, so the next round lists it again.
        const posted = await ctx.get('forge:review').write(ref, { headSha: head, kind: 'reply', thread: id, body: `${REPLY_PREFIX}${thread.branch}): ${text}`, pending: false }, AbortSignal.timeout(60_000))
        if (!posted.ok) ctx.logger?.warn?.(`hookah-projects: reply to ${id} on ${pr.url} not posted: ${posted.message}`)
      }
      delete pr.error
    } catch (error) {
      pr.error = String(error?.stderr || error?.message || error).trim().split('\n')[0]
    }
    store.save()
  }

  /** The owner's Fix again: one more round for a pull request whose rounds ran out (0105 row 12). */
  function fixAgain(sessionId) {
    const pr = app.threadOf(sessionId).pr
    if (pr?.state !== 'open') throw new Error(`thread ${sessionId} has no open pull request`)
    if (pr.stuck === undefined) throw new Error(`thread ${sessionId}'s pull request has rounds left`)
    pr.limit = (pr.rounds ?? 0) + 1
    delete pr.stuck
    quietSeen.delete(sessionId)
    store.save()
    return `thread ${sessionId}'s pull request gets one more round`
  }

  /** Archive a thread whose pull request merged, trying again each minute while DSH refuses (0105 p1#5). */
  const archiveRetries = new Map()
  function archiveMerged(sessionId) {
    clearTimeout(archiveRetries.get(sessionId))
    archiveRetries.delete(sessionId)
    app.archiveThread(sessionId, false, 'it is tried again in a minute').then(
      (text) => ctx.logger?.info?.(`hookah-projects: pull request merged; ${text}`),
      (error) => {
        ctx.logger?.warn?.(`hookah-projects: thread ${sessionId} not archived after its pull request merged: ${error?.message ?? error}`)
        if (store.data.threads[sessionId]?.pr?.state !== 'merged') return
        const timer = setTimeout(() => archiveMerged(sessionId), 60_000)
        timer.unref?.()
        archiveRetries.set(sessionId, timer)
      })
  }

  /** A thread's pr with the forge's latest checks, review and mergeability while it is watched (0105 P1). */
  function prState(sessionId, pr) {
    const watch = prWatches.get(sessionId)
    const snapshot = watch === undefined ? undefined : ctx.get('forge:status')?.latest(watch.ref)?.snapshot
    return snapshot === undefined ? pr : {
      ...pr, checks: snapshot.checksRollup, review: snapshot.reviewDecision, mergeability: snapshot.mergeability,
      mergeReady: snapshot.mergeReady, unresolved: snapshot.unresolvedThreads,
    }
  }
  /**
   * By thread, the open pull request its project watches for the coordinator, as a `pr` of the page. One that was opened by
   * the coordinator's word is not on the thread's record, and a branch may be pushed under another name, so dsh's list of
   * the thread's requests says whose it is. Of several threads that worked on it the newest has it.
   */
  function watchedPulls(project) {
    const forge = watchable(), of = {}
    for (const [url, { branch }] of Object.entries(project.prWaits ?? {})) {
      const ref = forge && refOf(forge, url)
      if (ref === undefined) continue
      const from = Object.values(project.requests?.urls ?? {}).find((one) => keyOf(one.url) === keyOf(url))?.from ?? []
      const [last] = Object.entries(store.data.threads)
        .filter(([id, t]) => t.projectId === project.id && t.removedAt === undefined && (from.includes(id) || (branch !== undefined && t.branch === branch)))
        .sort(([, a], [, b]) => b.createdAt - a.createdAt)
      if (last !== undefined) of[last[0]] = { state: 'open', watched: true, url, number: ref.number, review: ctx.get('forge:status').latest(ref)?.snapshot?.reviewDecision }
    }
    return of
  }
  /** Start every watch that is not running: open pull requests (0105 row 8) and the coordinators' waits (0138 row 5). */
  function watchStored() {
    for (const [sessionId, thread] of Object.entries(store.data.threads)) if (thread.pr?.state === 'open') watchPullRequest(sessionId)
    for (const [id, project] of Object.entries(store.data.projects)) for (const url of Object.keys(project.prWaits ?? {})) waitOn(id, url)
  }
  function stopWatches() {
    for (const watch of prWatches.values()) watch.stop?.()
    prWatches.clear()
    for (const wait of waits.values()) wait.end()
  }

  function watchPulls() {
    // An opening a restart cut short is a failure the owner can retry (0105 p1#6); a round it cut short is dropped and its
    // thread resolved, so the next poll starts the next round (0105 p2#10).
    for (const thread of Object.values(store.data.threads)) {
      if (thread.pr?.state === 'opening') {
        thread.pr = { ...thread.pr, state: 'failed', error: 'DSH restarted while it was being opened' }
        store.save()
      }
      if (thread.pr?.round !== undefined) {
        delete thread.pr.round
        thread.state = 'resolved'
        thread.resolvedAt = Date.now()
        store.save()
      }
    }
    ctx.effect(() => {
      const timer = setInterval(() => { for (const wait of waits.values()) if (wait.next !== undefined) void wait.look(wait.next) }, 60000)
      timer.unref?.()
      return () => clearInterval(timer)
    }, 'hookah-projects: pull request reports tried again')
    ctx.effect(() => () => {
      stopWatches()
      for (const timer of archiveRetries.values()) clearTimeout(timer)
      archiveRetries.clear()
    }, 'hookah-projects: pull request watches')
    // A merge whose archive DSH refused before a stop is archived at the next start (0105 p1#5).
    ctx.inject(['workspaceRegistry'], () => {
      const archived = app.archivedIds()
      for (const [sessionId, thread] of Object.entries(store.data.threads)) {
        if (thread.pr?.state === 'merged' && thread.removedAt === undefined && !archived.has(sessionId)) archiveMerged(sessionId)
      }
    })
    // Watched again once the forge is there; watches of a forge that went away went with it.
    ctx.inject(['forge', 'forge:status', 'forge:review'], () => {
      stopWatches()
      watchStored()
    })
    // At a DSH start the forge comes before the provider that reads its URLs (0142 p1#6).
    ctx.on('forge/providers-changed', watchStored)
  }

  // Pull request waits (0138): each is followed until its pull request merges or closes, and the coordinator hears of every
  // settled change on the way, never the same state twice (0142).
  /** The forge's ref for a pull request URL, or undefined when it cannot read one. */
  function refOf(forge, url) {
    try {
      return url === '' ? undefined : forge.changeRequestFromUrl(url)
    } catch {
      return undefined
    }
  }
  /** Follow one stored wait through forge.watch; no model runs while it waits (0138 rows 2, 5). */
  function waitOn(projectId, url) {
    const forge = watchable()
    const key = `${projectId} ${url}`
    if (forge === undefined || waits.has(key)) return
    const ref = refOf(forge, url)
    // No provider reads it yet, or no longer: kept for the next one (0142 p1#6).
    if (ref === undefined) return
    const wait = { busy: false, done: false }
    waits.set(key, wait)
    wait.end = () => {
      wait.done = true
      wait.stop?.()
      waits.delete(key)
    }
    // One look at a time. DSH polls a merged pull request no more, so no snapshot is skipped: the newest waits for the look
    // that runs, and one that failed is kept for the minute's check when no poll will bring it again (0142 p1#3).
    wait.look = async (snapshot) => {
      wait.next = snapshot
      if (wait.busy) return
      wait.busy = true
      try {
        while (wait.next !== undefined && !wait.done) {
          snapshot = wait.next
          wait.next = undefined
          await lookAtWait(projectId, url, ref, snapshot, wait)
        }
      } catch (error) {
        if (snapshot.state !== 'open') wait.next ??= snapshot
        ctx.logger?.warn?.(`hookah-projects: pull request ${url} not reported to the coordinator, tried again at the next poll: ${error?.message ?? error}`)
      } finally {
        wait.busy = false
      }
    }
    const see = (update) => { if (update?.snapshot !== undefined && !wait.done) void wait.look(update.snapshot) }
    wait.stop = ctx.get('forge:status').watch(ref, see)
    // What another watcher already saw: DSH does not poll a merged pull request for a new one (0142 p1#8).
    see(ctx.get('forge:status').latest(ref))
    // A watch that reported from inside forge.watch stops now that its stop is known.
    if (wait.done) wait.stop?.()
  }
  function dropWait(projectId, url) {
    const project = store.data.projects[projectId]
    if (project?.prWaits?.[url] === undefined) return
    delete project.prWaits[url]
    if (Object.keys(project.prWaits).length === 0) delete project.prWaits
    store.save()
  }
  /** What a report tells of a pull request: only a change from `told` is news. While the host computes mergeability, the conflict told of the same commit stands (0142 p1#9). */
  const stateOf = (s, told) => [s.headSha, s.checksRollup, s.unresolvedThreads, s.reviewDecision,
    s.mergeability === 'unknown' ? (told?.startsWith(`${s.headSha} `) ?? false) && told.endsWith(' true') : s.mergeability === 'conflicting'].join(' ')
  /** The end of a merge's or close's report: the project's thread whose branch it was, or the one its work was escalated to, unless it is gone or archived (0142 row 5, 0156 row 3). */
  function threadOfBranch(projectId, branch, then) {
    const archived = app.archivedIds()
    let id
    for (let [next, t] of Object.entries(store.data.threads).filter(([, t]) => t.projectId === projectId && branch !== undefined && t.branch === branch)) {
      for (; t !== undefined; next = t.escalatedTo, t = store.data.threads[next]) if (t.removedAt === undefined && !archived.has(next)) id = next
    }
    return id === undefined ? '' : ` Its thread is ${store.data.threads[id].branch} (${id})${then}`
  }
  /** Whether Hookah sends this pull request's rounds to its thread itself (0105 row 9), so no one else has to (0154 p1#2). */
  const ownRounds = (project, url) => pullsOn(project) && Object.values(store.data.threads).some((t) => t.projectId === project.id && t.pr?.url === url)
  /** Whether a pull request has something its thread can settle, as in 0105 row 9 (0154 row 1). */
  const toFix = (s) => s.checksRollup === 'failure' || s.mergeability === 'conflicting' || (s.unresolvedThreads ?? 0) > 0
  /** Whether a pull request waits for nothing but its merge (0150 row 3). */
  const onlyMergeLeft = (s) => s.checksRollup === 'success' && (s.unresolvedThreads ?? 0) === 0 && s.mergeability !== 'conflicting' && s.reviewDecision !== 'changes_requested' && s.draft !== true
  /** Whether a thread will still speak up: it is starting, works, waits on what it started, or its last turn is unreported (0150 p1#2). */
  const busy = (id, t) => t.worktree === undefined || ctx.agents.get(id)?.status === 'running' || app.inFlight(id) > 0 || app.reviewing.has(id) || (app.newestTurn.get(id) ?? 0) > (t.lastReportedTurn ?? 0)
  /** Whether no thread of a project is busy and none is queued; a paused project is not idle, it is held. */
  function idle(project) {
    const archived = app.archivedIds()
    return project.pausedAt === undefined && !Object.values(store.data.queued ?? {}).some((entry) => entry.projectId === project.id)
      && !Object.entries(store.data.threads).some(([id, t]) => t.projectId === project.id && t.removedAt === undefined && !archived.has(id) && busy(id, t))
  }
  /** Look at one snapshot of a wait: report a merge, a close, a newly settled state or 2 hours unsettled (0138 row 2, 0142 rows 1-3). */
  async function lookAtWait(projectId, url, ref, snapshot, wait) {
    const project = store.data.projects[projectId]
    const entry = project?.prWaits?.[url]
    if (entry === undefined) return wait.end()
    // No one to tell: an archived project, no coordinator, or one archived in DSH, which drops what it is sent (0138 row 4, p1#5).
    const nobody = () => project.archivedAt !== undefined || project.coordinatorSessionId === undefined || app.archivedIds().has(project.coordinatorSessionId)
    if (nobody()) {
      dropWait(projectId, url)
      return wait.end()
    }
    const over = snapshot.state !== 'open'
    // Whose files it holds until it merges, for the next thread's start (0150 row 1).
    if (snapshot.headBranch !== undefined && entry.branch !== snapshot.headBranch) {
      entry.branch = snapshot.headBranch
      store.save()
    }
    const settled = snapshot.checksRollup !== 'pending' && Date.now() - Date.parse(snapshot.updatedAt) >= QUIET_MS
    // The 2 hours run only while it is not settled, so a commit pushed the next day starts its own (0142 row 3).
    if (!over && settled === (entry.since !== undefined)) {
      if (settled) delete entry.since
      else entry.since = entry.told === undefined ? entry.at : Date.now()
      store.save()
    }
    const state = stateOf(snapshot, entry.told)
    const why = snapshot.state === 'merged' ? 'was merged'
      : over ? 'was closed'
      : entry.told === state ? undefined
      : settled ? 'has settled'
      : entry.told !== '' && Date.now() - entry.since >= PR_WAIT_MS ? 'has not settled after 2 hours'
      : undefined
    if (why === undefined) return
    let failed = ''
    if (snapshot.checksRollup === 'failure') {
      const failing = (c) => c.state === 'failure' || c.state === 'cancelled'
      let checks = (snapshot.checks ?? []).filter(failing)
      if (checks.length === 0 || snapshot.checksTruncated) {
        // A forge that cannot list them leaves the snapshot's names, rather than holding the report (p1#3).
        const full = await ctx.get('forge:status')?.fetchChecks(ref, AbortSignal.timeout(60_000)).catch(() => undefined)
        if (full?.checks !== undefined) checks = full.checks.filter(failing)
      }
      const names = checks.map((c) => c.name)
      // A failure with no check to name says only 'failure' (0138 p1#7).
      if (names.length > 0) failed = ` (failed: ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` and ${names.length - 5} more` : ''})`
    }
    const head = (snapshot.headSha ?? '').slice(0, 7)
    // The merged work reaches every folder of the project before the coordinator hears of it (0146 row 4).
    const folders = snapshot.state === 'merged' ? await Promise.all(project.dirs.map((dir) => app.freshen(dir))) : []
    const text = `Pull request #${ref.number} (${url}) ${why}: checks ${snapshot.checksRollup}${failed}, ${snapshot.unresolvedThreads ?? 0} unresolved review threads, review ${snapshot.reviewDecision}, ${snapshot.mergeability}, head ${head}.`
      + (over ? threadOfBranch(projectId, snapshot.headBranch, snapshot.state === 'merged' ? '. Archive it once nothing more is asked of it.' : '.') : ' Still watching: you hear of its next change once it settles, and when it merges or closes.')
      + folders.map(({ line }) => (line === undefined ? '' : ` ${line}`)).join('')
      + (settled && !over && onlyMergeLeft(snapshot) && idle(project)
        ? ' No thread is running. When an item is ready that shares no files with this pull request, start it now; otherwise tell the owner what waits for the merge.' : '')
      + (settled && !over && toFix(snapshot) && !ownRounds(project, url) ? threadOfBranch(projectId, snapshot.headBranch, ': pass this on to it now, unsorted, unless you have a reason to hold it.') : '')
    // Looked again after the await: a wait dropped or reported meanwhile sends nothing, and the coordinator is the current one.
    if (wait.done) return
    if (project.prWaits?.[url] !== entry) return wait.end()
    if (nobody()) {
      dropWait(projectId, url)
      return wait.end()
    }
    const resolved = await ctx.get('sessionController')?.resolveAgent(project.coordinatorSessionId)
    if (resolved?.agent === undefined) throw resolved?.error ?? new Error('it could not be resolved')
    app.joinTurn(project, resolved.agent, userMessage(text, 'projects-pr-wait'))
    // An ended wait's store is an old copy: writing it could undo the next instance's (0142 p1#7).
    if (wait.done) return
    if (over) {
      dropWait(projectId, url)
      return wait.end()
    }
    // '' after a late report: told once until a settled state is, and the next settled state always is (0142 p1#4).
    entry.told = settled ? state : ''
    store.save()
  }

  /** What DSH's archive cleanup did with the thread's worktree, waiting up to 10 s for it to settle. */
  async function cleanupReport(sessionId, thread) {
    const worktrees = ctx.get('worktrees')
    let cleanup = await worktrees?.cleanupOf(sessionId, null) ?? null
    if (cleanup?.status === 'scheduled') {
      let timer
      const timeout = new Promise((resolve) => { timer = setTimeout(resolve, 10_000, 'timeout') })
      cleanup = await Promise.race([worktrees.cleanupOf(sessionId, cleanup.revision), timeout]).finally(() => clearTimeout(timer))
      if (cleanup === 'timeout') return 'worktree cleanup still running'
    }
    // With retainOnArchive on, or without archive cleanup, DSH registers no attempt and keeps every checkout.
    if (cleanup === null) {
      return existsSync(thread.worktree) ? `worktree kept at ${thread.worktree}; DSH did not try to remove it (retainOnArchive is on, or archive cleanup is unavailable)` : 'no worktree to reclaim'
    }
    if (cleanup.status === 'removed') return 'worktree removed'
    if (cleanup.status === 'failed') return `worktree cleanup failed; branch ${thread.branch} kept`
    let why
    try {
      const { stdout } = await app.git('git', ['-C', thread.worktree, 'status', '--porcelain'], { timeout: 5000 })
      why = stdout.trim() === '' ? 'it has no uncommitted changes; DSH kept it for another reason, such as another session using it or a locked worktree' : 'it has uncommitted changes'
    } catch {
      why = 'its status could not be read'
    }
    return `worktree kept at ${thread.worktree}; ${why}`
  }

  Object.assign(app, {
    watchTool, pullsOn, openPullRequest, retryPullRequest, finishRound, fixAgain, prState, watchedPulls, cleanupReport, watchPulls,
  })
}
