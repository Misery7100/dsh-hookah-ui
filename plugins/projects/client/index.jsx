// The browser half of Projects: its start screens, the way back from a session, and its part of the settings page.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button as DshButton, IconChevronLeftOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import kitCss from '../../../kit/kit.css'
import { Failed, wear } from '../../../kit/kit.jsx'
import css from './page.css'
import { getJson, kept, setArchive } from './api.js'
import { Gear, VIEW, View, threadsActivity } from './coordinator.jsx'
import { Alone, FIELD, FieldBody, Start, chooseProject, chosenProject } from './Home.jsx'
import { Defaults } from './defaults.jsx'
import { AddProject } from './dialogs.jsx'
import { FactoryContext } from './fields.jsx'
import { Dialogs, useHome, useKept } from './jobs.jsx'
import { followSuccessor } from './follow.js'
import { ICONS, TARGET, entriesOf } from './menu.js'
import { askOnNew, leads, owners, panel, reload, useLeads, usePanelState } from './live.js'
import { Overview } from './Overview.jsx'
import { Project } from './Project.jsx'
import { ProjectIcon as Icon } from './rows.jsx'
import { Side } from './Side.jsx'
import { hasCoordinator, sideRow, stands, waitsOf } from './state.js'
import { EN, fill } from './words.js'
import { faced } from './command.js'

const NS = 'hookah-projects', THREADS = 'hookah-threads', MODE = 'projects'

/** Hold a session once dsh's list has it: one the host has just made can come after the answer that names it. Returns what stops the wait. */
function hold(sessions, sessionId, got) {
  let stop
  const take = () => {
    let held
    try { held = sessions.retain(sessionId, { source: 'hookahProjects', facets: { conversation: true } }) } catch { return false }
    stop?.()
    got(held)
    return true
  }
  if (!take()) stop = sessions.list.subscribe(take)
  return () => stop?.()
}

/** Two views in dsh's one main slot: all projects, and one that no session shows, for it is archived or has no coordinator (0128 row 1). */
function Page({ t, look, retain, openSession, renderSlot, SessionProvider, renderFactorySlot, useSessionStatus }) {
  // dsh gives every slot its session status: which session waits for a person (0162 row 2).
  const asking = useSessionStatus(all => all)
  const { data, error, loading, reload } = usePanelState()
  useKept()
  useHome('page')
  // The sidebar's New project opens the dialog from outside, also before the page is there.
  const { view, adding } = kept, setView = next => { kept.view = next; kept.notify() }, setAdding = next => { kept.adding = next; kept.notify() }
  // Left open it would be there again on the next visit.
  useEffect(() => () => { kept.adding = false }, [])
  // A project that is gone from the answer shows the overview.
  const project = view.view === 'project' ? data?.projects.find(p => p.id === view.projectId) : undefined
  const all = { data, asking, now: Date.now(), openSession, reload, onArchive: thread => setArchive({ thread }), t }, onAdd = () => setAdding(true)
  const archived = project?.archivedAt !== undefined, alone = project !== undefined && !archived && !hasCoordinator(project)
  // The start screens are dsh's own with the look's words in it, so they stand only in the look.
  if (data && look() && !archived) {
    const field = { retain, renderSlot, SessionProvider, ...all }
    return <FactoryContext.Provider value={renderFactorySlot}><div className="hui-kit hui-pj hui-pj-home">
      {error && <Failed>{fill(t('loadFailed'), { reason: error })}</Failed>}
      {alone ? <Alone key={project.id} project={project} {...field} /> : <Start chosen={project?.id ?? chosenProject()} onChoose={id => { kept.view = { view: 'dashboard' }; chooseProject(id) }} onAdd={onAdd} {...field} />}
      {adding && <AddProject onClose={() => setAdding(false)} onSaved={reload} t={t} />}
    </div></FactoryContext.Provider>
  }
  const open = projectId => { const { coordinator, ...one } = data.projects.find(p => p.id === projectId); if (one.archivedAt === undefined && hasCoordinator({ coordinator })) openSession(coordinator.sessionId); else setView({ view: 'project', projectId }) }
  return <FactoryContext.Provider value={renderFactorySlot}><div className="hui-kit hui-pj"><div className="hui-pj-page" data-one={archived || alone ? '' : undefined}>
    {error && <Failed>{fill(t('loadFailed'), { reason: error })}</Failed>}
    {loading && !data && !error && <p className="hui-pj-note">{t('loading')}</p>}
    {data && (archived || alone ? <Project key={project.id} project={project} onBack={() => setView({ view: 'dashboard' })} {...all} />
      : <Overview onOpen={open} onAdd={onAdd} {...all} />)}
    {adding && <AddProject onClose={() => setAdding(false)} onSaved={reload} t={t} />}
  </div></div></FactoryContext.Provider>
}

