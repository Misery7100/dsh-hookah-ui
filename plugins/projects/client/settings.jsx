// A project's settings: six short pages, built like dsh's own settings window; Save sends only what changed (0051 p0#3, 3A).
import { useState } from 'react'
import { IconBranchOutlineRegular, IconChecklistOutlineRegular, IconFolderOpenOutlineRegular, IconGaugeOutlineRegular, IconListPenOutlineRegular, IconSettingsOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Dialog, Field, Group, Row } from '../../../kit/kit.jsx'
import { useChoices, useSave } from './api.js'
import { changesOf } from './changes.js'
import { Footer } from './dialogs.jsx'
import { Folders, ModelField, PresetField, ReviewerWarning } from './fields.jsx'
import { fill } from './words.js'

const none = { provider: '', model: '', effort: '' }
const lines = globs => Object.fromEntries(Object.entries(globs ?? {}).map(([dir, list]) => [dir, list.join('\n')]))

function Models({ form, set, models, subagentModels, t }) {
  return <>
    <ModelField label={t('threadModel')} value={form.threadModel} models={models} onChange={threadModel => set({ threadModel })} t={t} />
    <ModelField label={t('coordinatorModel')} value={form.coordinatorModel} models={models} onChange={coordinatorModel => set({ coordinatorModel })} t={t} />
    {/* Empty: the reviewer model of the defaults (0131 row 17). */}
    <ModelField label={t('reviewerModel')} hint={t('reviewerShort')} value={form.reviewerModel} models={models} onChange={reviewerModel => set({ reviewerModel })} t={t} />
    <ReviewerWarning value={form.reviewerModel} allowed={subagentModels} t={t} />
  </>
}

function About({ form, set, project, presets, t }) {
  return <>
    <Group>
      <PresetField label={t('presetLabel')} value={form.preset} presets={presets} onChange={preset => set({ preset })} t={t} />
      <PresetField label={t('coordinatorPresetLabel')} value={form.coordinatorPreset} presets={presets} onChange={coordinatorPreset => set({ coordinatorPreset })}
        locked={project.coordinator ? t('coordinatorPresetLocked') : undefined} t={t} />
      {project.home !== undefined && <Row title={t('projectFolder')} hint={`${project.home} · ${t('projectFolderHint')}`} />}
      <Row title={t('memoryPath')} hint={t('memoryHint')}><Field label={t('memoryPath')} value={form.memory} onChange={memory => set({ memory })} /></Row>
    </Group>
    <Folders dirs={form.dirs} min={1} onChange={dirs => set({ dirs })} typed={form.typedDir} setTyped={typedDir => set({ typedDir })} t={t} />
  </>
}

const Rules = ({ form, set, t }) => <>
  <Row tall title={t('rulesLabel')} hint={t('rulesHint')}><Area label={t('rulesLabel')} rows={6} value={form.rules} onChange={rules => set({ rules })} /></Row>
  <Row tall title={t('reviewRulesLabel')} hint={t('reviewRulesHint')}><Area label={t('reviewRulesLabel')} rows={4} value={form.reviewRules} onChange={reviewRules => set({ reviewRules })} /></Row>
</>

/** What runs and what is skipped in each saved folder; a folder added now gets its part once it is saved (0139 rows 2-5). */
const Checks = ({ form, set, project, t }) => project.dirs.filter(dir => form.dirs.includes(dir)).map(dir => <Group key={dir} title={project.dirs.length > 1 ? dir : undefined}>
  {[['checks', 'checkCommandLabel', 'checksHint', 'checkPlaceholder', 3], ['checkFiles', 'checkFilesLabel', 'checkFilesHint', 'checkFilesPlaceholder', 2], ['reviewSkip', 'reviewSkipLabel', 'reviewSkipHint', 'reviewSkipPlaceholder', 2]]
    .map(([key, label, hint, placeholder, rows]) => <Row key={key} tall title={t(label)} hint={t(hint)}>
      <Area code rows={rows} label={`${t(label)}: ${dir}`} placeholder={t(placeholder)} value={form[key][dir] ?? ''} onChange={text => set({ [key]: { ...form[key], [dir]: text } })} /></Row>)}
</Group>)

