import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { apply } from '../host/index.js'
import { CRITERIA, fakeCtx, tmp, until, wait } from './helpers.js'

const LINE = 'Your earlier work in this session was summarized to save context; read files again before you edit them.'
const CONTRACT = 'Acceptance criteria (name each under Verified):\nA1: it works; check: npm test'
const notice = (text) => `<projects-notice project="Dot">\n${text}\n</projects-notice>`
const said = (id, text) => ({ id, role: 'user', content: [{ type: 'text', text }], source: { kind: 'user' } })

/** One project with a coordinator and a thread with a contract, on a dsh whose /compact and meter the test holds. */
async function bench() {
  const root = tmp(), repo = tmp()
  const live = new Map(), tools = [], routes = {}, order = []
  const b = { root, live, order, pressure: 1000, archived: [], log: [], exits: [], compact: async () => ({ result: { kind: 'success', sourceEventSeq: 7 } }) }
  const newAgent = (id, cwd) => {
    const agent = {
      id, status: 'idle', session: { id, header: { cwd } }, got: [], model: { current: () => undefined, select: () => {} },
      followup(m) { this.got.push(m) }, steer(m) { this.got.push(m); order.push('woken') }, inject(m) { this.got.push(m) }, cancel() {}, whenIdle: async () => { order.push('idle') },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([id, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(id, agent)
    return agent
  }
  const services = {
    commands: {
      register: (def) => { b.command = def; return () => {} },
      find: (_agent, name) => (name === 'compact' ? {} : undefined),
      execute: async (_agent, line) => { order.push(line); return b.compact() },
    },
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId, repo)
        await b.ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id), list: () => [...live.values()],
    },
    sessionController: { resolveAgent: async (id) => (b.shut ? { error: new Error('its log is broken') } : { agent: live.get(id) ?? newAgent(id) }), events: async ({ address }) => ({ records: b.log.filter(({ of }) => of === undefined || of === (address.childSessionId ?? address.sessionId)).map((event) => ({ event })), hasMore: false }) },
    workspaceRegistry: { get archivedSessionIds() { return b.archived }, create: async () => ({ attachSession: async () => {} }) },
    modelController: { catalog: async () => ({ groups: [{ id: 'p', models: [{ id: 'm' }] }] }) },
    tools: {},
    shell: { resolve: (request) => request, execute: async () => ({ result: async () => ({ exitCode: b.exits.shift(), stdout: { text: '' }, stderr: { text: '' } }) }) },
    worktrees: { create: async (_a, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: 'd'.repeat(40), repositoryRoot: repo }) },
    // As dsh's: the first says what the last request sent, and only the second counts a summary since then.
    tokenMeter: { contextPressure: () => ({ pressureTokens: b.sent ?? b.pressure, contextWindow: 1000000 }), measure: () => ({ totalTokens: b.pressure }) },
  }
  b.start = () => { b.ctx = fakeCtx(services); b.warned = []; b.ctx.logger = { warn: (line) => b.warned.push(line), info: () => {} }; apply(b.ctx, { root }) }
  b.start()
  b.run = async (rawInput) => (await b.command.handler({ agent: { id: 'user' }, rawInput })).text
  await b.run(`project add Dot ${repo}`)
  await b.run('project coordinator dot')
  b.hub = tools[0][0]
  b.tool = (name) => tools.findLast(([, t]) => t.name === name)[1]
  await b.tool('projects_spawn_thread').execute({ dir: repo, title: 'One', task: 'do it', criteria: CRITERIA }, { agent: live.get(b.hub), signal: new AbortController().signal })
  b.mine = [...live.keys()].find((id) => id !== b.hub)
  b.step = (n, messages = [], turn = 1) => b.ctx.handlers['agent/pre-step'][0]({ agent: live.get(b.mine), messages, turn, step: n }, async () => 'next')
  b.event = (type, data) => b.ctx.listeners['session/event']({ id: b.mine }, { type, data })
  b.end = (turn = 1, reason = { kind: 'blocked' }) => b.event('turn/end', { turn, reason })
  b.texts = () => live.get(b.mine).got.map((m) => m.content[0].text)
  b.reports = () => live.get(b.hub).got.filter((m) => m.source.kind === 'projects-report')
  b.clear = () => { live.get(b.mine).got.length = 0; order.length = 0 }
  b.thread = async () => { await wait(300); return JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).threads[b.mine] }
  b.state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0].threads[0]
  b.check = async (command) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify({ id: 'dot', changes: { checks: { [repo]: command } } })) } }
    await routes['/hookah/projects/project'].handler(req, { setHeader() {}, writeHead() {}, end() {} }, { principal: { kind: 'owner' } })
  }
  b.post = async (path, body, kind = 'owner') => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(said) { this.body = JSON.parse(said) } }
    await routes[path].handler(req, res, { principal: { kind } })
    return [res.status, res.body.error ?? res.body.text]
  }
  /** One model call of `id`, as dsh logs it. */
  b.call = async (tokens, id = b.mine, summary = false) => {
    const event = { of: id, seq: b.log.length + 1, time: Date.now(), type: 'assistant/message', ...summary && { type: 'compaction/summary' }, data: summary ? { provider: 'p', model: 'm', usage: { inputTokens: tokens, outputTokens: 0 } } : { message: { source: { provider: 'p', model: 'm' }, content: [{ type: 'text', text: 'Status: working' }] }, usage: { inputTokens: 0, cacheReadTokens: tokens, outputTokens: 0 } } }
    b.log.push(event)
    for (const handler of b.ctx.handlers['session/event']) await handler({ id }, event)
  }
  b.stats = async () => { await wait(300); return JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).projects.dot.stats }
  b.clear()
  return b
}

