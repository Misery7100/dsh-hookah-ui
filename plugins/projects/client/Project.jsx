// One project: its threads, pull requests and what is done, and beside them its state (spec 0167).
import { Fragment, useEffect, useLayoutEffect, useState } from 'react'
import { IconCheckOutlineRegular, IconChevronLeftOutlineRegular, IconPlusOutlineRegular, IconSearchOutlineRegular, IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed } from '../../../kit/kit.jsx'
import { getJson, kept, setBulkArchive, setDialog, setProjectArchive, useSave } from './api.js'
import { DeleteProject, NewThread } from './dialogs.jsx'
import { Meter, Week, Weekdays, levelOf } from './numbers.jsx'
import { Beside, Item, OpenPr, OpenSession, PauseButton, Post, RolloverButton, StartCoordinator, Track, pullWords, restsSince } from './rows.jsx'
import { ProjectSettings } from './settings.jsx'
import { contextOf, dayGroup, goingOn, isWorking, kilo, money, pausedText, rolloverLimit, threadRows } from './state.js'
import { fill, plural } from './words.js'

/** A paused project's coordinator is not rolled over by the host. */
const rollsOver = project => project.coordinator?.contextHigh && project.coordinator.state !== 'archived' && project.rollover === undefined && project.pausedAt === undefined && project.archivedAt === undefined

/** What it does or waits for, when a new one takes over, and Hookah's own waits, since dsh lists no job for them (0141 row 6). */
function aboutCoordinator(project, coordinator, asking, limit, now, t) {
  const { prWaits } = project, working = threadRows([project], { history: false, projectRows: false, asking }).progress.filter(isWorking).length
  if (project.rollover !== undefined) return t('takingOver')
  const rests = working > 0 && coordinator.state !== 'working' && goingOn(coordinator, t) === undefined ? plural(t, 'waitsThreads', working) : restsSince(coordinator, now, t)
  return [`${rests}.`, limit > 0 && fill(t('rollsOverAt'), { limit: kilo(limit) }), prWaits > 0 && plural(t, 'watchingPulls', prWaits)].filter(Boolean).join(' ')
}

/** One part of the state: its name, a figure with a few words, and what belongs to it. */
const Part = ({ name, value, words, level, children }) => <section className="hui-pj-part"><h3>{name}</h3>
  <p className="hui-pj-figure"><b data-level={level}>{value}</b>{words && <> <span>{words}</span></>}</p>{children}</section>

/** The last 8 done reports as squares (0128 row 17). */
function FirstTry({ project, t }) {
  const { firstTryPasses = 0, doneReports = 0 } = project.stats ?? {}
  if (!Object.values(project.checks ?? {}).some(command => command.trim()) || doneReports === 0) return null
  const done = project.threads.filter(thread => thread.lastStatus === 'done' && thread.lastReportAt !== undefined).sort((a, b) => b.lastReportAt - a.lastReportAt).slice(0, 8).reverse()
  const checkOf = thread => thread.check === undefined ? 'none' : thread.check.passed ? 'passed' : 'failed'
  const about = thread => fill(t(`square_${checkOf(thread)}`), { task: thread.task, turn: thread.turn ?? '?' })
  return <Part name={t('firstTry')} value={`${Math.round(100 * firstTryPasses / doneReports)}%`} words={fill(t('ofReports'), { n: doneReports })}>
    {done.length > 0 && <span className="hui-pj-squares" role="img" aria-label={`${t('qualityLast')}: ${done.map(about).join('; ')}`}>{done.map(thread => <i key={thread.sessionId} data-check={checkOf(thread)} title={about(thread)} />)}</span>}</Part>
}

/** The one thing an archived project offers. */
const Unarchive = ({ project, reload, t }) => <Post url="/hookah/projects/project/archive" body={{ projectId: project.id, archived: false }} failed="unarchiveFailed" reload={reload} t={t} aria-label={fill(t('unarchiveOf'), { name: project.name })}>{t('unarchive')}</Post>

