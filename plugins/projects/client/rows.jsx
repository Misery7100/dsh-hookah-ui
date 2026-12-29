// The rows of the pages: a thread, a start in the queue, or a project that waits; a thread's row opens in place (0128 rows 2, 9-13).
import { useEffect, useState } from 'react'
import { IconCheckCircleOutlineRegular, IconCheckOutlineRegular, IconClockOutlineRegular, IconEllipsisOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconRefreshOutlineRegular, IconRightUpOutlineRegular, Menu, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { useSave } from './api.js'
import { HISTORY, OPENS_SESSION, ago, briefly, clock, goingOn, kilo, money, pausedText, pullAction, reportBody, saidDone, scrub, signalOf, stateLabel } from './state.js'
import { fill } from './words.js'

// Amber waits for the owner, red has failed, grey works, green is ready, a clock waits for its time, a check is done, a dash rests (0162 row 3).
const TONE = {
  asksYou: 'ask', reviewOwed: 'ask', asks: 'ask', blocked: 'ask', paused: 'ask', reviewNotSettled: 'ask',
  checkFailed: 'bad', ciFailed: 'bad', mergeConflict: 'bad', prFailed: 'bad',
  working: 'work', fixing: 'work', prOpening: 'work', checksRunning: 'work',
  readyToMerge: 'good', queued: 'clock', resolved: 'done', merged: 'done',
}
export const toneOf = ({ state, theirs, thread }) => theirs ? 'rest' : saidDone({ state, thread }) ? 'done' : state === 'awaitingReview' && thread?.pr?.review === 'approved' ? 'good' : TONE[state] ?? 'rest'

const Request = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <circle cx="3.75" cy="3.5" r="1.5" /><circle cx="3.75" cy="12.5" r="1.5" /><circle cx="12.25" cy="12.5" r="1.5" /><path d="M3.75 5v6M12.25 11V5.5a2 2 0 0 0-2-2H8M9.75 1.75 8 3.5l1.75 1.75" /></svg>
const Failure = () => <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.5" /><path d="m5.75 5.75 4.5 4.5m0-4.5-4.5 4.5" /></svg>
const MARKS = { bad: Failure, good: IconCheckCircleOutlineRegular, clock: IconClockOutlineRegular, done: IconCheckOutlineRegular, request: Request }

/** Stands for Projects, and for one of them. */
export const ProjectIcon = ({ size = 16 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  /* global ICON -- written by build.mjs */ dangerouslySetInnerHTML={{ __html: ICON }} />

/** The mark before a row: an icon for what has an outcome, else a dot. */
export const Mark = ({ tone }) => { const Icon = MARKS[tone]; return <span className="hui-pj-mark" data-tone={tone}>{Icon ? <Icon size={14} aria-hidden="true" /> : <i />}</span> }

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
export function PauseButton({ project, reload, t, ...rest }) {
  const paused = project.pausedAt !== undefined, Icon = paused ? IconPlayOutlineRegular : IconPauseOutlineRegular
  return <Post url="/hookah/projects/project/pause" body={{ projectId: project.id, paused: !paused }} failed={paused ? 'resumeFailed' : 'pauseFailed'} reload={reload} t={t}
    icon={<Icon size={14} />} aria-label={fill(t(paused ? 'resumeOf' : 'pauseOf'), { name: project.name })} {...rest}>{t(paused ? 'resume' : 'pause')}</Post>
}

/** Roll over: a fresh coordinator from the old one's handoff (0127 row 4). */
export const RolloverButton = ({ project, reload, t, kind = 'quiet', children = t('rollover') }) => <Post kind={kind} url="/hookah/projects/project/rollover" body={{ projectId: project.id }} failed="rolloverFailed" reload={reload} t={t}
  icon={<IconRefreshOutlineRegular size={14} />} aria-label={fill(t('rolloverOf'), { name: project.name })}>{children}</Post>

/** Start the project's coordinator; its label says so in full wherever it stands. */
export const StartCoordinator = ({ project, reload, t, children = t('start') }) => <Post url="/hookah/projects/project/coordinator" body={{ projectId: project.id }} failed="startFailed" busy={t('starting')} reload={reload} t={t}
  aria-label={fill(t('startCoordinatorOf'), { name: project.name })}>{children}</Post>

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
  if (state === 'reviewOwed') return <Button kind="main" aria-label={about('reviewOf')} onClick={() => openSession(thread.sessionId)}>{t('review')}</Button>
  if (state === 'checkFailed') return <Button aria-expanded={open} onClick={onToggle}>{t('seeFailure')}</Button>
  // A new coordinator's brief names the threads that wait; with an archived one dsh has to unarchive it first.
  if (state === 'blocked' && project.coordinator === undefined) return <StartCoordinator project={project} reload={reload} t={t}>{t('startCoordinator')}</StartCoordinator>
  if (state === 'asks' || state === 'blocked') return <Button aria-label={about('openSessionOf')} onClick={() => openSession(thread.sessionId)}>{t('openSession')}</Button>
  if (state === 'paused') return <PauseButton project={project} reload={reload} t={t} />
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

/** What an opened row shows: the last report, the criteria, figures, and the actions with no room on the row (0128 rows 12, 13). */
function Detail({ row, signal, openSession, reload, onArchive, t }) {
  const { thread, project, state } = row, usage = thread.usage, criteria = thread.criteria ?? [], about = key => fill(t(key), { task: thread.task })
  const facts = [
    signal,
    thread.turn !== undefined && fill(t('turnN'), { n: thread.turn }),
    usage !== undefined && fill(t('tokensLine'), { total: kilo(usage.total), share: usage.cachedShare }),
    thread.tokens?.used !== undefined && fill(t('contextK'), { k: kilo(thread.tokens.used) }),
    !(project.checks?.[thread.dir] ?? '').trim() && t('noCheck'),
    thread.pr?.state === 'open' && thread.pr.error !== undefined && fill(t('pushFailed'), { error: scrub(thread.pr.error, thread) }),
  ].filter(Boolean)
  return <div className="hui-pj-more">
    <pre className="hui-pj-report">{scrub(reportBody(thread.lastReport), thread) || t('noReport')}</pre>
    {criteria.length > 0 && <p className="hui-pj-when">{fill(t('doneWhen'), { k: criteria.filter(c => c.named).length, n: criteria.length })}</p>}
    {criteria.length > 0 && <ul className="hui-pj-criteria">{criteria.map(c => <li key={c.id} data-named={c.named ? '' : undefined}>
      {c.named ? <IconCheckOutlineRegular size={14} aria-hidden="true" /> : <span className="hui-pj-open" aria-hidden="true" />}
      {c.by === undefined && <span className="hui-pj-sr">{t(c.named ? 'named' : 'notNamed')}</span>}
      <span>{`${c.id} · ${c.text}${c.by === undefined ? '' : ` · ${t(c.by === 'ci' ? 'settledByCi' : 'settledByOwner')}`}`}</span>
    </li>)}</ul>}
    <div className="hui-pj-buttons">
      {facts.length > 0 && <p className="hui-pj-note">{facts.join(' · ')}</p>}
      {/* The row keeps its own action, so nothing on it moves as it opens; this has the others. */}
      {(row.theirs || !(OPENS_SESSION.has(state) || (state === 'blocked' && project.coordinator !== undefined))) && <OpenSession sessionId={thread.sessionId} task={thread.task} openSession={openSession} t={t} />}
      {thread.pr?.url !== undefined && pullAction(row) !== 'open' && <OpenPr url={thread.pr.url} label={about('openPrOf')} t={t} />}
      {thread.state !== 'archived' && thread.state !== 'resolved' && thread.state !== 'working' && <Post kind="quiet" url="/hookah/projects/thread/resolve" body={{ sessionId: thread.sessionId }}
        failed="resolveFailed" wording={reason => scrub(reason, thread)} aria-label={about('resolveOf')} reload={reload} t={t}>{t('resolve')}</Post>}
      <More thread={thread} onArchive={onArchive} t={t} />
    </div>
  </div>
}

/** What a thread has cost; calls on a model without a price are not free, and the tooltip names no model (0162 row 4, 0128 row 13). */
const Cost = ({ thread, t }) => thread && (thread.usage?.unpriced !== undefined && thread.usage.cost === undefined
  ? <span className="hui-pj-cost" title={t('unpriced')}>{t('noPrice')}</span> : <span className="hui-pj-cost">{money(thread.usage?.cost ?? 0)}</span>)

const ageOf = ({ kind, entry, at }, now, t) => kind === 'queued' ? entry.startsAt && fill(t('lineAt'), { time: clock(entry.startsAt) }) : at > 0 && ago(at, now, briefly(t))

/**
 * One row: its mark, the title, and below it the state, the project where rows of several stand together, and when.
 * As a `line` the title has its action after it and state, age and cost stand in columns; the rest is told when it opens (0164 rows 2, 3).
 */
export function Item({ row, named, line, open, onToggle, now, t, ...act }) {
  const { kind, thread, project, entry } = row, tone = toneOf(row), about = signalOf(row, now, t)
  const title = kind === 'thread' ? thread.task : kind === 'queued' ? entry.task.replace(/\s+/g, ' ') : kind === 'paused' ? pausedText(project, t)
    : row.question?.replace(/\s+/g, ' ') ?? t('coordinatorWaits')
  // A click anywhere on a thread's row outside its buttons and its opened part opens or closes it; the title is the keyboard's way.
  const click = kind === 'thread' ? event => { if (!event.target.closest?.('button, a, input, .hui-pj-more')) onToggle() } : undefined
  const name = kind === 'thread'
    ? <button type="button" className="hui-pj-name" aria-expanded={open} title={thread.fullTask ?? thread.task} onClick={onToggle}>{title}</button>
    : <span className="hui-pj-name" title={entry?.fullTask ?? title}>{title}</span>
  const number = thread?.pr?.number !== undefined && fill(t('prNumber'), { n: thread.pr.number }), action = <span className="hui-pj-act"><Action {...{ row, open, onToggle, t }} {...act} /></span>
  if (line) return <div className="hui-pj-row" data-line="" data-open={open ? '' : undefined} data-click={click && ''} onClick={click}>
    <Mark tone={tone} />
    <div className="hui-pj-main">{name}{number && <span className="hui-pj-nr">{number}</span>}{action}</div>
    <span className="hui-pj-facts"><span className="hui-pj-state" data-tone={tone} title={about || undefined}>{kind === 'queued' ? entry.startsAt === undefined ? t('queuedUnchecked') : fill(t('queuedFactor'), { factor: entry.factor }) : stateLabel(row, t)}</span><span className="hui-pj-age">{ageOf(row, now, t)}</span><Cost thread={thread} t={t} /></span>
    {open && <Detail {...{ row, signal: [number, about].filter(Boolean).join(' · '), t }} {...act} />}
  </div>
  return <div className="hui-pj-row" data-open={open ? '' : undefined} data-click={click && ''} onClick={click}>
    <Mark tone={tone} />
    <div className="hui-pj-main">
      {name}
      <span className="hui-pj-sub"><span className="hui-pj-state" data-tone={tone}>{stateLabel(row, t)}</span>
        {[number, named && project.name, about].filter(Boolean).map(text => ` · ${text}`).join('')}</span>
    </div>
    <Cost thread={thread} t={t} />
    {action}
    {open && <Detail {...{ row, t }} {...act} />}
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
