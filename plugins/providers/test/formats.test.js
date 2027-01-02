// A provider that is set up once asks each model in its own format (0180), held with dsh's own registry and adapter and a server that has both formats.
import { strict as assert } from 'node:assert'
import { execSync } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { askTyped, lookFor, openFormats, otherOf, placesOf, readPublished, recordOf, routeOf, saidNo } from '../host/formats.js'
import { registerLanes } from '../host/lanes.js'

const AT = 'https://gw.example', gw = (ids, more) => ({ baseURL: `${AT}/v1`, api: 'openai-completions', models: ids.map((id) => ({ id })), ...more })
const claude = (ids, more) => gw(ids, { baseURL: AT, api: 'anthropic-messages', ...more })
const none = { own: [] }, OPUS = 'claude-opus-5-6'
const short = (places) => Object.fromEntries(places.map(({ id, api, baseURL, models }) => [id, `${api.split('-')[0]} ${baseURL} ${models.join()}`]))

test('each model is asked in the format of its family, and as the owner says before that (rows 1, 7)', () => {
  const found = { own: [], found: { api: 'anthropic-messages', baseURL: AT } }
  assert.deepEqual(short(placesOf(gw([OPUS, 'gpt-6']), none)), { '': `openai ${AT}/v1 ${OPUS},gpt-6` }, 'nothing known, nothing changed')
  assert.deepEqual(short(placesOf(gw([OPUS, 'gpt-6']), found)), { '': `openai ${AT}/v1 gpt-6`, other: `anthropic ${AT} ${OPUS}` })
  assert.deepEqual(short(placesOf(gw([OPUS, 'gpt-6']), { ...found, off: 'anthropic-messages' })), { '': `openai ${AT}/v1 ${OPUS},gpt-6` }, 'the owner removed it')
  // The other way round, out of what the provider publishes: a model it does not name stays where it is.
  const both = ['openai-completions', 'anthropic-messages']
  assert.deepEqual(short(placesOf(claude([OPUS, 'gpt-6', 'glm', 'odd'], { compat: { forceAdaptiveThinking: true } }), none, { [OPUS]: both, 'gpt-6': both, glm: ['anthropic-messages'] })), { '': `anthropic ${AT} ${OPUS},glm,odd`, other: `openai ${AT}/v1 gpt-6` })
  assert.deepEqual(short(placesOf(gw(['glm']), none, { glm: ['anthropic-messages'] })), { '': `openai ${AT}/v1 `, other: `anthropic ${AT} glm` }, 'it is served in no other')
  const own = { own: [{ id: 'a1', api: 'openai-completions', baseURL: 'https://two.example/v1', models: [OPUS, 'gone'] }], found: found.found }
  assert.deepEqual(short(placesOf(gw([OPUS, 'claude-haiku-5-5']), own)), { '': `openai ${AT}/v1 `, a1: `openai https://two.example/v1 ${OPUS}`, other: `anthropic ${AT} claude-haiku-5-5` })
  // The settings went over to the other format at the same address: what was found or removed then was the one they name now.
  assert.deepEqual(short(placesOf(claude([OPUS, 'gpt-6'], { compat: { forceAdaptiveThinking: true } }), found)), { '': `anthropic ${AT} ${OPUS},gpt-6` })
  for (const profile of [{ models: [] }, gw([OPUS], { api: 'google-generative-ai' }), gw([OPUS], { baseURL: undefined })]) assert.deepEqual(placesOf(profile, found), [])
  assert.deepEqual([otherOf(gw([])).baseURL, otherOf(claude([])).baseURL, otherOf(gw([], { baseURL: `${AT}/api/v1/` })).baseURL], [AT, `${AT}/v1`, `${AT}/api`])
})

test('what was said for one address does not count for another (the key goes nowhere else)', () => {
  const kept = { at: `${AT}/v1`, own: [{ id: 'a1', api: 'openai-completions', baseURL: 'https://two.example/v1', models: ['m'] }] }
  assert.deepEqual(recordOf(kept, gw(['m'])).own.map(({ id }) => id), ['a1'])
  for (const profile of [gw(['m'], { baseURL: 'https://other.example/v1' }), undefined]) assert.deepEqual(recordOf(kept, profile), { own: [] })
  assert.deepEqual(recordOf(undefined, undefined), { own: [] })
})

