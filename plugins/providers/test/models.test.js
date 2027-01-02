// One model with all who sell it, and what each costs and how fast it is (0177 rows 5, 6, 8, 11).
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { zstdCompressSync } from 'node:zlib'
import { cut } from '../host/list.js'
import { MARKETS, rulesFor } from '../host/markets.js'
import { claudeStyle, findEfforts, hasModel } from '../host/efforts.js'
import { canonical, costOf, effortEntry, foundOf, learn, modelsOf, paidOf, ranked, turnOf } from '../host/models.js'

const choose = (...given) => { const { fast: [fast], cheap: [cheap] } = ranked(...given); return { fast: fast?.key, cheap: cheap?.key } }
import { openWork, timed } from '../host/work.js'

const row = (input, cached, output, maker, name, options) => ({ cost: { input, output, cache_read: cached }, canonical_model_id: maker, name, ...options && { reasoning_options: options } })
const LEVELS = [{ type: 'toggle' }, { type: 'effort', values: ['low', 'high', 'max'] }]
const list = cut({
  deepseek: { name: 'DeepSeek', models: { 'deepseek-v4-flash': row(1, 0.02, 4, 'deepseek/deepseek-v4.1-flash-1214', 'DeepSeek V4 Flash', LEVELS) } },
  'alibaba-token-plan': { name: 'Plan', models: { 'deepseek-v4.1-flash': row(0, 0, 0, 'deepseek/deepseek-v4.1-flash-1214', 'DeepSeek V4.1 Flash', LEVELS) } },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`s${n}`, { name: `S${n}`, models: { [`deepseek/deepseek-v4.1-flash${n > 2 ? '-1214' : ''}`]: row(0.5, 0.01, 2, `deepseek/deepseek-v4.1-flash${n > 2 ? '-1214' : ''}`, `DeepSeek V4.1 Flash${n > 2 ? ' 1214' : ''}`) } }])),
})
const FLASH = 'deepseek/deepseek-v4.1-flash-1214'

test('a name is found by its seller\'s own list, then by everybody\'s, and a changed copy is another model', () => {
  const of = (provider, model, said = {}) => { const { id, name, unclear } = canonical(list, said, provider, model, 'Said'); return [id, name, ...unclear ? ['unclear'] : []] }
  assert.deepEqual(of('deepseek-account', 'deepseek-v4-flash'), [FLASH, 'DeepSeek V4.1 Flash 1214'])
  for (const model of ['deepseek-v4.1-flash-1214', 'deepseek-ai/DeepSeek-V4.1-Flash-1214', 'deepseek-v4-1-flash-1214-fp8', 'x/deepseek-v4.1-flash-1214:free']) assert.deepEqual(of('gateway', model), [FLASH, 'DeepSeek V4.1 Flash 1214'], model)
  assert.deepEqual(of('gateway', 'deepseek-v4.1-flash'), ['deepseek/deepseek-v4.1-flash', 'DeepSeek V4.1 Flash'], 'which version is not said')
  assert.deepEqual(of('gateway', 'deepseek-v4.1-flash-1214-abliterated'), [`${FLASH}-abliterated`, 'DeepSeek V4.1 Flash 1214 abliterated'])
  assert.deepEqual(of('gateway', 'deepseek-v4.1-flash-abliterated-1214:free'), [`${FLASH}-abliterated`, 'DeepSeek V4.1 Flash 1214 abliterated'])
  assert.deepEqual(of('gateway', 'ds-turbo'), ['gateway/ds-turbo', 'Said', 'unclear'])
  assert.deepEqual(canonical(list, {}, 'gateway', 'my-ds', 'deepseek v4.1 flash 1214').id, FLASH, 'by the name people read')
  // 'fast' and 'thinking' may be another model, and a word in the maker's own name makes no copy.
  for (const model of ['deepseek-v4.1-flash-1214-fast', 'deepseek-v4.1-flash-1214-thinking']) assert.equal(of('gateway', model)[2], 'unclear')
  const venice = cut({ ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`p${n}`, { name: 'P', models: { 'venice-uncensored': row(1, 1, 1, 'venice/venice-uncensored', 'Venice Uncensored') } }])) })
  for (const provider of ['p1', 'gateway']) assert.deepEqual(canonical(venice, {}, provider, 'venice-uncensored').id, 'venice/venice-uncensored')
  assert.deepEqual(of('gateway', 'ds-turbo', { 'gateway/ds-turbo': FLASH }), [FLASH, 'DeepSeek V4.1 Flash 1214'])
  assert.deepEqual(canonical(list, {}, 'gateway', 'deepseek-v4.1-flash-1214').efforts, ['off', 'low', 'high', 'max'])
  assert.deepEqual(canonical(list, { 'gateway/odd': 'gateway/odd' }, 'gateway', 'odd', 'Odd Model'), { id: 'gateway/odd', name: 'Odd Model' }, 'one of its own keeps its name')
  assert.deepEqual(canonical({}, {}, 'gateway', 'm', 'M'), { id: 'gateway/m', name: 'M', unclear: true }, 'without a list')
})

