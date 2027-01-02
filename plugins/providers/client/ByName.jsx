// Adding a model a provider has and does not list: its name is typed, and each chosen provider is asked for one word with it (0178 row 6).
import { useState } from 'react'
import { IconCheckOutlineRegular, IconCloseOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Dialog, Failed, Field } from '../../../kit/kit.jsx'
import { openOf } from './Add.jsx'
import { count } from './count.js'
import { addModels, namesModels, ownModels } from './dsh.js'
import { useRun } from './run.js'
import { lookAt, question } from './source.js'

/** What a model's name begins with, without who made it: 'deepseek' of 'deepseek/deepseek-v4.1-flash'. */
const familyOf = name => /^[a-z]{2,}/i.exec(name.trim().slice(name.trim().lastIndexOf('/') + 1))?.[0].toLowerCase()

/**
 * @param start `{ name, at? }`: the name as typed so far, and the one provider to ask.
 * @param onLeft gets what no list knows of the models that were added; `onClose` is called when there is nothing.
 */
export function ByName({ source, dsh, rows, state, start, onBack, onLeft, onClose }) {
  const [name, setName] = useState(start.name), [picked, setPicked] = useState(start.at ? { [start.at]: true } : {}), [said, setSaid] = useState(undefined), [{ busy, error }, run] = useRun()
  const family = familyOf(name), called = ({ entry }) => state.providers.find(({ id }) => id === entry.provider)?.name ?? entry.displayName
  const places = rows.rows.filter(namesModels).map(row => {
    const { provider } = row.entry, models = state.providers.find(({ id }) => id === provider)?.models ?? [], near = family ? models.filter(({ id }) => id.toLowerCase().includes(family)).length : 0
    return { provider, row, name: called(row), has: models.some(({ id }) => id === name.trim()), near }
  })
  // Who has others of this maker is asked until the owner says otherwise; a single one that was chosen is asked alone.
  const isOn = ({ provider, has, near }) => !has && (picked[provider] ?? (start.at === undefined && near > 0)), asked = places.filter(isOn)
  const check = () => run('check', async () => {
    if (name.trim() === '') throw new Error('Type the name of a model')
    const answers = await Promise.all(asked.map(async place => ({ ...place, ...await question('check', { provider: place.provider, model: name }).catch(error => ({ why: error.message })) })))
    setSaid(answers)
    setPicked(Object.fromEntries(answers.map(({ provider, offer }) => [provider, offer !== undefined])))
  })
  const wanted = (said ?? []).filter(({ provider, offer }) => offer && picked[provider]), offer = (said ?? []).find(one => one.offer)?.offer, whole = wanted.filter(({ row }) => ownModels(dsh, row) === undefined)
  const add = () => run('add', async () => {
    for (const { row, offer } of wanted) await addModels(dsh, row, [offer.entry])
    await source.load()
    lookAt(source, wanted.map(({ provider }) => provider))
    await source.facts.load()
    const open = openOf(dsh, wanted.map(({ provider, name, offer }) => ({ ...offer, provider, seller: name })), source)
    if (open.length > 0) onLeft(open)
    else onClose()
  })
  const turn = provider => setPicked({ ...picked, [provider]: !(said ? picked[provider] : isOn(places.find(one => one.provider === provider))) }), idle = fn => busy ? undefined : fn
  /** The same providers are to be asked once more, also those that said no. */
  const again = () => { setSaid(undefined); setPicked(Object.fromEntries(said.map(({ provider }) => [provider, true]))) }
  const back = () => { if (said) again(); else onBack() }
  return <Dialog title="Add by name" close="Close" onClose={() => { if (busy !== 'add') onClose() }} footer={<>
    <span className="hui-pv-count" role="status">{said && (wanted.length > 0 ? `1 model at ${count(wanted.length, 'provider')}` : said.some(one => one.offer) ? '' : said.length === 1 ? 'It does not have it' : 'None of them has it')}</span>{error && <Failed>{error}</Failed>}
    <Button aria-disabled={busy !== undefined || undefined} onClick={idle(back)}>Back</Button>
    {said ? <Button kind="main" aria-disabled={busy !== undefined || wanted.length === 0 || undefined} onClick={wanted.length > 0 ? idle(add) : undefined}>{busy === 'add' ? 'Adding…' : 'Add'}</Button>
      : <Button kind="main" disabled={asked.length === 0} aria-disabled={busy !== undefined || undefined} onClick={idle(check)}>{busy ? 'Asking…' : 'Check'}</Button>}</>}>
    <div className="hui-pv-field"><span aria-hidden="true">Name, as the provider writes it</span>
      <Field label="Name, as the provider writes it" value={name} onChange={value => { setName(value); if (said) again() }} disabled={busy !== undefined} autoComplete="off" spellCheck={false} data-modal-autofocus="" /></div>
    <p className="hui-kit-hint hui-pv-rest">{said ? 'What they said' : 'Ask these providers'}</p>
    <div role="group" aria-label={said ? 'What they said' : 'Ask these providers'}>{(said ?? places).map(one => <label key={one.provider} className="hui-pv-found"><input type="checkbox" checked={said ? picked[one.provider] === true : isOn(one)} disabled={said ? !one.offer : one.has} onChange={() => turn(one.provider)} />
      <span className="hui-pv-name">{one.name}<span className="hui-kit-hint">{said ? one.offer ? 'It answers for this name' : one.why : one.has ? 'You have it from there' : one.near > 0 ? `You have ${one.near} more of this maker there` : ''}</span></span>
      {said && (one.offer ? <IconCheckOutlineRegular size={16} aria-hidden="true" /> : <IconCloseOutlineRegular size={16} aria-hidden="true" />)}</label>)}</div>
    {!said && <p className="hui-kit-hint hui-pv-rest">Each one is asked for a single word. That costs less than a cent.</p>}
    {offer && <div className="hui-pv-rest"><p className="hui-kit-hint">What it is</p><p>{offer.name}</p>
      <p className="hui-kit-hint">{offer.unclear ? 'No list knows this name. Once it is added you can say which model it is.' : `${offer.others ? `You have it from ${count(offer.others, 'other')}. This adds one more seller.` : 'It is new to you.'} What the list knows of it is filled in.`}</p></div>}
    {whole.length > 0 && <p className="hui-kit-hint hui-pv-rest">{whole.map(one => one.name).join(', ')} {whole.length === 1 ? 'has' : 'have'} all models dsh knows of. After this it is a list of its own, so a model that comes with a later dsh has to be added here.</p>}
  </Dialog>
}
