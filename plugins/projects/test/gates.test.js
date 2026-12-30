import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { mock, test } from 'node:test'
import { apply } from '../host/index.js'
import { CRITERIA, isNews, tmp, wait, fakeCtx, pricesStub } from './helpers.js'

test('done gate: the owner\'s check runs in the worktree when a thread reports done, a failure goes back into the same turn, and the report carries the verdict', async () => {
  const root = tmp()
  const repoA = realpathSync(tmp())
  const repoB = realpathSync(tmp())
  let command
  const routes = {}
  const live = new Map()
  const runs = []
  const results = []
  const tools = []
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], steers: [], model: { current: () => undefined },
      followup(m) { this.followups.push(m) },
      steer(m) { (isNews(m) ? this.followups : this.steers).push(m) },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  const services = {
    commands: { register: (def) => { command = def; return () => {} } },
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }) },
    tools: {},
    workspaceRegistry: { archivedSessionIds: [], archiveSession: async (id) => { services.workspaceRegistry.archivedSessionIds.push(id) } },
    sandboxPolicy: { resolve: ({ session }) => `policy of ${session.id}` },
    shell: {
      resolve: (request) => ({ ...request, resolved: true }),
      execute: async (spec) => { runs.push(spec); const next = results.shift(); return { result: async () => next } },
    },
    worktrees: { create: async (_a, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: 'c'.repeat(40), repositoryRoot: repoA }), cleanupOf: async () => null },
  }
  const ctx = fakeCtx(services)
  apply(ctx, { root })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  const edit = async (changes) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify({ id: 'dot', changes })) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
    await routes['/hookah/projects/project'].handler(req, res, { principal: { kind: 'owner' } })
    return res.body
  }
  const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
  assert.equal((await run(`project add Dot ${repoA} ${repoB}`)).kind, 'success')

  // Editing checks (row 2): objects of strings only, the project's folders only, trimmed, blank deletes.
  for (const bad of [['npm test'], 'npm test', { [repoA]: 1 }]) assert.equal((await edit({ checks: bad })).error, 'checks must be an object of commands')
  assert.equal((await edit({ checks: { '/elsewhere': 'x' } })).error, '/elsewhere is not a dir of project dot')
  assert.equal((await edit({ checks: { [repoA]: ' npm test ', [repoB]: 'make' } })).ok, true)
  assert.deepEqual((await state()).checks, { [repoA]: 'npm test', [repoB]: 'make' })
  assert.equal((await edit({ checks: { [repoB]: 'make check' } })).ok, true)
  assert.deepEqual((await state()).checks, { [repoA]: 'npm test', [repoB]: 'make check' }, 'a command changes')
  // 0139 row 4: trimmed at the ends, its inner newline kept.
  assert.equal((await edit({ checks: { [repoB]: '\n make\nmake lint \n' } })).ok, true)
  assert.equal((await state()).checks[repoB], 'make\nmake lint')
  assert.equal((await edit({ checks: { [repoB]: 'make check' } })).ok, true)
  await edit({ checks: { [repoB]: '  ' } })
  assert.deepEqual((await state()).checks, { [repoA]: 'npm test' })

  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const thread = (await run('thread dot build it')).text.split(' ')[1]
  const agent = live.get(thread)
  const worktree = `/w/hookah/dot-1`
  const say = (text) => ctx.listeners['session/event']({ id: thread }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text }] } } })
  const stopping = (turn, signal = new AbortController().signal) => ctx.listeners['agent/turn-stopping']({ agent, turn, signal })
  const end = async (turn) => { await ctx.listeners['session/event']({ id: thread }, { type: 'turn/end', data: { turn, reason: { kind: 'completed' } } }); await wait(100) }
  const out = (exitCode, extra = {}) => ({ exitCode, signal: null, timedOut: false, aborted: false, timeoutMs: 600000, stdout: { text: 'ok 1\nnot ok 2' }, stderr: { text: '' }, ...extra })

  // Turn 1: three failures. Two go back into the turn; the third is reported; a fourth stop runs nothing (rows 3, 5).
  await ctx.listeners['session/event']({ id: thread }, { type: 'turn/start', data: { turn: 1 } })
  results.push(out(1), out(1, { stderr: { text: 'boom' } }), out(2))
  await say('Built it.\nStatus: done')
  await stopping(1)
  await stopping(1)
  assert.equal(runs.length, 1, 'after a failure is sent back, the old done does not count: the thread must say it again')
  for (let i = 0; i < 3; i++) {
    await say('Built it.\nStatus: done')
    await stopping(1)
  }
  assert.equal(runs.length, 3, 'checkRetries + 1 runs a turn')
  assert.deepEqual(Object.entries(runs[0]).filter(([k]) => k !== 'signal'), [['command', 'npm test'], ['workdir', worktree], ['timeoutMs', 600000], ['sandboxPolicy', `policy of ${thread}`], ['env', { HOOKAH_BASE_COMMIT: 'c'.repeat(40) }], ['resolved', true]])
  assert.ok(runs[0].signal instanceof AbortSignal, 'the turn\'s signal stops the check')
  assert.equal(agent.steers.length, 2)
  assert.deepEqual([agent.steers[0].role, agent.steers[0].source], ['user', { kind: 'projects-check' }])
  assert.equal(agent.steers[1].content[0].text, [
    "Hookah ran this project's check, and it failed, so the task is not done yet.",
    'Command: npm test', `In: ${worktree}`, '[exit code: 1]', 'Failing lines:\nok 1\nnot ok 2\n[stderr]\nboom\nLast lines:\nok 1\nnot ok 2\n[stderr]\nboom',
    'Fix the cause, then end your turn with Status: done again.',
    'If the check contradicts the task, end your turn with Status: blocked and say what contradicts it.',
  ].join('\n'))
  await end(1)
  const report1 = hub.followups.at(-1).content[0].text
  assert.match(report1, /status="done" check="failed" dir=/)
  assert.match(report1, /\n\nCheck failed: npm test\n\[exit code: 2\]\nFailing lines:\nok 1\nnot ok 2\nLast lines:\nok 1\nnot ok 2\nSo far: 1 turn, 0 reviews\n<\/thread-report>$/)
  assert.deepEqual((await state()).threads[0].check.exitCode, 2)

  // Turn 2: a pass steers nothing and reports passed; other statuses and other agents run nothing.
  results.push(out(0))
  await say('Status: question')
  await stopping(2)
  await ctx.listeners['agent/turn-stopping']({ agent: hub, turn: 2, signal: new AbortController().signal })
  assert.equal(runs.length, 3, 'no run for a question, nor for the coordinator')
  await say('Fixed.\nStatus: done')
  await stopping(2)
  await end(2)
  assert.equal(agent.steers.length, 2)
  assert.match(hub.followups.at(-1).content[0].text, /check="passed"/)
  assert.doesNotMatch(hub.followups.at(-1).content[0].text, /Check failed/)
  assert.deepEqual([(await state()).threads[0].check.passed, (await state()).threads[0].check.exitCode], [true, 0])

  // Turn 3: a timeout reads as one; an aborted run records and sends nothing, and the report has no check.
  results.push(out(null, { timedOut: true, timeoutMs: 5 }))
  await say('Status: done')
  await stopping(3)
  assert.match(agent.steers.at(-1).content[0].text, /\n\[timed out after 5 ms\]\n/)
  const aborted = new AbortController()
  aborted.abort()
  results.push(out(null, { aborted: true }))
  await say('Status: done')
  await stopping(4, aborted.signal)
  assert.equal(results.length, 0, 'the aborted run was made')
  await end(4)
  assert.doesNotMatch(hub.followups.at(-1).content[0].text, / check=/)

  // Turn 5: without DSH's shell, the check is not run, and the record keeps its last result.
  const shell = services.shell
  delete services.shell
  await say('Status: done')
  await stopping(5)
  await end(5)
  assert.match(hub.followups.at(-1).content[0].text, /check="not-run"[^]*\n\nCheck not run: no shell service\nSo far: [^\n]*\n<\/thread-report>$/)
  assert.equal((await state()).threads[0].check.exitCode, null, 'the timed-out run is still the last result')
  services.shell = shell

  // A shell that throws is not-run with its reason; a killed run reads as one.
  services.shell = { resolve: () => { throw new Error('sandbox refused') }, execute: async () => {} }
  await say('Status: done')
  await stopping(6)
  await end(6)
  assert.match(hub.followups.at(-1).content[0].text, /\n\nCheck not run: sandbox refused\nSo far: [^\n]*\n<\/thread-report>$/)
  services.shell = shell
  results.push(out(null, { signal: 'SIGKILL', stdout: { text: 'x'.repeat(2500) }, stderr: { text: 'y'.repeat(2500) } }))
  await say('Status: done')
  await stopping(7)
  const killed = agent.steers.at(-1).content[0].text
  assert.match(killed, /\n\[killed by SIGKILL\]\ny{2000}\nFix the cause/, 'no failing line: the last 2000 characters of stdout, [stderr] and stderr read as one stream (0122 row 11)')
  await end(7)

  // 0122 row 8: a done report whose check failed is rework and owes no review; one whose check passed owes one.
  const spawnTool = tools.find(([id, t]) => id === hub.id && t.name === 'projects_spawn_thread')[1]
  const statsBefore = (await state()).stats
  const grew = async () => Object.fromEntries(Object.entries((await state()).stats).map(([k, v]) => [k, v - (statsBefore[k] ?? 0)]).filter(([, v]) => v !== 0))
  const contracted = (await spawnTool.execute({ dir: repoA, title: 'build it', task: 'build it', criteria: CRITERIA }, { agent: hub })).split(' ')[1]
  const sayTo = (text) => ctx.listeners['session/event']({ id: contracted }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text }] } } })
  const stopAt = (turn) => ctx.listeners['agent/turn-stopping']({ agent: live.get(contracted), turn, signal: new AbortController().signal })
  const endAt = async (turn) => { await ctx.listeners['session/event']({ id: contracted }, { type: 'turn/end', data: { turn, reason: { kind: 'completed' } } }); await wait(100) }
  const owed = async () => (await state()).threads.find((t) => t.sessionId === contracted).reviewOwed
  results.push(out(1), out(1), out(1))
  for (let i = 0; i < 3; i++) { await sayTo('Status: done\nVerified: A1 failed'); await stopAt(1) }
  await endAt(1)
  assert.equal(await owed(), false)
  results.push(out(0))
  await sayTo('Status: done\nVerified: A1 passed')
  await stopAt(2)
  await endAt(2)
  assert.equal(await owed(), true)
  assert.match(hub.followups.at(-1).content[0].text, /status="done" check="passed" criteria="1\/1"/)
  // A check that passes on its second run is no first-try pass.
  results.push(out(1), out(0))
  await sayTo('Status: done\nVerified: A1 failed'); await stopAt(3)
  await sayTo('Status: done\nVerified: A1 passed'); await stopAt(3)
  await endAt(3)
  assert.match(hub.followups.at(-1).content[0].text, /status="done" check="passed"/)
  // 0122 row 16: a spawn, three failures sent back, three done reports of which only the second passed on its first run, each naming A1.
  assert.deepEqual(await grew(), { threads: 1, checkRetries: 3, doneReports: 3, firstTryPasses: 1, criteriaNamed: 3, criteriaTotal: 3 })
  // Owed or not, the owner's own resolve goes through, and a resolved thread owes nothing.
  assert.equal((await run(`thread resolve ${contracted}`)).kind, 'success')
  assert.equal(await owed(), false)
  // The coordinator may discard owed work: archive is never refused for a review.
  const discarded = (await spawnTool.execute({ dir: repoA, title: 'try it', task: 'try it', criteria: CRITERIA }, { agent: hub })).split(' ')[1]
  results.push(out(0))
  await ctx.listeners['session/event']({ id: discarded }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Status: done' }] } } })
  await ctx.listeners['agent/turn-stopping']({ agent: live.get(discarded), turn: 1, signal: new AbortController().signal })
  await ctx.listeners['session/event']({ id: discarded }, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } })
  await wait(100)
  const closeTool = tools.find(([id, t]) => id === hub.id && t.name === 'projects_close_thread')[1]
  await assert.rejects(closeTool.execute({ thread: discarded, action: 'resolve' }), /owes a review/)
  assert.match(await closeTool.execute({ thread: discarded, action: 'archive' }), /archived/)
  assert.equal((await state()).threads.find((t) => t.sessionId === discarded).state, 'archived')

  // No run for a removed thread, nor for a folder without a check.
  const before = runs.length
  const other = (await run(`thread dot dir=${repoB} other`)).text.split(' ')[1]
  ctx.listeners['session/event']({ id: other }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Status: done' }] } } })
  await ctx.listeners['agent/turn-stopping']({ agent: live.get(other), turn: 1, signal: new AbortController().signal })
  assert.equal(runs.length, before, 'repoB has no check')

  // Row 1 (LOCKED): only the owner's stored command reaches the shell, and no tool takes one.
  assert.deepEqual([...new Set(runs.map((r) => r.command))], ['npm test'])
  // A folder dropped from the project drops its check.
  assert.equal((await edit({ dirs: [repoB] })).ok, true)
  assert.deepEqual((await state()).checks, {})
  // A removed thread runs nothing, whatever its project's checks.
  assert.equal((await edit({ dirs: [repoA, repoB], checks: { [repoA]: 'npm test' } })).ok, true)
  assert.equal((await run('project rm dot')).kind, 'success')
  await say('Status: done')
  await stopping(8)
  assert.equal(runs.length, before)
  ctx.dispose()
})

