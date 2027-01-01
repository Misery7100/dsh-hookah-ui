/** The page Models: its numbers in words, what it writes into dsh's settings, and adding a provider from start to end (spec 0177). */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hookRuntime, loadClient, nodes, settle, textOf } from '../../projects/test/helpers.js'
import { contextText, costLines, costText, levelsOf, money, picked, sellerLine, speedLines, speedText } from '../client/count.js'
import { addAddress, addKnown, addModels, asksLevels, askAddress, dshModels, idFor, isNew, keyIsAll, keyRefOf, removeProvider, replaceKey, setLevels, takesModels } from '../client/dsh.js'

const MIX = { fresh: 2, cached: 97, out: 1, step: 400, calls: 300, own: true }
const kinds = (one) => Object.fromEntries(['chats', 'coordinator', 'threads', 'reviews', 'small'].map((kind) => [kind, one]))
const seller = (key, one, rest) => ({ key, provider: 'gw', model: 'flash', name: key, used: true, price: { miss: 1, hit: 0.1, output: 4, source: { kind: 'provider', name: 'x' } }, kinds: kinds(one), ...rest })
const quick = seller('quick', { steps: 30, cost: 15.7, rate: 200, wait: 800, step: 2800 }), slow = seller('slow', { steps: 0, cost: 2, rate: 50, wait: 1000, step: 9000, guess: true }, { market: 'AI Exchange', said: true })
const FLASH = { id: 'deepseek/flash', name: 'Flash', context: 1e6, efforts: ['off', 'high'], sellers: [quick, slow], lanes: kinds({ fast: 'quick', cheap: 'slow' }) }

test('cost and speed in words, and how each was made (0177 rows 5, 6)', () => {
  assert.deepEqual([0, 0.004, 1.5, 136.4].map(money), ['$0.00', '<$0.01', '$1.50', '$136'])
  assert.deepEqual([costText(quick, 'threads'), costText({ ...quick, plan: true }, 'threads'), costText(seller('a', { steps: 0 }), 'threads')], ['$15.70', 'In plan', '–'])
  assert.equal(costText({ ...quick, price: { source: { kind: 'median', count: 3 } } }, 'threads'), '≈ $15.70', 'somebody else\'s price is a guess')
  assert.deepEqual([speedText(quick, 'threads'), speedText(slow, 'threads'), speedText(seller('a', { steps: 0 }), 'threads')], ['200 tok/s · 2.8 s', '≈ 50 tok/s · 9.0 s', 'Speed not known'])
  assert.equal(picked(FLASH, 'threads', 'cheap'), slow)

  const plain = costLines(quick, 'threads', MIX)
  assert.deepEqual(plain.lines, [['New input', '2.00M × $1.00', '$2.00'], ['Cached input', '97.0M × $0.10', '$9.70'], ['Output', '1.00M × $4.00', '$4.00'], ['Together', '', '$15.70']])
  assert.ok(plain.notes[0].includes('300 calls'))
  // What is not reused counts as new input, on a line of its own; dearer hours too.
  const lossy = costLines(seller('l', { cost: 2 * (2 + 7.9 + 8.91 + 4), reuse: 0.9 }), 'threads', MIX)
  assert.deepEqual(lossy.lines.map(([what, , sum]) => [what, sum]), [['New input', '$2.00'], ['Lost from the cache', '$7.90'], ['Cached input', '$8.91'], ['Output', '$4.00'], ['The price at this hour', ''], ['Together', '$45.62']])
  assert.deepEqual(speedLines(quick, 'threads', MIX).lines, [['Until the first token', '', '0.8 s'], ['Writing', '400 tokens at 200 a second', '2.0 s'], ['Together', '', '2.8 s']])
  assert.match(speedLines(slow, 'threads', MIX).notes[0], /too few steps/)

  assert.deepEqual(sellerLine({ ...slow, price: { miss: 0.06, hit: 0, output: 0.22 } }), { text: 'AI Exchange · $0.06 · free · $0.22' })
  assert.deepEqual([sellerLine({ forbidden: true }).bad, sellerLine({}).bad, sellerLine({ plan: true }).text], [true, true, 'A plan'])
  assert.deepEqual(levelsOf({ efforts: ['off', 'high', 'max'], sellers: [{ name: 'a', used: true, efforts: ['off', 'high'] }, { name: 'b', used: true }] }), { text: 'Off, High, Max', lack: 'a has no Max.' })
  assert.equal(levelsOf({ sellers: [{ name: 'a', used: true }] }), undefined)
  assert.deepEqual([contextText(1e6), contextText(131072), contextText()], ['1M tokens of context', '131K tokens of context', undefined])
})

