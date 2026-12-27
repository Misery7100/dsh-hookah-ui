// Settings › Hookah Harness › Projects: what new projects copy, the alerts and the ladder.
import { useEffect, useState } from 'react'
import { Area, Button, Dialog, Failed, Field, Group, Row, Select } from '../../../kit/kit.jsx'
import { getJson, useChoices, useSave } from './api.js'
import { defaultChanges, modelKey, rungName } from './changes.js'
import { Footer } from './dialogs.jsx'
import { ModelChoice, ModelField, PresetField, ReviewerWarning } from './fields.jsx'
import { fill } from './words.js'

const URL = '/hookah/projects/defaults'

/** One new rung: a model and one of its efforts, or its default; Save posts the whole ladder (0120 row 5). */
function RungDialog({ ladder, models, onClose, onSaved, t }) {
  const [rung, setRung] = useState({ provider: '', model: '', effort: '' }), [state, save] = useSave(URL)
  const onSave = async () => {
    const next = [...ladder, rung]
    if (await save({ changes: { ladder: next } }) === undefined) return
    onSaved(next)
    onClose()
  }
  const efforts = (Array.isArray(models) ? models : []).find(m => modelKey(m) === modelKey(rung))?.efforts ?? []
  return <Dialog title={t('rungDialog')} close={t('close')} onClose={onClose}
    footer={<Footer state={state} onClose={onClose} onSubmit={onSave} idle={t('save')} busy={t('saving')} disabled={rung.model === ''} t={t} />}>
    <Group hint={t('ladderHint')}>
      <Row title={t('rungModel')}><ModelChoice label={t('rungModel')} value={rung} models={models} first={t('chooseModel')} onChange={model => setRung({ ...model, effort: '' })} t={t} /></Row>
      <Row title={t('rungEffort')}><Select label={t('rungEffort')} value={rung.effort} options={[{ id: '', label: t('effortDefault') }, ...efforts.map(id => ({ id, label: id }))]} onChange={effort => setRung({ ...rung, effort })} /></Row>
    </Group>
  </Dialog>
}

/** The escalation ladder: a line per rung with Up, Down and Remove, then Add rung; each change posts the list (0120 row 5). */
function Ladder({ initial, models, t }) {
  const [ladder, setLadder] = useState(initial), [adding, setAdding] = useState(false), [state, save] = useSave(URL)
  const keep = async next => { if (await save({ changes: { ladder: next } }) !== undefined) setLadder(next) }
  const swap = (i, j) => keep(ladder.map((rung, k) => k === i ? ladder[j] : k === j ? ladder[i] : rung))
  return <Group title={t('ladderTitle')} hint={t('ladderHint')}>
    {ladder.length === 0 && <Row title={t('noRungs')} />}
    {ladder.map((rung, i) => {
      const name = rungName(rung, t), act = (label, about, disabled, onClick) => <Button kind="quiet" aria-label={fill(t(about), { name })} disabled={disabled || state.saving} onClick={onClick}>{t(label)}</Button>
      return <Row key={name} title={`${i + 1}. ${name}`}>
        {act('rungUp', 'rungUpOf', i === 0, () => swap(i, i - 1))}
        {act('rungDown', 'rungDownOf', i === ladder.length - 1, () => swap(i, i + 1))}
        {act('remove', 'rungRemoveOf', false, () => keep(ladder.filter((_, k) => k !== i)))}
      </Row>
    })}
    <Row><Button aria-haspopup="dialog" disabled={ladder.length >= 6} onClick={() => setAdding(true)}>{t('addRung')}</Button>{state.error !== undefined && <Failed>{fill(t('saveFailed'), { reason: state.error })}</Failed>}</Row>
    {adding && <RungDialog ladder={ladder} models={models} onClose={() => setAdding(false)} onSaved={setLadder} t={t} />}
  </Group>
}

const NUMBERS = { runawayUsd: 1, maxStepsPerTurn: 100, rolloverTokens: 150000, threadCompactTokens: 150000 }
const names = text => (text ?? '').split(/[\n,]/).map(name => name.trim()).filter(Boolean)