test('a thread past the context limit is summarized in the middle of its turn and goes on, and its coordinator hears nothing (0173 rows 1-5)', async () => {
  const b = await bench()
  b.pressure = 119999
  assert.equal(await b.step(5), 'next', 'below 120000 unless changed')
  b.pressure = 120000
  assert.deepEqual(await b.step(6, [said('k1', 'also this'), said('k2', 'and this')]), { kind: 'reject' })
  let summarized
  b.compact = () => new Promise((resolve) => { summarized = () => { b.sent = 120000; b.pressure = 40000; resolve({ result: { kind: 'success', sourceEventSeq: 7 } }) } })
  await b.end()
  await until(() => summarized)
  // Between the stop and the word it is at work: not closed, not escalated, and its panel says so.
  assert.equal((await b.state()).state, 'working')
  assert.match(await b.run(`thread resolve ${b.mine}`), /is working; resolve it once its turn ends$/)
  assert.match(await b.run(`thread archive ${b.mine}`), /is still working \(turn\); add stop to stop it and archive$/)
  assert.deepEqual(b.texts(), [], 'nothing before the summary is there')
  summarized()
  await until(() => b.texts().length === 3)
  assert.deepEqual(b.texts(), [notice(`${LINE}\n\nGo on with your task from where you stopped.`), 'also this', 'and this'])
  assert.deepEqual(b.order, ['idle', '/compact', 'woken'], 'the turn is over first, and only the last message wakes the thread')
  const thread = await b.thread()
  assert.deepEqual([thread.goOn, thread.lastStatus, thread.lastReportedTurn], [undefined, 'working', undefined])
  assert.equal(b.reports().length, 0)
  assert.equal(await b.step(1, [], 2), 'next')
  // Full again later: stopped again, as often as it takes.
  b.sent = undefined
  b.pressure = 130000
  assert.deepEqual(await b.step(9, [], 2), { kind: 'reject' })
  b.ctx.dispose()
})