test('the level of thinking goes by the version of each Claude model (row 7)', () => {
  const OLD = 'claude-haiku-4-5', quiet = (profile) => placesOf(profile, none).find((one) => one.quiet)?.models
  assert.deepEqual([quiet(claude([OPUS, OLD, 'glm'])), quiet(claude([OPUS, OLD], { compat: { forceAdaptiveThinking: true } })), quiet(claude([OPUS], { compat: { forceAdaptiveThinking: false } })), quiet(gw([OPUS]))], [[OPUS], [OLD], undefined, undefined])
  assert.equal(quiet(claude([], { models: [{ id: OPUS, compat: { forceAdaptiveThinking: false } }] })), undefined, 'somebody\'s own word')
  const place = { id: 'other', api: 'anthropic-messages', baseURL: AT, models: [OPUS, OLD] }
  const profile = gw([], { displayName: 'GW', apiKeyEnv: 'K', headers: { 'x-a': '1' }, compat: { thinkingFormat: 'deepseek' }, cacheRetention: 'long', models: [{ id: OPUS, contextWindow: 9, compat: { supportsStore: false } }, { id: OLD }, { id: 'gpt-6' }] })
  assert.deepEqual(routeOf(profile, place, false), { displayName: 'GW', apiKeyEnv: 'K', headers: { 'x-a': '1' }, api: 'anthropic-messages', baseURL: AT, models: [{ id: OPUS, contextWindow: 9, compat: { forceAdaptiveThinking: true } }, { id: OLD, compat: { forceAdaptiveThinking: false } }] })
  assert.equal(routeOf(profile, place, true).cacheRetention, 'long')
  assert.deepEqual(routeOf(claude([OPUS], { compat: { supportsTemperature: false }, cacheRetention: 'long' }), { ...place, id: 'level' }), { api: 'anthropic-messages', baseURL: AT, compat: { supportsTemperature: false }, cacheRetention: 'long', models: [{ id: OPUS, compat: { forceAdaptiveThinking: true } }] })
  // No cache at all holds everywhere until the switch is on; what one OpenAI format understands, the other one refuses.
  assert.deepEqual([false, true].map((keeps) => routeOf({ ...profile, cacheRetention: 'none' }, place, keeps).cacheRetention), ['none', 'long'])
  assert.equal(routeOf(gw(['a'], { api: 'openai-responses', compat: { supportsMaxOutputTokens: false } }), { api: 'openai-completions', baseURL: AT, models: ['a'] }).compat, undefined)
  assert.equal(routeOf(claude(['gpt-6'], { cacheRetention: 'long' }), { api: 'openai-completions', baseURL: `${AT}/v1`, models: ['gpt-6'] }, true).cacheRetention, undefined, 'GPT has no such cache')
})

test('what a provider publishes is read without its key (row 6)', async () => {
  const asked = [], read = (answer, baseURL = `${AT}/v1`) => readPublished(baseURL, async (url, options) => { asked.push([url, options.headers]); return answer() })
  const rows = [{ model_name: OPUS, supported_endpoint_types: ['openai', 'anthropic'] }, { model_name: 'gpt-6', supported_endpoint_types: ['openai-response', 'image'] }, { model_name: 7 }, null]
  assert.deepEqual(await read(() => Response.json({ data: rows })), { [OPUS]: ['openai-completions', 'anthropic-messages'], 'gpt-6': ['openai-responses'] })
  assert.deepEqual(asked, [[`${AT}/api/pricing`, undefined]])
  for (const answer of [() => Response.json({ data: [] }), () => Response.json({ data: [{ model_name: 'a' }] }), () => new Response('<html>'), () => new Response('', { status: 401 })]) assert.equal(await read(answer), null)
  for (const answer of [() => { throw new Error('no line') }, () => new Response('', { status: 503 }), () => new Response('', { status: 429 })]) await assert.rejects(read(answer), 'that says nothing, so what it said before counts')
  asked.length = 0
  assert.equal(await read(() => Response.json({ data: rows }), 'http://127.0.0.1:9/v1'), null)
  assert.equal(asked.length, 0)
})

