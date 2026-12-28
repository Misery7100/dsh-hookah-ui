// The sidebar in the look's mode Projects: a row for each project, which opens its coordinator (0163 row 10).
import { useState, useSyncExternalStore } from 'react'
import { IconChevronRightOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { kept } from './api.js'
import { owners, usePanelState } from './live.js'
import { projectOnScreen, sideRow } from './state.js'
import { fill } from './words.js'

export function Side({ page, openSession, openPage, usePanelInfo, useSessions, useSessionStatus, t }) {
  const { data, error } = usePanelState(), [old, setOld] = useState(false)
  const asking = useSessionStatus(all => all), panel = usePanelInfo(info => info.activePanelId), sessions = useSessions(all => all)
  const named = useSyncExternalStore(owners.subscribe, owners.getSnapshot)
  if (data === undefined) return error ? <p className="hui-pj-side-note" role="alert">{fill(t('loadFailed'), { reason: error })}</p> : null
  // What the main view has: a session of a project, or a project's own page.
  const here = panel === null ? projectOnScreen(data.projects, sessions.byId, named.data) : panel === page && kept.view.view === 'project' ? kept.view.projectId : undefined
  const now = Date.now()
  // By name: a list to go by does not change places when a thread starts to wait; the dot says who waits.
  const [live, archived] = [false, true].map(gone => data.projects.filter(project => (project.archivedAt !== undefined) === gone).sort((a, b) => a.name.localeCompare(b.name)))
  const row = project => {
    const { words, tone, sessionId } = sideRow(project, asking, now, t)
    return <li key={project.id}><button type="button" className="hui-pj-side-row" aria-current={here === project.id || undefined} onClick={() => { if (sessionId === undefined) openPage(project.id); else openSession(sessionId) }}>
      <span>{project.name}</span>{tone && <i data-tone={tone} aria-hidden="true" />}<small>{words}</small>
    </button></li>
  }
  return <div className="hui-pj-side">
    {live.length === 0 && <p className="hui-pj-side-note">{t(archived.length > 0 ? 'noActive' : 'sideEmpty')}</p>}
    <ul>{live.map(row)}</ul>
    {archived.length > 0 && <>
      <button type="button" className="hui-pj-side-fold" aria-expanded={old} onClick={() => { setOld(!old) }}>{fill(t('archivedN'), { n: archived.length })}<IconChevronRightOutlineRegular size={12} aria-hidden="true" /></button>
      {old && <ul>{archived.map(row)}</ul>}
    </>}
  </div>
}
