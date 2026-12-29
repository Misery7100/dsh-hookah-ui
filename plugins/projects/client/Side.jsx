// The sidebar in the look's mode Projects: a row for each project, which opens its coordinator (0163 row 10), with its menu (0165 row 14).
import { useId, useState, useSyncExternalStore } from 'react'
import { IconChevronRightOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { kept } from './api.js'
import { owners, usePanelState } from './live.js'
import { TARGET } from './menu.js'
import { projectOnScreen, sideRow } from './state.js'
import { fill } from './words.js'

/** The row's button opens it; its menu has the three dots where the dot stands, as on a session's row. */
function Item({ project, said: { words, tone }, here, onOpen, renderFactorySlot, useContextMenu, useMenuOpener, t }) {
  const opener = useId(), open = useMenuOpener(id => id === opener), target = { kind: TARGET, value: { projectId: project.id } }
  return <li data-menu={open || undefined}>
    <button type="button" className="hui-pj-side-row" aria-current={here || undefined} onClick={onOpen} {...useContextMenu().getTriggerProps(target, undefined, opener)}>
      <span>{project.name}</span>{tone && <i data-tone={tone} aria-hidden="true" />}<small>{words}</small>
    </button>
    <span className="hui-pj-side-more">{renderFactorySlot('contextMenu.button', { target, label: fill(t('moreOf'), { task: project.name }), size: 'row', opener })}</span>
  </li>
}

export function Side({ page, openSession, openPage, usePanelInfo, useSessions, useSessionStatus, t, ...menu }) {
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
    const said = sideRow(project, asking, now, t), { sessionId } = said
    return <Item key={project.id} {...{ project, said, t, ...menu }} here={here === project.id} onOpen={() => { if (sessionId === undefined) openPage(project.id); else openSession(sessionId) }} />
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
