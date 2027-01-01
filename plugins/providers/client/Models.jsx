// The tab Models, and the page of one model: who sells it, what 100M tokens cost there, and how fast it is (0177 rows 5, 6, 11).
import { useId, useRef, useState } from 'react'
import { IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconPlusOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Group, Row, Select } from '../../../kit/kit.jsx'
import { KINDS, contextText, costLines, costText, count, lanesOf, levelsOf, picked, rateText, sellerLine, speedLines, speedText, stepText } from './count.js'
import { asksLevels, ownModels, setLevels } from './dsh.js'
import { Settle } from './Add.jsx'
import { question } from './source.js'
import { useRun } from './run.js'

const WORK = 'Cost is for 100M tokens, in the mix of new, cached and written ones this kind of work has. Speed is how fast a seller writes, and the time of one step: until its first token, then writing.'

const ForWork = ({ kind, onKind }) => <Row title="Cost and speed for" about={WORK}><Select label="Kind of work" value={kind} options={KINDS.map(([id, label]) => ({ id, label }))} onChange={onKind} /></Row>

const Lane = ({ model, kind, lane, label }) => {
  const seller = picked(model, kind, lane)
  return <span className="hui-pv-cell"><span className="hui-pv-heard">{label}: </span>{seller ? <>{costText(seller, kind)}<span className="hui-kit-hint">{speedText(seller, kind)}</span></> : '–'}</span>
}

export function Models({ source, dsh, facts, kind, onKind, can, onAdd, onOpen }) {
  const [settling, setSettling] = useState(false), [all, setAll] = useState(false)
  const { models, more, reading } = facts, unclear = models.filter(one => one.unclear && !one.hidden), hidden = models.filter(one => one.hidden), shown = all ? models : models.filter(one => !one.hidden)
  const [first] = unclear
  return <>
    {first && <div className="hui-pv-note"><span><b>{unclear.length === 1 ? 'One name is unclear.' : `${unclear.length} names are unclear.`}</b> {first.sellers[0].name} sells “{first.sellers[0].model}”. Which model is it?</span>
      <Button aria-haspopup="dialog" onClick={() => setSettling(true)}>Choose…</Button></div>}
    {models.length === 0 ? <p className="hui-kit-hint">{reading ? 'Reading…' : 'No provider has a model yet. Add one.'}</p> : <div>
      <ForWork kind={kind} onKind={onKind} />
      <div className="hui-pv-models-head" aria-hidden="true"><span>Model</span><span>Fast</span><span>Cheap</span><span /></div>
      <ul className="hui-pv-list">{shown.map(model => <li key={model.id}><button type="button" className="hui-pv-model" onClick={() => onOpen(model.id)}>
        <span className="hui-pv-name">{model.name}<span className="hui-kit-hint">{model.hidden ? 'Hidden' : count(model.sellers.length, 'seller')}</span></span>
        <Lane model={model} kind={kind} lane="fast" label="Fast" /><Lane model={model} kind={kind} lane="cheap" label="Cheap" />
        <IconChevronRightOutlineRegular aria-hidden="true" />
      </button></li>)}</ul>
    </div>}
    <div className="hui-pv-acts">
      {can && models.length > 0 && <Button kind="quiet" icon={<IconPlusOutlineRegular />} aria-haspopup="dialog" onClick={() => onAdd({ models: true })}>Add models</Button>}
      {hidden.length > 0 && <Button kind="quiet" aria-pressed={all} onClick={() => setAll(!all)}>{all ? 'Leave out hidden ones' : `Show ${hidden.length} hidden`}</Button>}
    </div>
    <p className="hui-kit-hint">{more > 0 && `Your providers sell ${more} more. `}Cost is for 100M tokens. Speed is how fast it writes, and the time of one step.{reading && ' Reading prices…'}</p>
    {settling && <Settle source={source} dsh={dsh} models={models} names={unclear} onClose={() => setSettling(false)} />}
  </>
}

/** A number that says how it was made, in a card under it. */
function Why({ label, title, text, made }) {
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
    </div></span>
}

