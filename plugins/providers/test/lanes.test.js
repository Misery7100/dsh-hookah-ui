// A call through a lane reaches its seller as a direct one does (0177 row 2), held with dsh's own code for each way it calls a provider.
import { strict as assert } from 'node:assert'
import { execSync } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { openChoice } from '../host/choice.js'
import { LANES, registerLanes, servedBy, together, startOf } from '../host/lanes.js'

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

/** As MartLLM ends an answer that reached its limit: no empty line between the last word and the end. */
const glued = (words) => { const part = (delta, end = null) => `data: ${JSON.stringify({ id: 'c', object: 'chat.completion.chunk', created: 1, model: 'm', choices: [{ index: 0, delta, finish_reason: end }] })}\n`; return `${part({ content: 'word '.repeat(words) })}\n${part({ content: 'last' })}${part({}, 'length')}\ndata: [DONE]\n\n` }
const seen = []
let hanging, broken
const server = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  seen.push({ url: req.url, headers: req.headers, body })
  if (body.includes('"hang"')) { hanging = new Promise((closed) => res.on('close', closed)); return res.writeHead(200, { 'content-type': 'text/event-stream' }).flushHeaders() }
  const turn = JSON.parse(body).messages.filter(({ role }) => role === 'assistant').length + 1
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  if (broken) return res.end(glued(broken))
  res.end(req.url.includes('/messages') ? messages(turn) : completions(turn))
})
const steps = []
let ctx, sellers, asked, another, lanes
const lines = []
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
  lanes = registerLanes(ctx, { models: () => [{ id: 'canonical-m', name: 'Canonical M', sellers }], pick: (call) => { asked.push(call); return sellers[0] }, next: (given) => another(given), note: (session, line) => { lines.push([session.id, line]) }, record: (step, { provider, model }, seller) => { steps.push({ ...step, provider, model, seller: seller?.seller, ...seller?.trial && { trial: true } }) } })
  lanes.show(true)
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
    const key = JSON.stringify([seller.provider, seller.model, null])
    assert.deepEqual(asked.slice(0, 3).map(({ last }) => last && [last.key, last.lane]), [undefined, [key, 'hookah-fast'], [key, 'hookah-fast']])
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
  assert.equal(asked.at(-1).last.key, '["chat","m",null]')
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

test('dsh asks for another seller once it gave up on one, and only in a lane', async () => {
  const given = []
  another = (said) => { given.push(said); return said.failure.code === 'SERVER' ? { from: 'A', to: 'B', lane: 'fast' } : undefined }
  sellers = [{ provider: 'chat', model: 'm' }]
  const over = (config, reason, { signal = new AbortController().signal, before } = {}) => ctx.waterfall('agent/request-finish', { agent: { session: { id: 's1' } }, config: { model: 'canonical-m', reasoningEffort: 'high', ...config }, reason, signal }, async () => before)
  const broken = (code) => ({ kind: 'error', failure: { code, message: 'x' } })
  assert.deepEqual(await over({ provider: 'hookah-usual' }, broken('SERVER')), { kind: 'retry' })
  assert.deepEqual(lines, [['s1', { from: 'A', to: 'B', lane: 'fast' }]])
  assert.deepEqual(given.map(({ lane, model, effort, sessionId }) => [lane, model.id, effort, sessionId]), [['hookah-usual', 'canonical-m', 'high', 's1']])
  assert.equal(await over({ provider: 'hookah-usual' }, broken('INVALID_REQUEST')), undefined)
  // dsh tries again by itself; the owner stopped it; it is no lane, or one seller only; it went well.
  const again = { kind: 'retry', beforeResend() {} }, stop = new AbortController()
  stop.abort()
  assert.equal(await over({ provider: 'hookah-usual' }, broken('SERVER'), { before: again }), again)
  for (const [config, reason, more] of [[{ provider: 'hookah-fast' }, broken('SERVER'), { signal: stop.signal }], [{ provider: 'chat', model: 'm' }, broken('SERVER')], [{ provider: 'hookah-seller' }, broken('SERVER')], [{ provider: 'hookah-fast' }, { kind: 'stop' }]]) assert.equal(await over(config, reason, more), undefined)
  assert.equal(given.length, 2)
})