test('a thread summarized before a message is not stopped again for the request before the summary (0173 p1)', async () => {
  const b = await bench()
  b.pressure = 150000
  b.compact = async () => { b.sent = 150000; b.pressure = 40000; return { result: { kind: 'success', sourceEventSeq: 7 } } }
  await b.tool('projects_message_thread').execute({ thread: b.mine, text: 'rework' }, { agent: b.live.get(b.hub) })
  await wait(20)
  assert.equal(await b.step(1, b.live.get(b.mine).got), 'next')
  assert.equal(b.order.filter((o) => o === '/compact').length, 1)
  await b.tool('projects_message_thread').execute({ thread: b.mine, text: 'more' }, { agent: b.live.get(b.hub) })
  assert.equal(b.order.filter((o) => o === '/compact').length, 1)
  b.ctx.dispose()
})

test('the first step cap after each report goes on by itself, without a second try at a summary that failed (0173 rows 6-7)', async () => {
  const b = await bench()
  const done = async (turn) => {
    await b.event('assistant/message', { message: { content: [{ type: 'text', text: 'Status: blocked' }] } })
    await b.end(turn, { kind: 'completed' })
  }
  assert.deepEqual(await b.step(101), { kind: 'reject' })
  await b.end()
  await until(() => b.texts().length === 1)
  assert.deepEqual(await b.step(101, [], 2), { kind: 'reject' })
  await b.end(2)
  await until(() => b.reports().length === 1)
  assert.match(b.reports()[0].content[0].text, /Stopped: the step cap of 100 model calls in one turn/)
  b.clear()
  b.pressure = 200000
  b.compact = async () => ({ result: { kind: 'error', text: 'no use' } })
  assert.deepEqual(await b.step(7, [], 3), { kind: 'reject' }, 'full, for the first time since the report')
  await b.end(3)
  await until(() => b.texts().length === 1)
  assert.deepEqual(await b.step(101, [], 4), { kind: 'reject' })
  await b.end(4)
  await until(() => b.texts().length === 2)
  assert.match(b.texts()[1], /^<projects-notice project="Dot">\nHookah stopped this turn after 100 model calls\./)
  assert.equal(b.order.filter((o) => o === '/compact').length, 1)
  assert.equal(b.reports().length, 1)
  await done(5)
  await until(() => b.reports().length === 2)
  b.ctx.dispose()
})

test('a thread that cannot be sent the word is reported, with what it has not read (0173 p1)', async () => {
  const b = await bench()
  b.pressure = 150000
  await b.step(3, [said('k1', 'also this')])
  b.live.get(b.mine).whenIdle = async () => { throw new Error('the session is gone') }
  await b.end()
  await until(() => b.reports().length === 1)
  assert.match(b.reports()[0].content[0].text, /Hookah stopped this turn and could not have the thread go on: the session is gone\. Messages it has not read: 1\. Send it a message to go on\./)
  assert.equal((await b.thread()).goOn, undefined)
  b.ctx.dispose()
})

test('a summary that fails or frees too little lets the turn go on, once until the next report (0173 rows 3, 6)', async () => {
  const b = await bench()
  b.pressure = 200000
  b.compact = async () => { throw new Error('summarizer down') }
  assert.deepEqual(await b.step(3, [said('k1', 'also this')]), { kind: 'reject' })
  await b.end()
  await until(() => b.texts().length === 2)
  assert.deepEqual(b.texts(), [notice('Go on with your task from where you stopped.'), 'also this'])
  assert.match(b.warned.join('\n'), /not compacted, its message was delivered as it is: summarizer down/)
  assert.equal(await b.step(1, [], 2), 'next', 'not stopped again for it')
  assert.equal(await b.step(2, [], 2), 'next')
  await b.event('assistant/message', { message: { content: [{ type: 'text', text: 'Status: blocked' }] } })
  await b.end(2, { kind: 'completed' })
  await until(() => b.reports().length === 1)
  assert.deepEqual(await b.step(1, [], 3), { kind: 'reject' }, 'its report starts the count again')
  // The owner's own stop at that moment is a stop.
  b.clear()
  await b.end(3, { kind: 'aborted', reason: { kind: 'user' } })
  await wait(30)
  assert.deepEqual(b.texts(), [])
  assert.equal((await b.thread()).goOn, undefined)
  b.ctx.dispose()
})

