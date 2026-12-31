// Settings › Hookah Harness › Providers: a line per provider with what is left, its models with their prices, and the
// switches (0158 rows 2, 3, 6; the owner's picks 1A, 2B, 3A and 4).
import { useEffect, useId, useRef, useState } from 'react'
import { IconChevronRightOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Dialog, Failed, Field, Group, Row } from '../../../kit/kit.jsx'
import { about, ago, amount, dollars, from, hoursLine, low, parts, priceLine } from './say.js'

/** The dialogs of a line that are not a model's: no model has such an id. */
const RENAME = '\0name'
/** What the dialog says of each provider that is connected by a request copied from its console, by dsh's id. */
const CONSOLES = {
  'qwen-token-plan-individual': { name: 'Qwen Cloud', page: 'https://home.qwencloud.com/billing/subscription/token-plan-individual', link: "your plan's page in Qwen Cloud", line: 'api.json', placeholder: "curl 'https://cs-data.qwencloud.com/…",
    warn: 'This is your sign-in to Qwen Cloud: with it, one can act in your account. Only its sign-in part is kept, with dsh\'s other keys on the computer dsh runs on, and it is sent to qwencloud.com only. Qwen offers no official way to ask for the quota, so this can stop working.' },
  anthropic: { name: 'the Claude Console', page: 'https://platform.claude.com/settings/billing', link: 'Billing in the Claude Console', line: 'credits', placeholder: "curl 'https://platform.claude.com/api/organizations/…",
    warn: 'This is your sign-in to the Claude Console: with it, one can act in your account, API keys and billing included. Only its sign-in part and your organization\'s id are kept, with dsh\'s other keys on the computer dsh runs on, and they are sent to platform.claude.com only. Anthropic offers no official way to ask for the balance, so this can stop working.' },
}
const CONNECT = 'connect'

/** A button that keeps the keyboard while something runs: a press then does nothing. */
const Act = ({ busy, onClick, ...rest }) => <Button aria-disabled={busy || undefined} onClick={busy ? undefined : onClick} {...rest} />

/** One thing sent at a time: [{ busy, error, done }, send], where send answers true once it is done. */
function useSend(source) {
  const [state, setState] = useState({})
  return [state, async (path, body) => {
    setState({ busy: path })
    try { await source.send(path, body); setState({ done: path }); return true } catch (error) { setState({ error: error.message }); return false }
  }]
}

const Footer = ({ state, idle, busy, disabled, onClose, onSubmit }) => <>
  {state.error && <Failed>{state.error}</Failed>}
  <Act busy={state.busy !== undefined} onClick={onClose}>Cancel</Act>
  <Act kind="main" busy={state.busy !== undefined} disabled={disabled} onClick={onSubmit}>{state.busy === undefined ? idle : busy}</Act>
</>

const text = n => n === undefined ? '' : String(n)
/** An empty field goes as null, for the server half to say what is missing. */
const number = value => value.trim() === '' ? null : Number(value.replace(',', '.'))

function PriceDialog({ provider, model, source, onClose }) {
  const { price, list } = model, start = price ?? list
  const [own, setOwn] = useState(price?.source.kind === 'own' || list === undefined), [state, send] = useSend(source), name = useId()
  const [form, setForm] = useState({ miss: text(start?.miss), hit: text(start?.hit), output: text(start?.output), hours: price?.hoursFrom ? '' : price?.hours ?? '', peakFactor: text(price?.hoursFrom ? 1 : price?.peakFactor ?? 1) })
  const field = (key, label, rest) => <Field label={label} value={form[key]} onChange={value => setForm({ ...form, [key]: value })} {...rest} />
  const save = async () => {
    const numbers = own && { miss: number(form.miss), hit: number(form.hit), output: number(form.output) }
    if (await send('price', { provider: provider.id, model: model.id, ...numbers, hours: form.hours, peakFactor: number(form.peakFactor) })) onClose()
  }
  // An own price takes the hours along where they can be seen and changed; back at the list they are its own again.
  const choose = value => {
    setOwn(value)
    if (list?.hoursFrom && (!value || price?.hoursFrom) && form.hours === (value ? '' : list.hours)) setForm({ ...form, hours: value ? list.hours : '', peakFactor: text(value ? list.peakFactor : 1) })
  }
  const radio = (value, title, hint) => <label className="hui-pv-radio">
    <input type="radio" name={name} checked={own === value} onChange={() => choose(value)} />
    <span>{title}<span className="hui-kit-hint">{hint}</span></span></label>
  return <Dialog title={`Price of ${model.name}`} close="Close" onClose={onClose} footer={<Footer state={state} idle="Save" busy="Saving…" onClose={onClose} onSubmit={save} />}>
    <div role="radiogroup" aria-label="Which price counts">
      {list === undefined ? radio(false, 'No price', 'No list has this model, so what it spends is not counted') : radio(false, 'List price, kept up to date', `${from(list)}: ${priceLine(list)}`)}
      {radio(true, 'My own price', 'Stays as you typed it')}
    </div>
    {own && <div className="hui-pv-three">{[['miss', 'Input'], ['hit', 'Cached'], ['output', 'Output']].map(([key, label]) =>
      <div key={key}><span aria-hidden="true">{label}</span>{field(key, `${label}, dollars per million tokens`, { inputMode: 'decimal' })}</div>)}</div>}
    <div className="hui-pv-hours">
      <span aria-hidden="true">Cheaper or dearer hours, in UTC</span>
      {field('hours', 'Cheaper or dearer hours, in UTC', { placeholder: !own && list?.hours ? 'Kept up to date' : 'None' })}
      <p className="hui-kit-hint">{!own && list?.hours ? `Left empty: ${hoursLine(list)}${list.except ? ', and not on Chinese public holidays' : ''}.` : `For example Mon-Fri 01:00-04:00, 06:00-10:00${list?.except ? '. Typed hours count on holidays too' : ''}`}</p>
    </div>
    {form.hours.trim() !== '' && <Row title="Price in those hours, times">{field('peakFactor', 'Price in those hours, times', { inputMode: 'decimal', className: 'hui-pv-short' })}</Row>}
    <p className="hui-kit-hint">{price === undefined ? 'The first price of a model counts for its earlier calls too.' : 'A new price counts from the next call. Earlier spend stays as it was.'}</p>
  </Dialog>
}