/** dsh's store and writers over a plain object of settings. */
function dshStub(settings, { refuse = {}, discover = () => ({ kind: 'refused', message: 'no' }) } = {}) {
  const calls = [], keys = new Map(), at = (value, path) => path.reduce((one, step) => one?.[step], value)
  const entries = { gw: 'My gateway', anthropic: 'Anthropic' }, listeners = new Set()
  const snapshot = () => ({
    status: 'ready', writable: true, namespaces: new Map([['llm-pi-ai', { ns: 'llm-pi-ai', revision: 7, value: settings, user: settings }]]),
    rows: Object.entries({ ...entries, ...Object.fromEntries(Object.entries(settings.providers).map(([id, { displayName }]) => [id, displayName ?? entries[id]])) }).map(([provider, displayName]) => {
      const profile = settings.providers[provider], ref = profile?.apiKeyEnv
      return { entry: { provider, displayName, settingsNs: 'llm-pi-ai', settingsPath: ['providers', provider], active: true }, adapterNs: 'llm-pi-ai', configured: profile !== undefined, removable: profile !== undefined, apiKeyEnv: ref, credential: ref && { configured: keys.has(ref), writable: true, masked: '••••7f3a' } }
    }),
  })
  let now = snapshot()
  return {
    calls, keys, settings,
    controller: { store: { getSnapshot: () => now, subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn) } }, load: async () => { now = snapshot(); for (const fn of listeners) fn() } },
    schema: { getPath: at },
    operations: {
      storeCredential: async (ref, value) => { calls.push(['key', ref]); if (refuse.key) return refuse.key; keys.set(ref, value) },
      removeCredential: async (ref) => { calls.push(['no key', ref]); keys.delete(ref) },
      writeSettings: async (ns, ops, revision) => {
        calls.push(['write', ns, revision, ...ops])
        if (refuse.write) return refuse.write
        for (const { op, path, value } of ops) { const parent = path.slice(0, -1).reduce((one, step) => one[step] ??= {}, settings); if (op === 'set') parent[path.at(-1)] = value; else delete parent[path.at(-1)] }
        return { kind: 'written', view: {} }
      },
      discoverModels: async (ns, request) => { calls.push(['ask', request.api ?? request.provider, request.baseURL]); return discover(request) },
    },
  }
}
const rowOf = (dsh, id) => dsh.controller.store.getSnapshot().rows.find(({ entry }) => entry.provider === id)

test('a provider, its key and its models are written as dsh\'s own page writes them (0177 row 4)', async () => {
  const dsh = dshStub({ providers: { gw: { baseURL: 'https://gw.example/v1', api: 'openai-completions', models: [{ id: 'a', name: 'A' }] } } })
  assert.deepEqual([idFor('Example AI', []), idFor('Example AI', ['example-ai']), idFor('7 Seas', []), idFor('例', [])], ['example-ai', 'example-ai-2', 'p-7-seas', 'provider'])
  assert.equal(keyRefOf('example-ai'), 'EXAMPLE_AI_API_KEY')

  await addAddress(dsh, { id: 'new', name: 'New', api: 'openai-completions', baseURL: 'https://new.example', key: 'made-up', models: [{ id: 'm' }] })
  assert.deepEqual(dsh.settings.providers.new, { displayName: 'New', apiKeyEnv: 'NEW_API_KEY', api: 'openai-completions', baseURL: 'https://new.example', models: [{ id: 'm' }] })
  assert.ok(!JSON.stringify(dsh.calls).includes('made-up') && dsh.keys.get('NEW_API_KEY') === 'made-up', 'the key goes to the key store and nowhere else')

  await addKnown(dsh, rowOf(dsh, 'anthropic'), 'k', ['one'])
  assert.deepEqual(dsh.settings.providers.anthropic, { apiKeyEnv: 'ANTHROPIC_API_KEY', models: [{ id: 'one' }] })
  assert.deepEqual([takesModels(dsh, rowOf(dsh, 'gw')), takesModels(dsh, { ...rowOf(dsh, 'gw'), adapterNs: 'other' })], [true, false])
  await addModels(dsh, rowOf(dsh, 'gw'), [{ id: 'a', name: 'other' }, { id: 'b' }])
  assert.deepEqual(dsh.settings.providers.gw.models, [{ id: 'a', name: 'A' }, { id: 'b' }], 'a model that is there keeps what it has')
  await setLevels(dsh, rowOf(dsh, 'gw'), 'b', { off: null, high: 'high' })
  assert.deepEqual(dsh.settings.providers.gw.models[1], { id: 'b', reasoningEfforts: { off: null, high: 'high' } })
  await replaceKey(dsh, rowOf(dsh, 'gw'), 'k2')
  assert.equal(dsh.settings.providers.gw.apiKeyEnv, 'GW_API_KEY')
  assert.deepEqual(['gw', 'anthropic', 'new'].map((id) => asksLevels(dsh, rowOf(dsh, id))), [true, false, true], 'only at an address of its own')
  await removeProvider(dsh, rowOf(dsh, 'gw'))
  assert.deepEqual([dsh.settings.providers.gw, dsh.keys.has('GW_API_KEY')], [undefined, false])
  // A key under another name may serve others, so it stays.
  dsh.settings.providers.gw = { apiKeyEnv: 'SHARED' }; dsh.keys.set('SHARED', 'x')
  await dsh.controller.load()
  await removeProvider(dsh, rowOf(dsh, 'gw'))
  assert.ok(dsh.keys.has('SHARED'))
})

