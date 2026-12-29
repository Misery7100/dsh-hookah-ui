// A project's settings: a window in the form of dsh's own, saved as you go (0162 rows 20, 21, 10).
import { useRef, useState } from 'react'
import { IconBranchOutlineRegular, IconCheckCircleOutlineRegular, IconChecklistOutlineRegular, IconCloseOutlineRegular, IconGaugeOutlineRegular, IconListPenOutlineRegular, IconPlayOutlineRegular, IconSettingsOutlineRegular, IconLayersOutlineRegular, Modal, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Failed, Field, Group, Row } from '../../../kit/kit.jsx'
import { post, useChoices } from './api.js'
import { formOf, ofDirs, savedAs, unsaved } from './changes.js'
import { Folders, ModelField, PresetField, ReviewerWarning } from './fields.jsx'
import { fill } from './words.js'

/** What a control saves with: a choice at once, a text when it is left. */
const either = ({ set, keep, leave }, key) => ({ onChange: (value, typing) => (typing ? set : keep)({ [key]: value }), onLeave: leave(key) })

function General({ form, set, keep, leave, typed, setTyped, project, presets, onDialog, t }) {
  const saves = { set, keep, leave }
  return <>
    <Folders dirs={form.dirs} min={1} onChange={dirs => keep({ dirs })} typed={typed} setTyped={setTyped} t={t} />
    <Group title={t('sessionsTitle')}>
      <PresetField label={t('presetLabel')} value={form.preset} presets={presets} {...either(saves, 'preset')} t={t} />
      <PresetField label={t('coordinatorPresetLabel')} value={form.coordinatorPreset} presets={presets} {...either(saves, 'coordinatorPreset')} hint={project.coordinator && t('fromNextRollover')} t={t} />
      <Row title={t('memoryPath')} hint={t('memoryHint')}><Field label={t('memoryPath')} value={form.memory} onChange={memory => set({ memory })} onBlur={leave('memory')} /></Row>
      {project.home !== undefined && <Row title={t('projectFolder')} hint={`${project.home} · ${t('projectFolderHint')}`} />}
    </Group>
    {/* Each opens its own confirmation in place of this window. */}
    <Group title={t('putAway')}>
      {project.archivedAt === undefined && <Row title={t('archiveProject')} hint={t('archiveProjectHint')}><Button aria-haspopup="dialog" onClick={() => onDialog('archive')}>{t('archiveDots')}</Button></Row>}
      <Row title={t('deleteProject')} hint={t('deleteProjectHint')}><Button danger aria-haspopup="dialog" onClick={() => onDialog('delete')}>{t('deleteDots')}</Button></Row>
    </Group>
  </>
}

const Models = ({ form, set, keep, leave, models, providers, subagentModels, t }) => <Group title={t('models')} hint={t('modelsHint')}>
  {[['threadModel', 'threadList'], ['coordinatorModel', 'coordinator'], ['reviewerModel', 'reviewer', 'reviewerShort']].map(([key, label, hint]) =>
    <ModelField key={key} label={t(label)} hint={hint && t(hint)} value={form[key]} models={models} providers={providers} {...either({ set, keep, leave }, key)} t={t} />)}
  <ReviewerWarning value={form.reviewerModel} allowed={subagentModels} t={t} />
</Group>

const Rules = ({ form, set, leave, t }) => <>
  <Row tall title={t('rulesLabel')} hint={t('rulesHint')}><Area label={t('rulesLabel')} rows={8} value={form.rules} onChange={rules => set({ rules })} onBlur={leave('rules')} /></Row>
  <Row tall title={t('reviewRulesLabel')} hint={t('reviewRulesHint')}><Area label={t('reviewRulesLabel')} rows={6} value={form.reviewRules} onChange={reviewRules => set({ reviewRules })} onBlur={leave('reviewRules')} /></Row>
</>

/** A command of several lines with their numbers; its lines never wrap, so a number stands at its line. */
function Script({ value, ...rest }) {
  const count = value.split('\n').length
  return <div className="hui-pj-script"><span aria-hidden="true">{Array.from({ length: count }, (_, i) => i + 1).join('\n')}</span>
    <Area code rows={Math.max(3, count)} wrap="off" value={value} {...rest} /></div>
}

/** What a finished run of the check says when it did not pass. */
const failedAs = (ran, t) => fill(t(ran.timedOut ? 'checkTimedOut' : ran.signal ? 'checkKilled' : 'checkFailedNow'), { n: ran.seconds, code: ran.exitCode, signal: ran.signal })

