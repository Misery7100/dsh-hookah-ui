// The browser half of Projects: the page, the way back from a session, and its part of the settings page.
import { useEffect, useState } from 'react'
import { Button as DshButton, IconChevronLeftOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import kitCss from '../../../kit/kit.css'
import { Failed, wear } from '../../../kit/kit.jsx'
import css from './page.css'
import { getJson, kept, setArchive } from './api.js'
import { LineMark, View, threadsActivity } from './coordinator.jsx'
import { Defaults } from './defaults.jsx'
import { AddProject } from './dialogs.jsx'
import { FactoryContext } from './fields.jsx'
import { Jobs, useJobs } from './jobs.jsx'
import { leads, owners, useLeads, usePanelState } from './live.js'
import { Overview } from './Overview.jsx'
import { Project } from './Project.jsx'
import { EN, fill } from './words.js'
import { faced } from './command.js'

const NS = 'hookah-projects', THREADS = 'hookah-threads'

const Icon = ({ size = 16 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  /* global ICON -- written by build.mjs */ dangerouslySetInnerHTML={{ __html: ICON }} />

/** Two views in dsh's one main slot: all projects, and one of them (0128 row 1). */
function Page({ t, openSession, renderFactorySlot, useSessionStatus }) {
  // dsh gives every slot its session status: which session waits for a person (0162 row 2).
  const asking = useSessionStatus(all => all)
  const { data, error, loading, reload } = usePanelState(), [adding, setAdding] = useState(false)
  useJobs('page', reload)
  const { view } = kept, setView = next => { kept.view = next; kept.notify() }
  // A project that is gone from the answer shows the overview.
  const project = view.view === 'project' ? data?.projects.find(p => p.id === view.projectId) : undefined
  const all = { data, asking, now: Date.now(), openSession, reload, onArchive: thread => setArchive({ thread }), t }
  return <FactoryContext.Provider value={renderFactorySlot}><div className="hui-kit hui-pj"><div className="hui-pj-page">
    {error && <Failed>{fill(t('loadFailed'), { reason: error })}</Failed>}
    {loading && !data && !error && <p className="hui-pj-note">{t('loading')}</p>}
    {data && (project !== undefined ? <Project key={project.id} project={project} onBack={() => setView({ view: 'dashboard' })} {...all} />
      : <Overview onOpen={projectId => setView({ view: 'project', projectId })} onAdd={() => setAdding(true)} {...all} />)}
    {adding && <AddProject onClose={() => setAdding(false)} onSaved={reload} t={t} />}
    <Jobs data={data} t={t} />
  </div></div></FactoryContext.Provider>
}

/** In a session of a project: the way back to the project's page (0129 rows 2-4). The current coordinator's has the project as its view (0163 row 7). */
function SessionBack({ sessionId, back, t }) {
  const [owner, setOwner] = useState(undefined), leading = useLeads(sessionId)
  useEffect(() => {
    let live = true
    setOwner(undefined)
    getJson(`/hookah/projects/session?id=${encodeURIComponent(sessionId)}`).then(body => { if (live) setOwner(body) }, () => {})
    return () => { live = false }
  }, [sessionId])
  if (owner === undefined || leading) return null
  const label = fill(t('backTo'), { name: owner.name })
  return <DshButton size="sm" className="hui-pj-session" icon={<IconChevronLeftOutlineRegular size={14} />} aria-label={label} title={label} onClick={() => back({ ...owner, sessionId })}><span>{owner.name}</span></DshButton>
}

export const inject = ['slots', 'locale', 'uiWorkspace', 'layout']

export function apply(ctx) {
  ctx.effect(() => wear(NS, kitCss + css), 'hookah-projects: styles')
  ctx.effect(() => ctx.locale.register(NS, { en: EN }), 'hookah-projects: dictionary')
  // dsh falls back to the conversation when it clears an archived session it last showed; an archive the page started
  // selects the page again, after dsh's own update has run (0128 row 29).
  ctx.effect(() => ctx.layout.panelInfo.subscribe(() => {
    if (ctx.layout.panelInfo.getSnapshot().activePanelId !== null || Date.now() >= kept.holdUntil) return
    if (kept.home === 'view') {
      // An archived project takes its coordinator's session along, the view and the dialog with it: the page has the outcome.
      if (kept.projectArchive === undefined) return
      kept.view = { view: 'project', projectId: kept.projectArchive.projectId }
    }
    setTimeout(() => ctx.layout.selectPanel(NS))
  }), 'hookah-projects: keep the panel through an archive')
  const t = ctx.locale.bind(NS), own = (name, options, component) => ctx.slots.inject(name, () => ctx.slots.register({ name, locale: NS, ...options }, component))
  own('sidebar.panellist', { id: NS, order: 20, label: () => t('title') }, Icon)
  // A row opens its session in the main view; dsh hides blank sessions, so for a new coordinator this is the only way in.
  // Opening a session ends any archive hold, so the page does not pull the owner back (0128 row 29).
  own('main', { key: NS, inject: () => ({ t, openSession: sessionId => { kept.holdUntil = 0; ctx.uiWorkspace.openSession(sessionId) } }) }, Page)
  // The way back leads to the project's page, a thread's row opened there (0129 rows 1, 5).
  const back = ({ projectId, kind, sessionId }) => {
    kept.view = { view: 'project', projectId }
    kept.focus = kind === 'thread' ? sessionId : undefined
    kept.notify?.()
    ctx.layout.selectPanel(NS)
  }
  own('conversation.session.header.actions', { id: NS, order: -20, inject: sessionId => ({ sessionId, t, back }) }, SessionBack)
  // The plugin's part of the package's settings page, which has its title and its switch (0051 row 3).
  own('hookah.settings.module', { id: NS, inject: () => ({ t }) }, Defaults)
  // dsh gives only its own commands a name and an icon in the menu, and has no way in for a plugin's.
  // ponytail: reads the service's private list; when dsh moves it, the row is a plain one again.
  ctx.inject(['inputTriggers', 'commandUi'], scope => scope.effect(() => faced(scope.inputTriggers.live?.sources, { label: () => t('title'), icon: Icon }), 'hookah-projects: command row'))
  // The look's optional service: its sidebar nests each thread under its project's current coordinator. Read here and
  // not in the page, which is there only while it is open (0144 rows 3-4).
  ctx.inject(['sessionOwners'], scope => scope.effect(() => {
    let clear
    // Only the console tells: a changed contract would otherwise look like a sidebar that does not nest.
    const told = () => {
      const { data, failure } = owners.getSnapshot()
      if (failure !== undefined) console.error('hookah-projects: session owners not set:', failure)
      else if (data !== undefined) clear = scope.sessionOwners.set(NS, data)
    }
    const stop = owners.subscribe(told)
    told()
    return () => { stop(); clear?.() }
  }, 'hookah-projects: session owners'))
  // A thread opens beside its coordinator, as dsh's own chat tab; where that is missing, in the main view.
  const openBeside = sessionId => {
    try { ctx.get('sidebarRight').openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(sessionId)}`, { kind: 'subagentchat', destination: 'sidebar' }) }
    catch (error) { console.error('hookah-projects: not opened beside:', error); ctx.uiWorkspace.openSession(sessionId) }
  }
  // A coordinator's threads in its session panel (0163 rows 1-4).
  ctx.inject(['sessionPanelActivities', 'uiSession', 'uiSession.sessionStatus'], scope => {
    scope.effect(() => scope.sessionPanelActivities.register(threadsActivity({ id: THREADS, status: scope.uiSession.sessionStatus, locale: ctx.locale, open: openBeside, t })), 'hookah-projects: threads in the session panel')
    scope.effect(() => own('conversation.session.panel.activity.item.status', { key: THREADS, inject: sessionId => ({ sessionId }) }, LineMark), 'hookah-projects: marks of the threads')
  })
  // Its project as a view beside Chat, there only while a coordinator is on screen, so no other session offers it (0163 row 6).
  ctx.inject(['sidebarRight'], scope => scope.effect(() => {
    let off, due = false, over = false
    const { mounted } = scope.sidebarRight
    // One step later: dsh tells of the next session while the last one still closes, and a new view then asks for both.
    const turn = () => { if (!due) { due = true; queueMicrotask(put) } }
    const put = () => {
      due = false
      if (over) return
      if (leads(mounted.getSnapshot())) off ??= own('conversation.view', { id: 'hookah-project', order: 30, label: () => t('viewProject'), inject: sessionId => ({ sessionId, openBeside, t }) }, View)
      else { off?.(); off = undefined }
    }
    const stops = [owners.subscribe(turn), mounted.subscribe(turn)]
    turn()
    return () => { over = true; for (const stop of [...stops, off]) stop?.() }
  }, 'hookah-projects: a project as a view'))
}
