// A project's settings: a window in the form of dsh's own, saved as you go (0162 rows 20, 10; 0165 row 8).
import { useEffect, useRef, useState } from 'react'
import { IconAgentPresetOutlineRegular, IconBranchOutlineRegular, IconCheckCircleOutlineRegular, IconCloseOutlineRegular, IconDatabaseOutlineRegular, IconListPenOutlineRegular, IconPlayOutlineRegular, IconSettingsOutlineRegular, IconShieldOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Failed, Field, Group, Row } from '../../../kit/kit.jsx'
import { post, useChoices } from './api.js'
import { Places } from './fields.jsx'
import { useForm } from './form.js'
import { Memory } from './memory.jsx'
import { RolloverButton } from './rows.jsx'
import { Rules, withEdit } from './rules.jsx'
import { Ladder, ModelValue, PresetValue, PullRequests, Reviewer, RolloverAt, Spending, ThreadLimits, Tools, ToolsValue } from './values.jsx'
import { clonesIn } from './state.js'
import { fill } from './words.js'

const General = ({ v, typed, setTyped, project, onSaved, onDialog, t }) => <>
  <Group title={t('projectWord')}>
    <Row title={t('name')}><Field label={t('name')} value={v.form.name} onChange={name => v.set({ name })} onBlur={v.leave('name')} /></Row>
    {project.home !== undefined && <Row title={t('projectFolder')} hint={`${project.home} · ${t('projectFolderHint')}`} />}
  </Group>
  <Places dirs={v.form.dirs} project={project} min={1} onChange={dirs => v.keep({ dirs })} onRemove={dir => onDialog('repository', dir)} reload={onSaved} typed={typed} setTyped={setTyped} t={t} />
  <Spending v={v} />
  {/* Each opens its own confirmation in place of this window. */}
  <Group title={t('putAway')}>
    {project.archivedAt === undefined && <Row title={t('archiveProject')} hint={t('archiveProjectHint')}><Button aria-haspopup="dialog" onClick={() => onDialog('archive')}>{t('archiveDots')}</Button></Row>}
    <Row title={t('deleteProject')} hint={t('deleteProjectHint')}><Button danger aria-haspopup="dialog" onClick={() => onDialog('delete')}>{t('deleteDots')}</Button></Row>
  </Group>
</>

function Coordinator({ v, project, onSaved, tools, setTools, t }) {
  if (tools) return <Tools v={v} onBack={() => setTools(false)} />
  const runs = project.coordinator !== undefined && project.coordinator.state !== 'archived', idle = project.archivedAt === undefined && project.pausedAt === undefined
  return <>
    <Group title={t('sessionTitle')}>
      <ModelValue v={v} of="coordinatorModel" title={t('model')} />
      <PresetValue v={v} of="coordinatorPreset" title={t('preset')} hint={runs ? t('fromNextRollover') : undefined} />
      {/* A paused project's coordinator is not rolled over by the host. */}
      {runs && idle && <div className="hui-pj-now">{project.rollover === undefined ? <RolloverButton kind="line" project={project} reload={onSaved} t={t}>{t('rolloverNow')}</RolloverButton> : <p className="hui-kit-hint" role="status">{t('rollingOver')}</p>}</div>}
    </Group>
    <Group title={t('contextTitle')}><RolloverAt v={v} /></Group>
    <Group title={t('tools')}><ToolsValue v={v} onOpen={() => setTools(true)} /></Group>
  </>
}

const Threads = ({ v, t }) => <>
  <Group title={t('sessionTitle')}><ModelValue v={v} of="threadModel" title={t('model')} /><PresetValue v={v} of="preset" title={t('preset')} /></Group>
  <Ladder v={v} />
  <Group title={t('limitsGroup')}><ThreadLimits v={v} /></Group>
</>

/** A command of several lines with their numbers; its lines never wrap, so a number stands at its line. */
function Script({ value, ...rest }) {
  const count = value.split('\n').length
  return <div className="hui-pj-script"><span aria-hidden="true">{Array.from({ length: count }, (_, i) => i + 1).join('\n')}</span>
    <Area code rows={Math.max(3, count)} wrap="off" value={value} {...rest} /></div>
}