/** What a project spends, how its coordinator stands and what passes at once (0167 row 3). */
function Standing({ project, led, asking, now, openSession, reload, t }) {
  // dsh knows sooner than the host that it works.
  const known = project.coordinator, coordinator = known?.state === 'idle' && asking?.get(known.sessionId)?.running === true ? { ...known, state: 'working' } : known
  const { days = [], todayCost: today = 0, budget } = project, daily = budget?.daily, week = of => days.reduce((sum, day) => sum + of(day), 0), part = week(day => day.coordinator ?? 0)
  const limit = rolloverLimit(project), used = contextOf(coordinator), leads = coordinator !== undefined && coordinator.state !== 'archived'
  return <>
    <Part name={t('spentToday')} value={money(today)} level={levelOf(today, daily)} words={daily === undefined ? t('noBudget') : fill(t('ofBudget'), { budget: money(daily) })}>
      {daily > 0 && <Meter value={today} limit={daily} />}
      <div className="hui-pj-wide">{days.length > 0 && <><Week days={days} label={t('spend7')} /><Weekdays days={days} /></>}
        <dl className="hui-pj-sums"><div><dt>{t('week7')}</dt><dd>{money(week(day => day.cost))}</dd></div>{part > 0 && <div><dt>{t('coordinatorShare')}</dt><dd>{money(part)}</dd></div>}</dl></div>
    </Part>
    <Part name={t('coordinator')} level={leads ? levelOf(used, limit) : undefined} words={leads && used !== undefined && (limit > 0 ? fill(t('ofContext'), { limit: kilo(limit) }) : t('contextWord'))}
      value={coordinator === undefined ? t('nobody') : !leads ? t('stateArchived') : used === undefined ? t(coordinator.state === 'working' ? 'stateWorking' : 'stateIdle') : kilo(used)}>
      {leads && used !== undefined && limit > 0 && <Meter value={used} limit={limit} />}
      <p className="hui-pj-note">{leads ? aboutCoordinator(project, coordinator, asking, limit, now, t) : t('noCoordinator')}</p>
    </Part>
    <div className="hui-pj-buttons">
      {!led && coordinator !== undefined && <OpenSession sessionId={coordinator.sessionId} task={t('coordinator')} openSession={openSession} t={t} />}
      {rollsOver(project) && <RolloverButton kind="line" project={project} reload={reload} t={t} />}
      {project.archivedAt !== undefined ? <Unarchive {...{ project, reload, t }} /> : <>
        {coordinator === undefined && <StartCoordinator project={project} reload={reload} t={t}>{t('startCoordinator')}</StartCoordinator>}
        <PauseButton project={project} reload={reload} t={t} kind="line">{t(project.pausedAt === undefined ? 'pauseProject' : 'resumeProject')}</PauseButton></>}
    </div>
    <FirstTry project={project} t={t} />
  </>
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
/** Those no open thread's row stands for (0167 row 5). */
function Pulls({ notes, items, t }) {
  return <>
    {notes.map(note => <Failed key={note}>{fill(t('pullsNotRead'), { reason: note })}</Failed>)}
    {items.map(pr => {
      const bad = pr.checks === 'failure', stage = bad || pr.checks === 'pending' ? 2 : pr.review === 'approved' ? 4 : 3
      const [first, ...more] = [...pullWords(pr, t), pr.draft && t('draft'), pr.author && fill(t('byAuthor'), { author: pr.author }), pr.thread?.task.replace(/\s+/g, ' ')].filter(Boolean)
      return <div key={pr.url} className="hui-pj-row" data-line="">
        <div className="hui-pj-main"><span className="hui-pj-name" title={pr.title}>{pr.title}</span><span className="hui-pj-nr">{fill(t('prNumber'), { n: pr.number })}</span>
          <span className="hui-pj-act"><OpenPr kind="quiet" url={pr.url} label={fill(t('openPrNumber'), { n: pr.number })} t={t} /></span></div>
        <span className="hui-pj-facts"><span className="hui-pj-stands" data-whole="" title={[first, ...more].join(' · ')}><Track stage={stage} tone={bad ? 'bad' : pr.checks === 'pending' ? 'work' : stage === 4 ? 'good' : 'rest'} t={t} />
          <span><span className="hui-pj-state" data-tone={bad ? 'bad' : undefined}>{first}</span>{more.map(text => ` · ${text}`).join('')}</span></span></span>
      </div>
    })}
  </>
}

const Section = ({ title, count, end, calm, children }) => <section className="hui-pj-list" aria-label={title} data-calm={calm ? '' : undefined}>
  <h3 className="hui-pj-head">{title} {count !== undefined && <span>{count}</span>}{end}</h3>{children}</section>

const FIRST = 9, says = (row, words) => [row.thread.fullTask, row.thread.task, `#${row.thread.pr?.number ?? row.pull?.number ?? ''}`].some(text => text && text.toLowerCase().includes(words))

/** What is over, by day, the newest first; the rest on demand, or found by its words (0167 row 6). */
function Done({ rows, draw, now, t }) {
  const [all, setAll] = useState(false), [asked, setAsked] = useState(undefined), words = asked?.trim().toLowerCase() ?? ''
  const resolved = rows.filter(row => row.state === 'resolved').map(row => row.thread), found = words ? rows.filter(row => says(row, words)) : all ? rows : rows.slice(0, FIRST)
  return <Section calm title={t('doneList')} count={rows.length} end={<span className="hui-pj-ends">
    {/* Every resolved thread at once (0130 row 8). */}
    {resolved.length > 0 && <Button kind="quiet" aria-haspopup="dialog" onClick={() => setBulkArchive({ threads: resolved })}>{t('archiveResolved')}</Button>}
    {asked == null ? rows.length > FIRST && <Button kind="quiet" icon={<IconSearchOutlineRegular size={14} />} aria-label={t('findDone')} autoFocus={asked === null} onClick={() => setAsked('')}>{t('find')}</Button>
      : <input className="hui-kit-field" type="search" autoFocus aria-label={t('findDone')} placeholder={t('find')} value={asked} onChange={event => setAsked(event.target.value)}
        onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setAsked(null) } }} onBlur={() => { if (!words) setAsked(undefined) }} />}</span>}>
    {found.map((row, i) => {
      const day = dayGroup(row.at, now)
      return <Fragment key={row.key}>{(i === 0 || day !== dayGroup(found[i - 1].at, now)) && <h4 className="hui-pj-day">{t(day)}</h4>}{draw([row])}</Fragment>
    })}
    {words && found.length === 0 && <p className="hui-pj-note">{t('foundNone')}</p>}
    {!words && found.length < rows.length && <p className="hui-pj-all"><button type="button" onClick={() => setAll(true)}>{fill(t('showAll'), { n: rows.length })}</button></p>}
  </Section>
}