test('a reload between the stop and the word sends the word at start, once (0173 row 5)', async () => {
  const b = await bench()
  b.pressure = 150000
  await b.step(3, [said('k1', 'also this')])
  assert.equal((await b.thread()).goOn.turn, 1, 'on disk before the turn has ended')
  b.ctx.dispose()
  b.log = [{ seq: 1, type: 'turn/start', data: { turn: 1 } }, { seq: 2, type: 'turn/end', data: { turn: 1, reason: { kind: 'blocked' } } }]
  b.start()
  await until(() => b.texts().length === 2)
  assert.deepEqual(b.texts(), [notice(`${LINE}\n\nGo on with your task from where you stopped.`), 'also this'])
  // Its log has a later turn: it had the word already.
  b.clear()
  b.ctx.handlers['agent/pre-step'][0]({ agent: b.live.get(b.mine), messages: [], turn: 1, step: 9 }, async () => 'next')
  await wait(300)
  b.ctx.dispose()
  b.log.push({ seq: 3, type: 'turn/start', data: { turn: 2 } }, { seq: 4, type: 'turn/end', data: { turn: 2, reason: { kind: 'completed' } } })
  b.start()
  await wait(50)
  assert.deepEqual(b.texts(), [])
  b.ctx.dispose()
})

test('a pause or an archive between the stop and the word: no summary, or no word at all (0173 p1)', async () => {
  const b = await bench()
  b.pressure = 150000
  await b.step(3)
  await b.run('project pause dot')
  await b.end()
  await until(() => b.texts().length === 1)
  assert.ok(!b.order.includes('/compact'), 'a paused project makes no model call')
  await b.run('project resume dot')
  b.clear()
  b.pressure = 1000
  await b.step(1, [], 2)
  b.pressure = 150000
  await b.step(2, [], 2)
  b.archived = [b.mine]
  await b.end(2)
  await wait(30)
  assert.deepEqual(b.texts(), [])
  assert.equal((await b.thread()).goOn, undefined)
  b.ctx.dispose()
})

test('after any summary a thread gets its protocol and contract again, and the project\'s rules and memory; a failed one gives nothing (0173 p1)', async () => {
  const b = await bench()
  writeFileSync(join(b.root, 'projects', 'dot', 'rules.md'), 'Run make lint.')
  await b.run('memory set dot The port is 4000.')
  // As dsh runs a step's listeners: each is the next of the one before it.
  const read = async (id, step = 1, messages = [said('m1', 'go')], during = () => {}) => {
    const payload = { agent: b.live.get(id), messages, turn: 2, step }
    const call = (i) => (i < b.ctx.handlers['agent/pre-step'].length ? b.ctx.handlers['agent/pre-step'][i](payload, () => call(i + 1)) : (during(), Promise.resolve({ kind: 'enter', messages })))
    return (await call(0)).messages.map((m) => m.content[0].text)
  }
  const summarized = (id, data = {}) => b.ctx.listeners['session/event']({ id }, { type: 'compaction/end', data })
  await summarized(b.mine, { error: 'summarizer down' })
  assert.deepEqual(await read(b.mine), ['go'])
  await summarized(b.mine)
  assert.deepEqual(await read(b.mine, 1, []), [], 'a turn with nothing to read stays empty')
  const [protocol, memory, word] = await read(b.mine)
  assert.match(protocol, /^You are a thread of the project Dot: /)
  assert.ok(protocol.endsWith(`\n\n${CONTRACT}`))
  assert.match(memory, /^<project-rules project="Dot">\nRun make lint\.\n<\/project-rules>\n\n<project-memory project="Dot">\n.*The port is 4000/s)
  assert.equal(word, 'go')
  assert.deepEqual(await read(b.mine), ['go'], 'once')
  // DSH's own summary, made while a step is about to start, is in time for that step.
  assert.equal((await read(b.mine, 4, [], () => { b.ctx.handlers['session/event'].forEach((h) => h({ id: b.mine }, { type: 'compaction/end', data: {} })) })).length, 2)
  await summarized(b.hub)
  const hub = await read(b.hub)
  assert.deepEqual([hub.length, /^<project-rules/.test(hub[0])], [2, true], 'a coordinator keeps its protocol in the system prompt')
  b.ctx.dispose()
})