test('the facts of a model: the maker\'s own words first, and a changed copy has no words, date or scores of its maker\'s model', () => {
  const about = { description: 'By a seller', release_date: '2026-12-14', knowledge: '2025-05', open_weights: true, modalities: { input: ['image', 'text', 'smell'] } }
  const rows = (n) => ({ name: 'P', models: { 'm-1': { ...row(1, 1, 1, 'maker/m-1', 'M 1'), ...about } } }), book = cut({ ...Object.fromEntries(Array.from({ length: 10 }, (_, n) => [`p${n}`, rows(n)])), maker: { name: 'Maker', models: { 'm-1': { ...row(1, 1, 1, 'maker/m-1', 'M 1'), ...about, description: 'By its maker', release_date: 'soon' } } } })
  assert.deepEqual(canonical(book, {}, 'gateway', 'm-1'), { id: 'maker/m-1', name: 'M 1', takes: ['text', 'image'], text: 'By its maker', released: '2026-12-14', knows: '2025-05', open: true })
  const scores = { 'the-maker/m.1': { general: 40 } }, groups = [{ id: 'gateway', name: 'Gateway', models: [{ id: 'm-1' }, { id: 'm-1-abliterated' }] }]
  const [plain, copy] = modelsOf({ groups, lists: { prices: book, scores }, now: NOW })
  assert.deepEqual([plain.scores, copy.scores, copy.name, copy.text, copy.released, copy.open], [{ general: 40 }, undefined, 'M 1 abliterated', undefined, undefined, true])
  const twice = { ...scores, 'other/m-1': { general: 1 } }
  assert.equal(modelsOf({ groups, lists: { prices: book, scores: twice }, now: NOW })[0].scores, undefined, 'two models of this name')
})

const NOW = Date.parse('2027-01-01T12:00:00Z'), HOUR = 3600_000

test('levels come from the list only where it names one: a switch alone does not, and a model that cannot think has none', () => {
  const ten = (model) => cut(Object.fromEntries(Array.from({ length: 10 }, (_, n) => [`p${n}`, { name: 'P', models: { m: { ...row(1, 1, 1, 'maker/m', 'M'), ...model } } }]))).p0.models.m[4].efforts
  assert.deepEqual([ten({ reasoning: true, reasoning_options: [{ type: 'toggle' }] }), ten({ reasoning: true, reasoning_options: LEVELS }), ten({ reasoning: false }), ten({})], [undefined, ['off', 'low', 'high', 'max'], ['off'], undefined])
})

test('a trial says how fast a seller is until enough own steps do, and nothing of the work', () => {
  const tried = steps(3, { kind: 'trial', wait: 500, write: 1000, out: 300 }), who = { provider: 'gateway', model: 'm' }
  const few = learn([...tried, ...steps(2)], NOW).of(who, 'threads')
  assert.deepEqual([few.steps, few.wait, few.rate, few.reuse], [2, 500, 300, undefined])
  assert.deepEqual(learn(tried.slice(1), NOW).of(who, 'threads'), { steps: 0 })
  const many = learn([...tried, ...steps(20)], NOW)
  assert.deepEqual([many.of(who, 'threads').rate, many.of(who, 'threads').wait, many.mixes.threads.calls], [200, 1000, 20])
})