test('a re-send at start leaves alone a report a live wake is still sending', async () => {
  const root = tmp()
  const repo = tmp()
  let command
  const live = new Map()
  let release
  const gate = new Promise((resolve) => { release = resolve })
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], model: { current: () => undefined },
      followup(m) { this.followups.push(m) }, steer(m) { this.followup(m) },
      ctx: { effect: (fn) => fn(), tools: { register: () => () => {}, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  let slow = false
  const services = {
    commands: { register: (def) => { command = def; return () => {} } },
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    workspaceRegistry: { archivedSessionIds: [], create: async () => ({ attachSession: async () => {} }) },
    sessionController: {
      resolveAgent: async (id) => { if (slow) await gate; return { agent: live.get(id) } },
      events: async () => ({ records: [], hasMore: false, cursor: 0 }),
    },
    worktrees: { create: async (_a, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: 'd'.repeat(40), repositoryRoot: repo }) },
  }
  const ctx = fakeCtx(services)
  // Keep the start-up callbacks, to run the re-send again as a service remount would.
  const injected = []
  const inject = ctx.inject
  ctx.inject = (names, fn) => { injected.push([names, fn]); inject(names, fn) }
  apply(ctx, { root })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  hub.followups.length = 0
  const thread = (await run('thread dot build')).text.split(' ')[1]
  slow = true
  await ctx.listeners['session/event']({ id: thread }, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } })
  await wait(100)
  const resend = injected.find(([names]) => names.includes('sessionController') && names.includes('workspaceRegistry'))[1]
  resend(ctx)
  await wait(100)
  release()
  await wait(100)
  await wait(100)
  assert.equal(hub.followups.length, 1, 'the report arrives once (0102 row 2)')
  ctx.dispose()
})

