// The dialogs that add a provider, and what stays unclear after it (0177 row 12; the owner's pick 2A).
import { useRef, useState } from 'react'
import { IconChevronRightOutlineRegular, IconSearchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Dialog, Failed, Field, Row, Select } from '../../../kit/kit.jsx'
import { KINDS, count, money } from './count.js'
import { addAddress, addKnown, addressOf, asksLevels, askAddress, askProvider, hidesClaude, idFor, isNew, keyIsAll, setLevels, useClaude as toClaude } from './dsh.js'
import { useRun } from './run.js'
import { question } from './source.js'

export const has = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase())
/** As many lines as a dialog shows at once; the rest is found by its name. */
export const SHOWN = 60

const Choice = ({ name, about, onClick }) => <li><button type="button" className="hui-pv-choice" onClick={onClick}>
  <span className="hui-pv-name">{name}{about && <span className="hui-kit-hint">{about}</span>}</span><IconChevronRightOutlineRegular aria-hidden="true" />
</button></li>
export const Search = ({ label, value, onChange }) => <Field label={label} placeholder={label} value={value} onChange={onChange} icon={<IconSearchOutlineRegular />} data-modal-autofocus="" />
const Labelled = ({ label, hint, ...rest }) => <div className="hui-pv-field"><span aria-hidden="true">{label}</span><Field label={label} {...rest} />{hint && <p className="hui-kit-hint">{hint}</p>}</div>

/** What a found model says under its name. */
const beside = ({ others, from, inPlan, unclear }, kind) => inPlan ? 'You have it in your plan' : others ? `You have it from ${count(others, 'other')}${from[kind] === undefined ? '' : `, from ${money(from[kind])}`}` : unclear ? 'New, and no list knows its name' : 'New'

/** What no list says of models just added, `[{ provider, seller, id, of, name, efforts, unclear }]`; only that is asked, once, and all of it can wait (0177 row 12). */
export const openOf = (dsh, added) => added.map(one => { const row = dsh.controller.store.getSnapshot().rows.find(({ entry }) => entry.provider === one.provider); return { ...one, ask: !one.efforts && row !== undefined && asksLevels(dsh, row) } }).filter(one => one.unclear || one.ask)
export const Left = ({ source, dsh, facts, left, onClose }) => <Settle source={source} dsh={dsh} models={source.facts.get()?.models ?? facts.models} names={left.filter(one => one.unclear).map(one => ({ id: one.of, name: one.name, sellers: [{ provider: one.provider, model: one.id, name: one.seller }] }))} levels={left.filter(one => one.ask)} onClose={onClose} />

/** Many gateways answer in both styles; Claude's thinking and cache show only in its own. What cannot be asked stays as it is, and its line offers it again. */
async function claudeWhereItCan(dsh, provider) {
  const row = dsh.controller.store.getSnapshot().rows.find(({ entry }) => entry.provider === provider)
  if (row === undefined || !hidesClaude(dsh, row)) return
  try { const { why, ...at } = await question('claude', { provider }); if (!why) await toClaude(dsh, row, at) } catch {}
}