/** The project a session belongs to, as the host says; undefined while it is asked, null for none. */
function useOwner(sessionId, ask = true) {
  const [owner, setOwner] = useState(undefined)
  useEffect(() => {
    let live = true
    setOwner(undefined)
    if (ask) getJson(`/hookah/projects/session?id=${encodeURIComponent(sessionId)}`).then(body => { if (live) setOwner(body) }, () => { if (live) setOwner(null) })
    return () => { live = false }
  }, [sessionId, ask])
  return owner
}

/** Under the field of a project's session: the project, where dsh has the workspace (0163 row 42). */
export function Place({ sessionId, draw, children }) {
  const owned = Object.hasOwn(useSyncExternalStore(owners.subscribe, owners.getSnapshot).data ?? {}, sessionId), owner = useOwner(sessionId, owned)
  if (!owned || owner === null) return children
  return owner && draw(<Icon size={14} />, owner.name)
}

/** After it, in a coordinator's session: how many threads wait and how many work (0163 row 46). */
export function Counts({ sessionId, useSessionStatus, t }) {
  const project = usePanelState().data?.projects.find(({ coordinator }) => coordinator?.sessionId === sessionId), asking = useSessionStatus(all => all)
  const { counts, need } = project ? sideRow(project, asking, Date.now(), t) : {}
  return counts ? <span data-hui-facts="end" className="hui-pj-counts">{need > 0 && <i aria-hidden="true" />}{counts}</span> : null
}

/** In a thread's session, or a former coordinator's: the way to its project (0129 rows 2-4, 0163 row 7). */
function SessionBack({ sessionId, back, t }) {
  const owner = useOwner(sessionId), leading = useLeads(sessionId)
  // Its first message may have made it the coordinator since the owners were read.
  const none = !owner || leading || owner.coordinator === sessionId
  useHome(none ? undefined : 'session', owner?.projectId, sessionId)
  if (none) return null
  const label = fill(t('backTo'), { name: owner.name })
  return <DshButton size="sm" className="hui-pj-session" icon={<IconChevronLeftOutlineRegular size={14} />} aria-label={label} title={label} onClick={() => back({ ...owner, sessionId })}><span>{owner.name}</span></DshButton>
}

export const inject = ['slots', 'locale', 'uiWorkspace', 'layout']