test('close tool: the coordinator resolves and archives its own threads as the owner would, never stopping one', async () => {
  const root = tmp()
  const repo = tmp()
  let command
  const live = new Map()
  const registered = []
  const archived = []
  const archiveCalls = []
  let busy = false
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followup: () => {},
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { registered.push([sessionId, tool]); return () => { tool.gone = true } }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  const ctx = fakeCtx({
    commands: { register: (def) => { command = def; return () => {} } },
    tools: {},
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    workspaceRegistry: {
      archivedSessionIds: archived, create: async () => ({ attachSession: async () => {} }),
      archiveSession: async (id, options) => {
        archiveCalls.push([id, options])
        if (busy) throw Object.assign(new Error('busy'), { activity: [{ kind: 'turn' }, { kind: 'subagent' }] })
        archived.push(id)
      },
    },
    worktrees: {
      create: async (_a, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: 'e'.repeat(40), repositoryRoot: repo }),
      cleanupOf: async () => ({ status: 'removed' }),
    },
  })
  apply(ctx, { root, maxOpenThreads: 2 })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run(`project add Two ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = registered[0][0]
  const close = registered.find(([, t]) => t.name === 'projects_close_thread')[1]
  assert.deepEqual(registered.filter(([, t]) => t.name === 'projects_close_thread').map(([id]) => id), [hub], 'coordinators only')
  assert.match(close.description, /^Close one of project Dot's threads\. resolve: mark it done; this frees its slot/)
  assert.match(close.description, /always keeps its branch; it takes no step until the owner unarchives it\. Only this project's threads can be closed\.$/)
  assert.deepEqual(close.parameters.properties.action.enum, ['resolve', 'archive'])

  const a = (await run('thread dot one')).text.split(' ')[1]
  const b = (await run('thread dot two')).text.split(' ')[1]
  const foreign = (await run('thread two other')).text.split(' ')[1]
  assert.equal((await run('thread dot three')).kind, 'error', 'the cap is full')

  // Refused before anything changes (row 3).
  await assert.rejects(close.execute({ thread: a, action: 'stop' }), /^Error: action must be resolve or archive$/)
  await assert.rejects(close.execute({ thread: foreign, action: 'resolve' }), new RegExp(`^Error: ${foreign} is not a thread of project dot$`))
  await assert.rejects(close.execute({ thread: hub, action: 'archive' }), new RegExp(`^Error: ${hub} is not a thread of project dot$`))
  assert.equal(archiveCalls.length, 0)

  // resolve: the command's reply; a running thread is refused; a resolved one frees its slot (row 4).
  live.get(a).status = 'running'
  await assert.rejects(close.execute({ thread: a, action: 'resolve' }), new RegExp(`^Error: thread ${a} is working; resolve it once its turn ends$`))
  live.get(a).status = 'idle'
  assert.equal(await close.execute({ thread: a, action: 'resolve' }), `thread ${a} resolved; it reopens when it starts a new turn`)
  assert.equal((await run('thread dot three')).kind, 'success', 'a resolved thread frees its slot')

  // archive: never stops the thread; DSH's busy refusal tells the coordinator to wait (rows 5, 6).
  busy = true
  await assert.rejects(close.execute({ thread: b, action: 'archive' }),
    new RegExp(`^Error: thread ${b} is still working \\(turn, subagent\\); wait for its report, or ask the owner to stop it$`))
  assert.match((await run(`thread archive ${b}`)).text, /add stop to stop it and archive$/, 'the owner\'s command keeps its hint')
  busy = false
  assert.equal(await close.execute({ thread: b, action: 'archive' }), `thread ${b} archived; worktree removed`)
  assert.ok(archiveCalls.every(([, options]) => options.stopActivity === undefined), 'no stopActivity from the tool or a plain archive')
  assert.equal(await close.execute({ thread: b, action: 'archive' }), `thread ${b} was already archived; worktree removed`)

  // A removed thread is no longer the coordinator's.
  assert.equal((await run('project rm dot')).kind, 'success')
  await assert.rejects(close.execute({ thread: a, action: 'resolve' }), new RegExp(`^Error: ${a} is not a thread of project dot$`))
  ctx.dispose()
  assert.equal(close.gone, true, 'unloading disposes the tool with the others')
  const stored = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).threads
  assert.deepEqual([stored[a].state, stored[foreign].state], ['resolved', undefined], 'resolve stores resolved; a refused call changed nothing')
})

test('memory consolidation: one request at 75% of memoryMaxChars, a rewrite that archives first, and the refusals', async () => {
  const root = tmp()
  const repo = tmp()
  let command
  const live = new Map()
  const registered = []
  const archived = []
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [],
      followup(m) { this.followups.push(m) },
      ctx: {
        effect: (fn) => fn(),
        inject: (_names, fn) => { fn({ systemPrompt: { section: () => {} } }); return { dispose: () => {} } },
        tools: { register: (tool) => { registered.push([sessionId, tool]); return () => {} }, restrict: () => () => {} },
      },
    }
    live.set(sessionId, agent)
    return agent
  }
  const ctx = fakeCtx({
    commands: { register: (def) => { command = def; return () => {} } },
    tools: {},
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }) },
    workspaceRegistry: { archivedSessionIds: archived, create: async () => ({ attachSession: async () => {} }) },
  })
  // A 100-character limit asks at 75.
  apply(ctx, { root, memoryMaxChars: 100 })
  const run = async (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  const memoryDir = join(root, 'projects', 'dot', 'memory')
  const index = join(memoryDir, 'MEMORY.md')
  const stored = async () => { await wait(300); return JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).projects.dot }
  // No coordinator yet: nothing is sent and nothing recorded.
  await run(`memory append dot ${'a'.repeat(70)}`)
  assert.equal((await stored()).memoryConsolidation, undefined)
  assert.equal((await run('memory set dot - one fact')).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = registered[0][0]
  const tool = (name) => registered.find(([id, t]) => id === hub && t.name === name)[1]
  const append = tool('projects_memory_append')
  const rewrite = tool('projects_memory_rewrite')
  assert.equal(registered.filter(([, t]) => t.name === 'projects_memory_rewrite').length, 1, 'coordinators only')
  // Every line of a file, retired, so a rewrite that is not about the guard passes it.
  const retireAll = (file = index) => readFileSync(file, 'utf8').split('\n').filter((line) => line.trim() !== '').map((line) => ({ line, why: 'test' }))
  live.get(hub).followups.length = 0

  // Under 75: no request. Crossing it: one request, recorded first. A further append: none.
  await append.execute({ text: 'short', source: 'owner' })
  await wait(10)
  assert.equal(live.get(hub).followups.length, 0)
  await append.execute({ text: 'b'.repeat(50), source: 'owner' })
  await wait(10)
  const length = readFileSync(index, 'utf8').trim().length
  assert.equal((await stored()).memoryConsolidation, 'asked')
  assert.equal(live.get(hub).followups.length, 1)
  assert.equal(live.get(hub).followups[0].source.kind, 'projects-memory')
  assert.equal(live.get(hub).followups[0].content[0].text, `Project memory is ${length} of 100 characters. Consolidate it: read it with projects_memory_read, then replace it with projects_memory_rewrite: merge repeated facts, drop facts that later lines replace, and move detail into topics, keeping one dated line per durable fact.`)
  await run('memory append dot one more')
  await wait(10)
  assert.equal(live.get(hub).followups.length, 1, 'asked once')
  const asked = readFileSync(index, 'utf8')
  await run('memory set dot - one fact')
  assert.equal((await stored()).memoryConsolidation, undefined, 'memory set below the threshold clears the request')
  writeFileSync(index, asked)
  await append.execute({ text: 'again', source: 'owner' })
  await wait(10)
  assert.equal(live.get(hub).followups.length, 2)
  live.get(hub).followups.length = 1

  // Refused: blank text, an index past the limit, a missing topic, a bad topic; none of them archives or writes.
  const before = readFileSync(index, 'utf8')
  await assert.rejects(rewrite.execute({ text: '  ' }), /^Error: text must be non-empty$/)
  await assert.rejects(rewrite.execute({ text: 'x'.repeat(101) }), /^Error: memory rewrite is 101 characters; keep it under 100$/)
  await assert.rejects(rewrite.execute({ text: 'x', topic: 'api' }), /^Error: no memory topic api; start it with projects_memory_append$/)
  await assert.rejects(rewrite.execute({ text: 'x', topic: 'rules' }), /^Error: topic must be/)
  await assert.rejects(rewrite.execute({ text: 'x', topic: 'rules', retired: 'x' }), /^Error: topic must be/, '0111 row 14\'s checks come before the guard')
  await assert.rejects(rewrite.execute({ text: ' ', retired: 'x' }), /^Error: text must be non-empty$/)
  assert.equal(readFileSync(index, 'utf8'), before)
  assert.equal(existsSync(join(memoryDir, 'archive')), false)
  writeFileSync(join(memoryDir, 'archive'), 'not a folder')
  await assert.rejects(rewrite.execute({ text: '- 2026-12-17: one fact', retired: retireAll() }), /EEXIST|ENOTDIR/)
  assert.equal(readFileSync(index, 'utf8'), before, 'a failed archive copy writes nothing')
  rmSync(join(memoryDir, 'archive'))
  writeFileSync(join(memoryDir, 'blank.md'), '\n')
  await assert.rejects(rewrite.execute({ text: 'x', topic: 'blank' }), /^Error: no memory topic blank; start it with projects_memory_append$/)
  rmSync(join(memoryDir, 'blank.md'))

  // 0122 row 14: no line leaves unaccounted for. A line kept as it is (whatever its indentation) or retired passes; any other refuses, naming the first 10, and writes nothing.
  const current = before.split('\n').filter((line) => line.trim() !== '')
  for (const bad of ['x', [{ line: 'x' }], [{ line: 'x', why: ' ' }], [null]]) await assert.rejects(rewrite.execute({ text: 'x', retired: bad }), /^Error: retired must be a list of \{ line, why \}, both non-empty$/)
  await assert.rejects(rewrite.execute({ text: `- 2026-12-17: new\n   ${current[0]}   \n- 2026-12-17: newer`, retired: [{ line: 'no such line', why: 'ignored' }] }),
    { message: [`memory rewrite refused: ${current.length - 1} lines of the current file are neither kept nor retired:`, ...current.slice(1, 11), 'Keep each one as it is, or list it under retired with why.'].join('\n') })
  assert.equal(readFileSync(index, 'utf8'), before)
  assert.equal(existsSync(join(memoryDir, 'archive')), false, 'a refused rewrite archives nothing')

  // A rewrite archives the old file, writes the new one and clears the request; a later crossing asks again.
  // 0122 row 15: each retired line goes to archive/retired.md with its date and why; the reply counts them.
  const reply = await rewrite.execute({ text: '- 2026-12-17: one fact\n', retired: [...current.map((line) => ({ line: ` ${line} `, why: 'merged into\none fact' })), { line: 'no such line', why: 'ignored' }] })
  const [, archive] = /the previous version is at ([^;]+)/.exec(reply)
  const retiredLog = join(memoryDir, 'archive', 'retired.md')
  assert.match(reply, new RegExp(`^memory rewritten: ${before.trim().length} → 22 characters; the previous version is at [^;]+; ${current.length} lines retired, logged in ${retiredLog}$`))
  assert.deepEqual(readFileSync(retiredLog, 'utf8').split('\n').slice(0, -1).map((line) => line.replace(/^- \d{4}-\d{2}-\d{2}: /, '')), current.map((line) => `${line} — merged into one fact`))
  assert.deepEqual([(await stored()).stats.memoryRewrites, (await stored()).stats.linesRetired], [1, current.length], 'a refused rewrite counts nothing (0122 row 16)')
  assert.match(archive, new RegExp(`^${memoryDir}/archive/MEMORY-\\d{8}T\\d{6}Z\\.md$`))
  assert.equal(readFileSync(archive, 'utf8'), before)
  assert.equal(readFileSync(index, 'utf8'), '- 2026-12-17: one fact\n')
  assert.equal((await stored()).memoryConsolidation, undefined)
  await run(`memory set dot ${'d'.repeat(80)}`)
  await wait(10)
  assert.equal(live.get(hub).followups.length, 1, 'memory set never asks')
  await run('memory set dot - one fact')
  await append.execute({ text: 'c'.repeat(60), source: 'owner' })
  await wait(10)
  assert.equal(live.get(hub).followups.length, 2, 'asked again after the rewrite cleared it')

  // A second rewrite in the same second keeps the first copy; a topic is rewritten with no length cap.
  const firstText = readFileSync(index, 'utf8')
  const second = /the previous version is at ([^;]+)/.exec(await rewrite.execute({ text: '- 2026-12-17: kept', retired: retireAll() }))[1]
  const third = /the previous version is at ([^;]+)/.exec(await rewrite.execute({ text: '- 2026-12-17: kept again', retired: retireAll() }))[1]
  assert.notEqual(second, third)
  assert.deepEqual([readFileSync(second, 'utf8'), readFileSync(third, 'utf8')], [firstText, '- 2026-12-17: kept\n'], 'each copy is the file it replaced')
  await rewrite.execute({ text: '- 2026-12-17: x', retired: retireAll() })
  live.get(hub).followups.length = 0
  await append.execute({ text: 'e'.repeat(60), topic: 'api', source: 'owner' })
  await wait(10)
  assert.equal(live.get(hub).followups.length, 1, 'a new topic\'s index line that crosses the threshold asks')
  assert.match(await rewrite.execute({ text: '- 2026-12-17: x', retired: retireAll() }), /; MEMORY\.md no longer names topics api: add a line 'topic <name>: …' for each to keep it listed$/)
  assert.doesNotMatch(await rewrite.execute({ text: '- 2026-12-17: topic api: the API', retired: retireAll() }), /no longer names/)
  // A topic's rewrite is guarded the same way, its retired lines logged beside MEMORY.md's.
  // A repeated line counts once; a retired entry naming a kept line is ignored; of two entries for one line, the last why is logged.
  writeFileSync(join(memoryDir, 'dup.md'), '- a\n- a\n- b\n- c\n')
  await assert.rejects(rewrite.execute({ text: '- b', topic: 'dup' }), /^Error: memory rewrite refused: 2 lines of the current file are neither kept nor retired:\n- a\n- c\n/)
  assert.match(await rewrite.execute({ text: '- b', topic: 'dup', retired: [{ line: '- a', why: 'first' }, { line: '- a', why: 'merged' }, { line: '- b', why: 'kept anyway' }, { line: '- c', why: 'stale' }] }), /; 2 lines retired, logged in /)
  assert.deepEqual(readFileSync(retiredLog, 'utf8').split('\n').slice(-3, -1).map((line) => line.replace(/^- \d{4}-\d{2}-\d{2}: /, '')), ['- a — merged', '- c — stale'])
  const many = Array.from({ length: 12 }, (_, i) => `- 2026-12-17: fact ${i}`)
  writeFileSync(join(memoryDir, 'many.md'), `${many.join('\n')}\n`)
  await assert.rejects(rewrite.execute({ text: 'x', topic: 'many' }), { message: ['memory rewrite refused: 12 lines of the current file are neither kept nor retired:', ...many.slice(0, 10), 'Keep each one as it is, or list it under retired with why.'].join('\n') })
  await assert.rejects(rewrite.execute({ text: 'y'.repeat(300), topic: 'api' }), /^Error: memory rewrite refused: 1 lines of the current file/)
  assert.match(await rewrite.execute({ text: 'y'.repeat(300), topic: 'api', retired: retireAll(join(memoryDir, 'api.md')) }), /^memory rewritten: \d+ → 300 characters; the previous version is at .*\/archive\/api-\d{8}T\d{6}Z(-\d+)?\.md; 1 lines retired, logged in .*\/archive\/retired\.md$/)
  assert.equal(readFileSync(join(memoryDir, 'api.md'), 'utf8'), `${'y'.repeat(300)}\n`)
  // An archived coordinator is asked nothing, and nothing is recorded.
  archived.push(hub)
  await append.execute({ text: 'f'.repeat(70), source: 'owner' })
  await wait(10)
  assert.equal((await stored()).memoryConsolidation, undefined)
  assert.equal(live.get(hub).followups.length, 1)
  ctx.dispose()
})

test('scope: a done report names the files a thread changed outside its scope, tracked or new; a failed listing leaves both out (0122 rows 18-19)', async () => {
  const root = tmp()
  const repo = tmp()
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.email', 't@t')
  git('config', 'user.name', 't')
  mkdirSync(join(repo, 'src'))
  mkdirSync(join(repo, 'docs'))
  for (const [file, text] of [['src/a.js', 'a'], ['docs/x.md', 'x'], ['.gitignore', 'build/\n']]) writeFileSync(join(repo, file), text)
  git('add', '-A')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD')
  let command
  let baseCommit = base
  const live = new Map()
  const tools = []
  const warned = []
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], model: { current: () => undefined },
      followup(m) { this.followups.push(m) }, steer(m) { if (isNews(m)) this.followups.push(m) },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  const ctx = fakeCtx({
    commands: { register: (def) => { command = def; return () => {} } },
    tools: {},
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }) },
    worktrees: { create: async (_a, { name }) => ({ path: repo, branch: name, baseCommit, repositoryRoot: repo }) },
  })
  ctx.logger.warn = (text) => warned.push(text)
  apply(ctx, { root })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const spawn = tools.find(([id, t]) => id === hub.id && t.name === 'projects_spawn_thread')[1]
  let last
  const report = async (turn, scope, text = 'Status: done\nVerified: A1 passed', given = {}) => {
    const thread = last = (await spawn.execute({ dir: repo, title: 'edit src', task: 'edit src', criteria: CRITERIA, ...(scope === undefined ? {} : { scope }), ...given }, { agent: hub })).split(' ')[1]
    await ctx.listeners['session/event']({ id: thread }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text }] } } })
    await ctx.listeners['session/event']({ id: thread }, { type: 'turn/end', data: { turn, reason: { kind: 'completed' } } })
    await wait(100)
    // Resolved, so the next spawn has a slot under the open-thread cap.
    assert.equal((await run(`thread resolve ${thread}`)).kind, 'success')
    return hub.followups.at(-1).content[0].text
  }

  // In scope: src/a.js, a nested file, a dotfile and a non-ASCII name under src; outside: a tracked edit, a committed
  // change, a new file and a new folder (one entry); ignored files are no change.
  writeFileSync(join(repo, 'src', 'a.js'), 'b')
  mkdirSync(join(repo, 'src', 'lib', 'deep'), { recursive: true })
  writeFileSync(join(repo, 'src', 'lib', 'deep', 'b.test.js'), 't')
  writeFileSync(join(repo, 'src', '.env'), 'e')
  writeFileSync(join(repo, 'src', 'ф.js'), 'f')
  mkdirSync(join(repo, 'vendor', 'pkg'), { recursive: true })
  for (let i = 0; i < 30; i++) writeFileSync(join(repo, 'vendor', 'pkg', `${i}.js`), 'v')
  writeFileSync(join(repo, 'docs', 'x.md'), 'y')
  writeFileSync(join(repo, 'notes.txt'), 'n')
  mkdirSync(join(repo, 'build'))
  writeFileSync(join(repo, 'build', 'out.js'), 'o')
  writeFileSync(join(repo, 'README.md'), 'r')
  git('add', 'README.md')
  git('commit', '-qm', 'readme')
  const text = await report(1, ['src/**'])
  assert.match(text, /status="done" criteria="1\/1" scope="4 outside" dir=/)
  assert.match(text, /\n\nChanged outside scope: README\.md, docs\/x\.md, notes\.txt, vendor\/\n/)
  // 0173 row 16: tracked files, since the commit the thread began at.
  assert.match(text, /\nSo far: 1 turn, 0 reviews; the change is \+3 -2 in 3 files\n<\/thread-report>$/)
  // A nested glob: only test files anywhere under src are inside.
  const nested = await report(1, ['src/**/*.test.js', 'docs/*.md'])
  assert.match(nested, /scope="7 outside"/)
  for (const file of ['README.md', 'src/a.js', 'notes.txt', 'src/.env', 'src/ф.js', 'vendor/']) assert.ok(nested.split('Changed outside scope: ')[1].split('\n')[0].split(', ').includes(file), file)
  assert.doesNotMatch(nested, /b\.test\.js|docs\/x\.md/)
  // At most 20 paths in the line; the attribute keeps the whole count.
  for (let i = 0; i < 25; i++) writeFileSync(join(repo, `n${i}.txt`), 'n')
  const many = await report(1, ['src/**'])
  assert.match(many, /scope="29 outside"/)
  assert.equal(many.split('Changed outside scope: ')[1].split('\n')[0].split(', ').length, 21)
  assert.match(many, /, … and 9 more\n/)
  for (let i = 0; i < 25; i++) rmSync(join(repo, `n${i}.txt`))
  // All inside, or no scope: neither the attribute nor the line; nor for a report that is not done.
  assert.doesNotMatch(await report(1, ['**']), /scope=|Changed outside scope/)
  assert.doesNotMatch(await report(1, undefined), /scope=|Changed outside scope/)
  assert.doesNotMatch(await report(1, ['src/**'], 'Status: blocked'), /scope=|Changed outside scope/)
  // A listing that fails leaves both out, and is logged; the report still goes.
  baseCommit = 'f'.repeat(40)
  const failed = await report(1, ['src/**'])
  assert.match(failed, /^<thread-report [^>]*status="done" criteria="1\/1" dir=/)
  assert.match(warned.at(-1), /^hookah-projects: scope of session-\S+ not checked: /)
  ctx.dispose()
})

test('check files: the owner names them per folder; a done thread that changed one is sent back before its check runs, unless its scope names it (0134 P1)', async () => {
  const root = tmp()
  const repo = tmp()
  const other = tmp()
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.email', 't@t')
  git('config', 'user.name', 't')
  mkdirSync(join(repo, 'src'))
  for (const [file, text] of [['src/a.js', 'a'], ['vitest.config.ts', 'c'], ['.gitignore', 'build/\n']]) writeFileSync(join(repo, file), text)
  git('add', '-A')
  git('commit', '-qm', 'base')
  let baseCommit = git('rev-parse', 'HEAD')
  let command
  const live = new Map()
  const tools = []
  const warned = []
  const routes = {}
  const runs = []
  const ok = { exitCode: 0, signal: null, timedOut: false, aborted: false, timeoutMs: 600000, stdout: { text: '' }, stderr: { text: '' } }
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], steers: [], model: { current: () => undefined },
      followup(m) { this.followups.push(m) }, steer(m) { (isNews(m) ? this.followups : this.steers).push(m) },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  const ctx = fakeCtx({
    commands: { register: (def) => { command = def; return () => {} } },
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
    tools: {},
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }) },
    shell: { resolve: (request) => request, execute: async (spec) => { runs.push(spec); return { result: async () => ok } } },
    worktrees: { create: async (_a, { name }) => ({ path: repo, branch: name, baseCommit, repositoryRoot: repo }) },
  })
  ctx.logger.warn = (text) => warned.push(text)
  apply(ctx, { root })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  const edit = async (changes) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify({ id: 'dot', changes })) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
    await routes['/hookah/projects/project'].handler(req, res, { principal: { kind: 'owner' } })
    return res.body
  }
  const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
  assert.equal((await run(`project add Dot ${repo} ${other}`)).kind, 'success')

  // Row 2: an object of comma-separated globs by folder, the project's folders only, trimmed; blank removes; a folder
  // removed from the project drops its list.
  for (const bad of [['x'], 'x', { [repo]: ['x'] }]) assert.equal((await edit({ checkFiles: bad })).error, 'checkFiles must be an object of comma-separated globs')
  assert.equal((await edit({ checkFiles: { '/elsewhere': 'x' } })).error, '/elsewhere is not a dir of project dot')
  assert.equal((await edit({ checks: { [repo]: 'npm test' }, checkFiles: { [repo]: ' vitest.config.*, ,test/baseline/** ', [other]: 'Makefile' } })).ok, true)
  assert.deepEqual((await state()).checkFiles, { [repo]: ['vitest.config.*', 'test/baseline/**'], [other]: ['Makefile'] })
  await edit({ checkFiles: { [other]: ' ' } })
  assert.deepEqual((await state()).checkFiles, { [repo]: ['vitest.config.*', 'test/baseline/**'] })
  await edit({ checkFiles: { [other]: 'Makefile' } })
  await edit({ dirs: [repo] })
  assert.deepEqual((await state()).checkFiles, { [repo]: ['vitest.config.*', 'test/baseline/**'] })

  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const spawn = tools.find(([id, t]) => id === hub.id && t.name === 'projects_spawn_thread')[1]
  const start = async (scope) => (await spawn.execute({ dir: repo, title: 'edit src', task: 'edit src', criteria: CRITERIA, ...(scope === undefined ? {} : { scope }) }, { agent: hub })).split(' ')[1]
  const done = async (thread, turn, signal = new AbortController().signal) => {
    await ctx.listeners['session/event']({ id: thread }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Status: done\nVerified: A1 passed' }] } } })
    await ctx.listeners['agent/turn-stopping']({ agent: live.get(thread), turn, signal })
  }
  const end = async (thread, turn) => {
    await ctx.listeners['session/event']({ id: thread }, { type: 'turn/end', data: { turn, reason: { kind: 'completed' } } })
    await wait(100)
    return hub.followups.at(-1).content[0].text
  }

  // Row 3: a changed config and a new baseline file in a new folder (p1#4) stop the check; a src edit does not count.
  writeFileSync(join(repo, 'src', 'a.js'), 'b')
  writeFileSync(join(repo, 'vitest.config.ts'), 'loosened')
  mkdirSync(join(repo, 'test', 'baseline'), { recursive: true })
  writeFileSync(join(repo, 'test', 'baseline', 'snap.json'), '{}')
  const sent = await start(['src/**'])
  await done(sent, 1)
  assert.equal(runs.length, 0, 'the check is not run')
  const steered = live.get(sent).steers
  assert.deepEqual([steered.length, steered[0].source], [1, { kind: 'projects-check' }])
  assert.equal(steered[0].content[0].text, [
    "Hookah did not run this project's check: the change edits files the check depends on.",
    'Files: vitest.config.ts, test/baseline/snap.json',
    `They are the owner's. Make them match the base commit again: git diff ${baseCommit} -- vitest.config.ts test/baseline/snap.json shows what changed; delete any of them that is new.`,
    'Then end your turn with Status: done again.',
    'If the task needs them changed, end your turn with Status: blocked and say why.',
  ].join('\n'))
  assert.deepEqual((await state()).threads.find((t) => t.sessionId === sent).check.edited, ['vitest.config.ts', 'test/baseline/snap.json'])
  // Retries spent: the report carries the failed check.
  await done(sent, 1)
  await done(sent, 1)
  assert.equal(live.get(sent).steers.length, 2, 'checkRetries sends back twice')
  assert.match(await end(sent, 1), /check="failed"[^]*\n\nCheck failed: npm test\n\[not run: check files edited\]\nCheck files edited: vitest\.config\.ts, test\/baseline\/snap\.json\n/)
  assert.equal(runs.length, 0)
  assert.equal((await run(`thread resolve ${sent}`)).kind, 'success')

  // A scope that names them lets the check run; so does a folder with no check files.
  const named = await start(['src/**', 'vitest.config.*', 'test/baseline/**'])
  await done(named, 1)
  assert.deepEqual([runs.length, live.get(named).steers.length], [1, 0])
  await end(named, 1)
  assert.equal((await run(`thread resolve ${named}`)).kind, 'success')
  await edit({ checkFiles: { [repo]: '' } })
  const free = await start(['src/**'])
  await done(free, 1)
  assert.equal(runs.length, 2)
  await end(free, 1)
  assert.equal((await run(`thread resolve ${free}`)).kind, 'success')

  // p1#6: a check file moved away is caught under its old path; p1#8: an aborted turn records and sends nothing.
  await edit({ checkFiles: { [repo]: 'vitest.config.*' } })
  git('checkout', '--', 'vitest.config.ts')
  git('mv', 'vitest.config.ts', 'cfg.ts')
  git('commit', '-qm', 'move the config')
  const moved = await start(['src/**'])
  const aborted = new AbortController()
  aborted.abort()
  await done(moved, 1, aborted.signal)
  assert.deepEqual([live.get(moved).steers.length, (await state()).threads.find((t) => t.sessionId === moved).check], [0, undefined])
  await done(moved, 1)
  assert.match(live.get(moved).steers[0].content[0].text, /\nFiles: vitest\.config\.ts\n/)
  await end(moved, 1)
  assert.equal((await run(`thread resolve ${moved}`)).kind, 'success')

  // Row 4: a listing that fails is logged, and the check runs as before.
  baseCommit = 'f'.repeat(40)
  const unlisted = await start(['src/**'])
  await done(unlisted, 1)
  assert.equal(runs.length, 3)
  assert.ok(warned.some((line) => line.startsWith(`hookah-projects: check files of ${unlisted} not listed, the check runs as before: `)), warned.join('\n'))
  ctx.dispose()
})