test('a check that failed before the stop and passes after it is no first-try pass (0173 row 5)', async () => {
  const b = await bench()
  await b.check('npm test')
  const stopping = async (turn) => {
    await b.event('assistant/message', { message: { content: [{ type: 'text', text: 'Status: done' }] } })
    await b.ctx.listeners['agent/turn-stopping']({ agent: b.live.get(b.mine), turn, signal: new AbortController().signal })
  }
  b.exits.push(1, 0, 0)
  await stopping(1)
  b.pressure = 150000
  assert.deepEqual(await b.step(5), { kind: 'reject' })
  await b.end(1)
  await until(() => b.texts().some((text) => text.includes('Go on with your task')))
  await stopping(2)
  await b.end(2, { kind: 'completed' })
  await until(() => b.reports().length === 1)
  assert.deepEqual((({ doneReports, firstTryPasses, checkRetries }) => [doneReports, firstTryPasses, checkRetries])(await b.stats()), [1, undefined, 1])
  // The next turn is a count of its own.
  await stopping(3)
  await b.end(3, { kind: 'completed' })
  await until(() => b.reports().length === 2)
  assert.equal((await b.stats()).firstTryPasses, 1)
  b.ctx.dispose()
})

test('an older thread: its rule for any input is refused when it is escalated, and the totals cover the whole task (0173 rows 9, 16)', async () => {
  const b = await bench()
  await b.thread()
  b.ctx.dispose()
  // As a version before these rows left it: a rule without inputs, and a review nobody counted.
  const file = join(b.root, 'store.json'), store = JSON.parse(readFileSync(file, 'utf8')), old = store.threads[b.mine]
  old.contract = { criteria: [{ id: 'A1', text: 'for every request, it answers', check: 'npm test' }] }
  old.review = { at: 1, turn: 1, held: [], broken: ['A1'], unproven: [], missing: [], departures: 0 }
  old.lastReportedTurn = 4
  old.usage = { 'p/m': { offPeak: { miss: 2e6, hit: 0, write: 0, out: 0, calls: 1 } } }
  writeFileSync(file, JSON.stringify(store))
  b.start()
  await wait(50)
  const spawn = (args) => b.tool('projects_spawn_thread').execute({ task: 'again', escalates: 'hookah/dot-1', provider: 'p', model: 'm', ...args }, { agent: b.live.get(b.hub), signal: new AbortController().signal })
  await assert.rejects(spawn({}), /^Error: criterion A1 speaks for any input: /)
  await spawn({ criteria: CRITERIA })
  const next = [...b.live.keys()].at(-1), event = (type, data) => b.ctx.listeners['session/event']({ id: next }, { type, data })
  await event('assistant/message', { message: { content: [{ type: 'text', text: 'Status: blocked' }] } })
  await event('turn/end', { turn: 3, reason: { kind: 'completed' } })
  await until(() => b.reports().length === 1)
  assert.match(b.reports()[0].content[0].text, /\nSo far: 2M tokens, 7 turns\n<\/thread-report>$/)
  b.ctx.dispose()
})

