// The start screens of the mode Projects: the one of all projects, and that of a project nobody coordinates (0163 rows 14, 15).
// Both have dsh's own input field, over the session of the coordinator it writes to.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IconFolderOpenOutlineRegular, IconPlusOutlineRegular, IconSettingsOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Select } from '../../../kit/kit.jsx'
import { kept, post } from './api.js'
import { Figures } from './Overview.jsx'
import { Rules, Threads, openDialog } from './Project.jsx'
import { Clones, List, PauseButton, ProjectIcon } from './rows.jsx'
import { hasCoordinator, pausedText, placesOf, threadRows, waitsOf } from './state.js'
import { fill } from './words.js'

export const FIELD = 'hookah.projects.field'
const Nothing = () => null, ADD = 'add'

/** The words in an empty field; a phone has room for a few beside the model (0163 row 46). */
const hint = (t, key) => () => t(globalThis.innerWidth < 480 ? 'shortPlaceholder' : key)

/** Inside the field's session: dsh's start screen with `home` in it. A message that is on its way leads to the session. */
export function FieldBody({ sessionId, home, onSent, useSession, renderFactorySlot }) {
  const sent = useSession(session => session.pendingSubmissions), old = useRef(sent)
  useEffect(() => {
    if (sent.some(({ requestId }) => !old.current.some(one => one.requestId === requestId))) onSent(sessionId)
    old.current = sent
  }, [sent])
  return renderFactorySlot('conversation.content', { variant: 'embedded', phase: 'hero', hero: true, headline: home.headline(), onWorkspaceSelected: async () => {}, huiHome: home }, { slots: { views: Nothing } })
}

/** The session `project`'s field writes to, held while it is shown. Without a coordinator the host makes one that starts with the first message. */
function useField(project, retain, mover) {
  const lead = hasCoordinator(project) ? project.coordinator.sessionId : undefined, [made, setMade] = useState({}), [reference, setReference] = useState(undefined)
  // Another preset or model drops the one that was made, or lets one start that could not.
  const none = project.draft === undefined, wants = JSON.stringify([project.coordinatorModel, project.coordinatorPreset])
  useEffect(() => {
    if (lead !== undefined) return undefined
    let live = true
    const told = answer => { if (live) setMade({ of: project.id, wants, ...answer }) }
    post('/hookah/projects/project/draft', { projectId: project.id }).then(told, error => told({ error: String(error?.message ?? error) }))
    return () => { live = false }
  }, [project.id, lead, none, wants])
  const own = made.of === project.id && made.wants === wants ? made : {}, sessionId = lead ?? own.sessionId
  const last = useRef(undefined)
  // Before the next picture, so the field never stands over a session that is not this project's any more. The one
  // before is let go once the next is there and has what was typed.
  useLayoutEffect(() => {
    setReference(undefined)
    if (sessionId === undefined) return undefined
    return retain(sessionId, held => {
      if (last.current !== undefined) mover.current?.(sessionId)
      last.current?.release()
      last.current = held
      setReference(held)
    })
  }, [sessionId])
  useEffect(() => () => { last.current?.release(); last.current = undefined }, [])
  return { reference, error: lead === undefined ? own.error : undefined }
}

function Field({ project, home, retain, openSession, renderSlot, SessionProvider, t }) {
  const mover = useRef(undefined), { reference, error } = useField(project, retain, mover)
  if (error !== undefined) return <Bare title={home.headline()}><Failed>{fill(t('startFailed'), { reason: error })}</Failed>{home.row}{home.after}</Bare>
  return reference && <SessionProvider session={reference}>{renderSlot(FIELD, { home: { ...home, mover: move => { mover.current = move } }, onSent: openSession })}</SessionProvider>
}

/** A start screen without a field. */
const Bare = ({ title, children }) => <div className="hui-pj-page hui-pj-bare"><h1>{title}</h1>{children}</div>

const under = children => <div className="hui-kit hui-pj-page hui-pj-under">{children}</div>