test('one run of the suite: the gate records the commit it tested, the protocols defer to it, and the brief cites it (0136 P1)', async () => {
  const root = tmp()
  const repo = tmp()
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.email', 't@t')
  git('config', 'user.name', 't')
  writeFileSync(join(repo, 'a.js'), 'a')
  git('add', '-A')
  git('commit', '-qm', 'base')
  const baseCommit = git('rev-parse', 'HEAD')
  let command
  const live = new Map()
  const tools = []
  const sections = []
  const routes = {}
  const runs = []
  const ok = { exitCode: 0, signal: null, timedOut: false, aborted: false, timeoutMs: 600000, stdout: { text: '' }, stderr: { text: '' } }
  let result = ok
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], steers: [], model: { current: () => undefined },
      followup(m) { this.followups.push(m) }, steer(m) { (isNews(m) ? this.followups : this.steers).push(m) },
      ctx: {
        effect: (fn) => fn(),
        tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} },
        inject: (_keys, fn) => { fn({ systemPrompt: { section: (section) => sections.push([sessionId, section]) } }); return { dispose() {} } },
      },
    }
    live.set(sessionId, agent)
    return agent
  }
  const ctx = fakeCtx({
    commands: { register: (def) => { command = def; return () => {} } },
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
    tools: {},
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }) },
    shell: { resolve: (request) => request, execute: async (spec) => { runs.push(spec); return { result: async () => result } } },
    worktrees: { create: async (_a, { name }) => ({ path: repo, branch: name, baseCommit, repositoryRoot: repo }) },
  })
  apply(ctx, { root })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  const edit = async (changes) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify({ id: 'dot', changes })) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
    await routes['/hookah/projects/project'].handler(req, res, { principal: { kind: 'owner' } })
    return res.body
  }
  const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
  const checkOf = async (id) => (await state()).threads.find((t) => t.sessionId === id).check
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const rules = () => sections.find(([id]) => id === hub.id)[1].text()
  const spawn = tools.find(([id, t]) => id === hub.id && t.name === 'projects_spawn_thread')[1]
  const brief = tools.find(([id, t]) => id === hub.id && t.name === 'projects_review_brief')[1]
  const start = async () => (await spawn.execute({ dir: repo, title: 'edit a', task: 'edit a', criteria: CRITERIA }, { agent: hub })).split(' ')[1]
  const protocol = (id) => sections.find(([sid]) => sid === id)[1].text()
  let turn = 0
  const done = async (id) => {
    await ctx.listeners['session/event']({ id }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Status: done\nVerified: A1 passed' }] } } })
    await ctx.listeners['agent/turn-stopping']({ agent: live.get(id), turn: ++turn, signal: new AbortController().signal })
  }
  const briefOf = async (id) => {
    await brief.execute({ thread: id })
    return readFileSync(join(realpathSync(join(root, 'projects', 'dot')), 'reviews', `${id}.md`), 'utf8')
  }
  const ranLine = (head) => `Hookah ran the project's check on this commit (${head.slice(0, 7)}) after the thread's last turn, and it passed: npm test. Do not run it again; a criterion whose check is the project check is held by that run.`
  const deferLine = "- Hookah runs this project's check when you report done and sends a failure back to you: do not run it yourself. Under Verified, write 'the project check' for a criterion whose check it is."

  // No check: no gate run, no thread line, no coordinator line, no ran line (rows 3-5).
  const bare = await start()
  assert.ok(protocol(bare).includes('\n- While you work, run only the tests for what you changed. Run the whole test suite at most once, after your last change.\n- Ask, with Status: question,'), 'row 2')
  assert.ok(!protocol(bare).includes(deferLine))
  assert.ok(!rules().includes('These folders have a check command'))
  assert.ok(!rules().includes('Never ask a thread to run it'))
  await done(bare)
  assert.equal(runs.length, 0)
  assert.ok(!(await briefOf(bare)).includes('Hookah ran'))

  // A check on the folder: the thread defers to it and the coordinator names it, both read live (rows 3-4).
  assert.equal((await edit({ checks: { [repo]: 'npm test' } })).ok, true)
  assert.ok(protocol(bare).includes(`\n- While you work, run only the tests for what you changed. Run the whole test suite at most once, after your last change.\n${deferLine}\n- Ask, with Status: question,`))
  assert.ok(rules().includes(`and send back as rework any other change a thread makes to them.\n- These folders have a check command, which Hookah runs when a thread reports done: ${repo}. For a thread in one, write the test suite's criterion with the check 'the project check'; the thread and the reviewer do not run it again. Never ask a thread to run it, in a task or in rework: Hookah runs it again at the thread's next done report.\n- When a pull request you follow`))

  // Row 1: a passing run on a clean worktree records HEAD, and the brief cites it (row 5).
  const thread = await start()
  writeFileSync(join(repo, 'a.js'), 'b')
  git('commit', '-qam', 'work')
  const head = git('rev-parse', 'HEAD')
  await done(thread)
  assert.equal(runs.length, 1)
  assert.deepEqual([(await checkOf(thread)).passed, (await checkOf(thread)).head], [true, head])
  assert.ok((await briefOf(thread)).includes(`for files not committed.\n${ranLine(head)}\n`))
  // Uncommitted work now: the run no longer covers what the reviewer reads.
  writeFileSync(join(repo, 'b.js'), 'new')
  assert.ok(!(await briefOf(thread)).includes('Hookah ran'), 'dirty worktree at brief time')
  // A new commit after the run.
  git('add', '-A')
  git('commit', '-qm', 'more')
  assert.ok(!(await briefOf(thread)).includes('Hookah ran'), 'HEAD moved on')

  // A dirty worktree at the run records no head, and no brief cites it.
  writeFileSync(join(repo, 'c.js'), 'dirty')
  await done(thread)
  assert.deepEqual([(await checkOf(thread)).passed, (await checkOf(thread)).head], [true, undefined])
  rmSync(join(repo, 'c.js'))
  assert.ok(!(await briefOf(thread)).includes('Hookah ran'))

  // A failed run on a clean commit records its head too, but the brief cites only a pass.
  result = { ...ok, exitCode: 1, stdout: { text: 'not ok 1' } }
  await done(thread)
  assert.deepEqual([(await checkOf(thread)).passed, (await checkOf(thread)).head], [false, git('rev-parse', 'HEAD')])
  assert.ok(!(await briefOf(thread)).includes('Hookah ran'))

  // The check removed after a pass: the brief names no command it cannot cite (0136 row 7).
  result = ok
  await done(thread)
  assert.equal((await checkOf(thread)).head, git('rev-parse', 'HEAD'))
  assert.ok((await briefOf(thread)).includes(ranLine(git('rev-parse', 'HEAD'))))
  await edit({ checks: { [repo]: ' ' } })
  assert.ok(!(await briefOf(thread)).includes('Hookah ran'))
  assert.ok(!rules().includes('These folders have a check command'))
  assert.ok(!protocol(thread).includes(deferLine))
  ctx.dispose()
})