test('one seller inside a market is a model of its own, and a trial goes to it alone', async () => {
  sellers = [{ provider: 'chat', model: 'm', seller: 'marin', name: 'Marin' }, { provider: 'chat2', model: 'm' }]
  assert.deepEqual((await ctx.llm.listModels('hookah-seller')).map(({ id, name }) => [id, name]), [['chat/m@marin', 'Canonical M · Marin']])
  const from = seen.length
  await call({ provider: 'hookah-seller', model: 'chat/m@marin', messages: [user('Hi')] })
  steps.length = 0
  await lanes.ask({ ...sellers[0], trial: true }, { messages: [user('Try')] })
  assert.deepEqual(seen.slice(from).map(({ headers }) => JSON.parse(headers['x-architect-rules']).candidates.providers.allow), [['marin'], ['marin']])
  assert.deepEqual(steps.map(({ trial, seller }) => [trial, seller]), [[true, 'marin']])
  await assert.rejects(lanes.ask({ provider: 'gone', model: 'm' }, { messages: [user('Try')] }))

  // One that breaks off once enough came says how fast it was; a short one does not, and neither does a session's own call.
  steps.length = 0
  broken = 90
  await lanes.ask({ provider: 'chat2', model: 'm', trial: true }, { messages: [user('Try')] })
  assert.deepEqual(steps.map(({ trial, out }) => [trial, out]), [[true, 100]])
  broken = 10
  await assert.rejects(lanes.ask({ provider: 'chat2', model: 'm', trial: true }, { messages: [user('Try')] }), /malformed/)
  broken = 90
  const own = await call({ provider: 'chat2', model: 'm', messages: [user('Hi')] })
  assert.deepEqual([steps.length, own.finish?.kind ?? 'error'], [1, 'error'])
  broken = undefined
})

/** A model as modelsOf gives it: `[name, cost, seconds of a step, more]` each. */
const sold = (...rows) => ({ id: 'm', name: 'M', maker: { chats: 10, threads: 10, small: 10 }, sellers: rows.map(([name, cost, step, more]) => ({ key: name, name, provider: name, model: 'm', used: true, ...more, kinds: Object.fromEntries(['chats', 'threads', 'small'].map((kind) => [kind, { cost, step }])) })) })
function choosing(given = {}) {
  const at = { now: new Date(2027, 0, 1, 12).getTime() }, set = { fast: 50, cheap: 3, sessions: 2, night: { on: false, from: 23, to: 8 }, work: { chats: 'fast', threads: 'fast', reviews: 'fast', small: 'cheap' }, ...given }, kinds = {}, gone = new Set()
  const choice = openChoice({ limits: () => set, empty: (provider) => gone.has(provider), kindOf: ({ sessionId, purpose }) => purpose === 'title' ? 'small' : kinds[sessionId] ?? 'chats', now: () => at.now })
  return { at, set, kinds, gone, choice, pick: (model, more = {}) => { const { name, way } = choice.pick({ lane: 'hookah-usual', model, sessionId: 's', ...more }); return `${name} ${way}` },
    fail: (model, code = 'SERVER', more = {}) => choice.next({ lane: 'hookah-usual', model, sessionId: 's', failure: { code, message: 'x' }, ...more }) }
}

