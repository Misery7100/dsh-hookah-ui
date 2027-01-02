// The values that all projects share and one can have for itself, as rows: a project's window and the page of all
// projects draw the same ones (0165 rows 8, 9, 11, 12). `v` is the page's form with what its rows need beside it.
import { useEffect, useState } from 'react'
import { IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconChevronUpOutlineRegular, IconCloseOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Field, Group, Row } from '../../../kit/kit.jsx'
import { getJson } from './api.js'
import { numberText, rungName } from './changes.js'
import { ModelField, ModelMenu, PresetField } from './fields.jsx'
import { thousands } from './state.js'
import { toolGroups } from './tools.js'
import { fill, plural } from './words.js'

/** What a control saves with: a choice at once, a text when it is left. */
const either = (v, key) => ({ onChange: (value, typing) => (typing ? v.set : v.keep)({ [key]: value }), onLeave: v.leave(key) })

/** An icon as a button. */
export const IconButton = ({ label, icon: Icon, ...rest }) => <button type="button" className="hui-pj-icon" aria-label={label} title={label} {...rest}><Icon size={14} aria-hidden="true" /></button>

const Undo = ({ size }) => <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.8 6h6.700a3.300 3.300 0 0 1 0 6.600H7.500M5.400 3.400 2.800 6l2.600 2.600" /></svg>
/** The way back from a project's own value (0165 row 9). */
export const Back = ({ v, of, name }) => v.own(of) === true && <IconButton icon={Undo} label={`${v.t('useShared')}: ${name}`} onClick={() => v.back(of)} />

/** One value: grey while the project follows all projects, white with the arrow back when it is its own; on the page of all projects, who has another. */
export const Value = ({ v, of, title, hint, children }) => <Row title={title} hint={v.others?.(of) ? <>{hint}{hint && <br />}{v.others(of)}</> : hint}>
  <span className="hui-pj-value" data-follows={v.own(of) === false ? '' : undefined}><Back v={v} of={of} name={title} />{children}</span></Row>

/** On the page of all projects a title comes twice: `group` tells the two apart for who cannot see where they stand. */
const named = (group, title) => [group, title].filter(Boolean).join(' · ')

export const ModelValue = ({ v, of, title, group, hint, first }) => <Value v={v} of={of} title={title} hint={v.models?.error !== undefined ? fill(v.t('catalogUnavailable'), { reason: v.models.error }) : hint}>
  <ModelField label={named(group, title)} value={v.form[of]} models={v.models} providers={v.providers} first={first} {...either(v, of)} t={v.t} /></Value>

export const PresetValue = ({ v, of, title, group, hint }) => <Value v={v} of={of} title={title} hint={v.presets?.error !== undefined ? fill(v.t('presetsUnavailable'), { reason: v.presets.error }) : hint}>
  <PresetField label={named(group, title)} value={v.form[of]} presets={v.presets} {...either(v, of)} t={v.t} /></Value>

export const NumberValue = ({ v, of, title, hint, unit, none }) => <Value v={v} of={of} title={title} hint={hint}>
  <span className="hui-pj-number"><Field label={title} value={v.form[of]} placeholder={none} onChange={text => v.set({ [of]: text })} onBlur={v.leave(of)} />{unit && <span>{unit}</span>}</span></Value>

export const SwitchValue = ({ v, of, title, hint, disabled }) => <Value v={v} of={of} title={title} hint={hint}>
  <Switch label={title} checked={v.form[of]} disabled={disabled && !v.form[of]} onChange={on => v.keep({ [of]: on })} /></Value>

export const Spending = ({ v }) => <Group title={v.t('spending')} hint={v.t('budgetHint')}>
  <NumberValue v={v} of="budgetDaily" title={v.t('budgetDaily')} none={v.t('budgetNone')} />
  <NumberValue v={v} of="budgetWeekly" title={v.t('budgetWeekly')} none={v.t('budgetNone')} />
  <SwitchValue v={v} of="pauseAtBudget" title={v.t('pauseAtBudget')} />
</Group>

export const RolloverAt = ({ v }) => <NumberValue v={v} of="rolloverTokens" title={v.t('rolloverLabel')} hint={v.t('rolloverHint')} unit={v.t('tokens')} />
/** dsh's tools as last read, for the next page that shows them: a list, or why it was not read. */
let lastTools
function useTools() {
  const [known, setKnown] = useState(lastTools)
  useEffect(() => { getJson('/hookah/projects/tools').then(list => { lastTools = list; setKnown(list) }, error => setKnown({ error: String(error?.message ?? error) })) }, [])
  return known
}
/** How many of the tools listed are on, and what those add to each request; `every`: the size of each of them is known. */
export function toolSums(known, hidden, listed) {
  const list = Array.isArray(known) ? known : [], sizes = new Map(list.map(({ name, tokens = 0 }) => [name, tokens]))
  const groups = toolGroups([...sizes.keys()], hidden, listed), isOn = name => !hidden.includes(name), tokensOf = names => names.filter(isOn).reduce((sum, name) => sum + (sizes.get(name) ?? 0), 0)
  const all = groups.flatMap(({ tools }) => tools), lit = all.filter(isOn)
  return { groups, isOn, tokensOf, on: lit.length, n: all.length, tokens: tokensOf(all), every: lit.every(name => sizes.get(name) > 0) }
}
const sizeOf = (t, { tokens, every }) => tokens > 0 ? fill(t(every ? 'toolsSize' : 'toolsSizeLeast'), { size: thousands(tokens) }) : t('hiddenToolsHint')

