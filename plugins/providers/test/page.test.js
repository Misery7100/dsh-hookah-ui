/** The page Models: its numbers in words, what it writes into dsh's settings, and adding a provider from start to end (spec 0177). */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hookRuntime, loadClient, nodes, settle, textOf } from '../../projects/test/helpers.js'
import { captionOf, lineText, modelOf, only, openLanes, through } from '../client/lanes.js'
import { lookAt } from '../client/source.js'
import { costLines, costText, factsOf, levelsOf, money, offerLine, offerText, picked, scoresOf, sellerFacts, sellerLine, sellersText, soloSellers, speedLines, speedText, turnLine, usualSellers } from '../client/count.js'
import { addAddress, addKnown, addModels, asksLevels, askAddress, cacheKept, dshModels, idFor, isNew, keepCache, keyIsAll, keyRefOf, namesModels, removeModels, removeProvider, replaceKey, setLevels, takesModels } from '../client/dsh.js'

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

  assert.deepEqual(sellerLine({ ...slow, price: { miss: 0.06, hit: 0, output: 0.22 } }), { text: '$0.06 · free · $0.22' })
  assert.deepEqual([sellerLine({}), sellerLine({ plan: true }).text, sellerLine({ price: { miss: 1, hit: 1, output: 1, source: { kind: 'median' } } }).text], [{ text: 'Prices not known', bad: true }, '', '≈ $1.00 · $1.00 · $1.00'])
  const three = { efforts: ['off', 'high', 'max'], sellers: [] }
  assert.equal(sellerFacts(three, { name: 'Marin', market: 'Exchange', forbidden: true, price: {}, efforts: ['off'] }), 'Your key does not allow it. Through Exchange. The prices include its fee. It has no High, Max.')
  assert.equal(sellerFacts(three, { name: 'a', price: {}, efforts: ['off', 'high', 'max'] }), '', 'nothing to say, no icon')
  assert.deepEqual([sellersText(FLASH), sellersText({ sellers: [quick, { ...slow, forbidden: true }, { ...slow, used: false }] })], ['2 sellers', '1 of 3 sellers'])
  assert.deepEqual(levelsOf({ efforts: ['off', 'high', 'max'], sellers: [{ name: 'a', used: true, efforts: ['off', 'high'] }, { name: 'b', used: true }] }), { ids: ['off', 'high', 'max'], text: 'Off, High, Max' })
  assert.equal(levelsOf({ sellers: [{ name: 'a', used: true }] }), undefined)
})

test('the card of a model: facts, and scores beside the best of the shown models', () => {
  const model = { name: 'Flash', context: 1048576, output: 393216, takes: ['text', 'image', 'pdf'], released: '2026-12-14', knows: '2025-05', open: true, efforts: ['off', 'max'], sellers: [], scores: { general: 40, coding: 49 } }
  assert.deepEqual(factsOf(model), [['Context', '1M tokens'], ['Output', 'up to 393K tokens'], ['Input', 'Text, images, PDFs'], ['Thinking', 'Off, Max'], ['Released', '14 Dec 2026'], ['Knowledge', 'until May 2025'], ['Weights', 'Open']])
  assert.deepEqual(factsOf({ name: 'odd', sellers: [] }), [], 'nothing known, no card')
  const opus = { name: 'Opus', scores: { general: 65 } }, hidden = { name: 'Secret', hidden: true, scores: { general: 99 } }
  assert.deepEqual(scoresOf(model, [model, opus, hidden]), { rows: [{ id: 'general', label: 'General', score: 40, best: 65 }, { id: 'coding', label: 'Coding agents', score: 49, best: 49 }, ...[['engineering', 'Engineering'], ['finance', 'Finance'], ['legal', 'Legal']].map(([id, label]) => ({ id, label }))], note: 'The marks are the best of your models.' })
  assert.equal(scoresOf(opus, [model, opus]).note, 'None of your models scores higher.')
  assert.equal(scoresOf({ ...model, scores: { general: 40 } }, [opus]).note, 'The mark is your best model, Opus.')
  assert.deepEqual(scoresOf({ name: 'x' }, [opus]), { rows: [], note: 'Artificial Analysis has no scores for this model in its present tests.' })
})

test('a model to add: its line, its price, and where it is added at first', () => {
  const now = Date.parse('2027-01-01'), at = (name, cost, more) => ({ provider: name, name, model: 'm', ...cost !== undefined && { cost: { threads: cost } }, ...more })
  const offer = { id: 'z/glm', name: 'GLM', by: 'Z.ai', context: 200000, takes: ['text', 'image'], released: '2026-12-20', have: 2, maker: { threads: 5 }, sellers: [at('dear', 9), at('even', 5), at('low', 2), at('mute')] }
  assert.equal(offerLine(offer, now), 'Z.ai · 200K context · images · new, 20 Dec · you have it from 2 providers')
  assert.equal(offerLine({ have: 0, takes: ['text'], released: '2026-01' }, now), '')
  const text = (sellers, maker) => [offerText({ sellers }, 'threads'), usualSellers({ sellers, maker: maker && { threads: maker } }, 'threads').map(({ name }) => name).join()]
  assert.deepEqual(text(offer.sellers, 5), ['from $2.00', 'low,even'], 'nobody dearer than the maker, nobody without a price')
  assert.deepEqual(text([...offer.sellers, at('plan', 99, { plan: true })], 5), ['In plan', 'plan,low,even'])
  assert.deepEqual(text([at('dear', 9), at('dearer', 10)], 5), ['from $9.00', 'dear'], 'the cheapest when all are')
  assert.deepEqual(text([at('mute')]), ['–', 'mute'])
  assert.deepEqual(text([at('guess', 3, { guess: true })]), ['≈ $3.00', 'guess'])
  assert.deepEqual(text([at('mine', 3, { at: 'x' }), at('ours', 3, { at: 'x' })]), ['$3.00', 'mine'], 'two accounts at one address')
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
  assert.deepEqual(['gw', 'anthropic', 'new'].map((id) => asksLevels(dsh, rowOf(dsh, id), 'a')), [true, false, true], 'only at an address of its own')
  const places = [{ api: 'openai-completions', models: [{ id: 'b' }] }, { api: 'anthropic-messages', models: [{ id: 'a' }] }]
  assert.deepEqual(['a', 'b'].map((id) => asksLevels(dsh, rowOf(dsh, 'gw'), id, places)), [false, true], 'and in a format that has levels to ask for')
  await removeProvider(dsh, rowOf(dsh, 'gw'))
  assert.deepEqual([dsh.settings.providers.gw, dsh.keys.has('GW_API_KEY')], [undefined, false])
  // A key under another name may serve others, so it stays.
  dsh.settings.providers.gw = { apiKeyEnv: 'SHARED' }; dsh.keys.set('SHARED', 'x')
  await dsh.controller.load()
  await removeProvider(dsh, rowOf(dsh, 'gw'))
  assert.ok(dsh.keys.has('SHARED'))
})