test('a session keeps its seller while the lane is the same; small jobs and the night follow the table', () => {
  const model = sold(['quick', 4, 1], ['low', 1, 2], ['dear', 9, 0.9]), { pick, set, kinds, at } = choosing()
  assert.deepEqual([pick(model), pick(model, { lane: 'hookah-cheap' }), pick(model, { purpose: 'title' }), pick(model, { lane: 'hookah-fast', purpose: 'title' })], ['quick fast', 'low cheap', 'low cheap', 'low cheap'])
  const last = { key: 'low', lane: 'hookah-usual', way: 'cheap' }
  assert.equal(pick(model, { last }), 'low cheap')
  assert.equal(pick(model, { last, lane: 'hookah-fast' }), 'quick fast', 'another lane was chosen')
  assert.equal(pick(sold(['quick', 4, 1]), { last }), 'quick fast', 'its seller is not in use any more')
  kinds.t = 'threads'; set.night.on = true
  const night = (hour, sessionId) => { at.now = new Date(2027, 0, 1, hour).getTime(); return pick(model, { sessionId }) }
  assert.deepEqual([night(22, 't'), night(23, 't'), night(7, 't'), night(8, 't'), night(2, 's')], ['quick fast', 'low cheap', 'low cheap', 'quick fast', 'quick fast'], 'chats do not wait for the morning')
})

test('an answer nobody can read sends the session on; another failure dsh has no name for does not', () => {
  const model = sold(['a', 1, 1], ['b', 2, 1]), go = (message) => { const choice = choosing(); choice.pick(model); return choice.fail(model, 'PI_AI_ERROR', { failure: { code: 'PI_AI_ERROR', message } })?.to }
  assert.deepEqual([go('Error reading response: malformed server-sent event JSON.'), go('something else')], ['b', undefined])
})

test('a far cheaper seller nobody has timed is tried by one session an hour, which stays if the lane would have it (0178 rows 1, 2)', () => {
  const dark = { plan: false }, model = (step) => sold(['quick', 4, 1], ['new', 2, step, dark], ['half', 2.1, undefined]), { pick, at, choice } = choosing()
  assert.deepEqual([pick(model()), pick(model(), { sessionId: 't' })], ['new fast', 'quick fast'], 'at most half the price, and one session at a time')
  const last = { key: 'new', lane: 'hookah-usual', way: 'fast', trying: true }
  assert.equal(pick(model()), 'new fast', 'dsh asks again for a first call that failed')
  assert.equal(pick(model(), { last }), 'new fast', 'its next steps are there too')
  assert.equal(pick(model(3), { last }), 'new fast', 'quick enough')
  const anew = choosing()
  assert.deepEqual([anew.pick(model(9), { last }), anew.pick(model(9), { last: { ...last, trying: undefined } })], ['quick fast', 'new fast'], 'left also after a new start of dsh, but not by a session it was given for good')
  at.now += 61 * 60_000
  assert.equal(pick(model(), { sessionId: 'u' }), 'new fast', 'an hour later another one may')
  // Too slow for Cheap: the session goes to another seller, and nobody tries a seller whose speed is known.
  const slow = choosing({ work: { chats: 'cheap', small: 'cheap' } }), tried = { ...last, way: 'cheap' }
  assert.equal(slow.pick(model()), 'new cheap')
  assert.deepEqual([slow.pick(model(9), { last: tried }), slow.pick(model(9), { last: { ...tried, key: 'quick' } })], ['quick cheap', 'quick cheap'])
  // A plan costs nothing more; small jobs have no session to hold; a call without a session tries nobody.
  const plan = sold(['quick', 4, 1], ['plan', 9, undefined, { plan: true }]), other = choosing()
  assert.deepEqual([other.pick(plan, { sessionId: undefined }), other.pick(plan), other.pick(plan, { purpose: 'title' }), other.pick(plan, { purpose: 'title' })], ['quick fast', 'plan fast', 'plan cheap', 'plan cheap'])
  assert.equal(other.fail(plan).to, 'quick')
  const titled = choosing()
  assert.deepEqual([titled.pick(plan, { purpose: 'title' }), titled.pick(plan)], ['plan cheap', 'plan fast'], 'a title takes no session its turn')
  // Who left a slow one is not given the next to try.
  const two = sold(['quick', 4, 1], ['new', 1, 9], ['other', 1, undefined])
  assert.equal(choosing().pick(two, { last }), 'quick fast')
  assert.equal(other.pick(plan, { sessionId: 'v' }), 'quick fast', 'one that just failed is not tried')
  assert.equal(choice.first(model(), 'chats').fast, 'quick', 'the page names whom the lane has of its own')
})

