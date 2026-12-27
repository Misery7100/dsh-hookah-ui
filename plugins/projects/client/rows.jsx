// The rows of the pages: a thread, a start in the queue, or a project that waits; a thread's row opens in place (0128 rows 2, 9-13).
import { useEffect, useState } from 'react'
import { IconCheckOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconRefreshOutlineRegular, IconRightUpOutlineRegular, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { useSave } from './api.js'
import { OPENS_SESSION, ago, contextOf, kilo, money, pausedText, pullAction, reportBody, rolloverLimit, scrub, signalOf, stateLabel } from './state.js'
import { fill } from './words.js'

// Amber waits for the owner, red has failed, the accent works, green is done, a hollow ring rests.
const TONE = {
  reviewOwed: 'ask', asks: 'ask', blocked: 'ask', rolloverDue: 'ask', paused: 'ask', reviewNotSettled: 'ask',
  checkFailed: 'bad', ciFailed: 'bad', mergeConflict: 'bad', prFailed: 'bad',
  working: 'work', fixing: 'work', prOpening: 'work', checksRunning: 'work',
  readyToMerge: 'good', merged: 'good', resolved: 'good',
}
export const toneOf = state => TONE[state] ?? 'rest'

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
export const RolloverButton = ({ project, reload, t }) => <Post url="/hookah/projects/project/rollover" body={{ projectId: project.id }} failed="rolloverFailed" reload={reload} t={t}
  icon={<IconRefreshOutlineRegular size={14} />} aria-label={fill(t('rolloverOf'), { name: project.name })}>{t('rollover')}</Post>

export const OpenSession = ({ sessionId, task, openSession, t, children = t('openSession'), ...rest }) =>
  <Button icon={<IconRightUpOutlineRegular size={14} />} aria-label={fill(t('openSessionOf'), { task })} onClick={() => openSession(sessionId)} {...rest}>{children}</Button>

/** A pull request on its host, in a new tab (0105 p3#5). */
export const OpenPr = ({ url, label, t, ...rest }) =>
  <Button icon={<IconRightUpOutlineRegular size={14} />} aria-label={label} onClick={() => globalThis.open?.(url, '_blank', 'noopener')} {...rest}>{t('openPr')}</Button>

/** Copies a text the pages do not show (0128 row 13); says for 1.5 s that it did, or that the browser refused. */
function CopyButton({ text, label, about, t }) {
  const [outcome, setOutcome] = useState(undefined)
  useEffect(() => {
    if (outcome === undefined) return undefined
    const timer = setTimeout(() => setOutcome(undefined), 1500)
    return () => clearTimeout(timer)
  }, [outcome])
  const copy = async () => setOutcome(await writeClipboard(text) ? 'copied' : 'copyFailed')
  return <Button kind="quiet" aria-label={about} onClick={copy}>{t(outcome ?? label)}</Button>
}

/** A row's one action (0128 row 11). */
function Action({ row, openSession, reload, onToggle, onArchive, t }) {
  const { state, thread, project, entry } = row, about = key => fill(t(key), { task: thread.task })
  if (state === 'reviewOwed') return <Button kind="main" aria-label={about('reviewOf')} onClick={() => openSession(thread.sessionId)}>{t('review')}</Button>
  if (state === 'checkFailed') return <Button onClick={event => {
    // This button goes as the row opens: the keyboard moves on to the row's title.
    event.currentTarget?.closest('.hui-pj-row').querySelector('.hui-pj-name').focus()
    onToggle()
  }}>{t('seeFailure')}</Button>
  if (state === 'asks' || state === 'blocked') return <Button aria-label={about('openSessionOf')} onClick={() => openSession(thread.sessionId)}>{t('openSession')}</Button>
  if (state === 'rolloverDue') return <RolloverButton project={project} reload={reload} t={t} />
  if (state === 'paused') return <PauseButton project={project} reload={reload} t={t} />
  // A start that waits for its model's cheapest period (0125 row 9).
  if (state === 'queued') return <Post kind="quiet" url="/hookah/projects/queued/cancel" body={{ id: entry.id }} failed="cancelFailed" reload={reload} t={t}
    aria-label={fill(t('cancelQueuedOf'), { task: entry.task.replace(/\s+/g, ' ') })}>{t('cancel')}</Post>
  // A resolved thread is archived from its row, through the same dialog as from the opened one (0130 row 7).
  if (state === 'resolved') return <Button kind="quiet" aria-label={about('archiveOf')} aria-haspopup="dialog" onClick={() => onArchive(thread)}>{t('archive')}</Button>
  const action = pullAction(row), post = { body: { sessionId: thread?.sessionId }, failed: 'prActionFailed', wording: reason => scrub(reason, thread), reload, t }
  if (action === 'retry') return <Post url="/hookah/projects/thread/pr" aria-label={about('retryPrOf')} {...post}>{t('retryPr')}</Post>
  if (action === 'again') return <Post url="/hookah/projects/thread/pr/again" aria-label={about('fixAgainOf')} {...post}>{t('fixAgain')}</Post>
  if (action === 'open') return <OpenPr url={thread.pr.url} label={about('openPrOf')} kind={state === 'readyToMerge' ? 'main' : 'line'} t={t} />
  return null
}

/** These answer beside their button, so it keeps its place while the row opens and closes. */
const stays = row => ['retry', 'again'].includes(pullAction(row))

/** What an opened row shows: the last report, the criteria, figures, and the actions with no room on the row (0128 rows 12, 13). */
function Detail({ row, openSession, reload, onArchive, t }) {
  const { thread, project, state } = row, usage = thread.usage, about = key => fill(t(key), { task: thread.task })
  const facts = [
    thread.turn !== undefined && fill(t('turnN'), { n: thread.turn }),
    usage !== undefined && fill(t('tokensLine'), { total: kilo(usage.total), share: usage.cachedShare }),
    thread.tokens?.used !== undefined && fill(t('contextK'), { k: kilo(thread.tokens.used) }),
    !(project.checks?.[thread.dir] ?? '').trim() && t('noCheck'),
    thread.pr?.state === 'open' && thread.pr.error !== undefined && fill(t('pushFailed'), { error: scrub(thread.pr.error, thread) }),
  ].filter(Boolean)
  return <div className="hui-pj-more">
    <pre className="hui-pj-report">{scrub(reportBody(thread.lastReport), thread) || t('noReport')}</pre>
    {(thread.criteria ?? []).length > 0 && <ul className="hui-pj-criteria">{thread.criteria.map(c => <li key={c.id} data-named={c.named ? '' : undefined}>
      {c.named ? <IconCheckOutlineRegular size={14} aria-hidden="true" /> : <span className="hui-pj-dash" aria-hidden="true">–</span>}
      {c.by === undefined && <span className="hui-pj-sr">{t(c.named ? 'named' : 'notNamed')}</span>}
      <span>{`${c.id} · ${c.text}${c.by === undefined ? '' : ` · ${t(c.by === 'ci' ? 'settledByCi' : 'settledByOwner')}`}`}</span>
    </li>)}</ul>}
    {facts.length > 0 && <p className="hui-pj-note">{facts.join(' · ')}</p>}
    <div className="hui-pj-buttons">
      {/* The opened row's own action stands here, so that there is one of it. */}
      <OpenSession sessionId={thread.sessionId} task={thread.task} openSession={openSession} t={t}
        {...state === 'reviewOwed' && { kind: 'main', 'aria-label': about('reviewOf'), children: t('review') }} />
      {!OPENS_SESSION.has(state) && !['resolved', 'checkFailed'].includes(state) && !stays(row) && <Action {...{ row, openSession, reload, onArchive, t }} />}
      {thread.pr?.url !== undefined && pullAction(row) !== 'open' && <OpenPr url={thread.pr.url} label={about('openPrOf')} t={t} />}
      {thread.state !== 'archived' && thread.state !== 'resolved' && thread.state !== 'working' && <Post kind="quiet" url="/hookah/projects/thread/resolve" body={{ sessionId: thread.sessionId }}
        failed="resolveFailed" wording={reason => scrub(reason, thread)} aria-label={about('resolveOf')} reload={reload} t={t}>{t('resolve')}</Post>}
      {thread.state !== 'archived' && <Button kind="quiet" aria-label={about('archiveOf')} aria-haspopup="dialog" onClick={() => onArchive(thread)}>{t('archive')}</Button>}
      <CopyButton text={thread.branch} label="copyBranch" about={about('copyBranchOf')} t={t} />
      <CopyButton text={thread.worktree} label="copyPath" about={about('copyPathOf')} t={t} />
      <CopyButton text={thread.sessionId} label="copyId" about={about('copyIdOf')} t={t} />
    </div>
  </div>
}

/** What a thread has cost; without a price a dash, whose tooltip names no model (0128 row 13). */
const Cost = ({ thread, t }) => {
  const usage = thread?.usage
  if (usage?.cost !== undefined) return <span className="hui-pj-cost">{money(usage.cost)}</span>
  return <span className="hui-pj-cost" title={usage?.unpriced === undefined ? undefined : t('unpriced')}>{thread && '—'}</span>
}

/** One row: a dot, the title, and below it the state, the project where rows of several stand together, and when. */
export function Item({ row, named, open, onToggle, now, defaults, t, ...act }) {
  const { state, kind, thread, project, entry } = row, tone = toneOf(state), about = signalOf(row, now, t)
  const title = kind === 'thread' ? thread.task : kind === 'queued' ? entry.task.replace(/\s+/g, ' ') : kind === 'paused' ? pausedText(project, t)
    : fill(t('rolloverTask'), { k: kilo(contextOf(project.coordinator) ?? 0), limit: kilo(rolloverLimit(defaults)) })
  // A click anywhere on a thread's row outside its buttons and its opened part opens or closes it; the title is the keyboard's way.
  const click = kind === 'thread' ? event => { if (!event.target.closest?.('button, a, input, .hui-pj-more')) onToggle() } : undefined
  return <div className="hui-pj-row" data-open={open ? '' : undefined} data-click={click && ''} onClick={click}>
    <span className="hui-pj-dot" data-tone={tone} />
    <div className="hui-pj-main">
      {kind === 'thread'
        ? <button type="button" className="hui-pj-name" aria-expanded={open} title={thread.fullTask ?? thread.task} onClick={onToggle}>{title}</button>
        : <span className="hui-pj-name" title={entry?.fullTask ?? title}>{title}</span>}
      <span className="hui-pj-sub"><span className="hui-pj-state" data-tone={tone}>{stateLabel(state, t)}</span>
        {[thread?.pr?.number !== undefined && fill(t('prNumber'), { n: thread.pr.number }), named && project.name, about].filter(Boolean).map(text => ` · ${text}`).join('')}</span>
    </div>
    <Cost thread={thread} t={t} />
    <span className="hui-pj-act">{(!open || stays(row)) && <Action {...{ row, onToggle, t }} {...act} />}</span>
    {open && <Detail {...{ row, t }} {...act} />}
  </div>
}

/** A titled list of rows; one row at a time is open in `opened`, which the lists of a page share. Nothing without rows. */
export function List({ title, rows, end, opened, setOpened, ...rest }) {
  if (rows.length === 0) return null
  return <section aria-label={title}>
    {title && <h3 className="hui-pj-head">{title} <span>{rows.length}</span>{end}</h3>}
    {rows.map(row => <Item key={row.key} row={row} open={opened === row.key} onToggle={() => setOpened(opened === row.key ? undefined : row.key)} {...rest} />)}
  </section>
}

/** When a coordinator last did something. */
export const restsSince = (coordinator, now, t) => coordinator.state === 'working' ? t('stateWorking')
  : coordinator.lastTurnAt === undefined ? t('stateIdle') : fill(t('idleSince'), { ago: ago(coordinator.lastTurnAt, now, t) })
