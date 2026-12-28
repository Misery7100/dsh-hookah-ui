// One project: a strip of figures, then its threads, pull requests and history (0162 row 6).
import { useEffect, useState } from 'react'
import { IconCheckOutlineRegular, IconChevronLeftOutlineRegular, IconPlusOutlineRegular, IconRightUpOutlineRegular, IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { getJson, kept, setBulkArchive, setProjectArchive, useSave } from './api.js'
import { DeleteProject, NewThread } from './dialogs.jsx'
import { Cell, Ring, Strip, Week, levelOf } from './numbers.jsx'
import { List, Mark, OpenPr, PauseButton, Post, RolloverButton, StartCoordinator, restsSince } from './rows.jsx'
import { ProjectSettings } from './settings.jsx'
import { contextOf, isWorking, kilo, money, pausedText, rolloverLimit, threadRows } from './state.js'
import { fill, plural } from './words.js'

/** The coordinator's context against the size a new one takes over at; its name opens its session, and the whole figure is the target. */
function Coordinator({ project, data, now, inside, openSession, reload, t }) {
  const coordinator = project.coordinator, live = project.archivedAt === undefined, limit = rolloverLimit(data.defaults), used = contextOf(coordinator), archived = coordinator?.state === 'archived'
  if (coordinator === undefined) return <Cell name={t('coordinator')} value={<>{t('nobody')}<span className="hui-pj-sr">. {t('noCoordinator')}</span></>} about={t('noCoordinator')}>{live && <StartCoordinator project={project} reload={reload} t={t} />}</Cell>
  const about = archived ? t('noCoordinator') : [`${restsSince(coordinator, now, t)}.`, limit > 0 && fill(t('rollsOverAt'), { limit: kilo(limit) }),
    // Hookah's own waits show here, since dsh lists no job for them (0141 row 6).
    project.prWaits > 0 && plural(t, 'watchingPulls', project.prWaits)].filter(Boolean).join(' ')
  return <Cell about={about} level={archived ? undefined : levelOf(used, limit)}
    name={inside ? t('coordinator') : <button type="button" className="hui-pj-to" aria-label={`${fill(t('openSessionOf'), { task: t('coordinator') })}. ${about}`} onClick={() => openSession(coordinator.sessionId)}>{t('coordinator')}<IconRightUpOutlineRegular size={13} aria-hidden="true" /></button>}
    value={archived ? t('stateArchived') : used === undefined ? t(coordinator.state === 'working' ? 'stateWorking' : 'stateIdle') : kilo(used)}
    // While a rollover runs it says so, with no second Roll over (0127 row 17).
    words={!archived && (project.rollover !== undefined ? t('takingOver') : used !== undefined && (limit > 0 ? fill(t('ofContext'), { limit: kilo(limit) }) : t('contextWord')))}>
    {/* A paused project's coordinator is not rolled over by the host. */}
    {archived ? null : coordinator.contextHigh && project.rollover === undefined && project.pausedAt === undefined && live ? <RolloverButton project={project} reload={reload} t={t} /> : used !== undefined && limit > 0 && <Ring value={used} limit={limit} />}
  </Cell>
}

/** The last 8 done reports as squares (0128 row 17). */
function FirstTry({ project, t }) {
  const { firstTryPasses = 0, doneReports = 0 } = project.stats ?? {}, checks = Object.values(project.checks ?? {}).some(command => command.trim())
  const done = project.threads.filter(thread => thread.lastStatus === 'done' && thread.lastReportAt !== undefined).sort((a, b) => b.lastReportAt - a.lastReportAt).slice(0, 8).reverse()
  const checkOf = thread => thread.check === undefined ? 'none' : thread.check.passed ? 'passed' : 'failed'
  const about = thread => fill(t(`square_${checkOf(thread)}`), { task: thread.task, turn: thread.turn ?? '?' })
  if (!checks || doneReports === 0) return <Cell name={t('firstTry')} value={<small>{t(checks ? 'noReports' : 'noCheckSet')}</small>} />
  return <Cell name={t('firstTry')} value={`${Math.round(100 * firstTryPasses / doneReports)}%`} words={fill(t('ofN'), { n: doneReports })}>
    {done.length > 0 && <span className="hui-pj-squares" role="img" aria-label={`${t('qualityLast')}: ${done.map(about).join('; ')}`}>{done.map(thread => <i key={thread.sessionId} data-check={checkOf(thread)} title={about(thread)} />)}</span>}</Cell>
}

function Figures({ project, t, ...rest }) {
  const days = project.days ?? [], today = project.todayCost ?? 0, daily = project.budget?.daily, week = of => days.reduce((sum, day) => sum + of(day), 0), led = week(day => day.coordinator ?? 0)
  return <Strip label={t('figures')}>
    <Coordinator project={project} t={t} {...rest} />
    <Cell name={t('today')} value={money(today)} level={levelOf(today, daily)} words={daily !== undefined && fill(t('ofBudget'), { budget: money(daily) })}>{days.length > 0 && <Week days={days} label={t('spend7')} />}</Cell>
    <Cell name={t('week')} value={money(week(day => day.cost))} words={led > 0 && fill(t('coordinatorPart'), { cost: money(led) })} />
    <FirstTry project={project} t={t} />
  </Strip>
}

/** One rule the coordinator proposes: its text, why, where it was seen, and the owner's answer (0140 row 8). */
function Rule({ project, proposal, reload, t }) {
  const [state, save] = useSave('/hookah/projects/rule')
  const answer = async action => { if (await save({ projectId: project.id, id: proposal.id, action }) !== undefined) reload() }
  const seen = proposal.tasks.map(task => task.length > 60 ? `${task.slice(0, 59)}…` : task).join('; ')
  return <div className="hui-pj-rule">
    <p>{proposal.rule}</p>
    <p className="hui-pj-note">{[t(proposal.for === 'reviews' ? 'ruleForReviews' : 'ruleForThreads'), fill(t('ruleWhy'), { why: proposal.why }), `${t('ruleSeenIn')} ${seen}`].join(' · ')}</p>
    <div className="hui-pj-buttons">
      <Button icon={<IconCheckOutlineRegular size={14} />} disabled={state.saving} onClick={() => answer('add')}>{t('ruleAdd')}</Button>
      <Button kind="quiet" disabled={state.saving} onClick={() => answer('dismiss')}>{t('ruleDismiss')}</Button>
      {state.error !== undefined && <Failed>{fill(t('ruleFailed'), { reason: state.error })}</Failed>}
    </div>
  </div>
}

/** The open pull requests the owner wrote or is asked to review, read every 60 s while the page shows (0105 row 16). */
function usePulls(project, forge) {
  const [state, setState] = useState(undefined)
  useEffect(() => {
    if (!forge) return undefined
    let live = true
    const read = () => getJson(`/hookah/projects/pulls?project=${encodeURIComponent(project.id)}`).then(body => { if (live) setState(body) }, error => { if (live) setState({ error: error.message }) })
    read()
    const timer = setInterval(read, 60_000)
    return () => { live = false; clearInterval(timer) }
  }, [project.id, forge])
  return state
}
const CHECKS = { success: 'prChecksSuccess', failure: 'prChecksFailure', pending: 'prChecksPending' }
const REVIEW = { approved: 'reviewApproved', 'changes-requested': 'reviewChangesRequested', 'review-required': 'reviewReviewRequired' }

function Pulls({ pulls, t }) {
  if (pulls === undefined) return <p className="hui-pj-note">{t('pullsLoading')}</p>
  return <>
    {[pulls.error, ...pulls.errors ?? []].filter(Boolean).map(note => <Failed key={note}>{fill(t('pullsNotRead'), { reason: note })}</Failed>)}
    {(pulls.items ?? []).length === 0 && pulls.error === undefined && <p className="hui-pj-note">{t('noPulls')}</p>}
    <div className="hui-pj-list">{(pulls.items ?? []).map(pr => {
      // Failed checks first, as in the sidebar; then the approval, then the checks (0162 row 9).
      const bad = pr.checks === 'failure', approved = pr.review === 'approved', words = [CHECKS[pr.checks], REVIEW[pr.review]].filter(Boolean).map(key => t(key))
      const [first, ...more] = [...approved && !bad ? words.reverse() : words, pr.draft && t('draft'), pr.author && fill(t('byAuthor'), { author: pr.author }), pr.thread?.task.replace(/\s+/g, ' ')].filter(Boolean)
      return <div key={pr.url} className="hui-pj-row">
        <Mark tone={bad ? 'bad' : approved ? 'good' : 'request'} />
        <div className="hui-pj-main"><span className="hui-pj-name" title={pr.title}>{`${fill(t('prNumber'), { n: pr.number })} ${pr.title}`}</span>
          <span className="hui-pj-sub"><span className="hui-pj-state" data-tone={bad ? 'bad' : undefined}>{first}</span>{more.map(text => ` · ${text}`).join('')}</span></div>
        <span className="hui-pj-act"><OpenPr url={pr.url} label={fill(t('openPrNumber'), { n: pr.number })} t={t} /></span>
      </div>
    })}</div>
  </>
}

/** Open | Pull requests | History; in a coordinator's session the first is called Threads. One row at a time is open over all of them (0128 row 2). */
function Threads({ project, data, asking, inside, reload, t, ...rest }) {
  const [tab, setTab] = useState('open'), [opened, setOpened] = useState(undefined), pulls = usePulls(project, data.forge === true)
  const { needs: all, progress } = threadRows([project], { history: false, projectRows: false, asking }), { history } = threadRows([project], { history: true })
  // In its own session the coordinator's question stands in the input field below.
  const needs = inside ? all.filter(row => row.kind !== 'coordinator') : all
  const resolved = history.filter(row => row.state === 'resolved').map(row => row.thread)
  // The way back from a thread's session opens its row once, on History when it is there (0129 row 6).
  useEffect(() => {
    const focus = kept.focus, old = history.some(row => row.key === focus)
    if (focus === undefined) return
    kept.focus = undefined
    if (!old && ![...needs, ...progress].some(row => row.key === focus)) return
    setTab(old ? 'history' : 'open')
    setOpened(focus)
    setTimeout(() => globalThis.document?.querySelector?.('.hui-pj-name[aria-expanded="true"]')?.scrollIntoView?.({ block: 'center' }))
  })
  const list = { opened, setOpened, reload, t, ...rest }
  const tabs = [['open', fill(t(inside ? 'filterThreads' : 'filterOpen'), { n: needs.length + progress.length })],
    ...data.forge === true ? [['pulls', pulls?.items === undefined ? t('pullList') : fill(t('filterPulls'), { n: pulls.items.length })]] : [],
    ['history', fill(t('filterHistory'), { n: history.length })]]
  return <>
    <div className="hui-pj-tabs" role="group" aria-label={t('threadList')}>{tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
    {tab === 'open' && <div className="hui-pj-table">
      <List title={t('needsYou')} rows={needs} {...list} />
      <List title={t('inProgress')} rows={progress} {...list} />
      {needs.length + progress.length === 0 && <p className="hui-pj-note">{t('noThreads')}</p>}
    </div>}
    {tab === 'pulls' && <Pulls pulls={pulls} t={t} />}
    {tab === 'history' && <>
      {/* Every resolved thread at once (0130 row 8). */}
      {resolved.length > 0 && <div className="hui-pj-buttons hui-pj-end"><Button kind="quiet" aria-haspopup="dialog" onClick={() => setBulkArchive({ threads: resolved })}>{t('archiveResolved')}</Button></div>}
      <List rows={history} {...list} />
      {history.length === 0 && <p className="hui-pj-note">{t('noHistory')}</p>}
    </>}
  </>
}

/** '3 need you · 2 working', where the page has the project's name. */
function Summary({ project, asking, t }) {
  const { needs, progress } = threadRows([project], { history: false, projectRows: false, asking }), waits = needs.filter(row => row.kind !== 'coordinator').length, works = progress.filter(isWorking).length
  return <p className="hui-pj-sub hui-pj-sum">{waits > 0 && <span className="hui-pj-state" data-tone="ask">{plural(t, 'needYou', waits)}</span>}{waits > 0 && works > 0 && ' · '}{works > 0 ? fill(t('workingCount'), { n: works }) : waits === 0 && t('nothingWorks')}</p>
}

/** `inside`: as the view of its coordinator's session, whose header has the name and the way out (0163 row 5). */
export function Project({ project, data, onBack, inside, reload, t, ...rest }) {
  const [dialog, setDialog] = useState(undefined), close = () => setDialog(undefined)
  const archived = project.archivedAt !== undefined, rules = project.ruleProposals ?? [], all = { project, data, inside, reload, t, ...rest }
  return <>
    {!inside && <button type="button" className="hui-pj-back" onClick={onBack}><IconChevronLeftOutlineRegular size={14} aria-hidden="true" />{t('title')}</button>}
    <header className="hui-pj-top"><h1 className={inside ? 'hui-pj-sr' : undefined}>{project.name}</h1>{inside && <Summary {...all} />}
      {archived ? <Post url="/hookah/projects/project/archive" body={{ projectId: project.id, archived: false }} failed="unarchiveFailed" reload={reload} t={t} aria-label={fill(t('unarchiveOf'), { name: project.name })}>{t('unarchive')}</Post>
        : <PauseButton project={project} reload={reload} t={t} kind={project.pausedAt === undefined ? 'quiet' : 'line'} bare={project.pausedAt === undefined} />}
      <Button kind="quiet" bare icon={<IconSettingsOutlineRegular size={14} />} aria-haspopup="dialog" aria-label={fill(t('settingsOf'), { name: project.name })} onClick={() => setDialog('settings')}>{t('settings')}</Button>
      {/* A paused project starts nothing until Resume (0126 row 7); in its session the coordinator starts them (0163 row 5). */}
      {!archived && !inside && project.pausedAt === undefined && <Button kind="main" icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => setDialog('thread')}>{t('newThread')}</Button>}</header>
    {project.pausedAt !== undefined && <p className="hui-pj-sub"><span className="hui-pj-state" data-tone="ask">{pausedText(project, t)}</span></p>}
    <Figures {...all} />
    {rules.length > 0 && <section aria-label={t('rulesTitle')}><h3 className="hui-pj-head">{t('rulesTitle')} <span>{rules.length}</span></h3>
      <p className="hui-pj-note">{t('rulesCaption')}</p>{rules.map(proposal => <Rule key={proposal.id} project={project} proposal={proposal} reload={reload} t={t} />)}</section>}
    <Threads {...all} />
    {/* Archiving a project runs in `kept`, like a thread's, so dsh unmounting the page keeps it (0128 row 29). */}
    {dialog === 'settings' && <ProjectSettings project={project} forge={data.forge === true} subagentModels={data.subagentModels} onClose={close} onSaved={reload} t={t}
      onDialog={name => name === 'archive' ? (close(), setProjectArchive({ projectId: project.id })) : setDialog(name)} />}
    {dialog === 'delete' && <DeleteProject project={project} onClose={close} onSaved={reload} t={t} />}
    {dialog === 'thread' && <NewThread project={project} onClose={close} onSaved={reload} t={t} />}
  </>
}