/** What a finished run of the check says when it did not pass. */
const failedAs = (ran, t) => fill(t(ran.timedOut ? 'checkTimedOut' : ran.signal ? 'checkKilled' : 'checkFailedNow'), { n: ran.seconds, code: ran.exitCode, signal: ran.signal })

/** One folder's check: the script, a run of it now, and the files it depends on (0139 rows 2-5). `runs` outlive the look at other pages. */
function Check({ dir, titled, v, project, runs, setRuns, t }) {
  const { form, set, leave } = v, command = form.checks[dir] ?? '', edit = (key, text) => set({ [key]: { ...form[key], [dir]: text } })
  // A result is of the script that ran: none is shown beside another one.
  const last = runs[dir], ran = last?.busy || last?.command === command.trim() ? last : {}
  const run = async () => {
    if (ran.busy) return
    const tell = result => setRuns(all => ({ ...all, [dir]: { command: command.trim(), ...result } }))
    tell({ busy: true })
    // What the field holds is saved first: the host runs only what it has stored (0116 row 1).
    if (!await leave('checks')()) return tell({})
    try { tell((await post('/hookah/projects/project/check', { id: project.id, dir })).run) } catch (error) { tell({ error: String(error?.message ?? error) }) }
  }
  return <Group title={titled ? project.clones?.find(clone => clone.dir === dir)?.name ?? dir : t('checkTitle')} hint={t('checksHint')}>
    <Script label={`${t('checkCommandLabel')}: ${dir}`} placeholder={t('checkPlaceholder')} value={command} onChange={text => edit('checks', text)} onBlur={leave('checks')} />
    <div className="hui-pj-ran">
      <Button icon={<IconPlayOutlineRegular size={14} />} disabled={command.trim() === ''} aria-disabled={ran.busy} aria-label={titled ? `${t('runNow')}: ${dir}` : undefined} onClick={run}>{t('runNow')}</Button>
      <span className="hui-kit-hint" role="status">{ran.busy ? t('runningCheck') : ran.passed ? <><IconCheckCircleOutlineRegular size={14} aria-hidden="true" />{fill(t('checkPassed'), { n: ran.seconds })}{ran.output && ` ${ran.output}`}</> : ran.passed === undefined ? t('runHint') : ''}</span>
      {ran.passed === false && <Failed>{failedAs(ran, t)}</Failed>}
      {ran.error !== undefined && <Failed>{fill(t('checkNotRun'), { reason: ran.error })}</Failed>}
    </div>
    {ran.passed === false && ran.output && <pre className="hui-pj-output">{ran.output}</pre>}
    {[['checkFiles', 'checkFilesLabel', 'checkFilesHint', 'checkFilesPlaceholder'], ['reviewSkip', 'reviewSkipLabel', 'reviewSkipHint', 'reviewSkipPlaceholder']].map(([key, label, hint, placeholder]) =>
      <Row key={key} tall title={t(label)} hint={t(hint)}><Area code rows={1} label={`${t(label)}: ${dir}`} placeholder={t(placeholder)} value={form[key][dir] ?? ''} onChange={text => edit(key, text)} onBlur={leave(key)} /></Row>)}
  </Group>
}

const Checks = ({ v, t, ...rest }) => <>
  {v.form.dirs.map(dir => <Check key={dir} dir={dir} titled={v.form.dirs.length > 1} v={v} t={t} {...rest} />)}
  <Group title={t('reviewTitle')}><Reviewer v={v} /></Group>
  <Group title={t('acceptTitle')}><PullRequests v={v} /></Group>
</>

/** The pages, and the values of all projects each has; those a project has for itself are counted in the list. */
const PAGES = [['generalGroup', IconSettingsOutlineRegular, General, ['budgetDaily', 'budgetWeekly', 'pauseAtBudget']],
  ['coordinator', IconAgentPresetOutlineRegular, Coordinator, ['coordinatorModel', 'coordinatorPreset', 'rolloverTokens', 'coordinatorHiddenTools']],
  ['threadList', IconBranchOutlineRegular, Threads, ['threadModel', 'preset', 'ladder', 'maxThreadsPerDay', 'maxStepsPerTurn', 'runawayUsd', 'threadStopTokens', 'threadCompactTokens']],
  ['checksGroup', IconShieldOutlineRegular, Checks, ['reviewerModel', 'reviewers', 'tester', 'pullRequests']], ['rulesGroup', IconListPenOutlineRegular, Rules, []], ['memory', IconDatabaseOutlineRegular, Memory, []]]