test('how fast a seller is: just measured, then twenty own steps, its market, measured earlier, a few own ones (0178 row 3)', () => {
  const who = { provider: 'gateway', model: 'm' }, market = { wait: 9, rate: 900 }, tried = (at) => steps(3, { kind: 'trial', at, wait: 500, write: 1000, out: 300 })
  const of = (rows, said) => { const { rate, guess, measured } = learn(rows, NOW).of(who, 'threads', said); return [Math.round(rate), guess, measured] }
  assert.deepEqual(of([...steps(20), ...tried(NOW - 60_000)], market), [300, true, NOW - 60_000])
  assert.deepEqual(of([...steps(20), ...tried(NOW - 2 * HOUR)], market), [200, undefined, undefined])
  assert.deepEqual(of([...steps(19), ...tried(NOW - 2 * HOUR)], market), [900, true, undefined])
  assert.deepEqual(of([...steps(19), ...tried(NOW - 2 * HOUR)]), [300, true, NOW - 2 * HOUR])
  assert.deepEqual(of(steps(3)), [200, true, undefined])
  const whole = learn(steps(3, { wait: 2000, write: 0, out: 200 }), NOW).of(who, 'threads')
  assert.deepEqual([whole.wait, whole.rate], [0, 100], 'an answer in one piece: all its time is writing')
})

test('a price with hours says what part is paid now, until when, and what then (0178 row 5)', () => {
  const at = (text) => Date.parse(`${text}Z`), peak = { hours: 'Mon-Fri 01:00-04:00, 06:00-10:00', peakFactor: 2 }, say = (price, now) => { const { part, at, then } = turnOf(price, now) ?? {}; return [part, at && new Date(at).toISOString().slice(0, 16), then] }
  assert.deepEqual(say(peak, at('2027-01-08T16:00')), [0.5, '2027-01-11T01:00', 1], 'Friday evening: half until Monday')
  assert.deepEqual(say(peak, at('2027-01-11T02:10')), [1, '2027-01-11T04:00', 0.5])
  assert.deepEqual(say({ ...peak, except: ['2027-01-11', '2027-01-12'] }, at('2027-01-08T16:00')), [0.5, '2027-01-13T01:00', 1], 'holidays')
  assert.deepEqual(say({ hours: '14:00-00:00', peakFactor: 0.4 }, at('2027-01-08T16:00')), [0.4, '2027-01-09T00:00', 1], 'a cheap night')
  assert.deepEqual([turnOf({ hours: '', peakFactor: 1 }, NOW), turnOf({ hours: '14:00-00:00', peakFactor: 1 }, NOW), turnOf(undefined, NOW)], [undefined, undefined, undefined])
  assert.deepEqual(say({ hours: '00:00-24:00', peakFactor: 2 }, NOW), [1, undefined, undefined], 'always')
})

test('a provider is asked for a model it does not list, in the style it has, and says why not (0178 row 6)', async () => {
  const seen = [], server = (answers) => async (url, { headers, body }) => { seen.push([url, headers, JSON.parse(body).model]); const [status, text = status === 200 ? url.endsWith('/messages') ? 'event: message_start\ndata: {"type":"message_start"}\n\n' : 'data: {"choices":[{}]}\n\ndata: [DONE]' : '{}'] = answers.shift(); return new Response(text, { status }) }
  const ask = async (answers, more) => { seen.length = 0; return hasModel({ baseURL: 'https://api.example.ai/v1/', key: 'made-up', model: 'new-1', ...more }, server(answers)) }
  assert.deepEqual(await ask([[200]]), { has: true })
  assert.deepEqual([seen[0][0], seen[0][1].authorization, seen[0][2]], ['https://api.example.ai/v1/chat/completions', 'Bearer made-up', 'new-1'])
  assert.deepEqual(await ask([[404], [200]]), { has: true })
  assert.deepEqual([seen[1][0], seen[1][1]['x-api-key'], seen[1][1].authorization], ['https://api.example.ai/v1/v1/messages', 'made-up', undefined])
  const api = 'openai-completions', why = async (...given) => (await ask(...given)).why
  assert.deepEqual([await why([[404], [401]]), await why([[400]], { api }), await why([[200, '{}']], { api }), await why([[200, '<html>']], { api }), await why([[200, '{"choices":null}']], { api })], Array(5).fill('It has no model with this name'), 'the first style says it, and only an answer is a yes')
  assert.deepEqual([await why([[401], [404]]), await why([[401]], { api, key: undefined }), await why([[429]], { api: 'openai-responses' }), await why([[403]], { api: 'anthropic-messages' })], ['The key was refused', 'It wants a key, and dsh has none for it that can be used here', 'It is busy now. Try again later', 'Your key may not use it'])
  assert.deepEqual([await why([[400, '{"error":{"message":"made-up may not\\nstream"}}']], { api }), await why([[200, '{"code":404,"msg":"no such thing"}']], { api })], ['It said: … may not stream', 'It said: no such thing'])
  assert.deepEqual(await ask([[200]], { baseURL: 'https://api.anthropic.com', headers: { 'x-team': 'a' } }), { has: true })
  assert.deepEqual([seen[0][0], seen[0][1]['x-team']], ['https://api.anthropic.com/v1/messages', 'a'])
  assert.match(await why([], { baseURL: 'https://generativelanguage.googleapis.com/v1beta' }), /cannot be asked/)
  assert.match((await ask([], { api: 'google-generative-ai' })).why, /cannot be asked/)
  assert.match((await ask([], { baseURL: undefined })).why, /no address/)
  assert.equal(seen.length, 0)
})