export function Add({ source, dsh, rows, facts, kind, onKind, advanced, onClose }) {
  const [step, setStep] = useState('pick'), [row, setRow] = useState(undefined), [market, setMarket] = useState(undefined), [query, setQuery] = useState('')
  const [form, setForm] = useState({ address: '', key: '', name: '' }), [got, setGot] = useState(undefined), [on, setOn] = useState(new Set()), [left, setLeft] = useState(undefined)
  const [{ busy, error }, run] = useRun(), written = useRef(false), id = useRef(undefined)
  const called = ({ entry }) => facts.names?.[entry.provider] ?? entry.displayName
  const key = form.key.trim(), name = row ? called(row) : form.name.trim(), set = (field, value) => setForm({ ...form, [field]: value })
  const pick = (one, known) => { setRow(one); setMarket(known); setForm({ address: known?.at ?? '', key: '', name: known?.name ?? '' }); setQuery(''); setStep('key') }

  /** What there is to choose from: each with what it is, costs and needs. */
  async function look(given, provider, baseURL, said) {
    const { models } = await question('found', { provider, baseURL, models: given })
    setGot({ models, ...said })
    // Models the owner has from others are on: this adds one more seller to them.
    setOn(new Set(models.filter(({ others }) => others).map(one => one.id)))
    setQuery('')
    setStep('models')
  }
  const next = () => run('look', async () => {
    if (key === '' && (row || market)) throw new Error('A provider needs its key')
    if (row) {
      // dsh's own adapters have their models themselves.
      if (row.entry.settingsPath.length === 0) { await addKnown(dsh, row, key); return onClose() }
      return look(await askProvider(dsh, row), row.entry.provider, addressOf(dsh, row))
    }
    const address = form.address.trim().replace(/\/+$/, '')
    if (!/^https?:\/\/[^\s/]+/.test(address)) throw new Error('An address starts with https://')
    if (name === '') throw new Error('Give it a name')
    const { api, style, models, baseURL } = await askAddress(dsh, address, key)
    if (!written.current) id.current = idFor(name, rows.rows.map(({ entry }) => entry.provider))
    return look(models, id.current, baseURL, { api, style, baseURL })
  })
  const add = () => run('add', async () => {
    const wanted = got.models.filter(one => on.has(one.id)), entries = wanted.map(one => one.entry), provider = row?.entry.provider ?? id.current
    if (row) await addKnown(dsh, row, key, on.size === got.models.length ? undefined : [...on])
    else { written.current = true; await addAddress(dsh, { id: provider, name, api: got.api, baseURL: got.baseURL, key, models: entries }); await claudeWhereItCan(dsh, provider) }
    await source.load()
    await source.facts.load()
    const open = row ? [] : openOf(dsh, wanted.map(one => ({ ...one, provider, seller: name })))
    if (open.length === 0) return onClose()
    setLeft(open)
  })

  if (left) return <Left source={source} dsh={dsh} facts={facts} left={left} onClose={onClose} />

  const back = <Button aria-disabled={busy || undefined} onClick={busy ? undefined : () => setStep(step === 'models' ? 'key' : 'pick')}>Back</Button>
  const foot = main => <>{error && <Failed>{error}</Failed>}{step === 'pick' ? <Button onClick={onClose}>Cancel</Button> : back}{main}</>
  // While something is written the dialog stays until there is an answer.
  const close = () => { if (busy !== 'add') onClose() }

  if (step === 'pick') {
    const given = rows.rows.filter(one => isNew(one) && rows.namespaces.has(one.entry.settingsNs))
    // Services we know prices or a balance of and dsh does not know, until one is added (0178 row 29).
    const hosts = new Set(rows.rows.filter(one => !isNew(one)).map(one => URL.parse(addressOf(dsh, one) ?? '')?.hostname)), had = new Set(facts.markets?.filter(({ host }) => hosts.has(host)).map(({ name }) => name))
    const markets = [...new Map(facts.markets?.map(one => [one.name, one])).values()].filter(({ name }) => !had.has(name))
    const all = [...given.map(one => ({ id: one.entry.provider, name: called(one), one })), ...markets.map(known => ({ id: known.at, name: known.name, known }))]
    const found = all.filter(({ id, name }) => has(`${name}\n${id}`, query)).sort((a, b) => a.name.localeCompare(b.name))
    return <Dialog title="Add a provider" close="Close" onClose={close} footer={foot()}>
      {all.length > 8 && <Search label={`Search ${all.length} providers`} value={query} onChange={setQuery} />}
      <ul className="hui-pv-list hui-pv-choices">{found.map(({ id, name, one, known }) => known ? <Choice key={id} name={name} about={URL.parse(known.at).hostname} onClick={() => pick(undefined, known)} /> : <Choice key={id} name={name} about={keyIsAll(one) ? URL.parse(one.entry.defaultBaseURL ?? '')?.hostname : "Needs more than a key: opens dsh's own page"}
        onClick={() => { if (!keyIsAll(one)) { onClose(); return advanced() } pick(one) }} />)}</ul>
      <ul className="hui-pv-list hui-pv-other"><Choice name="Another address" about="Any service with an OpenAI, Anthropic or Gemini style API" onClick={() => pick(undefined)} /></ul>
    </Dialog>
  }
  const waiting = busy === 'look'
  if (step === 'key') return <Dialog title={row || market ? name : 'Another address'} close="Close" onClose={close} footer={foot(<Button kind="main" aria-disabled={waiting || undefined} onClick={waiting ? undefined : next}>{waiting ? 'Asking…' : 'Next'}</Button>)}>
    <form className="hui-pv-form" onSubmit={event => { event.preventDefault(); if (!waiting) next() }}>
      {!row && !market && <Labelled label="Address" placeholder="https://api.example.ai/v1" value={form.address} onChange={value => set('address', value)} inputMode="url" autoComplete="off" spellCheck={false} data-modal-autofocus="" hint="Hookah finds out which style of API it speaks." />}
      <Labelled label="Key" type="password" value={form.key} onChange={value => set('key', value)} autoComplete="off" {...(row || market) && { 'data-modal-autofocus': '' }} />
      {!row && !market && <Labelled label="Name" value={form.name} onChange={value => set('name', value)} maxLength={40} autoComplete="off" />}
      <button type="submit" hidden />
    </form>
    <p className="hui-kit-hint">The key is kept where dsh keeps its others, and goes to {row || market ? 'this provider' : 'this address'} only.</p>
  </Dialog>

  const { models, style } = got, found = models.filter(one => has(`${one.name}\n${one.id}`, query)), turn = one => setOn(before => { const now = new Set(before); if (!now.delete(one)) now.add(one); return now })
  const every = found.length > 0 && found.every(one => on.has(one.id))
  return <Dialog title={`Models of ${name}`} close="Close" onClose={close} footer={<><span className="hui-pv-count" role="status">{count(on.size, 'model')}</span>{foot(<Button kind="main" disabled={on.size === 0} aria-disabled={busy || undefined} onClick={busy ? undefined : add}>{busy ? 'Adding…' : 'Add'}</Button>)}</>}>
    <p className="hui-kit-hint">{style && `It answers in the ${style} style. `}{models.some(one => one.others) ? 'The ones you already use are on. This only adds one more seller to them.' : 'Turn on what you want.'}</p>
    {models.length > 8 && <Search label={`Search ${models.length} models`} value={query} onChange={setQuery} />}
    <Row title="Cost of 100M tokens for"><Select label="Kind of work" value={kind} options={KINDS.map(([one, label]) => ({ id: one, label }))} onChange={onKind} /></Row>
    {found.length > 1 && <label className="hui-pv-found"><input type="checkbox" checked={every} onChange={() => setOn(before => { const now = new Set(before); for (const one of found) if (every) now.delete(one.id); else now.add(one.id); return now })} /><span className="hui-pv-name">{query.trim() ? `All ${found.length} found` : `All ${found.length}`}</span></label>}
    {found.slice(0, SHOWN).map(one => <label key={one.id} className="hui-pv-found"><input type="checkbox" checked={on.has(one.id)} onChange={() => turn(one.id)} />
      <span className="hui-pv-name">{one.name}<span className="hui-kit-hint">{beside(one, kind)}</span></span><span>{one.plan ? 'In plan' : one.cost?.[kind] === undefined ? '–' : `${one.guess ? '≈ ' : ''}${money(one.cost[kind])}`}</span></label>)}
    {found.length > SHOWN && <p className="hui-kit-hint">{found.length - SHOWN} more. Search for them by name.</p>}
  </Dialog>
}

