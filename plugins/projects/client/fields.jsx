// Settings that both a project and the defaults have: a model with its effort, a preset, folders.
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { IconBranchOutlineRegular, IconFolderOpenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Field, Group, Select } from '../../../kit/kit.jsx'
import { menuText } from '../../providers/client/say.js'
import { getJson } from './api.js'
import { modelKey, parseModelKey, parseModelText } from './changes.js'
import { Progress } from './numbers.jsx'
import { CloneActs } from './rows.jsx'
import { ago, briefly, placeFrom } from './state.js'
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
  const known = id => providers.find(p => p.id === id), nameOf = id => known(id)?.name ?? all.find(m => m.provider === id)?.providerName ?? id, left = id => known(id)?.left && menuText(known(id).left)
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

const Lock = () => <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.8 7.2h8.4v5.8H3.8zM5.600 7V5.200a2.400 2.400 0 0 1 4.800 0V7" /></svg>

/** One place of a project: its icon, its name, a line about it, and what can be done with it. */
const Place = ({ folder, name, about, title, bad, percent, children }) => <div className="hui-kit-row hui-pj-spot" data-folder={folder ? '' : undefined} data-bad={bad ? '' : undefined} title={title}>
  {folder ? <IconFolderOpenOutlineRegular size={16} aria-hidden="true" /> : <IconBranchOutlineRegular size={16} aria-hidden="true" />}
  <div className="hui-kit-text"><div className="hui-kit-title">{name}</div>{percent !== undefined && <Progress label={name} percent={percent} />}{about && (bad ? <Failed>{about}</Failed> : <p className="hui-kit-hint">{about}</p>)}</div>
  {children}
</div>

/** A repository Hookah clones, as a project's settings show it (0171 row 12). */
const Repository = ({ project, clone, onRemove, reload, t }) => <Place name={clone.name} title={clone.dir} percent={clone.state === 'cloning' ? clone.percent : undefined} bad={clone.state === 'failed'}
  about={clone.state === 'ready' ? t('clonedByHookah') : clone.state === 'cloning' ? fill(t('cloningAt'), { percent: clone.percent }) : clone.state === 'failed' ? clone.error : t('cloneStopped')}>
  {clone.state === 'ready' ? <Button kind="quiet" aria-haspopup="dialog" aria-label={fill(t('removeDir'), { dir: clone.name })} onClick={onRemove}>{t('removeDots')}</Button> : <CloneActs {...{ project, clone, reload, t }} />}
</Place>

/** The text with what was typed of it in bold. */
function Found({ text, word }) {
  const at = word ? text.toLowerCase().indexOf(word) : -1
  return <span>{at < 0 ? text : <>{text.slice(0, at)}<b>{text.slice(at, at + word.length)}</b>{text.slice(at + word.length)}</>}</span>
}

const MOST = 5
/**
 * Folders and repositories: a row for each, and under them one field for a repository's name or address or a folder's path,
 * with the owner's GitHub repositories that have the typed words, and dsh's own folder picker (0171 row 9, 0114 rows 1, 2).
 * `dirs` is the list as it is sent; `project` is one that is there already, with its clones. `min` always stay. The page keeps what is `typed`.
 */
