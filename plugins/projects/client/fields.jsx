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
  const [typed, setText] = useState(''), read = parseModelText(typed)
  // Another value than the one typed came from elsewhere: a save, or the way back to the value of all projects.
  const text = read.provider === value.provider && read.model === value.model ? typed : [value.provider, value.model].filter(Boolean).join('/')
  return <Field value={text} onChange={next => { setText(next); onChange({ ...parseModelText(next), effort: value.effort }, true) }} {...rest} />
}

/** A name with a tag behind it. */
const tagged = (name, tag) => <span className="hui-pj-tagged">{name}<span>{tag}</span></span>

/**
 * A model and its effort in one menu (0162 row 21, 0165 row 13): dsh's names under their provider's, with what is left of
 * it when Providers is on and says so in dsh's own menu, then Effort with its choices beside it. dsh's default model has a
 * tag and stands for no choice, so it follows dsh; with `first`, no choice is a row of that name, and with `exact` there is
 * none, nor an effort before a model is chosen. A model not in the catalog stays choosable.
 */
export function ModelMenu({ label, value, models, providers = [], first, exact = false, face, said, onChange, menu, t }) {
  const all = Array.isArray(models) ? models : [], usual = first === undefined && !exact ? all.find(m => m.usual) : undefined
  const follows = !value?.model, chosen = follows ? usual : all.find(m => modelKey(m) === modelKey(value)), idOf = m => m === usual ? '' : modelKey(m)
  const known = id => providers.find(p => p.id === id), nameOf = id => known(id)?.name ?? id, left = id => known(id)?.left && menuText(known(id).left)
  const unlisted = !follows && !chosen, name = unlisted ? Array.isArray(models) ? fill(t('notInList'), { value: value.model }) : value.model : chosen?.name ?? chosen?.model ?? first ?? t('inheritModel')
  // The effort in force: the one named, else the one dsh has with its default model, else the model's own default.
  const usualEffort = (follows && usual?.usual.effort) || chosen?.defaultEffort || '', effort = value?.effort || usualEffort, effortName = id => chosen?.effortNames?.[id] ?? id
  const efforts = [...new Set([...chosen?.efforts ?? [], value?.effort])].filter(Boolean)
  const options = [...first === undefined ? usual || exact ? [] : [{ id: '', label: t('inheritModel') }] : [{ id: '', label: first }], ...unlisted ? [{ id: modelKey(value), label: name }] : [],
    ...[...new Set(all.map(m => m.provider))].flatMap(id => [{ type: 'label', id: `provider ${id}`, text: [nameOf(id), left(id)].filter(Boolean).join(' · ') },
      ...all.filter(m => m.provider === id).map(m => ({ id: idOf(m), label: m.usual ? tagged(m.name ?? m.model, t('byDefault')) : m.name ?? m.model }))]),
    ...exact && follows ? [] : [{ type: 'separator', id: 'ends' }, { id: 'effort', disabled: efforts.length === 0, label: <span className="hui-pj-effort">{t('rungEffort')}<span>{effort ? effortName(effort) : t('effortDefault')}</span></span>,
      ...efforts.length > 0 && { submenu: [...usualEffort ? [] : [{ id: 'effort:', label: t('effortDefault') }],
        ...efforts.map(id => ({ id: id === usualEffort ? 'effort:' : `effort:${id}`, label: id === usualEffort ? tagged(effortName(id), t('byDefault')) : chosen && !chosen.efforts?.includes(id) ? fill(t('notInList'), { value: id }) : effortName(id) }))] } }]]
  // A new model starts on its default effort (0120 row 15); an effort of dsh's default model names the model too.
  const pick = id => {
    if (id === 'effort') return
    if (!id.startsWith('effort:')) return onChange({ ...parseModelKey(id), effort: '' }, false)
    onChange({ ...follows && id !== 'effort:' ? { provider: usual.provider, model: usual.model } : { provider: value.provider, model: value.model }, effort: id.slice(7) }, false)
  }
  // dsh's default model chosen by name has the check, but its row still leads back to no choice.
  const pinned = !follows && chosen !== undefined && chosen === usual, at = value?.effort && value.effort !== usualEffort ? value.effort : ''
  return <Select label={label} value={follows ? '' : pinned ? 'pinned' : idOf(chosen ?? value)} also={[...pinned ? [''] : [], `effort:${at}`]} options={options} onChange={pick} menu={menu}
    said={said ?? [name, chosen ? nameOf(chosen.provider) : !follows && nameOf(value.provider), effort && effortName(effort)].filter(Boolean).join(' · ')}
    face={face ?? <>{name}{effort && <span className="hui-pj-soft"> {effortName(effort)}</span>}</>} />
}

/** A model out of the catalog, or typed while there is none; `onChange` gets the value and whether it is being typed, `onLeave` ends that. */
export const ModelField = ({ label, value, models, providers, first, onChange, onLeave, t }) => models?.error !== undefined
  ? <TypedModel label={label} value={value} placeholder={t('modelText')} onChange={onChange} onBlur={onLeave} />
  : <ModelMenu {...{ label, value, models, providers, first, onChange, t }} />

/** A preset, dsh's default first, or typed while there is no list. */
export function PresetField({ label, value, presets, onChange, onLeave, t }) {
  const listed = Array.isArray(presets) ? presets : []
  if (presets?.error !== undefined) return <Field label={label} value={value} onChange={text => onChange(text.trim(), true)} onBlur={onLeave} />
  return <Select label={label} value={value} onChange={id => onChange(id, false)} options={[{ id: '', label: t('inheritPreset') },
    ...value !== '' && !listed.some(p => p.id === value) ? [{ id: value, label: fill(t('notInList'), { value }) }] : [], ...listed.map(p => ({ id: p.id, label: p.name }))]} />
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