test('a plan takes only so many sessions, and none while nothing is left of it', () => {
  const model = sold(['plan', 5, 1.5, { plan: true }], ['low', 1, 2]), { pick, gone, at, choice } = choosing({ work: { chats: 'cheap', small: 'cheap' } }), of = (...ids) => ids.map((sessionId) => pick(model, { sessionId }))
  assert.deepEqual(of('a', 'b', 'c', 'a'), ['plan cheap', 'plan cheap', 'low cheap', 'plan cheap'])
  assert.equal(pick(model, { sessionId: 'c', last: { key: 'plan', lane: 'hookah-usual', way: 'cheap' } }), 'plan cheap', 'who has it keeps it')
  at.now += 11 * 60_000
  // A session that calls the plan without a lane counts too.
  choice.served({ sessionId: 'x' }, { provider: 'plan', plan: true }); choice.served({ sessionId: 'y' }, { provider: 'plan', plan: true })
  assert.deepEqual(of('d'), ['low cheap'])
  at.now += 11 * 60_000
  gone.add('plan')
  assert.deepEqual(of('e'), ['low cheap'])
  assert.equal(pick(sold(['plan', 5, 1.5, { plan: true }]), { sessionId: 'f' }), 'plan cheap', 'nobody else is there')
})

test('after a failure the next of the lane goes on, then the other lane, never above the limit of Fast', () => {
  const model = sold(['quick', 4, 1], ['next', 5, 2], ['slow', 1, 2.9], ['dear', 9, 0.9]), { pick, fail, choice } = choosing({ cheap: 9 })
  pick(model)
  assert.equal(fail(model, 'INVALID_REQUEST'), undefined)
  assert.equal(fail(model, 'CONTEXT_WINDOW_EXCEEDED'), undefined)
  assert.deepEqual(fail(model), { from: 'quick', to: 'next', lane: 'fast' })
  assert.equal(pick(model, { last: { key: 'quick', lane: 'hookah-usual', way: 'fast' } }), 'next fast', 'not the one before, though the answers are its')
  assert.deepEqual(choice.of('s'), { lane: 'hookah-usual', model: 'm', way: 'fast', key: 'next' })
  assert.deepEqual(fail(model), { from: 'next', to: 'slow', lane: 'fast' })
  pick(model)
  assert.equal(fail(model), undefined, 'the last one is dearer than Fast may be')
  assert.equal(pick(model), 'quick fast', 'and the owner can try again')
})

test('the other lane is told with how much slower it is, and an account that is refused goes with all its sellers', () => {
  const at = (provider) => ({ provider }), model = sold(['a', 4, 1, at('market')], ['b', 4.5, 1.1, at('market')], ['c', 1, 3, at('shop')]), { pick, fail } = choosing({ fast: 45 })
  model.sellers[2].kinds.chats.cost = 1
  pick(model)
  assert.deepEqual(fail(model, 'AUTH'), { from: 'a', to: 'c', lane: 'fast' })
  const plan = sold(['a', 4, 1], ['plan', 9, 2, { plan: true }]), other = choosing()
  plan.sellers[1].kinds.chats.cost = undefined
  assert.equal(other.pick(plan), 'a fast')
  assert.equal(other.fail(plan), undefined, 'without a price it is nobody')
  const refused = choosing()
  refused.pick(model)
  assert.equal(refused.fail(model, 'INVALID_REQUEST', { failure: { code: 'INVALID_REQUEST', message: 'marin has no offer for m' } }).to, 'b')
})