/** A project's rows, the pull requests they stand for and the others, and which row is open: one over all lists (0128 row 2). */
function useThreads({ project, data, asking }) {
  const [opened, setOpened] = useState(undefined), pulls = usePulls(project, data.forge === true), known = pulls?.items ?? []
  const { needs, progress } = threadRows([project], { history: false, projectRows: false, asking }), { history } = threadRows([project], { history: true })
  const isOf = (pr, { key, thread }) => pr.thread?.sessionId === key || (thread?.pr?.url !== undefined && pr.url === thread.pr.url), withPull = list => list.map(row => ({ ...row, pull: known.find(pr => isOf(pr, row)) }))
  const lists = {
    // The coordinator's own question is a card, or stands in the field below.
    question: needs.find(row => row.kind === 'coordinator'), needs: withPull(needs.filter(row => row.kind !== 'coordinator')), progress: withPull(progress), history: withPull(history),
    items: known.filter(pr => ![...needs, ...progress].some(row => isOf(pr, row))), notes: [pulls?.error, ...pulls?.errors ?? []].filter(Boolean), read: data.forge !== true || pulls !== undefined,
  }
  return { ...lists, opened, toggle: key => setOpened(opened === key ? undefined : key), chosen: [...lists.needs, ...lists.progress, ...lists.history].find(row => row.kind === 'thread' && row.key === opened) }
}

