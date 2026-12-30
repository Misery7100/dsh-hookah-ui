import { useEffect, useState } from 'react'
import css from './styles.css'
import replyCss from './replies/reply.css'
import icon from '../../../icon.svg'
import { FAILED, statusLine } from './status-line.js'
import { installIcons } from './icons.js'
import { CoalMark, HookahName, CoalFrame } from './brand.jsx'
import { Peek } from './peek.jsx'
import { brandTab } from './tab.js'
import { watchWork } from './work.js'
import { watchSheets } from './sheets.js'
import { watchCopied } from './copied.js'
import { rememberFrame } from './frame.js'
import { Reply } from './replies/Reply.jsx'
import { Settings } from './Settings.jsx'
import { dockStore } from './dock.js'
import { words } from './restyle.js'
import { requestSection } from './requests.js'
import { factSource } from './facts.js'
import { Facts, factTexts } from './Facts.jsx'
import { Approved, RequestFacts } from './Request.jsx'
import { Here, NS, Offline, texts } from './here.jsx'
import { ownerSource, requestSource, taskSource, watchEnds } from './desk.js'
import { Desk, deskTexts, times } from './desk.jsx'
import { chatMode, chatTexts, watchPlain } from './chat.jsx'
import { presetOf } from '../host/preset.js'
import { updateSource, watchUpdates } from './updates.js'

export const inject = ['slots']

// One clock for every row's relative time; it runs only while a row is mounted.
const listeners = new Set()
let timer
function useMinute() {
  const [t, set] = useState(Date.now)
  useEffect(() => {
    listeners.add(set)
    timer ??= setInterval(() => { const n = Date.now(); listeners.forEach(f => f(n)) }, 60000)
    return () => {
      listeners.delete(set)
      if (!listeners.size) { clearInterval(timer); timer = undefined }
    }
  }, [])
  return t
}

// Line 2 of a session row (p2#4).
function StatusLine({ sessionId, useSessionStatus, useSessions }) {
  const status = useSessionStatus(map => map.get(sessionId))
  const updatedAt = useSessions(list => list.byId[sessionId]?.updatedAt)
  const line = statusLine(status, updatedAt, useMinute())
  return <span data-hookah-ui-status="" data-hui-failed={line === FAILED ? '' : undefined}>{line}</span>
}

// Spec 0046: a newer version of a plugin waits.
function UpdateDot({ useUpdates, wide, t }) {
  return useUpdates(waits => waits) ? <span data-hui-update={wide ? 'row' : 'rail'}><span data-hui-heard="">{t('update')}</span></span> : null
}