test('the cache of an hour stands in dsh\'s settings where these are in Claude\'s format, and nowhere else (0180)', async () => {
  const claude = { baseURL: 'https://c.example', api: 'anthropic-messages', models: [{ id: 'claude-opus-5-6' }] }
  const dsh = dshStub({ providers: { c: claude, gw: { ...claude, api: 'openai-completions' } } })
  assert.deepEqual(['c', 'gw'].map((id) => cacheKept(dsh, rowOf(dsh, id))), [false, undefined])
  await keepCache(dsh, rowOf(dsh, 'c'), true)
  assert.deepEqual([dsh.settings.providers.c, cacheKept(dsh, rowOf(dsh, 'c'))], [{ ...claude, cacheRetention: 'long' }, true])
  await keepCache(dsh, rowOf(dsh, 'c'), false)
  assert.ok(!('cacheRetention' in dsh.settings.providers.c))
})

test('after models were added a provider is asked once for its other format, and only where that is open (0180)', async () => {
  const sent = [], providers = [{ id: 'open', formats: { looks: true } }, { id: 'tried', formats: { looks: true, tried: { why: 'x' } } }, { id: 'known', formats: { looks: false } }, { id: 'off', formats: { looks: true, off: true } }, { id: 'none' }]
  await lookAt({ get: () => ({ providers }), send: async (path, { provider }) => { sent.push([path, provider]); throw new Error('busy') } }, ['open', 'open', 'tried', 'known', 'off', 'none', 'gone'])
  assert.deepEqual(sent, [['look', 'open']])
  await lookAt({ get: () => undefined }, ['open'])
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
  globalThis.fetch = async (url, { body }) => { const path = url.replace('/hookah/providers/', ''); asked.push([path, JSON.parse(body)]); return Response.json(await questions[path](JSON.parse(body))) }
  const sent = [], parts = {}, runtime = hookRuntime(), { api } = loadClient(runtime.React, [], new URL('../lib/client.js', import.meta.url))
  api.apply({ inject: () => {}, effect: (fn) => fn(), slots: { inject: (_name, fn) => fn(), register: (given, Component) => { parts[given.name] = { given, Component }; return () => {} } } })
  const state = { providers: lines, update: true, menu: true, unread: [] }
  const source = { get: () => state, watch: () => () => {}, load: async () => {}, send: async (...what) => { sent.push(what) }, facts: { get: () => facts, watch: () => () => {}, load: async () => {} } }
  const page = { sent, asked, parts, advanced: 0, tree: undefined }
  page.render = () => { page.tree = runtime.render(parts['settings.section'].Component, { source, dsh, advanced: () => { page.advanced++ } }) }
  page.all = (name) => nodes(page.tree).filter((n) => ['button', 'input'].includes(n.type) && `${n.props['aria-label'] ?? ''} ${textOf(n)}`.includes(name))
  page.press = async (name) => { const found = page.all(name).at(-1); assert.ok(found, `no "${name}" in: ${textOf(page.tree).replace(/\s+/g, ' ')}`); found.props.onClick(); await settle(); await settle(); page.render() }
  page.type = (label, value) => { nodes(page.tree).find((n) => n.type === 'input' && n.props['aria-label'] === label).props.onChange({ target: { value } }); page.render() }
  /** Opens a menu behind three dots and takes the item that begins so. */
  page.items = (menu) => {
    const turn = () => { nodes(page.tree).find((n) => n.type === 'button' && n.props['aria-label'] === menu).props.onClick(); page.render() }
    turn(); const all = nodes(page.tree).filter((n) => n.props.role === 'menuitem'); turn()
    return all
  }
  page.pick = (menu, item) => { const all = page.items(menu), found = all.find((n) => textOf(n).startsWith(item)); assert.ok(found, `no "${item}" in: ${all.map(textOf).join(' | ')}`); found.props.onClick(); page.render() }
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
  api.apply({ inject: () => {}, effect: (fn) => { const stop = fn(); off ??= []; off.push(stop) }, slots: { entries: () => sections, inject: (_name, fn) => fn(), register: (given) => { on.set(given.name, given); return () => on.delete(given.name) } } })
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
  assert.ok(page.text().includes('1M tokens') && page.text().includes('Off, High') && page.text().includes('Lost') === false)
  nodes(page.tree).find((n) => n.props.role === 'switch' && n.props['aria-label'] === 'Use slow').props.onClick()
  await settle(); page.render()
  assert.deepEqual(page.sent.pop(), ['seller', { key: 'slow', used: false }])
  await page.press('Take it back')
  assert.deepEqual(page.sent.pop(), ['same', { provider: 'gw', model: 'flash', id: '' }])
  page.pick('More about Flash', 'Hide this model')
  await settle(); page.render()
  assert.deepEqual(page.sent.pop(), ['hide', { id: 'deepseek/flash', hidden: true }])
  page.stop()
})