/** The levels of thinking, and a way to find them out where no list says them. */
function Levels({ model, dsh, rows, can }) {
  const [{ busy, error }, run] = useRun(), [said, setSaid] = useState(undefined), known = levelsOf(model)
  // Only a provider with an address and a list of its own can be asked, and told.
  const asked = can && !known ? model.sellers.flatMap(({ provider, model: id }) => { const row = rows.rows.find(({ entry }) => entry.provider === provider); return row && asksLevels(dsh, row) && ownModels(dsh, row).some(one => one.id === id) ? [{ row, id }] : [] })[0] : undefined
  const find = () => run('find', async () => {
    const { why, entry } = await question('efforts', { provider: asked.row.entry.provider, model: asked.id })
    if (entry) await setLevels(dsh, asked.row, asked.id, entry)
    else setSaid(why)
  })
  return <Group title="How hard it thinks">
    <Row title={known ? 'Levels' : 'No list says it'} hint={known ? known.lack || undefined : said ?? (asked ? 'Hookah asks it once at each level, with a few words each. That costs less than a cent.' : undefined)}>
      {known ? <span className="hui-pv-said">{known.text}</span> : asked && !said && <Button aria-disabled={busy || undefined} onClick={busy ? undefined : find}>{busy ? 'Asking…' : 'Find out'}</Button>}
    </Row>
    {error && <Failed>{error}</Failed>}
  </Group>
}

export function Model({ source, dsh, rows, facts, kind, onKind, model, onBack }) {
  const [{ busy, error }, run] = useRun(), mix = facts.mixes[kind], work = KINDS.find(([id]) => id === kind)[1].toLowerCase()
  const sellers = model.sellers.toSorted((a, b) => (a.plan ? 0 : a.kinds[kind].cost ?? Infinity) - (b.plan ? 0 : b.kinds[kind].cost ?? Infinity))
  // A market's sellers share one name for the model, so one answer.
  const said = model.sellers.filter(one => one.said).filter((one, i, all) => all.findIndex(({ provider, model: id }) => provider === one.provider && id === one.model) === i)
  const send = (path, body) => run(path, () => source.send(path, body)), can = dsh !== undefined && rows?.writable === true
  return <>
    <div>
      <button type="button" className="hui-pv-up" onClick={onBack}><IconChevronLeftOutlineRegular aria-hidden="true" />Models</button>
      <div className="hui-pv-top"><div><h3 className="hui-pv-title">{model.name}</h3><p className="hui-kit-hint">{[contextText(model.context), model.hidden && 'Hidden: lanes leave it out'].filter(Boolean).join(' · ')}</p></div>
        <Button kind="quiet" aria-disabled={busy || undefined} onClick={busy ? undefined : () => send('hide', { id: model.id, hidden: !model.hidden })}>{model.hidden ? 'Show this model' : 'Hide this model'}</Button></div>
    </div>
    <Levels model={model} dsh={dsh} rows={rows} can={can} />
    <Group title="Who sells it" hint="Lanes choose among the ones in use. The labels show whom Fast and Cheap would take now. Under a name: prices for 1M tokens of input, cached input and output.">
      <ForWork kind={kind} onKind={onKind} />
      {error && <Failed>{error}</Failed>}
      <table className="hui-pv-sellers">
        <thead><tr><th scope="col">Seller</th><th scope="col">Tok/s</th><th scope="col">One step</th><th scope="col">100M tokens</th><th scope="col">Use</th></tr></thead>
        <tbody>{sellers.map(seller => {
          const line = sellerLine(seller), { cost, step } = seller.kinds[kind], speed = step === undefined ? undefined : speedLines(seller, kind, mix)
          return <tr key={seller.key}>
            <th scope="row">{seller.name}{lanesOf(model, kind, seller.key).map(lane => <span key={lane} className="hui-pv-lane">{lane}</span>)}<span className="hui-kit-hint" data-bad={line.bad ? '' : undefined}>{line.text}</span></th>
            <td>{rateText(seller, kind)}</td>
            <td><Why label={`One step at ${seller.name}: ${stepText(seller, kind)}. How it is made up`} title={`${seller.name}, one step of your ${work}`} text={stepText(seller, kind)} made={speed} /></td>
            <td><Why label={`100M tokens at ${seller.name}: ${costText(seller, kind)}. How it is made up`} title={`${seller.name}, 100M tokens of your ${work}`} text={costText(seller, kind)} made={cost === undefined ? undefined : costLines(seller, kind, mix)} /></td>
            <td><Switch label={`Use ${seller.name}`} checked={seller.used && !seller.forbidden} disabled={busy !== undefined || seller.forbidden === true} onChange={used => { send('seller', { key: seller.key, used }) }} /></td>
          </tr>
        })}</tbody>
      </table>
      {said.map(({ provider, model: id, name, market }) => <Row key={`${provider}/${id}`} title={`You said what “${id}” of ${market ?? name} is`}>
        <Button aria-disabled={busy || undefined} onClick={busy ? undefined : () => send('same', { provider, model: id, id: '' })}>Take it back</Button></Row>)}
    </Group>
  </>
}