test('after a refused key the next try writes what is wanted then; a conflict says so', async () => {
  const refuse = { key: 'locked' }, dsh = dshStub({ providers: {} }, { refuse }), one = { id: 'new', name: 'New', api: 'x', baseURL: 'https://new.example', key: 'k', models: [] }
  await assert.rejects(addAddress(dsh, one), /key was not kept: locked/)
  refuse.key = undefined
  await addAddress(dsh, { ...one, models: [{ id: 'm' }] })
  assert.deepEqual(dsh.settings.providers.new.models, [{ id: 'm' }])
  refuse.write = { kind: 'conflict', message: 'x' }
  await assert.rejects(addAddress(dsh, { ...one, id: 'b' }), /somewhere else/)
})

test('an address is asked in each style until one answers; otherwise the first one\'s words count', async () => {
  const dsh = dshStub({ providers: {} }, { discover: ({ api }) => api === 'anthropic-messages' ? { kind: 'found', models: [{ id: 'm' }] } : { kind: 'refused', message: 'answered 404' } })
  // Calls in that style add /v1 themselves.
  for (const address of ['https://x.example', 'https://x.example/v1']) assert.deepEqual(await askAddress(dsh, address, 'k'), { api: 'anthropic-messages', style: 'Anthropic', models: [{ id: 'm' }], baseURL: 'https://x.example' })
  await assert.rejects(askAddress(dshStub({ providers: {} }, { discover: ({ api }) => ({ kind: 'refused', message: api }) }), 'https://x.example'), /^Error: openai-completions$/)
})

test('dsh\'s own section is found behind ours, and only where it is the one this was made for', () => {
  const dsh = dshStub({ providers: {} }), slots = (...sections) => ({ entries: () => sections }), ours = { options: { id: 'models', priority: -1 }, inject: () => ({}) }
  assert.equal(dshModels(slots(ours, { options: { id: 'models' }, inject: () => dsh })), dsh)
  assert.deepEqual([dshModels(slots(ours)), dshModels(slots(ours, { options: { id: 'models' }, inject: () => ({}) })), dshModels({})], [undefined, undefined, undefined])
})

test('what can be added: a provider that is not in use, here when a key is all it needs', () => {
  const row = (entry, rest) => ({ configured: false, entry: { provider: 'x', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'x'], ...entry }, ...rest })
  const own = { settingsNs: 'llm-deepseek', settingsPath: [] }
  assert.deepEqual([row(), row({}, { configured: true }), row(own, { configured: true }), row(own, { configured: true, credential: { configured: true } }), row({ provider: 'deepseek-account' })].map(isNew), [true, false, true, false, false])
  assert.deepEqual([{}, { nativeAuth: { env: ['X_API_KEY'] } }, { nativeAuth: { env: [] } }, { nativeAuth: { env: ['COPILOT_GITHUB_TOKEN'] } }, { nativeAuth: { env: ['X_API_KEY'] }, baseURLEnv: ['X_URL'] }].map((entry) => keyIsAll(row(entry))), [true, true, false, false, false])
})

