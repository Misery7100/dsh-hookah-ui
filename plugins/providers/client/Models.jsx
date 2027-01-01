// The tab Models, and the page of one model: what it is, who sells it, what 100M tokens cost there, and how fast it is (0177 rows 5, 6, 11; 0178).
import { useId, useRef, useState } from 'react'
import { IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconEllipsisOutlineRegular, IconPlusOutlineRegular, IconSearchOutlineRegular, Menu, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { About, Button, Dialog, Failed, Field, Group, Row, Select } from '../../../kit/kit.jsx'
import { KINDS, costLines, count, costText, factsOf, lanesOf, levelsOf, picked, rateText, scoresOf, sellerFacts, sellerLine, sellersText, speedLines, speedText, stepText, TRIES, tryText, tryTokens, turnLine } from './count.js'
import { asksLevels, namesModels, ownModels, removeModels, setLevels } from './dsh.js'
import { Settle, has } from './Add.jsx'
import { Act } from './form.jsx'
import { PriceDialog } from './Price.jsx'
import { question } from './source.js'
import { useRun } from './run.js'

const WORK = 'Cost is for 100M tokens, in the mix of new, cached and written ones this kind of work has. Speed is how fast a seller writes, and the time of one step: until its first token, then writing.'

const ForWork = ({ kind, onKind }) => <Row title="Cost and speed for" about={WORK}><Select label="Kind of work" value={kind} options={KINDS.map(([id, label]) => ({ id, label }))} onChange={onKind} /></Row>

const Lane = ({ model, kind, lane, label }) => {
  const seller = picked(model, kind, lane)
  return <span className="hui-pv-cell"><span className="hui-pv-heard">{label}: </span>{seller ? <>{costText(seller, kind)}<span className="hui-kit-hint">{speedText(seller, kind)}</span></> : '–'}</span>
}

/** `from` is the provider whose models are shown, or ''. */
export function Models({ source, dsh, facts, kind, onKind, from, onFrom, onOpen }) {
  const [settling, setSettling] = useState(false), [all, setAll] = useState(false), [query, setQuery] = useState('')
  const { models, more, reading } = facts, unclear = models.filter(one => one.unclear && !one.hidden), hidden = models.filter(one => one.hidden), sellers = [...new Map(models.flatMap(one => one.sellers.map(({ provider, market, name }) => [provider, market ?? name])))]
  // A provider that went takes its filter along.
  const at = sellers.some(([id]) => id === from) ? from : '', shown = models.filter(one => (all || !one.hidden) && (at === '' || one.sellers.some(({ provider }) => provider === at)) && has(`${one.name}\n${one.id}\n${one.sellers.map(({ model }) => model).join('\n')}`, query))
  const [first] = unclear
  return <>
    {first && <div className="hui-pv-note"><span><b>{unclear.length === 1 ? 'One name is unclear.' : `${unclear.length} names are unclear.`}</b> {first.sellers[0].name} sells “{first.sellers[0].model}”. Which model is it?</span>
      <Button aria-haspopup="dialog" onClick={() => setSettling(true)}>Choose…</Button></div>}
    {models.length === 0 ? <p className="hui-kit-hint">{reading ? 'Reading…' : 'No provider has a model yet. Add one.'}</p> : <div>
      <div className="hui-pv-find"><Field label="Search your models" placeholder={`Search ${count(models.length, 'model')}`} value={query} onChange={setQuery} icon={<IconSearchOutlineRegular />} />
        <Select label="Provider" value={at} options={[{ id: '', label: 'All providers' }, ...sellers.map(([id, label]) => ({ id, label }))]} onChange={onFrom} /></div>
      <ForWork kind={kind} onKind={onKind} />
      <div className="hui-pv-models-head" aria-hidden="true"><span>Model</span><span>Fast</span><span>Cheap</span><span /></div>
      <ul className="hui-pv-list">{shown.map(model => <li key={model.id}><button type="button" className="hui-pv-model" onClick={() => onOpen(model.id)}>
        <span className="hui-pv-name">{model.name}<span className="hui-kit-hint">{model.hidden ? 'Hidden' : sellersText(model)}</span></span>
        <Lane model={model} kind={kind} lane="fast" label="Fast" /><Lane model={model} kind={kind} lane="cheap" label="Cheap" />
        <IconChevronRightOutlineRegular aria-hidden="true" />
      </button></li>)}</ul>
      {shown.length === 0 && <p className="hui-kit-hint hui-pv-rest">None of them is shown here.</p>}
    </div>}
    {hidden.length > 0 && <div className="hui-pv-acts"><Button kind="quiet" aria-pressed={all} onClick={() => setAll(!all)}>{all ? 'Leave out hidden ones' : `Show ${hidden.length} hidden`}</Button></div>}
    <p className="hui-kit-hint">{more > 0 && `Your providers sell ${more} more. `}Cost is for 100M tokens. Speed is how fast it writes, and the time of one step.{reading && ' Reading prices…'}</p>
    {settling && <Settle source={source} dsh={dsh} models={models} names={unclear} onClose={() => setSettling(false)} />}
  </>
}

/** A number that says how it was made, in a card under it. */
function Why({ label, title, text, made, children }) {
  const id = useId(), button = useRef(null), card = useRef(null)
  if (made === undefined) return <span>{text}</span>
  const { lines, notes } = made
  const place = event => {
    if (event.newState !== 'open') return
    const { right, bottom, top } = button.current.getBoundingClientRect(), width = Math.min(380, innerWidth - 24), under = innerHeight - bottom > 300
    Object.assign(card.current.style, { width: `${width}px`, left: `${Math.max(12, right - width)}px`, top: under ? `${bottom + 6}px` : 'auto', bottom: under ? 'auto' : `${innerHeight - top + 6}px` })
  }
  // dsh's settings take Escape for themselves and would close with the card.
  const key = event => { if (event.key !== 'Escape' || !card.current?.matches(':popover-open')) return; event.preventDefault(); event.stopPropagation(); card.current.hidePopover() }
  return <span onKeyDown={key}><button ref={button} type="button" className="hui-pv-why" aria-label={label} aria-haspopup="dialog" popoverTarget={id}>{text}</button>
    <div ref={card} id={id} popover="auto" role="dialog" aria-label={title} className="hui-pv-card hui-pv-made" onBeforeToggle={place}>
      <h4>{title}</h4>
      <table><tbody>{lines.map(([what, how, sum]) => <tr key={what}><th scope="row">{what}</th><td>{how}</td><td>{sum}</td></tr>)}</tbody></table>
      {notes.map(note => <p key={note}>{note}</p>)}
      {children}
    </div></span>
}

/** In the card of a speed that is only about right, or not known: the way to measure it (0177 row 6). */
const Try = ({ seller, step, running, onMeasure }) => <div className="hui-pv-try"><Act busy={running !== undefined && !running.error} onClick={onMeasure}>{running && !running.error ? 'Measuring…' : 'Measure now'}</Act>
  <span className="hui-kit-hint">{running?.error ? <Failed>{running.error}</Failed> : `${TRIES} made-up steps of up to ${tryTokens(step)} tokens, ${tryText(seller, step)}`}</span></div>

/** What is done rarely, behind three dots: `items` are `{ id, label, hint?, danger?, run }` or 'line'; what is false is left out. */
function More({ label, items }) {
  const [open, setOpen] = useState(false), shown = items.filter(Boolean)
  // A line stands between two groups, never at an end.
  const rows = shown.filter((one, i) => one !== 'line' || (i > 0 && i < shown.length - 1 && shown[i - 1] !== 'line'))
  if (rows.length === 0) return null
  return <Menu portal autoFocus align="end" open={open} onClose={() => setOpen(false)} listClassName="hui-kit-menu hui-pv-more"
    onSelect={id => { setOpen(false); rows.find(one => one.id === id).run() }}
    items={rows.map((one, i) => one === 'line' ? { type: 'separator', id: `line-${i}` } : { id: one.id, danger: one.danger, label: <span>{one.label}{one.hint && <small>{one.hint}</small>}</span> })}
    anchor={<Button kind="quiet" className="hui-pv-dots" icon={<IconEllipsisOutlineRegular size={16} />} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} />} />
}

