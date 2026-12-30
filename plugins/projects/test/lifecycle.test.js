import assert from 'node:assert/strict'
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mock, test } from 'node:test'
import { apply } from '../host/index.js'
import { CRITERIA, tmp, until, wait, fakeCtx } from './helpers.js'

test('pause: stops the project\'s running turns, holds every message that would start a step, refuses spawns, and resume delivers the note then the held messages (0126 P1)', async () => {
  const root = tmp()
  const repo = realpathSync(tmp())
  let command
  const routes = {}
  const live = new Map()
  const tools = []
  const sent = []
  let hubId
  const newAgent = (sessionId, header = {}) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header }, followups: [], cancels: [], model: { current: () => undefined, select: () => {} },
      followup(m) { this.followups.push(m); sent.push([sessionId, m]) }, steer(m) { this.followup(m) },
      cancel(...args) { this.cancels.push(args) },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  let jobsOf = () => []
  const services = {
    // 0141 row 1: a background job in flight holds a working turn.
    jobs: { list: (caller) => jobsOf().map((job) => ({ owner: caller, ...job })) },
    commands: { register: (def) => { command = def; return () => {} } },
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await options.setup?.({}, agent)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
      list: () => [...live.values()],
    },
    // The coordinator resolves slowest, so only an awaited note can land before the held messages.
    sessionController: { resolveAgent: async (id) => { if (id === hubId) await wait(5); return { agent: live.get(id) ?? newAgent(id) } } },
    tools: {},
    agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm', reasoningEffort: '' }) },
    worktrees: { create: async (_a, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: 'c'.repeat(40), repositoryRoot: repo }) },
  }
  let ctx = fakeCtx(services)
  apply(ctx, { root })
  const run = async (rawInput) => (await command.handler({ agent: { id: 'user' }, rawInput })).text
  const post = async (path, body) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
    await routes[path].handler(req, res, { principal: { kind: 'owner' } })
    return res.body
  }
  const stored = () => JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
  await run(`project add Dot ${repo}`)
  await run(`project add Two ${realpathSync(tmp())}`)
  await run('project coordinator dot')
  hubId = [...live.keys()][0]
  const spawn = tools.find(([id, t]) => id === hubId && t.name === 'projects_spawn_thread')[1]
  const give = (task) => spawn.execute({ dir: repo, title: task === 'busy' ? 'Busy thread' : task, task, criteria: CRITERIA }, { agent: live.get(hubId) })
  const [busy, quiet] = [(await give('busy')).split(' ')[1], (await give('quiet')).split(' ')[1]]
  const sub = newAgent('sub-1', { origin: 'subagent', parentSession: busy })
  const stranger = newAgent('stranger')
  for (const agent of [live.get(hubId), live.get(busy), sub, stranger]) agent.status = 'running'

  // Rows 1-2: Pause stops the running turns of the coordinator, a thread and its subagent, not another session.
  assert.equal(await run('project pause dot'), 'project dot paused; 3 turns stopped')
  const stop = [{ kind: 'hook', reason: 'hookah-projects: project dot paused' }, { keepInbox: true }]
  assert.deepEqual([hubId, busy, 'sub-1', quiet, 'stranger'].map((id) => live.get(id).cancels), [[stop], [stop], [stop], [], []])
  assert.equal(await run('project pause dot'), 'project dot is already paused', 'p1#2')
  for (const agent of live.values()) agent.status = 'idle'

  // Row 3: every step of the project's sessions is refused and its messages held, in order; other sessions go on.
  const gate = (agent, messages) => ctx.handlers['agent/pre-step'][0]({ agent, messages, turn: 2, step: 1 }, async () => 'next')
  const report = { id: 'r1', role: 'user', content: [{ type: 'text', text: 'a report' }], source: { kind: 'projects-report' } }
  const owner = { id: 'o1', role: 'user', content: [{ type: 'text', text: 'from the owner' }], source: { kind: 'user' } }
  const child = { id: 'c1', role: 'user', content: [{ type: 'text', text: 'subagent done' }], source: { kind: 'subagent' } }
  assert.deepEqual(await gate(sub, [child]), { kind: 'reject' })
  assert.deepEqual(await gate(live.get(hubId), [report, owner]), { kind: 'reject' })
  assert.deepEqual(await gate(live.get(quiet), []), { kind: 'reject' })
  assert.equal(await gate(stranger, [owner]), 'next')

  // A thread turn the gate refused ends as blocked and reports nothing; its messages are held instead (p1#3).
  await ctx.listeners['session/event']({ id: quiet }, { type: 'turn/start', data: { turn: 1 } })
  await ctx.listeners['session/event']({ id: quiet }, { type: 'turn/end', data: { turn: 1, reason: { kind: 'blocked' } } })
  await wait(50)
  assert.deepEqual(live.get(hubId).followups.filter((m) => m.source.kind === 'projects-report'), [])

  // Row 4: every spawn is refused, the owner's too.
  await assert.rejects(give('more'), /^Error: project dot is paused; resume it first$/)
  assert.equal(await run('thread dot by hand'), 'hookah-projects: project dot is paused; resume it first')

  // Row 1: the pause and what it holds are on disk and outlive a restart.
  await wait(300)
  const paused = stored().projects.dot
  assert.equal(paused.pauseReason, 'owner')
  assert.deepEqual(paused.pauseStopped, [hubId, busy, 'sub-1'])
  assert.deepEqual(paused.held, [{ sessionId: 'sub-1', message: child }, { sessionId: hubId, message: report }, { sessionId: hubId, message: owner }])
  ctx.dispose()
  ctx = fakeCtx(services)
  apply(ctx, { root })
  assert.deepEqual(await gate(live.get(busy), []), { kind: 'reject' }, 'still paused after a restart')
  const state = (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects
  assert.deepEqual([state[0].pausedAt, state[0].pauseReason, state[1].pausedAt], [paused.pausedAt, 'owner', undefined], 'row 7: the state carries the pause')

  // Row 6: Resume tells the coordinator first which turns stopped, then delivers the held messages in order.
  sent.length = 0
  assert.equal(await run('project resume dot'), 'project dot resumed; 3 held messages delivered')
  const at = new Date(paused.pausedAt).toISOString().slice(11, 16)
  assert.match(sent[0][1].content[0].text, new RegExp(`^The owner resumed project Dot, paused ${at} to \\d\\d:\\d\\d UTC \\(owner\\)\\. Turns the pause stopped: hookah/dot-1, yours\\. Held messages follow; a stopped thread continues only when you message it\\.$`))
  assert.equal(sent[0][1].source.kind, 'projects-pause')
  assert.deepEqual(sent.slice(1), [['sub-1', child], [hubId, report], [hubId, owner]])
  assert.equal(await gate(live.get(busy), []), 'next')
  await wait(300)
  assert.deepEqual(['pausedAt', 'pauseReason', 'pauseStopped', 'held'].filter((key) => key in stored().projects.dot), [])
  assert.equal(await run('project resume dot'), 'hookah-projects: project dot is not paused')

  // 0126 P2, row 9: step 101 of a thread, or of its subagent in its own turn, is refused; the coordinator's side is not capped.
  const step = (agent, n) => ctx.handlers['agent/pre-step'][0]({ agent, messages: [], turn: 3, step: n }, async () => 'next')
  assert.deepEqual(await Promise.all([step(live.get(busy), 100), step(live.get(busy), 101), step(sub, 101), step(live.get(hubId), 500), step(stranger, 500)]),
    ['next', { kind: 'reject' }, { kind: 'reject' }, 'next', 'next'])
  // 0128 row 21, p1#8: the thread's latest step the cap let through reaches the panel while its turn runs.
  const stepOf = async (id) => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json())
    .projects.find((p) => p.id === 'dot').threads.find((t) => t.sessionId === id)?.step
  assert.equal(await stepOf(busy), 100)
  // 0173 row 7: the first cap since its last report is no report: Hookah has the thread go on.
  const event = (id, type, data) => ctx.listeners['session/event']({ id }, { type, data })
  const reports = () => live.get(hubId).followups.filter((m) => m.source.kind === 'projects-report').map((m) => m.content[0].text)
  const before = reports().length
  live.get(busy).followups.length = 0
  await event(busy, 'turn/end', { turn: 3, reason: { kind: 'blocked' } })
  await until(() => live.get(busy).followups.length > 0)
  assert.deepEqual(live.get(busy).followups.map((m) => m.content[0].text),
    ['<projects-notice project="Dot">\nHookah stopped this turn after 100 model calls. Go on from where you are. If the same thing keeps failing, end with Status: blocked and say what fails.\n</projects-notice>'])
  assert.equal(reports().length, before)
  // The next cap before a report is its coordinator's. Row 10: the turn it stopped reports with the Stopped line first, as working whatever its text said (p2#7), and counts.
  assert.deepEqual(await step(live.get(busy), 101), { kind: 'reject' })
  await event(busy, 'turn/start', { turn: 3 })
  await event(busy, 'assistant/message', { message: { content: [{ type: 'text', text: `${'All set. '.repeat(700)}\nStatus: done` }] } })
  await event(busy, 'turn/end', { turn: 3, reason: { kind: 'blocked' } })
  await until(() => reports().at(-1)?.includes('turn="3"'))
  assert.match(reports().at(-1), /^<thread-report [^>]*turn="3" reason="blocked" status="working"[^>]*>\nStopped: the step cap of 100 model calls in one turn\nTask: Busy thread\n\nAll set\. /)
  assert.match(reports().at(-1), /\n\[summary cut at 5988 characters\]\nStatus: done\n/, 'the title, and 6000 characters of the text by default (0156 rows 1-2)')
  // 0128 rows 19, 21: the capped turn is stored as working, with its time; its step is gone once the turn ends.
  await wait(300)
  assert.deepEqual([stored().threads[busy].lastStatus, typeof stored().threads[busy].lastReportAt], ['working', 'number'])
  assert.equal(await stepOf(busy), undefined)
  // A later turn that says working, a job running, is held as before; 0 turns the cap off, and a lower cap applies at once.
  const count = reports().length
  jobsOf = () => [{ status: 'running' }]
  await event(busy, 'assistant/message', { message: { content: [{ type: 'text', text: 'Status: working' }] } })
  await event(busy, 'turn/end', { turn: 4, reason: { kind: 'completed' } })
  await wait(50)
  jobsOf = () => []
  assert.equal(reports().length, count)
  assert.equal(stored().threads[busy].lastStatus, 'working', '0128 p1#7: a held turn says it works on')
  assert.equal((await post('/hookah/projects/defaults', { changes: { maxStepsPerTurn: 0 } })).ok, true)
  assert.equal(await step(live.get(busy), 1000), 'next')
  assert.equal((await post('/hookah/projects/project', { id: 'dot', changes: { maxStepsPerTurn: 3 } })).ok, true, 'its own beside 0 for all projects (0165 row 5)')
  assert.deepEqual([await step(live.get(quiet), 3), await step(live.get(quiet), 4)], ['next', { kind: 'reject' }])
  await wait(300)
  assert.deepEqual([stored().projects.dot.stats.stepCaps, stored().projects.dot.stats.doneReports], [2, undefined])

  // Row 7: the owner's route; row 8: archiving a paused project clears its pause and what it held.
  assert.deepEqual(await post('/hookah/projects/project/pause', { projectId: 'dot', paused: 'yes' }), { error: 'body must be { projectId, paused }' })
  assert.deepEqual(await post('/hookah/projects/project/pause', { projectId: 'dot', paused: true }), { ok: true, text: 'project dot paused; 0 turns stopped' })
  await gate(live.get(quiet), [owner])
  services.workspaceRegistry = { archivedSessionIds: [], archiveSession: async () => {} }
  assert.match(await run('project archive dot'), /^project dot archived/)
  await wait(300)
  assert.deepEqual(['pausedAt', 'pauseReason', 'pauseStopped', 'held'].filter((key) => key in stored().projects.dot), [])
  assert.equal(await run('project pause dot'), 'hookah-projects: project dot is archived; unarchive it first', 'p1#4')
  // Removing a paused project takes what it held with it.
  await run('project pause two')
  await run('project rm two')
  await wait(300)
  assert.equal(stored().projects.two, undefined)
  // A removed project's threads are not capped (0126 row 9).
  await run('project rm dot')
  assert.equal(await step(live.get(busy), 4), 'next')
})

