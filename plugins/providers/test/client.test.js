/** The browser half: what it says about providers and prices, the model menu's style, and the page with its dialogs. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hookRuntime, loadClient, nodes, settle, textOf } from '../../projects/test/helpers.js'
import { about, ago, amount, dollars, from, hoursLine, low, menuCss, menuText, parts } from '../client/say.js'
import { openSource } from '../client/source.js'

const NOW = Date.UTC(2026, 11, 27, 12), RESETS = Date.UTC(2027, 0, 12, 12)
const usd = { state: 'ready', at: NOW - 120_000, wallets: [{ currency: 'USD', paid: 12.5, bonus: 2.32 }] }
const plan = { state: 'ready', at: NOW, windows: [{ name: 'Month', left: 27, resetsAt: RESETS }, { name: '5 hours', left: 80 }] }

test('hours that cost less are said as a discount, a lowered list price as such (0158 row 16)', () => {
  assert.equal(hoursLine({ hours: '14:00-00:00', peakFactor: 0.4, hoursFrom: 'Qwen Cloud' }), '60% off 14:00–00:00 UTC (Qwen Cloud)')
  assert.equal(from({ source: { kind: 'seller', name: 'Alibaba', less: 50 } }), 'Alibaba list less 50%')
})

test('a plan is amber at 15 percent left, red at 5 (0158 row 15)', () => {
  assert.deepEqual([undefined, 100, 16, 15, 6, 5, 0].map(low), [undefined, undefined, undefined, 'amber', 'amber', 'red', 'red'])
})

test('what is left, in words: money by currency, a plan by its tightest window (0158 rows 2, 3)', () => {
  assert.deepEqual([amount(usd), amount(plan), amount({ state: 'unknown' })], [{ text: '$14.82' }, { text: '27% left', percent: 27 }, undefined])
  assert.deepEqual(amount({ wallets: [{ currency: 'USD', paid: 1, bonus: 0 }, { currency: 'CNY', paid: 2, bonus: 0 }] }).text, '$1.00 + ¥2.00')
  assert.deepEqual([menuText(usd), menuText(plan), menuText({ state: 'signed-out' })], ['$14.82 left', '27% left, until 12 Jan', undefined])
  const old = { ...plan, at: Date.now() - 3 * 3600_000, error: 'no line' }
  assert.deepEqual([menuText(old), menuText({ state: 'ready', wallets: [] }), menuText({ state: 'ready', windows: [{ name: 'Week', left: 5, resetsAt: Date.now() - 1000 }] })], ['27% left, 3 h ago', 'Nothing left', '5% left'])
  assert.deepEqual([about({ id: 'deepseek-account', left: usd }, NOW), about({ id: 'qwen-token-plan-individual', left: plan }, NOW), about({ id: 'x', left: { state: 'unknown' } })],
    ['dsh account · 2 min ago', 'Connected, until 12 Jan · just now', 'Cannot tell what is left'])
  assert.equal(about({ id: 'deepseek-official', left: { ...usd, error: 'no line' } }, NOW), 'Not read again: no line · 2 min ago')
  assert.deepEqual([parts(usd), parts(plan)], [['$12.50 paid', '$2.32 bonus'], ['Month: 27% left, until 12 Jan', '5 hours: 80% left']])
  assert.match(menuText({ state: 'ready', windows: [{ name: '5 hours', left: 3, resetsAt: Date.now() + 3600_000 }] }), /^3% left, until \d\d:\d\d$/)
  assert.deepEqual([ago(NOW - 3 * 3600_000, NOW), ago(NOW - 72 * 3600_000, NOW)], ['3 h ago', '3 days ago'])
})

test('prices, in words: a tiny one is told from none (0158 row 4)', () => {
  assert.deepEqual([0, 0.0028, 0.071, 0.125, 0.15, 4.24, 15].map(dollars), ['0', '0.0028', '0.071', '0.125', '0.15', '4.24', '15.00'])
  assert.deepEqual([undefined, { source: { kind: 'own' } }, { source: { kind: 'seller', name: 'Alibaba', cached: 'others' } }, { source: { kind: 'median', count: 102 } }].map(from), ['no price known', 'your price', 'Alibaba list, cached price of others', 'middle of 102 sellers'])
})

test('the model menu: a style per provider with a number, none when switched off (0158 row 3)', () => {
  const providers = [{ id: 'deepseek-account', left: usd }, { id: 'odd\\u"]{}', left: { ...usd, wallets: [{ currency: '\\u"}', paid: 1, bonus: 0 }] } }, { id: 'none', left: { state: 'unknown' } }]
  const css = menuCss({ menu: true, providers })
  assert.ok(css.includes('[data-menu-group]:has([data-provider-id="deepseek-account"]) > [data-menu-group-heading]::after { content: "$14.82 left" }'))
  assert.ok(css.includes('[data-provider-id="odd\\5c u\\22 \\5d \\7b \\7d "]') && css.includes('content: "1.00 \\5c u\\22 \\7d  left"') && !css.includes('"none"'))
  assert.deepEqual([menuCss({ menu: false, providers }), menuCss(), menuCss({ error: 'x' })], ['', '', ''])
})

/** A page that can be hidden, and a server half that answers from `answers`. */
function web(answers) {
  const asked = [], before = globalThis.fetch, listeners = {}
  globalThis.fetch = async (url, init) => { asked.push([url.replace('/hookah/providers/', ''), init.body && JSON.parse(init.body)]); const [status, body] = await answers(asked.at(-1)); return Response.json(body, { status }) }
  return { asked, page: { hidden: false, addEventListener: (name, fn) => { listeners[name] = fn }, removeEventListener: () => {} }, show: () => listeners.visibilitychange(), stop: () => { globalThis.fetch = before } }
}