test('models are asked in Claude\'s style only where Claude and the others answer in it', async () => {
  const seen = [], ask = (models, has = () => true, baseURL = 'https://api.example.ai/api/v1/') => claudeStyle({ baseURL, key: 'made-up', models }, async (url, { body }) => {
    const { model } = JSON.parse(body); seen.push([url, model])
    return has(model) ? new Response('event: message_start\ndata: {"type":"message_start"}\n\n') : new Response('{}', { status: 404 })
  })
  assert.deepEqual(await ask(['gpt-6', 'claude-opus-5-6', 'claude-sonnet-4-6']), { baseURL: 'https://api.example.ai/api', adaptive: true })
  assert.deepEqual(seen, [['https://api.example.ai/api/v1/messages', 'claude-opus-5-6'], ['https://api.example.ai/api/v1/messages', 'gpt-6']])
  for (const [id, adaptive] of [['claude-opus-4-20250514', false], ['claude-haiku-4-5', false], ['claude-3-5-sonnet', false], ['anthropic/claude-sonnet-4.6', true], ['claude-fable-5', true], ['anthropic/claude-4.6-sonnet', true], ['claude-4-6-sonnet-20260101', true], ['claude-5-sonnet', true], ['claude-4.5-sonnet', false], ['claude-4-sonnet-20250514', false], ['claude-3-5-sonnet-20241022', false], ['claude-opus-latest', false]]) assert.equal((await ask([id])).adaptive, adaptive, id)
  assert.deepEqual(await ask(['claude-opus-5-6'], () => false), { why: "It does not serve claude-opus-5-6 in Claude's format" })
  assert.match((await ask(['claude-opus-5-6', 'gpt-6'], (model) => model !== 'gpt-6')).why, /but not gpt-6.*Add it once more/)
  assert.match((await ask(['gpt-6'])).why, /no Claude model/)
})

test('what was paid counts a call whose seller is not known at the market\'s own price, and a plan nothing', () => {
  const step = (provider, seller) => ({ at: NOW - HOUR, provider, model: 'm', ...seller && { seller }, fresh: 1e6, cached: 0, out: 0 }), price = { miss: 1, hit: 0, output: 1, hours: '', peakFactor: 1 }
  const models = [{ sellers: [{ key: JSON.stringify(['swap', 'm', 'marin']), price: { ...price, miss: 3 } }] }], plain = [{ provider: 'swap', model: 'm', ...price }, { provider: 'qwen-token-plan-individual', model: 'm', ...price }, { provider: 'mute', model: 'm' }]
  assert.deepEqual(paidOf([step('swap', 'marin'), step('swap'), step('qwen-token-plan-individual'), step('mute')], models, plain, NOW), { swap: 4 })
})
const steps = (n, step) => Array.from({ length: n }, (_, i) => ({ at: NOW - HOUR - i, kind: 'threads', provider: 'gateway', model: 'm', wait: 1000, write: 2000, fresh: 10, cached: 980, out: 400, ...step }))