export function ToolsValue({ v, onOpen }) {
  const { t } = v, hidden = v.form.coordinatorHiddenTools, known = useTools(), sums = toolSums(known, hidden)
  return <Value v={v} of="coordinatorHiddenTools" title={Array.isArray(known) ? fill(t('toolsOn'), sums) : plural(t, 'toolsOff', hidden.length)} hint={sizeOf(t, sums)}>
    <Button aria-label={t('changeTools')} onClick={onOpen}>{t('change')}</Button></Value>
}

export const ThreadLimits = ({ v }) => <>
  <NumberValue v={v} of="maxThreadsPerDay" title={v.t('threadsPerDay')} none={v.t('budgetNone')} />
  <NumberValue v={v} of="maxStepsPerTurn" title={v.t('stepsLabel')} hint={v.t('stepsHint')} unit={v.t('steps')} />
  <NumberValue v={v} of="runawayUsd" title={v.t('runawayLabel')} hint={v.t('runawayHint')} />
  <NumberValue v={v} of="threadStopTokens" title={v.t('stopLabel')} hint={v.t('stopHint')} unit={v.t('tokens')} />
  {/* The same problem for threads, solved by dsh's summary (0135 row 1). */}
  <NumberValue v={v} of="threadCompactTokens" title={v.t('compactLabel')} hint={v.t('compactHint')} unit={v.t('tokens')} />
</>

/** Under a reviewer model dsh keeps from agents (0147 p1#10); the list is null while dsh's own switch is off. */
const refused = ({ form: { reviewerModel: value }, subagentModels: allowed }) => value.model && allowed !== undefined && !allowed?.includes(`${value.provider}/${value.model}`)
export const Reviewer = ({ v }) => <><ModelValue v={v} of="reviewerModel" title={v.t('reviewer')} hint={v.t('reviewerHint')} first={v.t('reviewerUsual')} />
  {refused(v) && <p className="hui-kit-hint" role="note">{v.t('reviewerRefused')}</p>}
  <NumberValue v={v} of="reviewers" title={v.t('reviewers')} hint={v.t('reviewersHint')} />
  <SwitchValue v={v} of="tester" title={v.t('tester')} hint={v.t('testerHint')} /></>

// Off without dsh's forge, which reads and binds the pull requests; one that is on can still be turned off (0105 row 4).
export const PullRequests = ({ v }) => <SwitchValue v={v} of="pullRequests" title={v.t('pullRequests')} hint={v.t(v.forge ? 'pullRequestsHint' : 'pullsNeedForge')} disabled={!v.forge} />

/** The models a failed thread's task goes to, in order: each with its effort, moved by a step or taken out (0120 row 5). */
export function Ladder({ v }) {
  const { t, models, providers } = v, ladder = v.form.ladder, keep = next => v.keep({ ladder: next }), swap = (i, j) => keep(ladder.map((rung, k) => k === i ? ladder[j] : k === j ? ladder[i] : rung))
  const others = v.others?.('ladder'), listed = Array.isArray(models), start = { align: 'start' }
  const add = rung => {
    // A model that is there already comes with its first effort that is not.
    const { efforts = [], defaultEffort } = models.find(m => m.provider === rung.provider && m.model === rung.model) ?? {}, inForce = effort => effort || defaultEffort || ''
    const taken = ladder.filter(one => one.provider === rung.provider && one.model === rung.model).map(one => inForce(one.effort))
    return keep([...ladder, { ...rung, effort: ['', ...efforts].find(id => !taken.includes(inForce(id))) ?? '' }])
  }
  return <Group title={t('ladderTitle')} hint={<>{t('ladderHint')}{others && <><br />{others}</>}</>} end={<><Back v={v} of="ladder" name={t('ladderTitle')} />
    {listed && ladder.length < 6 && <ModelMenu exact label={t('addRung')} said={t('chooseModel')} face={t('addRung')} value={{ provider: '', model: '', effort: '' }} models={models} providers={providers} onChange={add} t={t} />}</>}>
    {ladder.length > 0 && <ol className="hui-pj-ladder" data-follows={v.own('ladder') === false ? '' : undefined}>{ladder.map((rung, i) => {
      const name = rungName(rung, t), act = (label, icon, onClick, disabled) => <IconButton label={fill(t(label), { name })} icon={icon} disabled={disabled} onClick={onClick} />
      return <li key={name}><span aria-hidden="true">{i + 1}</span>
        <span>{listed ? <ModelMenu exact label={fill(t('rungN'), { n: i + 1 })} value={rung} models={models} providers={providers} onChange={next => keep(ladder.map((one, k) => k === i ? next : one))} menu={start} t={t} /> : name}</span>
        {act('rungUpOf', IconChevronUpOutlineRegular, () => swap(i, i - 1), i === 0)}{act('rungDownOf', IconChevronDownOutlineRegular, () => swap(i, i + 1), i === ladder.length - 1)}{act('rungRemoveOf', IconCloseOutlineRegular, () => keep(ladder.filter((_, k) => k !== i)))}</li>
    })}</ol>}
  </Group>
}