/** One model whose levels no list says. */
function Ask({ dsh, model }) {
  const [{ busy, error }, run] = useRun(), [said, setSaid] = useState(undefined)
  const find = () => run('find', async () => {
    const { efforts, entry, why } = await question('efforts', { provider: model.provider, model: model.id })
    const row = dsh.controller.store.getSnapshot().rows.find(({ entry }) => entry.provider === model.provider)
    if (entry) await setLevels(dsh, row, model.id, entry)
    setSaid(efforts ? `Found ${count(efforts.length, 'level')}.` : why)
  })
  return <><Row title={`How hard can “${model.name}” think?`} hint={said ?? 'No list says it. Hookah asks it once at each level, with a few words each. That costs less than a cent.'}>
    {said === undefined && <Button aria-disabled={busy || undefined} onClick={busy ? undefined : find}>{busy ? 'Asking…' : 'Find out'}</Button>}</Row>{error && <Failed>{error}</Failed>}</>
}

/** Names no list knows: each is one of the models there are, or one of its own. `names` are models as the server half gives them. */
export function Settle({ source, dsh, models, names, levels = [], onClose }) {
  // The names as they were when this was opened: each answer takes one off the list behind it.
  const [asked] = useState(names), [answers, setAnswers] = useState({}), [{ busy, error }, run] = useRun(), total = asked.length + levels.length
  const known = models.filter(one => !one.unclear).map(({ id, name }) => ({ id, label: name }))
  const save = async () => {
    const done = await run('save', async () => { for (const one of asked) if (answers[one.id]) { const [{ provider, model }] = one.sellers; await source.send('same', { provider, model, id: answers[one.id] }) } })
    if (done) onClose()
  }
  return <Dialog title={total === 1 ? 'One thing to settle' : `${total} things to settle`} close="Close" onClose={onClose} footer={<>{error && <Failed>{error}</Failed>}<Button onClick={onClose}>Later</Button>
    {asked.length > 0 && <Button kind="main" disabled={Object.keys(answers).length === 0} aria-disabled={busy || undefined} onClick={busy ? undefined : save}>{busy ? 'Saving…' : 'Save'}</Button>}</>}>
    {asked.map(one => { const [{ provider, model, name }] = one.sellers, own = `${provider}/${model}`
      return <Row key={one.id} title={`Which model is “${model}”?`} hint={`Sold by ${name}. Until you say it, it stays a model of its own.`}>
        <Select label={`Which model is ${model}`} value={answers[one.id]} face={answers[one.id] ? undefined : 'Choose…'} said={answers[one.id] ? undefined : 'not chosen'} options={[{ id: own, label: 'A model of its own', title: 'Lanes never swap it for another one' }, ...known]} onChange={id => setAnswers({ ...answers, [one.id]: id })} search={known.length > 8 ? { label: 'Search models', emptyMessage: 'No such model' } : undefined} />
      </Row> })}
    {dsh && levels.map(model => <Ask key={model.id} dsh={dsh} model={model} />)}
  </Dialog>
}