test('cost and speed are learned from the owner\'s calls, for each kind of work, and only from enough of them', () => {
  const few = learn(steps(19), NOW)
  assert.deepEqual(few.of({ provider: 'gateway', model: 'm' }, 'threads'), { steps: 19, wait: 1000, rate: 200, guess: true }, 'a few steps say about how fast it is (0178 row 3)')
  assert.deepEqual(learn(steps(2), NOW).of({ provider: 'gateway', model: 'm' }, 'threads'), { steps: 2 })
  assert.equal(few.mixes.threads.own, undefined)
  const { mixes, of } = learn([...steps(200), ...steps(20, { provider: 'other', wait: 5000, fresh: 198, cached: 792 }), ...steps(50, { at: NOW - 30 * HOUR, wait: 9000 }), ...steps(500, { at: NOW - 200 * HOUR, wait: 1, kind: 'chats' })], NOW)
  assert.equal(mixes.threads.own, true)
  assert.equal(Math.round(mixes.threads.out), 29)
  assert.equal(mixes.chats.own, undefined, 'older than a week')
  assert.deepEqual(of({ provider: 'gateway', model: 'm' }, 'threads'), { steps: 250, wait: 1000, rate: 200, reuse: 980 / 990 }, 'the last day alone when it has enough')
  assert.deepEqual(of({ provider: 'gateway', model: 'm' }, 'reviews'), { steps: 0, wait: 1000, rate: 200, guess: true }, 'its speed in other work, but not what it reuses')
  assert.equal(of({ provider: 'other', model: 'm' }, 'threads').reuse, 0.8)
  assert.deepEqual(of({ provider: 'gateway', model: 'm', seller: 'marin' }, 'threads'), { steps: 0 })
  const short = learn([...steps(20, { out: 5 }), ...steps(30, { at: NOW - 48 * HOUR })], NOW).of({ provider: 'gateway', model: 'm' }, 'threads')
  assert.equal(short.rate, 200, 'answers too short to time say nothing about the writing, so the week counts')
  const price = { miss: 1, hit: 0.1, output: 4 }, mix = { fresh: 2, cached: 97, out: 1 }
  assert.equal(costOf(price, mix).toFixed(2), '15.70')
  assert.equal(costOf(price, mix, 0.5).toFixed(2), '58.45', 'what is not reused is new input')
})

test('a model has all its sellers, those in a market by name, with the levels each takes', () => {
  const groups = [
    { id: 'deepseek-account', name: 'DeepSeek', models: [{ id: 'deepseek-v4-flash', name: 'x', efforts: ['off', 'low', 'high', 'max'] }] },
    { id: 'qwen-token-plan-individual', name: 'Plan', models: [{ id: 'deepseek-v4.1-flash', name: 'x', efforts: ['off', 'high'] }] },
    { id: 'market', name: 'AI Exchange', models: [{ id: 'deepseek-v4.1-flash-1214', name: 'x', efforts: ['off', 'low', 'high'] }] },
    { id: 'mine', name: 'Mine', models: [{ id: 'ds-turbo', name: 'Turbo' }] },
  ]
  const offers = { market: { 'deepseek-v4.1-flash-1214': [{ seller: 'marin', name: 'Marin', price: { miss: 0.06, hit: 0, output: 0.22 }, keeps: false, guess: { wait: 500, rate: 100 } }, { seller: 'bare', price: { miss: 1, hit: 1, output: 1 }, keeps: true, efforts: ['none'] }] } }
  const off = JSON.stringify(['market', 'deepseek-v4.1-flash-1214', 'bare'])
  const models = modelsOf({ groups, lists: { prices: list }, offers, kept: { own: [], same: {}, off: [off] }, now: NOW })
  assert.deepEqual(models.map(({ id, unclear, sellers }) => [id, unclear, sellers.map(({ name, used, plan, efforts }) => [name, used, plan, efforts?.join()])]), [
    [FLASH, undefined, [['DeepSeek', true, undefined, 'off,low,high,max'], ['Plan', true, true, 'off,high'], ['Marin', true, undefined, 'off,low,high'], ['bare', false, undefined, 'off']]],
    ['mine/ds-turbo', true, [['Mine', true, undefined, undefined]]],
  ])
  const [{ sellers, maker }, { sellers: [unknown] }] = models, marin = sellers[2].kinds
  assert.equal(marin.threads.cost.toFixed(3), '0.194')
  assert.equal(marin.small.cost.toFixed(2), '7.60')
  assert.deepEqual([marin.threads.step, marin.threads.guess], [500 + 3700, true])
  assert.equal(maker.threads.toFixed(2), '5.36')
  // Without its offers the market would pick a seller itself, maybe the one that is switched off.
  const closed = (offers) => modelsOf({ groups, lists: { prices: list }, offers, kept: { off: [off] }, now: NOW })[0].sellers.find(({ provider }) => provider === 'market')
  assert.deepEqual([closed({ market: {} }).seller, closed({ market: {} }).used], [undefined, false])
  const day = modelsOf({ groups, lists: { prices: list }, offers, learned: learn(steps(30, { provider: 'mine', model: 'ds-turbo', kind: 'chats' }), NOW), now: NOW })[1].sellers[0].kinds
  assert.deepEqual([day.chats.guess, day.threads.guess], [undefined, true], 'speed from other work is only about right')
  assert.deepEqual([unknown.price, unknown.kinds.threads], [undefined, { steps: 0 }], 'nothing is made up')
})

