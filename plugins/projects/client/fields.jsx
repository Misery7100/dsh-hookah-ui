// Settings that both a project and the defaults have: a model with its effort, a preset, folders.
import { createContext, useContext, useEffect, useState } from 'react'
import { IconFolderOpenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Field, Group, Row, Select } from '../../../kit/kit.jsx'
import { modelKey, parseModelKey, parseModelText } from './changes.js'
import { fill } from './words.js'

/** dsh's renderFactorySlot, which the page's slot component receives: it opens dsh's folder picker (0114 row 3). */
export const FactoryContext = createContext(undefined)

/** Every model of the catalog, after `first`; the model stands before its provider, since it is what tells them apart. One that is not in the catalog stays choosable. */
export function modelOptions(models, value, first, t) {
  const listed = Array.isArray(models) ? models : [], current = modelKey(value), named = m => ({ id: modelKey(m), short: m.model, label: `${m.model} · ${m.provider}` })
  return [{ id: '', label: first },
    ...current !== '' && !listed.some(m => modelKey(m) === current) ? [{ id: current, short: fill(t('notInList'), { value: value.model }), label: fill(t('notInList'), { value: named(value).label }) }] : [],
    ...listed.map(named)]
}

/** `provider/model` by hand; it keeps its own text, since a half-typed one is no model yet. */
function TypedModel({ value, onChange, ...rest }) {
  const [text, setText] = useState(() => [value.provider, value.model].filter(Boolean).join('/'))
  return <Field value={text} onChange={next => { setText(next); onChange(parseModelText(next), true) }} {...rest} />
}

/** A model out of the catalog, or typed while there is none. */
export const ModelChoice = ({ label, value, models, first, onChange, t }) => models?.error !== undefined
  ? <TypedModel label={label} value={value} placeholder={t('modelText')} onChange={onChange} />
  : <Select label={label} value={modelKey(value)} options={modelOptions(models, value, first, t)} onChange={key => onChange(parseModelKey(key), false)} />

/** A model and, below it, its effort: Default, then what that model offers (0120 rows 14, 15). */
export function ModelField({ label, hint, value, models, onChange, t }) {
  const typed = models?.error !== undefined, current = modelKey(value), chosen = value.effort ?? '', about = fill(t('effortOf'), { label })
  const efforts = (Array.isArray(models) ? models : []).find(m => modelKey(m) === current)?.efforts ?? []
  return <>
    <Row title={label} hint={typed ? fill(t('catalogUnavailable'), { reason: models.error }) : hint}>
      {/* A new model starts on its default effort; a typed one keeps the stored effort, since none can be chosen. */}
      <ModelChoice label={label} value={value} models={models} first={t('inheritModel')} onChange={(model, byHand) => onChange({ ...model, effort: byHand ? value.effort : '' })} t={t} />
    </Row>
    {!typed && current !== '' && <Row title={about}><Select label={about} value={chosen} onChange={effort => onChange({ ...value, effort })}
      options={[{ id: '', label: t('effortDefault') }, ...efforts.map(id => ({ id, label: id })), ...chosen !== '' && !efforts.includes(chosen) ? [{ id: chosen, label: fill(t('notInList'), { value: chosen }) }] : []]} /></Row>}
  </>
}

/** Under a reviewer model dsh keeps from agents (0147 p1#10); `allowed` is null while dsh's own switch is off. */
export const ReviewerWarning = ({ value, allowed, t }) =>
  !value?.model || allowed === undefined || allowed?.includes(`${value.provider}/${value.model}`) ? null : <p className="hui-kit-hint" role="note">{t('reviewerRefused')}</p>

/** A preset, the default first; `locked`, a hint, shows the value as a text (0112 row 4). */
export function PresetField({ label, value, presets, onChange, locked, t }) {
  const listed = Array.isArray(presets) ? presets : []
  if (locked !== undefined) return <Row title={label} hint={locked}><span>{value === '' ? t('inheritPreset') : listed.find(p => p.id === value)?.name ?? value}</span></Row>
  if (presets?.error !== undefined) return <Row title={label} hint={fill(t('presetsUnavailable'), { reason: presets.error })}><Field label={label} value={value} onChange={text => onChange(text.trim())} /></Row>
  return <Row title={label}><Select label={label} value={value} onChange={onChange} options={[{ id: '', label: t('inheritPreset') },
    ...value !== '' && !listed.some(p => p.id === value) ? [{ id: value, label: fill(t('notInList'), { value }) }] : [], ...listed.map(p => ({ id: p.id, label: p.name }))]} /></Row>
}

/** Drawn only when dsh has no folder picker: tells it once, shows nothing. */
function NoPicker({ onMissing }) {
  useEffect(() => { onMissing() }, [])
  return null
}

/** Folders as rows with Remove, then one to type or, inside dsh, to pick in its own picker (0114 rows 1, 2); `min` always stay. The page keeps what is `typed`. */
export function Folders({ dirs, min, onChange, typed, setTyped, t }) {
  const render = useContext(FactoryContext), [picking, setPicking] = useState(false), [failed, setFailed] = useState(undefined), [missing, setMissing] = useState(false)
  const canPick = typeof render === 'function' && !missing, append = dir => { if (!dirs.includes(dir)) onChange([...dirs, dir]) }
  const add = () => {
    setFailed(undefined)
    if (typed.trim() === '') return
    append(typed.trim())
    setTyped('')
  }
  return <Group title={t('dirsLabel')}>
    {dirs.map(dir => <Row key={dir} title={dir}><Button kind="quiet" disabled={dirs.length <= min} aria-label={fill(t('removeDir'), { dir })} onClick={() => onChange(dirs.filter(d => d !== dir))}>{t('remove')}</Button></Row>)}
    <Row>
      <Field label={t('dirPlaceholder')} className="hui-pj-grow" value={typed} placeholder={t('dirPlaceholder')} onChange={setTyped} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add() } }} />
      {canPick && <Button icon={<IconFolderOpenOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => setPicking(true)}>{t('browse')}</Button>}
      <Button onClick={add}>{t('addDir')}</Button>
    </Row>
    {failed !== undefined && <Failed>{fill(t('pickFailed'), { reason: failed })}</Failed>}
    {canPick && render('directory.browser', {
      open: picking, busy: false,
      onPicked: path => { append(path); setPicking(false); setFailed(undefined) }, onCancel: () => setPicking(false), onError: message => { setPicking(false); setFailed(message) },
    }, { fallback: <NoPicker onMissing={() => { setMissing(true); setPicking(false) }} /> })}
  </Group>
}
