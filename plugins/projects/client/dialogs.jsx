// The small dialogs: a new thread, a new project, and what ends one of them (0051 p0#3, 4).
import { useEffect, useState } from 'react'
import { Checkbox } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Dialog, Failed, Field, Group, Row, Select } from '../../../kit/kit.jsx'
import { getJson, runArchive, runBulkArchive, runProjectArchive, setArchive, setBulkArchive, setProjectArchive, useSave } from './api.js'
import { Places } from './fields.jsx'
import { placeFrom, placesOf } from './state.js'
import { fill, plural } from './words.js'

/** A dialog's buttons: the refusal or warning of the last save, Cancel, and the action. */
export function Footer({ state, onClose, onSubmit, idle, busy, disabled = false, danger, t }) {
  const message = state.error !== undefined ? fill(t('saveFailed'), { reason: state.error }) : state.warning !== undefined ? fill(t('savedWithWarning'), { warning: state.warning }) : undefined
  return <>
    {message && <Failed>{message}</Failed>}
    <Button onClick={onClose}>{t('cancel')}</Button>
    <Button kind="main" danger={danger} disabled={disabled || state.saving} onClick={onSubmit}>{state.saving ? busy : idle}</Button>
  </>
}

/** Start a thread: what it should do, and where, when the project has several places. */
export function NewThread({ project, onClose, onSaved, t }) {
  const [dir, setDir] = useState(project.dirs[0] ?? placesOf(project)[0]?.id), [task, setTask] = useState(''), [state, save] = useSave('/hookah/projects/thread')
  const places = placesOf(project)
  const onStart = async () => {
    const reply = await save({ projectId: project.id, ...places.length > 1 ? { dir } : {}, task })
    if (reply === undefined) return
    onSaved()
    // Started past a budget: the dialog stays on the warning, with Start spent (0119 row 6).
    if (reply.warning === undefined) onClose()
  }
  return <Dialog title={fill(t('newThreadIn'), { name: project.name })} close={t('close')} onClose={onClose}
    footer={<Footer state={state} onClose={onClose} onSubmit={onStart} idle={t('start')} busy={t('starting')} disabled={task.trim() === '' || state.done === true} t={t} />}>
    <Area label={t('taskLabel')} placeholder={t('taskPlaceholder')} rows={5} value={task} onChange={setTask} data-modal-autofocus="" />
    {places.length > 1 && <Row title={t('dirLabel')}><Select label={t('dirLabel')} value={dir} onChange={setDir} options={places.map(place => ({ ...place, title: place.id }))} /></Row>}
  </Dialog>
}

/** The first repository's own name, for a project without one. */
const nameFrom = places => places.map(placeFrom).find(place => place && !place.folder)?.name.split('/').at(-1) ?? ''

/** Add a project: its name, its folders and repositories (0171 rows 9, 10); the host copies the defaults in. */
export function AddProject({ onClose, onSaved, t }) {
  const [name, setName] = useState(''), [dirs, setDirs] = useState([]), [typed, setTyped] = useState(''), [state, save] = useSave('/hookah/projects/projects')
  // A project without a name takes its first repository's.
  const change = next => {
    setDirs(next)
    if (name.trim() === '') setName(nameFrom(next))
  }
  // What still stands in the field is meant too.
  const all = typed.trim() === '' || dirs.includes(typed.trim()) ? dirs : [...dirs, typed.trim()], called = name.trim() === '' ? nameFrom(all) : name
  const onAdd = async () => {
    const reply = await save({ name: called, dirs: all })
    if (reply === undefined) return
    onSaved()
    // Added, but a folder got no dsh workspace: the dialog stays on the warning, with Add spent.
    if (reply.warning === undefined) onClose()
  }
  return <Dialog title={t('newProject')} close={t('close')} onClose={onClose}
    footer={<Footer state={state} onClose={onClose} onSubmit={onAdd} idle={t('addProject')} busy={t('adding')} disabled={called === '' || (dirs.length === 0 && !placeFrom(typed)) || state.done === true} t={t} />}>
    <Group hint={t('addProjectHint')}><Row tall title={t('nameLabel')}><Field label={t('nameLabel')} value={name} onChange={setName} data-modal-autofocus="" /></Row></Group>
    <Places dirs={dirs} min={0} onChange={change} typed={typed} setTyped={setTyped} t={t} />
  </Dialog>
}

