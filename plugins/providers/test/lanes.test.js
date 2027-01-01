// A call through a lane reaches its seller as a direct one does (0177 row 2), held with dsh's own code for each way it calls a provider.
import { strict as assert } from 'node:assert'
import { execSync } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { registerLanes, servedBy, together } from '../host/lanes.js'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
const { resolve } = createRequire(join(dshRoot, 'package.json'))
const load = (name) => import(pathToFileURL(join(dshRoot, 'node_modules/@deepseek-ai', name, 'lib/index.js')))
const { Context } = await load('cordis')
const llm = await load('dsh-llm'), piAi = await load('dsh-llm-pi-ai'), deepseek = await load('dsh-llm-deepseek')

const sse = (events) => events.map(([name, data]) => `${name ? `event: ${name}\n` : ''}data: ${typeof data === 'string' ? data : JSON.stringify(data)}\n\n`).join('')
const completions = (turn) => {
  const part = (delta, finish_reason = null) => ['', { id: `c${turn}`, object: 'chat.completion.chunk', created: 1, model: 'm', choices: [{ index: 0, delta, finish_reason }] }]
  return sse([part({ role: 'assistant', reasoning_content: `thought ${turn}` }),
    ...turn === 1 ? [part({ tool_calls: [{ index: 0, id: 'call_1', type: 'function', function: { name: 'look', arguments: '{"at":"door"}' } }] }), part({}, 'tool_calls')] : [part({ content: `said ${turn}` }), part({}, 'stop')],
    ['', { id: `c${turn}`, object: 'chat.completion.chunk', created: 1, model: 'm', choices: [], usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15, prompt_tokens_details: { cached_tokens: 4 } } }], ['', '[DONE]']])
}
const messages = (turn) => {
  const block = (index, content_block, ...deltas) => [['content_block_start', { type: 'content_block_start', index, content_block }], ...deltas.map((delta) => ['content_block_delta', { type: 'content_block_delta', index, delta }]), ['content_block_stop', { type: 'content_block_stop', index }]]
  return sse([['message_start', { type: 'message_start', message: { id: `m${turn}`, type: 'message', role: 'assistant', model: 'm', content: [], stop_reason: null, usage: { input_tokens: 10, output_tokens: 1, cache_read_input_tokens: 4 } } }],
    ...block(0, { type: 'thinking', thinking: '', signature: '' }, { type: 'thinking_delta', thinking: `thought ${turn}` }, { type: 'signature_delta', signature: `signed${turn}` }),
    ...turn === 1 ? block(1, { type: 'tool_use', id: 'call_1', name: 'look', input: {} }, { type: 'input_json_delta', partial_json: '{"at":"door"}' }) : block(1, { type: 'text', text: '' }, { type: 'text_delta', text: `said ${turn}` }),
    ['message_delta', { type: 'message_delta', delta: { stop_reason: turn === 1 ? 'tool_use' : 'end_turn' }, usage: { output_tokens: 5 } }], ['message_stop', { type: 'message_stop' }]])
}

const seen = []
let hanging
const server = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  seen.push({ url: req.url, headers: req.headers, body })
  if (body.includes('"hang"')) { hanging = new Promise((closed) => res.on('close', closed)); return res.writeHead(200, { 'content-type': 'text/event-stream' }).flushHeaders() }
  const turn = JSON.parse(body).messages.filter(({ role }) => role === 'assistant').length + 1
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  res.end(req.url.includes('/messages') ? messages(turn) : completions(turn))
})
const steps = []
let ctx, sellers, asked
before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  const at = `http://127.0.0.1:${server.address().port}`
  process.env.LANES_TEST_KEY = 'made-up'
  const models = [{ id: 'm', name: 'M', contextWindow: 100_000, maxTokens: 9000, reasoningEfforts: { low: 'low', high: 'high' } }]
  ctx = new Context()
  await ctx.plugin(llm.default)
  await ctx.plugin(piAi, { providers: {
    chat: { displayName: 'Chat', api: 'openai-completions', baseURL: `${at}/v1`, apiKeyEnv: 'LANES_TEST_KEY', compat: { thinkingFormat: 'deepseek', requiresReasoningContentOnAssistantMessages: true }, models },
    chat2: { displayName: 'Chat 2', api: 'openai-completions', baseURL: `${at}/v1`, apiKeyEnv: 'LANES_TEST_KEY', models },
    claude: { displayName: 'Messages', api: 'anthropic-messages', baseURL: at, apiKeyEnv: 'LANES_TEST_KEY', models },
  } })
  const own = deepseek.resolveAdapterOptions(deepseek.plainOptions(new deepseek.Config({ baseURL: at })), { get: () => undefined })
  deepseek.registerDeepSeekProvider(ctx, 'deep', { providerName: 'Deep', options: () => own, connect: async () => own, resolveAuth: async () => ({ headers: { 'x-api-key': 'made-up' } }), missingCredential: () => new Error('no key') })
  registerLanes(ctx, { models: () => [{ id: 'canonical-m', name: 'Canonical M', sellers }], pick: (call) => { asked.push(call); return sellers[0] }, record: (step, { provider, model }, seller) => { steps.push({ ...step, provider, model, seller: seller?.seller }) } }).show(true)
})
after(async () => { server.close(); await ctx.registry?.delete?.(llm.default) })