export function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement
    const style = document.createElement('style')
    style.dataset.plugin = 'hookah-ui'
    style.textContent = css + replyCss
    root.dataset.hookahUi = words()
    document.head.appendChild(style)
    return () => {
      style.remove()
      delete root.dataset.hookahUi
      // Switched off or removed, the look takes the packages that draw the page with it: a page that is open would stay
      // blank (spec 0051 row 4). One that is only built anew is back by then.
      setTimeout(() => { if (root.dataset.hookahUi === undefined) location.reload() }, 1000)
    }
  }, 'hookah-ui scope')
  ctx.inject(['theme'], installIcons)
  ctx.effect(() => watchWork(), 'hookah-ui working group')
  ctx.effect(() => watchSheets(), 'hookah-ui sheets')
  ctx.effect(() => watchCopied(), 'hookah-ui copied')
  ctx.effect(() => rememberFrame(), 'hookah-ui first frame')
  ctx.effect(() => brandTab(icon), 'hookah-ui browser tab')

  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component))
  cell('sidebar.session.row.trailing', { id: 'hookah-ui-status', order: -1 }, StatusLine)
  // Spec 0031 row 1: a code block in the language hookah-ui is an interactive reply.
  ctx.inject(['sessions'], c => {
    // The composer's own way: the message shows at once and the view follows it.
    const send = async (sessionId, text) => {
      const { kind } = await c.sessions.scope(sessionId).get('conversation').sendSession(c.sessions.binding(sessionId).session, text, [], 'queue')
      if (kind === 'error') throw new Error('not sent')
    }
    c.slots.inject('conversation.chat.markdown.fence', () => c.slots.register(
      { name: 'conversation.chat.markdown.fence', key: 'hookah-ui', id: 'hookah-ui-reply' }, props => <Reply {...props} send={send} />))
  })
  // The host half's own entry (cordis.patch.yml) holds the setting; the row shows while the host serves it, on the
  // package's settings page (spec 0051 row 3).
  ctx.inject(['configForms'], c => {
    const form = c.configForms.get('hookah-ui'), name = 'hookah.settings.module', dock = dockStore()
    c.effect(() => c.configForms.whileServed(['hookah-ui'], () => c.slots.inject(name, () => c.slots.register(
      { name, id: 'hookah-ui', inject: () => ({ hooks: { settings: form, dock }, set: (field, value) => form.set(field, value), setDock: dock.set, modes: () => ctx.get('hookahModes')?.getSnapshot() ?? { code: true, modes: [] } }) }, Settings))), 'hookah-ui settings')
    c.effect(() => {
      const wear = () => {
        const { status, value } = form.getSnapshot(), root = document.documentElement, now = words(value?.stockLook)
        if (status === 'ready' && root.dataset.hookahUi !== undefined && root.dataset.hookahUi !== now) root.dataset.hookahUi = now
      }
      const stop = form.subscribe(wear)
      wear()
      return stop
    }, 'hookah-ui restyled plugins')
  })
  // Spec 0027 row 2: an approved request has its own icon in the sidebar too. After dsh's entries, whose icons it marks.
  const states = requestSource(ctx.slots)
  for (const name of ['sidebar.session.row.trailing', 'sidebar.session.row.hover']) cell(name, { id: 'hookah-ui-approved', order: 100, inject: () => ({ hooks: { states } }) }, Approved)
  // Spec 0042 row 27, in dsh's own words.
  ctx.inject(['locale'], c => {
    const words = c.locale.bind('forgePanel'), name = 'forge.change-request.card.actions', say = (key, values) => words(`change.${key}`, values)
    c.slots.inject(name, () => c.slots.register({ name, id: 'hookah-ui-request', order: 100, inject: sessionId => ({ ...requestSection(c.slots, sessionId), say }) }, RequestFacts))
  })
  // Spec 0042 rows 37 to 39. The words for the connection's states are dsh's own.
  ctx.inject(['locale', 'connection'], c => {
    c.effect(() => c.locale.register(NS, Object.fromEntries(Object.entries(texts).map(([lang, own]) => [lang, { ...own, ...deskTexts[lang], ...chatTexts[lang], ...factTexts[lang] }]))), 'hookah-ui words')
    const say = c.locale.bind('settings'), account = c.locale.bind('settings.account'), signedIn = () => account('signedIn')
    const own = (name, component) => c.slots.inject(name, () => c.slots.register({ name, id: 'hookah-ui-here', order: -1, locale: NS }, component))
    own('sidebar.footer.action', props => <Here {...props} signedIn={signedIn} />)
    own('conversation.input.dock', props => <Offline {...props} connection={c.connection} say={say} />)
  })
  // Spec 0048 row 3. The automation tasks come when the host has them and this peer may read them.
  const tasks = taskSource()
  ctx.inject(['remote', 'remote.schedule', 'remoteAccess'], c => {
    c.remoteAccess.whenAccess('schedule/catalog', () => tasks.open(() => c.remote.schedule.catalog(), listener => {
      const stops = [c.remote.$on('schedule/changed', listener), c.on('connection/reset', listener)]
      return () => { for (const stop of stops) stop() }
    }))
  })
  const owners = ownerSource()
  ctx.inject(['sessionOwners'], c => { c.effect(() => owners.from(c.sessionOwners), 'hookah-ui owners of sessions') })
  // The start screen of Code lists no session that another mode has.
  const elsewhere = ownerSource()
  ctx.inject(['hookahModes'], c => { c.effect(() => elsewhere.from({ ownerOf: c.hookahModes.elsewhere, subscribe: c.hookahModes.learnt }), 'hookah-ui sessions of other modes') })
  // Spec 0163 row 46.
  ctx.inject(['locale'], c => {
    const name = 'hookah.composer.facts', say = c.locale.bind('forgePanel'), sources = new Map()
    const source = id => { if (!sources.has(id)) sources.set(id, factSource(c.slots, id)); return sources.get(id) }
    c.slots.inject(name, () => c.slots.register({ name, id: 'hookah-ui-facts', locale: NS, inject: id => { const { hooks, ...rest } = source(id); return { ...rest, say, hooks: { ...hooks, owners: owners.face } } } }, Facts))
  })
  ctx.inject(['locale', 'layout', 'uiWorkspace', 'uiSession', 'uiSession.sessionStatus'], c => {
    const marks = c.uiSession.sessionStatus
    c.effect(() => watchEnds(marks), 'hookah-ui ends of sessions')
    const face = {
      hooks: { tasks: tasks.face, requests: states, owners: owners.face, elsewhere: elsewhere.face, ready: marks.readingReady },
      time: times(c.locale.bind('workspace')), words: text => c.locale.resolveText(text),
      open: id => { c.uiWorkspace.openSession(id) },
      openTasks: () => { c.layout.selectPanel('schedules') },
      markRead: id => { marks.mark(id, false).catch(() => {}) },
    }
    c.slots.inject('conversation.hero.desk', () => c.slots.register({ name: 'conversation.hero.desk', locale: NS, inject: () => face }, Desk))
  })
  // Spec 0163 row 12: Chat, once the host half has told of its folders. What is saved later in this window counts from then on.
  ctx.inject(['locale', 'hookahModes', 'sessions', 'workspaces', 'uiWorkspace', 'configForms', 'uiSession', 'uiSession.sessionStatus'], c => {
    const told = globalThis.__HOOKAH_UI_MODES__
    if (!Array.isArray(told?.folders)) return
    const form = c.configForms.get('hookah-ui'), { list: workspaces } = c.workspaces
    const t = c.locale.bind(NS), known = id => c.sessions.list.getSnapshot().byId[id] !== undefined && !workspaces.getSnapshot().archivedSessionIds.includes(id)
    c.effect(() => {
      let now, off, offPlain
      const bring = () => {
        const { status, value } = form.getSnapshot(), saved = status === 'ready' ? value : undefined
        const folders = saved?.chatFolders?.length > 0 ? saved.chatFolders : told.folders
        // Without its folder no chat can start; Settings says why.
        const on = (saved === undefined ? told.chat : saved.chat !== false) && (told.broken === undefined || folders[0] !== told.folders[0])
        const next = on ? folders.join('\n') : undefined
        if (next === now) return
        now = next
        off?.(); offPlain?.(); off = offPlain = undefined
        if (!on) return
        const mode = chatMode({
          folders, workspaces, status: c.uiSession.sessionStatus, known, t,
          show: id => { c.uiWorkspace.openSession(id) }, begin: id => { c.uiWorkspace.startSession(id) },
          preset: () => { const { status, value } = form.getSnapshot(); return status === 'ready' ? presetOf(value) : told.preset },
        })
        off = c.hookahModes.register(mode)
        const main = () => Object.values(c.sessions.list.getSnapshot().byId).find(({ retainedBy }) => (retainedBy?.mainView ?? 0) > 0)?.id
        offPlain = watchPlain(document.documentElement, {
          getSnapshot: () => { const id = main(); return id !== undefined && mode.holds(id) === true },
          subscribe: heard => { const stops = [c.sessions.list.subscribe(heard), workspaces.subscribe(heard)]; return () => { for (const stop of stops) stop() } },
        })
      }
      const stop = form.subscribe(bring)
      bring()
      return () => { stop(); off?.(); offPlain?.() }
    }, 'hookah-ui: the mode Chat')
  })
  // Spec 0046: who may not manage plugins is told of no update.
  ctx.inject(['locale', 'layout', 'remote', 'remote.pluginManager', 'remoteAccess'], c => {
    const updates = updateSource(), name = 'sidebar.panellist.trailing', words = c.locale.bind('pluginManager')
    c.remoteAccess.whenAccess('pluginManager/listVersions', () => {
      const stops = [
        watchUpdates(updates, {
          manager: c.remote.pluginManager, changed: listener => c.remote.$on('plugin-manager/changed', listener),
          panel: c.layout.panelInfo, refresh: () => words('refresh'),
        }),
        c.slots.inject(name, () => c.slots.register({ name, id: 'plugins', locale: NS, inject: () => ({ hooks: { updates: updates.face } }) }, UpdateDot)),
      ]
      return () => { for (const stop of stops) stop() }
    })
  })
  // Spec 0013 row 1: Mr. Coal shadows dsh-client-ui-brand-official's whale (priority 0) in every
  // build profile. The frame reads useTheme, which ui-theme publishes before it provides `theme`.
  cell('sidebar.brand.mark', { priority: -1 }, CoalMark)
  cell('sidebar.brand.name', { priority: -1 }, HookahName)
  ctx.inject(['theme', 'uiSession', 'uiSession.sessionStatus'], c => c.slots.inject('conversation.input.overlay', () =>
    c.slots.register({ name: 'conversation.input.overlay', id: 'hookah-ui-coal', order: -10 }, Peek)))
  ctx.inject(['theme', 'uiSession', 'uiSession.sessionStatus'], c => c.slots.inject('conversation.hero.frame', () =>
    c.slots.register({ name: 'conversation.hero.frame', id: 'pixel-whale', priority: -1, inject: () => ({ hooks: { ready: c.uiSession.sessionStatus.readingReady } }) }, CoalFrame)))
}