test('queued starts: a cheap spawn waits for its model\'s lowest price, starts on its own, survives a restart, and can be cancelled from the tool or the card (0125 P1-P2)', async () => {
  const at = (text) => Date.parse(`${text}Z`)
  mock.timers.enable({ apis: ['Date', 'setInterval'], now: at('2026-12-21T03:00') })
  try {
    const root = tmp()
    const repo = realpathSync(tmp())
    let command
    const routes = {}
    const live = new Map()
    const tools = []
    let failCreate
    const newAgent = (sessionId) => {
      const agent = {
        id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], model: { current: () => undefined, select: () => {} },
        followup(m) { this.followups.push(m) },
        ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
      }
      live.set(sessionId, agent)
      return agent
    }
    const services = {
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
      },
      sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }) },
      tools: {},
      hookahProviders: pricesStub(),
      agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm', reasoningEffort: '' }) },
      worktrees: {
        create: async (_a, { name }) => {
          if (failCreate) throw new Error(failCreate)
          return { path: `/w/${name}`, branch: name, baseCommit: 'c'.repeat(40), repositoryRoot: repo }
        },
      },
    }
    let ctx = fakeCtx(services)
    apply(ctx, { root })
    const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
    const post = async (path, body) => {
      const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
      const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
      await routes[path].handler(req, res, { principal: { kind: 'owner' } })
      return res.body
    }
    assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
    assert.equal((await run('project coordinator dot')).kind, 'success')
    const hubId = [...live.keys()][0]
    const price = { hit: 0.003, miss: 0.15, output: 0.6 }
    const priced = (hours) => services.hookahProviders.give({ provider: 'p', model: 'm', ...price, hours, peakFactor: 2 })
    await priced('Mon-Fri 01:00-04:00, 06:00-10:00')
    const spawn = tools.find(([id, t]) => id === hubId && t.name === 'projects_spawn_thread')[1]
    const queued = () => JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).queued ?? {}
    const give = (fields) => spawn.execute({ dir: repo, title: 'sweep deps', task: 'sweep deps', criteria: CRITERIA, ...fields }, { agent: live.get(hubId) })

    // Row 2: start is now or cheap; an escalation starts now. Row 3: what does not depend on time is checked at once.
    await assert.rejects(give({ start: 'later' }), /^Error: start must be now or cheap$/)
    await assert.rejects(give({ start: 'cheap', escalates: 'hookah/dot-9' }), /^Error: an escalation starts now$/)
    const other = realpathSync(tmp())
    await assert.rejects(give({ start: 'cheap', dir: other }), new RegExp(`^Error: ${other} is not a dir of project dot`))

    // Monday 03:00 is inside the ×2 hours: the spawn waits for 04:00, and no session exists yet.
    const sessions = live.size
    // Without a title it is refused now, not kept and refused when due (0145 row 1).
    await assert.rejects(give({ start: 'cheap', title: undefined }), /^Error: title is required: /)
    const reply = await give({ start: 'cheap', title: 'Sweep' })
    assert.match(reply, /^queued queued-[0-9a-f]{8}: starts at 2026-12-21 04:00 UTC, when p\/m costs 1× \(Mon-Fri 01:00-04:00, 06:00-10:00\); now 2×$/)
    const first = reply.split(' ')[1].slice(0, -1)
    assert.equal(live.size, sessions)
    await wait(300)
    assert.deepEqual(Object.keys(queued()), [first])
    assert.equal(queued()[first].by, 'tool')

    // The close tool cancels a queued start (row 6).
    const second = (await give({ start: 'cheap', task: 'second' })).split(' ')[1].slice(0, -1)
    const close = tools.find(([id, t]) => id === hubId && t.name === 'projects_close_thread')[1]
    assert.equal(await close.execute({ thread: second, action: 'archive' }), `queued ${second} cancelled; it never started`)

    // Row 9: the panel's state lists each queued start with its next start, model and factor (p2#2: kept on the entry,
    // rewritten by the minute check when the prices move it); the owner's route cancels one.
    const viaPanel = (await give({ start: 'cheap', title: 'By panel', task: 'by panel' })).split(' ')[1].slice(0, -1)
    const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
    const shown = (startsAt) => [[first, { task: 'Sweep', fullTask: 'sweep deps' }], [viaPanel, { task: 'By panel', fullTask: 'by panel' }]].map(([id, task]) => ({ id, ...task, startsAt, model: 'p/m', factor: 1 }))
    assert.deepEqual((await state()).queued, shown('2026-12-21T04:00:00.000Z'))
    await priced('Mon-Fri 01:00-04:30, 06:00-10:00')
    mock.timers.tick(60000)
    for (let i = 0; i < 20; i++) await wait(0)
    assert.deepEqual((await state()).queued, shown('2026-12-21T04:30:00.000Z'))
    await priced('Mon-Fri 01:00-04:00, 06:00-10:00')
    assert.deepEqual(await post('/hookah/projects/queued/cancel', { id: viaPanel }), { ok: true, text: `queued ${viaPanel} cancelled; it never started` })
    await wait(0)
    assert.deepEqual(live.get(hubId).followups.filter((m) => m.source.kind === 'projects-queued').map((m) => m.content[0].text),
      [`the owner cancelled queued ${viaPanel}; it will not start. Its task: by panel`], 'the coordinator that queued it is told (p2#4)')
    assert.deepEqual(await post('/hookah/projects/queued/cancel', { id: viaPanel }), { error: `unknown queued start ${viaPanel}` })
    assert.deepEqual((await state()).queued.map((q) => q.id), [first])
    // Another project's queued start stays off this card.
    const repo2 = realpathSync(tmp())
    assert.equal((await run(`project add Two ${repo2}`)).kind, 'success')
    const elsewhere = (await run('thread two start=cheap not here')).text.split(' ')[1].slice(0, -1)
    assert.deepEqual((await state()).queued.map((q) => q.id), [first])
    await post('/hookah/projects/queued/cancel', { id: elsewhere })
    await wait(0)
    assert.equal(live.get(hubId).followups.filter((m) => m.source.kind === 'projects-queued').length, 1, 'the owner\'s own queued start tells no one')

    // Row 5: the minute check starts it at 04:00, as the coordinator's child; a paused project's start waits for
    // Resume, then starts at the next minute (0126 row 5).
    mock.timers.tick(58 * 60000)
    for (let i = 0; i < 5; i++) await wait(0)
    assert.equal(live.size, sessions, 'not before its time')
    assert.equal((await run('project pause dot')).text, 'project dot paused; 0 turns stopped')
    mock.timers.tick(2 * 60000)
    for (let i = 0; i < 20; i++) await wait(0)
    assert.equal(live.size, sessions, 'not while paused')
    await run('project resume dot')
    mock.timers.tick(60000)
    for (let i = 0; i < 20; i++) await wait(0)
    assert.equal(live.size, sessions + 1)
    await wait(300)
    const record = Object.values(JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).threads).find((t) => t.task === 'sweep deps')
    assert.deepEqual([record.branch, record.title], ['hookah/dot-1', 'Sweep'], 'a queued start keeps its title (0145 row 1)')
    assert.deepEqual(queued(), {})

    // Inside the cheap period a cheap spawn starts at once; so does the owner's command.
    assert.match(await give({ start: 'cheap', task: 'at once' }), /started on hookah\/dot-2/)
    assert.match((await run('thread dot start=cheap by hand')).text, /started on hookah\/dot-3/)

    // A contract error is refused at queue time, as at once.
    await assert.rejects(spawn.execute({ dir: repo, task: 'no criteria', start: 'cheap' }, { agent: live.get(hubId) }), /^Error: criteria must list 1 to 30 items$/)

    // Queued at 06:30 and kept across a restart. DSH is down when it falls due at 10:00; a boot whose services are not
    // mounted yet keeps it (0125 p1#6); the first check of a full boot starts it. A start that fails is dropped and the
    // coordinator told.
    mock.timers.tick(at('2026-12-21T06:30') - Date.now())
    const third = (await run('thread dot start=cheap third task')).text.split(' ')[1].slice(0, -1)
    await wait(300)
    assert.equal(queued()[third].by, 'command')
    ctx.dispose()
    ctx = fakeCtx(services)
    apply(ctx, { root })
    for (let i = 0; i < 5; i++) await wait(0)
    assert.deepEqual(Object.keys(queued()), [third])
    ctx.dispose()
    mock.timers.tick(at('2026-12-21T10:30') - Date.now())
    for (const missing of ['worktrees', 'sessionController', 'agentDefaultModel']) {
      ctx = fakeCtx({ ...services, [missing]: undefined })
      apply(ctx, { root })
      for (let i = 0; i < 20; i++) await wait(0)
      await wait(300)
      assert.deepEqual(Object.keys(queued()), [third], `kept while ${missing} is not mounted`)
      ctx.dispose()
    }
    failCreate = 'disk full'
    ctx = fakeCtx(services)
    apply(ctx, { root })
    for (let i = 0; i < 20; i++) await wait(0)
    await wait(300)
    assert.deepEqual(queued(), {})
    const told = live.get(hubId).followups.filter((m) => m.source.kind === 'projects-queued')
    assert.deepEqual(told.map((m) => m.content[0].text), [`the owner cancelled queued ${viaPanel}; it will not start. Its task: by panel`, `queued ${third} did not start: disk full. Its task: third task`])
    failCreate = undefined

    // Removing the project drops what it queued (row 6).
    mock.timers.tick(at('2026-12-22T03:00') - Date.now())
    await run('thread dot start=cheap never runs')
    await wait(300)
    assert.equal(Object.keys(queued()).length, 1)
    await run('project rm dot')
    await wait(300)
    assert.deepEqual(queued(), {})
    ctx.dispose()
  } finally {
    mock.timers.reset()
  }
})

