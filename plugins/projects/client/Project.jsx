// One project: its figures, then its threads, pull requests and what is done, in sections that fold (0162 row 6, spec 0164).
import { useEffect, useState } from 'react'
import { IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconPlusOutlineRegular, IconRightUpOutlineRegular, IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { getJson, setBulkArchive, setDialog, setProjectArchive, useSave } from './api.js'
import { DeleteProject, NewThread } from './dialogs.jsx'
import { Cell, Ring, Strip, Week, levelOf } from './numbers.jsx'
import { Item, Mark, OpenPr, PauseButton, Post, RolloverButton, StartCoordinator, restsSince } from './rows.jsx'
import { ProjectSettings } from './settings.jsx'
import { HISTORY, contextOf, kilo, money, pausedText, rolloverLimit, threadRows } from './state.js'
import { fill, plural } from './words.js'

/** When it last worked, when a new one takes over, and Hookah's own waits, since dsh lists no job for them (0141 row 6). */
const aboutCoordinator = ({ coordinator, prWaits }, limit, now, t) => [`${restsSince(coordinator, now, t)}.`, limit > 0 && fill(t('rollsOverAt'), { limit: kilo(limit) }), prWaits > 0 && plural(t, 'watchingPulls', prWaits)].filter(Boolean).join(' ')
/** A paused project's coordinator is not rolled over by the host. */
const rollsOver = project => project.coordinator.contextHigh && project.coordinator.state !== 'archived' && project.rollover === undefined && project.pausedAt === undefined && project.archivedAt === undefined

/** On a project's own page: its context against the size a new one takes over at; its name opens its session, and the whole figure is the target. */
function Coordinator({ project, data, now, openSession, reload, t }) {
  const coordinator = project.coordinator, limit = rolloverLimit(project), used = contextOf(coordinator), archived = coordinator?.state === 'archived'
  if (coordinator === undefined) return <Cell name={t('coordinator')} value={<>{t('nobody')}<span className="hui-pj-sr">. {t('noCoordinator')}</span></>} about={t('noCoordinator')}>{project.archivedAt === undefined && <StartCoordinator project={project} reload={reload} t={t} />}</Cell>
  const about = archived ? t('noCoordinator') : aboutCoordinator(project, limit, now, t)
  return <Cell about={about} level={archived ? undefined : levelOf(used, limit)}
    name={<button type="button" className="hui-pj-to" aria-label={`${fill(t('openSessionOf'), { task: t('coordinator') })}. ${about}`} onClick={() => openSession(coordinator.sessionId)}>{t('coordinator')}<IconRightUpOutlineRegular size={13} aria-hidden="true" /></button>}
    value={archived ? t('stateArchived') : used === undefined ? t(coordinator.state === 'working' ? 'stateWorking' : 'stateIdle') : kilo(used)}
    // While a rollover runs it says so, with no second Roll over (0127 row 17).
    words={!archived && (project.rollover !== undefined ? t('takingOver') : used !== undefined && (limit > 0 ? fill(t('ofContext'), { limit: kilo(limit) }) : t('contextWord')))}>
    {archived ? null : rollsOver(project) ? <RolloverButton project={project} reload={reload} t={t} /> : used !== undefined && limit > 0 && <Ring value={used} limit={limit} />}
  </Cell>
}

const hasCheck = project => Object.values(project.checks ?? {}).some(command => command.trim())

/** The last 8 done reports as squares (0128 row 17). */
function FirstTry({ project, t }) {
  const { firstTryPasses = 0, doneReports = 0 } = project.stats ?? {}, checks = hasCheck(project)
  const done = project.threads.filter(thread => thread.lastStatus === 'done' && thread.lastReportAt !== undefined).sort((a, b) => b.lastReportAt - a.lastReportAt).slice(0, 8).reverse()
  const checkOf = thread => thread.check === undefined ? 'none' : thread.check.passed ? 'passed' : 'failed'
  const about = thread => fill(t(`square_${checkOf(thread)}`), { task: thread.task, turn: thread.turn ?? '?' })
  if (!checks || doneReports === 0) return <Cell name={t('firstTry')} value={<small>{t(checks ? 'noReports' : 'noCheckSet')}</small>} />
  return <Cell name={t('firstTry')} value={`${Math.round(100 * firstTryPasses / doneReports)}%`} words={fill(t('ofN'), { n: doneReports })}>
    {done.length > 0 && <span className="hui-pj-squares" role="img" aria-label={`${t('qualityLast')}: ${done.map(about).join('; ')}`}>{done.map(thread => <i key={thread.sessionId} data-check={checkOf(thread)} title={about(thread)} />)}</span>}</Cell>
}

const spentBy = project => {
  const days = project.days ?? [], week = of => days.reduce((sum, day) => sum + of(day), 0)
  return { days, today: project.todayCost ?? 0, daily: project.budget?.daily, week: week(day => day.cost), led: week(day => day.coordinator ?? 0) }
}

/** One figure in a line of text. */
const One = ({ name, value, level, words, about }) => <span className="hui-pj-one" title={about}>{name} {value && <b data-level={level}>{value}</b>}{words && <> {words}</>}</span>

/** The one thing an archived project offers. */
const Unarchive = ({ project, reload, t }) => <Post url="/hookah/projects/project/archive" body={{ projectId: project.id, archived: false }} failed="unarchiveFailed" reload={reload} t={t} aria-label={fill(t('unarchiveOf'), { name: project.name })}>{t('unarchive')}</Post>

/** In its coordinator's session: one line of figures, which ends in what can be done to the whole project (0164 row 5). */
function Line({ project, data, now, reload, t }) {
  const { today, daily, week, led } = spentBy(project), limit = rolloverLimit(project), used = contextOf(project.coordinator), turns = project.rollover !== undefined
  const { firstTryPasses = 0, doneReports = 0 } = project.stats ?? {}, paused = project.pausedAt !== undefined
  return <div className="hui-pj-line" role="group" aria-label={t('figures')}>
    <One name={t('today')} value={money(today)} level={levelOf(today, daily)} words={daily !== undefined && fill(t('ofBudget'), { budget: money(daily) })} />
    <One name={t('week7')} value={money(week)} about={led > 0 ? fill(t('coordinatorPart'), { cost: money(led) }) : undefined} />
    {project.coordinator.state === 'archived' ? <One name={t('coordinator')} value={t('stateArchived')} about={t('noCoordinator')} />
      : (used !== undefined || turns) && <One name={t('context')} value={used !== undefined && kilo(used)} level={levelOf(used, limit)} about={aboutCoordinator(project, limit, now, t)} words={turns ? t('takingOver') : limit > 0 && fill(t('ofLimit'), { limit: kilo(limit) })} />}
    {hasCheck(project) && doneReports > 0 && <One name={t('firstTryShort')} value={`${Math.round(100 * firstTryPasses / doneReports)}%`} about={fill(t('ofReports'), { n: doneReports })} />}
    <span className="hui-pj-ends">
      {rollsOver(project) && <RolloverButton project={project} reload={reload} t={t} />}
      {project.archivedAt !== undefined ? <Unarchive {...{ project, reload, t }} /> : <PauseButton project={project} reload={reload} t={t} kind={paused ? 'line' : 'quiet'} />}
    </span>
  </div>
}

function Figures({ project, t, ...rest }) {
  const { days, today, daily, week, led } = spentBy(project)
  return <Strip label={t('figures')}>
    <Coordinator project={project} t={t} {...rest} />
    <Cell name={t('today')} value={money(today)} level={levelOf(today, daily)} words={daily !== undefined && fill(t('ofBudget'), { budget: money(daily) })}>{days.length > 0 && <Week days={days} label={t('spend7')} />}</Cell>
    <Cell name={t('week')} value={money(week)} words={led > 0 && fill(t('coordinatorPart'), { cost: money(led) })} />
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

function Pulls({ notes, items, t }) {
  return <>
    {notes.map(note => <Failed key={note}>{fill(t('pullsNotRead'), { reason: note })}</Failed>)}
    {items.map(pr => {
      // Failed checks first, as in the sidebar; then the approval, then the checks (0162 row 9).
      const bad = pr.checks === 'failure', approved = pr.review === 'approved', words = [CHECKS[pr.checks], REVIEW[pr.review]].filter(Boolean).map(key => t(key))
      const [first, ...more] = [...approved && !bad ? words.reverse() : words, pr.draft && t('draft'), pr.author && fill(t('byAuthor'), { author: pr.author }), pr.thread?.task.replace(/\s+/g, ' ')].filter(Boolean)
      return <div key={pr.url} className="hui-pj-row" data-line="">
        <Mark tone={bad ? 'bad' : approved ? 'good' : 'request'} />
        <div className="hui-pj-main"><span className="hui-pj-name" title={pr.title}>{pr.title}</span><span className="hui-pj-nr">{fill(t('prNumber'), { n: pr.number })}</span>
          <span className="hui-pj-act"><OpenPr kind="quiet" url={pr.url} label={fill(t('openPrNumber'), { n: pr.number })} t={t} /></span></div>
        <span className="hui-pj-facts"><span className="hui-pj-wide" title={[first, ...more].join(' · ')}><span className="hui-pj-state" data-tone={bad ? 'bad' : undefined}>{first}</span>{more.map(text => ` · ${text}`).join('')}</span></span>
      </div>
    })}
  </>
}

/** A heading that folds its rows, with `end` at the right while they show. */
function Section({ title, count, open, onToggle, end, calm, children }) {
  const Icon = open ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular
  return <section className="hui-pj-list" aria-label={title} data-calm={calm ? '' : undefined} data-folded={open ? undefined : ''}>
    <h3 className="hui-pj-head"><button type="button" className="hui-pj-fold" aria-expanded={open} onClick={onToggle}>{title} {count !== undefined && <span>{count}</span>}<Icon size={13} aria-hidden="true" /></button>{open && end}</h3>
    {open && children}
  </section>
}

/** Needs you, In progress, Pull requests and Done, one table (0164 rows 1, 4). One row at a time is open over all of them (0128 row 2). */
export function Threads({ project, data, asking, reload, t, ...rest }) {
  const [folds, setFolds] = useState({}), [opened, setOpened] = useState(undefined), pulls = usePulls(project, data.forge === true)
  const { needs: all, progress } = threadRows([project], { history: false, projectRows: false, asking }), { history } = threadRows([project], { history: true })
  // In its own session the coordinator's question stands in the input field below.
  const needs = all.filter(row => row.kind !== 'coordinator'), resolved = history.filter(row => row.state === 'resolved').map(row => row.thread)
  const items = pulls?.items ?? [], notes = [pulls?.error, ...pulls?.errors ?? []].filter(Boolean)
  const toggle = row => {
    setOpened(opened === row.key ? undefined : row.key)
    // A thread that starts does not fold Done away over the row being read.
    if (HISTORY.includes(row.state)) setFolds(all => ({ ...all, done: true }))
  }
  const rows = list => list.map(row => <Item key={row.key} line row={row} open={opened === row.key} onToggle={() => toggle(row)} {...{ reload, t, ...rest }} />)
  const fold = (id, start) => { const open = folds[id] ?? start; return { open, onToggle: () => setFolds(all => ({ ...all, [id]: !open })) } }
  return <div className="hui-pj-sections">
    {needs.length > 0 && <Section title={t('needsYou')} count={needs.length} {...fold('needs', true)}>{rows(needs)}</Section>}
    {progress.length > 0 && <Section title={t('inProgress')} count={progress.length} {...fold('progress', true)}>{rows(progress)}</Section>}
    {items.length + notes.length > 0 && <Section title={t('pullList')} count={pulls.items?.length} {...fold('pulls', notes.length > 0)}><Pulls {...{ notes, items, t }} /></Section>}
    {history.length > 0 && <Section calm title={t('doneList')} count={history.length} {...fold('done', needs.length + progress.length === 0)}
      // Every resolved thread at once (0130 row 8).
      end={resolved.length > 0 && <Button kind="quiet" aria-haspopup="dialog" onClick={() => setBulkArchive({ threads: resolved })}>{t('archiveResolved')}</Button>}>{rows(history)}</Section>}
    {needs.length + progress.length + items.length + notes.length + history.length === 0 && !(data.forge === true && pulls === undefined) && <p className="hui-pj-note">{t('noThreads')}</p>}
  </div>
}

/** `Dialogs` draws them, whichever place they are opened from. */
export const openDialog = (project, dialog) => setDialog({ projectId: project.id, dialog })

/** The dialogs a project's pages open by name: its settings, what those lead to, and a new thread. */
export function ProjectDialogs({ project, data, dialog, reload, t }) {
  const close = () => setDialog(undefined), all = { project, onClose: close, onSaved: reload, t }
  if (dialog === 'delete') return <DeleteProject {...all} />
  if (dialog === 'thread') return <NewThread {...all} />
  // Archiving a project runs in `kept`, like a thread's, so dsh unmounting the page keeps it (0128 row 29).
  return dialog === 'settings' && <ProjectSettings shared={data.defaults} forge={data.forge === true} subagentModels={data.subagentModels} {...all}
    onDialog={name => name === 'archive' ? (close(), setProjectArchive({ projectId: project.id })) : openDialog(project, name)} />
}

/** Rules the coordinator proposes, if any. */
function Rules({ project, reload, t }) {
  const rules = project.ruleProposals ?? []
  return rules.length > 0 && <section aria-label={t('rulesTitle')}><h3 className="hui-pj-head">{t('rulesTitle')} <span>{rules.length}</span></h3>
    <p className="hui-pj-note">{t('rulesCaption')}</p>{rules.map(proposal => <Rule key={proposal.id} project={project} proposal={proposal} reload={reload} t={t} />)}</section>
}
const Paused = ({ project, t }) => project.pausedAt !== undefined && <p className="hui-pj-sub"><span className="hui-pj-state" data-tone="ask">{pausedText(project, t)}</span></p>

/** As the view of its coordinator's session, whose header has the name, the way out and the settings (0163 row 5, 0164 rows 5, 6). */
export const Inside = props => <><h1 className="hui-pj-sr">{props.project.name}</h1><Line {...props} /><Paused {...props} /><Rules {...props} /><Threads {...props} /></>

/** On a page of its own, where no session shows it. */
export function Project({ project, data, onBack, reload, t, ...rest }) {
  const archived = project.archivedAt !== undefined, all = { project, data, reload, t, ...rest }
  return <>
    <button type="button" className="hui-pj-back" onClick={onBack}><IconChevronLeftOutlineRegular size={14} aria-hidden="true" />{t('title')}</button>
    <header className="hui-pj-top"><h1>{project.name}</h1>
      {archived ? <Unarchive {...{ project, reload, t }} />
        : <PauseButton project={project} reload={reload} t={t} kind={project.pausedAt === undefined ? 'quiet' : 'line'} bare={project.pausedAt === undefined} />}
      <Button kind="quiet" bare icon={<IconSettingsOutlineRegular size={14} />} aria-haspopup="dialog" aria-label={fill(t('settingsOf'), { name: project.name })} onClick={() => openDialog(project, 'settings')}>{t('settings')}</Button>
      {/* A paused project starts nothing until Resume (0126 row 7). */}
      {!archived && project.pausedAt === undefined && <Button kind="main" icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => openDialog(project, 'thread')}>{t('newThread')}</Button>}</header>
    <Paused {...all} />
    <Figures {...all} />
    <Rules {...all} />
    <Threads {...all} />
  </>
}