/** Takes a model out of the providers in `at`, `[{ row, models, name }]`, where it may have several names (0178 row 12). */
function RemoveDialog({ name, at: given, all, dsh, source, onClose }) {
  // As they were when this was opened: what is removed leaves the page behind it at once.
  const [{ at, last, goes, whole }] = useState(() => {
    const last = given.filter(({ row, models }) => ownModels(dsh, row)?.every(({ id }) => models.includes(id))), goes = given.filter(one => !last.includes(one))
    return { at: given, last, goes, whole: goes.filter(({ row }) => ownModels(dsh, row) === undefined) }
  }), [{ busy, error }, run] = useRun()
  const names = list => list.map(one => one.name).join(', ')
  const remove = async () => { if (await run('remove', async () => { for (const { row, models } of goes) await removeModels(dsh, row, models); await source.load(); await source.facts.load() })) onClose() }
  return <Dialog title={all ? `Remove ${name}?` : `Remove ${name} from ${at[0].name}?`} close="Close" onClose={() => { if (!busy) onClose() }} footer={<>{error && <Failed>{error}</Failed>}<Act busy={busy !== undefined} onClick={onClose}>{goes.length > 0 ? 'Cancel' : 'Close'}</Act>
    {goes.length > 0 && <Act kind="main" danger busy={busy !== undefined} onClick={remove}>{busy ? 'Removing…' : 'Remove'}</Act>}</>}>
    {goes.length > 0 && <p>It leaves the settings of {names(goes)}. A session that uses it there needs another model to go on. You can add it again.</p>}
    {whole.length > 0 && <p className="hui-kit-hint">{names(whole)} {whole.length === 1 ? 'has' : 'have'} all models dsh knows of. After this it is a list of its own, so a model that comes with a later dsh has to be added here.</p>}
    {last.length > 0 && <p className="hui-kit-hint">It is the only model of {names(last)}, so it stays there. Remove the provider instead, in the tab Providers.</p>}
  </Dialog>
}