export function apply(ctx) {
  kept.reload = reload
  ctx.effect(() => wear(NS, kitCss + css), 'hookah-projects: styles')
  ctx.effect(() => ctx.locale.register(NS, { en: EN }), 'hookah-projects: dictionary')
  // dsh falls back to the conversation when it clears an archived session it last showed; an archive the page started
  // selects the page again, after dsh's own update has run (0128 row 29).
  ctx.effect(() => ctx.layout.panelInfo.subscribe(() => {
    if (ctx.layout.panelInfo.getSnapshot().activePanelId !== null || Date.now() >= kept.holdUntil) return
    // The reader went to another mode meanwhile (0163 row 8).
    if ((ctx.get('hookahModes')?.getSnapshot().mode ?? MODE) !== MODE) return
    if (kept.held === undefined) return
    // An archived session on screen: its project's page has the outcome.
    if (kept.held.place === 'session') kept.view = { view: 'project', projectId: kept.held.projectId }
    setTimeout(() => ctx.layout.selectPanel(NS))
  }), 'hookah-projects: keep the panel through an archive')
  const t = ctx.locale.bind(NS), own = (name, options, component) => ctx.slots.inject(name, () => ctx.slots.register({ name, locale: NS, ...options }, component))
  // A row opens its session in the main view; dsh hides blank sessions, so for a new coordinator this is the only way in.
  // Opening a session ends any archive hold, so the page does not pull the owner back (0128 row 29).
  const enter = sessionId => { kept.holdUntil = 0; kept.show = undefined; ctx.uiWorkspace.openSession(sessionId) }
  own('main', { key: NS, children: { [FIELD]: { kind: 'single', scope: 'session' } }, inject: () => ({ t, openSession: enter, look: () => ctx.get('hookahModes') !== undefined,
    retain: (sessionId, got) => hold(ctx.get('sessions'), sessionId, got) }) }, Page)
  own(FIELD, {}, FieldBody)
  // The way back leads to the coordinator, whose session has the project; without one to the project's page (0163 row 7).
  const back = ({ projectId, coordinator }) => {
    if (coordinator !== undefined) { enter(coordinator); return }
    kept.view = { view: 'project', projectId }
    kept.notify()
    ctx.layout.selectPanel(NS)
  }
  own('conversation.session.header.actions', { id: NS, order: -20, inject: sessionId => ({ sessionId, t, back }) }, SessionBack)
  // Left of the session panel's button (-10).
  own('conversation.session.header.utilities', { id: NS, order: -20, inject: sessionId => ({ sessionId, t }) }, Gear)
  own('hookah.composer.place', { id: NS, inject: sessionId => ({ sessionId }) }, Place)
  own('hookah.composer.facts', { id: NS, inject: sessionId => ({ sessionId, t }) }, Counts)
  own('shell.overlay', { id: NS }, Dialogs)
  // The plugin's part of the package's settings page, which has its title and its switch (0051 row 3).
  own('hookah.settings.module', { id: NS, inject: () => ({ t }) }, Defaults)
  // dsh gives only its own commands a name and an icon in the menu, and has no way in for a plugin's.
  // ponytail: reads the service's private list; when dsh moves it, the row is a plain one again.
  ctx.inject(['inputTriggers', 'commandUi'], scope => scope.effect(() => faced(scope.inputTriggers.live?.sources, { label: () => t('title'), icon: Icon }), 'hookah-projects: command row'))
  // The look's optional service: a request a thread has as well is the thread's, and its mode Code leaves the sessions
  // named here to the mode Projects. Read here and not in the page, which is there only while it is open (0144 rows 3-4).
  ctx.inject(['sessionOwners'], scope => scope.effect(() => {
    let clear
    // Only the console tells: a changed contract would otherwise look like a sidebar with too many sessions.
    const told = () => {
      const { data, failure } = owners.getSnapshot()
      if (failure !== undefined) console.error('hookah-projects: session owners not set:', failure)
      else if (data !== undefined) clear = scope.sessionOwners.set(NS, data)
    }
    const stop = owners.subscribe(told)
    told()
    return () => { stop(); clear?.() }
  }, 'hookah-projects: session owners'))
  ctx.inject(['sessionOwners', 'sessions'], scope => scope.effect(() => askOnNew(scope.sessions.list), 'hookah-projects: owners of new sessions'))
  // Its place in the sidebar: a mode of its own where the look has the switch (0163 rows 8-11), else an entry of the list.
  const showPage = view => { kept.view = view; kept.notify(); ctx.layout.selectPanel(NS) }
  const openPage = projectId => { showPage({ view: 'project', projectId }) }
  const entry = () => own('sidebar.panellist', { id: NS, order: 20, label: () => t('title') }, Icon)
  let listed = entry()
  own('hookah.mode', { id: MODE, inject: () => ({ hooks: { menuOpener: ctx.get('contextMenus').opener }, page: NS, openSession: enter, openPage, t }) }, Side)
  ctx.inject(['contextMenus'], scope => {
    const menus = scope.contextMenus
    // A session without a message has no header to choose the view in, and its project nothing to show.
    const sessions = ctx.get('sessions')?.list, bare = project => project.archivedAt === undefined && hasCoordinator(project) && sessions?.getSnapshot().byId[project.coordinator.sessionId]?.blank === true
    // The coordinator's session with its project as the view, which its header chooses; without one, the project's page.
    const show = project => {
      if (project.archivedAt !== undefined || !hasCoordinator(project)) { openPage(project.id); return }
      const { sessionId } = project.coordinator
      enter(sessionId)
      kept.show = sessionId
      kept.notify()
    }
    for (const [key, Glyph] of Object.entries(ICONS)) own('contextMenu.icon', { key }, Glyph)
    scope.effect(() => menus.register({
      id: NS, target: TARGET, order: 100, observe: () => [panel, ctx.locale, ...sessions ? [sessions] : []],
      resolve: ({ projectId }) => {
        const project = panel.getSnapshot().data?.projects.find(({ id }) => id === projectId)
        return project ? entriesOf(project, { show: bare(project) ? undefined : show, reload, say: text => menus.notify(text), t }) : []
      },
    }), 'hookah-projects: menu of a project')
  })
  ctx.inject(['hookahModes', 'uiSession', 'uiSession:sessionStatus'], scope => scope.effect(() => {
    const status = scope.uiSession.sessionStatus
    listed?.()
    listed = undefined
    const off = scope.hookahModes.register({
      id: MODE, order: 20, label: () => t('title'), Icon, panel: NS,
      first: { label: () => t('newProject'), run: () => { kept.adding = true; showPage({ view: 'dashboard' }) } },
      top: { label: () => t('title'), run: () => { kept.adding = false; showPage({ view: 'dashboard' }) } },
      // Back to where the reader was; pressed there, the overview (0163 row 36).
      open: (last, shown) => { if (shown) showPage({ view: 'dashboard' }); else if (last !== undefined && stands(panel.getSnapshot().data?.projects ?? [], last)) enter(last); else showPage(kept.view) },
      // Not known before the host's first answer. The two answers come apart: a coordinator just made may have its row first.
      holds: id => { const { data } = owners.getSnapshot(); return data && (Object.hasOwn(data, id) || (panel.getSnapshot().data?.projects ?? []).some(({ coordinator, threads }) => [coordinator, ...threads].some(one => one?.sessionId === id))) },
      heard: told => { const stops = [owners.subscribe(told), panel.subscribe(told)]; return () => { for (const stop of stops) stop() } },
      waits: {
        getSnapshot: () => { const all = panel.getSnapshot().data?.projects.filter(project => project.archivedAt === undefined) ?? [], asking = status.getSnapshot(), now = Date.now()
          return all.some(project => waitsOf(project, asking) > 0) ? 'asks' : all.some(project => sideRow(project, asking, now, t).tone === 'news') ? 'news' : undefined },
        subscribe: told => { const stops = [panel.subscribe(told), status.subscribe(told)]; return () => { for (const stop of stops) stop() } },
      },
    })
    return () => { off(); listed = entry() }
  }, 'hookah-projects: a mode of the sidebar'))
  // After a rollover the new coordinator stands where the old one was (0165 row 20).
  ctx.inject(['sessions', 'sidebarRight'], scope => scope.effect(() => followSuccessor({
    list: scope.sessions.list,
    onScreen: () => ctx.layout.panelInfo.getSnapshot().activePanelId === null && (ctx.get('hookahModes')?.getSnapshot().mode ?? MODE) === MODE && scope.sidebarRight.mounted.getSnapshot(),
    hold: (sessionId, got) => hold(scope.sessions, sessionId, got),
    open: (sessionId, viewed) => { enter(sessionId); if (viewed) { kept.show = sessionId; kept.notify() } },
  }), 'hookah-projects: the successor of a coordinator on screen'))
  // A thread opens beside its coordinator, as dsh's own chat tab; where that is missing, in the main view.
  const openBeside = sessionId => {
    try { ctx.get('sidebarRight').openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(sessionId)}`, { kind: 'subagentchat', destination: 'sidebar' }) }
    catch (error) { console.error('hookah-projects: not opened beside:', error); ctx.uiWorkspace.openSession(sessionId) }
  }
  // A coordinator's threads in its session panel (0163 rows 1-4).
  ctx.inject(['sessionPanelActivities', 'uiSession', 'uiSession:sessionStatus'], scope => {
    scope.effect(() => scope.sessionPanelActivities.register(threadsActivity({ id: THREADS, status: scope.uiSession.sessionStatus, locale: ctx.locale, open: openBeside, t })), 'hookah-projects: threads in the session panel')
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
      if (leads(mounted.getSnapshot())) off ??= own('conversation.view', { id: VIEW, order: 30, label: () => t('viewProject'), inject: sessionId => ({ sessionId, openBeside, t }) }, View)
      else { off?.(); off = undefined }
    }
    const stops = [owners.subscribe(turn), mounted.subscribe(turn)]
    turn()
    return () => { over = true; for (const stop of [...stops, off]) stop?.() }
  }, 'hookah-projects: a project as a view'))
}
