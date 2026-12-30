// The rows of the pages: a thread, a start in the queue, or a project that waits; a thread's row opens in place (0128 rows 2, 9-13).
import { useEffect, useState } from 'react'
import { IconBranchOutlineRegular, IconCheckCircleOutlineRegular, IconCheckOutlineRegular, IconClockOutlineRegular, IconCloseOutlineRegular, IconEllipsisOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconRefreshOutlineRegular, IconRightUpOutlineRegular, Menu, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { useSave } from './api.js'
import { Progress } from './numbers.jsx'
import { HISTORY, OPENS_SESSION, STAGES, ago, briefly, clock, goingOn, kilo, money, pausedText, placesOf, pullAction, reportBody, saidDone, scrub, signalOf, stageOf, stateLabel, waitOf } from './state.js'
import { fill } from './words.js'

// Amber waits for the owner, red has failed, grey works, green is ready, a clock waits for its time, a check is done, a dash rests (0162 row 3).
const TONE = {
  asksYou: 'ask', stopped: 'ask', reviewOwed: 'ask', asks: 'ask', blocked: 'ask', paused: 'ask', ruleProposed: 'ask', reviewNotSettled: 'ask',
  notCloned: 'bad', checkFailed: 'bad', ciFailed: 'bad', mergeConflict: 'bad', prFailed: 'bad',
  working: 'work', fixing: 'work', prOpening: 'work', checksRunning: 'work',
  readyToMerge: 'good', queued: 'clock', resolved: 'done', merged: 'done',
}
export const toneOf = ({ state, theirs, thread }) => theirs ? 'rest' : saidDone({ state, thread }) ? 'done' : state === 'awaitingReview' && thread?.pr?.review === 'approved' ? 'good' : TONE[state] ?? 'rest'

const Failure = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><path d="m5.75 5.75 4.5 4.5m0-4.5-4.5 4.5" /></svg>
const MARKS = { bad: Failure, good: IconCheckCircleOutlineRegular, clock: IconClockOutlineRegular, done: IconCheckOutlineRegular }

/** Stands for Projects, and for one of them. */
export const ProjectIcon = ({ size = 16 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  /* global ICON -- written by build.mjs */ dangerouslySetInnerHTML={{ __html: ICON }} />

/** The mark before a row: an icon for what has an outcome, else a dot. */
export const Mark = ({ tone }) => { const Icon = MARKS[tone]; return <span className="hui-pj-mark" data-tone={tone}>{Icon ? <Icon size={14} aria-hidden="true" /> : <i />}</span> }

/** How far a piece of work is, `stage` of four; `tone` colours the stage it is in (0167 row 4). */
export const Track = ({ stage, tone, t }) => {
  const label = stage > 0 ? fill(t('stageN'), { n: stage, stage: t(STAGES[stage - 1]) }) : t('stageNone')
  return <span className="hui-pj-track" role="img" aria-label={label} title={label} data-tone={tone}>{STAGES.map((name, i) => <i key={name} data-at={i < stage - 1 ? 'past' : i === stage - 1 ? 'here' : undefined} />)}</span>
}
/** A review Hookah runs is work; every other state has the colour of its mark, and what is ready waits for the owner. */
const trackTone = row => row.theirs && row.state === 'reviewOwed' ? 'work' : lineTone(row)
const lineTone = row => row.state === 'readyToMerge' ? 'ask' : toneOf(row)
const lineLabel = (row, t) => row.state === 'working' && row.thread.step !== undefined ? fill(t('workingStep'), { n: row.thread.step }) : row.state === 'stopped' ? fill(t('usedTokens'), { tokens: kilo(row.thread.stopped) }) : row.theirs && row.state === 'reviewOwed' ? t('inReview') : stateLabel(row, t)

const CHECKS = { success: 'prChecksSuccess', failure: 'prChecksFailure', pending: 'prChecksPending' }
const REVIEW = { approved: 'reviewApproved', 'changes-requested': 'reviewChangesRequested', 'review-required': 'reviewReviewRequired' }
/** What a pull request's checks and reviewers say: failed checks first, as in the sidebar; then the approval, then the checks (0162 row 9). */
export const pullWords = ({ checks, review }, t) => {
  const words = [CHECKS[checks], REVIEW[review]].filter(Boolean).map(key => t(key))
  return review === 'approved' && checks !== 'failure' ? words.reverse() : words
}

/** A button that posts `body` to `url` and reads the pages again; a refusal stands beside it. `busy` is its label while it runs. */
export function Post({ url, body, failed, wording = reason => reason, reload, t, busy, children, ...rest }) {
  const [state, save] = useSave(url)
  const run = async () => { if (await save(body) !== undefined) reload() }
  return <>
    {state.error !== undefined && <Failed>{fill(t(failed), { reason: wording(state.error) })}</Failed>}
    <Button disabled={state.saving} onClick={run} {...rest}>{state.saving && busy ? busy : children}</Button>
  </>
}

/** Pause, or Resume while paused (0126 row 7). */
export function PauseButton({ project, reload, t, children, ...rest }) {
  const paused = project.pausedAt !== undefined, Icon = paused ? IconPlayOutlineRegular : IconPauseOutlineRegular
  return <Post url="/hookah/projects/project/pause" body={{ projectId: project.id, paused: !paused }} failed={paused ? 'resumeFailed' : 'pauseFailed'} reload={reload} t={t}
    icon={<Icon size={14} />} aria-label={fill(t(paused ? 'resumeOf' : 'pauseOf'), { name: project.name })} {...rest}>{children ?? t(paused ? 'resume' : 'pause')}</Post>
}

/** Roll over: a fresh coordinator from the old one's handoff (0127 row 4). */
export const RolloverButton = ({ project, reload, t, kind = 'quiet', children = t('rollover') }) => <Post kind={kind} url="/hookah/projects/project/rollover" body={{ projectId: project.id }} failed="rolloverFailed" reload={reload} t={t}
  icon={<IconRefreshOutlineRegular size={14} />} aria-label={fill(t('rolloverOf'), { name: project.name })}>{children}</Post>

/** Start the project's coordinator; its label says so in full wherever it stands. */
export const StartCoordinator = ({ project, reload, t, children = t('start') }) => <Post url="/hookah/projects/project/coordinator" body={{ projectId: project.id }} failed="startFailed" busy={t('starting')} reload={reload} t={t}
  aria-label={fill(t('startCoordinatorOf'), { name: project.name })}>{children}</Post>

const REPOSITORY = '/hookah/projects/project/repository'
/** Another try at a repository that was not cloned. */
const CloneAgain = ({ project, clone, reload, t }) => <Post url={REPOSITORY} body={{ projectId: project.id, dir: clone.dir, action: 'retry' }} failed="repositoryFailed" reload={reload} t={t} aria-label={fill(t('tryAgainOf'), { name: clone.name })}>{t('tryAgain')}</Post>

/** What can be done with a repository that is not there yet: Stop while it is cloned, else Remove and Try again (0171 row 11). The last place of a project stays. */
export function CloneActs({ project, clone, reload, t }) {
  const act = action => ({ url: REPOSITORY, body: { projectId: project.id, dir: clone.dir, action }, failed: 'repositoryFailed', reload, t })
  if (clone.state === 'cloning') return <Post {...act('stop')} kind="quiet" aria-label={fill(t('stopCloneOf'), { name: clone.name })}>{t('stop')}</Post>
  return <>
    {placesOf(project).length > 1 && <Post {...act('remove')} kind="quiet" aria-label={fill(t('removeDir'), { dir: clone.name })}>{t('remove')}</Post>}
    <CloneAgain {...{ project, clone, reload, t }} />
  </>
}

/** Git's own amount without decimals nobody reads: 148.03 MiB is 148 MiB, 1.95 GiB is 2 GiB, 1.26 GiB is 1.3 GiB. */
const inShort = amount => amount.replace(/[\d.]+/, n => String(n >= 10 ? Math.round(n) : Number(Number(n).toFixed(1))))

/** The repositories a project waits for, on its own page (0171 row 11). */
export const Clones = ({ project, reload, t }) => project.archivedAt === undefined && (project.clones ?? []).filter(({ state }) => state !== 'ready').map(clone => {
  const { name, dir, state, percent, amount, error } = clone, cloning = state === 'cloning'
  return <div key={dir} className="hui-pj-card hui-pj-clone" role="group" aria-label={name}>
    <IconBranchOutlineRegular size={16} aria-hidden="true" />
    <div><p>{fill(t(cloning ? 'cloningName' : 'notClonedName'), { name })}{cloning && <span>{`${percent}%`}</span>}</p>{cloning && <Progress label={name} percent={percent} />}
      <p>{cloning ? [amount && fill(t('cloneSoFar'), { amount: inShort(amount) }), t('cloneGoesOn')].filter(Boolean).join(' ') : state === 'failed' ? `${error}. ${t(placesOf(project).length > 1 ? 'cloneWaits' : 'cloneOnly')}` : t('cloneStoppedNote')}</p></div>
    <span className="hui-pj-ends"><CloneActs {...{ project, clone, reload, t }} /></span>
  </div>
})

export const OpenSession = ({ sessionId, task, openSession, t, children = t('openSession'), ...rest }) =>
  <Button icon={<IconRightUpOutlineRegular size={14} />} aria-label={fill(t('openSessionOf'), { task })} onClick={() => openSession(sessionId)} {...rest}>{children}</Button>

/** A pull request on its host, in a new tab (0105 p3#5). */
export const OpenPr = ({ url, label, t, ...rest }) =>
  <Button icon={<IconRightUpOutlineRegular size={14} />} aria-label={label} onClick={() => globalThis.open?.(url, '_blank', 'noopener')} {...rest}>{t('openPr')}</Button>

/** What an opened row does less often: copies of what no row shows (0128 row 13) and Archive. Says for 1.5 s that it copied, or that the browser refused. */
function More({ thread, onArchive, t }) {
  const [open, setOpen] = useState(false), [outcome, setOutcome] = useState(undefined)
  useEffect(() => {
    if (outcome === undefined) return undefined
    const timer = setTimeout(() => setOutcome(undefined), 1500)
    return () => clearTimeout(timer)
  }, [outcome])
  const texts = { copyBranch: thread.branch, copyPath: thread.worktree, copyId: thread.sessionId }
  const pick = async id => {
    setOpen(false)
    if (id === 'archive') return onArchive(thread)
    return setOutcome(await writeClipboard(texts[id]) ? 'copied' : 'copyFailed')
  }
  return <>
    <Menu portal autoFocus align="start" open={open} onClose={() => setOpen(false)} onSelect={pick} listClassName="hui-kit-menu"
      items={[...Object.keys(texts).map(id => ({ id, label: t(id) })), ...thread.state === 'archived' ? [] : [{ type: 'separator', id: 'ends' }, { id: 'archive', label: t('archiveDots') }]]}
      anchor={<Button kind="quiet" className="hui-pj-dots" icon={<IconEllipsisOutlineRegular size={16} />} aria-haspopup="menu" aria-expanded={open} aria-label={fill(t('moreOf'), { task: thread.task })} onClick={() => setOpen(!open)} />} />
    <span className="hui-pj-note" role="status">{outcome && t(outcome)}</span>
  </>
}

/** A row's one action (0128 row 11). */
function Action({ row, open, openSession, reload, onToggle, onArchive, t }) {
  const { state, theirs, kind, thread, project, entry } = row, about = key => fill(t(key), { task: thread.task })
  // The coordinator's turn: nothing to press here.
  if (theirs) return null
  if (state === 'asksYou') return <Button aria-label={fill(t('answerOf'), { task: kind === 'thread' ? thread.task : project.name })} onClick={() => openSession(kind === 'thread' ? thread.sessionId : project.coordinator.sessionId)}>{t('answer')}</Button>
  if (state === 'stopped') return <Post url="/hookah/projects/thread/go-on" body={{ sessionId: thread.sessionId }} failed="goOnFailed" wording={reason => scrub(reason, thread)} reload={reload} t={t}
    aria-label={about('goOnOf')}>{t('goOn')}</Post>
  if (state === 'reviewOwed') return <Button kind="main" aria-label={about('reviewOf')} onClick={() => openSession(thread.sessionId)}>{t('review')}</Button>
  if (state === 'checkFailed') return <Button aria-expanded={open} onClick={onToggle}>{t('seeFailure')}</Button>
  // A new coordinator's brief names the threads that wait; with an archived one dsh has to unarchive it first.
  if (state === 'blocked' && project.coordinator === undefined) return <StartCoordinator project={project} reload={reload} t={t}>{t('startCoordinator')}</StartCoordinator>
  if (state === 'asks' || state === 'blocked') return <Button aria-label={about('openSessionOf')} onClick={() => openSession(thread.sessionId)}>{t('openSession')}</Button>
  if (state === 'ruleProposed') return <Button aria-expanded={open} aria-label={fill(t('reviewOf'), { task: row.proposal.rule.replace(/\s+/g, ' ') })} onClick={onToggle}>{t('review')}</Button>
  if (state === 'paused') return <PauseButton project={project} reload={reload} t={t} />
  if (state === 'notCloned') return <CloneAgain project={project} clone={row.clone} reload={reload} t={t} />
  // A start that waits for its model's cheapest period (0125 row 9).
  if (state === 'queued') return <Post kind="quiet" url="/hookah/projects/queued/cancel" body={{ id: entry.id }} failed="cancelFailed" reload={reload} t={t}
    aria-label={fill(t('cancelQueuedOf'), { task: entry.task.replace(/\s+/g, ' ') })}>{t('cancel')}</Post>
  // A resolved thread is archived from its row, through the same dialog as from the opened one (0130 row 7).
  if (state === 'resolved') return <Button kind="quiet" aria-label={about('archiveOf')} aria-haspopup="dialog" onClick={() => onArchive(thread)}>{t('archive')}</Button>
  const action = pullAction(row), post = { body: { sessionId: thread?.sessionId }, failed: 'prActionFailed', wording: reason => scrub(reason, thread), reload, t }
  if (action === 'retry') return <Post url="/hookah/projects/thread/pr" aria-label={about('retryPrOf')} {...post}>{t('retryPr')}</Post>
  if (action === 'again') return <Post url="/hookah/projects/thread/pr/again" aria-label={about('fixAgainOf')} {...post}>{t('fixAgain')}</Post>
  if (action === 'open') return <OpenPr url={thread.pr.url} label={about('openPrOf')} kind={state === 'readyToMerge' ? 'main' : HISTORY.includes(state) ? 'quiet' : 'line'} t={t} />
  return null
}

/** What an opened thread shows, under its row or beside the list: its actions, the last report, the criteria and its facts (0167 row 7). */
function Detail({ row, beside, openSession, reload, onArchive, now, t }) {
  const { thread, project, state, pull } = row, usage = thread.usage, criteria = thread.criteria ?? [], about = key => fill(t(key), { task: thread.task }), signal = signalOf(row, now, t)
  const pr = { ...thread.pr, ...pull }
  const facts = [
    ['factPull', pr.number !== undefined && [fill(t('prNumber'), { n: pr.number }), ...pullWords(pr, t)].join(', ')],
    ['factTurn', thread.turn !== undefined && [thread.turn, thread.lastReportAt !== undefined && ago(thread.lastReportAt, now, t)].filter(Boolean).join(', ')],
    ['factUsed', usage !== undefined && [fill(t('tokensLine'), { total: kilo(usage.total), share: usage.cachedShare }), usage.cost !== undefined && money(usage.cost)].filter(Boolean).join(', ')],
    ['context', thread.tokens?.used !== undefined && kilo(thread.tokens.used)],
    ['factCheck', !(project.checks?.[thread.dir] ?? '').trim() && t('noCheck')],
    ['factPush', thread.pr?.state === 'open' && thread.pr.error !== undefined && fill(t('pushFailed'), { error: scrub(thread.pr.error, thread) })],
  ].filter(([, value]) => value)
  // The row keeps its own action, so nothing on it moves as it opens; this has the others.
  const opens = beside || row.theirs || !(OPENS_SESSION.has(state) || (state === 'blocked' && project.coordinator !== undefined))
  return <div className="hui-pj-more">
    {signal && !beside && state !== 'working' && <p className="hui-pj-note">{signal}</p>}
    <div className="hui-pj-buttons">
      {opens && <OpenSession kind={beside ? 'main' : 'line'} sessionId={thread.sessionId} task={thread.task} openSession={openSession} t={t} />}
      {pr.url !== undefined && (beside || pullAction(row) !== 'open') && <OpenPr url={pr.url} label={about('openPrOf')} t={t} />}
      {thread.state !== 'archived' && thread.state !== 'resolved' && thread.state !== 'working' && <Post kind="quiet" url="/hookah/projects/thread/resolve" body={{ sessionId: thread.sessionId }}
        failed="resolveFailed" wording={reason => scrub(reason, thread)} aria-label={about('resolveOf')} reload={reload} t={t}>{t('resolve')}</Post>}
      <More thread={thread} onArchive={onArchive} t={t} />
    </div>
    <pre className="hui-pj-report">{scrub(reportBody(thread.lastReport), thread) || t('noReport')}</pre>
    {criteria.length > 0 && <p className="hui-pj-when">{fill(t('doneWhen'), { k: criteria.filter(c => c.named).length, n: criteria.length })}</p>}
    {criteria.length > 0 && <ul className="hui-pj-criteria">{criteria.map(c => <li key={c.id} data-named={c.named ? '' : undefined}>
      {c.named ? <IconCheckOutlineRegular size={14} aria-hidden="true" /> : <span className="hui-pj-open" aria-hidden="true" />}
      {c.by === undefined && <span className="hui-pj-sr">{t(c.named ? 'named' : 'notNamed')}</span>}
      <span>{`${c.id} · ${c.text}${c.by === undefined ? '' : ` · ${t(c.by === 'ci' ? 'settledByCi' : 'settledByOwner')}`}`}</span>
    </li>)}</ul>}
    {facts.length > 0 && <dl className="hui-pj-known">{facts.map(([name, value]) => <div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}</dl>}
  </div>
}

/** The thread that was clicked, in the place of its project's state. */
export function Beside({ row, onClose, t, ...act }) {
  const signal = signalOf(row, act.now, t)
  return <section aria-label={row.thread.task}>
    <header className="hui-pj-one"><h2>{row.thread.task}</h2><button type="button" className="hui-pj-icon" aria-label={t('closeThread')} title={t('closeThread')} onClick={onClose}><IconCloseOutlineRegular size={16} aria-hidden="true" /></button></header>
    <p className="hui-pj-stands">{!HISTORY.includes(row.state) && <Track stage={stageOf(row)} tone={trackTone(row)} t={t} />}<span className="hui-pj-state" data-tone={lineTone(row)}>{lineLabel(row, t)}</span>{signal && row.state !== 'working' && <span>{signal}</span>}</p>
    <Detail key={row.key} beside row={row} t={t} {...act} />
  </section>
}

/** One rule the coordinator proposes: its text, why, where it was seen, and the owner's answer (0140 row 8). Under a row of its own, whose title it is, without the text. */
export function Rule({ project, proposal, bare, reload, t }) {
  const [state, save] = useSave('/hookah/projects/rule')
  const answer = async action => { if (await save({ projectId: project.id, id: proposal.id, action }) !== undefined) reload() }
  const seen = proposal.tasks.map(task => task.length > 60 ? `${task.slice(0, 59)}…` : task).join('; ')
  return <div className="hui-pj-rule">
    {!bare && <p>{proposal.rule}</p>}
    <p className="hui-pj-note">{[t(proposal.for === 'reviews' ? 'ruleForReviews' : 'ruleForThreads'), fill(t('ruleWhy'), { why: proposal.why }), `${t('ruleSeenIn')} ${seen}`].join(' · ')}</p>
    <div className="hui-pj-buttons">
      <Button icon={<IconCheckOutlineRegular size={14} />} disabled={state.saving} onClick={() => answer('add')}>{t('ruleAdd')}</Button>
      <Button kind="quiet" disabled={state.saving} onClick={() => answer('dismiss')}>{t('ruleDismiss')}</Button>
      {state.error !== undefined && <Failed>{fill(t('ruleFailed'), { reason: state.error })}</Failed>}
    </div>
  </div>
}

/** What a thread has cost; calls on a model without a price are not free, and the tooltip names no model (0162 row 4, 0128 row 13). */
const Cost = ({ thread, t }) => thread && (thread.usage?.unpriced !== undefined && thread.usage.cost === undefined
  ? <span className="hui-pj-cost" title={t('unpriced')}>{t('noPrice')}</span> : <span className="hui-pj-cost">{money(thread.usage?.cost ?? 0)}</span>)

const ageOf = ({ kind, entry, at }, now, t) => kind === 'queued' ? entry.startsAt && fill(t('lineAt'), { time: clock(entry.startsAt) }) : at > 0 && ago(at, now, briefly(t))

/**
 * One row: its mark, the title, and below it the state, the project where rows of several stand together, and when.
 * As a `line` it has its action after the title, then how far it is, its age and its cost in columns; `beside` tells that
 * an open one is shown elsewhere (0167 rows 4, 7).
 */
export function Item({ row, named, line, beside, open, onToggle, now, t, ...act }) {
  const { kind, thread, project, entry, state } = row, tone = toneOf(row), about = signalOf(row, now, t), pr = thread?.pr?.number ?? row.pull?.number
  const title = kind === 'thread' ? thread.task : kind === 'queued' ? entry.task.replace(/\s+/g, ' ') : kind === 'paused' ? pausedText(project, t) : kind === 'rule' ? row.proposal.rule : kind === 'clone' ? row.clone.name
    : row.question?.replace(/\s+/g, ' ') ?? t('coordinatorWaits')
  // A click anywhere on a thread's or a rule's row outside its buttons and its opened part opens or closes it; the title is the keyboard's way.
  const opens = kind === 'thread' || kind === 'rule', click = opens ? event => { if (!event.target.closest?.('button, a, input, .hui-pj-more')) onToggle() } : undefined
  const name = opens
    ? <button type="button" className="hui-pj-name" aria-expanded={open} title={thread?.fullTask ?? title} onClick={onToggle}>{title}</button>
    : <span className="hui-pj-name" title={entry?.fullTask ?? title}>{title}</span>
  const number = pr !== undefined && fill(t('prNumber'), { n: pr }), action = <span className="hui-pj-act"><Action {...{ row, open, onToggle, t }} {...act} /></span>
  if (line) {
    const over = HISTORY.includes(state)
    return <div className="hui-pj-row" data-line="" data-open={open ? '' : undefined} data-click={click && ''} onClick={click}>
      <div className="hui-pj-main">{name}{number && <span className="hui-pj-nr">{number}</span>}{action}</div>
      <span className="hui-pj-facts">
        <span className="hui-pj-stands">{!over && <Track stage={stageOf(row)} tone={trackTone(row)} t={t} />}
          {!(over && ['archived', 'merged'].includes(state)) && <span className="hui-pj-state" data-state={state} data-tone={lineTone(row)} title={about || undefined}>
            {kind === 'queued' ? waitOf(entry, t) ?? (entry.startsAt === undefined ? t('queuedUnchecked') : fill(t('queuedFactor'), { factor: entry.factor })) : lineLabel(row, t)}</span>}</span>
        <span className="hui-pj-age">{ageOf(row, now, t)}</span><Cost thread={thread} t={t} /></span>
      {open && !beside && <Detail {...{ row, now, t }} {...act} />}
    </div>
  }
  return <div className="hui-pj-row" data-open={open ? '' : undefined} data-click={click && ''} onClick={click}>
    <Mark tone={tone} />
    <div className="hui-pj-main">
      {name}
      <span className="hui-pj-sub"><span className="hui-pj-state" data-tone={tone}>{stateLabel(row, t)}</span>
        {[number, named && project.name, about].filter(Boolean).map(text => ` · ${text}`).join('')}</span>
    </div>
    <Cost thread={thread} t={t} />
    {action}
    {open && (kind === 'rule' ? <div className="hui-pj-more"><Rule bare project={project} proposal={row.proposal} reload={act.reload} t={t} /></div> : <Detail {...{ row, now, t }} {...act} />)}
  </div>
}

/** A titled list of rows; one row at a time is open in `opened`, which the lists of a page share. Nothing without rows. */
export function List({ title, rows, opened, setOpened, ...rest }) {
  if (rows.length === 0) return null
  return <section className="hui-pj-list" aria-label={title}>
    {title && <h3 className="hui-pj-head">{title} <span>{rows.length}</span></h3>}
    {rows.map(row => <Item key={row.key} row={row} open={opened === row.key} onToggle={() => setOpened(opened === row.key ? undefined : row.key)} {...rest} />)}
  </section>
}

/** When a coordinator last did something. */
export const restsSince = (coordinator, now, t) => coordinator.state === 'working' ? t('stateWorking') : goingOn(coordinator, t) !== undefined ? goingOn(coordinator, t)
  : coordinator.lastTurnAt === undefined ? t('stateIdle') : fill(t('idleSince'), { ago: ago(coordinator.lastTurnAt, now, t) })