/** What a model is, and how it scores: two quiet cards beside each other (0178 row 8). */
function Cards({ model, models }) {
  const facts = factsOf(model), scores = scoresOf(model, models)
  return <div className="hui-pv-cards">
    {facts.length > 0 && <section className="hui-pv-facts"><h3>About</h3><dl>{facts.map(([what, how]) => <div key={what}><dt>{what}</dt><dd>{how}</dd></div>)}</dl></section>}
    <section className="hui-pv-facts">
      <h3>Scores<About of="Scores">Out of 100, by Artificial Analysis, read from OpenRouter once a day. The last number is how far this model is from the best of yours. A dash: not scored in that test.</About></h3>
      {scores.rows.map(({ id, label, score, best }) => <div key={id} className="hui-pv-score"><span>{label}</span>
        {score === undefined ? <span /> : <span role="img" aria-label={`${score} of 100, the best of your models has ${best}`}><span style={{ width: `${score}%` }} /><i style={{ insetInlineStart: `${best}%` }} /></span>}
        <span>{score ?? '–'}</span><span>{best > score && `−${best - score}`}</span></div>)}
      <p>{scores.note}</p>
    </section>
  </div>
}

/** A way to find out the levels of thinking where no list says them. */
function Levels({ model, dsh, rows, can }) {
  const [{ busy, error }, run] = useRun(), [said, setSaid] = useState(undefined), known = levelsOf(model) !== undefined
  // Only a provider with an address and a list of its own can be asked, and told.
  const asked = can && !known ? model.sellers.flatMap(({ provider, model: id }) => { const row = rows.rows.find(({ entry }) => entry.provider === provider); return row && asksLevels(dsh, row) && ownModels(dsh, row).some(one => one.id === id) ? [{ row, id }] : [] })[0] : undefined
  const find = () => run('find', async () => {
    const { why, entry } = await question('efforts', { provider: asked.row.entry.provider, model: asked.id })
    if (entry) await setLevels(dsh, asked.row, asked.id, entry)
    else setSaid(why)
  })
  if (known) return null
  return <Group title="How hard it thinks">
    <Row title="No list says it" hint={said ?? (asked ? 'Hookah asks it once at each level, with a few words each. That costs less than a cent.' : undefined)}>
      {asked && !said && <Button aria-disabled={busy || undefined} onClick={busy ? undefined : find}>{busy ? 'Asking…' : 'Find out'}</Button>}
    </Row>
    {error && <Failed>{error}</Failed>}
  </Group>
}

