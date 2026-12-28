// The browser half of Projects: the page, the way back from a session, and its part of the settings page.
import { useEffect, useState } from 'react'
import { Button as DshButton, IconChevronLeftOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import kitCss from '../../../kit/kit.css'
import { Failed, wear } from '../../../kit/kit.jsx'
import css from './page.css'
import { getJson, kept, poll, setArchive, usePanelState } from './api.js'
import { Defaults } from './defaults.jsx'
import { AddProject, ArchiveProject, ArchiveResolved, ArchiveThread } from './dialogs.jsx'
import { FactoryContext } from './fields.jsx'
import { Overview } from './Overview.jsx'
import { Project } from './Project.jsx'
import { EN, fill } from './words.js'
import { faced } from './command.js'

const NS = 'hookah-projects'

const Icon = ({ size = 16 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  /* global ICON -- written by build.mjs */ dangerouslySetInnerHTML={{ __html: ICON }} />

/** Two views in dsh's one main slot: all projects, and one of them (0128 row 1). */
function Page({ t, openSession, renderFactorySlot, useSessionStatus }) {
  // dsh gives every slot its session status: which session waits for a person (0162 row 2).
  const asking = useSessionStatus(all => all)
  const { data, error, loading, reload } = usePanelState(), [, setTick] = useState(0), [adding, setAdding] = useState(false)
  // The view and the archive jobs live in `kept`, so dsh unmounting the page loses none of them (0128 rows 1, 29).
  kept.notify = () => setTick(n => n + 1)
  kept.reload = reload
  const { view, archive, projectArchive, bulkArchive } = kept, find = id => data?.projects.find(p => p.id === id)
  const archiving = projectArchive && find(projectArchive.projectId), setView = next => { kept.view = next; kept.notify() }
  // A project that is gone from the answer shows the overview.
  const project = view.view === 'project' ? find(view.projectId) : undefined
  const all = { data, asking, now: Date.now(), openSession, reload, onArchive: thread => setArchive({ thread }), t }
  return <FactoryContext.Provider value={renderFactorySlot}><div className="hui-kit hui-pj"><div className="hui-pj-page">
    {error && <Failed>{fill(t('loadFailed'), { reason: error })}</Failed>}
    {loading && !data && !error && <p className="hui-pj-note">{t('loading')}</p>}
    {data && (project !== undefined ? <Project key={project.id} project={project} onBack={() => setView({ view: 'dashboard' })} {...all} />
      : <Overview onOpen={projectId => setView({ view: 'project', projectId })} onAdd={() => setAdding(true)} {...all} />)}
    {adding && <AddProject onClose={() => setAdding(false)} onSaved={reload} t={t} />}
    {archive && <ArchiveThread job={archive} t={t} />}
    {bulkArchive && <ArchiveResolved job={bulkArchive} t={t} />}
    {archiving && <ArchiveProject project={archiving} job={projectArchive} t={t} />}
  </div></div></FactoryContext.Provider>
}

/** In a session of a project: the way back to the project's page (0129 rows 2-4). */
function SessionBack({ sessionId, back, t }) {
  const [owner, setOwner] = useState(undefined)
  useEffect(() => {
    let live = true
    setOwner(undefined)
    getJson(`/hookah/projects/session?id=${encodeURIComponent(sessionId)}`).then(body => { if (live) setOwner(body) }, () => {})
    return () => { live = false }
  }, [sessionId])
  if (owner === undefined) return null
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
    if (ctx.layout.panelInfo.getSnapshot().activePanelId === null && Date.now() < kept.holdUntil) setTimeout(() => ctx.layout.selectPanel(NS))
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
    const stop = poll('/hookah/projects/owners', ({ owners }) => { clear = scope.sessionOwners.set(NS, owners) }, error => console.error('hookah-projects: session owners not set:', error))
    return () => { stop(); clear?.() }
  }, 'hookah-projects: session owners'))
}