/** One folder's check: the script, a run of it now, and the files it has to do with (0139 rows 2-5). `runs` outlive the look at other pages. */
function Check({ dir, titled, form, set, leave, project, runs, setRuns, t }) {
  const command = form.checks[dir] ?? '', edit = (key, text) => set({ [key]: { ...form[key], [dir]: text } })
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
  return <Group title={titled ? dir : t('checkTitle')} hint={t('checksHint')}>
    <Script label={`${t('checkCommandLabel')}: ${dir}`} placeholder={t('checkPlaceholder')} value={command} onChange={text => edit('checks', text)} onBlur={leave('checks')} />
    <div className="hui-pj-ran">
      <Button icon={<IconPlayOutlineRegular size={14} />} disabled={command.trim() === ''} aria-disabled={ran.busy} aria-label={titled ? `${t('runNow')}: ${dir}` : undefined} onClick={run}>{t('runNow')}</Button>
      <span className="hui-kit-hint" role="status">{ran.busy ? t('runningCheck') : ran.passed ? <><IconCheckCircleOutlineRegular size={14} aria-hidden="true" />{fill(t('checkPassed'), { n: ran.seconds })}{ran.output && ` ${ran.output}`}</> : ran.passed === undefined ? t('runHint') : ''}</span>
      {ran.passed === false && <Failed>{failedAs(ran, t)}</Failed>}
      {ran.error !== undefined && <Failed>{fill(t('checkNotRun'), { reason: ran.error })}</Failed>}
    </div>
    {ran.passed === false && ran.output && <pre className="hui-pj-output">{ran.output}</pre>}
    {[['checkFiles', 'checkFilesLabel', 'checkFilesHint', 'checkFilesPlaceholder'], ['reviewSkip', 'reviewSkipLabel', 'reviewSkipHint', 'reviewSkipPlaceholder']].map(([key, label, hint, placeholder]) =>
      <Row key={key} tall title={t(label)} hint={t(hint)}><Area code rows={2} label={`${t(label)}: ${dir}`} placeholder={t(placeholder)} value={form[key][dir] ?? ''} onChange={text => edit(key, text)} onBlur={leave(key)} /></Row>)}
  </Group>
}

const Checks = rest => rest.form.dirs.map(dir => <Check key={dir} dir={dir} titled={rest.form.dirs.length > 1} {...rest} />)

function Limits({ form, set, keep, leave, t }) {
  const field = (label, value, key, onChange, inputMode) => <Row title={t(label)}><Field label={t(label)} inputMode={inputMode} placeholder={t('budgetNone')} value={value} onChange={onChange} onBlur={leave(key)} className="hui-pj-short" /></Row>
  return <Group title={t('limitsGroup')} hint={t('budgetHint')}>
    {field('budgetDaily', form.budget.daily, 'budget', daily => set({ budget: { ...form.budget, daily } }), 'decimal')}
    {field('budgetWeekly', form.budget.weekly, 'budget', weekly => set({ budget: { ...form.budget, weekly } }), 'decimal')}
    <Row title={t('pauseAtBudget')}><Switch label={t('pauseAtBudget')} checked={form.pauseAtBudget} onChange={pauseAtBudget => keep({ pauseAtBudget })} /></Row>
    {field('threadsPerDay', form.maxThreadsPerDay, 'maxThreadsPerDay', maxThreadsPerDay => set({ maxThreadsPerDay }), 'numeric')}
  </Group>
}

// Off without dsh's forge, which reads and binds the pull requests; one that is on can still be turned off (0105 row 4).
const PullRequests = ({ form, keep, forge, t }) => <Row title={t('pullRequests')} hint={forge ? undefined : t('pullsNeedForge')}>
  <Switch label={t('pullRequests')} checked={form.pullRequests} disabled={!forge && !form.pullRequests} onChange={pullRequests => keep({ pullRequests })} /></Row>

const PAGES = [['generalGroup', IconSettingsOutlineRegular, General], ['models', IconLayersOutlineRegular, Models], ['checksGroup', IconChecklistOutlineRegular, Checks],
  ['rulesGroup', IconListPenOutlineRegular, Rules], ['limitsGroup', IconGaugeOutlineRegular, Limits], ['pullsLabel', IconBranchOutlineRegular, PullRequests]]