/** One seller: on a wide page a row of the table, on a phone a block. */
function Seller({ seller, model, kind, mix, work, busy, running, send, onMeasure, items }) {
  const line = sellerLine(seller), turn = turnLine(seller), facts = sellerFacts(model, seller), off = !seller.used || seller.forbidden === true, { cost, step, guess } = seller.kinds[kind]
  const going = running && !running.error ? `${running.n} of ${TRIES}…` : undefined
  return <tr data-off={off ? '' : undefined}>
    <th scope="row"><span className="hui-pv-who">{seller.name}{facts && <About of={seller.name}>{facts}</About>}{lanesOf(model, kind, seller.key).map(lane => <span key={lane} className="hui-pv-lane">{lane}</span>)}</span>
      {line.text && <span className="hui-kit-hint" data-bad={line.bad ? '' : undefined}>{line.text}</span>}
      {turn && <span className="hui-pv-turn" data-less={turn.less ? '' : undefined}>{turn.text}</span>}
      {running?.error && <span className="hui-pv-turn" role="alert">Not measured: {running.error}</span>}</th>
    <td className="hui-pv-rate" data-going={going && ''}><span role="status">{going}</span>{going === undefined && rateText(seller, kind)}</td>
    <td className="hui-pv-step"><Why label={`One step at ${seller.name}: ${stepText(seller, kind)}. How it is made up`} title={`${seller.name}, one step of your ${work}`} text={stepText(seller, kind)} made={speedLines(seller, kind, mix)}>
      {(guess || step === undefined) && !seller.forbidden && <Try seller={seller} step={mix.step} running={running} onMeasure={onMeasure} />}</Why></td>
    <td className="hui-pv-cost"><Why label={`100M tokens at ${seller.name}: ${costText(seller, kind)}. How it is made up`} title={`${seller.name}, 100M tokens of your ${work}`} text={costText(seller, kind)} made={cost === undefined ? undefined : costLines(seller, kind, mix)} /></td>
    <td className="hui-pv-use"><Switch label={`Use ${seller.name}`} checked={seller.used && !seller.forbidden} disabled={busy !== undefined || seller.forbidden === true} onChange={used => { send('seller', { key: seller.key, used }) }} /></td>
    <td className="hui-pv-end"><More label={`More about ${seller.name}`} items={items} /></td>
  </tr>
}