test('a task that has used its tokens stops at the next step, in the middle of a turn too, and only the owner lets it go on (0173 rows 17-21)', async () => {
  const b = await bench()
  const go = (kind) => b.post('/hookah/projects/thread/go-on', { sessionId: b.mine }, kind)
  await b.call(29e6)
  assert.equal(await b.step(3), 'next')
  assert.deepEqual(await go(), [400, `thread ${b.mine} is not stopped`])
  // Counted before the turn has ended, when the ledger takes it; a summary or the step cap would only spend more.
  await b.call(2e6)
  b.pressure = 200000
  assert.deepEqual(await b.step(101, [said('k1', 'also this')]), { kind: 'reject' })
  await b.end(1)
  await until(() => b.reports().length === 1)
  const report = b.reports()[0].content[0].text
  assert.match(report, /^<thread-report [^>]*reason="blocked" status="working"[^>]*>\nStopped: 31M tokens used on this task; only the owner lets it go on\nTask: One\n/)
  assert.match(report, /\nSo far: 31M tokens, 1 turn, 0 reviews/)
  assert.ok(!b.order.includes('/compact'))
  assert.equal((await b.state()).stopped, 31e6)

  // No tool gets past it, an escalation neither; what comes to it otherwise is kept and told no second time.
  const refusal = { message: 'thread hookah/dot-1 stopped at 31M tokens; the owner lets it go on with Go on in the project, or close it' }
  await assert.rejects(b.tool('projects_message_thread').execute({ thread: b.mine, text: 'go on' }, { agent: b.live.get(b.hub) }), refusal)
  await assert.rejects(b.tool('projects_spawn_thread').execute({ task: 'again', escalates: 'hookah/dot-1', provider: 'p', model: 'm' }, { agent: b.live.get(b.hub), signal: new AbortController().signal }), refusal)
  assert.deepEqual(await b.step(1, [said('k2', 'typed by hand')], 2), { kind: 'reject' })
  await b.end(2)
  await wait(100)
  assert.equal(b.reports().length, 1)
  assert.equal(b.texts().length, 0)
  assert.equal((await go('agent'))[0], 403)

  // It stays so over a reload; Go on brings what it has not read, once, and allows as much again.
  await b.thread()
  b.ctx.dispose()
  b.log.push({ seq: b.log.length + 1, type: 'turn/start', data: { turn: 2 } }, { seq: b.log.length + 2, type: 'turn/end', data: { turn: 2, reason: { kind: 'blocked' } } })
  b.start()
  await wait(100)
  assert.equal(b.texts().length, 0)
  b.pressure = 1000
  assert.deepEqual(await go(), [200, `thread ${b.mine} goes on`])
  await until(() => b.texts().length === 3)
  assert.deepEqual(b.texts(), [notice('Your task has used 31M tokens, and the owner lets you go on. Go on from where you stopped.'), 'also this', 'typed by hand'])
  assert.equal((await go())[0], 400, 'one press, one time')
  assert.equal((await b.state()).stopped, undefined)
  assert.equal(await b.step(1, [], 3), 'next')
  await b.call(29e6)
  assert.equal(await b.step(2, [], 3), 'next')
  await b.call(1e6)
  assert.deepEqual(await b.step(3, [], 3), { kind: 'reject' }, 'as much again')
  await b.end(3)
  await until(() => b.reports().length === 2)
  // Closing it does not lift the stop: its coordinator can close a thread too.
  await b.run(`thread resolve ${b.mine}`)
  assert.equal((await b.state()).state, 'resolved')
  await assert.rejects(b.tool('projects_message_thread').execute({ thread: b.mine, text: 'go on' }, { agent: b.live.get(b.hub) }), /stopped at 61M tokens; the owner lets it go on/)
  assert.equal((await b.post('/hookah/projects/project', { id: 'dot', changes: { threadStopTokens: 0 } }))[0], 200)
  assert.deepEqual(await b.step(1, [], 4), { kind: 'reject' }, 'a changed limit does not lift it either')
  b.ctx.dispose()
})

test('the count is the whole task: its subagents, and the threads it was escalated from; 0 never stops (0173 rows 17, 18)', async () => {
  const b = await bench()
  const spawn = () => b.tool('projects_spawn_thread').execute({ task: 'again', escalates: 'hookah/dot-1', provider: 'p', model: 'm' }, { agent: b.live.get(b.hub), signal: new AbortController().signal })
  for (const handler of b.ctx.handlers['subagent/start']) handler({ id: 'sub-1', parentSessionId: b.mine })
  await b.call(10e6)
  await b.call(15e6, 'sub-1')
  assert.equal(await b.step(2), 'next')
  await b.end(1, { kind: 'completed' })
  await b.thread()
  await spawn()
  const next = b.live.get([...b.live.keys()].at(-1)), step = () => b.ctx.handlers['agent/pre-step'][0]({ agent: next, messages: [], turn: 1, step: 2 }, async () => 'next')
  assert.equal(await step(), 'next')
  await b.call(6e6, next.id)
  assert.equal((await b.post('/hookah/projects/project', { id: 'dot', changes: { threadStopTokens: 0 } }))[0], 200)
  assert.equal(await step(), 'next')
  assert.equal((await b.post('/hookah/projects/project', { id: 'dot', changes: { threadStopTokens: 31000000 } }))[0], 200)
  assert.deepEqual(await step(), { kind: 'reject' })
  b.ctx.dispose()
})