export function Places({ dirs, project, min, onChange, onRemove, reload, typed, setTyped, t }) {
  const render = useContext(FactoryContext), [picking, setPicking] = useState(false), [failed, setFailed] = useState(undefined), [missing, setMissing] = useState(false)
  const [mine, setMine] = useState(undefined), [at, setAt] = useState(0), [shut, setShut] = useState(false), id = useId(), asked = useRef(false)
  const canPick = typeof render === 'function' && !missing, clones = project?.clones ?? [], rows = dirs.filter(dir => !clones.some(clone => clone.dir === dir)), few = rows.length + clones.length <= min
  const append = async dir => dirs.includes(dir) || await onChange([...dirs, dir])
  // Read once the field is used: it asks GitHub.
  const ask = () => {
    if (asked.current) return
    asked.current = true
    getJson('/hookah/projects/repositories').then(setMine, error => setMine({ items: [], reason: String(error?.message ?? error) }))
  }
  useEffect(() => { if (typed.trim() !== '') ask() }, [])
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean), whole = placeFrom(typed), open = words.length > 0 && !shut
  const listed = whole?.folder ? [] : (mine?.items ?? []).filter(({ name, about }) => ![...dirs, ...clones.map(clone => clone.name)].includes(name) && words.every(word => `${name} ${about}`.toLowerCase().includes(word)))
    // The one that is typed in full stands first.
    .sort((a, b) => (b.name.toLowerCase() === words[0]) - (a.name.toLowerCase() === words[0])).slice(0, MOST)
  const options = [...listed.map(one => ({ id: one.name, ...one })), ...whole && !listed.some(({ name }) => name.toLowerCase() === whole.name.toLowerCase()) ? [whole] : []], here = Math.min(at, options.length - 1)
  const type = text => { setTyped(text); setAt(0); setShut(false); setFailed(undefined) }
  const add = async place => {
    if (place === undefined) return
    type('')
    // Refused, it comes back to be mended.
    if (await append(place.id) === false) setTyped(now => now || place.id)
  }
  const onKeyDown = event => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (event.key === 'Enter') { event.preventDefault(); add(open ? options[here] : whole) }
    else if (step && open && options.length > 0) { event.preventDefault(); setAt((here + step + options.length) % options.length) }
    // The first Escape is the list's, the next one the dialog's.
    else if (event.key === 'Escape' && open) { event.stopPropagation(); setShut(true) }
  }
  const note = whole ? undefined : mine === undefined ? t('readingRepositories') : mine.reason !== undefined ? fill(t('repositoriesNotRead'), { reason: mine.reason }) : t(listed.length > 0 ? 'repositoriesYours' : 'repositoriesNone')
  return <Group title={t('placesLabel')}>
    {clones.map(clone => <Repository key={clone.dir} {...{ project, clone, reload, t }} onRemove={() => onRemove(clone.dir)} />)}
    {rows.map(dir => { const { name, folder } = placeFrom(dir) ?? { name: dir }
      return <Place key={dir} folder={folder} name={name} about={folder ? dir : t(project === undefined ? 'clonedWhenAdded' : 'cloneStarts')}><Button kind="quiet" disabled={few} aria-label={fill(t('removeDir'), { dir })} onClick={() => onChange(dirs.filter(d => d !== dir))}>{t('remove')}</Button></Place> })}
    <div className="hui-pj-adds">
      <Field label={t('placePlaceholder')} className="hui-pj-grow" value={typed} placeholder={t('placePlaceholder')} autoComplete="off" spellCheck={false} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open ? id : undefined}
        aria-activedescendant={open && options.length > 0 ? `${id}-${here}` : undefined} onFocus={ask} onChange={type} onKeyDown={onKeyDown} />
      {canPick && <Button bare icon={<IconFolderOpenOutlineRegular size={14} />} aria-haspopup="dialog" onClick={() => setPicking(true)}>{t('browse')}</Button>}
    </div>
    {open && <div className="hui-pj-options">
      <div id={id} role="listbox" aria-label={t('repositoriesLabel')}>{options.map((one, i) => <div key={one.id} id={`${id}-${i}`} role="option" aria-selected={i === here} onMouseDown={event => event.preventDefault()} onClick={() => add(one)}>
        {one.folder ? <IconFolderOpenOutlineRegular size={16} aria-hidden="true" /> : <IconBranchOutlineRegular size={16} aria-hidden="true" />}
        <span><span className="hui-pj-repo"><Found text={one.name} word={words[0]} />{one.private && <span title={t('private')}><Lock /><span className="hui-pj-sr">{t('private')}</span></span>}</span>
          {(one.about || one === whole) && <span className="hui-pj-sub">{one.about ?? t('cloneThis')}</span>}</span>
        {one.at > 0 && <span className="hui-pj-age">{ago(one.at, Date.now(), briefly(t))}</span>}</div>)}</div>
      {note && <p className="hui-pj-note" role="status">{note}</p>}
    </div>}
    {project !== undefined && !open && <p className="hui-kit-hint">{t('placesHint')}</p>}
    {failed !== undefined && <Failed>{fill(t('pickFailed'), { reason: failed })}</Failed>}
    {canPick && render('directory.browser', {
      open: picking, busy: false,
      onPicked: path => { append(path); setPicking(false); setFailed(undefined) }, onCancel: () => setPicking(false), onError: message => { setPicking(false); setFailed(message) },
    }, { fallback: <NoPicker onMissing={() => { setMissing(true); setPicking(false) }} /> })}
  </Group>
}
