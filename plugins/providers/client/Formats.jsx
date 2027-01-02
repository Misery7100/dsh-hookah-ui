// What stands under a provider of the formats its models are asked in (0180, board 1A).
import { useState } from 'react'
import { IconPlusOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { About, Button, Dialog, Failed, Field, Row } from '../../../kit/kit.jsx'
import { cacheKept, keepCache } from './dsh.js'
import { Act, Footer, useSend } from './form.jsx'
import { More } from './More.jsx'
import { useRun } from './run.js'
import { ago } from './say.js'
import { question } from './source.js'

const CLAUDE = 'anthropic-messages', NAMED = 4
export const formatName = api => api === CLAUDE ? 'Claude' : 'OpenAI'
const HOW = "Claude models are asked in Claude's format, because only there do their thinking, their level and their cache work fully. All others are asked in OpenAI's. An address you add counts before that. The key, the balance, the prices and the sessions stay with this one provider."

/** The models of one format in a line: by name, as long as it stays one. */
export const whoText = (models, whole) => whole && models.length > 2 ? `All ${models.length} models` : models.length <= NAMED ? models.map(({ name }) => name).join(', ') : `${models.slice(0, NAMED).map(({ name }) => name).join(', ')} and ${models.length - NAMED} more`

/** An address of its own for some of a provider's models; `place` is the one that is changed. */
function AddressDialog({ provider, place, source, onClose }) {
  // As they were when this was opened: saving moves models from one format to the other behind it.
  const [all] = useState(() => provider.formats.places.flatMap(one => one.models.map(model => ({ ...model, at: one.id }))))
  const [address, setAddress] = useState(place?.baseURL ?? ''), [on, setOn] = useState(() => new Set(all.filter(({ at }) => at === place?.id).map(({ id }) => id))), [state, send] = useSend(source)
  const turn = id => setOn(before => { const now = new Set(before); if (!now.delete(id)) now.add(id); return now })
  const save = async event => { event?.preventDefault(); if (state.busy === undefined && address.trim() !== '' && on.size > 0 && await send('address', { provider: provider.id, place: place?.id, baseURL: address, models: [...on] })) onClose() }
  return <Dialog title={place ? `${formatName(place.api)} at ${provider.name}` : `Another address of ${provider.name}`} close="Close" onClose={() => { if (state.busy === undefined) onClose() }}
    footer={<Footer state={state} idle="Save" busy="Asking…" disabled={address.trim() === '' || on.size === 0} onClose={onClose} onSubmit={save} />}>
    <form onSubmit={save}><Field label="Address" value={address} onChange={setAddress} placeholder="https://claude.example.com" inputMode="url" autoComplete="off" spellCheck={false} data-modal-autofocus="" /><button type="submit" hidden /></form>
    <fieldset className="hui-pv-asked"><legend>Models asked there</legend>
      {all.map(({ id, name }) => <label key={id} className="hui-pv-found"><input type="checkbox" checked={on.has(id)} onChange={() => turn(id)} /><span className="hui-pv-name">{name}</span></label>)}</fieldset>
    <p className="hui-kit-hint">Hookah asks one of them for a word there, which shows the format. Your key for {provider.name} is sent to this address too. For a service with another key, add another provider.</p>
  </Dialog>
}

function Format({ provider, place, can, source, onChange, advanced, back }) {
  const { places } = provider.formats, whole = places.length === 1, rest = formatName(provider.formats.places.find(({ id }) => id === '')?.api ?? (place.api === CLAUDE ? '' : CLAUDE)), name = `${formatName(place.api)}${place.api === 'openai-responses' ? ' Responses' : ''}`, [state, run] = useRun(), [said, setSaid] = useState(undefined)
  const check = () => run('check', async () => {
    setSaid(undefined)
    const { why } = await question('ping', { provider: provider.id, place: place.id })
    if (why) throw new Error(why)
    setSaid(place.baseURL)
    await source.load()
    back()
  })
  const remove = () => run('remove', async () => { await source.send('unplace', { provider: provider.id, place: place.id }); back() })
  const who = whoText(place.models, whole), busy = state.busy !== undefined
  return <><div className="hui-pv-format">
    <div><span>{name}</span><p className="hui-kit-hint">{who}</p><p className="hui-kit-hint">{place.baseURL}</p>
      {place.down && <p className="hui-kit-hint" data-bad="">{`Not served ${ago(place.down.at)}. ${who} ${place.models.length === 1 ? 'is' : 'are'} asked in ${rest}'s format until it is`}</p>}
      <span role="status" className="hui-kit-hint">{state.busy === 'check' ? 'Asking…' : said === place.baseURL && !place.down && 'It answers'}</span></div>
    {can && place.down && <Act busy={busy} onClick={check}>Try again</Act>}
    {can && <More label={`More about the ${name} format of ${provider.name}`} items={[
      place.id === '' ? { id: 'advanced', label: 'Change the address…', hint: "On dsh's own page", run: advanced } : { id: 'change', label: 'Change address and models…', run: onChange },
      { id: 'check', label: 'Check it', hint: 'One word, less than a cent', run: check },
      'line',
      place.id !== '' && { id: 'remove', label: 'Remove', hint: place.id === 'other' ? `Its models go back to ${rest}'s format` : 'Its models are asked like the others again', danger: true, run: remove },
    ]} />}
  </div>{state.error && <Failed>{state.error}</Failed>}</>
}

export function Formats({ provider, source, dsh, row, can, advanced, onGone }) {
  const { places, tried, off, looks, keeps } = provider.formats
  const [dialog, setDialog] = useState(undefined), [state, run] = useRun(), busy = state.busy !== undefined
  // A button that goes away with what it did leaves the keyboard nowhere.
  const back = () => setTimeout(() => { if (document.activeElement === document.body) onGone() })
  const look = () => run('look', async () => { await source.send('look', { provider: provider.id }); back() })
  // dsh's settings have this where Claude's is the format they name; beside them it is Hookah's own.
  const kept = cacheKept(dsh, row), keep = on => { if (!busy) run('keep', () => kept === undefined ? source.send('keeps', { provider: provider.id, on }) : keepCache(dsh, row, on)) }
  return <section aria-label={`Formats of ${provider.name}`}>
    <div className="hui-pv-formats"><span>Formats<About of="Formats">{HOW}</About></span>
      {can && !looks && <Act kind="quiet" busy={busy} onClick={look}>{state.busy === 'look' ? 'Asking…' : 'Check again'}</Act>}</div>
    {places.map(place => <Format key={place.id} provider={provider} place={place} can={can} source={source} advanced={advanced} back={back} onChange={() => setDialog({ place })} />)}
    {looks && <Row title={off ? 'You removed the other format' : tried ? 'Only one format works' : 'It does not say which formats it has'} hint={tried ? `${tried.why}.${places[0].api === CLAUDE ? '' : ' The thinking of Claude does not show this way.'} Asked ${ago(tried.at)}.` : `Hookah can ask for one word in ${places[0].api === CLAUDE ? "OpenAI's" : "Claude's"}. Less than a cent.`}>{can && <Act busy={busy} onClick={look}>{state.busy === 'look' ? 'Asking…' : tried ? 'Check again' : 'Look for others'}</Act>}</Row>}
    {can && <Button kind="quiet" className="hui-pv-plus" icon={<IconPlusOutlineRegular />} aria-haspopup="dialog" onClick={() => setDialog({})}>Add an address</Button>}
    {places.some(({ api, models }) => api === CLAUDE && models.some(({ id }) => /claude/i.test(id))) && <Row title="Keep Claude's cache for an hour" hint="Instead of 5 minutes. Some providers charge more to write it."><Switch label="Keep Claude's cache for an hour" checked={kept ?? keeps} disabled={!can} onChange={keep} /></Row>}
    {state.error && <Failed>{state.error}</Failed>}
    {dialog && <AddressDialog provider={provider} place={dialog.place} source={source} onClose={() => setDialog(undefined)} />}
  </section>
}