/** All projects: a message to one's coordinator, what waits for the owner, what works now, and the figures. */
export function Start({ data, asking, chosen, onChoose, onAdd, t, ...rest }) {
  const [opened, setOpened] = useState(undefined), projects = data.projects.filter(p => p.archivedAt === undefined).sort((a, b) => a.name.localeCompare(b.name))
  if (projects.length === 0) return <Bare title={t('homeHeadline')}><p className="hui-pj-say">{t(data.projects.length === 0 ? 'homeEmpty' : 'noActive')}</p>
    <Button kind="main" icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={onAdd}>{t('newProject')}</Button></Bare>
  // The one chosen last, else the one with most to answer now: it stays, or a message typed for one would go to another.
  const project = projects.find(p => p.id === chosen) ?? [...projects].sort((a, b) => waitsOf(b, asking) - waitsOf(a, asking))[0]
  kept.chosen = project.id
  const { needs, progress } = threadRows(projects, { history: false, projectRows: true, asking }), list = { named: true, opened, setOpened, t, ...rest }
  const home = {
    lists: true, headline: () => t('homeHeadline'), placeholder: hint(t, 'homePlaceholder'),
    row: <span className="hui-kit hui-pj-place">{/* As dsh's menu of workspaces. */}
      <Select label={t('projectLabel')} value={project.id} onChange={id => { if (id === ADD) onAdd(); else onChoose(id) }}
        options={projects.map(project => ({ id: project.id, label: project.name, title: placesOf(project).map(place => place.id).join('\n'), icon: <ProjectIcon /> }))}
        search={projects.length > 1 ? { label: t('projectSearch'), emptyMessage: t('projectNone') } : undefined}
        menu={{ align: 'start', maxVisibleRows: 6, footer: [{ id: ADD, label: t('newProjectMore'), icon: <IconPlusOutlineRegular size={16} /> }] }}
        face={<><ProjectIcon size={14} />{project.name}</>} /></span>,
    after: under(<>
      <div className="hui-pj-table"><List title={t('needsYou')} rows={needs} {...list} />
        {/* What else rests or is queued stands in its coordinator's session. */}
        <List title={t('workingNow')} rows={progress.filter(row => ['working', 'fixing', 'prOpening', 'checksRunning'].includes(row.state))} {...list} />
        <List title={t('inReview')} rows={progress.filter(row => ['awaitingReview', 'reviewOwed'].includes(row.state))} {...list} /></div>
      <Figures projects={data.projects} t={t} />
    </>),
  }
  return <Field project={project} home={home} t={t} {...rest} />
}

/** A project nobody coordinates: its first message starts who does. */
export function Alone({ project, data, t, ...rest }) {
  const paused = project.pausedAt !== undefined, { reload } = rest, lists = project.threads.length + (project.queued?.length ?? 0) > 0, rules = project.ruleProposals?.length > 0, clones = project.clones?.some(({ state }) => state !== 'ready') ?? false
  const home = {
    lists: lists || rules || clones, headline: () => project.name, placeholder: hint(t, 'alonePlaceholder'),
    note: <p className="hui-pj-note hui-pj-alone">{paused ? pausedText(project, t) : t(project.coordinator === undefined ? 'aloneNote' : 'aloneArchived')}</p>,
    row: <span className="hui-pj-place" title={placesOf(project).map(place => place.id).join('\n')}><IconFolderOpenOutlineRegular size={14} aria-hidden="true" />{placesOf(project).map(place => place.label).join(', ')}</span>,
    after: under(<>
      <div className="hui-pj-buttons hui-pj-ways">
        <Button kind="quiet" icon={<IconSettingsOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => openDialog(project, 'settings')}>{t('settings')}</Button>
        {/* A paused project starts nothing until Resume (0126 row 7). */}
        {paused ? <PauseButton kind="quiet" project={project} reload={reload} t={t} />
          : <Button kind="quiet" icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => openDialog(project, 'thread')}>{t('threadAlone')}</Button>}
      </div>
      <Clones project={project} reload={reload} t={t} />
      <Rules project={project} reload={reload} t={t} />
      {lists && <Threads project={project} data={data} t={t} {...rest} />}
    </>),
  }
  return <Field project={project} home={home} t={t} {...rest} />
}

/** Which project the field wrote to last, also after a reload. */
export const chosenProject = () => { try { return kept.chosen ?? localStorage.getItem('hookah-projects:chosen') ?? undefined } catch { return kept.chosen } }
export function chooseProject(id) {
  kept.chosen = id
  try { localStorage.setItem('hookah-projects:chosen', id) } catch { /* A browser that keeps nothing. */ }
  kept.notify()
}