test('Fast is the quickest below its part of the maker\'s price, Cheap the cheapest that is not too slow, a plan first (0177 row 7)', () => {
  const seller = (key, cost, step, more) => ({ key, used: true, kinds: { threads: { cost, step } }, ...more })
  const of = (sellers, maker = 10, limits) => { const { fast, cheap } = choose({ sellers, ...maker && { maker: { threads: maker } } }, 'threads', limits); return [fast, cheap] }
  const all = [seller('maker', 10, 1), seller('quick', 4, 2), seller('mid', 2, 3), seller('slow', 0.5, 7)]
  assert.deepEqual(of(all), ['quick', 'mid'], 'the maker costs more than half, the slow one is more than 3 times slower')
  assert.deepEqual(of(all, 10, { fast: 100, cheap: 10 }), ['maker', 'slow'])
  assert.deepEqual(of([...all, seller('plan', 9, 3, { plan: true })]), ['quick', 'plan'], 'what is paid by the month costs nothing more')
  assert.deepEqual(of([...all, seller('off', 1, 1, { used: false }), seller('shut', 1, 1, { forbidden: true }), seller('mute', undefined, 1)]), ['quick', 'mid'])
  assert.deepEqual(of(all, null), ['mid', 'mid'], 'without a maker\'s price nobody above the middle one')
  assert.deepEqual(of([seller('maker', 10, 1), seller('near', 8, 1.5), seller('slow', 1, 9)]), ['slow', 'slow'], 'Cheap is never the dearer lane')
  assert.deepEqual(of([seller('only', 9, 1)]), ['only', 'only'], 'one seller is better than none')
  assert.deepEqual(of([seller('a', 3, undefined), seller('b', 2, undefined)]), ['b', 'b'])
  assert.deepEqual(of([]), [undefined, undefined])
})

test('a model that is found says what it is and costs, and comes with its entry for dsh\'s settings', () => {
  const all = modelsOf({ groups: [{ id: 'qwen-token-plan-individual', name: 'Plan', models: [{ id: 'deepseek-v4.1-flash', name: 'x' }] }], lists: { prices: list }, now: NOW })
  const [flash, own] = foundOf({ provider: 'new', given: [{ id: 'x/deepseek-v4.1-flash-1214', contextWindow: 1000 }, { id: 'odd', name: 'Odd' }], lists: { prices: list }, all, now: NOW })
  assert.deepEqual([flash.name, flash.others, flash.inPlan, flash.guess, flash.unclear], ['DeepSeek V4.1 Flash 1214', 1, true, true, undefined])
  assert.deepEqual(flash.entry, { id: 'x/deepseek-v4.1-flash-1214', name: 'DeepSeek V4.1 Flash 1214', contextWindow: 1000, reasoningEfforts: { off: null, low: 'low', high: 'high', max: 'max' } })
  assert.equal(typeof flash.cost.threads, 'number')
  assert.deepEqual(own, { id: 'odd', of: 'new/odd', name: 'Odd', unclear: true, entry: { id: 'odd', name: 'Odd' } })
})

test('levels are asked for one by one, and a server that takes any says so', async () => {
  const server = (takes, seen = []) => Object.assign(async (url, { headers, body }) => { const { reasoning_effort: level, ...rest } = JSON.parse(body); seen.push([url, headers.authorization, level, rest.max_tokens]); return new Response('{}', { status: takes(level) }) }, { seen })
  const target = { baseURL: 'https://api.example.ai/v1/', key: 'made-up', model: 'm' }, known = server((level) => [undefined, 'none', 'low', 'high'].includes(level) ? 200 : 400)
  assert.deepEqual(await findEfforts(target, known), { efforts: ['off', 'low', 'high'] })
  assert.deepEqual(known.seen[0], ['https://api.example.ai/v1/chat/completions', 'Bearer made-up', undefined, 16])
  assert.equal(known.seen.length, 9)
  const deaf = server(() => 200)
  assert.match((await findEfforts(target, deaf)).why, /any level/)
  assert.equal(deaf.seen.length, 2)
  assert.match((await findEfforts({ ...target, api: 'anthropic-messages' }, deaf)).why, /no levels/)
  await assert.rejects(findEfforts(target, server(() => 401)), /key was refused/)
  await assert.rejects(findEfforts(target, server((level) => level ? 429 : 200)), /answered 429/)
  await assert.rejects(findEfforts({ ...target, baseURL: 'file:///etc' }, deaf), /https/)
  assert.deepEqual([effortEntry(['off', 'max']), effortEntry(['off', 'max'], 'none'), effortEntry(['off'], 'none')], [{ off: null, max: 'max' }, { off: 'none', max: 'max' }, false])
})