test('otherwise one model is asked for one word in the other format', async () => {
  const asked = [], server = (serves) => async (url, { body }) => { const { model } = JSON.parse(body); asked.push([url, model]); return serves(url) ? new Response(url.includes('/messages') ? 'data: {"type":"message_start"}\n\n' : 'data: {"choices":[]}\n\n') : new Response('{}', { status: 404 }) }
  const look = (profile, serves, said, record = none) => lookFor(profile, record, said, 'k', server(serves))
  assert.deepEqual(await look(gw(['gpt-6', OPUS]), () => true), { found: { api: 'anthropic-messages', baseURL: AT } })
  assert.deepEqual(await look(claude([OPUS, 'gpt-6']), () => true), { found: { api: 'openai-completions', baseURL: `${AT}/v1` } })
  assert.deepEqual(asked, [[`${AT}/v1/messages`, OPUS], [`${AT}/v1/chat/completions`, 'gpt-6']])
  const { tried: { at, ...tried } } = await look(gw([OPUS]), () => false)
  assert.deepEqual([typeof at, tried], ['number', { why: `${OPUS} is not served in Claude's format`, models: [OPUS] }])
  assert.deepEqual(await look(gw(['gpt-6']), () => true), {}, 'no model would gain, which says nothing of a later one')
  // What it publishes of these models is enough; of others it says nothing.
  asked.length = 0
  assert.deepEqual([await look(gw([OPUS]), () => true, { [OPUS]: ['anthropic-messages'] }), await look(gw([OPUS]), () => true, { [OPUS]: ['openai-completions'] })], [{}, {}])
  assert.deepEqual([{ [OPUS]: ['openai-completions'] }, { [OPUS]: ['anthropic-messages'] }, undefined].map((said) => saidNo(gw([OPUS]), none, said)), [`By its own list ${OPUS} is not served in Claude's format`, undefined, undefined])
  assert.equal(asked.length, 0)
  assert.ok((await look(gw([OPUS]), () => true, { 'claude-other': ['anthropic-messages'] })).found)
  // Where the owner gave the format another address, that one is asked.
  const two = { api: 'anthropic-messages', baseURL: 'https://two.example' }
  assert.deepEqual(await look(gw([OPUS]), (url) => url.startsWith('https://two'), undefined, { own: [], found: two }), { found: two })
  await assert.rejects(look(gw([OPUS]), () => false, { [OPUS]: ['anthropic-messages'] }, { own: [], found: two }), /two\.example/, 'and it stays theirs')
  for (const answer of [async () => new Response('{}', { status: 529 }), async () => { throw new Error('no line') }]) await assert.rejects(lookFor(gw([OPUS]), none, undefined, 'k', answer), /busy|did not answer/)
  // An address the owner typed: the format of the model's family first, with and without /v1.
  asked.length = 0
  assert.deepEqual(await askTyped('https://two.example/v1/', { models: [OPUS] }, server((url) => url.includes('/messages'))), { api: 'anthropic-messages', baseURL: 'https://two.example' })
  assert.deepEqual(await askTyped('https://two.example', { models: ['gpt-6'] }, server((url) => url.includes('/v1/chat'))), { api: 'openai-completions', baseURL: 'https://two.example/v1' })
  assert.equal(asked.length, 5, 'Responses too, with and without /v1')
  const responses = async (url) => url.endsWith('/v1/responses') ? new Response('data: {"type":"response.created"}\n\n') : new Response('{}', { status: 404 })
  assert.deepEqual(await askTyped('https://two.example', { api: 'openai-responses', models: ['gpt-6'] }, responses), { api: 'openai-responses', baseURL: 'https://two.example/v1' })
  await assert.rejects(askTyped('https://two.example', { models: [OPUS] }, async (url) => url.includes('/messages') ? new Response('{}', { status: 529 }) : new Response('data: {"choices":[]}\n\n')), /busy/, 'not taken for the other format')
  // GPT shows its thinking in Responses alone, so that is asked first, but not where another model is to go there too.
  const all = async () => new Response('data: {"type":"response.created","choices":[]}\n\n')
  assert.deepEqual([(await askTyped('https://two.example/v1', { models: ['openai/gpt-6'] }, all)).api, (await askTyped('https://two.example/v1', { models: ['gpt-6', 'glm'] }, all)).api], ['openai-responses', 'openai-completions'])
  await assert.rejects(askTyped('https://two.example', { models: [OPUS] }, server(() => false)), /no model with this name, asked for claude/)
})