export function Defaults({ t }) {
  const [loaded, setLoaded] = useState({}), [form, setForm] = useState(undefined), { models, presets } = useChoices(), [state, save] = useSave(URL)
  useEffect(() => {
    getJson('/hookah/projects/state').then(data => {
      // The ladder saves on its own (0120 row 5), so the form leaves it out. Numbers edit as text (0119 row 8).
      const { ladder, coordinatorHiddenTools, ...rest } = data.defaults
      const defaults = { ...rest, ...Object.fromEntries(Object.entries(NUMBERS).map(([key, usual]) => [key, String(rest[key] ?? usual)])), coordinatorHiddenTools: (coordinatorHiddenTools ?? []).join('\n') }
      setLoaded({ defaults, ladder: ladder ?? [], subagentModels: data.subagentModels })
      setForm(defaults)
    }, error => setLoaded({ error: String(error?.message ?? error) }))
  }, [])
  if (loaded.error !== undefined) return <Failed>{fill(t('loadFailed'), { reason: loaded.error })}</Failed>
  if (form === undefined) return <p className="hui-kit-hint">{t('loading')}</p>
  const set = patch => setForm(previous => ({ ...previous, ...patch })), changes = defaultChanges(loaded.defaults, form)
  // The names count, not the text: a stray blank line must not store today's default for good (0148 row 4).
  if (changes.coordinatorHiddenTools !== undefined && names(changes.coordinatorHiddenTools).join() === names(loaded.defaults.coordinatorHiddenTools).join()) delete changes.coordinatorHiddenTools
  const dirty = Object.keys(changes).length > 0
  const onSave = async () => {
    const saved = form, body = { ...changes }
    // A number goes as one; a text that is none goes as typed, for the host to refuse.
    for (const key of Object.keys(NUMBERS)) if (changes[key] !== undefined) { const text = changes[key].trim(); body[key] = text !== '' && Number.isFinite(Number(text)) ? Number(text) : text }
    if (body.coordinatorHiddenTools !== undefined) body.coordinatorHiddenTools = names(body.coordinatorHiddenTools)
    if (await save({ changes: body }) !== undefined) setLoaded(previous => ({ ...previous, defaults: saved }))
  }
  const number = (key, label, hint, inputMode = 'numeric') => <Row title={t(label)} hint={t(hint)}><Field label={t(label)} className="hui-pj-short" inputMode={inputMode} value={form[key]} onChange={text => set({ [key]: text })} /></Row>
  return <div>
    <Group title={t('defaults')} hint={t('defaultsHint')}>
      <ModelField label={t('threadModel')} value={form.defaultThreadModel} models={models} onChange={defaultThreadModel => set({ defaultThreadModel })} t={t} />
      <ModelField label={t('coordinatorModel')} value={form.defaultCoordinatorModel} models={models} onChange={defaultCoordinatorModel => set({ defaultCoordinatorModel })} t={t} />
      <PresetField label={t('presetLabel')} value={form.defaultPreset} presets={presets} onChange={defaultPreset => set({ defaultPreset })} t={t} />
      <PresetField label={t('coordinatorPresetLabel')} value={form.defaultCoordinatorPreset ?? ''} presets={presets} onChange={defaultCoordinatorPreset => set({ defaultCoordinatorPreset })} t={t} />
      <Row tall title={t('hiddenToolsLabel')} hint={t('hiddenToolsHint')}><Area code rows={6} label={t('hiddenToolsLabel')} value={form.coordinatorHiddenTools} onChange={coordinatorHiddenTools => set({ coordinatorHiddenTools })} /></Row>
    </Group>
    {/* Read at each review brief, never copied into projects (0131 row 12). */}
    <Group title={t('reviewsTitle')} hint={t('reviewerHint')}>
      <ModelField label={t('reviewerModel')} value={form.reviewerModel ?? { provider: '', model: '', effort: '' }} models={models} onChange={reviewerModel => set({ reviewerModel })} t={t} />
      <ReviewerWarning value={form.reviewerModel} allowed={loaded.subagentModels} t={t} />
    </Group>
    <Group title={t('alertsTitle')}>
      {number('runawayUsd', 'runawayLabel', 'runawayHint', 'decimal')}
      {number('maxStepsPerTurn', 'stepsLabel', 'stepsHint')}
      {number('rolloverTokens', 'rolloverLabel', 'rolloverHint')}
      {/* The same problem for threads, solved by dsh's summary (0135 row 1). */}
      {number('threadCompactTokens', 'compactLabel', 'compactHint')}
    </Group>
    {/* Save belongs to what stands above it: the ladder saves by itself. */}
    <Row>
      <Button kind="main" disabled={!dirty || state.saving} onClick={onSave}>{state.saving ? t('saving') : t('save')}</Button>
      {state.error !== undefined && <Failed>{fill(t('saveFailed'), { reason: state.error })}</Failed>}
      {state.done && !dirty && <p className="hui-kit-hint" role="status">{t('saved')}</p>}
    </Row>
    <Ladder initial={loaded.ladder} models={models} t={t} />
    {/* Providers has them (0158 row 7). */}
    <Group title={t('pricesTitle')} hint={t('pricesHint')} />
  </div>
}