/** Needs you, In progress, Pull requests and Done, one table (0167 rows 4 to 6); `beside` tells that an open row is shown elsewhere. */
function Sections({ of: { needs, progress, history, items, notes, read, opened, toggle }, beside, first, t, ...rest }) {
  const draw = list => list.map(row => <Item key={row.key} line row={row} beside={beside} open={opened === row.key} onToggle={() => toggle(row.key)} t={t} {...rest} />), quiet = needs.length + progress.length === 0
  return <>
    {quiet && first}
    <div className="hui-pj-sections">
      {needs.length > 0 && <Section title={t('needsYou')} count={needs.length}>{draw(needs)}</Section>}
      {progress.length > 0 && <Section title={t('inProgress')} count={progress.length}>{draw(progress)}</Section>}
      {items.length + notes.length > 0 && <Section title={t('pullList')} count={items.length || undefined}><Pulls {...{ notes, items, t }} /></Section>}
      {history.length > 0 && <Done rows={history} draw={draw} now={rest.now} t={t} />}
      {quiet && !first && read && items.length + notes.length + history.length === 0 && <p className="hui-pj-note">{t('noThreads')}</p>}
    </div>
  </>
}

/** The lists alone, under a field. */
export const Threads = props => <Sections {...props} of={useThreads(props)} />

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

/** Something said over the sections, with the way to where it is answered. */
const Card = ({ title, ask, action, children }) => <div className="hui-pj-card" role="note"><div><p data-tone={ask ? 'ask' : undefined}>{title}</p><p>{children}</p></div>
  {kept.showChat && <Button kind="main" onClick={() => kept.showChat()}>{action}</Button>}</div>

// Two columns from here on; below it a title would have no room beside its state.
const WIDE = 1080
/** Whether the element that gets the ref is that wide. */
function useWide() {
  const [element, ref] = useState(null), [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    if (element === null) return undefined
    const measure = () => setWide(element.clientWidth >= WIDE)
    measure()
    const sizes = new ResizeObserver(measure)
    sizes.observe(element)
    return () => sizes.disconnect()
  }, [element])
  return [ref, wide]
}

/** A project: its threads, and beside them its state or the thread that was clicked (spec 0167). `led` in its coordinator's session. */
export function Inside({ led, ...props }) {
  const { project, asking, t } = props, { coordinator } = project, [ref, wide] = useWide(), threads = useThreads(props), { question, chosen } = threads
  const rests = led && !question && !project.pausedAt && !project.archivedAt && !project.rollover && !project.ruleProposals?.length && !project.prWaits
    && !['archived', 'working'].includes(coordinator.state) && asking?.get(coordinator.sessionId)?.running !== true && goingOn(coordinator, t) === undefined
  // The keyboard goes back to the row that was opened.
  const close = event => { event.currentTarget?.closest('.hui-pj-split')?.querySelector('.hui-pj-name[aria-expanded="true"]')?.focus(); threads.toggle(chosen.key) }
  return <div ref={ref} className="hui-pj-split" data-wide={wide ? '' : undefined}>
    {led && <h1 className="hui-pj-sr">{project.name}</h1>}
    <div className="hui-pj-work">
      <Paused {...props} />
      {led && question && <Card ask title={t('stateCoordinatorAsks')} action={t('answerInChat')}>{question.question ?? t('coordinatorWaits')}</Card>}
      <Rules {...props} />
      <Sections {...props} of={threads} beside={wide} first={rests && <Card title={t('nothingAtWork')} action={t('goToChat')}>{t('nothingAtWorkNote')}</Card>} />
    </div>
    <aside className="hui-pj-aside" aria-label={wide && chosen ? undefined : t('figures')}>
      {wide && chosen ? <Beside {...props} row={chosen} onClose={close} /> : <Standing {...props} led={led} />}
    </aside>
  </div>
}

/** On a page of its own, where no session shows it. */
export function Project({ project, data, onBack, reload, t, ...rest }) {
  const all = { project, data, reload, t, ...rest }
  return <>
    <button type="button" className="hui-pj-back" onClick={onBack}><IconChevronLeftOutlineRegular size={14} aria-hidden="true" />{t('title')}</button>
    <header className="hui-pj-top"><h1>{project.name}</h1>
      <Button kind="quiet" bare icon={<IconSettingsOutlineRegular size={14} />} aria-haspopup="dialog" aria-label={fill(t('settingsOf'), { name: project.name })} onClick={() => openDialog(project, 'settings')}>{t('settings')}</Button>
      {/* A paused project starts nothing until Resume (0126 row 7). */}
      {project.archivedAt === undefined && project.pausedAt === undefined && <Button kind="main" icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => openDialog(project, 'thread')}>{t('newThread')}</Button>}</header>
    <Inside {...all} />
  </>
}
