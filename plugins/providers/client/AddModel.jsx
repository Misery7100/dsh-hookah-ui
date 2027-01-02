// Adding a model: one index of all that the owner's providers have, each model with who sells it (0177; the owner's pick 2A), and the way to one that no provider lists (0178).
import { useEffect, useId, useState } from 'react'
import { IconChevronRightOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Dialog, Failed, Row, Select } from '../../../kit/kit.jsx'
import { Left, SHOWN, Search, has, openOf } from './Add.jsx'
import { ByName } from './ByName.jsx'
import { KINDS, count, offerCost, offerLine, offerSellers, offerText, usualSellers } from './count.js'
import { addModels, namesModels } from './dsh.js'
import { useRun } from './run.js'
import { lookAt, question } from './source.js'

/** One provider's entry of a model: a provider may have it under two names. */
const seat = ({ provider, model }) => JSON.stringify([provider, model])

function Offer({ offer, kind, open, chosen, onOpen, onTurn }) {
  const id = useId(), sellers = offerSellers(offer, kind), twice = ({ provider }) => sellers.filter(one => one.provider === provider).length > 1
  return <li className="hui-pv-offer">
    <button type="button" className="hui-pv-choice" aria-expanded={open} aria-controls={open ? id : undefined} onClick={onOpen}>
      <span className="hui-pv-name">{offer.name}<span className="hui-kit-hint">{chosen.size > 0 && !open ? `Chosen at ${chosen.size} of ${count(sellers.length, 'provider')}` : offerLine(offer)}</span></span>
      <span>{offerText(offer, kind)}</span><IconChevronRightOutlineRegular aria-hidden="true" />
    </button>
    {open && <div id={id} role="group" aria-label={`Who sells ${offer.name}`} className="hui-pv-offer-at">{sellers.map(one => <label key={seat(one)} className="hui-pv-found"><input type="checkbox" checked={chosen.has(seat(one))} onChange={() => onTurn(one)} />
      <span className="hui-pv-name">{one.name}{(offer.unclear || twice(one)) && <span className="hui-kit-hint">{one.model}</span>}</span><span>{offerCost(one, kind)}</span></label>)}</div>}
  </li>
}