test('rollover: the old coordinator writes a handoff while its messages are held, a fresh one starts from it and the state, the old one is archived; automatic, failed and restarted rollovers (0127 P2)', async () => {
  const at = (text) => Date.parse(`${text}Z`)
  // The 4 seconds an old coordinator stays, ended by the test (0165 row 20).
  const stays = [], real = globalThis.setTimeout
  const timeouts = mock.method(globalThis, 'setTimeout', (fn, ms, ...rest) => (ms === 4000 ? (stays.push(fn), { unref() {} }) : real(fn, ms, ...rest)))
  const leaves = async () => { for (const fn of stays.splice(0)) fn(); await new Promise((done) => real(done, 20)) }
  mock.timers.enable({ apis: ['Date', 'setInterval'], now: at('2026-12-21T10:00') })
  try {
    const root = tmp()
    const repo = realpathSync(tmp())
    let command
    const routes = {}
    const live = new Map()
    const tools = []
    const logs = {}
    let failCreate
    let refuse = 0
    const newAgent = (sessionId, header = {}) => {
      const agent = {
        id: sessionId, status: 'idle', children: 0, session: { id: sessionId, header }, followups: [], model: { current: () => undefined, select: () => {} },
        followup(m) { this.followups.push(m) }, steers: [], steer(m) { this.steers.push(m) },
        ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
      }
      live.set(sessionId, agent)
      return agent
    }
    const archived = [], mounted = []
    const titles = []
    const services = {
      // Each title with the messages its session had by then: 0145 row 7 names a coordinator before its brief.
      sessionTitle: { rename: (session, title) => { titles.push([session.id, title, live.get(session.id).followups.length]) } },
      commands: { register: (def) => { command = def; return () => {} } },
      webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
      agents: {
        create: async (options) => {
          if (failCreate !== undefined) throw new Error(failCreate)
          const agent = newAgent(options.sessionId)
          await options.setup?.({}, agent)
          await ctx.listeners['agent/created']({ agent, source: 'startup' })
          return { agent, dispose: async () => {} }
        },
        get: (id) => live.get(id),
        list: () => [...live.values()],
      },
      sessionController: {
        resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }),
        events: async ({ address }) => ({ records: logs[address.sessionId] ?? [], hasMore: false, cursor: 0 }),
      },
      subagents: { capacityOf: (agent) => ({ running: agent.children }) },
      tools: {},
      agentPresets: { resolve: async (id) => ({ id: id ?? 'usual' }), mount: async (_ctx, id) => { mounted.push(id) } },
      agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm', reasoningEffort: '' }) },
      worktrees: { create: async (_a, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: 'c'.repeat(40), repositoryRoot: repo }) },
      workspaceRegistry: {
        archivedSessionIds: archived,
        create: async () => ({ attachSession: async () => {} }),
        archiveSession: async (id) => {
          if (refuse > 0) { refuse--; throw Object.assign(new Error('active'), { activity: [{ kind: 'turn' }] }) }
          archived.push(id)
        },
      },
    }
    let ctx = fakeCtx(services)
    apply(ctx, { root })
    const run = async (rawInput) => (await command.handler({ agent: { id: 'user' }, rawInput })).text
    const post = async (path, body) => {
      const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
      const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
      await routes[path].handler(req, res, { principal: { kind: 'owner' } })
      return res.body
    }
    const stored = () => JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
    const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
    const owners = async () => (await (await routes['/hookah/projects/owners'].resource(new Request('http://x/hookah/projects/owners'))).json()).owners
    const event = (id, type, data) => ctx.listeners['session/event']({ id }, { type, data })
    const said = (text) => ({ message: { content: [{ type: 'text', text }] } })
    const gate = (id, messages, turn, step = 1) => ctx.handlers['agent/pre-step'][0]({ agent: live.get(id), messages, turn, step }, async () => ({ kind: 'enter', messages }))
    const message = (id, kind = 'projects-report') => ({ id, role: 'user', content: [{ type: 'text', text: id }], source: { kind } })
    const call = (seq, inputTokens) => ({ type: 'event', event: { type: 'assistant/message', seq, time: Date.now(), data: { message: { source: { kind: 'model', provider: 'p', model: 'm' } }, usage: { inputTokens, outputTokens: 1 } } } })
    const minutes = async (n) => { for (let i = 0; i < n; i++) { mock.timers.tick(60000); await wait(5) } await wait(30) }

    await run(`project add Dot ${repo}`)
    await run(`project add Two ${realpathSync(tmp())}`)
    await run('project coordinator dot')
    const hub = [...live.keys()][0]
    assert.equal((await post('/hookah/projects/project', { id: 'dot', changes: { budgetDaily: 5 } })).ok, true)
    const spawn = tools.find(([id, t]) => id === hub && t.name === 'projects_spawn_thread')[1]
    const busy = (await spawn.execute({ dir: repo, title: 'Busy', task: 'busy', criteria: CRITERIA }, { agent: live.get(hub) })).split(' ')[1]
    await event(busy, 'assistant/message', said('Did it.\nStatus: done'))
    await event(busy, 'turn/end', { turn: 1, reason: { kind: 'completed' } })
    logs[hub] = [call(1, 139400)]
    await event(hub, 'turn/end', { turn: 1, reason: { kind: 'completed' } })
    await wait(50)
    assert.equal((await state()).coordinator.context, 139400)

    // A preset chosen while the coordinator runs waits for the next one (0165 row 7).
    assert.equal((await post('/hookah/projects/project', { id: 'dot', changes: { coordinatorPreset: 'plan' } })).ok, true)
    assert.deepEqual(mounted, ['usual', 'usual'], 'the coordinator and its thread')

    // Row 4: the owner's refusals, in order.
    assert.equal(await run('project rollover nope'), 'hookah-projects: unknown project nope')
    assert.equal(await run('project rollover two'), 'hookah-projects: project two has no coordinator')
    await run('project archive two')
    assert.equal(await run('project rollover two'), 'hookah-projects: project two is archived; unarchive it first')
    await run('project pause dot')
    assert.equal(await run('project rollover dot'), 'hookah-projects: project dot is paused; resume it first')
    await run('project resume dot')
    assert.equal(await run('project rollover'), 'hookah-projects: project rollover takes one project id\n' + (await run('help')).replace(/^hookah-projects: [^\n]*\n/, ''))

    // Rows 4, 6, 16-17: the route starts it, the record is kept and shown, the request goes out; no second one, no pause.
    live.get(hub).followups.length = 0
    assert.deepEqual(await post('/hookah/projects/project/rollover', { projectId: 'dot' }), { ok: true, text: 'project dot is rolling over to a fresh coordinator' })
    const record = { from: hub, startedAt: '2026-12-21T10:00:00.000Z', by: 'owner' }
    assert.deepEqual((await state()).rollover, record)
    const [request] = live.get(hub).followups
    assert.equal(request.source.kind, 'projects-rollover')
    assert.equal(request.content[0].text, 'Hookah is moving project Dot to a fresh coordinator session: this one has grown to 139K tokens. Write a handoff for your successor and end your turn; call no tools.\n'
      + 'In under 400 words: what the owner decided or asked that no spec, memory line or thread task holds yet; what you are waiting on, and from whom; what you meant to do next; '
      // 0140 row 7.
      + "rules worth proposing that you have not proposed, one line each with the threads: a standing rule two or more threads' reports support, or a review rule for a defect a review missed.\n"
      + 'Leave out what the project state shows: threads, their reports, reviews owed, queued starts, budget.')
    assert.equal(await run('project rollover dot'), 'hookah-projects: project dot is already rolling over')
    assert.equal(await run('project pause dot'), 'hookah-projects: project dot is rolling over; pause it when that is done')
    assert.equal(await run('project archive dot'), 'hookah-projects: project dot is rolling over; archive it when that is done', 'p2#14')
    assert.equal(await run('project rm dot'), 'hookah-projects: project dot is rolling over; remove it when that is done', 'p2#14')

    // Row 8: the request enters; a report in the same step is held, a first step left empty is refused, a later one goes on.
    const report = message('a report')
    assert.deepEqual(await gate(hub, [request, report], 2), { kind: 'enter', messages: [request] })
    const owner = message('from the owner', 'user')
    assert.deepEqual(await gate(hub, [owner], 3), { kind: 'reject' })
    const mid = message('mid-turn')
    assert.deepEqual(await gate(hub, [mid], 2, 2), { kind: 'enter', messages: [] }, 'p2#10')
    await wait(300)
    assert.deepEqual(stored().projects.dot.held, [{ sessionId: hub, message: report }, { sessionId: hub, message: owner }, { sessionId: hub, message: mid }])

    // Rows 7, 9-14: the request turn's last text is the handoff; the successor is briefed, then gets what was held.
    refuse = 1
    await event(hub, 'assistant/message', said('Owner wants X.'))
    await event(hub, 'assistant/message', said(''))
    await event(hub, 'turn/end', { turn: 2, reason: { kind: 'completed' } })
    await wait(50)
    const next = [...live.keys()].find((id) => ![hub, busy].includes(id))
    assert.deepEqual(titles, [[hub, 'Dot coordinator', 0], [busy, 'Busy', 0], [next, 'Dot coordinator', 0]], '0145 row 7')
    assert.deepEqual(live.get(next).followups.map((m) => m.content[0].text), [
      `You take over as coordinator of the project Dot (id dot) from session ${hub}, which grew to 139K tokens and was archived; the owner can still read it.\n\n`
      + 'Its handoff:\nOwner wants X.\n\n'
      + `Project state now:\n- hookah/dot-1 (${busy}) "Busy": idle, last report done on turn 1, review owed\n- Today $0.00 of $5.00\n\n`
      + 'Propose with projects_propose_rule each rule the handoff lists as worth proposing; then reply in one line that you are ready, and wait for the owner or a report.',
      'a report', 'from the owner', 'mid-turn',
    ])
    await wait(300)
    let dot = stored().projects.dot
    assert.deepEqual([dot.coordinatorSessionId, dot.previousCoordinators, dot.coordinatorContext, dot.rollover, dot.held, dot.stats.rollovers, dot.archiveOwed],
      [next, [hub], undefined, undefined, undefined, 1, [hub]], 'owed from the switch on')
    await minutes(1)
    assert.deepEqual([archived, refuse], [[], 1], 'the minute check leaves it its 4 seconds, for a page to go to the new one')
    await leaves()
    assert.deepEqual([archived, refuse], [[], 0], 'DSH refused the archive as active: still owed')
    assert.equal((await state()).coordinator.sessionId, next)
    assert.deepEqual(mounted, ['usual', 'usual', 'plan'], 'the preset chosen before (0165 row 7)')
    assert.deepEqual(await owners(), { [hub]: next, [next]: next, [busy]: next }, '0144 row 1: the old coordinator\'s thread belongs to the new one, and so does it')
    // p2#15: while DSH has not archived the old session, a message that reaches it goes on to the new coordinator.
    assert.deepEqual(await gate(hub, [message('late')], 4), { kind: 'reject' })
    await wait(20)
    assert.equal(live.get(next).followups.at(-1).content[0].text, 'late')
    await minutes(1)
    await wait(300)
    assert.deepEqual([archived.includes(hub), stored().projects.dot.archiveOwed], [true, undefined], 'row 13: the minute check archives it')
    const after = message('to the archived one', 'user')
    assert.deepEqual(await gate(hub, [after], 5), { kind: 'enter', messages: [after] }, 'once archived, it is left to DSH')

    // Row 9: the old one's calls still count.
    logs[hub].push(call(2, 10))
    await event(hub, 'turn/end', { turn: 4, reason: { kind: 'blocked' } })
    await wait(50)
    assert.deepEqual([(await state()).coordinator.usage.total, (await state()).coordinator.context], [139400 + 1 + 10 + 1, undefined])

    // Row 5, 0133 row 1: automatic once past Roll over at and idle 10 minutes, with no running turn (p2#5); subagents may run.
    assert.equal((await post('/hookah/projects/project', { id: 'dot', changes: { rolloverTokens: 1000 } })).ok, true, 'its own (0165 row 5)')
    assert.equal((await state()).rolloverTokens, 1000, 'the page draws its own limit')
    logs[next] = [call(1, 5000)]
    await event(next, 'turn/end', { turn: 1, reason: { kind: 'completed' } })
    await minutes(9)
    assert.equal((await state()).rollover, undefined, 'not before 10 idle minutes')
    live.get(next).children = 1
    await minutes(1)
    assert.equal((await state()).rollover?.by, 'auto', '0133 row 1: at 10 idle minutes, a running subagent does not hold it back')
    assert.match(live.get(next).followups.at(-1).content[0].text, /^Hookah is moving project Dot to a fresh coordinator session: this one has grown to 5K tokens\./)

    // Row 7: a request turn that ends in an error leaves no handoff, though it wrote text.
    const auto = live.get(next).followups.at(-1)
    await gate(next, [auto], 2)
    await event(next, 'assistant/message', said('half a handoff'))
    refuse = 1
    await event(next, 'turn/end', { turn: 2, reason: { kind: 'error' } })
    await wait(50)
    const third = [...live.keys()].at(-1)
    await leaves()
    // 0133 row 3: its subagent still runs, so DSH refuses the archive; what the subagent sends goes on to the successor.
    assert.deepEqual(stored().projects.dot.archiveOwed, [next])
    assert.deepEqual(await gate(next, [message('Background subagent ci finished')], 3), { kind: 'reject' })
    await wait(20)
    assert.equal(live.get(third).followups.at(-1).content[0].text, 'Background subagent ci finished')
    live.get(next).children = 0
    archived.push(busy)
    assert.match(live.get(third).followups[0].content[0].text, /\n\nIts handoff:\n\(the previous coordinator wrote no handoff\)\n\nProject state now:\n- hookah\/dot-1/)

    // Rows 7, 15: no handoff within 10 minutes and no successor made: the coordinator stays, is told, gets its messages back.
    logs[third] = [call(1, 7000)]
    await event(third, 'turn/end', { turn: 1, reason: { kind: 'completed' } })
    failCreate = 'no model'
    await minutes(11)
    assert.equal((await state()).rollover?.from, third)
    await gate(third, [message('meanwhile')], 2)
    await minutes(10)
    await wait(300)
    assert.deepEqual(live.get(third).followups.slice(-2).map((m) => m.content[0].text), [
      'Hookah could not start a fresh coordinator for project Dot: no model. You stay its coordinator; tell the owner. Held messages follow.', 'meanwhile'])
    dot = stored().projects.dot
    assert.deepEqual([dot.coordinatorSessionId, dot.previousCoordinators, dot.rollover, dot.held], [third, [hub, next], undefined, undefined])
    // p2#13: the turn the failure's own messages start does not count as another turn; the owner's does.
    await gate(third, live.get(third).followups.slice(-2), 3)
    await event(third, 'turn/end', { turn: 3, reason: { kind: 'completed' } })
    const told = live.get(third).followups.length
    await minutes(40)
    assert.equal(live.get(third).followups.length, told, 'a failed automatic one waits for another turn: no new request')
    failCreate = undefined
    await gate(third, [message('the owner asks', 'user')], 4)
    await event(third, 'turn/end', { turn: 4, reason: { kind: 'completed' } })
    live.get(third).status = 'running'
    await minutes(10)
    assert.equal((await state()).rollover, undefined, 'p2#5: not while its turn runs')
    live.get(third).status = 'idle'
    await minutes(1)
    assert.equal((await state()).rollover?.by, 'auto', 'after that turn it starts again')
    // Row 7: no handoff within 10 minutes; the successor starts without one.
    await minutes(10)
    const fourth = [...live.keys()].at(-1)
    assert.match(live.get(fourth).followups[0].content[0].text, new RegExp(`from session ${third}, which grew to 7K tokens and was archived; the owner can still read it\\.\\n\\nIts handoff:\\n\\(the previous coordinator wrote no handoff\\)`))

    // Row 15: a restart mid-rollover goes on without a handoff at its first minute, with the state as it is now.
    archived.splice(archived.indexOf(busy), 1)
    await run('project rollover dot')
    ctx.dispose()
    await wait(300)
    const disk = stored()
    // A thread the owner started has no title (0145 row 5).
    Object.assign(disk.threads[busy], { state: 'resolved', title: undefined, check: { at: 1, passed: false, exitCode: 1 } })
    disk.queued = {
      'queued-1': { projectId: 'dot', args: { task: 'later\n  job' }, by: 'command', startsAt: '2026-12-21T22:00:00.000Z', model: 'p/m', factor: 0.5 },
      'queued-2': { projectId: 'dot', args: { title: 'Unchecked start', task: 'unchecked' }, by: 'command' },
    }
    // 0141 row 5: the waits, oldest first, and the old coordinator's subagents that still run.
    disk.projects.dot.prWaits = { 'https://x/pull/2': { at: Date.UTC(2026, 11, 21, 23, 5) }, 'https://x/pull/1': { at: Date.UTC(2026, 11, 21, 22, 40) } }
    writeFileSync(join(root, 'store.json'), JSON.stringify(disk))
    live.get(fourth).children = 2
    ctx = fakeCtx({ ...services, worktrees: undefined })
    apply(ctx, { root })
    await minutes(1)
    const fifth = [...live.keys()].at(-1)
    assert.equal(live.get(fifth).followups[0].content[0].text.split('\n\n').slice(1, 3).join('\n\n'),
      `Its handoff:\n(the previous coordinator wrote no handoff)\n\nProject state now:\n- hookah/dot-1 (${busy}): resolved, last report done on turn 1, check failed\n`
      + '- Watching https://x/pull/1 since 22:40 UTC; Hookah tells you of each change once it settles, and when it merges or closes\n- Watching https://x/pull/2 since 23:05 UTC; Hookah tells you of each change once it settles, and when it merges or closes\n'
      + "- 2 of the previous coordinator's subagents still run; their answers come to you\n"
      + '- Queued: later job — starts 22:00 UTC, p/m at 0.5×\n- Queued: Unchecked start — start not checked yet\n- Today $0.00 of $5.00')
    await wait(300)
    await leaves()
    dot = stored().projects.dot
    assert.deepEqual([dot.coordinatorSessionId, dot.previousCoordinators, dot.rollover, dot.stats.rollovers], [fifth, [hub, next, third, fourth], undefined, 4])
    assert.ok(archived.includes(fourth))

    // p2#8: a request that cannot be sent goes on at once, without a handoff; '(no open threads)' when none is open.
    archived.push(busy)
    // 0141 row 5: one subagent of the old coordinator still runs.
    live.get(fifth).children = 1
    const resolveAgent = services.sessionController.resolveAgent
    services.sessionController.resolveAgent = async (id) => (id === fifth ? { error: new Error('gone') } : resolveAgent(id))
    assert.equal(await run('project rollover dot'), 'project dot is rolling over to a fresh coordinator')
    await wait(50)
    const sixth = [...live.keys()].at(-1)
    assert.match(live.get(sixth).followups[0].content[0].text, /\(the previous coordinator wrote no handoff\)\n\nProject state now:\n\(no open threads\)\n- Watching https:\/\/x\/pull\/1 since 22:40 UTC[^\n]*\n- Watching https:\/\/x\/pull\/2 [^\n]*\n- 1 of the previous coordinator's subagents still runs; its answer comes to you\n- Queued: later job/)
    services.sessionController.resolveAgent = resolveAgent
    await leaves()

    // Row 15: a record whose successor is already made gets none again: what was held goes to it, and without the
    // workspace registry the old session is left as it is (row 13).
    ctx.dispose()
    await wait(300)
    const again = stored()
    const leftover = message('left over')
    Object.assign(again.projects.dot, { rollover: { from: 'stray', startedAt: '2026-12-21T09:00:00.000Z', by: 'owner' }, held: [{ sessionId: 'stray', message: leftover }] })
    writeFileSync(join(root, 'store.json'), JSON.stringify(again))
    const sessions = live.size
    ctx = fakeCtx({ ...services, worktrees: undefined, workspaceRegistry: undefined })
    apply(ctx, { root })
    await minutes(1)
    await wait(300)
    dot = stored().projects.dot
    assert.deepEqual([live.size, live.get(sixth).followups.at(-1), dot.coordinatorSessionId, dot.rollover, dot.held, dot.archiveOwed, archived.includes('stray')],
      [sessions, leftover, sixth, undefined, undefined, undefined, false])
    ctx.dispose()
  } finally {
    timeouts.mock.restore()
    mock.timers.reset()
  }
})