const tool = (name) => ({ name, description: name, parameters: { type: 'object', properties: { at: { type: 'string' } } } })
const text = (said) => [{ type: 'text', text: said }]
const user = (said) => llm.createUserMessage({ content: text(said), source: { kind: 'user' } })
async function call(options) {
  const { messages: _, tools: __, toolHistory: ___, system: ____, purpose: _____, sessionId: ______, signal: _______, ...config } = options
  const prepared = await ctx.llm.prepareCall(config), assembler = new llm.BlockAssembler()
  for await (const chunk of prepared.stream(Object.freeze({ ...options, ...prepared.config }))) assembler.push(chunk)
  return assembler
}
/** Three calls, as the loop of dsh makes them; the bodies that arrived and the answers as stored. `routes` gives each call its provider and model. */
async function session(...routes) {
  const from = seen.length, answers = [], history = [user('Who is there?')]
  let toolHistory = { tools: [tool('look'), tool('old')], updates: [] }
  for (const [n, next] of ['result', 'question', undefined].entries()) {
    const { provider, model, effort } = routes[n] ?? routes.at(-1)
    const done = await call({ provider, model, ...effort && { reasoningEffort: effort }, temperature: 0.3, system: 'Be brief', purpose: 'made-up', messages: [...history], tools: toolHistory.now ?? toolHistory.tools, toolHistory: { tools: toolHistory.tools, updates: toolHistory.updates }, sessionId: 'session-1', signal: new AbortController().signal })
    assert.ok(!['error', 'aborted'].includes(done.finish.kind), JSON.stringify(done.finish))
    // As dsh stores it: what JSON keeps.
    const source = JSON.parse(JSON.stringify({ provider, model, replayState: done.replayState }))
    answers.push(llm.createAssistantMessage({ content: done.blocks(), source }))
    history.push(answers.at(-1))
    if (next === 'result') history.push(llm.createToolResultMessage({ callId: 'call_1', content: text('A cat') }))
    if (next === 'question') history.push(user('And now?'))
    // Here dsh itself leaves out the thinking in Anthropic's style, which is signed for what came before it, tools included.
    if (next === 'question' && provider !== 'claude' && sellers[0]?.provider !== 'claude') {
      // One tool goes and then another one comes, each told in a message of its own.
      const gone = llm.createDeveloperMessage({ content: [{ type: 'tool-removal', toolName: 'old' }], source: { kind: 'tools' } }), come = llm.createDeveloperMessage({ content: [{ type: 'tool-addition', toolName: 'new' }], source: { kind: 'tools' } })
      history.push(gone, come)
      toolHistory = { ...toolHistory, now: [tool('look'), tool('new')], updates: [{ messageId: gone.id, additions: [] }, { messageId: come.id, additions: [tool('new')] }] }
    }
  }
  const sent = seen.slice(from)
  return { bodies: sent.map(({ body }) => body), headers: sent.map(({ headers: { 'content-length': _, ...headers } }) => headers), answers }
}
const LANE = { provider: 'hookah-fast', model: 'canonical-m', effort: 'high' }, CHAT = { provider: 'chat', model: 'm', effort: 'high' }

for (const { effort, ...seller } of [CHAT, { ...CHAT, provider: 'claude' }, { provider: 'deep', model: 'deepseek-flash' }]) {
  test(`${seller.provider} gets the same bytes through a lane as directly, also in a session that goes from one to the other`, async () => {
    sellers = [seller], asked = []
    const own = { ...seller, effort }, lane = { ...LANE, effort }, straight = await session(own)
    assert.match(straight.bodies[2], /thought 1.*thought 2/)
    if (seller.provider !== 'claude') assert.match(straight.bodies[2], /"new"/)
    if (seller.provider === 'deep') assert.match(straight.bodies[2], /tool_addition/)
    for (const routes of [[lane], [own, lane], [lane, own]]) {
      const sent = await session(...routes)
      assert.deepEqual(sent.bodies, straight.bodies)
      // And headers: some sellers keep their cache by an id of the session there.
      assert.deepEqual(sent.headers, straight.headers)
      assert.deepEqual(sent.answers.map(({ source }) => servedBy(source)), Array(3).fill(seller))
    }
    assert.deepEqual(asked.slice(0, 3).map(({ last }) => last), [undefined, seller, seller])
  })
}