// ---- with dsh's own code ----

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
const { resolve } = createRequire(join(dshRoot, 'package.json'))
const load = (name) => import(pathToFileURL(join(dshRoot, 'node_modules/@deepseek-ai', name, 'lib/index.js')))
const { Context } = await load('cordis'), llm = await load('dsh-llm'), piAi = await load('dsh-llm-pi-ai')

const event = (data) => `event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`, chunk = (data) => `data: ${JSON.stringify({ id: 'c', object: 'chat.completion.chunk', created: 1, model: 'm', ...data })}\n\n`
const inClaude = [{ type: 'message_start', message: { id: 'm', type: 'message', role: 'assistant', model: 'm', content: [], stop_reason: null, usage: { input_tokens: 10, output_tokens: 1, cache_read_input_tokens: 4 } } },
  { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'thought' } }, { type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'signed' } }, { type: 'content_block_stop', index: 0 },
  { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: 'said' } }, { type: 'content_block_stop', index: 1 },
  { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 5 } }, { type: 'message_stop' }].map(event).join('')
const inOpenAI = [{ choices: [{ index: 0, delta: { role: 'assistant', content: 'said' }, finish_reason: null }] }, { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] }, { choices: [], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 } }].map(chunk).join('') + 'data: [DONE]\n\n'

const said = { id: 'm1', type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: 'said', annotations: [] }] }, thought = { id: 'r1', type: 'reasoning', summary: [{ type: 'summary_text', text: 'thought' }], encrypted_content: 'sealed' }
const inResponses = [{ type: 'response.created', response: { id: 'resp' } }, { type: 'response.output_item.added', output_index: 0, item: { ...thought, summary: [] } }, { type: 'response.reasoning_summary_part.added', item_id: 'r1', output_index: 0, summary_index: 0, part: { type: 'summary_text', text: '' } }, { type: 'response.reasoning_summary_text.delta', item_id: 'r1', output_index: 0, summary_index: 0, delta: 'thought' }, { type: 'response.output_item.done', output_index: 0, item: thought },
  { type: 'response.output_item.added', output_index: 1, item: { ...said, content: [] } }, { type: 'response.content_part.added', item_id: 'm1', output_index: 1, content_index: 0, part: { type: 'output_text', text: '', annotations: [] } }, { type: 'response.output_text.delta', item_id: 'm1', output_index: 1, content_index: 0, delta: 'said' }, { type: 'response.output_item.done', output_index: 1, item: said },
  { type: 'response.completed', response: { id: 'resp', status: 'completed', output: [thought, said], usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15, input_tokens_details: { cached_tokens: 0 } } } }].map(event).join('')