test('sellers that are off can be left out of a model, one or all, and looked at again', async () => {
  const off = { ...slow, key: 'off', name: 'Off', used: false }, shut = { ...slow, key: 'shut', name: 'Shut', forbidden: true }, gone = { ...slow, key: 'gone', name: 'Gone', used: false, unseen: true }
  const page = open(dshStub({ providers: {} }), { facts: { models: [{ ...FLASH, sellers: [quick, off, shut, gone] }], mixes: kinds(MIX), more: 0 } })
  await page.press('1 of 4 sellers')
  assert.ok(page.text().includes('Shut') && !page.text().includes('Gone'))
  assert.ok(nodes(page.tree).some((n) => n.props.of === 'Shut' && textOf(n).includes('Your key does not allow it.')) || page.text().includes('Your key does not allow it.') || JSON.stringify(nodes(page.tree).map(({ props }) => props.label)).includes('Your key does not allow it.'))
  page.pick('More about Off', 'Hide')
  await settle(); page.render()
  assert.deepEqual(page.sent.pop(), ['unseen', { keys: ['off'], unseen: true }])
  page.pick('More about Flash', 'Hide the 2 that are off')
  await settle(); page.render()
  assert.deepEqual(page.sent.pop(), ['unseen', { keys: ['off', 'shut'], unseen: true }])
  await page.press('Show 1 hidden')
  page.pick('More about Gone', 'Show')
  await settle(); page.render()
  assert.deepEqual(page.sent.pop(), ['unseen', { keys: ['gone'], unseen: false }])
  page.stop()
})

test('a model is added by its name at the providers that are chosen, and what no list knows is asked after (the owner\'s pick 2A)', async () => {
  const own = (id) => ({ displayName: id, apiKeyEnv: `${id}_KEY`, api: 'openai-completions', baseURL: `https://${id}.example`, models: [{ id: 'a' }] })
  const dsh = dshStub({ providers: { one: own('one'), two: own('two') } })
  const at = (provider, model, cost, entry) => ({ provider, name: provider, model, cost: { threads: cost }, entry: { id: model, ...entry }, ...model !== 'odd' && { efforts: ['off'] } })
  const index = () => ({ silent: ['two'], models: [{ id: 'z/glm', name: 'GLM', have: 0, maker: { threads: 5 }, sellers: [at('one', 'glm', 2), at('two', 'z/glm', 9)] }, { id: 'one/odd', name: 'odd', unclear: true, have: 0, sellers: [at('one', 'odd', 1)] }] })
  const page = open(dsh, { facts: { models: [FLASH], mixes: kinds(MIX) }, questions: { index, efforts: () => ({ why: 'It takes any level' }) } })
  await page.press('Add a model')
  for (let i = 0; i < 4; i++) await settle()
  page.render()
  assert.ok(page.text().includes('from $2.00') && page.text().includes('two did not answer'), page.text())
  const boxes = () => nodes(page.tree).filter((n) => n.props.type === 'checkbox')
  await page.press('GLM')
  assert.deepEqual(boxes().map((n) => n.props.checked), [true, false], 'not where it costs more than at its maker')
  boxes()[1].props.onChange(); page.render()
  assert.ok(page.text().includes('1 model at 2 providers'))
  await page.press('odd')
  assert.ok(page.text().includes('2 models at 2 providers') && page.text().includes('Chosen at 2 of 2 providers'))
  nodes(page.tree).filter((n) => n.type === 'button' && textOf(n).trim() === 'Add')[0].props.onClick()
  for (let i = 0; i < 8; i++) await settle()
  page.render()
  assert.deepEqual(['one', 'two'].map((id) => dsh.settings.providers[id].models.map((one) => one.id)), [['a', 'glm', 'odd'], ['a', 'z/glm']])
  assert.ok(page.text().includes('2 things to settle') && page.text().includes('Sold by one'), page.text())
  page.stop()
})

test('a provider is removed, and the page stands it that its row goes while the dialog is open', async () => {
  const dsh = dshStub({ providers: { gw: { displayName: 'My gateway', apiKeyEnv: 'GW_API_KEY', models: [{ id: 'a' }] } } })
  const line = { id: 'gw', name: 'My gateway', usual: 'My gateway', left: { state: 'unknown' }, models: [{ id: 'a', name: 'A' }] }
  const page = open(dsh, { facts: { models: [FLASH], mixes: kinds(MIX), paid: { gw: 3.861 } }, lines: [line] })
  nodes(page.tree).find((n) => n.props.role === 'tab' && textOf(n) === 'Providers').props.onClick(); page.render()
  await page.press('My gateway')
  assert.ok(page.text().includes('None yet') && page.text().includes('$3.86') && page.text().includes('No prices known, so lanes leave it out. Set them under Models'), page.text())
  await page.press('Remove')
  await page.press('Remove')
  assert.equal(dsh.settings.providers.gw, undefined)
  page.render()
  assert.ok(!page.text().includes('Remove My gateway?'))
  page.stop()
})

