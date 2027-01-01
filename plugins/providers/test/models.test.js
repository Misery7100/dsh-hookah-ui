// One model with all who sell it, and what each costs and how fast it is (0177 rows 5, 6, 8, 11).
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { cut } from '../host/list.js'
import { MARKETS, rulesFor } from '../host/markets.js'
import { canonical, costOf, learn, modelsOf } from '../host/models.js'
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
  assert.deepEqual(canonical({}, {}, 'gateway', 'm', 'M'), { id: 'gateway/m', name: 'M', unclear: true }, 'without a list')
})

const NOW = Date.parse('2027-01-01T12:00:00Z'), HOUR = 3600_000
const steps = (n, step) => Array.from({ length: n }, (_, i) => ({ at: NOW - HOUR - i, kind: 'threads', provider: 'gateway', model: 'm', wait: 1000, write: 2000, fresh: 10, cached: 980, out: 400, ...step }))

test('cost and speed are learned from the owner\'s calls, for each kind of work, and only from enough of them', () => {
  const few = learn(steps(19), NOW)
  assert.deepEqual(few.of({ provider: 'gateway', model: 'm' }, 'threads'), { steps: 19 })
  assert.equal(few.mixes.threads.own, undefined)
  const { mixes, of } = learn([...steps(200), ...steps(20, { provider: 'other', wait: 5000, fresh: 198, cached: 792 }), ...steps(50, { at: NOW - 30 * HOUR, wait: 9000 }), ...steps(500, { at: NOW - 200 * HOUR, wait: 1, kind: 'chats' })], NOW)
  assert.equal(mixes.threads.own, true)
  assert.equal(Math.round(mixes.threads.out), 29)
  assert.equal(mixes.chats.own, undefined, 'older than a week')
  assert.deepEqual(of({ provider: 'gateway', model: 'm' }, 'threads'), { steps: 250, wait: 1000, rate: 200, reuse: 980 / 990 }, 'the last day alone when it has enough')
  assert.deepEqual(of({ provider: 'gateway', model: 'm' }, 'reviews'), { steps: 0, wait: 1000, rate: 200 }, 'its speed in other work, but not what it reuses')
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
  const offers = { market: { 'deepseek-v4.1-flash-1214': [{ seller: 'marin', price: { miss: 0.06, hit: 0, output: 0.22 }, keeps: false, guess: { wait: 500, rate: 100 } }, { seller: 'bare', price: { miss: 1, hit: 1, output: 1 }, keeps: true, efforts: ['none'] }] } }
  const off = JSON.stringify(['market', 'deepseek-v4.1-flash-1214', 'bare'])
  const models = modelsOf({ groups, lists: { prices: list }, offers, kept: { own: [], same: {}, off: [off] }, now: NOW })
  assert.deepEqual(models.map(({ id, unclear, sellers }) => [id, unclear, sellers.map(({ name, used, plan, efforts }) => [name, used, plan, efforts?.join()])]), [
    [FLASH, undefined, [['DeepSeek', true, undefined, 'off,low,high,max'], ['Plan', true, true, 'off,high'], ['marin', true, undefined, 'off,low,high'], ['bare', false, undefined, 'off']]],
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

test('AI Exchange names its sellers, their prices with its fee, and whom the key leaves out', async () => {
  const offer = (slug, miss, more) => ({ served_model: 'flash', provider_slug: slug, service_tier: 'standard', billing_schema: { rate_uncached_input: miss, rate_cache_read: null, rate_generation: 1, fixed_fee: 0 }, attribution: [{ claim: 'zero_retention' }], ...more })
  const asked = [], items = [offer('marin', 2), offer('marin', 1), offer('asari-ai', 3, { service_tier: 'flex', attribution: [], reasoning_efforts: ['none'] }), offer('odd', 1, { synthetic: true }), offer('fee', 1, { billing_schema: { rate_uncached_input: 1, rate_generation: 1, fixed_fee: 2 } }), offer('marin', 1, { served_model: 'other' }), offer('bad name"', 1)]
  const fetch = async (url, init) => {
    asked.push([new URL(url).pathname, init.headers?.authorization])
    if (url.endsWith('/throughput')) return Response.json([{ slug: 'marin', served_model: 'flash', samples: 90, median_tokens_per_sec: 115, median_first_event_ms: 515 }, { slug: 'asari-ai', served_model: 'flash', samples: 90, median_tokens_per_sec: 1, median_first_event_ms: 1 }])
    if (url.endsWith('/dry-run')) return Response.json({ excluded: [{ provider: 'asari-ai', reason: 'provider_not_allowed' }, { provider: 'marin', reason: 'recently_failed' }] })
    return new Response(`event: message\ndata: ${JSON.stringify({ result: { structuredContent: { items } } })}\n\n`)
  }
  const { sellers } = MARKETS['router.inference.ai.exchange']
  assert.deepEqual(await sellers('made-up', fetch, ['flash', 'gone']), { flash: [
    { seller: 'marin', price: { miss: 1.05, hit: 1.05, output: 1.05 }, keeps: false, guess: { wait: 515, rate: 115 } },
    { seller: 'asari-ai flex', price: { miss: 3.15, hit: 3.15, output: 1.05 }, keeps: true, efforts: ['none'], forbidden: true }] })
  assert.deepEqual(asked.map(([path, key]) => [path, key]), [['/mcp', 'Bearer made-up'], ['/v1/exchange/throughput', undefined], ['/v1/exchange/dry-run', 'Bearer made-up']])
  // When no dry run answers, whom the key leaves out is still known from before.
  const mute = async (url, init) => url.endsWith('/dry-run') ? new Response('', { status: 500 }) : fetch(url, init), shut = async (before) => (await sellers('made-up', mute, ['flash'], before)).flash.map(({ forbidden }) => forbidden)
  assert.deepEqual([await shut({ flash: [{ seller: 'asari-ai', forbidden: true }] }), await shut()], [[undefined, true], [undefined, undefined]])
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