test('a seller inside a market is asked for by a header of that call alone', async () => {
  const [market, other] = ['marin', 'alpha'].map((seller) => ({ provider: 'chat', model: 'm', seller }))
  sellers = [market], asked = [], steps.length = 0
  // All at the same time, so that a header of one could reach the other.
  const ask = (provider, model, said) => call({ provider, model, messages: [user(said)] }), from = seen.length
  const first = ask(LANE.provider, LANE.model, 'for marin')
  const straight = ask('chat', 'm', 'for anybody')
  const done = await first
  sellers = [other]
  await Promise.all([straight, ask(LANE.provider, LANE.model, 'for alpha'), ask('chat', 'm', 'for anybody')])
  for (const { body, headers } of seen.slice(from)) {
    const who = /for (marin|alpha)/.exec(body)?.[1]
    assert.equal(headers['x-architect-rules'], who && `{"candidates":{"providers":{"allow":["${who}"]},"service_tier":"standard"}}`)
  }
  assert.deepEqual(servedBy(JSON.parse(JSON.stringify({ provider: LANE.provider, model: LANE.model, replayState: done.replayState }))), market)
  // Each call is written down once, under who sold it.
  assert.deepEqual(steps.map(({ provider, seller, fresh, cached, out }) => [provider, seller ?? '', fresh, cached, out]).sort(), [['chat', '', 6, 4, 5], ['chat', '', 6, 4, 5], ['chat', 'alpha', 6, 4, 5], ['chat', 'marin', 6, 4, 5]])
  assert.ok(steps.every(({ wait, write }) => wait >= 0 && write >= 0))
})

test('another seller goes on with what was said and done, and the one before gets its thinking back', async () => {
  sellers = [{ provider: 'chat', model: 'm' }], asked = []
  const { answers } = await session(LANE)
  const stopped = llm.createAssistantMessage({ content: text('I was sto'), source: { provider: LANE.provider, model: LANE.model } })
  const ask = async () => { assert.equal((await call({ provider: LANE.provider, model: LANE.model, messages: [user('Hi'), answers[2], user('Wait'), stopped, user('More')] })).finish.kind, 'stop'); return seen.at(-1).body }
  assert.match(await ask(), /thought 3/)
  assert.deepEqual(asked.at(-1).last, { provider: 'chat', model: 'm' })
  sellers = [{ provider: 'chat2', model: 'm' }]
  const other = await ask()
  assert.match(other, /said 3/)
  assert.doesNotMatch(other, /thought 3/)
  sellers = [{ provider: 'chat', model: 'm' }]
  assert.match(await ask(), /thought 3/)
})

test('a stopped call ends at the seller too', async () => {
  sellers = [{ provider: 'chat', model: 'm' }]
  const stop = new AbortController(), asking = call({ provider: LANE.provider, model: LANE.model, messages: [user('hang')], signal: stop.signal })
  while (hanging === undefined) await new Promise((go) => setTimeout(go, 5))
  stop.abort()
  assert.equal((await asking).finish.kind, 'aborted')
  await hanging
})

test('what goes wrong at a seller reaches dsh as it is, and nobody in use is said in words', async () => {
  const finish = async (model) => { let last; for await (const chunk of ctx.llm.stream({ provider: 'hookah-cheap', model, messages: [] })) last = chunk; return last }
  sellers = [{ provider: 'gone', model: 'm' }, { provider: 'chat', model: 'm' }]
  const gone = await finish('canonical-m')
  assert.equal(gone.reason.failure.code, 'NO_ADAPTER')
  assert.equal(gone.replayState, undefined)
  sellers = []
  assert.match((await finish('canonical-m')).reason.failure.message, /Nobody in use sells canonical-m/)
  assert.deepEqual(await ctx.llm.listModels('hookah-fast'), [])
})

test('a lane says of a model what holds for all its sellers', async () => {
  const effort = (id) => ({ id, name: id })
  const one = { context: { contextWindow: 1000 }, defaultMaxTokens: 90, inputModalities: ['text', 'image'], toolUpdate: 'in-history', systemPromptUpdate: 'in-history', reasoning: { efforts: [effort('low'), effort('max')], defaultEffort: 'low' } }
  const { defaultMaxTokens: _, toolUpdate: __, ...said } = one
  assert.deepEqual(together([one]), said)
  // How long an answer may be and what is usual are left to the seller: dsh would send them as if they had been chosen.
  assert.deepEqual(together([one, { context: { contextWindow: 800 }, defaultMaxTokens: 50, inputModalities: ['text'], systemPromptUpdate: 'in-history', reasoning: { efforts: [effort('low'), effort('high')] } }]),
    { context: { contextWindow: 800 }, inputModalities: ['text'], systemPromptUpdate: 'in-history', reasoning: { efforts: [effort('low'), effort('max'), effort('high')] } })
  assert.deepEqual(together([one, {}]), { reasoning: { efforts: one.reasoning.efforts } })
  // dsh's menu asks for all models of a provider at once, and loses them all by one error.
  sellers = [{ provider: 'gone', model: 'm' }]
  assert.deepEqual(await ctx.llm.resolveModelInfo(LANE.provider, LANE.model), { provider: LANE.provider, id: LANE.model, name: 'Canonical M' })
})
