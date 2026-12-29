// What a project in the sidebar offers (0165 row 14): dsh's own menu of a row, behind its three dots, the right mouse button and the keyboard.
import { IconArchiveOutlineRegular, IconCheckOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconRefreshOutlineRegular, IconSettingsOutlineRegular, IconTrashOutlineRegular, IconUnarchiveOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { post, setBulkArchive, setDialog, setProjectArchive } from './api.js'
import { ProjectIcon } from './rows.jsx'
import { contextOf, hasCoordinator, kilo, threadRows } from './state.js'
import { fill, plural } from './words.js'

export const TARGET = 'hookahProject'
/** By the keys of dsh's slot for a menu's icons. */
export const ICONS = {
  'hookah.settings': IconSettingsOutlineRegular, 'hookah.show': ProjectIcon, 'hookah.rollover': IconRefreshOutlineRegular, 'hookah.pause': IconPauseOutlineRegular, 'hookah.resume': IconPlayOutlineRegular,
  'hookah.resolved': IconCheckOutlineRegular, 'hookah.archive': IconArchiveOutlineRegular, 'hookah.unarchive': IconUnarchiveOutlineRegular, 'hookah.delete': IconTrashOutlineRegular,
}

/** The entries of a project, none that cannot act; a line stands before each group. Without `show` there is nothing to show; `say` tells what the host refused. */
export function entriesOf(project, { show, reload, say, t }) {
  const projectId = project.id, archived = project.archivedAt !== undefined, paused = project.pausedAt !== undefined, rolling = project.rollover !== undefined, used = contextOf(project.coordinator)
  const resolved = threadRows([project], { history: true }).history.filter(row => row.state === 'resolved').map(row => row.thread)
  const send = (url, body, failed) => async () => {
    try { await post(`/hookah/projects/project/${url}`, { projectId, ...body }) } catch (error) { say(fill(t(failed), { reason: String(error?.message ?? error) })) }
    reload()
  }
  const entry = (id, label, run, more) => ({ id, label, icon: { key: `hookah.${id}` }, run, ...more })
  return [
    [entry('settings', t('settingsDots'), () => setDialog({ projectId, dialog: 'settings' })), show && entry('show', t('showProject'), () => show(project))],
    archived ? [] : [
      // As the host has it: a paused project's coordinator is not rolled over, and while one is, the project is not paused, archived or deleted.
      !paused && !rolling && hasCoordinator(project) && entry('rollover', used > 0 ? fill(t('rolloverUsed'), { used: kilo(used) }) : t('rolloverNow'), send('rollover', {}, 'rolloverFailed')),
      paused ? entry('resume', t('resume'), send('pause', { paused: false }, 'resumeFailed')) : !rolling && entry('pause', t('pause'), send('pause', { paused: true }, 'pauseFailed')),
      resolved.length > 0 && entry('resolved', plural(t, 'archiveResolvedN', resolved.length), () => setBulkArchive({ threads: resolved })),
    ],
    rolling ? [] : [archived ? entry('unarchive', t('unarchive'), send('archive', { archived: false }, 'unarchiveFailed')) : entry('archive', t('archiveDots'), () => setProjectArchive({ projectId })),
      entry('delete', t('deleteDots'), () => setDialog({ projectId, dialog: 'delete' }), { danger: true })],
  ].flatMap((group, at) => group.filter(Boolean).map((one, i) => at > 0 && i === 0 ? { ...one, separatorBefore: true } : one))
}