/** Take a repository from its project; its clone goes only when that is ticked and nothing in it exists nowhere else (0171 rows 12, 15). */
export function RemoveRepository({ project, dir, onClose, onSaved, t }) {
  const [state, save] = useSave('/hookah/projects/project/repository'), [erase, setErase] = useState(false), [held, setHeld] = useState(undefined)
  const name = placesOf(project).find(place => place.id === dir)?.label ?? dir
  useEffect(() => {
    let live = true
    const told = reason => { if (live) setHeld(reason ?? '') }
    getJson(`/hookah/projects/project/held?project=${encodeURIComponent(project.id)}&dir=${encodeURIComponent(dir)}`).then(({ reason }) => told(reason), error => told(String(error?.message ?? error)))
    return () => { live = false }
  }, [project.id, dir])
  const onRemove = async () => { if (await save({ projectId: project.id, dir, action: 'remove', erase }) !== undefined) onSaved() }
  // The settings it leads back to keep what they open with, so they wait until the project is read without it.
  const gone = !project.clones?.some(clone => clone.dir === dir)
  useEffect(() => { if (gone) onClose() }, [gone])
  return <Dialog title={fill(t('removeRepositoryTitle'), { name })} close={t('close')} onClose={onClose}
    footer={<Footer state={state} danger={erase} onClose={onClose} onSubmit={onRemove} idle={t(state.done ? 'removing' : 'remove')} busy={t('removing')} disabled={state.done === true} t={t} />}>
    <p className="hui-pj-say">{t('removeRepositoryConfirm')}</p>
    <div className="hui-pj-erase"><Checkbox label={t('deleteClone')} checked={erase} disabled={held !== ''} onChange={setErase} />
      <p className="hui-kit-hint" role="status">{held === undefined ? t('checkingClone') : held === '' ? t('deleteCloneHint') : fill(t('notPossibleNow'), { reason: held })}</p></div>
  </Dialog>
}

/** Forget a project; the dialog says what stays (0110 row 10). */
export function DeleteProject({ project, onClose, onSaved, t }) {
  const [state, save] = useSave('/hookah/projects/project/delete')
  const onDelete = async () => { if (await save({ projectId: project.id }) !== undefined) { onSaved(); onClose() } }
  return <Dialog title={fill(t('deleteProjectTitle'), { name: project.name })} close={t('close')} onClose={onClose}
    footer={<Footer state={state} danger onClose={onClose} onSubmit={onDelete} idle={t('delete')} busy={t('deleting')} t={t} />}>
    <p className="hui-pj-say">{t('deleteProjectConfirm')}</p></Dialog>
}

/** The buttons of an archive dialog: Stop and archive when something works, or after a refusal, which may be for work the page cannot see. */
const ArchiveButtons = ({ saving = false, error, stop, run, onClose, t }) => <>
  {error !== undefined && <Failed>{fill(t('saveFailed'), { reason: error })}</Failed>}
  <Button onClick={onClose}>{t('cancel')}</Button>
  {(stop || error !== undefined) && <Button disabled={saving} onClick={() => run(true)}>{t('stopAndArchive')}</Button>}
  <Button kind="main" disabled={saving} onClick={() => run(false)}>{saving ? t('archiving') : t('archive')}</Button>
</>

/** Archive a thread: what dsh will clean up, then the host's report of what it did. */
export function ArchiveThread({ job: { thread, report, ...job }, t }) {
  const close = () => setArchive(undefined)
  return <Dialog title={t('archiveTitle')} close={t('close')} onClose={close}
    footer={report !== undefined ? <Button kind="main" onClick={close}>{t('done')}</Button> : <ArchiveButtons {...job} stop={thread.state === 'working'} run={runArchive} onClose={close} t={t} />}>
    <p className="hui-pj-say" role={report === undefined ? undefined : 'status'}>{report ?? fill(t('archiveConfirm'), { task: thread.task, branch: thread.branch })}</p></Dialog>
}

/** Archive every resolved thread of a list (0130 row 8). */
export function ArchiveResolved({ job: { threads, saving = false, archived, refused = [] }, t }) {
  const short = task => { const one = task.replace(/\s+/g, ' ').trim(); return one.length > 80 ? `${one.slice(0, 79)}…` : one }, close = () => setBulkArchive(undefined)
  return <Dialog title={t('archiveResolvedTitle')} close={t('close')} onClose={close}
    footer={archived !== undefined ? <Button kind="main" onClick={close}>{t('done')}</Button> : <>
      <Button disabled={saving} onClick={close}>{t('cancel')}</Button>
      <Button kind="main" disabled={saving} onClick={runBulkArchive}>{saving ? t('archiving') : t('archive')}</Button></>}>
    {archived === undefined ? <p className="hui-pj-say">{plural(t, 'archiveResolvedConfirm', threads.length)}</p> : <div role="status">
      <p className="hui-pj-say">{fill(t('archivedKofN'), { k: archived, n: threads.length })}</p>
      {refused.map((r, i) => <Failed key={i}>{fill(t('archiveRefused'), { task: short(r.task), reason: r.reason })}</Failed>)}</div>}
  </Dialog>
}

/** Archive a project and, first, its sessions in dsh (0110 row 6). */
export function ArchiveProject({ project, job, t }) {
  const open = project.threads.filter(thread => thread.state !== 'archived'), close = () => setProjectArchive(undefined), hub = project.coordinator
  return <Dialog title={fill(t('archiveProjectTitle'), { name: project.name })} close={t('close')} onClose={close}
    footer={<ArchiveButtons {...job} stop={open.some(thread => thread.state === 'working') || hub?.state === 'working'} run={runProjectArchive} onClose={close} t={t} />}>
    <p className="hui-pj-say">{fill(t('archiveProjectConfirm'), { sessions: plural(t, 'sessions', open.length + (hub === undefined || hub.state === 'archived' ? 0 : 1)) })}</p></Dialog>
}