test('the source asks only while the page is seen, and a guest is not asked for again (0158 rows 9, 10)', async () => {
  let status = 200
  const w = web(() => [status, { providers: [], busy: false }])
  w.page.hidden = true
  const source = openSource(w.page)
  await settle()
  assert.equal(w.asked.length, 0)
  w.page.hidden = false
  w.show()
  await settle(); await settle()
  assert.deepEqual([w.asked.length, source.get().providers], [1, []])
  await assert.rejects((status = 400, source.send('price', {})), /HTTP 400/)
  assert.deepEqual(source.get().providers, [], 'a refusal changes nothing')
  status = 403
  await source.load()
  w.show()
  await settle()
  assert.equal(w.asked.length, 3, 'a guest is not asked for again')
  source.stop(); w.stop()
})

test('the source: what was sent has the last word over a poll beside it, and a refusal keeps the asking going (0158 row 9)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const turns = async () => { for (let i = 0; i < 30; i++) await Promise.resolve() }
  const held = [], w = web(([path]) => new Promise((answer) => { held.push([path, (n, status = 200) => answer([status, { n, busy: false }])]) }))
  const source = openSource(w.page), answer = async (path, ...what) => { await turns(); held.splice(held.findIndex(([one]) => one === path), 1)[0][1](...what); await new Promise(setImmediate); await turns() }
  const sent = source.send('connect', {})
  w.show()
  await answer('state', 1)
  assert.equal(source.get(), undefined, 'asked before it was sent')
  await answer('connect', 2)
  await sent
  assert.equal(source.get().n, 2)
  t.mock.timers.tick(5 * 60_000)
  const refused = assert.rejects(source.send('price', {}), /HTTP 400/)
  await answer('state', 3)
  await answer('price', 0, 400)
  await refused
  t.mock.timers.tick(1500)
  await answer('state', 4)
  assert.equal(source.get().n, 4)
  source.stop()
  t.mock.timers.tick(5 * 60_000)
  await turns()
  assert.equal(held.length, 0, 'stopped: no more questions')
  w.stop()
})