const seen = [], steps = []
let status = 200, onClaude, ctx, formats, records, lanes, listed
const server = createServer(async (req, res) => {
  let body = ''
  for await (const part of req) body += part
  const claude = req.url.includes('/messages')
  seen.push({ claude, url: req.url, headers: req.headers, body: JSON.parse(body) })
  if (claude) await onClaude?.()
  if (claude && status !== 200) return res.writeHead(status, { 'content-type': 'application/json' }).end('{"error":{"message":"not here"}}')
  res.writeHead(200, { 'content-type': 'text/event-stream' }).end(claude ? inClaude : req.url.endsWith('/responses') ? inResponses : inOpenAI)
})
before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  process.env.FORMATS_TEST_KEY = 'made-up'
  const baseURL = `http://127.0.0.1:${server.address().port}/v1`, models = [OPUS, 'gpt-6'].map((id) => ({ id, name: id, contextWindow: 100_000, maxTokens: 9000, reasoningEfforts: { low: 'low', high: 'high' } }))
  const profile = { displayName: 'Gateway', api: 'openai-completions', baseURL, apiKeyEnv: 'FORMATS_TEST_KEY', models }
  records = { own: [], found: otherOf(profile) }
  ctx = new Context()
  await ctx.plugin(llm.default)
  await ctx.plugin(piAi, { providers: { gw: profile } })
  formats = openFormats({ read: () => [['gw', profile, records]], warn: (what, error) => { throw error } })
  await ctx.plugin({ name: 'formats', inject: ['llm', 'piAiProviders'], apply: (child) => { listed = child; formats.open(child) } })
  lanes = registerLanes(ctx, { formats, models: () => [{ id: 'opus', name: 'Opus', sellers: [{ key: 'k', provider: 'gw', model: OPUS, seller: 'marin' }] }], pick: ({ tried }) => tried?.size ? { key: 'k2', provider: 'gw', model: 'gpt-6' } : { key: 'k', provider: 'gw', model: OPUS, seller: 'marin' }, failed: ({ tried, seller }) => { tried.add(seller.key); return true }, record: (step, { provider, model }, seller) => steps.push({ provider, model, seller: seller?.seller, cached: step.cached, wait: step.wait }) })
  lanes.show(true)
})
after(() => { server.close() })
beforeEach(() => { seen.length = 0; steps.length = 0; status = 200; onClaude = undefined; formats?.again('gw', 'other') })

const user = (text) => llm.createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } })
/** As dsh's agent makes a call: what was prepared for the provider of the session, which the answer is then stored under. */
async function call(provider, model, messages) {
  const prepared = await ctx.llm.prepareCall({ provider, model, reasoningEffort: 'high' }), assembler = new llm.BlockAssembler()
  let finish
  for await (const part of prepared.stream(Object.freeze({ ...prepared.config, messages, sessionId: 's' }))) { assembler.push(part); if (part.type === 'finish') finish = part.reason }
  return { finish, message: { id: `a${messages.length}`, role: 'assistant', content: assembler.blocks(), source: { kind: 'model', provider, model, ...assembler.replayState && { replayState: assembler.replayState } } } }
}

test('Claude goes out in Claude\'s format and its thinking comes back with the next call; GPT goes as it did; both count as the provider\'s (rows 2, 3)', async () => {
  const first = await call('gw', OPUS, [user('one')])
  assert.deepEqual(first.message.content.map(({ type, text }) => [type, text]), [['reasoning', 'thought'], ['text', 'said']])
  await call('gw', OPUS, [user('one'), first.message, user('two')])
  await call('gw', 'gpt-6', [user('one'), first.message, user('two')])
  assert.deepEqual(seen.map(({ claude, body, headers }) => [claude, body.model, body.thinking?.type, (headers['x-api-key'] ?? headers.authorization).endsWith('made-up')]), [[true, OPUS, 'adaptive', true], [true, OPUS, 'adaptive', true], [false, 'gpt-6', undefined, true]])
  assert.equal(seen[1].body.messages[1].content.find(({ type }) => type === 'thinking')?.signature, 'signed')
  assert.ok(!JSON.stringify(seen[2].body).includes('signed'))
  assert.deepEqual(steps.map(({ wait, ...one }) => one), [OPUS, OPUS, 'gpt-6'].map((model) => ({ provider: 'gw', model, seller: undefined, cached: model === OPUS ? 4 : 0 })))
})

test('through a lane too, with the rule for the seller inside the market (row 3)', async () => {
  const first = await call('hookah-usual', 'opus', [user('one')])
  await call('hookah-usual', 'opus', [user('one'), first.message, user('two')])
  assert.deepEqual(seen.map(({ claude, headers }) => [claude, headers['x-architect-rules']?.includes('marin')]), [[true, true], [true, true]])
  assert.equal(seen[1].body.messages[1].content.find(({ type }) => type === 'thinking')?.signature, 'signed')
  assert.deepEqual(steps.map(({ provider, seller }) => [provider, seller]), [['gw', 'marin'], ['gw', 'marin']])
})

