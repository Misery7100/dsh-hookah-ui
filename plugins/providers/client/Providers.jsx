// The tab Providers: a line per provider with what is left and its key, and the switches (0158 rows 2, 3; 0177 row 10).
// All about its models is on the tab Models (0178 row 7).
import { useId, useRef, useState } from 'react'
import { IconChevronRightOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Dialog, Failed, Field, Group, Row } from '../../../kit/kit.jsx'
import { count, money } from './count.js'
import { claudeWays, hidesClaude, keyRefOf, removeProvider, replaceKey, setWay, useClaude as toClaude } from './dsh.js'
import { Act, Footer, useSend } from './form.jsx'
import { useRun } from './run.js'
import { about, ago, amount, low, parts } from './say.js'
import { question } from './source.js'

/** What the dialog says of each provider that is connected by a request copied from its console, by dsh's id. */
const CONSOLES = {
  'qwen-token-plan-individual': { name: 'Qwen Cloud', page: 'https://home.qwencloud.com/billing/subscription/token-plan-individual', link: "your plan's page in Qwen Cloud", line: 'api.json', placeholder: "curl 'https://cs-data.qwencloud.com/…",
    warn: 'This is your sign-in to Qwen Cloud: with it, one can act in your account. Only its sign-in part is kept, with dsh\'s other keys on the computer dsh runs on, and it is sent to qwencloud.com only. Qwen offers no official way to ask for the quota, so this can stop working.' },
  anthropic: { name: 'the Claude Console', page: 'https://platform.claude.com/settings/billing', link: 'Billing in the Claude Console', line: 'credits', placeholder: "curl 'https://platform.claude.com/api/organizations/…",
    warn: 'This is your sign-in to the Claude Console: with it, one can act in your account, API keys and billing included. Only its sign-in part and your organization\'s id are kept, with dsh\'s other keys on the computer dsh runs on, and they are sent to platform.claude.com only. Anthropic offers no official way to ask for the balance, so this can stop working.' },
}
/** The dialogs of a line. */
const CONNECT = 'connect', KEY = 'key', REMOVE = 'remove', RENAME = 'rename'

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

function KeyDialog({ name, row: given, dsh, source, onClose }) {
  // The row as it was when this was opened: what is done here can take it off the page before the dialog is shut.
  const [row] = useState(given), [key, setKey] = useState(''), [state, run] = useRun(), typed = key.trim()
  const save = async event => { event?.preventDefault(); if (typed !== '' && state.busy === undefined && await run('key', async () => { await replaceKey(dsh, row, typed); await source.load() })) onClose() }
  return <Dialog title={`Key for ${name}`} close="Close" onClose={onClose} footer={<Footer state={state} idle="Save" busy="Saving…" disabled={typed === ''} onClose={onClose} onSubmit={save} />}>
    <form onSubmit={save}><Field label="New key" type="password" value={key} onChange={setKey} autoComplete="off" data-modal-autofocus="" /></form>
    <p className="hui-kit-hint">It takes the place of the one dsh keeps now, which cannot be brought back from here.</p>
  </Dialog>
}

function RemoveDialog({ name, row: given, dsh, source, onClose }) {
  const [row] = useState(given), [state, run] = useRun()
  const remove = async () => { if (await run('remove', async () => { await removeProvider(dsh, row); await source.load(); await source.facts.load() })) onClose() }
  return <Dialog title={`Remove ${name}?`} close="Close" onClose={onClose} footer={<>
    {state.error && <Failed>{state.error}</Failed>}<Act busy={state.busy !== undefined} onClick={onClose}>Cancel</Act>
    <Act kind="main" danger busy={state.busy !== undefined} onClick={remove}>{state.busy ? 'Removing…' : 'Remove'}</Act></>}>
    <p>Its models leave the model menu{row.apiKeyEnv === keyRefOf(row.entry.provider) ? ', and dsh forgets its key' : ''}. A session that uses one of them needs another model to go on.</p>
  </Dialog>
}

/** Which of a market's sellers the key allows, in words; nothing where the provider does not name them. */
function allows(facts, id) {
  const named = facts.models.flatMap(({ sellers }) => sellers).filter(({ provider, market }) => provider === id && market), all = new Set(named.map(({ name }) => name)), shut = new Set(named.filter(({ forbidden }) => forbidden).map(({ name }) => name))
  return all.size === 0 ? undefined : shut.size === 0 ? 'Allows every seller' : `Allows ${all.size - shut.size} of ${all.size} sellers`
}