test('a folder\'s check is tried for the owner in a new worktree beside the threads\' own, removed after (0162 row 10)', async () => {
  const root = tmp(), repo = join(tmp(), 'main'), git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' })
  mkdirSync(repo)
  git('init', '-q'); writeFileSync(join(repo, 'a.txt'), 'kept'); git('add', '.'); git('commit', '-qm', 'one')
  writeFileSync(join(repo, 'a.txt'), 'not committed')
  const pool = join(repo, 'pool'), blank = { preset: '', memory: '', threadDefaults: { provider: '', model: '' } }
  writeFileSync(join(root, 'store.json'), JSON.stringify({ format: 1, defaults: {}, projects: { dot: { id: 'dot', name: 'Dot', dirs: [repo, root], ...blank, checks: { [repo]: 'npm test' } } },
    threads: { t1: { projectId: 'dot', dir: repo, branch: 'b', worktree: join(pool, 'b'), task: 't', createdAt: 1 } } }))
  let route, spec, seen, finish, result = { exitCode: 0, stdout: { text: 'one\n412 passed\n' }, stderr: { text: '' } }
  const ctx = fakeCtx({
    commands: { register: () => () => {} }, agents: { get: () => undefined },
    webServer: { register: (r) => { if (r.path === '/hookah/projects/project/check') route = r; return () => {} } },
    sandboxPolicy: { resolve: () => ({ mode: 'workspace-write', workspaceRoot: '/elsewhere' }) },
    shell: { resolve: (request) => request, execute: async (request) => { spec = request; seen = readFileSync(join(request.workdir, 'a.txt'), 'utf8'); return { result: () => new Promise((done) => { finish = () => done(result) }) } } },
  })
  apply(ctx, { root })
  const post = async (body, kind = 'owner') => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(text) { this.body = JSON.parse(text) } }
    await route.handler(req, res, { principal: { kind } })
    return res.body
  }
  const begun = async () => { finish = undefined; while (finish === undefined) await wait(5) }
  assert.equal((await post({ id: 'dot', dir: repo }, 'guest')).error, 'owner access required')
  assert.equal((await post({ id: 'dot', dir: '/else' })).error, '/else is not a folder of dot')
  assert.equal((await post({ id: 'dot', dir: root })).error, 'no check command is set for this folder')

  const first = post({ id: 'dot', dir: repo, command: 'rm -rf x' })
  await begun()
  assert.equal((await post({ id: 'dot', dir: repo })).error, 'this check is already running')
  assert.equal(spec.command, 'npm test', 'the stored command, never one the request brings')
  assert.equal(dirname(spec.workdir), pool, 'beside the threads\' worktrees')
  assert.deepEqual([spec.sandboxPolicy, spec.env.HOOKAH_BASE_COMMIT], [{ mode: 'workspace-write', workspaceRoot: spec.workdir }, git('rev-parse', 'HEAD').trim()])
  assert.equal(seen, 'kept', 'the committed files, not the owner\'s open edits')
  finish()
  const { run } = await first
  assert.deepEqual([run.passed, run.exitCode, run.output], [true, 0, '412 passed'])
  assert.equal(existsSync(spec.workdir), false)

  result = { exitCode: 1, stdout: { text: 'Error: no port\n' }, stderr: { text: '' } }
  const second = post({ id: 'dot', dir: repo })
  await begun()
  finish()
  const failed = (await second).run
  assert.deepEqual([failed.passed, failed.exitCode], [false, 1])
  assert.match(failed.output, /Error: no port/)

  // The repository's hooks never run: a thread can write them, and they would run outside its sandbox.
  const hook = join(repo, '.git', 'hooks', 'post-checkout'), left = join(pool, 'hookah-check-run-0123abcd'), other = join(pool, 'hookah-check-run-89abcdef')
  mkdirSync(dirname(hook), { recursive: true })
  // What a run left when dsh stopped during it goes at the next one; one on a branch, as a thread's is, never does (0104 row 1).
  git('worktree', 'add', '-q', '--detach', left)
  git('worktree', 'add', '-q', '-b', 'hookah/x', other)
  writeFileSync(hook, `#!/bin/sh\ntouch ${join(root, 'escaped')}\nexit 1\n`, { mode: 0o755 })
  result = { exitCode: null, signal: 'SIGKILL', stdout: { text: '' }, stderr: { text: '' } }
  const third = post({ id: 'dot', dir: repo })
  await begun()
  assert.deepEqual([existsSync(left), existsSync(other)], [false, true])
  finish()
  assert.deepEqual([(await third).run.passed, (await third).run.signal], [false, 'SIGKILL'])
  assert.equal(existsSync(join(root, 'escaped')), false)
  git('worktree', 'remove', '--force', other)
  assert.equal(git('worktree', 'list').trim().split('\n').length, 1)
  assert.equal(readFileSync(join(repo, 'a.txt'), 'utf8'), 'not committed')
  ctx.dispose()
})