test('AI Exchange names its sellers, their prices with its fee, and whom the key leaves out', async () => {
  const offer = (slug, miss, more) => ({ served_model: 'flash', provider_slug: slug, service_tier: 'standard', billing_schema: { rate_uncached_input: miss, rate_cache_read: null, rate_generation: 1, fixed_fee: 0 }, attribution: [{ claim: 'zero_retention' }], ...more })
  const asked = [], items = [offer('marin', 2), offer('marin', 1), offer('asari-ai', 3, { display_name: 'Asari AI', service_tier: 'flex', attribution: [], reasoning_efforts: ['none'] }), offer('odd', 1, { synthetic: true }), offer('fee', 1, { billing_schema: { rate_uncached_input: 1, rate_generation: 1, fixed_fee: 2 } }), offer('marin', 1, { served_model: 'other' }), offer('bad name"', 1)]
  const fetch = async (url, init) => {
    asked.push([new URL(url).pathname, init.headers?.authorization])
    if (url.endsWith('/throughput')) return Response.json([{ slug: 'marin', served_model: 'flash', samples: 90, median_tokens_per_sec: 115, median_first_event_ms: 515 }, { slug: 'asari-ai', served_model: 'flash', samples: 90, median_tokens_per_sec: 1, median_first_event_ms: 1 }])
    if (url.endsWith('/dry-run')) return Response.json({ excluded: [{ provider: 'asari-ai', reason: 'provider_not_allowed' }, { provider: 'marin', reason: 'recently_failed' }] })
    return new Response(`event: message\ndata: ${JSON.stringify({ result: { structuredContent: { items } } })}\n\n`)
  }
  const { sellers } = MARKETS['router.inference.ai.exchange']
  assert.deepEqual(await sellers('made-up', fetch, ['flash', 'gone']), { flash: [
    { seller: 'marin', price: { miss: 1.05, hit: 1.05, output: 1.05 }, keeps: false, guess: { wait: 515, rate: 115 } },
    { seller: 'asari-ai flex', name: 'Asari AI flex', price: { miss: 3.15, hit: 3.15, output: 1.05 }, keeps: true, efforts: ['none'], forbidden: true }] })
  assert.deepEqual(asked.map(([path, key]) => [path, key]), [['/mcp', 'Bearer made-up'], ['/v1/exchange/throughput', undefined], ['/v1/exchange/dry-run', 'Bearer made-up']])
  // When no dry run answers, whom the key leaves out is still known from before.
  const mute = async (url, init) => url.endsWith('/dry-run') ? new Response('', { status: 500 }) : fetch(url, init), shut = async (before) => (await sellers('made-up', mute, ['flash'], before)).flash.map(({ forbidden }) => forbidden)
  assert.deepEqual([await shut({ flash: [{ seller: 'asari-ai', forbidden: true }] }), await shut()], [[undefined, true], [undefined, undefined]])
  // When the exchange does not say how fast they are, its last answer counts.
  const slow = async (url, init) => url.endsWith('/throughput') ? new Response('', { status: 503 }) : fetch(url, init), known = { wait: 1, rate: 2 }
  assert.deepEqual((await sellers('made-up', slow, ['flash'], { flash: [{ seller: 'marin', guess: known }] })).flash.map(({ guess }) => guess), [known, undefined])
  assert.equal(await sellers('no', async () => new Response('', { status: 401 }), ['flash']), undefined)
  assert.deepEqual(rulesFor('asari-ai flex'), { candidates: { providers: { allow: ['asari-ai'] }, service_tier: 'flex' } })
})