test('a stop is reported and keeps its messages whatever happens around it (0173 rows 18, 20)', async () => {
  // Cancelled at the same moment: still told as a stop.
  let b = await bench()
  await b.call(30e6)
  assert.deepEqual(await b.step(1, [said('k1', 'also this')]), { kind: 'reject' })
  await b.end(1, { kind: 'aborted', reason: { kind: 'user' } })
  await until(() => b.reports().length === 1)
  assert.match(b.reports()[0].content[0].text, /\nStopped: 30M tokens used on this task/)
  // dsh cannot open the thread: the owner reads why, and nothing is lost.
  b.shut = true
  assert.deepEqual(await b.post('/hookah/projects/thread/go-on', { sessionId: b.mine }), [400, 'its log is broken'])
  b.shut = false
  assert.equal((await b.state()).stopped, 30e6)
  // It fails later: stopped as before, and the next press brings the message.
  const agent = b.live.get(b.mine), { steer } = agent
  agent.steer = () => { throw new Error('busy') }
  await b.post('/hookah/projects/thread/go-on', { sessionId: b.mine })
  await until(() => b.warned.some((line) => /did not go on by itself: busy/.test(line)))
  assert.equal((await b.state()).stopped, 30e6)
  assert.equal(b.reports().length, 1)
  agent.steer = steer
  b.clear()
  await b.post('/hookah/projects/thread/go-on', { sessionId: b.mine })
  await until(() => b.texts().includes('also this'))
  b.ctx.dispose()

  // A reload before its turn ended: told at start.
  b = await bench()
  await b.call(30e6)
  assert.deepEqual(await b.step(1), { kind: 'reject' })
  await b.thread()
  b.ctx.dispose()
  b.start()
  await until(() => b.reports().length === 1)
  assert.match(b.reports()[0].content[0].text, /\nStopped: 30M tokens used on this task/)
  b.ctx.dispose()
})

test('the count has every call once: the turn that runs, a summary, a subagent; a subagent stops too (0173 row 18)', async () => {
  const b = await bench()
  for (const handler of b.ctx.handlers['subagent/start']) handler({ id: 'sub-1', parentSessionId: b.mine })
  await b.call(10e6)
  await b.call(5e6, b.mine, true)
  await b.call(9e6, 'sub-1')
  await b.end(1, { kind: 'completed' })
  await until(() => b.reports().length === 1)
  // Folded by another reader in the middle of the next turn.
  await b.call(5e6)
  for (const handler of b.ctx.handlers['subagent/end']) handler({ id: 'sub-1' })
  assert.equal(await b.step(2, [], 2), 'next', '29M')
  await b.end(2, { kind: 'completed' })
  await until(() => b.reports().length === 2)
  assert.equal(await b.step(2, [], 3), 'next', 'still 29M')
  await b.call(1e6, 'sub-1')
  const sub = { id: 'sub-1', session: { id: 'sub-1', header: { cwd: '/w', origin: 'subagent', parentSession: b.mine } } }
  assert.deepEqual(await b.ctx.handlers['agent/pre-step'][0]({ agent: sub, messages: [], turn: 1, step: 5 }, async () => 'next'), { kind: 'reject' })
  assert.equal((await b.state()).stopped, undefined, 'the thread stops at its own next step')
  assert.deepEqual(await b.step(3, [], 3), { kind: 'reject' })
  assert.equal((await b.state()).stopped, 30e6)
  b.ctx.dispose()
})