/** `of` is the model that gets another seller; without it any can be added. */
export function AddModel({ source, dsh, rows, state, facts, kind, onKind, of, onAdd, onClose }) {
  const [got, setGot] = useState(undefined), [query, setQuery] = useState(''), [open, setOpen] = useState(undefined), [on, setOn] = useState({}), [left, setLeft] = useState(undefined), [naming, setNaming] = useState(undefined)
  const [{ busy, error }, run] = useRun()
  const look = () => run('look', async () => {
    const index = await question('index', {}), listed = of && index.models.find(({ id }) => id === of.id)
    // Who sells it already may have it under a second name: no new seller.
    const fresh = listed?.sellers.filter(({ provider }) => !of.sellers.some(one => one.provider === provider)) ?? [], offer = fresh.length > 0 ? { ...listed, sellers: fresh } : undefined
    setGot(of ? { ...index, models: offer ? [offer] : [] } : index)
    if (offer) setOn({ [offer.id]: new Set(usualSellers(offer, kind).map(seat)) })
  })
  useEffect(() => { look() }, [])
  if (left) return <Left source={source} dsh={dsh} facts={facts} left={left} onClose={onClose} />
  if (naming) return <ByName source={source} dsh={dsh} rows={rows} state={state} start={naming} onBack={() => setNaming(undefined)} onLeft={setLeft} onClose={onClose} />

  const none = new Set(), { models = [], silent = [] } = got ?? {}, chosen = models.flatMap(offer => offer.sellers.filter(one => on[offer.id]?.has(seat(one))).map(one => ({ ...one, offer })))
  const added = new Set(chosen.map(({ offer }) => offer.id)).size, at = new Set(chosen.map(({ provider }) => provider)).size
  const found = models.filter(({ name, by, sellers }) => has(`${name}\n${by ?? ''}\n${sellers.map(one => `${one.model}\n${one.name}`).join('\n')}`, query))
  // A model that is opened is wanted, so it has its usual providers at once.
  const turnOpen = offer => { setOpen(open === offer.id ? undefined : offer.id); if (on[offer.id] === undefined) setOn({ ...on, [offer.id]: new Set(usualSellers(offer, kind).map(seat)) }) }
  const turn = (offer, one) => { const now = new Set(on[offer.id]); if (!now.delete(seat(one))) now.add(seat(one)); setOn({ ...on, [offer.id]: now }) }
  const add = () => run('add', async () => {
    for (const provider of new Set(chosen.map(one => one.provider))) await addModels(dsh, rows.rows.find(({ entry }) => entry.provider === provider), chosen.filter(one => one.provider === provider).map(({ entry }) => entry))
    await source.load()
    lookAt(source, chosen.map(({ provider }) => provider))
    await source.facts.load()
    const open = openOf(dsh, chosen.map(({ provider, name, model, efforts, offer }) => ({ provider, seller: name, id: model, of: offer.id, name: offer.name, efforts, unclear: offer.unclear })), source)
    if (open.length === 0) return onClose()
    setLeft(open)
  })
  // Of this model: who lists it, and who can only be asked.
  const [offer] = models, lists = new Set(of ? [...of.sellers, ...offer?.sellers ?? []].map(({ provider }) => provider) : []), others = of ? rows.rows.filter(row => namesModels(row) && !lists.has(row.entry.provider)) : []
  const spelled = of && (of.sellers[0]?.model ?? of.name)
  return <Dialog title={of ? `Who else sells ${of.name}?` : 'Add a model'} close="Close" onClose={() => { if (busy !== 'add') onClose() }} footer={<>
    <span className="hui-pv-count" role="status">{added > 0 && `${count(added, 'model')} at ${count(at, 'provider')}`}</span>{error && <Failed>{error}</Failed>}<Button onClick={onClose}>Cancel</Button>
    {got || !error ? (!of || offer || !got) && <Button kind="main" disabled={added === 0} aria-disabled={busy !== undefined || undefined} onClick={busy ? undefined : add}>{busy === 'add' ? 'Adding…' : 'Add'}</Button> : <Button kind="main" onClick={look}>Ask again</Button>}</>}>
    {got === undefined ? <p className="hui-kit-hint" role="status">{busy ? 'Asking your providers which models they have…' : ''}</p> : of ? <>
      <p className="hui-kit-hint">{offer || others.length > 0 ? 'Your providers that do not sell it to you yet.' : 'You have it from every provider of yours that can have it.'}</p>
      {offer && offerSellers(offer, kind).map(one => <label key={seat(one)} className="hui-pv-found"><input type="checkbox" checked={on[offer.id]?.has(seat(one)) === true} onChange={() => turn(offer, one)} />
        <span className="hui-pv-name">{one.name}<span className="hui-kit-hint">{one.model}</span></span><span>{offerCost(one, kind)}</span></label>)}
      {others.map(({ entry: { provider, displayName } }) => { const name = state.providers.find(({ id }) => id === provider)?.name ?? displayName
        return <Row key={provider} title={name} hint={silent.includes(name) ? 'Did not answer' : 'Does not list it'}><Button aria-label={`Ask ${name} for it`} onClick={() => setNaming({ name: spelled, at: provider })}>Ask it…</Button></Row> })}
      <p className="hui-kit-hint hui-pv-rest">{silent.length > 0 && `${silent.join(', ')} did not answer, so what it has may be missing or old. `}<button type="button" className="hui-pv-edit" onClick={() => onAdd({})}>Add a provider</button></p>
    </> : <>
      {models.length > 0 && <><Search label={`Search ${count(models.length, 'model')} of your providers`} value={query} onChange={setQuery} />
        <Row title="Cost of 100M tokens for"><Select label="Kind of work" value={kind} options={KINDS.map(([id, label]) => ({ id, label }))} onChange={onKind} /></Row></>}
      {(query.trim() !== '' || models.length === 0) && found.length === 0 && <button type="button" className="hui-pv-choice" onClick={() => setNaming({ name: query.trim() })}><span className="hui-pv-name">Add it by name<span className="hui-kit-hint">Hookah asks the providers you choose if they have it</span></span><IconChevronRightOutlineRegular aria-hidden="true" /></button>}
      <ul className="hui-pv-list">{found.slice(0, SHOWN).map(offer => <Offer key={offer.id} offer={offer} kind={kind} open={open === offer.id} chosen={on[offer.id] ?? none} onOpen={() => turnOpen(offer)} onTurn={one => turn(offer, one)} />)}</ul>
      <p className="hui-kit-hint hui-pv-rest">{[found.length > SHOWN && `${found.length - SHOWN} more. Search for them by name.`, models.length > 0 && found.length === 0 && 'None of your providers lists this name. Some sell more than they list.', models.length === 0 && 'You have all the models of your providers.',
        silent.length > 0 && `${silent.join(', ')} did not answer, so what it has may be missing or old.`].filter(Boolean).join(' ')} {found.length > 0 && <><button type="button" className="hui-pv-edit" onClick={() => setNaming({ name: query.trim() })}>Add by name</button> · </>}<button type="button" className="hui-pv-edit" onClick={() => onAdd({})}>Add a provider</button></p>
    </>}
  </Dialog>
}