test('a coordinator is told once which subagents a DSH reload stopped (0131 rows 9-11)', async () => {
  const root = tmp()
  const repo = tmp()
  const hour = 3_600_000
  const now = Date.now()
  const cursor = (extra = {}) => ({ root: 'hub', parent: 'hub', seq: -1, startedAt: now - hour, ...extra })
  writeFileSync(join(root, 'store.json'), JSON.stringify({
    format: 1, defaults: {}, threads: {},
    projects: {
      dot: { id: 'dot', name: 'Dot', dirs: [repo], coordinatorSessionId: 'hub', previousCoordinators: ['prev', 'gone'] },
      // An archived project's coordinator, and one archived in DSH: archiving stops children the same way, and neither is told.
      shelved: { id: 'shelved', name: 'Shelved', dirs: [repo], coordinatorSessionId: 'shelf', archivedAt: 1 },
      boxed: { id: 'boxed', name: 'Boxed', dirs: [repo], coordinatorSessionId: 'box' },
    },
    usageCursors: {
      stopped: cursor(), done: cursor(), cancelled: cursor(), broken: cursor(),
      old: cursor({ startedAt: now - 25 * hour }), legacy: cursor({ startedAt: undefined }),
      noticed: cursor({ stopNoticed: true }), other: cursor({ parent: 'elsewhere' }),
      shelfChild: cursor({ root: 'shelf', parent: 'shelf' }), boxChild: cursor({ root: 'box', parent: 'box' }),
      // 0133 p1#2: a previous coordinator's, told to the current one; none for one archived in DSH.
      prevChild: cursor({ root: 'prev', parent: 'prev' }), goneChild: cursor({ root: 'gone', parent: 'gone' }),
    },
  }))
  const entries = (list) => list.map((event, seq) => ({ type: 'event', event: { seq, time: seq, ...event } }))
  const end = (kind, by) => entries([{ type: 'turn/start', data: { turn: 1 } }, { type: 'turn/end', data: { turn: 1, reason: { kind, ...(by ? { reason: { kind: by } } : {}) } } }])
  const logs = new Map([
    ['hub', entries([
      { type: 'subagent/catalog', data: { childId: 'stopped', name: 'rev', label: 'Review dot-1' } },
      { type: 'subagent/catalog', data: { childId: 'done', name: 'ci', label: 'Watch CI' } },
    ])],
    // 0141 row 4: a reload's stop reads disposed in DSH's log; a parent's stop parent.
    ['stopped', end('aborted', 'disposed')], ['done', end('completed')], ['cancelled', end('aborted', 'user')],
    ['old', end('aborted', 'parent')], ['legacy', end('aborted', 'parent')], ['noticed', end('aborted', 'parent')], ['other', end('aborted', 'parent')],
    ['shelfChild', end('aborted', 'parent')], ['boxChild', end('aborted', 'parent')],
    ['prev', entries([{ type: 'subagent/catalog', data: { childId: 'prevChild', name: 'ci', label: 'Watch CI' } }])],
    ['prevChild', end('aborted', 'parent')], ['goneChild', end('aborted', 'parent')],
  ])
  let hubUnreadable = false
  let unreadable = true
  const warned = []
  const hubAgent = {
    id: 'hub', status: 'idle', session: { id: 'hub', header: {} }, followups: [],
    followup(m) { this.followups.push(m) },
    ctx: { effect: (fn) => fn(), tools: { register: () => () => {}, restrict: () => () => {} } },
  }
  const ctx = fakeCtx({
    commands: { register: () => () => {} },
    agents: { get: (id) => (id === 'hub' ? hubAgent : undefined) },
    workspaceRegistry: { archivedSessionIds: ['box', 'gone'] },
    sessionController: {
      resolveAgent: async (id) => (id === 'hub' ? { agent: hubAgent } : { error: new Error(`no ${id}`) }),
      events: async ({ address, beforeSeq }) => {
        const id = address.childSessionId ?? address.sessionId
        if (id === 'broken' && unreadable) throw new Error('log unreadable')
        if (id === 'hub' && hubUnreadable) throw new Error('hub log unreadable')
        const all = logs.get(id) ?? []
        const stop = beforeSeq === undefined ? all.length : all.findIndex((r) => r.event.seq >= beforeSeq)
        return { records: all.slice(Math.max(0, stop - 1), stop), hasMore: stop > 1 }
      },
    },
  })
  ctx.logger.warn = (line) => warned.push(line)
  try {
    apply(ctx, { root })
    await wait(50)
    const all = () => hubAgent.followups.filter((m) => m.source.kind === 'projects-notice').map((m) => m.content[0].text)
    const notices = () => all().filter((text) => !text.includes("previous coordinator's"))
    assert.deepEqual(all().filter((text) => text.includes("previous coordinator's")), ['<projects-notice project="Dot">\nDSH reloaded and stopped the previous coordinator\'s subagent ci (Watch CI) before it finished; nothing more will come from it. Start it again if you still need its answer.\n</projects-notice>'])
    // At start: only the child its parent's stop aborted, started in the last 24 hours and not yet noticed, by its catalog name.
    assert.deepEqual(notices(), ['<projects-notice project="Dot">\nDSH reloaded and stopped your subagent rev (Review dot-1) before it finished; nothing more will come from it. Start it again if you still need its answer.\n</projects-notice>'])
    assert.ok(warned.some((line) => line.startsWith("hookah-projects: subagent broken's log not read, tried again at the next check: log unreadable")), warned.join('\n'))
    // A creation of the coordinator checks again: nothing new while the log stays unreadable.
    const created = () => ctx.listeners['agent/created']({ agent: hubAgent, source: 'resume' })
    await created()
    await wait(20)
    assert.equal(notices().length, 1)
    // Then the unreadable child and a new one are both stopped: one notice, plural, the uncatalogued by session id.
    unreadable = false
    logs.set('broken', end('aborted', 'parent'))
    await ctx.listeners['subagent/start']({ id: 'late', parentSessionId: 'hub' })
    logs.set('late', end('aborted', 'parent'))
    // An entry with a name and no label gives the name alone (0131 p2#6).
    logs.get('hub').push({ type: 'event', event: { seq: 2, time: 2, type: 'subagent/catalog', data: { childId: 'broken', name: 'probe' } } })
    // A coordinator log that cannot be read for the names leaves both for the next check.
    hubUnreadable = true
    await created()
    await wait(20)
    assert.equal(notices().length, 1)
    assert.ok(warned.some((line) => line.startsWith('hookah-projects: stopped subagents of hub not reported, tried again at the next check: hub log unreadable')))
    hubUnreadable = false
    await created()
    await wait(20)
    assert.deepEqual(notices().slice(1), ['<projects-notice project="Dot">\nDSH reloaded and stopped your subagents probe, late before they finished; nothing more will come from them. Start them again if you still need their answers.\n</projects-notice>'])
    // Each is told once; archived coordinators are never checked, so nothing went to them.
    await created()
    await wait(20)
    assert.equal(notices().length, 2)
    for (const id of ['shelf', 'box']) await ctx.listeners['agent/created']({ agent: { ...hubAgent, id, followups: [] }, source: 'resume' })
    await wait(20)
    assert.ok(!warned.some((line) => /shelf|box/.test(line)), warned.join('\n'))
  } finally {
    ctx.dispose()
  }
})