export function Model({ source, dsh, rows, state, facts, kind, onKind, can, model, times, onTimes: setTimes, onAdd, onBack }) {
  const [{ busy, error }, run] = useRun(), [all, setAll] = useState(false), [dialog, setDialog] = useState(undefined), mix = facts.mixes[kind], work = KINDS.find(([id]) => id === kind)[1].toLowerCase()
  const unseen = model.sellers.filter(one => one.unseen), idle = model.sellers.filter(one => !one.unseen && (!one.used || one.forbidden)), inUse = model.sellers.filter(one => one.used && !one.forbidden)
  const sellers = model.sellers.filter(one => all || !one.unseen).toSorted((a, b) => (a.plan ? 0 : a.kinds[kind].cost ?? Infinity) - (b.plan ? 0 : b.kinds[kind].cost ?? Infinity))
  // A market's sellers share one name for the model, so one answer.
  const single = (one, i, list) => list.findIndex(({ provider, model: id }) => provider === one.provider && id === one.model) === i, said = model.sellers.filter(one => one.said).filter(single)
  const send = (path, body) => { if (busy === undefined) return run(path, () => source.send(path, body)) }
  /** Whose settings have this model, so that it can be taken out there. */
  const places = can ? [...Map.groupBy(model.sellers, ({ provider }) => provider)].flatMap(([provider, its]) => { const row = rows.rows.find(({ entry }) => entry.provider === provider); return namesModels(row) ? [{ row, models: [...new Set(its.map(one => one.model))], name: its[0].market ?? its[0].name }] : [] }) : []
  /** Asks each of them TRIES times, one call after another, and says at which it is (0178 row 4). */
  const measure = async list => {
    const fresh = list.filter(({ key }) => times[key] === undefined || times[key].error), tell = (key, value) => setTimes(before => ({ ...before, [key]: value }))
    const over = await Promise.all(fresh.map(async ({ key }) => {
      try { for (let n = 1; n <= TRIES; n++) { tell(key, { n }); await question('trial', { key, kind }) } return key } catch (error) { tell(key, { error: error.message }) }
    }))
    await source.facts.load()
    setTimes(before => Object.fromEntries(Object.entries(before).filter(([key]) => !over.includes(key))))
  }
  const itemsOf = seller => {
    const priced = seller.seller === undefined && state.providers.find(({ id }) => id === seller.provider), its = priced && priced.models.find(({ id }) => id === seller.model), place = places.find(({ row }) => row.entry.provider === seller.provider)
    const others = seller.market && model.sellers.filter(one => one.provider === seller.provider && one.model === seller.model).length - 1
    return [
      !seller.forbidden && { id: 'measure', label: 'Measure speed', hint: `${TRIES} short calls, ${tryText(seller, mix.step)}`, run: () => measure([seller]) },
      its && { id: 'price', label: 'Change price and hours…', run: () => setDialog({ provider: priced, its }) },
      'line',
      seller.unseen ? { id: 'show', label: 'Show', hint: 'It stays off', run: () => send('unseen', { keys: [seller.key], unseen: false }) }
        : { id: 'hide', label: 'Hide', ...!seller.forbidden && seller.used && { hint: 'Lanes stop using it too' }, run: () => send('unseen', { keys: [seller.key], unseen: true }) },
      place && { id: 'remove', danger: true, label: `Remove from ${place.name}…`, ...others > 0 && { hint: `With its ${count(others, 'other seller')}` }, run: () => setDialog({ remove: [{ ...place, models: [seller.model] }] }) },
    ]
  }
  return <>
    <div className="hui-pv-head">
      <button type="button" className="hui-pv-up" onClick={onBack}><IconChevronLeftOutlineRegular aria-hidden="true" />Models</button>
      <div className="hui-pv-top"><h3 className="hui-pv-title">{model.name}</h3>
        <More label={`More about ${model.name}`} items={[
          inUse.length > 0 && { id: 'measure', label: 'Measure all in use', hint: `${count(inUse.length, 'seller')}, ${TRIES} short calls each`, run: () => measure(inUse) },
          idle.length > 0 && { id: 'idle', label: idle.length === 1 ? 'Hide the one that is off' : `Hide the ${idle.length} that are off`, run: () => send('unseen', { keys: idle.map(({ key }) => key), unseen: true }) },
          'line',
          { id: 'hide', label: model.hidden ? 'Show this model' : 'Hide this model', hint: model.hidden ? 'Lanes may use it again' : 'Lanes leave it out', run: () => send('hide', { id: model.id, hidden: !model.hidden }) },
          places.length > 0 && { id: 'remove', danger: true, label: 'Remove this model…', hint: `From ${places.length === 1 ? places[0].name : count(places.length, 'provider')}`, run: () => setDialog({ remove: places, all: true }) },
        ]} /></div>
      {(model.hidden || model.text) && <p className="hui-pv-text">{[model.hidden && 'Hidden: lanes leave it out.', model.text].filter(Boolean).join(' ')}</p>}
    </div>
    <Cards model={model} models={facts.models} />
    <Levels model={model} dsh={dsh} rows={rows} can={can} />
    <Group title="Who sells it" hint="Lanes choose among the ones in use. Under a name: prices now, for 1M tokens of input, cached input and output.">
      <ForWork kind={kind} onKind={onKind} />
      {error && <Failed>{error}</Failed>}
      <table className="hui-pv-sellers">
        <thead><tr><th scope="col">Seller</th><th scope="col">Tok/s</th><th scope="col">One step</th><th scope="col">100M tokens</th><th scope="col">Use</th><td /></tr></thead>
        <tbody>{sellers.map(seller => <Seller key={seller.key} {...{ seller, model, kind, mix, work, busy, send }} running={times[seller.key]} onMeasure={() => measure([seller])} items={itemsOf(seller)} />)}</tbody>
      </table>
      <div className="hui-pv-acts hui-pv-under">
        {can && rows.rows.some(namesModels) && <Button icon={<IconPlusOutlineRegular />} aria-haspopup="dialog" onClick={() => onAdd({ model: true, of: model })}>Add a seller</Button>}
        {unseen.length > 0 && <Button kind="quiet" aria-pressed={all} onClick={() => setAll(!all)}>{all ? 'Leave out hidden ones' : `Show ${unseen.length} hidden`}</Button>}
      </div>
      {said.map(({ provider, model: id, name, market }) => <Row key={`${provider}/${id}`} title={`You said what “${id}” of ${market ?? name} is`}>
        <Act busy={busy !== undefined} onClick={() => send('same', { provider, model: id, id: '' })}>Take it back</Act></Row>)}
    </Group>
    {dialog?.its && <PriceDialog provider={dialog.provider} model={dialog.its} source={source} onClose={() => setDialog(undefined)} />}
    {dialog?.remove && <RemoveDialog name={model.name} at={dialog.remove} all={dialog.all} dsh={dsh} source={source} onClose={() => setDialog(undefined)} />}
  </>
}