/** Two settings dsh has for calls in Claude's style and shows nowhere. */
function ClaudeWays({ dsh, row }) {
  const ways = claudeWays(dsh, row), [state, run] = useRun(), turn = way => on => { if (state.busy === undefined) run(way, () => setWay(dsh, row, way, on)) }
  const change = () => run('style', async () => {
    const { why, ...at } = await question('claude', { provider: row.entry.provider })
    if (why) throw new Error(why)
    await toClaude(dsh, row, at)
  })
  if (hidesClaude(dsh, row)) return <><Row title="Claude is asked in OpenAI's format" hint="Its thinking and its cached tokens do not show this way. Hookah first asks for one word in Claude's own format, and changes it only if that works.">
    <Act busy={state.busy !== undefined} onClick={change}>{state.busy ? 'Asking…' : "Use Claude's format"}</Act></Row>{state.error && <Failed>{state.error}</Failed>}</>
  return ways && <>
    <Row title="Send the thinking level" about="Without it dsh sends a number of tokens to think with, which these models no longer take. Claude 4.5 and older take only that." hint="Claude 4.6 and later need it: the level you choose counts, and you can read a summary of the thinking."><Switch label="Send the thinking level" checked={ways.thinks} onChange={turn('thinks')} /></Row>
    <Row title="Keep the cache for an hour" hint="Instead of 5 minutes. Helps when you pause between messages. Some providers charge more to write it."><Switch label="Keep the cache for an hour" checked={ways.keeps} onChange={turn('keeps')} /></Row>
    {state.error && <Failed>{state.error}</Failed>}
  </>
}

function Provider({ provider, source, dsh, row, facts, can, advanced, onShow }) {
  const id = useId(), [open, setOpen] = useState(false), [dialog, setDialog] = useState(undefined), [state, send] = useSend(source)
  const { left } = provider, said = amount(left), more = parts(left), line = useRef(null)
  const { connects } = provider, connected = connects && !['not-connected', 'reading'].includes(left.state)
  // The button that was pressed goes away with what it did, so the line takes the keyboard.
  const connect = () => setDialog(CONNECT), closed = done => { setDialog(undefined); if (done) line.current?.focus() }
  const keyed = row?.credential?.configured === true
  const paid = facts.paid?.[provider.id], blank = !provider.plan && provider.models.length > 0 && provider.models.every(one => one.price === undefined)
  const line2 = [about(provider), provider.models.length > 0 && count(provider.models.length, 'model')].filter(Boolean).join(' · ')
  return <li>
    <button ref={line} type="button" className="hui-pv-line" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
      <span className="hui-pv-name">{provider.name}<span className="hui-kit-hint" data-bad={blank || left.error || left.state === 'signed-out' ? '' : undefined}>{blank ? 'No prices known, so lanes leave it out. Set them under Models' : line2}</span></span>
      <span className="hui-pv-left" data-low={low(said?.percent)}>{said?.text}{said?.percent !== undefined && <span className="hui-pv-meter">{said.percent > 0 && <span style={{ width: `${said.percent}%` }} />}</span>}</span>
      <IconChevronRightOutlineRegular aria-hidden="true" />
    </button>
    {open && <div id={id} className="hui-pv-open">
      {more.length > 0 && <p className="hui-kit-hint">{more.join(' · ')}</p>}
      {provider.models.length > 0 && <Row title="Models" hint={provider.plan ? `${provider.models.length} in the plan. Spend is counted at their prices.` : count(provider.models.length, 'model')}><Button aria-label={`Show the models of ${provider.name}`} onClick={() => onShow(provider.id)}>Show</Button></Row>}
      {row && row.entry.provider !== 'deepseek-account' && <Row title="Key" hint={[keyed ? 'Kept by dsh' : 'None yet', allows(facts, provider.id)].filter(Boolean).join('. ')}>
        {can && row.credential?.writable !== false && <Button aria-haspopup="dialog" onClick={() => setDialog(KEY)}>{keyed ? 'Replace…' : 'Add…'}</Button>}</Row>}
      {can && row && <ClaudeWays dsh={dsh} row={row} />}
      {paid > 0 && <Row title="What you paid in 7 days" hint="Counted from its calls, at today's prices"><span className="hui-pv-said">{money(paid)}</span></Row>}
      <div className="hui-pv-acts">
        {connects && left.state === 'not-connected' && <Button aria-haspopup="dialog" onClick={connect}>Connect</Button>}
        {connected && (left.state === 'signed-out' || left.error) && <Button aria-haspopup="dialog" onClick={connect}>Sign in again</Button>}
        {(connected ? left.state !== 'signed-out' : provider.id.startsWith('deepseek-')) && <Act busy={state.busy !== undefined} onClick={() => send('refresh', { provider: provider.id })}>{state.busy === 'refresh' ? 'Reading…' : 'Refresh'}</Act>}
        {!provider.silent && <Button kind="quiet" aria-haspopup="dialog" onClick={() => setDialog(RENAME)}>Rename</Button>}
        {connected && <Act kind="quiet" busy={state.busy !== undefined} onClick={async () => { if (await send('disconnect', { provider: provider.id })) line.current?.focus() }}>Disconnect</Act>}
        {row && <Button kind="quiet" onClick={advanced}>Advanced</Button>}
        {can && row?.removable && <Button kind="quiet" danger aria-haspopup="dialog" onClick={() => setDialog(REMOVE)}>Remove</Button>}
        <span role="status" className="hui-pv-heard">{state.done === 'refresh' && [said?.text, about(provider)].filter(Boolean).join(', ')}</span>
        {state.error && <Failed>{state.error}</Failed>}
      </div>
    </div>}
    {dialog === RENAME && <NameDialog provider={provider} source={source} onClose={() => setDialog(undefined)} />}
    {dialog === KEY && <KeyDialog name={provider.name} row={row} dsh={dsh} source={source} onClose={() => setDialog(undefined)} />}
    {dialog === REMOVE && <RemoveDialog name={provider.name} row={row} dsh={dsh} source={source} onClose={() => setDialog(undefined)} />}
    {dialog === CONNECT && <ConnectDialog provider={provider.id} source={source} onClose={closed} />}
  </li>
}