test('calls are written down by day without a text, and old days go', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hookah-calls-')), work = openWork(root), now = Date.now()
  writeFileSync(join(root, 'calls', '2020-01-01.jsonl'), '{}\n')
  writeFileSync(join(root, 'calls', 'mine.txt'), 'x')
  async function* chunks(reason) {
    yield { type: 'block-start' }
    yield { type: 'text-delta', text: 'secret' }
    yield { type: 'usage', usage: { inputTokens: 3, cacheWriteTokens: 2, cacheReadTokens: 7, outputTokens: 4 } }
    yield { type: 'finish', reason: { kind: reason } }
  }
  let heard = 0
  for (const reason of ['stop', 'error', 'aborted']) for await (const chunk of timed(chunks(reason), (step) => work.add({ ...step, kind: 'chats', provider: 'p', model: 'm' }))) heard += chunk.type === 'finish'
  assert.equal(heard, 3)
  const [{ at, wait, write, ...step }, ...more] = work.steps(now)
  assert.deepEqual([step, more.length], [{ fresh: 5, cached: 7, out: 4, kind: 'chats', provider: 'p', model: 'm' }, 0])
  assert.ok(at >= now && wait >= 0 && write >= 0)
  work.add({ at: now, kind: 'chats' })
  assert.equal(work.steps(now).length, 2, 'what was added since is read too')
  assert.deepEqual(readdirSync(join(root, 'calls')).filter((name) => /2020|mine/.test(name)), ['mine.txt'])
})

test('a call that thinks out of sight wrote all the time it took (0178)', async () => {
  const call = async (out, ...pieces) => {
    let said
    async function* chunks() { await new Promise((done) => setTimeout(done, 60)); yield* pieces; yield { type: 'usage', usage: { outputTokens: out } }; yield { type: 'finish', reason: { kind: 'stop' } } }
    for await (const _ of timed(chunks(), (step) => { said = step }));
    return said
  }
  const hidden = await call(400, { type: 'text-delta', text: 'x'.repeat(90) })
  assert.ok(hidden.wait === 0 && hidden.write >= 50, JSON.stringify(hidden))
  for (const piece of [{ type: 'text-delta', text: 'x'.repeat(1800) }, { type: 'tool-call-delta', argumentsDelta: 'x'.repeat(1800) }]) {
    const open = await call(400, piece)
    assert.ok(open.wait >= 50 && open.write < 50, JSON.stringify(open))
  }
})

test('calls from before they were written down come out of dsh\'s sessions, once', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hookah-past-')), sessions = join(root, 'sessions'), work = openWork(root), now = Date.now()
  const put = (id, ...events) => { mkdirSync(join(sessions, 'space', id), { recursive: true }); writeFileSync(join(sessions, 'space', id, 'session.v4.jsonl.zstd'), zstdCompressSync(events.map(([type, time, data]) => JSON.stringify({ type, seq: 1, time, data })).join('\n') + '\n')) }
  const answer = (time, first, provider = 'p') => ['assistant/message', time, { message: { source: { provider, model: 'm' }, content: 'secret' }, usage: { inputTokens: 1, cacheReadTokens: 2, outputTokens: 3 }, stream: [{ type: 'chunk', time: first }] }]
  const old = [['step/start', now - 9000, {}], answer(now - 8000, now - 8700)]
  put('a', ...old, ['step/start', now - 7000, {}], ['llm/retry-started', now - 6000, {}], answer(now - 5000, now - 5500), ['step/start', now - 4000, {}], answer(now - 3900, now - 3950, 'hookah-fast'), ['step/start', now - 1000, {}], answer(now - 900, now - 950))
  put('fork', ...old, ['step/start', now - 9 * 86400_000, {}], answer(now - 9 * 86400_000 + 5, now - 9 * 86400_000 + 1))
  mkdirSync(join(sessions, 'space', 'bad')); writeFileSync(join(sessions, 'space', 'bad', 'session.v4.jsonl.zstd'), 'no')
  work.add({ at: now - 2000, kind: 'chats' })
  for (let i = 0; i < 2; i++) await work.past(sessions, (id) => `kind of ${['a', 'fork'].includes(id)}`, now)
  const same = { fresh: 1, cached: 2, out: 3, provider: 'p', model: 'm', kind: 'kind of true' }
  assert.deepEqual(work.steps(now).slice(1).sort((a, b) => a.at - b.at), [{ at: now - 9000, wait: 300, write: 700, ...same }, { at: now - 6000, wait: 500, write: 500, ...same }])
})
