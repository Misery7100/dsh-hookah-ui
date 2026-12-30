// What a thread, a pull request and a project owe the owner, as the rows say it (0128 rows 6-12, 0105 p3). No drawing here.
import { fill, plural } from './words.js'

// The Needs you states in their order, then In progress (0162 row 1, 0105 p3#2).
export const NEEDS = ['asksYou', 'stopped', 'readyToMerge', 'ciFailed', 'mergeConflict', 'reviewNotSettled', 'prFailed', 'notCloned', 'checkFailed', 'reviewOwed', 'asks', 'blocked', 'ruleProposed', 'paused']

// What a thread reports goes to its project's coordinator: these are the owner's only while there is none.
const REPORTED = ['checkFailed', 'reviewOwed', 'asks', 'blocked']

export const PROGRESS = ['working', 'fixing', 'prOpening', 'checksRunning', 'awaitingReview', ...REPORTED, 'idle', 'queued']

export const HISTORY = ['resolved', 'archived', 'merged', 'prClosed']

/** A thread at rest that said it is done. */
export const saidDone = ({ state, thread }) => state === 'idle' && thread?.lastStatus === 'done'

/** A state in words; `theirs` when it is the coordinator's turn. */
export const stateLabel = ({ state, theirs, kind, thread }, t) => t(saidDone({ state, thread }) ? 'stateDone' : state === 'awaitingReview' && thread?.pr?.review === 'approved' ? 'reviewApproved' : state === 'asksYou' && kind === 'coordinator' ? 'stateCoordinatorAsks' : `state${state[0].toUpperCase()}${state.slice(1)}${theirs ? 'Theirs' : ''}`)

export const STUCK = { checks: 'ciFailed', conflict: 'mergeConflict', review: 'reviewNotSettled' }

export const roundsLeft = (pr) => (pr.rounds ?? 0) < (pr.limit ?? 3)

/** The state a thread's pull request gives its row; a round is shown due only while one can come (0105 p3#2, p3#3, p3#6). */
export const pullState = (pr, pulls) => (pr.state === 'merged' ? 'merged' : pr.state === 'closed' ? 'prClosed' : pr.state === 'failed' ? 'prFailed'
  : pr.state === 'opening' ? 'prOpening'
  : pr.stuck !== undefined ? STUCK[pr.stuck]
  : pr.round !== undefined ? 'fixing'
  : pr.checks === 'failure' || pr.mergeability === 'conflicting' ? (pulls && roundsLeft(pr) ? 'fixing' : pr.checks === 'failure' ? 'ciFailed' : 'mergeConflict')
  : pr.checks === 'pending' ? 'checksRunning'
  : pr.mergeReady === true ? 'readyToMerge' : 'awaitingReview')

/** Whether a closed thread's row takes its pull request's state: an archived one only once it merged or closed (0105 p3#6). */
export const pullShown = (thread, project) => thread.pr !== undefined && (thread.state === 'archived' ? ['merged', 'closed'].includes(thread.pr.state)
  : thread.state === 'resolved' && (thread.pr.state !== 'failed' || project?.pullRequests === true))

/** A thread's state on the views: closed, working, or what it owes the owner, in Needs you order. */
export const threadState = (thread, project) => (pullShown(thread, project) ? pullState(thread.pr, project?.pullRequests === true)
  : thread.state === 'archived' || thread.state === 'resolved' ? thread.state
  // It has used its tokens, and only the owner lets it go on (0173 row 20).
  : thread.stopped !== undefined ? 'stopped'
  // A round's turns are the pull request's, unless the thread asks or is blocked (0105 p3#2).
  : thread.pr?.round !== undefined && thread.lastStatus !== 'question' && thread.lastStatus !== 'blocked' ? 'fixing'
  : thread.state === 'working' ? 'working'
  : thread.reviewOwed ? 'reviewOwed'
  // A failed check counts until a newer report (a question, say) supersedes it.
  : thread.check?.passed === false && thread.check.at >= (thread.lastReportAt ?? 0) ? 'checkFailed'
  : thread.lastStatus === 'question' ? 'asks'
  : thread.lastStatus === 'blocked' ? 'blocked'
  // At rest, with a pull request the coordinator had it open.
  : thread.pr?.watched === true ? 'awaitingReview' : 'idle')

export const ago = (at, now, t) => {
  const minutes = Math.floor((now - at) / 60000)
  return minutes < 1 ? t('agoNow') : minutes < 60 ? fill(t('agoMin'), { n: minutes })
    : minutes < 1440 ? fill(t('agoHour'), { n: Math.floor(minutes / 60) }) : fill(t('agoDay'), { n: Math.floor(minutes / 1440) })
}