/** The providers that are set up and give no model now, such as one without a key: dsh's list of models does not have them. */
const silent = (rows, providers) => (rows?.rows ?? []).filter(({ configured, entry }) => configured && entry.settingsPath.length > 0 && !providers.some(({ id }) => id === entry.provider))
  .map(({ entry, credential }) => ({ id: entry.provider, name: entry.displayName, usual: entry.displayName, plan: false, silent: true, models: [], left: { state: 'ready', error: entry.error ?? (credential?.configured ? 'it gives no model now' : 'it has no key') } }))

export function Providers({ source, dsh, rows, state, facts, can, advanced, onShow }) {
  const [sent, send] = useSend(source), { providers, update, menu, listAt, unread } = state, all = [...providers, ...silent(rows, providers)]
  return <>
    {all.length === 0 ? <p className="hui-kit-hint">You have no provider yet. Add one.</p>
      : <ul className="hui-pv-list">{all.map(provider => <Provider key={provider.id} provider={provider} source={source} dsh={dsh} facts={facts} can={can} advanced={advanced} onShow={onShow} row={rows?.rows.find(({ entry }) => entry.provider === provider.id)} />)}</ul>}
    <Group title="Where it comes from">
      <Row title="Update prices once a day" about="Prices and what a model is come from models.dev, its scores by Artificial Analysis from OpenRouter. Hours that cost more or less come from LiteLLM for DeepSeek, from Qwen Cloud's docs for its plan, and Chinese public holidays from holiday-cn. MartLLM, Wokey, AI Exchange, unused.market and ICE name their own once you add them, and the European Central Bank's rate, from frankfurter.dev, turns ICE's yuan into dollars. Nothing about you is sent."
        hint={[listAt && ago(listAt), unread.length > 0 && `Not read: ${unread.map(({ list, why, at }) => `${list} (${why}; ${at ? `what it said ${ago(at)} counts` : 'nothing known yet'})`).join(', ')}`].filter(Boolean).join(' · ')}>
        <Switch label="Update prices once a day" checked={update} onChange={update => { send('settings', { update }) }} /></Row>
      <Row title="Show what is left in the model menu"><Switch label="Show what is left in the model menu" checked={menu} onChange={menu => { send('settings', { menu }) }} /></Row>
      {sent.error && <Failed>{sent.error}</Failed>}
    </Group>
  </>
}