/** The way out of a page that stands in another's place. */
export const Return = ({ children, ...rest }) => <button type="button" className="hui-pj-return" data-modal-autofocus="" {...rest}><IconChevronLeftOutlineRegular size={15} aria-hidden="true" />{children}</button>

/** The coordinator's tools in groups, each with a switch, opening to its tools (0165 row 12). */
export function Tools({ v, onBack }) {
  const { t } = v, known = useTools(), [open, setOpen] = useState({}), hidden = v.form.coordinatorHiddenTools, [listed] = useState(hidden)
  const sums = toolSums(known, hidden, listed), { groups, isOn, tokensOf } = sums
  const turn = (names, to) => v.keep({ coordinatorHiddenTools: to ? hidden.filter(name => !names.includes(name)) : [...new Set([...hidden, ...names])] })
  return <>
    <div className="hui-kit-group-head"><Return onClick={onBack}>{t('coordinator')}</Return><Back v={v} of="coordinatorHiddenTools" name={t('tools')} /></div>
    <p className="hui-kit-hint hui-pj-toolsabout">{fill(t('toolsCount'), sums)} {sizeOf(t, sums)} {t('toolsFrom')}</p>
    {known?.error !== undefined && <Failed>{fill(t('readFailed'), { reason: known.error })}</Failed>}
    {groups.map(({ id, tools, ours }) => {
      const lit = tools.filter(isOn).length, adds = tokensOf(tools), name = ours ? t(`toolGroup_${id}`) : id
      return <div key={id} className="hui-pj-tools"><div>
        <button type="button" aria-expanded={open[id] === true} onClick={() => setOpen({ ...open, [id]: !open[id] })}><IconChevronRightOutlineRegular size={14} aria-hidden="true" />
          <span>{name} <small>{fill(t('toolsSome'), { on: lit, n: tools.length })}{adds > 0 && ` · ${thousands(adds)} ${t('tokens')}`}</small>{ours && <span className="hui-kit-hint">{t(`toolAbout_${id}`)}</span>}</span></button>
        <Switch label={name} checked={lit > 0} onChange={() => turn(tools, lit === 0)} /></div>
        {open[id] && <ul>{tools.map(tool => <li key={tool}>{tool.replace(/^mcp__.+?__/, '')}<Switch label={tool} checked={isOn(tool)} onChange={to => turn([tool], to)} /></li>)}</ul>}</div>
    })}
    <p className="hui-kit-hint hui-pj-after">{t('toolsAlways')}</p>
  </>
}

/** On the page of all projects, who has another value: one with it, several by name (0165 row 8). */
export function othersOf(projects, { presets, models }, t) {
  const say = (key, value) => {
    if (typeof value === 'boolean') return t(value ? 'on' : 'off')
    if (key === 'ladder') return value.length === 0 ? t('budgetNone') : plural(t, 'rungs', value.length)
    if (key === 'coordinatorHiddenTools') return plural(t, 'toolsOff', value.length)
    if (key.endsWith('Model')) return value.model ? (Array.isArray(models) && models.find(m => m.provider === value.provider && m.model === value.model)?.name) || value.model : t('inheritModel')
    if (key === 'preset' || key === 'coordinatorPreset') return value ? (Array.isArray(presets) && presets.find(p => p.id === value)?.name) || value : t('inheritPreset')
    return numberText(key, value) || t('budgetNone')
  }
  return key => {
    const having = projects.filter(project => project.archivedAt === undefined && Object.hasOwn(project.own ?? {}, key))
    if (having.length === 0) return undefined
    if (having.length === 1) return fill(t('ownOne'), { name: having[0].name, value: say(key, having[0].own[key]) })
    const named = having.slice(0, 3).map(project => project.name).join(', ')
    return having.length > 3 ? fill(t('ownMore'), { names: named, n: having.length - 3 }) : fill(t('ownSome'), { names: named })
  }
}