test('the formats of a provider: a line each, its menu, an address by hand, and the cache of an hour (0180, board 1A)', async () => {
  const dsh = dshStub({ providers: { gw: { baseURL: 'https://gw.example/v1', api: 'openai-completions', models: [{ id: 'gpt-6' }, { id: 'claude-opus-5-6' }] } } })
  const first = { id: '', api: 'openai-completions', baseURL: 'https://gw.example/v1', models: [{ id: 'gpt-6', name: 'GPT-6' }] }, other = { id: 'other', api: 'anthropic-messages', baseURL: 'https://gw.example', models: [{ id: 'claude-opus-5-6', name: 'Opus' }] }
  const line = { id: 'gw', name: 'Marin', usual: 'Marin', left: { state: 'unknown' }, models: [], formats: { places: [first, other], looks: false, keeps: false } }
  const page = open(dsh, { facts: { models: [], mixes: kinds(MIX) }, lines: [line], questions: { ping: ({ place }) => place === '' ? {} : { why: 'It has no model with this name' } } })
  nodes(page.tree).find((n) => n.props.role === 'tab' && textOf(n) === 'Providers').props.onClick(); page.render()
  await page.press('Marin')
  assert.match(page.text(), /OpenAI ?GPT-6 ?https:\/\/gw\.example\/v1.*Claude ?Opus ?https:\/\/gw\.example.*Add an address.*Keep Claude's cache for an hour/)
  assert.deepEqual(['OpenAI', 'Claude'].map((name) => page.items(`More about the ${name} format of Marin`).map((n) => textOf(n).split(/(?<=…|it|Remove)/)[0])), [['Change the address…', 'Check it'], ['Change address and models…', 'Check it', 'Remove']])
  page.pick('More about the OpenAI format of Marin', 'Check it'); await settle(); await settle(); page.render()
  assert.ok(page.text().includes('It answers'))
  page.pick('More about the Claude format of Marin', 'Check it'); await settle(); await settle(); page.render()
  assert.ok(page.text().includes('It has no model with this name'))
  page.pick('More about the Claude format of Marin', 'Remove'); await settle(); page.render()
  await page.press('Check again')
  nodes(page.tree).find((n) => n.props.role === 'switch' && n.props['aria-label'] === "Keep Claude's cache for an hour").props.onClick(); await settle(); page.render()
  assert.deepEqual(page.sent, [['unplace', { provider: 'gw', place: 'other' }], ['look', { provider: 'gw' }], ['keeps', { provider: 'gw', on: true }]])

  // The address of a format with its models as they are, and a new one without any.
  page.sent.length = 0
  page.pick('More about the Claude format of Marin', 'Change address')
  const boxes = () => nodes(page.tree).filter((n) => n.type === 'input' && n.props.type === 'checkbox')
  assert.deepEqual(boxes().map(({ props }) => props.checked), [false, true])
  page.type('Address', 'https://two.example')
  await page.press('Save')
  await page.press('Add an address')
  assert.deepEqual(boxes().map(({ props }) => props.checked), [false, false])
  page.type('Address', 'https://three.example'); await page.press('Save')
  assert.equal(page.sent.length, 1, 'nothing goes out without a model')
  boxes()[0].props.onChange(); page.render()
  await page.press('Save')
  assert.deepEqual(page.sent, [['address', { provider: 'gw', place: 'other', baseURL: 'https://two.example', models: ['claude-opus-5-6'] }], ['address', { provider: 'gw', place: undefined, baseURL: 'https://three.example', models: ['gpt-6'] }]])

  // What else can be: one that stopped, and a provider that says nothing, before and after it was asked.
  other.down = { at: Date.now() - 600_000, why: 'x' }; page.render()
  assert.match(page.text(), /Not served 10 min ago\. Opus is asked in OpenAI's format until it is.*Try again/)
  assert.ok(page.items('More about the Claude format of Marin').some((n) => textOf(n).startsWith('Change address')), 'a dead address can be changed')
  line.formats = { places: [other], looks: false, keeps: false }; other.down = undefined; page.render()
  assert.match(page.text(), /Claude ?Opus ?https/)
  line.formats = { places: [first], looks: true, off: true, keeps: false }; page.render()
  assert.match(page.text(), /You removed the other format.*Look for others/)
  line.formats = { places: [{ ...first, models: [...first.models, ...other.models] }], looks: true, keeps: false }; page.render()
  assert.match(page.text(), /GPT-6, Opus.*It does not say which formats it has.*Look for others/)
  line.formats.tried = { at: Date.now(), why: "claude-opus-5-6 is not served in Claude's format" }; page.render()
  assert.match(page.text(), /Only one format works.*not served in Claude's format\. The thinking of Claude does not show this way\. Asked/)
  assert.equal(page.all('Keep Claude').length, 0)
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

test('a service we know stands in the list and needs only its key, until it is there (0178 row 29)', async () => {
  const dsh = dshStub({ providers: {} }, { discover: () => ({ kind: 'found', models: [{ id: 'flash' }] }) })
  const markets = [{ host: 'api.cold.example', name: 'Cold', at: 'https://api.cold.example/v1' }, { host: 'us.cold.example', name: 'Cold', at: 'https://api.cold.example/v1' }]
  const found = ({ models }) => ({ models: models.map(({ id }) => ({ id, of: 'deepseek/flash', name: 'Flash', efforts: ['off'], others: 1, from: {}, cost: {}, entry: { id, name: 'Flash' } })) })
  const page = open(dsh, { facts: { models: [FLASH], mixes: kinds(MIX), markets }, questions: { found } })
  const lines = () => nodes(page.tree).filter((n) => n.props.className === 'hui-pv-choice').map((n) => textOf(n).trim()).filter((text) => text.includes('Cold'))
  await page.press('Add a provider')
  assert.deepEqual(lines(), ['Cold api.cold.example'], 'once, whatever addresses it has')
  await page.press('Cold')
  assert.ok(!page.text().includes('Address') && page.text().includes('goes to this provider only'), page.text())
  await page.press('Next')
  assert.ok(page.text().includes('A provider needs its key'))
  page.type('Key', 'made-up')
  await page.press('Next')
  assert.deepEqual(dsh.calls[0], ['ask', 'openai-completions', 'https://api.cold.example/v1'])
  nodes(page.tree).filter((n) => n.type === 'button' && textOf(n).trim() === 'Add')[0].props.onClick()
  for (let i = 0; i < 5; i++) await settle()
  page.render()
  const { displayName, baseURL } = dsh.settings.providers.cold
  assert.deepEqual([displayName, baseURL], ['Cold', 'https://api.cold.example/v1'])
  nodes(page.tree).find((n) => n.props.role === 'tab' && textOf(n) === 'Providers').props.onClick(); page.render()
  await page.press('Add a provider')
  assert.ok(page.text().includes('Another address'))
  assert.deepEqual(lines(), [], 'there now')
  page.stop()
})

test('a session in words: its lane, the one seller it has, and the line when another goes on (0177 row 9)', async () => {
  const sold = { 'deep/flash': 'maker/flash', 'swap/flash': 'maker/flash' }, usual = { provider: 'hookah-usual', model: 'maker/flash' }, solo = only({ provider: 'swap', model: 'flash', seller: 'marin flex' })
  assert.deepEqual([solo, only({ provider: 'deep', model: 'flash' })], [{ provider: 'hookah-seller', model: 'swap/flash@marin flex' }, { provider: 'deep', model: 'flash' }])
  assert.deepEqual([through('fast', 'fast', 'm').provider, through('cheap', 'fast', 'm').provider], ['hookah-usual', 'hookah-cheap'])
  assert.deepEqual([usual, solo, { provider: 'deep', model: 'flash' }, { provider: 'deep', model: 'odd' }, null].map(one => modelOf(one, sold)), ['maker/flash', 'maker/flash', 'maker/flash', undefined, undefined])
  const says = (current, more) => captionOf(current, { sold, usual: 'fast', ...more }, id => id.toUpperCase())
  assert.deepEqual([says(usual), says({ ...usual, provider: 'hookah-cheap' }), says(solo), says({ provider: 'deep', model: 'flash' }), says({ provider: 'deep', model: 'odd' })], ['Fast', 'Cheap', 'marin flex', 'DEEP', undefined])
  assert.equal(captionOf(solo, { names: { [solo.model]: 'Marin Flex' } }), 'Marin Flex')
  const over = { lane: 'hookah-usual', model: 'maker/flash', way: 'cheap' }
  assert.deepEqual([says(usual, over), says({ ...usual, provider: 'hookah-fast' }, over), says({ ...usual, model: 'other' }, over)], ['Cheap', 'Fast', 'Fast'], 'what it did with another choice says nothing')
  assert.equal(lineText({ from: 'marin', to: 'asari-ai', lane: 'fast' }), 'marin stopped answering. This session goes on with asari-ai, also Fast.')
  assert.equal(lineText({ from: 'marin', to: 'Qwen', lane: 'cheap', other: true, slower: 1.5 }), 'No seller of Fast answers. This session goes on with Qwen from Cheap, about 1.5 times slower.')

  const told = [], lanes = openLanes({ get: () => undefined }, (desk) => told.push(desk), async (path) => { if (path.endsWith('bad')) throw new Error('no'); return { kind: 'threads', usual: 'cheap', sold } })
  await told[0].ask('s1'); await told[0].ask('bad')
  assert.equal(told.length, 2)
  assert.deepEqual([told[1].caption('s1', usual), told[1].caption('s2', usual), told[1].sold], ['Cheap', undefined, sold])
})

test('the lane in the menu of a model: whom each takes, one seller only, and the effort stays (the owner\'s pick 5A)', async () => {
  const marin = { ...quick, key: 'marin', name: 'Marin', provider: 'swap', model: 'flash', seller: 'marin', used: true, efforts: ['off'], price: { miss: 1, hit: 1, output: 1 } }, deep = { ...slow, key: 'deep', name: 'Deep', provider: 'deep', model: 'flash', used: true, efforts: ['off', 'high'], price: { miss: 1, hit: 1, output: 1 } }
  const model = { id: 'maker/flash', name: 'Flash', sellers: [marin, deep, { ...deep, key: 'off', name: 'Nobody', used: false }], lanes: kinds({ fast: 'marin', cheap: 'deep' }) }
  const page = open(dshStub({ providers: {} }), { facts: { models: [model], mixes: kinds(MIX) } }), runtime = hookRuntime(), { api } = loadClient(runtime.React, [], new URL('../lib/client.js', import.meta.url)), seats = {}
  const chosen = [], failed = [], state = { current: { provider: 'hookah-usual', model: 'maker/flash', reasoningEffort: 'high' } }
  let answer = { ok: true }, desk, line, closed = 0
  const slots = { inject: (_, fn) => fn(), register: (given, Component) => { seats[given.name] = { given, Component }; return () => {} } }
  const store = { subscribe: () => () => {}, getSnapshot: () => state }, services = { slots, modelDirectories: { lanes: { set: (next) => { desk = next } }, directoryFor: () => ({ store, select: async (one) => { chosen.push(one); return answer } }) }, uiConversation: { events: { register: (given) => { line = given; return () => {} } } } }
  globalThis.fetch = async () => Response.json({ kind: 'threads', usual: 'fast', sold: { 'deep/flash': 'maker/flash' } })
  api.apply({ effect: (fn) => fn(), slots, inject: (_, fn) => fn(services) })
  await desk.ask('s')
  // dsh stops drawing the turn where a part changes the key it was given.
  const event = { type: 'plugin:hookah-harness/lane', seq: 7, data: { from: 'Marin', to: 'Deep', lane: 'fast' } }, matched = line.match(event)
  assert.deepEqual([matched, line.match({ type: 'user/message', seq: 8 })], [{ id: '7', role: 'start' }, null])
  const node = line.buildViewNode({ key: 'as dsh made it', id: '7', state: line.start({}, { event }), start: { event, location: { kind: 'turn' } } })
  assert.deepEqual([node.key, node.id, node.kind, node.location, node.anchorSeq, node.data], ['as dsh made it', '7', line.kind, { kind: 'turn' }, 7, event.data])
  assert.equal(textOf(runtime.render(seats['conversation.chat.node'].Component, { ...seats['conversation.chat.node'].given.inject(), node, sessionId: 's' })), 'Marin stopped answering. This session goes on with Deep, also Fast.')
  const { given, Component } = seats['conversation.input.model.pane'], source = { facts: { get: () => ({ models: [model] }), watch: () => () => {}, load: async () => {} } }
  const draw = () => runtime.render(Component, { ...given.inject(), source, sessionId: 's', locked: false, dismiss: () => { closed++ }, reportFailure: (text) => failed.push(text) })
  const press = async (name) => { const found = nodes(draw()).find((n) => n.type === 'button' && textOf(n).startsWith(name)); assert.ok(found, name); await found.props.onClick(); await settle(); return found }
  const text = textOf(draw()).replace(/\s+/g, ' ')
  assert.ok(text.includes('Marin · 200 tok/s · 2.8 s · $15.70') && text.includes('Deep · ≈ 50 tok/s'), text)
  await press('Fast')
  assert.deepEqual([chosen, closed], [[], 1], 'it is in Fast already')
  await press('Cheap')
  // Another one stood in, so the seller is that one's and the lane it was in can be taken anew.
  state.current = { provider: 'hookah-usual', model: 'maker/flash' }
  const asked = []
  globalThis.fetch = async (url, init) => { asked.push([url.split('/').at(-1), init?.body && JSON.parse(init.body)]); return Response.json({ kind: 'threads', usual: 'fast', sold: { 'deep/flash': 'maker/flash' }, lane: 'hookah-usual', model: 'maker/flash', way: 'cheap', key: 'deep' }) }
  await desk.ask('s')
  assert.equal(desk.caption('s', state.current), 'Cheap')
  const count = chosen.length
  await press('Fast')
  assert.deepEqual([chosen.length, asked.find(([path]) => path === 'again')], [count, ['again', { session: 's' }]])
  state.current = { provider: 'hookah-usual', model: 'maker/flash', reasoningEffort: 'high' }
  await press('One seller')
  assert.ok(!textOf(draw()).includes('Nobody'))
  await press('Marin')
  assert.deepEqual(chosen, [{ provider: 'hookah-cheap', model: 'maker/flash', reasoningEffort: 'high' }, { provider: 'hookah-seller', model: 'swap/flash@marin' }], 'a level the seller lacks is not kept')
  answer = { ok: false, error: new Error('held') }
  await press('Deep')
  assert.deepEqual([chosen.at(-1), failed], [{ provider: 'deep', model: 'flash', reasoningEffort: 'high' }, ['held']])
  page.stop()
})

test('the tab Lanes: each number and choice is sent alone (the owner\'s pick 4A)', async () => {
  const limits = { fast: 50, cheap: 3, sessions: 3, keeps: false, night: { on: true, from: 23, to: 8 }, work: { chats: 'fast', coordinator: 'fast', threads: 'fast', reviews: 'fast', small: 'cheap' } }
  const page = open(dshStub({ providers: {} }), { facts: { models: [FLASH], mixes: { ...kinds(MIX), small: { ...MIX, own: false } }, limits, prompts: { of: 16, out: 3 } } })
  await page.press('Lanes')
  assert.ok(page.text().includes('Would leave out 3 of your 16 sellers') && page.text().includes('97 of 100 tokens are cached') && page.text().includes('Too few calls') && !page.text().includes('Add a'), page.text())
  const field = (label) => nodes(page.tree).find((n) => n.type === 'input' && n.props['aria-label'] === label)
  for (const typed of ['50', 'x', '', '60,5']) { page.type('Cheap, times slower', typed === '50' ? '3' : typed); field('Cheap, times slower').props.onBlur(); await settle(); page.render() }
  assert.deepEqual(page.sent, [['limits', { cheap: 60.5 }]], 'what is no number, or the same one, is not sent')
  page.stop()
})

test('who can be the only seller, and where a new model is added, without a price (0177 rows 7, 8)', () => {
  const at = (key, more) => seller(key, { cost: 1 }, more), ids = (keeps) => soloSellers({ sellers: [at('a', { seller: 'a', keeps: false }), at('b', { seller: 'b' }), at('c'), at('d', { price: undefined, kinds: kinds({}) }), at('e', { seller: 'e', price: undefined }), at('f', { used: false }), at('g', { forbidden: true })] }, 'threads', keeps).map(({ key }) => key)
  assert.deepEqual([ids(false), ids(true)], [['a', 'b', 'c', 'd'], ['a', 'c', 'd']])
  const p = { provider: 'p', cost: kinds(1) }, q = { provider: 'q' }, r = { provider: 'r' }
  assert.deepEqual([usualSellers({ sellers: [q, p, r] }, 'threads'), usualSellers({ sellers: [q, r] }, 'threads')], [[p], [q]])
})

test('prices of this hour, and until when they are so (0178 row 9)', () => {
  const now = new Date(2027, 0, 8, 12).getTime(), at = new Date(2027, 0, 8, 18).getTime(), one = { price: { miss: 1, hit: 0.1, output: 4, peakFactor: 2, source: { kind: 'own' } } }
  assert.deepEqual([turnLine({}), turnLine({ turn: { part: 1 } })], [undefined, undefined])
  const half = { ...one, turn: { part: 0.5, at, then: 1 } }, full = { ...one, turn: { part: 1, at, then: 0.6 } }
  assert.deepEqual([turnLine(half, now), turnLine(full, now)], [{ text: 'Half price until 18:00', less: true }, { text: 'Full price until 18:00, then 40% off' }])
  assert.deepEqual([sellerLine(half).text, sellerLine(full).text], ['$1.00 · $0.10 · $4.00', '$2.00 · $0.20 · $8.00'])
  assert.equal(turnLine(half, at), undefined, 'that hour is over, and the next is being read')
  assert.equal(sellerLine({ price: { ...one.price, peakFactor: 0.5 }, turn: { part: 0.5, at, then: 1 } }).text, '$0.50 · $0.05 · $2.00', 'the full price is the dearer of the two')
})

test('a model goes in by its name and out again, also where dsh has all of a provider\'s (0178 rows 11, 12)', async () => {
  const dsh = dshStub({ providers: { gw: { models: [{ id: 'a' }] }, anthropic: { modelOverrides: { one: { name: 'One' }, late: { name: 'Late' } } } } }, { discover: () => ({ kind: 'found', models: [{ id: 'one' }, { id: 'two' }] }) })
  await assert.rejects(removeModels(dsh, rowOf(dsh, 'gw'), ['a']), /only model there/)
  await addModels(dsh, rowOf(dsh, 'anthropic'), [{ id: 'new' }])
  assert.deepEqual(dsh.settings.providers.anthropic, { models: [{ id: 'one', name: 'One' }, { id: 'two' }, { id: 'late', name: 'Late' }, { id: 'new' }] }, 'its own list now, with all that was said of single models')
  await removeModels(dsh, rowOf(dsh, 'anthropic'), ['two'])
  assert.deepEqual(dsh.settings.providers.anthropic.models.map(({ id }) => id), ['one', 'late', 'new'])
  assert.deepEqual([rowOf(dsh, 'gw'), { configured: true, entry: { settingsNs: 'llm-deepseek' } }, undefined].map(namesModels), [true, false, false])

  // While dsh is asked for its models the settings may change: they are written as of before, so dsh refuses, and a provider that went stays away.
  const { store } = dsh.controller, { getSnapshot } = store, row = rowOf(dsh, 'anthropic')
  delete dsh.settings.providers.anthropic.models; await dsh.controller.load()
  dsh.operations.discoverModels = async () => { store.getSnapshot = () => { const now = getSnapshot(); return { ...now, namespaces: new Map([['llm-pi-ai', { ...now.namespaces.get('llm-pi-ai'), revision: 8 }]]) } }; return { kind: 'found', models: [{ id: 'one' }, { id: 'two' }] } }
  await removeModels(dsh, row, ['two'])
  assert.equal(dsh.calls.findLast(([what]) => what === 'write')[2], 7)
  delete dsh.settings.providers.anthropic; await dsh.controller.load()
  await assert.rejects(addModels(dsh, row, [{ id: 'x' }]), /no longer in the settings/)
  assert.equal(dsh.settings.providers.anthropic, undefined)
})

const two = () => { const own = (id) => ({ displayName: id, api: 'openai-completions', baseURL: `https://${id}.example`, models: [{ id: 'flash' }, { id: 'deepseek-a' }] }); return { one: own('one'), two: own('two'), three: { ...own('three'), models: [{ id: 'other' }] } } }
const lineOf = (id, ...models) => ({ id, name: id, left: { state: 'unknown' }, models: models.map((model) => ({ id: model, name: model })) })
const at = (provider, rest) => seller(provider, { steps: 30, cost: 2, rate: 90, wait: 500, step: 3000 }, { provider, ...rest })

test('a seller is measured with three calls one after another, and removed after a question (0178 rows 4, 12)', async () => {
  const dsh = dshStub({ providers: two() }), model = { ...FLASH, sellers: [at('one'), at('two', { used: false })] }
  let hold = Promise.withResolvers()
  const page = open(dsh, { facts: { models: [model], mixes: kinds(MIX) }, lines: [lineOf('one', 'flash'), lineOf('two', 'flash')], questions: { trial: () => hold.promise } })
  await page.press('1 of 2 sellers')
  page.pick('More about one', 'Measure speed'); assert.ok(page.text().includes('1 of 3…'), page.text())
  await page.press('Models'); await page.press('1 of 2 sellers'); page.pick('More about one', 'Measure speed') // it goes on meanwhile, and is not begun twice
  assert.ok(page.text().includes('1 of 3…'), 'seen again by who comes back')
  hold.resolve({})
  for (let i = 0; i < 9; i++) await settle()
  page.render()
  assert.deepEqual([page.asked.map(([path]) => path), page.text().includes('of 3…')], [Array(3).fill('trial'), false])
  page.pick('More about Flash', 'Measure all in use')
  for (let i = 0; i < 9; i++) await settle()
  page.render()
  assert.equal(page.asked.length, 6, 'not the one that is off')

  page.pick('More about one', 'Remove from one')
  assert.ok(page.text().includes('Remove Flash from one?') && page.text().includes('needs another model to go on'))
  await page.press('Remove')
  assert.deepEqual([dsh.settings.providers.one.models, dsh.settings.providers.two.models.length], [[{ id: 'deepseek-a' }], 2])
  page.stop()
})

test('a name no list has: the providers with others of its maker are asked, and who says yes gets it (0178 rows 6, 13)', async () => {
  const dsh = dshStub({ providers: two() }), index = () => ({ silent: [], models: [] }), entry = { id: 'deepseek-x', contextWindow: 9 }
  const check = ({ provider, model }) => provider === 'one' ? { has: true, offer: { id: model, of: 'deepseek/x', name: 'X', efforts: ['off'], others: 1, entry } } : { why: 'It has no model with this name' }
  const facts = { models: [{ ...FLASH, sellers: [at('one'), at('two')] }], mixes: kinds(MIX) }, lines = [lineOf('one', 'flash', 'deepseek-a'), lineOf('two', 'flash', 'deepseek-a'), lineOf('three', 'other')]
  const page = open(dsh, { facts, lines, questions: { index, check } }), turns = async () => { for (let i = 0; i < 6; i++) await settle(); page.render() }
  await page.press('Add a model'); await turns()
  await page.press('Add it by name')
  page.type('Name, as the provider writes it', 'deepseek-x')
  const boxes = () => nodes(page.tree).filter((n) => n.props.type === 'checkbox').map((n) => n.props.checked)
  assert.deepEqual(boxes(), [true, true, false])
  await page.press('Check'); await turns()
  assert.deepEqual([page.asked.filter(([path]) => path === 'check').map(([, body]) => body.provider), boxes()], [['one', 'two'], [true, false]])
  assert.ok(page.text().includes('It has no model with this name') && page.text().includes('You have it from 1 other.') && page.text().includes('1 model at 1 provider'), page.text())
  nodes(page.tree).filter((n) => n.type === 'button' && textOf(n).trim() === 'Add')[0].props.onClick(); await turns()
  assert.deepEqual([dsh.settings.providers.one.models.at(-1), dsh.settings.providers.two.models.length], [entry, 2])
  assert.ok(!page.text().includes('Add by name'))

  // From the page of a model: who does not list it can still be asked, alone.
  await page.press('2 sellers')
  await page.press('Add a seller'); await turns()
  assert.ok(page.text().includes('Who else sells Flash?') && page.text().includes('Does not list it'))
  await page.press('Ask three for it')
  assert.deepEqual(boxes(), [false, false, true])
  page.stop()
})

test('the models can be searched, and shown for one provider; Providers leads there (0178 rows 7, 8)', async () => {
  const other = { ...FLASH, id: 'z/glm', name: 'GLM', sellers: [at('two', { model: 'glm' })] }
  const page = open(dshStub({ providers: two() }), { facts: { models: [{ ...FLASH, sellers: [at('one')] }, other], mixes: kinds(MIX) }, lines: [lineOf('one', 'flash'), lineOf('two', 'glm')] })
  const shown = () => ['Flash', 'GLM'].filter((name) => nodes(page.tree).some((n) => n.type === 'button' && textOf(n).startsWith(name)))
  page.type('Search your models', 'gl'); assert.deepEqual(shown(), ['GLM'])
  page.type('Search your models', 'nothing'); assert.ok(page.text().includes('None of them is shown here.'))
  page.type('Search your models', '')
  nodes(page.tree).find((n) => n.props.role === 'tab' && textOf(n) === 'Providers').props.onClick(); page.render()
  nodes(page.tree).find((n) => n.props['aria-expanded'] !== undefined && textOf(n).startsWith('one')).props.onClick(); page.render()
  await page.press('Show the models of one')
  assert.deepEqual(shown(), ['Flash'])
  page.stop()
})

test('the price of a model at one provider: the list\'s or an own one, with its hours (0158 row 6, 0178)', async () => {
  const price = (miss, source, rest) => ({ miss, hit: miss / 10, output: miss * 4, hours: '', peakFactor: 1, source, ...rest }), auto = { hours: 'Mon-Fri 01:00-04:00', peakFactor: 2, except: ['2027-01-01'], hoursFrom: 'Qwen Cloud' }
  const listed = price(1.413, { kind: 'seller', name: 'Alibaba' }), timed = price(1, { kind: 'seller', name: 'Alibaba' }, auto)
  const page = async (its) => {
    const one = open(dshStub({ providers: two() }), { facts: { models: [{ ...FLASH, sellers: [at('one'), at('m', { provider: 'gw', market: 'M', seller: 'x' })] }], mixes: kinds(MIX) }, lines: [{ ...lineOf('one'), models: [{ id: 'flash', name: 'Flash', ...its }] }] })
    await one.press('2 sellers')
    assert.ok(!one.items('More about m').some((n) => textOf(n).startsWith('Change price')), 'sellers in a market set their own')
    one.pick('More about one', 'Change price')
    one.choose = (i) => { nodes(one.tree).filter((n) => n.props.type === 'radio')[i].props.onChange(); one.render() }
    return one
  }
  const first = await page({ price: listed, list: listed })
  first.choose(1); first.type('Input, dollars per million tokens', '1,20'); first.type('Cheaper or dearer hours, in UTC', '00:00-08:00')
  nodes(first.tree).find((n) => n.type === 'input' && n.props['aria-label']?.startsWith('Price in those hours')).props.onChange({ target: { value: '0.5' } }); first.render()
  await first.press('Save')
  assert.deepEqual(first.sent.pop(), ['price', { provider: 'one', model: 'flash', miss: 1.2, hit: 1.413 / 10, output: 1.413 * 4, hours: '00:00-08:00', peakFactor: 0.5 }])
  first.stop()
  const second = await page({ price: timed, list: timed })
  assert.ok(second.text().includes('Left empty: ') && second.text().includes('and not on Chinese public holidays.'))
  second.choose(1); second.choose(0); second.choose(1)
  await second.press('Save')
  assert.deepEqual(second.sent.pop(), ['price', { provider: 'one', model: 'flash', miss: 1, hit: 0.1, output: 4, hours: 'Mon-Fri 01:00-04:00', peakFactor: 2 }], 'an own price takes the hours along')
  second.stop()
  const third = await page({})
  assert.ok(third.text().includes('The first price of a model counts for its earlier calls too'))
  third.choose(0)
  await third.press('Save')
  assert.deepEqual(third.sent.pop(), ['price', { provider: 'one', model: 'flash', hours: '', peakFactor: 1 }], 'no price at all')
  third.stop()
})

test('removing: a model with two names goes at once, the only one stays, and what dsh has is asked about (0178 rows 11, 12)', async () => {
  const providers = { ...two(), one: { models: [{ id: 'flash' }, { id: 'z/flash' }] }, three: {} }, dsh = dshStub({ providers }, { discover: () => ({ kind: 'found', models: [{ id: 'flash' }, { id: 'b' }] }) })
  const model = { ...FLASH, sellers: [at('one'), at('one', { key: 'again', model: 'z/flash' }), at('two', { forbidden: true }), at('three')] }
  const page = open(dsh, { facts: { models: [model], mixes: kinds(MIX) }, lines: [] })
  await page.press('3 of 4 sellers')
  assert.deepEqual(page.items('More about two').map(textOf).map((text) => text.split(/(?<=Hide)/)[0].trim()), ['Hide', 'Remove from two…'], 'who the key does not allow is not measured')
  assert.ok(page.items('More about Flash').some((n) => textOf(n).includes('From 3 providers')))
  page.pick('More about Flash', 'Remove this model')
  assert.ok(['It leaves the settings of two, three', 'three has all models dsh knows of', 'It is the only model of one'].every((text) => page.text().includes(text)), page.text())
  await page.press('Remove'); for (let i = 0; i < 6; i++) await settle()
  page.render()
  assert.deepEqual(['one', 'two', 'three'].map((id) => dsh.settings.providers[id].models.map((one) => one.id)), [['flash', 'z/flash'], ['deepseek-a'], ['b']])
  assert.ok(!page.text().includes('It leaves the settings'))
  page.stop()
})