/** The built page over `dsh`, with a server half that answers `questions`. */
function open(dsh, { facts, questions = {}, lines = [] }) {
  globalThis.document = { hidden: true, addEventListener: () => {}, removeEventListener: () => {}, querySelectorAll: () => [], createElement: () => ({ dataset: {}, remove() {} }), head: { appendChild() {} } }
  const before = globalThis.fetch, asked = []
  globalThis.fetch = async (url, { body }) => { const path = url.replace('/hookah/providers/', ''); asked.push([path, JSON.parse(body)]); return Response.json(questions[path](JSON.parse(body))) }
  const sent = [], parts = {}, runtime = hookRuntime(), { api } = loadClient(runtime.React, [], new URL('../lib/client.js', import.meta.url))
  api.apply({ effect: (fn) => fn(), slots: { inject: (_name, fn) => fn(), register: (given, Component) => { parts[given.name] = { given, Component }; return () => {} } } })
  const state = { providers: lines, update: true, menu: true, unread: [] }
  const source = { get: () => state, watch: () => () => {}, load: async () => {}, send: async (...what) => { sent.push(what) }, facts: { get: () => facts, watch: () => () => {}, load: async () => {} } }
  const page = { sent, asked, parts, advanced: 0, tree: undefined }
  page.render = () => { page.tree = runtime.render(parts['settings.section'].Component, { source, dsh, advanced: () => { page.advanced++ } }) }
  page.all = (name) => nodes(page.tree).filter((n) => ['button', 'input'].includes(n.type) && `${n.props['aria-label'] ?? ''} ${textOf(n)}`.includes(name))
  page.press = async (name) => { const found = page.all(name).at(-1); assert.ok(found, `no "${name}" in: ${textOf(page.tree).replace(/\s+/g, ' ')}`); found.props.onClick(); await settle(); await settle(); page.render() }
  page.type = (label, value) => { nodes(page.tree).find((n) => n.type === 'input' && n.props['aria-label'] === label).props.onChange({ target: { value } }); page.render() }
  page.text = () => textOf(page.tree).replace(/\s+/g, ' ')
  page.stop = () => { globalThis.fetch = before }
  page.render(); page.render()
  return page
}

test('Advanced shows dsh\'s own page, and ours comes back: by its button, after leaving, or where dsh cannot read its settings (0177 row 10)', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.document = { hidden: true, addEventListener: () => {}, removeEventListener: () => {}, querySelectorAll: () => [], createElement: () => ({ dataset: {}, remove() {} }), head: { appendChild() {} } }
  const on = new Map(), dsh = { options: { id: 'models' }, inject: () => dshStub({ providers: {} }) }
  let sections = [dsh], off
  const { api } = loadClient(hookRuntime().React, [], new URL('../lib/client.js', import.meta.url))
  api.apply({ effect: (fn) => { const stop = fn(); off ??= []; off.push(stop) }, slots: { entries: () => sections, inject: (_name, fn) => fn(), register: (given) => { on.set(given.name, given); return () => on.delete(given.name) } } })
  const ours = () => on.has('settings.section'), press = () => on.get('settings.section').inject().advanced(), { back } = on.get('settings.models.footer').inject()
  press(); assert.equal(ours(), false)
  back.stay(); t.mock.timers.tick(60_000); assert.equal(ours(), false, 'as long as dsh\'s page is open')
  back.leave(); back.stay(); t.mock.timers.tick(1000); assert.equal(ours(), false, 'dsh draws its page anew')
  back.leave(); t.mock.timers.tick(300); assert.equal(ours(), true)
  press(); back.stay(); back.now(); assert.equal(ours(), true)
  press(); t.mock.timers.tick(5000); assert.equal(ours(), true, 'its footer never came')
  sections = []; press(); t.mock.timers.tick(60_000); assert.equal(ours(), false, 'another dsh page than this was made for stays: nothing could bring it back again')
  off.forEach((stop) => stop?.()); assert.equal(on.size, 0, 'with the plugin off dsh\'s page is back')
})

test('the page takes the place of dsh\'s section, shows a model with its sellers, and hides or switches them off', async () => {
  const unclear = { ...FLASH, id: 'gw/odd', name: 'odd', unclear: true, sellers: [{ ...quick, model: 'odd', name: 'My gateway' }], lanes: kinds({}) }
  const page = open(dshStub({ providers: {} }), { facts: { models: [FLASH, unclear], mixes: kinds(MIX), more: 212 } })
  assert.deepEqual([page.parts['settings.section'].given.id, page.parts['settings.section'].given.priority], ['models', -1])
  assert.ok(page.text().includes('Your providers sell 212 more') && page.text().includes('One name is unclear.') && page.text().includes('$15.70'))
  await page.press('Choose…')
  await page.press('Which model is odd')
  nodes(page.tree).find((n) => n.props.role === 'menuitem' && textOf(n) === 'Flash').props.onClick(); page.render()
  await page.press('Save')
  assert.deepEqual(page.sent.pop(), ['same', { provider: 'gw', model: 'odd', id: 'deepseek/flash' }])

  await page.press('2 sellers')
  assert.ok(page.text().includes('1M tokens of context') && page.text().includes('Off, High') && page.text().includes('Lost') === false)
  nodes(page.tree).find((n) => n.props.role === 'switch' && n.props['aria-label'] === 'Use slow').props.onClick()
  await settle(); page.render()
  assert.deepEqual(page.sent.pop(), ['seller', { key: 'slow', used: false }])
  await page.press('Take it back')
  assert.deepEqual(page.sent.pop(), ['same', { provider: 'gw', model: 'flash', id: '' }])
  await page.press('Hide this model')
  assert.deepEqual(page.sent.pop(), ['hide', { id: 'deepseek/flash', hidden: true }])
  page.stop()
})