test('no list of dsh has the routes (row 2)', () => {
  const ids = () => [ctx.llm.listProviders().map(({ id }) => id), ctx.llm.listConfigurableProviders().filter(({ provider }) => /gw|format/.test(provider)).map(({ provider }) => provider)]
  assert.deepEqual(ids(), [['gw', 'hookah-usual', 'hookah-fast', 'hookah-cheap', 'hookah-seller'], ['gw']])
  assert.equal(formats.home('hookah-format:gw:other'), 'gw')
})

test('a format that is not served sends the same call as the settings say, and the next ones at once; a busy server does not (row 4)', async () => {
  status = 404
  const { finish, message } = await call('gw', OPUS, [user('one')])
  assert.deepEqual([finish.kind, message.content.at(-1).text, seen.map(({ claude }) => claude)], ['stop', 'said', [true, false]])
  assert.match(formats.downAt('gw', 'other').why, /not here/)
  status = 200
  await call('gw', OPUS, [user('one')])
  assert.deepEqual(seen.map(({ claude }) => claude), [true, false, false])
  formats.again('gw', 'other')
  status = 529
  assert.equal((await call('gw', OPUS, [user('one')])).finish.kind, 'error')
  assert.deepEqual([seen.at(-1).claude, formats.downAt('gw', 'other')], [true, undefined])
})

test('a call that learns an address is gone says nothing of the address that took its place meanwhile; its time is not the next one\'s', async () => {
  const { found } = records
  status = 404
  // While the first call waits, the owner gives the format another address.
  onClaude = async () => { await new Promise((done) => setTimeout(done, 120)); records.found = { ...found, baseURL: `${found.baseURL}/` }; formats.sync() }
  await call('gw', OPUS, [user('one')])
  assert.deepEqual([seen.map(({ claude }) => claude), formats.downAt('gw', 'other')], [[true, false], undefined])
  assert.equal(steps.length, 1)
  assert.ok(steps[0].wait < 100, 'the wait for the one that was not there does not count')
  records.found = found
  formats.sync()
})

test('a small job of a lane goes to another seller when the first one fails at once', async () => {
  status = 529
  const prepared = await ctx.llm.prepareCall({ provider: 'hookah-usual', model: 'opus' }), assembler = new llm.BlockAssembler()
  for await (const part of prepared.stream(Object.freeze({ ...prepared.config, messages: [user('one')], purpose: 'title' }))) assembler.push(part)
  assert.deepEqual([assembler.blocks().at(-1).text, seen.map(({ claude }) => claude)], ['said', [true, false]])
})

test('GPT at an address of its own in Responses: its thinking shows, and goes back with the next call', async () => {
  records.own = [{ id: 'a1', api: 'openai-responses', baseURL: records.found.baseURL + '/v1', models: ['gpt-6'] }]
  formats.sync()
  const first = await call('gw', 'gpt-6', [user('one')])
  assert.deepEqual(first.message.content.map(({ type, text }) => [type, text]), [['reasoning', 'thought'], ['text', 'said']])
  await call('gw', 'gpt-6', [user('one'), first.message, user('two')])
  assert.deepEqual(seen.map(({ url, body }) => [url, body.reasoning?.effort, body.reasoning?.summary]), Array(2).fill(['/v1/responses', 'high', 'auto']))
  assert.ok(JSON.stringify(seen[1].body.input).includes('sealed'))
  records.own = []
  formats.sync()
})

test('a format that is removed is gone with the next call', async () => {
  const { found } = records
  delete records.found
  formats.sync()
  await call('gw', OPUS, [user('one')])
  records.found = found
  formats.sync()
  await call('gw', OPUS, [user('one')])
  assert.deepEqual(seen.map(({ claude }) => claude), [false, true])
  // The plugin goes: dsh's lists are its own again, and a call goes as the settings say.
  await listed.fiber.dispose()
  assert.ok(!ctx.llm.listProviders().some(({ id }) => formats.isRoute(id)))
  await call('gw', OPUS, [user('one')])
  assert.equal(seen.at(-1).claude, false)
})
