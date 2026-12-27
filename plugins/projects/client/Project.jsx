// One project: its threads left, and at the side its coordinator, spend, quality and setup (0051 p0#3, 2A).
import { useEffect, useState } from 'react'
import { IconCheckOutlineRegular, IconChevronLeftOutlineRegular, IconPlusOutlineRegular, IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { getJson, kept, setBulkArchive, setProjectArchive, useSave } from './api.js'
import { DeleteProject, NewThread } from './dialogs.jsx'
import { Days, Figure, Meter, levelOf } from './numbers.jsx'
import { List, OpenPr, OpenSession, PauseButton, Post, RolloverButton, restsSince } from './rows.jsx'
import { ProjectSettings } from './settings.jsx'
import { contextOf, kilo, money, pausedText, rolloverLimit, shortNames, threadRows } from './state.js'
import { fill, plural } from './words.js'

function Coordinator({ project, data, now, openSession, reload, t }) {
  const coordinator = project.coordinator, archived = project.archivedAt !== undefined, limit = rolloverLimit(data.defaults), used = contextOf(coordinator)
  if (coordinator === undefined) {
    return <section><h2>{t('coordinator')}</h2><p className="hui-pj-note">{t('noCoordinator')}</p>
      {!archived && <div className="hui-pj-buttons"><Post url="/hookah/projects/project/coordinator" body={{ projectId: project.id }} failed="startFailed" busy={t('starting')} reload={reload} t={t}
        aria-label={fill(t('startCoordinatorOf'), { name: project.name })}>{t('startCoordinator')}</Post></div>}</section>
  }
  return <section>
    <h2>{t('coordinator')}<OpenSession kind="quiet" sessionId={coordinator.sessionId} task={t('coordinator')} openSession={openSession} t={t}>{t('open')}</OpenSession></h2>
    {used !== undefined && <Figure value={kilo(used)} level={coordinator.contextHigh ? 'soft' : undefined}>{limit > 0 ? fill(t('ofContext'), { limit: kilo(limit) }) : t('contextWord')}</Figure>}
    {used !== undefined && limit > 0 && <Meter value={used} limit={limit} level={coordinator.contextHigh ? 'soft' : undefined} />}
    <p className="hui-pj-note">{[`${restsSince(coordinator, now, t)}.`,
      // While a rollover runs it says so, with no second Roll over (0127 row 17).
      project.rollover !== undefined ? t('rollingOver') : limit > 0 && !coordinator.contextHigh && fill(t('rollsOverAt'), { limit: kilo(limit) }),
      // Hookah's own waits show here, since dsh lists no job for them (0141 row 6).
      project.prWaits > 0 && plural(t, 'watchingPulls', project.prWaits)].filter(Boolean).join(' ')}</p>
    {coordinator.contextHigh && project.rollover === undefined && !archived && <div className="hui-pj-buttons"><RolloverButton project={project} reload={reload} t={t} /></div>}
  </section>
}

function Spend({ project, t }) {
  const days = project.days ?? [], today = project.todayCost ?? 0, daily = project.budget?.daily, week = of => days.reduce((sum, day) => sum + of(day), 0)
  const parts = [
    { of: day => Math.max(0, day.cost - (day.coordinator ?? 0)), name: cost => fill(t('legendThreads'), { cost: money(cost) }) },
    { of: day => day.coordinator ?? 0, name: cost => fill(t('legendCoordinator'), { cost: money(cost) }) },
  ]
  return <section>
    <h2>{t('spendTitle')}</h2>
    <Figure value={money(today)} level={levelOf(today, daily)}>{daily === undefined ? t('today') : fill(t('todayOf'), { budget: money(daily) })}</Figure>
    {daily > 0 && <Meter value={today} limit={daily} level={levelOf(today, daily)} />}
    {days.length > 0 && <Days days={days} label={t('spend7')} parts={parts} />}
    {days.length > 0 && <p className="hui-pj-key">{parts.map((part, k) => <span key={k}><i data-part={k} />{part.name(week(part.of))}</span>)}</p>}
  </section>
}

/** The last 8 done reports as squares, and a sentence (0128 row 17). */
function Quality({ project, t }) {
  const stats = project.stats ?? {}
  const done = project.threads.filter(thread => thread.lastStatus === 'done' && thread.lastReportAt !== undefined).sort((a, b) => b.lastReportAt - a.lastReportAt).slice(0, 8).reverse()
  const checkOf = thread => thread.check === undefined ? 'none' : thread.check.passed ? 'passed' : 'failed'
  // The route's own flag: a working thread can owe its review too, though its row says Working (0128 row 32).
  const owed = project.threads.filter(thread => thread.reviewOwed).length, checks = Object.values(project.checks ?? {}).some(command => command.trim())
  const about = thread => fill(t(`square_${checkOf(thread)}`), { task: thread.task, turn: thread.turn ?? '?' })
  return <section>
    <h2>{t('qualityTitle')}</h2>
    {done.length > 0 && <div className="hui-pj-squares" role="img" aria-label={`${t('qualityLast')}: ${done.map(about).join('; ')}`}>{done.map(thread => <i key={thread.sessionId} data-check={checkOf(thread)} title={about(thread)} />)}</div>}
    <p className="hui-pj-note">{[checks ? fill(t('firstTry'), { p: stats.firstTryPasses ?? 0, done: stats.doneReports ?? 0 }) : t('firstTryNoCheck'), owed > 0 && plural(t, 'reviewsOwed', owed)].filter(Boolean).join(' ')}</p>
  </section>
}

function Setup({ project, onEdit, t }) {
  const names = shortNames(project.dirs), daily = project.budget?.daily, weekly = project.budget?.weekly
  const checks = project.dirs.map((dir, i) => [names[i], (project.checks?.[dir] ?? '').trim()]).filter(([, command]) => command)
  const budget = [daily !== undefined && fill(t('aDay'), { cost: money(daily) }), weekly !== undefined && fill(t('aWeek'), { cost: money(weekly) })].filter(Boolean)
  const facts = [
    [t(project.dirs.length > 1 ? 'folders' : 'folder'), names.join(', '), project.dirs.join('\n')],
    [t('check'), checks.map(([name, command]) => project.dirs.length > 1 ? `${name}: ${command}` : command).join('\n') || t('none')],
    [t('budgetLabel'), budget.length === 0 ? t('none') : budget.join(', ') + (project.pauseAtBudget ? t('thenPause') : '')],
    ...project.maxOpenThreads === undefined ? [] : [[t('threadList'), fill(t('upTo'), { n: project.maxOpenThreads })]],
  ]
  return <section>
    <h2>{t('setupTitle')}<Button kind="quiet" aria-haspopup="dialog" aria-label={fill(t('settingsOf'), { name: project.name })} onClick={onEdit}>{t('edit')}</Button></h2>
    <dl className="hui-pj-facts">{facts.map(([name, value, title]) => <div key={name}><dt>{name}</dt><dd title={title}>{value}</dd></div>)}</dl>
  </section>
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
const CHECKS = { success: ['prChecksSuccess', 'good'], failure: ['prChecksFailure', 'bad'], pending: ['prChecksPending', 'work'] }
const REVIEW = { approved: 'reviewApproved', 'changes-requested': 'reviewChangesRequested', 'review-required': 'reviewReviewRequired' }

function Pulls({ pulls, t }) {
  if (pulls === undefined) return <p className="hui-pj-note">{t('pullsLoading')}</p>
  return <>
    {[pulls.error, ...pulls.errors ?? []].filter(Boolean).map(note => <Failed key={note}>{fill(t('pullsNotRead'), { reason: note })}</Failed>)}
    {(pulls.items ?? []).length === 0 && pulls.error === undefined && <p className="hui-pj-note">{t('noPulls')}</p>}
    {(pulls.items ?? []).map(pr => { const [checks, tone] = CHECKS[pr.checks] ?? []; return <div key={pr.url} className="hui-pj-row">
      <span className="hui-pj-dot" data-tone={tone ?? 'rest'} />
      <div className="hui-pj-main"><span className="hui-pj-name" title={pr.title}>{`${fill(t('prNumber'), { n: pr.number })} ${pr.title}`}</span>
        <span className="hui-pj-sub">{checks && <span className="hui-pj-state" data-tone={tone}>{t(checks)}</span>}
          {[checks && '', pr.draft && t('draft'), REVIEW[pr.review] && t(REVIEW[pr.review]), pr.author && fill(t('byAuthor'), { author: pr.author }), pr.thread?.task.replace(/\s+/g, ' ')]
            .filter(text => typeof text === 'string').join(' · ')}</span></div>
      <span className="hui-pj-act"><OpenPr url={pr.url} label={fill(t('openPrNumber'), { n: pr.number })} t={t} /></span>
    </div> })}
  </>
}

/** Open | Pull requests | History; one row at a time is open over all of them (0128 row 2). */
function Threads({ project, data, reload, t, ...rest }) {
  const [tab, setTab] = useState('open'), [opened, setOpened] = useState(undefined), pulls = usePulls(project, data.forge === true)
  const { needs, progress } = threadRows([project], { history: false, projectRows: false }), { history } = threadRows([project], { history: true })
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
  const list = { opened, setOpened, defaults: data.defaults, reload, t, ...rest }
  const tabs = [['open', fill(t('filterOpen'), { n: needs.length + progress.length })],
    ...data.forge === true ? [['pulls', pulls?.items === undefined ? t('pullList') : fill(t('filterPulls'), { n: pulls.items.length })]] : [],
    ['history', fill(t('filterHistory'), { n: history.length })]]
  return <>
    <div className="hui-pj-tabs" role="group" aria-label={t('threadList')}>{tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
    {tab === 'open' && <>
      <List title={t('needsYou')} rows={needs} {...list} />
      <List title={t('inProgress')} rows={progress} {...list} />
      {needs.length + progress.length === 0 && <p className="hui-pj-note">{t('noThreads')}</p>}
    </>}
    {tab === 'pulls' && <Pulls pulls={pulls} t={t} />}
    {tab === 'history' && <>
      {/* Every resolved thread at once (0130 row 8). */}
      {resolved.length > 0 && <div className="hui-pj-buttons hui-pj-end"><Button kind="quiet" aria-haspopup="dialog" onClick={() => setBulkArchive({ threads: resolved })}>{t('archiveResolved')}</Button></div>}
      <List rows={history} {...list} />
      {history.length === 0 && <p className="hui-pj-note">{t('noHistory')}</p>}
    </>}
  </>
}

export function Project({ project, data, onBack, reload, t, ...rest }) {
  const [dialog, setDialog] = useState(undefined), close = () => setDialog(undefined)
  const archived = project.archivedAt !== undefined, rules = project.ruleProposals ?? [], all = { project, data, reload, t, ...rest }
  return <>
    <button type="button" className="hui-pj-back" onClick={onBack}><IconChevronLeftOutlineRegular size={14} aria-hidden="true" />{t('title')}</button>
    <header className="hui-pj-top"><h1>{project.name}</h1>
      {archived ? <Post url="/hookah/projects/project/archive" body={{ projectId: project.id, archived: false }} failed="unarchiveFailed" reload={reload} t={t} aria-label={fill(t('unarchiveOf'), { name: project.name })}>{t('unarchive')}</Post> : <>
        <PauseButton project={project} reload={reload} t={t} kind={project.pausedAt === undefined ? 'quiet' : 'line'} bare={project.pausedAt === undefined} />
        <Button kind="quiet" bare icon={<IconSettingsOutlineRegular size={14} />} aria-haspopup="dialog" aria-label={fill(t('settingsOf'), { name: project.name })} onClick={() => setDialog('settings')}>{t('settings')}</Button>
        {/* A paused project starts nothing until Resume (0126 row 7). */}
        {project.pausedAt === undefined && <Button kind="main" icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => setDialog('thread')}>{t('newThread')}</Button>}
      </>}</header>
    {project.pausedAt !== undefined && <p className="hui-pj-sub"><span className="hui-pj-state" data-tone="ask">{pausedText(project, t)}</span></p>}
    <div className="hui-pj-columns">
      <div>
        {rules.length > 0 && <section aria-label={t('rulesTitle')}><h3 className="hui-pj-head">{t('rulesTitle')} <span>{rules.length}</span></h3>
          <p className="hui-pj-note">{t('rulesCaption')}</p>{rules.map(proposal => <Rule key={proposal.id} project={project} proposal={proposal} reload={reload} t={t} />)}</section>}
        <Threads {...all} />
      </div>
      <aside className="hui-pj-rail"><Coordinator {...all} /><Spend project={project} t={t} /><Quality project={project} t={t} />
        <Setup project={project} onEdit={() => setDialog('settings')} t={t} /></aside>
    </div>
    {/* Archiving a project runs in `kept`, like a thread's, so dsh unmounting the page keeps it (0128 row 29). */}
    {dialog === 'settings' && <ProjectSettings project={project} forge={data.forge === true} subagentModels={data.subagentModels} onClose={close} onSaved={reload} t={t}
      onDialog={name => name === 'archive' ? (close(), setProjectArchive({ projectId: project.id })) : setDialog(name)} />}
    {dialog === 'delete' && <DeleteProject project={project} onClose={close} onSaved={reload} t={t} />}
    {dialog === 'thread' && <NewThread project={project} onClose={close} onSaved={reload} t={t} />}
  </>
}