/** Long enough for a refusal to be seen before a second press goes past it. */
const SEEN_MS = 800

export function ProjectSettings({ project, shared, onClose, onSaved, onDialog, forge, subagentModels, t }) {
  const [page, setPage] = useState('generalGroup'), [tools, setTools] = useState(false), [typed, setTyped] = useState(''), [runs, setRuns] = useState({}), [edit, setEdit] = useState(undefined), choices = useChoices()
  const { state, settle, ...form } = useForm({ ...project, shared }, change => post('/hookah/projects/project', { id: project.id, ...change }), onSaved)
  const v = { ...form, ...choices, forge, subagentModels, t }, shown = useRef({}), going = useRef(false), writing = useRef(undefined)
  const ready = clonesIn(project, 'ready').map(clone => clone.dir).filter(dir => !form.form.dirs.includes(dir))
  useEffect(() => { if (ready.length > 0) form.grow(ready) }, [ready.join('\n')])
  /** Saves the rule being written, once however often it is asked; false after a refusal, which leaves it to be mended. */
  const write = () => writing.current ??= (async () => {
    if (edit === undefined) return true
    setEdit({ ...edit, saving: true })
    const taken = await v.keep({ [edit.key]: withEdit(v.form, edit) })
    setEdit(taken ? undefined : edit)
    return taken
  })().finally(() => { writing.current = undefined })
  // Escape leaves a field without a word, so what is typed goes now. A new refusal or warning keeps the window once, to be read.
  const go = async then => {
    if (going.current) return
    going.current = true
    // A rule being written is saved like a field that was left.
    const taken = await write()
    const left = await settle(), unread = taken ? left : JSON.stringify([left, edit.text]), seen = shown.current
    going.current = false
    if (unread === undefined || unread === seen.what && Date.now() - seen.at > SEEN_MS) return then()
    if (unread !== seen.what) shown.current = { what: unread, at: Date.now() }
  }
  const close = () => go(onClose), leaveFor = (name, dir) => go(() => onDialog(name, dir)), Page = PAGES.find(([id]) => id === page)[2]
  const message = state.error !== undefined ? fill(t('saveFailed'), { reason: state.error }) : state.warning !== undefined ? fill(t('savedWithWarning'), { warning: state.warning }) : undefined
  return <Modal open headless title={t('projectSettings')} onClose={close} className="hui-kit-dialog hui-pj-window">
    <header className="hui-pj-winhead"><h2>{t('projectSettings')}</h2>
      {message ? <Failed>{message}</Failed> : <span className="hui-kit-hint" role="status">{state.saving ? t('saving') : state.done ? t('saved') : ''}</span>}
      <button type="button" aria-label={t('close')} onClick={close}><IconCloseOutlineRegular size={19} aria-hidden="true" /></button></header>
    <div className="hui-pj-settings">
      <nav aria-label={t('settings')}>{PAGES.map(([id, Icon, , values]) => {
        const own = values.filter(v.own).length
        return <button key={id} type="button" aria-current={page === id ? 'page' : undefined} data-modal-autofocus={id === 'generalGroup' ? '' : undefined} onClick={() => { setPage(id); setTools(false) }}>
          <Icon size={16} aria-hidden="true" /><span>{t(id)}</span>{own > 0 && <small title={fill(t('ownCount'), { n: own })} aria-label={fill(t('ownCount'), { n: own })}>{own}</small>}</button>
      })}</nav>
      <div className="hui-pj-setpage" key={`${page} ${tools}`}><Page {...{ v, typed, setTyped, runs, setRuns, edit, setEdit, write, tools, setTools, project, onSaved, t }} onDialog={leaveFor} /></div>
    </div>
  </Modal>
}