test('a provider is removed, and the page stands it that its row goes while the dialog is open', async () => {
  const dsh = dshStub({ providers: { gw: { displayName: 'My gateway', apiKeyEnv: 'GW_API_KEY', models: [{ id: 'a' }] } } })
  const line = { id: 'gw', name: 'My gateway', usual: 'My gateway', left: { state: 'unknown' }, models: [{ id: 'a', name: 'A' }] }
  const page = open(dsh, { facts: { models: [FLASH], mixes: kinds(MIX), paid: { gw: 3.861 } }, lines: [line] })
  nodes(page.tree).find((n) => n.props.role === 'tab' && textOf(n) === 'Providers').props.onClick(); page.render()
  await page.press('My gateway')
  assert.ok(page.text().includes('None yet') && page.text().includes('$3.86') && page.text().includes('Its prices are not known, so lanes leave it out'), page.text())
  await page.press('Remove')
  await page.press('Remove')
  assert.equal(dsh.settings.providers.gw, undefined)
  page.render()
  assert.ok(!page.text().includes('Remove My gateway?'))
  page.stop()
})

test('another address: asked for its models, the ones in use are on, and only what no list knows is asked (0177 row 12)', async () => {
  const dsh = dshStub({ providers: {} }, { discover: () => ({ kind: 'found', models: [{ id: 'flash' }, { id: 'odd' }] }) })
  const found = ({ models }) => ({ models: models.map(({ id }) => id === 'flash' ? { id, of: 'deepseek/flash', name: 'Flash', efforts: ['off'], others: 2, from: { threads: 2 }, cost: { threads: 0.5 }, entry: { id, name: 'Flash' } } : { id, of: 'example-ai/odd', name: 'odd', unclear: true, entry: { id, name: 'odd' } }) })
  const page = open(dsh, { facts: { models: [FLASH], mixes: kinds(MIX) }, questions: { found, efforts: () => ({ efforts: ['off', 'high'], entry: { off: null, high: 'high' } }) } })
  await page.press('Add a provider')
  await page.press('Another address')
  await page.press('Next')
  assert.ok(page.text().includes('An address starts with https://'))
  page.type('Address', 'https://api.example.ai/v1/'); page.type('Key', ' made-up '); page.type('Name', 'Example AI')
  await page.press('Next')
  assert.deepEqual(dsh.calls[0], ['ask', 'openai-completions', 'https://api.example.ai/v1'])
  assert.ok(page.text().includes('It answers in the OpenAI style') && page.text().includes('You have it from 2 others, from $2.00') && page.text().includes('1 model'))
  assert.ok(!JSON.stringify(page.asked).includes('made-up'), 'the question about its models has no key')
  const boxes = () => nodes(page.tree).filter((n) => n.props.type === 'checkbox')
  assert.deepEqual(boxes().map((n) => n.props.checked), [false, true, false])
  boxes()[2].props.onChange(); page.render()
  nodes(page.tree).filter((n) => n.type === 'button' && textOf(n).trim() === 'Add')[0].props.onClick()
  for (let i = 0; i < 5; i++) await settle()
  page.render()
  assert.deepEqual(dsh.settings.providers['example-ai'], { displayName: 'Example AI', apiKeyEnv: 'EXAMPLE_AI_API_KEY', api: 'openai-completions', baseURL: 'https://api.example.ai/v1', models: [{ id: 'flash', name: 'Flash' }, { id: 'odd', name: 'odd' }] })
  assert.ok(page.text().includes('2 things to settle'), page.text())
  await page.press('Find out')
  assert.deepEqual(dsh.settings.providers['example-ai'].models[1].reasoningEfforts, { off: null, high: 'high' })
  assert.ok(page.text().includes('Found 2 levels.'))
  await page.press('Later')
  assert.ok(!page.text().includes('to settle'))
  page.stop()
})