function NameDialog({ provider, source, onClose }) {
  const [name, setName] = useState(provider.name), [state, send] = useSend(source)
  const save = async event => { event?.preventDefault(); if (state.busy === undefined && await send('name', { provider: provider.id, name })) onClose() }
  return <Dialog title={`Rename ${provider.name}`} close="Close" onClose={onClose} footer={<Footer state={state} idle="Save" busy="Saving…" onClose={onClose} onSubmit={save} />}>
    <form onSubmit={save}><Field label="Name" value={name} onChange={setName} placeholder={provider.usual} maxLength={40} data-modal-autofocus="" /></form>
    <p className="hui-kit-hint">Shown here, at the ring in the sidebar and in the model menu. Left empty, it is {provider.usual} again.</p>
  </Dialog>
}

function ConnectDialog({ provider, source, onClose }) {
  const { name, page, link, line, placeholder, warn } = CONSOLES[provider]
  const [request, setRequest] = useState(''), [state, send] = useSend(source)
  const connect = async () => { if (await send('connect', { provider, request })) onClose(true) }
  // Once sent it cannot be taken back, so the dialog stays until there is an answer.
  return <Dialog title={`Connect ${name}`} close="Close" onClose={() => { if (state.busy === undefined) onClose() }}
    footer={<Footer state={state} idle="Connect" busy="Connecting…" disabled={request.trim() === ''} onClose={onClose} onSubmit={connect} />}>
    <ol className="hui-pv-steps">
      <li>Open <a href={page} target="_blank" rel="noopener noreferrer">{link}</a> and sign in.</li>
      <li>Press F12, choose Network, and load the page again.</li>
      <li>Right-click a line named <b>{line}</b> and choose Copy, Copy as cURL.</li>
      <li>Paste it here.</li>
    </ol>
    <Area code rows={4} label="Copied request" placeholder={placeholder} value={request} onChange={setRequest} autoComplete="off" />
    <p className="hui-pv-warn">{warn}</p>
  </Dialog>
}

function Prices({ provider, onEdit }) {
  const cell = (price, key) => <td>{price === undefined ? '–' : dollars(price[key])}</td>
  return <table className="hui-pv-prices">
    <thead><tr><th scope="col">$ per million tokens</th><th scope="col">Input</th><th scope="col">Cached</th><th scope="col">Output</th><td /></tr></thead>
    <tbody>{provider.models.map(model => <tr key={model.id}>
      <th scope="row">{model.name}<span>{from(model.price)}</span>{model.price?.hours && <span>{hoursLine(model.price)}</span>}</th>
      {cell(model.price, 'miss')}{cell(model.price, 'hit')}{cell(model.price, 'output')}
      <td><button type="button" className="hui-pv-edit" aria-haspopup="dialog" aria-label={`Edit the price of ${model.name}`} onClick={() => onEdit(model.id)}>Edit</button></td>
    </tr>)}</tbody>
  </table>
}