const price = (miss, source, rest) => ({ miss, hit: miss / 10, output: miss * 4, hours: '', peakFactor: 1, source, ...rest })
const listed = price(1.413, { kind: 'seller', name: 'Alibaba' })
const STATE = { update: true, menu: true, listAt: Date.now(), unread: [{ list: 'LiteLLM', why: 'LiteLLM answered 500', at: Date.now() - 3 * 86400_000 }], busy: false, providers: [
  { id: 'deepseek-account', name: 'DeepSeek', plan: false, left: { ...usd, at: Date.now() }, models: [{ id: 'flash', name: 'Flash', price: price(0.15, { kind: 'own' }), list: price(0.2, { kind: 'provider', name: 'DeepSeek' }) }] },
  { id: 'qwen-token-plan-individual', name: 'Qwen Token Plan', plan: true, left: { state: 'not-connected' }, models: [{ id: 'max', name: 'Max', price: listed, list: listed }] },
  { id: 'gw', name: 'My gateway', plan: false, left: { state: 'unknown' }, models: [{ id: 'mine', name: 'Mine' }] }] }

test('the page: a line per provider, each opened on its own, prices edited and Qwen Cloud connected in dialogs (0158 rows 2, 6)', async () => {
  globalThis.document = { hidden: true, addEventListener: () => {}, removeEventListener: () => {}, querySelectorAll: () => [], createElement: () => ({ dataset: {}, remove() {} }), head: { appendChild() {} } }
  const sent = [], runtime = hookRuntime(), { api } = loadClient(runtime.React, [], new URL('../lib/client.js', import.meta.url))
  let refuse, now = STATE, tell
  const source = { get: () => now, watch: (listener) => { tell = listener; return () => {} }, load: () => {}, send: async (...what) => { sent.push(what); if (refuse) throw new Error(refuse) } }
  let page
  api.apply({ effect: (fn) => fn(), slots: { inject: (name, fn) => { assert.equal(name, 'hookah.settings.module'); fn() }, register: (_at, Component) => { page = Component } } })
  let tree
  const render = () => { tree = runtime.render(page, { source }) }
  const all = (role, name) => nodes(tree).filter((n) => (n.type === role || n.props.role === role) && `${n.props['aria-label'] ?? ''} ${textOf(n)}`.includes(name))
  const press = async (name) => { all('button', name).at(-1).props.onClick(); await settle(); render() }
  const type = (label, value) => { nodes(tree).find((n) => ['input', 'textarea'].includes(n.type) && n.props['aria-label']?.startsWith(label)).props.onChange({ target: { value } }); render() }
  const lines = () => nodes(tree).filter((n) => n.props['aria-expanded'] !== undefined).map((n) => n.props['aria-expanded'])
  render(); render()
  assert.deepEqual(lines(), [false, false, false])
  assert.ok(textOf(tree).includes('$14.82'))
  await press('DeepSeek')
  await press('Qwen Token Plan')
  assert.deepEqual(lines(), [true, true, false])
  await press('DeepSeek')
  assert.deepEqual(lines(), [false, true, false])
  assert.ok(textOf(tree).includes('Alibaba list') && textOf(tree).includes('A plan has no price per token'))

  // An own price: the fields start from the one that counts; the list again sends no numbers.
  await press('Edit the price of Max')
  nodes(tree).filter((n) => n.props.type === 'radio')[1].props.onChange()
  render()
  type('Input', '1,20')
  type('Cheaper', '00:00-08:00')
  type('Price in those hours', '0.5')
  refuse = 'Hours look like this'
  await press('Save')
  assert.deepEqual(sent.pop(), ['price', { provider: 'qwen-token-plan-individual', model: 'max', miss: 1.2, hit: 1.413 / 10, output: 1.413 * 4, hours: '00:00-08:00', peakFactor: 0.5 }])
  assert.ok(all('alert', 'Hours look like this').length === 1 && all('dialog', 'Price of Max').length === 1, 'a refusal keeps the dialog')
  refuse = undefined
  await press('Save')
  sent.pop()
  assert.equal(all('dialog', '').length, 0)

  await press('Connect')
  assert.equal(all('button', 'Connect').at(-1).props.disabled, true)
  type('Copied request', 'curl x')
  await press('Connect')
  assert.deepEqual([sent.pop(), all('dialog', '').length], [['connect', { request: 'curl x' }], 0])

  // Hours kept up to date are said under the field and never saved as typed ones.
  const auto = { hours: 'Mon-Fri 01:00-04:00', peakFactor: 2, except: ['2027-01-01'], hoursFrom: 'Qwen Cloud' }, timed = price(1, { kind: 'seller', name: 'Alibaba' }, auto)
  now = { ...STATE, providers: STATE.providers.map((one, i) => i === 1 ? { ...one, models: [{ id: 'max', name: 'Max', price: timed, list: timed }] } : one) }
  tell(now); render()
  assert.ok(textOf(tree).includes('×2 Mon–Fri 01:00–04:00 UTC (Qwen Cloud)') && textOf(tree).includes('just now · Not read: LiteLLM (LiteLLM answered 500; what it said 3 days ago counts)'))
  assert.ok(all('tooltip', 'Nothing about you is sent').length === 1 && all('button', 'About: Update prices once a day').length === 1)
  await press('Edit the price of Max')
  assert.ok(textOf(tree).includes(`Left empty: ${hoursLine(timed)}, and not on Chinese public holidays.`))
  await press('Save')
  assert.deepEqual(sent.pop(), ['price', { provider: 'qwen-token-plan-individual', model: 'max', hours: '', peakFactor: 1 }])
  await press('Edit the price of Max')
  const choose = (at) => { nodes(tree).filter((n) => n.props.type === 'radio')[at].props.onChange(); render() }
  choose(1); choose(0); choose(1)
  await press('Save')
  assert.deepEqual(sent.pop(), ['price', { provider: 'qwen-token-plan-individual', model: 'max', miss: 1, hit: 0.1, output: 4, hours: 'Mon-Fri 01:00-04:00', peakFactor: 2 }], 'an own price takes the hours along')
  now = STATE; tell(now); render()

  await press('My gateway')
  await press('Edit the price of Mine')
  assert.ok(textOf(tree).includes('The first price of a model counts for its earlier calls too'))
  nodes(tree).filter((n) => n.props.type === 'radio')[0].props.onChange()
  render()
  await press('Save')
  assert.deepEqual(sent.pop(), ['price', { provider: 'gw', model: 'mine', hours: '', peakFactor: 1 }], 'no price at all')
  all('switch', 'Show what is left')[0].props.onClick()
  assert.deepEqual(sent, [['settings', { menu: false }]])

  // The buttons each state of a line has.
  const buttons = async (at, left) => {
    now = { ...STATE, providers: STATE.providers.map((one, i) => i === at ? { ...one, left } : one) }
    tell(now); render()
    for (const [i, { name }] of STATE.providers.entries()) if (lines()[i] !== (i === at)) await press(name)
    return ['Connect', 'Sign in again', 'Refresh', 'Disconnect'].filter((name) => all('button', name).some((n) => textOf(n).trim() === name))
  }
  assert.deepEqual(await buttons(1, { state: 'reading' }), [])
  assert.deepEqual(await buttons(1, { state: 'not-connected', error: 'x' }), ['Connect'])
  assert.deepEqual(await buttons(1, { state: 'signed-out' }), ['Sign in again', 'Disconnect'])
  assert.deepEqual(await buttons(1, { ...plan, error: 'x' }), ['Sign in again', 'Refresh', 'Disconnect'])
  assert.deepEqual(await buttons(1, plan), ['Refresh', 'Disconnect'])
  assert.deepEqual(await buttons(0, { state: 'unknown' }), ['Refresh'])
  assert.deepEqual(await buttons(2, { state: 'unknown' }), [])
})