test('a lane or a seller chosen in one session is not what all new sessions start with (0177 row 7)', () => {
  const sold = { 'deep/flash': 'maker/flash', 'swap/flash': 'maker/flash' }, lane = { provider: 'hookah-usual', model: 'maker/flash' }, own = { provider: 'deep', model: 'pro' }
  const usual = { ...lane, reasoningEffort: 'high' }, after = (provider, model, now = lane) => startOf({ provider, model, reasoningEffort: 'high' }, now, sold)
  assert.deepEqual([after('hookah-cheap', 'maker/flash'), after('hookah-seller', 'swap/flash@marin flex'), after('deep', 'flash'), after('hookah-usual', 'maker/flash')], [usual, usual, usual, usual])
  // No lane has it, or the owner starts sessions with a provider of their own.
  assert.deepEqual([after('deep', 'pro').provider, after('deep', 'flash', own).provider, after('hookah-seller', 'gone/x@y').provider], ['deep', 'deep', 'hookah-seller'])
})

test('a failure dsh names only by its number passes on too, and a refused account rests for every model', () => {
  const at = (provider) => ({ provider }), model = sold(['a', 4, 1, at('market')], ['b', 4.5, 1.1, at('market')], ['c', 1, 2, at('shop')])
  for (const [failure, to] of [[{ code: 'PI_AI_ERROR', status: 404 }, 'b'], [{ code: 'HTTP_404' }, 'b'], [{ code: 'PI_AI_ERROR', status: 402 }, 'c'], [{ code: 'PI_AI_ERROR', status: 422 }, undefined], [{ code: 'PI_AI_ERROR' }, undefined]]) {
    const { pick, fail } = choosing(); pick(model)
    assert.equal(fail(model, '', { failure: { message: '', ...failure } })?.to, to, JSON.stringify(failure))
  }
  const { pick, fail, choice } = choosing(), other = { ...model, id: 'n' }
  pick(model); fail(model, 'AUTH')
  assert.equal(pick(other, { sessionId: 'z' }), 'c fast')
  choice.served({ sessionId: 'x' }, { key: 'a', provider: 'market' })
  assert.equal(pick(other, { sessionId: 'y' }), 'a fast', 'it answers again')
})

test('the lane a session has counts when its seller fails, whatever the clock and the table say by then; its owner can take it anew', () => {
  const model = sold(['quick', 4, 1], ['next', 5, 2], ['low', 1, 2.5]), { pick, fail, set, choice } = choosing(), last = { key: 'quick', lane: 'hookah-usual', way: 'fast' }
  pick(model); set.work.chats = 'cheap'
  assert.equal(pick(model, { last }), 'quick fast')
  assert.deepEqual(fail(model), { from: 'quick', to: 'next', lane: 'fast' })
  assert.equal(pick(model, { last }), 'next fast')
  choice.again('s')
  assert.equal(choice.of('s'), undefined)
  assert.equal(pick(model, { last }), 'low cheap')
  assert.equal(pick(model, { last: { key: 'low', lane: 'hookah-usual', way: 'cheap' } }), 'low cheap')
})

test('the page names whom a new session gets now: not a full plan, nor who just failed', () => {
  const model = sold(['plan', 9, 1.5, { plan: true }], ['quick', 4, 1], ['low', 1, 2]), { pick, fail, choice } = choosing({ sessions: 1, work: { chats: 'cheap', small: 'cheap' } })
  assert.deepEqual(choice.first(model, 'chats'), { fast: 'quick', cheap: 'plan' })
  pick(model, { sessionId: 'a' })
  assert.deepEqual(choice.first(model, 'chats'), { fast: 'quick', cheap: 'low' })
  pick(model, { sessionId: 'b' }); fail(model, 'SERVER', { sessionId: 'b' })
  assert.deepEqual(choice.first(model, 'chats'), { fast: 'quick', cheap: 'quick' })
})