// Local time, as the charts' days are (0128 p2#5).
export const clock = (at) => { const d = new Date(at); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

export const money = (n) => (n > 0 && n < 0.01 ? '<$0.01' : `$${n.toFixed(2)}`)

export const thousands = (n) => n < 1000 ? String(n) : `${(n / 1000).toFixed(1).replace('.0', '')}K`
/** 150K, 5.6M or 157M. */
export const kilo = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.0', '')}M` : `${Math.round(n / 1000)}K`

export const rolloverLimit = (project) => project.rolloverTokens ?? 150000

export const contextOf = (coordinator) => coordinator?.context ?? coordinator?.tokens?.used

export const pausedText = (project, t) => (project.pauseReason === 'owner' ? t('pausedByYou') : fill(t('pausedFor'), { reason: project.pauseReason }))

/** A row counted as working: a working thread, in a round or not (0105 p3#6). */
export const isWorking = (row) => row.state === 'working' || (row.state === 'fixing' && row.thread?.state === 'working')

/** Whether somebody takes the threads' reports: one archived in dsh gets none. */
export const hasCoordinator = (project) => project.coordinator !== undefined && project.coordinator.state !== 'archived'

/** Whether a session is still one of a project in use: its coordinator, or a thread not archived. */
export const stands = (projects, sessionId) => projects.some((project) => project.archivedAt === undefined
  && ((hasCoordinator(project) && project.coordinator.sessionId === sessionId) || project.threads.some((thread) => thread.sessionId === sessionId && thread.state !== 'archived')))

/** Text about several threads, each named by its task: no path, branch or id stands on a row (0128 row 13). */
const nameThreads = (text, threads) => threads.reduce((said, thread) => [thread.worktree, thread.branch, thread.sessionId].filter(Boolean)
  .reduce((line, own) => line.split(own).join(`“${thread.task}”`), said), text)

/**
 * The rows of a list of threads: open ones (with the paused projects on the overview) or the closed ones. `asking` is dsh's
 * session status by id: a session whose dialog waits for a person is the owner's, whoever its reports go to (0162 row 2),
 * and one that runs is at work before the host's next answer says so (0163 row 30).
 */
export function threadRows(projects, { history, projectRows, asking }) {
  const rows = [], dialogOf = id => asking?.get(id)?.pendingInteraction
  for (const project of projects) {
    const led = hasCoordinator(project)
    for (const known of project.threads) {
      const thread = known.state === 'idle' && asking?.get(known.sessionId)?.running === true ? { ...known, state: 'working' } : known
      let state = threadState(thread, project)
      if (HISTORY.includes(state) !== history) continue
      if (!history && dialogOf(thread.sessionId) !== undefined) state = 'asksYou'
      rows.push({ key: thread.sessionId, kind: 'thread', state, theirs: led && REPORTED.includes(state), project, thread, at: (state === 'checkFailed' ? thread.check.at : thread.lastReportAt) ?? thread.createdAt ?? 0 })
    }
    if (history || project.archivedAt !== undefined) continue
    for (const entry of project.queued ?? []) {
      rows.push({ key: `queued:${entry.id}`, kind: 'queued', state: 'queued', project, entry, at: entry.startsAt ? Date.parse(entry.startsAt) : Infinity })
    }
    const dialog = led ? dialogOf(project.coordinator.sessionId) : undefined
    if (dialog !== undefined) rows.push({ key: `asks:${project.id}`, kind: 'coordinator', state: 'asksYou', project, question: dialog.questions?.[0]?.question && nameThreads(dialog.questions[0].question, project.threads), at: project.coordinator.lastTurnAt ?? 0 })
    if (projectRows) for (const clone of clonesIn(project, 'failed')) rows.push({ key: `clone:${clone.dir}`, kind: 'clone', state: 'notCloned', project, clone, at: 0 })
    if (projectRows && project.pausedAt !== undefined) rows.push({ key: `paused:${project.id}`, kind: 'paused', state: 'paused', project, at: Date.parse(project.pausedAt) })
    if (projectRows) for (const proposal of project.ruleProposals ?? []) rows.push({ key: `rule:${project.id}:${proposal.id}`, kind: 'rule', state: 'ruleProposed', project, proposal, at: proposal.at })
  }
  if (history) return { history: rows.sort((a, b) => b.at - a.at) }
  const order = (row, list) => list.indexOf(row.state)
  return {
    needs: rows.filter((row) => NEEDS.includes(row.state) && !row.theirs).sort((a, b) => order(a, NEEDS) - order(b, NEEDS) || a.at - b.at),
    progress: rows.filter((row) => row.theirs || (PROGRESS.includes(row.state) && !NEEDS.includes(row.state))).sort((a, b) => order(a, PROGRESS) - order(b, PROGRESS) || a.at - b.at),
  }
}

// How far a thread is: 1 work, 2 check, 3 review, 4 merge (0167 row 4). What is not named here is at work.
const STAGE = { queued: 0, checkFailed: 2, prOpening: 2, prFailed: 2, checksRunning: 2, ciFailed: 2, fixing: 2, reviewOwed: 3, awaitingReview: 3, reviewNotSettled: 3, readyToMerge: 4, mergeConflict: 4 }
export const STAGES = ['stageWork', 'stageCheck', 'stageReview', 'stageMerge']
export const stageOf = ({ state, thread }) => saidDone({ state, thread }) ? 3 : state === 'awaitingReview' && thread.pr.review === 'approved' ? 4 : STAGE[state] ?? 1

/** The group of Done a time belongs to, by the reader's own days (0167 row 6). */
export const dayGroup = (at, now) => {
  // Rounded, for a day with a clock change has 23 or 25 hours.
  const dayOf = time => new Date(time).setHours(0, 0, 0, 0), days = Math.round((dayOf(now) - dayOf(at)) / 86400000)
  return days <= 0 ? 'dayToday' : days === 1 ? 'dayYesterday' : days < 7 ? 'dayWeek' : 'dayEarlier'
}

/** How much of a project waits for the owner, a proposed rule too (0140 row 10). */
export const waitsOf = (project, asking) => threadRows([project], { history: false, projectRows: true, asking }).needs.length

const BRIEF = { agoNow: 'briefNow', agoMin: 'briefMin', agoHour: 'briefHour', agoDay: 'briefDay' }
/** An age in as few letters as a hover card has. */
export const briefly = (t) => (key) => t(BRIEF[key] ?? key)

/** The project whose session the main view has; `byId` are dsh's sessions, `owners` the host's map. */
export function projectOnScreen(projects, byId, owners) {
  let session = Object.values(byId).find(({ retainedBy }) => (retainedBy?.mainView ?? 0) > 0)
  // A subagent or a side conversation belongs to the session it came from.
  for (const seen = new Set(); ['subagent', 'side'].includes(session?.origin) && !seen.has(session.id) && byId[session.parentId] !== undefined;) { seen.add(session.id); session = byId[session.parentId] }
  // A thread opens in its coordinator's place; without one the host names the project (0163 row 11).
  const owner = owners?.[session?.id]
  return owner === undefined ? undefined : projects.find(project => project.id === owner || project.coordinator?.sessionId === owner)?.id
}

/** What a coordinator between turns still has going, as the session panel says it; undefined when nothing. */
export const goingOn = ({ subagents, jobs } = {}, t) => subagents > 0 ? plural(t, 'subagentsWorking', subagents) : jobs > 0 ? plural(t, 'jobsRunning', jobs) : undefined

/** A project's row in the sidebar (0163 row 10): its words, the tone of its dot, and the coordinator it opens, if there is one to open. */
export function sideRow(project, asking, now, t) {
  const led = hasCoordinator(project), sessionId = led ? project.coordinator.sessionId : undefined
  if (project.archivedAt !== undefined) return { words: fill(t('sideArchived'), { ago: ago(Date.parse(project.archivedAt), now, briefly(t)) }) }
  const { needs, progress } = threadRows([project], { history: false, projectRows: false, asking })
  const need = needs.length + (project.ruleProposals?.length ?? 0) + clonesIn(project, 'failed').length, cloning = clonesIn(project, 'cloning'), working = progress.filter(isWorking).length
  const leading = led && (project.coordinator.state === 'working' || asking?.get(sessionId)?.running === true)
  const asks = need > 0 && plural(t, 'needYou', need), works = working > 0 && plural(t, 'threadsWorking', working), clones = cloning.length > 0 && (cloning.length === 1 ? fill(t('cloningName'), { name: cloning[0].name }) : plural(t, 'cloningN', cloning.length))
  const rolling = project.rollover !== undefined
  const said = [project.pausedAt !== undefined && t('statePaused'), rolling && t('sideRolling'), asks,
    // Its own turn first, then what it waits on: threads, subagents, jobs.
    leading && !rolling ? t(need > 0 ? 'working' : 'stateWorking') : works || goingOn(project.coordinator, t), clones, !led && t('sideNoCoordinator')].filter(Boolean)
  const last = Math.max(0, project.coordinator?.lastTurnAt ?? 0, ...project.threads.map((thread) => thread.lastReportAt ?? 0))
  const tone = need > 0 || project.pausedAt !== undefined ? 'ask' : working > 0 || cloning.length > 0 || leading || rolling || project.coordinator?.subagents > 0 ? 'work'
    // A coordinator ends a turn after every report; what it says counts once the project rests.
    : asking?.get(sessionId)?.completionUnread === true && !(project.coordinator.jobs > 0) ? 'news' : undefined
  return {
    words: said.join(' · ') || [t(tone === 'news' ? 'sideUnread' : 'sideIdle'), last > 0 && ago(last, now, briefly(t))].filter(Boolean).join(' · '),
    tone, sessionId,
    // Under the coordinator's field, where the project's name and its own work are seen already (0163 row 46).
    counts: [asks, works, clones].filter(Boolean).join(' · '), need,
  }
}

/** What a queued start waits for that is no price: its repository, then a free place (0171 row 5). */
export const waitOf = (entry, t) => entry.waits !== undefined ? fill(t('waitsFor'), { name: entry.waits }) : entry.once ? t('waitsForPlace') : undefined

/** What a row's signal column says (0128 row 10). */
export function signalOf(row, now, t) {
  const { state, theirs, thread, project, entry } = row
  // Whose turn it is, in place of the exit code, which the opened row's report explains.
  if (theirs) return [state !== 'asks' && t(`${state}Whose`), thread.lastReportAt !== undefined && ago(state === 'checkFailed' ? thread.check.at : thread.lastReportAt, now, t)].filter(Boolean).join(' · ')
  if (state === 'reviewOwed') return thread.lastReportAt === undefined ? '' : fill(t('doneAgo'), { ago: ago(thread.lastReportAt, now, t) })
  if (state === 'checkFailed') return fill(t('exitAgo'), { code: thread.check.exitCode, ago: ago(thread.check.at, now, t) })
  if (state === 'working') return thread.step === undefined ? '' : fill(t('stepN'), { n: thread.step })
  if (state === 'notCloned') return row.clone.error
  if (state === 'queued') return waitOf(entry, t) ?? (entry.startsAt === undefined ? t('startsUnchecked') : fill(t('startsAt'), { time: clock(entry.startsAt), factor: entry.factor }))
  if (state === 'asksYou') return ''
  if (state === 'stopped') return fill(t('usedTokens'), { tokens: kilo(thread.stopped) })
  if (state === 'ruleProposed') return row.proposal.at > 0 ? ago(row.proposal.at, now, t) : ''
  if (state === 'paused') return fill(t('since'), { time: clock(project.pausedAt) })
  const pr = thread?.pr
  if (state === 'fixing') return fill(t(pr.round !== undefined ? 'roundOf' : 'roundDue'), { k: pr.round?.k ?? (pr.rounds ?? 0) + 1, limit: pr.limit ?? 3 })
  if (Object.values(STUCK).includes(state)) return pr.rounds > 0 && !roundsLeft(pr) ? fill(t('afterRounds'), { n: pr.rounds }) : ''
  if (state === 'prFailed') return scrub(pr.error, thread)
  return thread?.lastReportAt === undefined || state === 'idle' ? '' : ago(thread.lastReportAt, now, t)
}

/** A row's pull request action: Retry PR, Fix again, or Open PR for any other pull request state (0105 rows 7, 12, 15). */
export const PULL_STATES = new Set(['readyToMerge', 'ciFailed', 'mergeConflict', 'reviewNotSettled', 'prFailed', 'fixing', 'prOpening', 'checksRunning', 'awaitingReview', 'merged', 'prClosed'])

export const pullAction = ({ state, thread }) => (state === 'prFailed' ? 'retry' : thread?.pr?.stuck !== undefined && STUCK[thread.pr.stuck] === state ? 'again'
  : PULL_STATES.has(state) && thread.pr.url !== undefined ? 'open' : undefined)

/** A pull request's error as the panel shows it: no branch or worktree path (0128 row 13, 0105 p3#7). */
// No row shows a worktree path, a branch or a session id (0128 row 13): the host's text names them in its own words.
export const scrub = (text, thread) => (text ?? '').split(thread.worktree).join('its worktree').split(thread.branch).join('its branch')
  .split(`thread ${thread.sessionId}`).join('this thread').split(thread.sessionId).join('this thread')

/** Word each thread's own ids in its task and criteria, in the state just read, for every place that shows them (0128 row 55). */
export const scrubOwn = (data) => {
  for (const thread of (data.projects ?? []).flatMap((p) => p.threads ?? [])) {
    thread.task = scrub(thread.task, thread)
    if (thread.fullTask !== undefined) thread.fullTask = scrub(thread.fullTask, thread)
    for (const c of thread.criteria ?? []) c.text = scrub(c.text, thread)
  }
  return data
}

// store.js STATUS_LINE: every form of the Status line the host reads.
export const STATUS_LINE = /^[ \t]*(?:[-*>][ \t]+)?[*_]{0,2}Status:[*_]{0,2}[ \t]*[*_`]{0,2}(done|blocked|question|working)\b/i

// store.js appends these to a report; the opened row shows the same as its criteria and caption.
// 0137's carried-review line names a commit, which no row shows (0136 row 11).
export const APPENDED = /^(No result under Verified: |Not named under Verified: |Usage since the last report: |So far: (?:[\d.]+[MK] tokens, (?:\$[\d.]+, )?)?\d+ turns?(?:[,;]|$)|Review: none owed, )/

/**
 * The last report as the owner reads it: no tag lines, not the header's Task line (the row shows it), no Status line,
 * no lines Hookah appended, one blank line at most between paragraphs (0128 row 12).
 */
export const reportBody = (text) => {
  const lines = (text ?? '').split('\n').filter((line) => !/^<\/?thread-report\b/.test(line) && !STATUS_LINE.test(line) && !APPENDED.test(line))
  const task = lines.findIndex((line) => line.startsWith('Task: '))
  return lines.filter((_, i) => i !== task).join('\n').replace(/\n\s*\n(\s*\n)+/g, '\n\n').trim()
}

// The states whose row action already opens the thread's session.
export const OPENS_SESSION = new Set(['reviewOwed', 'asks', 'asksYou'])

/** A project's repositories in one state of theirs (0171 row 2). */
export const clonesIn = (project, state) => (project.clones ?? []).filter(clone => clone.state === state)

/** Where a project's threads can work: its repositories by name, then its folders, each { id, label } (0171). */
export const placesOf = ({ dirs, clones = [] }) => {
  const folders = dirs.filter(dir => !clones.some(clone => clone.dir === dir))
  return [...clones.map(clone => ({ id: clone.dir, label: clone.name })), ...shortNames(folders).map((label, i) => ({ id: folders[i], label }))]
}

/** What is typed as a place to add, when it is a whole one: a folder's path, or a repository's name or address. The host decides (0171 row 1). */
export const placeFrom = text => {
  const id = text.trim()
  if (id.startsWith('/')) return { id, name: id.split('/').filter(Boolean).at(-1) ?? id, about: id, folder: true }
  if (!/^(https|ssh):\/\/[^\s/]+\/\S+$|^[\w.-]+@[\w.-]+:\S+$|^\w[\w.-]*\/[\w.-]+$/.test(id)) return undefined
  const page = /^https:\/\/github\.com\/([^/\s]+\/[^/?#\s]+)/.exec(id)?.[1]
  return { id, name: (page ?? id.split(/[?#]/)[0].replace(/\/+$/, '').split(/[/:]/).filter(Boolean).slice(-2).join('/')).replace(/\.git$/, '') }
}

/** Each dir by the shortest tail of its path that no other dir shares: /a/b/c and /a/d/c read b/c and d/c. */
export const shortNames = (dirs) => {
  const parts = dirs.map((dir) => dir.split('/').filter(Boolean))
  const tail = (i, k) => parts[i].slice(-k).join('/')
  return dirs.map((dir, i) => {
    for (let k = 1; k <= parts[i].length; k++) {
      if (!parts.some((_, j) => j !== i && tail(j, k) === tail(i, k))) return tail(i, k)
    }
    return dir
  })
}

export const dateText = (day, options) => new Intl.DateTimeFormat(globalThis.document?.documentElement?.lang || 'en', options)
  .format(new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))))

export const weekday = (day, style) => dateText(day, { weekday: style })

/** 'Mon 14 Dec' for 2026-12-14. */
export const dayLabel = (day) => `${weekday(day, 'short')} ${Number(day.slice(8, 10))} ${dateText(day, { month: 'short' })}`