test('after a reload of Hookah, cut-off turns are resumed and orphaned subagents have their results passed on (0132 P1)', async () => {
  mock.timers.enable({ apis: ['setInterval'] })
  const root = tmp()
  const repo = tmp()
  const thread = (extra = {}) => ({ projectId: 'dot', branch: 'hookah/dot', task: 't', ...extra })
  writeFileSync(join(root, 'store.json'), JSON.stringify({
    format: 1, defaults: {}, usageCursors: {},
    projects: {
      dot: { id: 'dot', name: 'Dot', dirs: [repo], coordinatorSessionId: 'hub', previousCoordinators: ['old'] },
      rest: { id: 'rest', name: 'Rest', dirs: [repo], coordinatorSessionId: 'nap-hub', pausedAt: 1 },
      // p1#8: a coordinator archived in DSH; p1#9: one mid-rollover, whose cut-off handoff turn is not resumed.
      boxed: { id: 'boxed', name: 'Boxed', dirs: [repo], coordinatorSessionId: 'boxhub' },
      roll: { id: 'roll', name: 'Roll', dirs: [repo], coordinatorSessionId: 'rhub', rollover: { from: 'rhub', startedAt: new Date().toISOString(), by: 'owner' } },
    },
    threads: {
      cut: thread({ lastReportedTurn: 1 }), done: thread(), reported: thread({ lastReportedTurn: 2 }), again: thread({ resumedTurn: 3 }),
      killed: thread(), busy: thread(), failing: thread(), resolved: thread({ state: 'resolved', resolvedAt: Date.now() }), gone: thread({ removedAt: 1 }), nap: thread({ projectId: 'rest' }),
      // 0141 p1#6: turns held as working, whose subagents or jobs the reload killed, or still run, or that a later turn followed.
      held: thread({ lastReportedTurn: 1, heldTurn: 2 }), heldRuns: thread({ lastReportedTurn: 1, heldTurn: 2 }), heldPast: thread({ lastReportedTurn: 1, heldTurn: 2 }),
    },
  }))
  const entries = (list) => list.map((event, seq) => ({ type: 'event', event: { seq, time: seq, ...event } }))
  const said = (text) => ({ type: 'assistant/message', data: { message: { content: [{ type: 'text', text }] } } })
  const turn = (n, kind, by, ...between) => [{ type: 'turn/start', data: { turn: n } }, ...between,
    { type: 'turn/end', data: { turn: n, reason: { kind, ...(by ? { reason: { kind: by } } : {}) } } }]
  const cutOff = (n) => entries(turn(n, 'aborted', 'disposed', said('half way')))
  const logs = new Map([
    ['cut', entries([...turn(1, 'completed'), ...turn(2, 'aborted', 'disposed')])], ['done', entries(turn(1, 'completed'))],
    // p0#1: a kill left turn 2 open with no turn/end; one open while its agent runs is not cut off.
    ['killed', entries([...turn(1, 'completed'), { type: 'turn/start', data: { turn: 2 } }, said('half way')])],
    ['busy', entries([{ type: 'turn/start', data: { turn: 1 } }])],
    ['held', entries([...turn(1, 'completed'), ...turn(2, 'completed')])], ['heldRuns', entries(turn(2, 'completed'))], ['heldPast', entries(turn(3, 'completed'))],
    ['reported', cutOff(2)], ['again', cutOff(3)], ['failing', cutOff(1)], ['resolved', cutOff(1)], ['gone', cutOff(1)], ['nap', cutOff(1)],
    ['nap-hub', cutOff(1)], ['rhub', cutOff(1)], ['hub', entries([...turn(5, 'aborted', 'disposed'),
      { type: 'user/message', data: { source: { kind: 'subagent-settled', senderSessionId: 'w4' } } }])],
    ['old', entries([{ type: 'subagent/catalog', data: { childId: 'w1', name: 'ci', label: 'Watch CI' } },
      // p1#5: a settlement queued for the old coordinator counts as delivered.
      { type: 'agent/inbox/spliced', data: { inserted: [{ source: { kind: 'subagent-settled', senderSessionId: 'w9' } }] } }])],
    // An orphan's own turn: the newest text of its last turn is its closing message.
    ['w1', entries(turn(1, 'completed', undefined, said('first'), said('CI green')))], ['w2', entries(turn(1, 'error'))],
    ['w3', entries(turn(1, 'completed', undefined, said('done')))], ['w4', entries(turn(1, 'completed', undefined, said('x')))],
    ['w5', entries(turn(1, 'aborted', 'parent'))], ['w6', entries(turn(1, 'completed', undefined, said('old')))], ['w8', entries(turn(1, 'completed', undefined, said('late')))],
    ['w9', entries(turn(1, 'completed', undefined, said('queued')))], ['w10', entries(turn(1, 'completed', undefined, said('resolved')))],
    ['w11', entries(turn(1, 'completed', undefined, said('boxed')))],
    // 0141 p1#3: a reload's stop of a coordinator's orphan is 0131's to tell; a thread's is still passed on.
    ['w12', entries(turn(1, 'aborted', 'disposed'))], ['w13', entries(turn(1, 'aborted', 'disposed'))],
  ])
  const live = new Map()
  const agent = (id, status = 'idle', header = {}) => {
    const made = {
      id, status, session: { id, header }, followups: [], followup(m) { this.followups.push(m) },
      ctx: { effect: (fn) => fn(), tools: { register: () => () => {}, restrict: () => () => {} } },
    }
    live.set(id, made)
    return made
  }
  const sub = (parent) => ({ origin: 'subagent', parentSession: parent })
  for (const [id, parent] of [['w1', 'old'], ['w2', 'hub'], ['w3', 'cut'], ['w4', 'hub'], ['w5', 'hub'], ['w7', 'stranger'], ['w8', 'hub'], ['w9', 'old'], ['w10', 'resolved'], ['w11', 'boxhub'], ['w12', 'hub'], ['w13', 'cut']]) agent(id, 'running', sub(parent))
  agent('w6', 'idle', sub('hub'))
  agent('busy', 'running')
  // Loaded after a projects-only reload, its subagent still running.
  agent('heldRuns')
  let unreadable = true
  let failHub = 0
  const warned = []
  const ctx = fakeCtx({
    commands: { register: () => () => {} },
    agents: { get: (id) => live.get(id), list: () => [...live.values()] },
    subagents: { capacityOf: (a) => ({ running: a.id === 'heldRuns' ? 1 : 0 }) },
    workspaceRegistry: { archivedSessionIds: ['boxhub'] },
    sessionController: {
      resolveAgent: async (id) => {
        if (id === 'failing' || (id === 'hub' && failHub-- > 0)) return { error: new Error(`no ${id}`) }
        return { agent: live.get(id) ?? agent(id) }
      },
      events: async ({ address, beforeSeq }) => {
        const id = address.childSessionId ?? address.sessionId
        if (id === 'w8' && unreadable) throw new Error('log unreadable')
        const all = logs.get(id) ?? []
        const stop = beforeSeq === undefined ? all.length : all.findIndex((r) => r.event.seq >= beforeSeq)
        return { records: all.slice(Math.max(0, stop - 1), stop), hasMore: stop > 1 }
      },
    },
  })
  ctx.logger.warn = (line) => warned.push(line)
  const texts = (id) => (live.get(id)?.followups ?? []).filter((m) => m.source.kind === 'projects-notice').map((m) => m.content[0].text)
  const stored = () => JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
  const resume = (name) => `<projects-notice project="${name}">\nA reload stopped your turn before it finished. Pick up where you left off.\n</projects-notice>`
  try {
    apply(ctx, { root })
    await wait(80)
    // Rows 1, 6: only a turn a disposal cut off, past the last report and not resumed yet, of an open session of a running project.
    assert.deepEqual(['killed', 'busy'].map((id) => texts(id).length), [1, 0])
    assert.deepEqual(['cut', 'hub', 'done', 'reported', 'again', 'resolved', 'gone', 'nap', 'nap-hub', 'rhub', 'boxhub'].map((id) => texts(id).length), [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    assert.deepEqual(texts('cut'), [resume('Dot')])
    // 0141 p1#6: only the held turn that is the last, with nothing in flight, is nudged.
    assert.deepEqual(['held', 'heldRuns', 'heldPast'].map(texts), [['<projects-notice project="Dot">\nA reload stopped the subagents or background jobs your last turn waited on. Check what they finished, then go on.\n</projects-notice>'], [], []])
    await wait(300)
    const saved = stored()
    assert.deepEqual([saved.threads.cut.resumedTurn, saved.projects.dot.coordinatorResumedTurn, saved.threads.failing.resumedTurn, saved.threads.killed.resumedTurn], [2, 5, undefined, 2])
    assert.ok(warned.includes('hookah-projects: failing not resumed after a reload: no failing'), warned.join('\n'))

    // Rows 2-5: nothing is passed on while the orphans run.
    mock.timers.tick(60000)
    await wait(50)
    assert.deepEqual(texts('hub'), [resume('Dot')])
    for (const id of ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11', 'w12', 'w13']) live.get(id).status = 'idle'
    mock.timers.tick(60000)
    await wait(80)
    const pass = (text) => `<projects-notice project="Dot">\n${text}\n</projects-notice>`
    assert.deepEqual(texts('hub').slice(1), [
      pass("The previous coordinator's subagent ci (Watch CI) finished after a reload of Hookah, so DSH could not hand over its result. Its closing message:\nCI green"),
      pass('Your subagent w2 ended (error) after a reload of Hookah, so DSH could not hand over its result. It left no closing message.'),
    ], 'w4 delivered, w5 stopped with its parent, w6 idle at start, w7 not Hookah\'s, w8 unreadable, w9 queued, w10 a resolved thread\'s, w11 an archived coordinator\'s')
    assert.deepEqual([texts('resolved'), texts('boxhub')], [[], []])
    assert.deepEqual(texts('cut').slice(1), [pass('Your subagent w3 finished after a reload of Hookah, so DSH could not hand over its result. Its closing message:\ndone'),
      pass('Your subagent w13 ended (aborted) after a reload of Hookah, so DSH could not hand over its result. It left no closing message.')])
    assert.ok(warned.includes('hookah-projects: result of subagent w8 not passed on, tried again at the next check: log unreadable'), warned.join('\n'))
    // Row 5: kept while its log or the send fails, then passed on once.
    unreadable = false
    failHub = 1
    mock.timers.tick(60000)
    await wait(80)
    assert.ok(warned.includes('hookah-projects: result of subagent w8 not passed on, tried again at the next check: no hub'), warned.join('\n'))
    assert.equal(texts('hub').length, 3)
    mock.timers.tick(60000)
    await wait(80)
    mock.timers.tick(60000)
    await wait(80)
    assert.deepEqual(texts('hub').slice(3), [pass('Your subagent w8 finished after a reload of Hookah, so DSH could not hand over its result. Its closing message:\nlate')])
    assert.equal(texts('cut').length, 3)
  } finally {
    ctx.dispose()
    mock.timers.reset()
  }
})