/** The form, and what saves it: one field at a time, one after another, so a refused one holds up no other. */
function useForm(polled, onSaved) {
  // As the window opened: a later poll must not turn an edit made elsewhere into a change of ours.
  const base = useRef(polled), turn = useRef(Promise.resolve()), refused = useRef({}), news = useRef(0)
  const [form, setForm] = useState(() => formOf(polled)), now = useRef(form), [state, setState] = useState({})
  const set = patch => { now.current = { ...now.current, ...patch }; setForm(now.current) }
  const isUnsaved = key => Object.keys(unsaved(base.current, key, now.current[key])).length > 0
  const store = async (key, value) => {
    const changes = unsaved(base.current, key, value)
    let error, reply
    if (Object.keys(changes).length > 0) {
      setState({ saving: true })
      // An empty reviewer model is the one of all projects (0131 row 17).
      const { reviewerModel, ...others } = changes, body = reviewerModel?.model === '' ? { changes: others, follow: ['reviewerModel'] } : { changes }
      try { reply = await post('/hookah/projects/project', { id: polled.id, ...body }) } catch (e) { error = String(e?.message ?? e) }
    }
    if (reply !== undefined) {
      const stored = key === 'dirs' ? reply.dirs ?? value : value
      base.current = savedAs(base.current, key, stored)
      if (key === 'dirs') set({ ...ofDirs(now.current, stored), ...now.current.dirs === value && { dirs: stored } })
      if (reply.warning !== undefined) news.current += 1
      onSaved()
    }
    // A refusal stands until its text is mended or put back.
    refused.current = { ...Object.fromEntries(Object.entries(refused.current).filter(([other]) => other !== key && isUnsaved(other))), ...error !== undefined && { [key]: error } }
    setState(before => reply === undefined && error === undefined ? { ...before } : { done: reply !== undefined, warning: reply?.warning })
    return error === undefined
  }
  /** Resolves to false after a refusal. */
  const send = (key, value = now.current[key]) => turn.current = turn.current.then(() => store(key, value))
  /** A choice: shown and saved at once; refused, it goes back, unless another was made meanwhile. */
  const keep = async patch => {
    const [[key, value]] = Object.entries(patch)
    set(patch)
    const taken = await send(key)
    if (!taken) news.current += 1
    if (!taken && now.current[key] === value) set({ [key]: formOf(base.current)[key] })
    return taken
  }
  /** Saves all that is not yet; what the owner has still to read of it, if anything. */
  const settle = async () => {
    const before = news.current
    for (const key of Object.keys(now.current)) await send(key)
    const left = Object.entries(refused.current).map(([key, why]) => [key, now.current[key], why])
    return left.length > 0 || news.current > before ? JSON.stringify([left, news.current]) : undefined
  }
  return { form, state: { ...state, error: Object.values(refused.current)[0] }, set, keep, leave: key => () => send(key), settle }
}

/** Long enough for a refusal to be seen before a second press goes past it. */
const SEEN_MS = 800

export function ProjectSettings({ project, onClose, onSaved, onDialog, t, ...rest }) {
  const [page, setPage] = useState('generalGroup'), [typed, setTyped] = useState(''), [runs, setRuns] = useState({}), choices = useChoices(), { state, settle, ...saves } = useForm(project, onSaved)
  const shown = useRef({}), going = useRef(false)
  // Escape leaves a field without a word, so what is typed goes now. A new refusal or warning keeps the window once, to be read.
  const go = async then => {
    if (going.current) return
    going.current = true
    const unread = await settle(), seen = shown.current
    going.current = false
    if (unread === undefined || unread === seen.what && Date.now() - seen.at > SEEN_MS) return then()
    if (unread !== seen.what) shown.current = { what: unread, at: Date.now() }
  }
  const close = () => go(onClose), leaveFor = name => go(() => onDialog(name))
  const Page = PAGES.find(([id]) => id === page)[2], message = state.error !== undefined ? fill(t('saveFailed'), { reason: state.error }) : state.warning !== undefined ? fill(t('savedWithWarning'), { warning: state.warning }) : undefined
  return <Modal open headless title={t('projectSettings')} onClose={close} className="hui-kit-dialog hui-pj-window">
    <header className="hui-pj-winhead"><h2>{t('projectSettings')}</h2>
      {message ? <Failed>{message}</Failed> : <span className="hui-kit-hint" role="status">{state.saving ? t('saving') : state.done ? t('saved') : ''}</span>}
      <button type="button" aria-label={t('close')} onClick={close}><IconCloseOutlineRegular size={19} aria-hidden="true" /></button></header>
    <div className="hui-pj-settings">
      <nav aria-label={t('settings')}>{PAGES.map(([id, Icon]) => <button key={id} type="button" aria-current={page === id ? 'page' : undefined} data-modal-autofocus={id === 'generalGroup' ? '' : undefined}
        onClick={() => setPage(id)}><Icon size={16} aria-hidden="true" />{t(id)}</button>)}</nav>
      <div className="hui-pj-setpage" key={page}><Page {...saves} {...{ typed, setTyped, runs, setRuns, project, t }} {...choices} {...rest} onDialog={leaveFor} /></div>
    </div>
  </Modal>
}