function Provider({ provider, source }) {
  const id = useId(), [open, setOpen] = useState(false), [dialog, setDialog] = useState(undefined), [state, send] = useSend(source)
  const { left } = provider, said = amount(left), more = parts(left), line = useRef(null)
  const { connects } = provider, connected = connects && !['not-connected', 'reading'].includes(left.state)
  // The button that was pressed goes away with what it did, so the line takes the keyboard.
  const connect = () => setDialog(CONNECT), closed = done => { setDialog(undefined); if (done) line.current?.focus() }
  const model = provider.models.find(one => one.id === dialog)
  return <li>
    <button ref={line} type="button" className="hui-pv-line" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
      <span className="hui-pv-letter" aria-hidden="true">{provider.name.slice(0, 1).toUpperCase()}</span>
      <span className="hui-pv-name">{provider.name}<span className="hui-kit-hint" data-bad={left.error || left.state === 'signed-out' ? '' : undefined}>{about(provider)}</span></span>
      <span className="hui-pv-left" data-low={low(said?.percent)}>{said?.text}{said?.percent !== undefined && <span className="hui-pv-meter">{said.percent > 0 && <span style={{ width: `${said.percent}%` }} />}</span>}</span>
      <IconChevronRightOutlineRegular aria-hidden="true" />
    </button>
    {open && <div id={id} className="hui-pv-open">
      {more.length > 0 && <p className="hui-kit-hint">{more.join(' · ')}</p>}
      {provider.plan && <p className="hui-kit-hint">A plan has no price per token. Spend is counted at these prices.</p>}
      <Prices provider={provider} onEdit={setDialog} />
      <div className="hui-pv-acts">
        {connects && left.state === 'not-connected' && <Button aria-haspopup="dialog" onClick={connect}>Connect</Button>}
        {connected && (left.state === 'signed-out' || left.error) && <Button aria-haspopup="dialog" onClick={connect}>Sign in again</Button>}
        {(connected ? left.state !== 'signed-out' : provider.id.startsWith('deepseek-')) && <Act busy={state.busy !== undefined} onClick={() => send('refresh', { provider: provider.id })}>{state.busy === 'refresh' ? 'Reading…' : 'Refresh'}</Act>}
        <Button kind="quiet" aria-haspopup="dialog" onClick={() => setDialog(RENAME)}>Rename</Button>
        {connected && <Act kind="quiet" busy={state.busy !== undefined} onClick={async () => { if (await send('disconnect', { provider: provider.id })) line.current?.focus() }}>Disconnect</Act>}
        <span role="status" className="hui-pv-heard">{state.done === 'refresh' && [said?.text, about(provider)].filter(Boolean).join(', ')}</span>
        {state.error && <Failed>{state.error}</Failed>}
      </div>
    </div>}
    {dialog === RENAME && <NameDialog provider={provider} source={source} onClose={() => setDialog(undefined)} />}
    {dialog === CONNECT && <ConnectDialog provider={provider.id} source={source} onClose={closed} />}
    {model && <PriceDialog provider={provider} model={model} source={source} onClose={() => setDialog(undefined)} />}
  </li>
}

export function Settings({ source }) {
  const [state, setState] = useState(source.get()), [sent, send] = useSend(source)
  useEffect(() => { source.load(); return source.watch(setState) }, [])
  if (state === undefined) return <p className="hui-kit-hint" role="status">Reading…</p>
  if (state.error) return <Failed>{state.error}</Failed>
  const { providers, update, menu, listAt, unread } = state
  return <div className="hui-pv">
    {providers.length === 0 ? <p className="hui-kit-hint">dsh lists no provider yet. Add one in Models.</p>
      : <ul className="hui-pv-list">{providers.map(provider => <Provider key={provider.id} provider={provider} source={source} />)}</ul>}
    <Group title="Where it comes from">
      <Row title="Update prices once a day" about="Prices come from models.dev. Hours that cost more or less come from LiteLLM for DeepSeek, from Qwen Cloud's docs for its plan, and Chinese public holidays from holiday-cn. MartLLM and AI Exchange name their own once you add them. Nothing about you is sent."
        hint={[listAt && ago(listAt), unread.length > 0 && `Not read: ${unread.map(({ list, why, at }) => `${list} (${why}; ${at ? `what it said ${ago(at)} counts` : 'nothing known yet'})`).join(', ')}`].filter(Boolean).join(' · ')}>
        <Switch label="Update prices once a day" checked={update} onChange={update => { send('settings', { update }) }} /></Row>
      <Row title="Show what is left in the model menu"><Switch label="Show what is left in the model menu" checked={menu} onChange={menu => { send('settings', { menu }) }} /></Row>
      {sent.error && <Failed>{sent.error}</Failed>}
    </Group>
  </div>
}