function Limits({ form, set, t }) {
  const field = (label, value, onChange, inputMode) => <Row title={t(label)}><Field label={t(label)} inputMode={inputMode} placeholder={t('budgetNone')} value={value} onChange={onChange} className="hui-pj-short" /></Row>
  return <Group hint={t('budgetHint')}>
    {field('budgetDaily', form.budget.daily, daily => set({ budget: { ...form.budget, daily } }), 'decimal')}
    {field('budgetWeekly', form.budget.weekly, weekly => set({ budget: { ...form.budget, weekly } }), 'decimal')}
    <Row title={t('pauseAtBudget')}><Switch label={t('pauseAtBudget')} checked={form.pauseAtBudget} onChange={pauseAtBudget => set({ pauseAtBudget })} /></Row>
    {field('threadsPerDay', form.maxThreadsPerDay, maxThreadsPerDay => set({ maxThreadsPerDay }), 'numeric')}
  </Group>
}

// Off without dsh's forge, which reads and binds the pull requests; one that is on can still be turned off (0105 row 4).
const PullRequests = ({ form, set, forge, t }) => <Row title={t('pullRequests')} hint={forge ? undefined : t('pullsNeedForge')}>
  <Switch label={t('pullRequests')} checked={form.pullRequests} disabled={!forge && !form.pullRequests} onChange={pullRequests => set({ pullRequests })} /></Row>

const PAGES = [['models', IconSettingsOutlineRegular, Models], ['projectGroup', IconFolderOpenOutlineRegular, About], ['rulesGroup', IconListPenOutlineRegular, Rules],
  ['checksGroup', IconChecklistOutlineRegular, Checks], ['limitsGroup', IconGaugeOutlineRegular, Limits], ['pullsLabel', IconBranchOutlineRegular, PullRequests]]

export function ProjectSettings({ project: polled, onClose, onSaved, onDialog, t, ...rest }) {
  // The project as the dialog opened: a later poll must not turn an edit made elsewhere into a change of ours.
  const [project] = useState(polled), [page, setPage] = useState('models'), choices = useChoices()
  const [form, setForm] = useState(() => ({
    threadModel: project.threadModel, coordinatorModel: project.coordinatorModel, reviewerModel: project.reviewerModel ?? none, preset: project.preset, coordinatorPreset: project.coordinatorPreset ?? '',
    memory: project.memory, rules: project.rules ?? '', reviewRules: project.reviewRules ?? '', dirs: project.dirs, typedDir: '', checks: project.checks ?? {}, checkFiles: lines(project.checkFiles), reviewSkip: lines(project.reviewSkip),
    budget: Object.fromEntries(['daily', 'weekly'].map(period => [period, String(project.budget?.[period] ?? '')])),
    maxThreadsPerDay: String(project.maxThreadsPerDay ?? ''), pauseAtBudget: project.pauseAtBudget === true, pullRequests: project.pullRequests === true,
  }))
  const [state, save] = useSave('/hookah/projects/project'), set = patch => setForm(previous => ({ ...previous, ...patch }))
  const onSave = async () => {
    const changes = changesOf(project, form)
    if (Object.keys(changes).length === 0) return onClose()
    const reply = await save({ id: project.id, changes })
    if (reply === undefined) return undefined
    onSaved()
    // A warning (the coordinator kept its model) keeps the dialog open, so that it is read.
    return reply.warning === undefined ? onClose() : undefined
  }
  const Page = PAGES.find(([id]) => id === page)[2]
  // Archive and Delete open their own confirmation in place of this dialog.
  const start = <span className="hui-pj-start">
    {project.archivedAt === undefined && <Button kind="quiet" aria-haspopup="dialog" onClick={() => onDialog('archive')}>{t('archive')}</Button>}
    <Button kind="quiet" danger aria-haspopup="dialog" onClick={() => onDialog('delete')}>{t('delete')}</Button></span>
  return <Dialog size="wide" title={fill(t('settingsOf'), { name: project.name })} close={t('close')} onClose={onClose}
    footer={<Footer state={state} start={start} onClose={onClose} onSubmit={onSave} idle={t('save')} busy={t('saving')} t={t} />}>
    <div className="hui-pj-settings">
      <nav aria-label={t('settings')}>{PAGES.map(([id, Icon]) => <button key={id} type="button" aria-current={page === id ? 'page' : undefined} data-modal-autofocus={id === 'models' ? '' : undefined}
        onClick={() => setPage(id)}><Icon size={16} aria-hidden="true" />{t(id)}</button>)}</nav>
      <div className="hui-pj-setpage" key={page}><Page {...{ form, set, project, t }} {...choices} {...rest} /></div>
    </div>
  </Dialog>
}
