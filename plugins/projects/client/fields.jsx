// Settings that both a project and the defaults have: a model with its effort, a preset, folders.
import { createContext, useContext, useEffect, useState } from 'react'
import { IconFolderOpenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Field, Group, Row, Select } from '../../../kit/kit.jsx'
import { menuText } from '../../providers/client/say.js'
import { modelKey, parseModelKey, parseModelText } from './changes.js'
import { fill } from './words.js'

/** dsh's renderFactorySlot, which the page's slot component receives: it opens dsh's folder picker (0114 row 3). */
export const FactoryContext = createContext(undefined)

/** `provider/model` by hand; it keeps its own text, since a half-typed one is no model yet. */
function TypedModel({ value, onChange, ...rest }) {
  const [text, setText] = useState(() => [value.provider, value.model].filter(Boolean).join('/'))
  return <Field value={text} onChange={next => { setText(next); onChange({ ...parseModelText(next), effort: value.effort }, true) }} {...rest} />
}

/**
 * A model and its effort in one menu (0162 row 21): the models under their provider's name, with what is left of it when
 * Providers is on and says so in dsh's own menu, then Effort with its choices beside it. A model not in the catalog stays choosable.
 */
export function ModelMenu({ label, value, models, providers = [], first, onChange, t }) {
  const listed = Array.isArray(models) ? models : [], current = modelKey(value), chosen = listed.find(m => modelKey(m) === current), effort = value.effort ?? ''
  const known = id => providers.find(p => p.id === id), nameOf = id => known(id)?.name ?? id, left = id => known(id)?.left && menuText(known(id).left)
  const efforts = current === '' ? [] : [...new Set([...chosen?.efforts ?? [], effort])].filter(Boolean), unlisted = fill(t('notInList'), { value: value.model })
  const options = [{ id: '', label: first }, ...current !== '' && !chosen ? [{ id: current, label: unlisted }] : [],
    ...[...new Set(listed.map(m => m.provider))].flatMap(id => [{ type: 'label', id: `provider ${id}`, text: [nameOf(id), left(id)].filter(Boolean).join(' · ') },
      ...listed.filter(m => m.provider === id).map(m => ({ id: modelKey(m), label: m.model }))]),
    ...efforts.length > 0 ? [{ type: 'separator', id: 'ends' }, { id: 'effort', label: <span className="hui-pj-effort">{t('rungEffort')}<span>{effort || t('effortDefault')}</span></span>,
      submenu: ['', ...efforts].map(id => ({ id: `effort:${id}`, label: id === '' ? t('effortDefault') : chosen && !chosen.efforts?.includes(id) ? fill(t('notInList'), { value: id }) : id })) }] : []]
  // A new model starts on its default effort (0120 row 15).
  const pick = id => id.startsWith('effort:') ? onChange({ ...value, effort: id.slice(7) }, false) : id !== 'effort' && onChange({ ...parseModelKey(id), effort: '' }, false)
  return <Select label={label} value={current} also={[`effort:${effort}`]} options={options} onChange={pick}
    said={current === '' ? first : [chosen ? value.model : unlisted, nameOf(value.provider), effort].filter(Boolean).join(' · ')}
    face={current === '' ? undefined : <>{chosen ? value.model : unlisted}{effort && <span className="hui-pj-soft"> {effort}</span>}</>} />
}

/** A model out of the catalog, or typed while there is none; `onChange` gets the value and whether it is being typed, `onLeave` ends that. */
export const ModelField = ({ label, hint, value, models, providers, first, onChange, onLeave, t }) => models?.error !== undefined
  ? <Row title={label} hint={fill(t('catalogUnavailable'), { reason: models.error })}><TypedModel label={label} value={value} placeholder={t('modelText')} onChange={onChange} onBlur={onLeave} /></Row>
  : <Row title={label} hint={hint}><ModelMenu {...{ label, value, models, providers, onChange, t }} first={first ?? t('inheritModel')} /></Row>

/** Under a reviewer model dsh keeps from agents (0147 p1#10); `allowed` is null while dsh's own switch is off. */
export const ReviewerWarning = ({ value, allowed, t }) =>
  !value?.model || allowed === undefined || allowed?.includes(`${value.provider}/${value.model}`) ? null : <p className="hui-kit-hint" role="note">{t('reviewerRefused')}</p>

/** A preset, the default first; `locked`, a hint, shows the value as a text (0112 row 4). */
export function PresetField({ label, value, presets, onChange, onLeave, locked, t }) {
  const listed = Array.isArray(presets) ? presets : []
  if (locked !== undefined) return <Row title={label} hint={locked}><span>{value === '' ? t('inheritPreset') : listed.find(p => p.id === value)?.name ?? value}</span></Row>
  if (presets?.error !== undefined) return <Row title={label} hint={fill(t('presetsUnavailable'), { reason: presets.error })}><Field label={label} value={value} onChange={text => onChange(text.trim(), true)} onBlur={onLeave} /></Row>
  return <Row title={label}><Select label={label} value={value} onChange={id => onChange(id, false)} options={[{ id: '', label: t('inheritPreset') },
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
  const canPick = typeof render === 'function' && !missing, append = async dir => dirs.includes(dir) || await onChange([...dirs, dir])
  const add = async () => {
    const dir = typed.trim()
    setFailed(undefined)
    if (dir === '') return
    setTyped('')
    // Refused, it comes back to be mended.
    if (await append(dir) === false) setTyped(now => now || dir)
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
