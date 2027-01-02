import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mock, test } from 'node:test'
import { COORDINATOR_HIDDEN_TOOLS } from '../host/values.js'
import { apply } from '../host/index.js'
import { listLines } from '../host/store.js'
import { CRITERIA, isNews, tmp, wait, fakeCtx, pricesStub } from './helpers.js'

test('carried reviews: a done report owes no new review when nothing changed since the last one, or only files Skip review lists; a later brief reads the delta first (0137 P1)', async () => {
  const root = tmp()
  const repo = tmp()
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git('config', 'user.email', 't@t')
  git('config', 'user.name', 't')
  mkdirSync(join(repo, 'src'))
  writeFileSync(join(repo, 'src', 'a.js'), 'a')
  git('add', '-A')
  git('commit', '-qm', 'base')
  const baseCommit = git('rev-parse', 'HEAD')
  let command
  const live = new Map()
  const tools = []
  const routes = {}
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
  const stored = async () => { await wait(300); return JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')) }
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const toolOf = (name) => tools.find(([id, t]) => id === hub.id && t.name === name)[1]
  const id = (await toolOf('projects_spawn_thread').execute({ dir: repo, title: 'edit a', task: 'edit a', criteria: CRITERIA }, { agent: hub })).split(' ')[1]
  const briefPath = join(realpathSync(join(root, 'projects', 'dot')), 'reviews', `${id}.md`)
  const brief = async () => { await toolOf('projects_review_brief').execute({ thread: id }); return readFileSync(briefPath, 'utf8') }
  const record = (reply) => toolOf('projects_review_record').execute({ thread: id, reply })
  let turn = 0
  const report = async () => {
    turn += 1
    await ctx.listeners['session/event']({ id }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Status: done\nVerified: A1 passed' }] } } })
    await ctx.listeners['session/event']({ id }, { type: 'turn/end', data: { turn, reason: { kind: 'completed' } } })
    await wait(100)
    return hub.followups.at(-1).content[0].text
  }
  const thread = async () => (await state()).threads.find((t) => t.sessionId === id)
  const commit = (file, text) => {
    writeFileSync(join(repo, file), text)
    git('add', '-A')
    git('commit', '-qm', file)
    return git('rev-parse', 'HEAD')
  }

  // Row 8: the first done report owes a review, and its brief reads the whole change.
  const first = commit('src/a.js', 'b')
  assert.doesNotMatch(await report(), /Review: none owed/)
  assert.equal((await thread()).reviewOwed, true)
  const firstBrief = await brief()
  assert.ok(!firstBrief.includes('The last review saw'))
  // Row 1: a clean worktree's HEAD is the commit the review saw, and the record keeps it.
  assert.equal((await stored()).threads[id].briefHead, first)
  // 0131 row 18: the reviewer's last message is the record, with no call by it or by the coordinator.
  const child = { id: 'rev', header: { origin: 'subagent', parentSession: hub.id } }, prompt = `Read ${briefPath} and do what it says.`
  const hear = (session, type, data) => ctx.listeners['session/event'](session, { type, data }), text = (words) => [{ type: 'text', text: words }]
  const answers = async (words, { session = child, asked = prompt, kind = 'completed' } = {}) => {
    await hear(session, 'user/message', { content: text(asked) })
    await hear(session, 'turn/start', { turn: 1 })
    await hear(session, 'assistant/message', { message: { content: text(words) } })
    await hear(session, 'assistant/message', { message: { content: [] } })
    await hear(session, 'turn/end', { turn: 1, reason: { kind } })
  }
  await answers('A1: held', { session: { id: 'x', header: { origin: 'subagent', parentSession: 'nobody' } } })
  await answers('A1: held', { session: { id: 'y', header: { origin: 'subagent', parentSession: hub.id } }, asked: 'Look around.' })
  await answers('A1: held', { kind: 'aborted' })
  await answers('Looks fine.')
  assert.equal((await thread()).reviewOwed, true, "another's subagent, another task, a stopped turn, no verdict")
  await answers('A1: held — it works')
  assert.deepEqual([(await thread()).reviewOwed, (await thread()).review.head], [false, first])
  assert.equal(await record('A1: held — it works\n'), 'review of hookah/dot-1 recorded: 1 held')
  assert.equal((await thread()).review.head, first, 'recorded once: the commit it saw stays')
  await hear(child, 'assistant/message', { message: { content: text('A1: broken — asked again') } })
  await hear(child, 'turn/end', { turn: 2, reason: { kind: 'completed' } })
  assert.deepEqual((await thread()).review.broken, [], 'one brief, one record')
  assert.equal((await stored()).threads[id].briefHead, undefined, 'p1#7: one brief, one record')

  // Row 4-5: nothing changed since: no review owed, the old one carries to this turn, resolve is not refused.
  const carried = await report()
  assert.ok(carried.includes(`\n\nReview: none owed, nothing changed since the review of ${first.slice(0, 7)}.\n`), carried)
  assert.deepEqual([(await thread()).reviewOwed, (await thread()).review.turn], [false, turn])
  assert.equal((await stored()).projects.dot.stats.reviewsCarried, 1)
  // With no review owed, a brief reads the whole change (row 6).
  assert.ok(!(await brief()).includes('The last review saw'))

  // Rows 2-3: Skip review, through the owner's route only: the project's folders, trimmed, blank removes.
  assert.equal((await edit({ reviewSkip: { [repo]: ['x'] } })).error, 'reviewSkip must be an object of comma-separated globs')
  assert.equal((await edit({ reviewSkip: { '/elsewhere': 'x' } })).error, '/elsewhere is not a dir of project dot')
  assert.equal((await edit({ reviewSkip: { [repo]: ' CHANGELOG.md, , docs/** ' } })).ok, true)
  assert.deepEqual((await state()).reviewSkip, { [repo]: ['CHANGELOG.md', 'docs/**'] })
  assert.ok(!/reviewSkip|skip glob/i.test(JSON.stringify(tools.map(([, t]) => t.parameters ?? {}))), 'row 2: no tool takes a skip glob')
  // Only listed files changed, a new folder's files one by one: still no review owed.
  commit('CHANGELOG.md', 'notes')
  mkdirSync(join(repo, 'docs'))
  writeFileSync(join(repo, 'docs', 'x.md'), 'new, not committed')
  assert.ok((await report()).includes(`\n\nReview: none owed, only CHANGELOG.md, docs/x.md changed since the review of ${first.slice(0, 7)}, which the project lists as needing no second review.\n`))
  assert.equal((await thread()).reviewOwed, false)

  // Anything else owes a review; the brief reads the delta first, with the earlier verdicts (row 6).
  rmSync(join(repo, 'docs'), { recursive: true })
  const second = commit('src/a.js', 'c')
  assert.doesNotMatch(await report(), /Review: none owed/)
  assert.equal((await thread()).reviewOwed, true)
  const delta = await brief()
  assert.ok(delta.includes(`for files not committed.\nThe last review saw ${first.slice(0, 7)} and found: A1 held.\nRead what changed since: git -C ${repo} diff ${first}. A criterion that review held and the delta does not touch may be answered 'held: unchanged since ${first.slice(0, 7)}'. Check every broken or unproven criterion again.\n`), delta)
  await record('A1: broken — fails')
  assert.equal((await thread()).review.head, second)
  // A broken review never carries, even when nothing changed (p1#6); the next brief names its verdict.
  assert.doesNotMatch(await report(), /Review: none owed/)
  assert.equal((await thread()).reviewOwed, true)
  assert.ok((await brief()).includes(`The last review saw ${second.slice(0, 7)} and found: A1 broken.\n`))
  commit('src/a.js', 'd')
  await report()
  // A brief on a dirty worktree records no commit, so the next review is a full one.
  writeFileSync(join(repo, 'src', 'a.js'), 'dirty')
  await brief()
  assert.equal((await stored()).threads[id].briefHead, undefined)
  await record('A1: held — ok')
  assert.equal((await thread()).review.head, undefined)
  git('checkout', '--', 'src/a.js')
  assert.doesNotMatch(await report(), /Review: none owed/)
  assert.ok(!(await brief()).includes('The last review saw'))
  await record('A1: held — ok')

  // History rewritten: the commit the review saw is no ancestor of HEAD, so a review is owed and the brief reads it all.
  const seen = (await thread()).review.head
  git('commit', '--amend', '-qm', 'rewritten')
  assert.notEqual(git('rev-parse', 'HEAD'), seen)
  assert.doesNotMatch(await report(), /Review: none owed/)
  assert.equal((await thread()).reviewOwed, true)
  assert.ok(!(await brief()).includes('The last review saw'))

  // A carried review lets the thread resolve.
  await brief()
  await record('A1: held — ok')
  assert.match(await report(), /Review: none owed, nothing changed since the review of/)
  assert.match(await toolOf('projects_close_thread').execute({ thread: id, action: 'resolve' }), /resolved/)
  // 0143 rows 1, 5, 7: a criterion CI settles never keeps a review from carrying, nor counts; the panel reads who settles it.
  const before = (await stored()).projects.dot.stats
  const ci = (await toolOf('projects_spawn_thread').execute({ dir: repo, title: 'edit b', task: 'edit b', criteria: [...CRITERIA, { id: 'A2', text: 'is covered', check: 'codecov/patch', by: 'ci' }] }, { agent: hub })).split(' ')[1]
  const say = async (n) => {
    await ctx.listeners['session/event']({ id: ci }, { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Status: done\nVerified: A1 passed' }] } } })
    await ctx.listeners['session/event']({ id: ci }, { type: 'turn/end', data: { turn: n, reason: { kind: 'completed' } } })
    await wait(100)
    return hub.followups.at(-1).content[0].text
  }
  const firstReport = await say(1)
  assert.match(firstReport, / criteria="1\/1" [^]*\n\nNot settled yet: A2 \(CI\)\n/)
  assert.doesNotMatch(firstReport, /Review: none owed/)
  assert.equal((await state()).threads.find((t) => t.sessionId === ci).reviewOwed, true, 'a criterion CI settles skips no review')
  await toolOf('projects_review_brief').execute({ thread: ci })
  assert.equal(await toolOf('projects_review_record').execute({ thread: ci, reply: 'A1: held — ok\nA2: unproven — CI only' }), 'review of hookah/dot-2 recorded: 1 held')
  assert.match(await say(2), /\n\nReview: none owed, nothing changed since the review of/)
  const after = (await stored()).projects.dot.stats
  assert.deepEqual([after.criteriaNamed - before.criteriaNamed, after.criteriaTotal - before.criteriaTotal, after.unproven ?? 0], [2, 2, before.unproven ?? 0])
  assert.deepEqual((await state()).threads.find((t) => t.sessionId === ci).criteria, [{ id: 'A1', text: 'it works', named: true }, { id: 'A2', text: 'is covered', named: false, by: 'ci' }])
  const by = toolOf('projects_spawn_thread').parameters.properties.criteria.items.properties.by
  assert.deepEqual([by.enum, by.description], [['reviewer', 'ci', 'owner'], 'Who settles it: reviewer, the default; ci, when only CI on the pull request can show it; owner, when only the owner can judge it.'])

  // 0139 row 6: newlines separate globs as commas do, for both lists.
  await edit({ reviewSkip: { [repo]: 'a\nb, c\n' }, checkFiles: { [repo]: ' x \n\ny, z' } })
  assert.deepEqual([(await state()).reviewSkip, (await state()).checkFiles], [{ [repo]: ['a', 'b', 'c'] }, { [repo]: ['x', 'y', 'z'] }])
  // Blank removes the list.
  await edit({ reviewSkip: { [repo]: ' ' } })
  assert.deepEqual((await state()).reviewSkip, {})
  ctx.dispose()
})

test('proposed rules: the coordinator proposes from two threads, only the owner adds or dismisses, the panel gets tasks not ids (0140 P1)', async () => {
  const root = tmp()
  const repo = tmp()
  let command
  const live = new Map()
  const tools = []
  const routes = {}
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
    worktrees: { create: async (_a, { name }) => ({ path: join(repo, name), branch: name, baseCommit: 'b0', repositoryRoot: repo }) },
  })
  apply(ctx, { root, rulesMaxChars: 200 })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  const post = async (body, kind = 'owner') => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(b) { this.body = JSON.parse(b) } }
    await routes['/hookah/projects/rule'].handler(req, res, { principal: { kind } })
    return res
  }
  const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects.find((p) => p.id === 'dot')
  const stored = async () => { await wait(300); return JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).projects.dot }
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const toolOf = (name) => tools.find(([id, t]) => id === hub.id && t.name === name)?.[1]
  const spawn = async (task) => (await toolOf('projects_spawn_thread').execute({ dir: repo, title: task, task, criteria: CRITERIA }, { agent: hub })).split(' ')[1]
  const a = await spawn('fix the parser')
  // Started by the owner: untitled, so the whole task names it.
  const b = (await run(`thread dot tidy ${'the very long module name '.repeat(4)}`)).text.split(' ')[1]
  // Row 2: coordinators only.
  assert.equal(tools.filter(([, t]) => t.name === 'projects_propose_rule').map(([id]) => id).join(), hub.id)
  const propose = (args) => toolOf('projects_propose_rule').execute(args)
  const rule = 'Unset every proxy variable before running tests.'
  const why = 'Both threads failed their first test run behind the proxy.'
  // Row 3: refusals, in order; a thread of another project is not one of this project's.
  const other = tmp()
  assert.equal((await run(`project add Other ${other}`)).kind, 'success')
  assert.equal((await run('project coordinator other')).kind, 'success')
  const otherHub = [...live.values()].find((agent) => ![hub.id, a, b].includes(agent.id))
  const foreign = (await tools.find(([id, t]) => id === otherHub.id && t.name === 'projects_spawn_thread')[1].execute({ dir: other, title: 'elsewhere', task: 'elsewhere', criteria: CRITERIA }, { agent: otherHub })).split(' ')[1]
  await assert.rejects(propose({ rule, why, threads: [a, foreign] }), new RegExp(`^Error: ${foreign} is not a thread of project Dot$`))
  await assert.rejects(propose({ rule, why, threads: [a, 'nope'] }), /^Error: nope is not a thread of project Dot$/)
  await assert.rejects(propose({ rule, why, threads: [a, a] }), /^Error: a rule needs two or more threads that show it$/)
  await assert.rejects(propose({ rule: ' ', why, threads: [a, b] }), /^Error: rule must be 1 to 600 characters$/)
  await assert.rejects(propose({ rule, why: 'x'.repeat(1001), threads: [a, b] }), /^Error: why must be 1 to 1000 characters$/)
  // Row 5: stored, counted, answered.
  assert.equal(await propose({ rule: `  ${rule}  `, why, threads: [a, b] }), 'Proposed rule 1; the owner adds or dismisses it in the panel. Until then, keep giving threads what they need in their tasks.')
  const first = (await stored()).ruleProposals[0]
  assert.deepEqual([first.id, first.rule, first.why, first.threads, first.by, typeof first.at], [1, rule, why, [a, b], hub.id, 'number'])
  assert.equal((await stored()).stats.rulesProposed, 1)
  // Row 4: the same rule with other case and spacing is already proposed.
  await assert.rejects(propose({ rule: 'unset  EVERY proxy variable\nbefore running tests.', why, threads: [a, b] }), /^Error: this rule is already proposed$/)
  // Row 11: the panel gets tasks, never a session id.
  const shown = (await state()).ruleProposals
  assert.deepEqual(shown.map(({ id, rule: r, why: w, tasks }) => ({ id, r, w, tasks })), [{ id: 1, r: rule, w: why, tasks: ['fix the parser', `tidy ${'the very long module name '.repeat(4)}`.trim()] }])
  assert.ok(!JSON.stringify(shown).includes(a), 'no session id')
  // Row 1 / row 9: the owner only; 403 otherwise, and nothing is written.
  assert.equal((await post({ projectId: 'dot', id: 1, action: 'add' }, 'user')).status, 403)
  assert.equal(existsSync(join(root, 'projects', 'dot', 'rules.md')), false)
  assert.equal((await post({ projectId: 'dot', id: 9, action: 'add' })).body.error, 'no proposed rule 9')
  assert.equal((await post({ projectId: 'dot', id: 1, action: 'keep' })).body.error, 'action must be add or dismiss')
  // Add to an empty rules file: the rule alone; the proposal goes, the count goes up.
  assert.equal((await post({ projectId: 'dot', id: 1, action: 'add' })).body.text, 'rule 1 added to the standing rules')
  assert.equal(readFileSync(join(root, 'projects', 'dot', 'rules.md'), 'utf8'), `${rule}\n`)
  assert.deepEqual([(await stored()).ruleProposals, (await stored()).stats.rulesAdded], [undefined, 1])
  await assert.rejects(propose({ rule: rule.toUpperCase(), why, threads: [a, b] }), /^Error: the standing rules already say this$/)
  // Add after existing rules: a blank line between; past rulesMaxChars, refused and kept.
  assert.equal(await propose({ rule: 'Copy src/forze/_version.py into a fresh worktree.', why, threads: [b, a] }), 'Proposed rule 2; the owner adds or dismisses it in the panel. Until then, keep giving threads what they need in their tasks.')
  await post({ projectId: 'dot', id: 2, action: 'add' })
  assert.equal(readFileSync(join(root, 'projects', 'dot', 'rules.md'), 'utf8'), `${rule}\n\nCopy src/forze/_version.py into a fresh worktree.\n`)
  await propose({ rule: 'y'.repeat(150), why, threads: [a, b] })
  assert.equal((await post({ projectId: 'dot', id: 3, action: 'add' })).body.error, 'the standing rules would pass 200 characters; shorten them in Settings first')
  assert.equal((await stored()).ruleProposals.length, 1)
  // Dismiss: gone, remembered, never proposed again.
  assert.equal((await post({ projectId: 'dot', id: 3, action: 'dismiss' })).body.text, 'rule 3 dismissed')
  assert.deepEqual([(await stored()).ruleDismissed, (await stored()).stats.rulesDismissed], [['y'.repeat(150)], 1])
  await assert.rejects(propose({ rule: 'Y'.repeat(150), why, threads: [a, b] }), /^Error: the owner dismissed this rule$/)
  // At most 5 wait.
  for (const n of [1, 2, 3, 4, 5]) await propose({ rule: `rule number ${n}`, why, threads: [a, b] })
  await assert.rejects(propose({ rule: 'rule number 6', why, threads: [a, b] }), /^Error: 5 rules already wait for the owner$/)
  assert.deepEqual((await state()).ruleProposals.map((p) => p.id), [4, 5, 6, 7, 8])
  // Row 3's order: with 5 waiting, a rule the rules hold, one pending and one dismissed each get their own refusal first.
  await assert.rejects(propose({ rule, why, threads: [a, b] }), /^Error: the standing rules already say this$/)
  await assert.rejects(propose({ rule: 'rule number 1', why, threads: [a, b] }), /^Error: this rule is already proposed$/)
  await assert.rejects(propose({ rule: 'y'.repeat(150), why, threads: [a, b] }), /^Error: the owner dismissed this rule$/)
  await assert.rejects(propose({ rule: 'rule number 1', why, threads: [a] }), /^Error: a rule needs two or more threads that show it$/)
  // p1#8: a thread's session id, branch or worktree in the text reads as its task in the panel.
  const stored8 = (await stored()).ruleProposals
  assert.equal(stored8.length, 5)
  await post({ projectId: 'dot', id: 8, action: 'dismiss' })
  const thread = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).threads[a]
  await propose({ rule: 'Name the stale main.', why: `${a} on ${thread.branch} in ${thread.worktree} hit it.`, threads: [a, b] })
  assert.equal((await state()).ruleProposals.at(-1).why, '"fix the parser" on "fix the parser" in "fix the parser" hit it.')
  // p1#7: after the project is removed and added again under its id, its old threads are not its threads.
  const del = async () => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify({ projectId: 'dot' })) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(body) { this.body = JSON.parse(body) } }
    await routes['/hookah/projects/project/delete'].handler(req, res, { principal: { kind: 'owner' } })
    return res.body
  }
  assert.equal((await del()).ok, true)
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  await assert.rejects(toolOf('projects_propose_rule').execute({ rule: 'A new rule.', why, threads: [a, b] }), new RegExp(`^Error: ${a} is not a thread of project Dot$`))
  ctx.dispose()
})

test('an opened report names other threads by their tasks, the longest id first (0128 p0#51, 0140 row 18)', async () => {
  const root = tmp()
  const thread = (n, task, extra = {}) => ({ projectId: 'dot', dir: '/w', task, branch: `hookah/dot-${n}`, worktree: `/w/.wt/hookah/dot-${n}`, createdAt: n, ...extra })
  writeFileSync(join(root, 'store.json'), JSON.stringify({
    format: 1, defaults: {},
    threads: {
      s1: thread(1, 'fix the parser', { lastReport: 'Mine is hookah/dot-1 in /w/.wt/hookah/dot-1 (s1). Rebased on hookah/dot-12 from s12 at /w/.wt/hookah/dot-12.', lastReportedTurn: 2 }),
      // 0145 row 3: a titled thread goes by its title, its ids worded the same way.
      s4: thread(4, 'Rename it after hookah/dot-1', { title: 'Rename for hookah/dot-1' }),
      s12: thread(12, `tidy ${'the module '.repeat(6)}`),
      // 0128 row 55: a task and a criterion that name another thread, and the thread's own branch.
      s3: thread(3, 'Rebase hookah/dot-3 on hookah/dot-1 (s12).', { contract: { criteria: [{ id: 'A1', text: 'merges with hookah/dot-12 and /w/.wt/hookah/dot-1', check: 'x' }] } }),
    },
    queued: { 'queued-1': { projectId: 'dot', args: { task: 'after hookah/dot-1 and s3' }, by: 'command' }, 'queued-2': { projectId: 'dot', args: { title: 'After s1', task: 'wait for hookah/dot-4, then s1' }, by: 'tool' } },
    projects: {
      dot: { id: 'dot', name: 'Dot', dirs: ['/w'], threadDefaults: { provider: '', model: '' }, coordinatorDefaults: { provider: '', model: '' }, prWaits: { 'https://x/pull/1': { at: 1 }, 'https://x/pull/2': { at: 2 } }, ruleProposals: [{ id: 1, rule: 'Rebase first.', why: 'hookah/dot-1 and hookah/dot-12 both hit it.', threads: ['s1', 's3', 's4'], at: 1, by: 'hub' }] },
    },
  }))
  const routes = {}
  const ctx = fakeCtx({ webServer: { register: (r) => { routes[r.path] = r; return () => {} } }, agents: { get: () => undefined } })
  apply(ctx, { root })
  const [project] = (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects
  const long = `"tidy ${'the module '.repeat(6)}`.slice(0, 40) + '…"'
  // The thread's own ids stay for the panel's scrub; another thread's read as its task, never cut inside a longer one.
  assert.equal(project.threads.find((t) => t.sessionId === 's1').lastReport,
    `Mine is hookah/dot-1 in /w/.wt/hookah/dot-1 (s1). Rebased on ${long} from ${long} at ${long}.`)
  assert.equal(project.ruleProposals[0].why, `"fix the parser" and ${long} both hit it.`)
  // 0128 row 55: tasks and criteria read the same way, in rows and queued starts; the store keeps the text as written.
  const s3 = project.threads.find((t) => t.sessionId === 's3')
  assert.equal(s3.task, `Rebase hookah/dot-3 on "fix the parser" (${long}).`)
  assert.deepEqual(s3.criteria.map((c) => c.text), [`merges with ${long} and "fix the parser"`])
  // A quoted task that names threads itself brings no id back.
  assert.deepEqual(project.queued.map((q) => [q.task, q.fullTask]), [['after "fix the parser" and "Rebase a thread on a thread (a thread)."', undefined],
    ['After "fix the parser"', 'wait for "Rename for a thread", then "fix the parser"']])
  const s4 = project.threads.find((t) => t.sessionId === 's4')
  assert.deepEqual([s4.task, s4.fullTask], ['Rename for "fix the parser"', 'Rename it after "fix the parser"'])
  assert.ok(!('fullTask' in s3), 'only beside a title')
  assert.deepEqual(project.ruleProposals[0].tasks, ['fix the parser', `Rebase "Rebase a thread on a thread (a thread)." on "fix the parser" (${long}).`, 'Rename for "fix the parser"'])
  assert.equal(JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).threads.s3.task, 'Rebase hookah/dot-3 on hookah/dot-1 (s12).')
  // 0141 row 6: the panel gets how many pull requests Hookah watches.
  assert.equal(project.prWaits, 2)
  ctx.dispose()
})

/** The waits before a reviewer is started again, told as they are set and over at once; the rest of the clock as it is. */
function quickAgain(t) {
  const real = globalThis.setTimeout, waits = []
  t.mock.method(globalThis, 'setTimeout', (run, ms, ...rest) => {
    if (![30000, 60000, 300000].includes(ms)) return real(run, ms, ...rest)
    waits.push(ms)
    return real(run, 5, ...rest)
  })
  return waits
}

/** A project with a coordinator, whose done threads Hookah reviews through a stand-in for DSH's subagent service. */
async function reviewBench(more = {}, reviewers = 1, tester = false) {
  const bench = {}
  const root = tmp()
  const repo = tmp()
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base')
  const baseCommit = git('rev-parse', 'HEAD')
  let command
  const live = new Map()
  const tools = []
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], model: { current: () => undefined },
      followup(m) { this.followups.push(m) }, steered: [], steer(m) { this.steered.push(m); if (isNews(m)) this.followups.push(m) },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  // As DSH's subagent service with delivery 'caller': a result promise the starter alone hears, and a dispose that ends it.
  const starts = []
  const routes = {}
  const subagents = {
    startActivation: async (spec) => {
      if (bench.refuse !== undefined) throw bench.refuse
      const start = { spec, disposed: 0 }
      start.result = new Promise((resolve, reject) => {
        start.end = (text, stopReason = 'completed') => resolve({ output: text === '' ? [] : [{ type: 'text', text }], stopReason })
        start.fail = reject
      })
      starts.push(start)
      await ctx.listeners['subagent/start']({ id: `r${starts.length}`, parentSessionId: spec.parent.id })
      return { childId: `r${starts.length}`, name: 'agent-1', result: start.result, dispose: async () => { start.disposed++; if (start.slow) await (start.slow === true ? new Promise(() => {}) : start.slow); start.end('', 'aborted') } }
    },
  }
  const services = {
    hookahProviders: pricesStub(),
    commands: { register: (def) => { command = def; return () => {} } },
    tools: {}, subagents,
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } },
    agents: {
      create: async (options) => {
        const agent = newAgent(options.sessionId)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id), list: () => [...live.values()],
    },
    workspaceRegistry: { archivedSessionIds: [], create: async () => ({ attachSession: async () => {} }), archiveSession: async (id) => { services.workspaceRegistry.archivedSessionIds.push(id) } },
    ...more,
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) ?? newAgent(id) }), events: async () => ({ records: [], hasMore: false }) },
    worktrees: { create: async (_a, { name }) => ({ path: repo, branch: name, baseCommit, repositoryRoot: repo }), cleanupOf: async () => null },
  }
  const ctx = fakeCtx(services)
  apply(ctx, { root, maxOpenThreads: 20 })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const toolOf = (name) => tools.find(([id, t]) => id === hub.id && t.name === name)[1]
  const criteria = [{ id: 'A1', text: 'x', check: 'x' }, { id: 'A2', text: 'y', check: 'y' }, { id: 'A3', text: 'z', check: 'z', by: 'ci' }]
  const spawn = async (extra = {}) => (await toolOf('projects_spawn_thread').execute({ dir: repo, title: 't', task: 't', criteria, ...extra }, { agent: hub })).split(' ')[1]
  const event = (id, type, data) => ctx.listeners['session/event']({ id }, { type, data })
  const end = async (id, turn, text = 'Status: done\nVerified: A1 passed; A2 passed') => {
    await event(id, 'turn/start', { turn })
    await event(id, 'assistant/message', { message: { content: [{ type: 'text', text }] } })
    await event(id, 'turn/end', { turn, reason: { kind: 'completed' } })
    await wait(150)
  }
  const reports = (id) => hub.followups.filter((m) => m.source.kind === 'projects-report').map((m) => m.content[0].text).filter((t) => t.includes(`session="${id}"`))
  const reviewOf = (text) => /\n\n(Review: [^]*?)(?:\n\n|\nUsage|\nSo far|\n<\/thread-report>)/.exec(text)?.[1]
  const store = async () => { await wait(300); return JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')) }

  const post = async (path, body) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    let status
    let answer
    await routes[path].handler(req, { setHeader() {}, writeHead(code) { status = code }, end(text) { answer = JSON.parse(text) } }, { principal: { kind: 'owner' } })
    if (status !== 200) throw new Error(answer.error)
    return answer
  }
  const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
  // Without a tester unless a test is about it: then all is as before there was one (0179 row 2).
  const changes = { ...(reviewers !== null && { reviewers }), ...(!tester && { tester }) }
  if (Object.keys(changes).length > 0) await post('/hookah/projects/defaults', { changes })
  return Object.assign(bench, { state, tools, post, remove: () => post('/hookah/projects/project/delete', { projectId: 'dot' }), root, repo, live, hub, starts, services, ctx, run, toolOf, spawn, event, end, reports, reviewOf, store })
}

test('Hookah reviews a done thread itself and sends its report once, with the verdict (0147 P1)', async (t) => {
  const waits = quickAgain(t)
  const bench = await reviewBench()
  const { root, hub, starts, services, ctx, run, toolOf, spawn, event, end, reports, reviewOf, store } = bench

  // Held until the review ends, but stored at once for a crash (row 1).
  const a = await spawn()
  await end(a, 1)
  assert.deepEqual([starts.length, reports(a).length], [1, 0])
  const waiting = (await store()).threads[a]
  assert.deepEqual([waiting.reviewOwed, waiting.lastReportedTurn, waiting.pendingReport.turn, waiting.pendingReport.text.includes('Review:')], [1, 1, 1, false])
  // Row 2: the coordinator's own subagent, heard by Hookah alone, on no named model while none is set.
  const home = realpathSync(join(root, 'projects', 'dot'))
  const { spec } = starts[0]
  assert.equal(spec.parent, hub)
  assert.deepEqual([spec.provider, spec.delivery, spec.label, spec.agentOptions, spec.signal.aborted], ['spawn', 'caller', `Review of ${waiting.branch}`, undefined, false])
  assert.deepEqual(spec.prompt, [{ type: 'text', text: `Read ${join(home, 'reviews', `${a}.md`)} and do what it says.` }])
  assert.match(readFileSync(join(home, 'reviews', `${a}.md`), 'utf8'), /^Review one change against its contract/)
  // Rows 3-4: recorded, and told once with only the lines that need an answer.
  const reply = 'Notes first.\n- **A1**: held — fine\nA2: broken — fails on []\nomits: the README, README.md:4\nA3: held\nThat is all.'
  starts[0].end(reply)
  await wait(50)
  const saved = join(home, 'reviews', `${a}.reply.md`)
  assert.equal(readFileSync(saved, 'utf8'), `${reply}\n`)
  assert.equal(reports(a).length, 1)
  assert.match(reports(a)[0], /\nSo far: 1 turn, 1 review; the change is \+0 -0 in 0 files\n<\/thread-report>$/)
  assert.equal(reviewOf(reports(a)[0]), `Review: 1 held (A1), 1 broken, 1 departure.\nA2: broken — fails on []\nomits: the README, README.md:4\nFull reply: ${saved}`)
  const after = await store()
  assert.deepEqual([after.threads[a].review.turn, after.threads[a].review.broken, after.threads[a].pendingReport, after.threads[a].lastReport === reports(a)[0], after.projects.dot.stats.reviews], [1, ['A2'], undefined, true, 1])
  assert.equal(starts[0].disposed, 0, 'one that ended is not ended again')
  await toolOf('projects_close_thread').execute({ thread: a, action: 'resolve' })

  const others = await Promise.all(Array.from({ length: 7 }, () => spawn()))
  const [reason, fails, mute, moved, refused, plain, paused] = others
  const kept = (id) => join(home, 'reviews', `${id}.reply.md`)
  // An earlier review's reply never passes for this one's.
  writeFileSync(kept(fails), 'old')
  await Promise.all([reason, fails, mute, moved].map((id) => end(id, 1)))
  assert.equal(existsSync(kept(fails)), false)
  assert.equal(starts.length, 5)
  const by = (id) => starts.findLast((s) => s.spec.prompt[0].text.includes(id))
  // An error is met with a new start, twice, before it is told (0174 row 7).
  for (let tries = 0; tries < 3; tries++) {
    by(reason).end('half', 'error')
    by(fails).fail(new Error('lost'))
    await wait(60)
  }
  assert.deepEqual([starts.length, waits.sort((a, b) => a - b)], [9, [60000, 60000, 300000, 300000]])
  by(mute).end('Looks good to me.')
  // A thread that goes on ends its review (row 6).
  await event(moved, 'turn/start', { turn: 2 })
  await wait(100)
  assert.deepEqual([reviewOf(reports(mute)[0]), reviewOf(reports(moved)[0])], [`Review: not run, its reply names no criterion as held, broken or unproven.\nFull reply: ${kept(mute)}`, 'Review: put off, the thread started another turn; its next done report brings one.'])
  assert.equal(readFileSync(kept(mute), 'utf8'), 'Looks good to me.\n')
  assert.equal(by(moved).disposed, 1)
  // One that failed waits to see whether DSH is stopping (p1#2).
  assert.deepEqual([reports(reason).length, reports(fails).length], [0, 0])
  bench.refuse = new Error('subagent limit reached')
  await end(refused, 1)
  await wait(2200)
  assert.deepEqual([reason, fails, refused].map((id) => reviewOf(reports(id)[0])), [`Review: not run, the reviewer ended with error.\nFull reply: ${kept(reason)}`, 'Review: not run, lost.', 'Review: not run, subagent limit reached.'])
  bench.refuse = undefined
  await assert.rejects(toolOf('projects_close_thread').execute({ thread: mute, action: 'resolve' }), /owes a review/)

  // Nothing owed, nothing reviewed: a question; and in a paused project the report goes out as it is (row 1).
  await end(plain, 1, 'Status: question\nWhich one?')
  assert.deepEqual([starts.length, reports(plain).length, reviewOf(reports(plain)[0])], [9, 1, undefined])
  await run('project pause dot')
  await end(paused, 1)
  assert.deepEqual([starts.length, reports(paused).length, reviewOf(reports(paused)[0])], [9, 1, undefined])
  await run('project resume dot')

  // Unloaded in the middle: the reviewer is ended, nothing is sent, and the next start sends the report as it was (row 6).
  await end(plain, 2)
  const last = by(plain)
  ctx.dispose()
  await wait(2300)
  assert.deepEqual([last.disposed, reports(plain).length], [1, 1])
  const left = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).threads[plain]
  assert.deepEqual([left.pendingReport.turn, left.reviewOwed, left.review], [2, 2, undefined])
  // The reviewer model: the project's own, else Settings' (row 2).
  const file = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
  file.defaults.reviewerModel = { provider: 'p', model: 'flash', effort: 'high' }
  writeFileSync(join(root, 'store.json'), JSON.stringify(file))
  const again = fakeCtx(services)
  apply(again, { root })
  await wait(150)
  assert.equal(reports(plain).length, 2)
  assert.equal(reviewOf(reports(plain)[1]), undefined)
  const say = async (id, turn) => {
    for (const [type, data] of [['turn/start', { turn }], ['assistant/message', { message: { content: [{ type: 'text', text: 'Status: done' }] } }], ['turn/end', { turn, reason: { kind: 'completed' } }]]) await again.listeners['session/event']({ id }, { type, data })
    await wait(150)
  }
  t.mock.restoreAll()
  const timers = mock.method(globalThis, 'setTimeout')
  await say(plain, 3)
  assert.deepEqual(by(plain).spec.agentOptions, { provider: 'p', model: 'flash', reasoningEffort: 'high' })
  // Row 6: 45 minutes, then it is ended.
  const limit = timers.mock.calls.find((c) => c.arguments[1] === 45 * 60000)
  timers.mock.restore()
  limit.arguments[0]()
  await wait(50)
  assert.equal(reviewOf(reports(plain)[2]), 'Review: not run, it took longer than 45 minutes.')
  assert.equal(by(plain).disposed, 1)
  again.dispose()
  file.projects.dot.reviewerDefaults = { provider: 'q', model: 'pro', reasoningEffort: '' }
  writeFileSync(join(root, 'store.json'), JSON.stringify(file))
  const third = fakeCtx(services)
  apply(third, { root })
  await wait(150)
  for (const [type, data] of [['turn/start', { turn: 4 }], ['assistant/message', { message: { content: [{ type: 'text', text: 'Status: done' }] } }], ['turn/end', { turn: 4, reason: { kind: 'completed' } }]]) await third.listeners['session/event']({ id: plain }, { type, data })
  await wait(150)
  assert.deepEqual(by(plain).spec.agentOptions, { provider: 'q', model: 'pro' })
  third.dispose()
  await wait(50)
})

test('a review that is overtaken, or whose thread, project or coordinator goes, loses no report and records no wrong verdict (0147 P1)', async () => {
  const bench = await reviewBench({ subagentModelSelection: { allowedRoutes: () => [], defaultRoute: () => ({ provider: 'd', model: 'small' }) } })
  const { hub, starts, services, ctx, run, toolOf, spawn, event, end, reports, reviewOf, store } = bench
  const close = (thread, action) => toolOf('projects_close_thread').execute({ thread, action })
  const say = (id, turn, text) => {
    // As DSH does with a message waiting: the next turn starts in the same breath as the done one ends.
    for (const [type, data] of [['assistant/message', { message: { content: [{ type: 'text', text }] } }], ['turn/end', { turn, reason: { kind: 'completed' } }], ['turn/start', { turn: turn + 1 }]]) {
      for (const handler of ctx.handlers['session/event']) handler({ id }, { type, data })
    }
  }
  const [quick, busy, boxed, lost] = [await spawn(), await spawn(), await spawn(), await spawn()]

  // Overtaken before it began: no reviewer starts, and the report still goes out, before the next turn's (p1#4).
  await event(quick, 'turn/start', { turn: 1 })
  say(quick, 1, 'Status: done\nVerified: A1 passed; A2 passed')
  await wait(150)
  assert.equal(starts.length, 0)
  assert.deepEqual(reports(quick).map(reviewOf), ['Review: put off, the thread started another turn; its next done report brings one.'])
  await end(quick, 2)
  assert.equal(starts.length, 1)
  starts[0].end('A1: held\nA2: held')
  await wait(50)
  assert.deepEqual([(await store()).threads[quick].review.turn, reports(quick).length], [2, 2])
  // With no reviewer model set it runs on DSH's default, not the coordinator's own (p1#5); 0131's notice never names it (p1#8).
  assert.deepEqual(starts[0].spec.agentOptions, { provider: 'd', model: 'small' })
  assert.equal((await store()).usageCursors.r1.stopNoticed, true)

  // While it runs the thread counts as at work (p1#9).
  await end(busy, 1)
  for (const tool of ['projects_review_brief', 'projects_review_record']) {
    await assert.rejects(toolOf(tool).execute({ thread: busy, reply: 'A1: held' }), /^Error: Hookah is reviewing hookah\/dot-2; its report brings the verdict$/)
  }
  await assert.rejects(close(busy, 'resolve'), new RegExp(`^Error: thread ${busy} is under review; its report brings the verdict$`))
  await assert.rejects(close(busy, 'archive'), /is still working \(review\); wait for its report/)
  const refusal = await run('project archive dot')
  assert.deepEqual([refusal.kind, refusal.text.includes(`thread ${busy} is still working (review); add stop to stop it and archive`)], ['error', true])
  const gone = await run(`thread archive ${busy} stop`)
  assert.equal(gone.kind, 'success', gone.text)
  assert.equal(starts[1].disposed, 1)
  await wait(50)
  assert.equal(reviewOf(reports(busy)[0]), 'Review: not run, it was stopped to archive the thread.')

  // A rollover's successor is told of the review, not of a subagent that answers to it (p1#8).
  await end(boxed, 1)
  services.subagents.capacityOf = () => ({ running: 1 })
  assert.equal((await run('project rollover dot')).kind, 'success')
  const request = hub.followups.find((m) => m.source.kind === 'projects-rollover')
  for (const handler of ctx.handlers['agent/pre-step']) await handler({ agent: hub, turn: 9, step: 1, messages: [request] }, async () => ({ kind: 'proceed', messages: [request] }))
  await event(hub.id, 'assistant/message', { message: { content: [{ type: 'text', text: 'handoff' }] } })
  await event(hub.id, 'turn/end', { turn: 9, reason: { kind: 'completed' } })
  await wait(100)
  const nextId = (await store()).projects.dot.coordinatorSessionId
  assert.notEqual(nextId, hub.id)
  const brief = bench.live.get(nextId).followups[0].content[0].text
  assert.match(brief, /- hookah\/dot-3 [^\n]*, under review, its report comes to you\n/)
  assert.doesNotMatch(brief, /subagents? still runs?/)

  // The coordinator is archived meanwhile: the verdict is kept and the report skipped, as any is then (p1#15).
  services.workspaceRegistry.archivedSessionIds.push(nextId)
  starts[2].end('A1: held\nA2: held')
  await wait(100)
  const all = () => [...bench.live.values()].flatMap((a) => a.followups).filter((m) => m.source.kind === 'projects-report' && m.content[0].text.includes(`session="${boxed}"`))
  assert.equal(all().length, 0)
  assert.deepEqual([(await store()).threads[boxed].pendingReport, (await store()).threads[boxed].review.turn], [undefined, 1])
  // By name: 4 seconds after the switch the old coordinator joins the list, on a slow machine before this line.
  services.workspaceRegistry.archivedSessionIds.splice(services.workspaceRegistry.archivedSessionIds.indexOf(nextId), 1)

  // The project is removed meanwhile: its reviewer ends and no one is told.
  await end(lost, 1)
  assert.equal(starts.length, 4)
  await bench.remove()
  await wait(100)
  assert.equal(starts[3].disposed, 1)
  assert.equal([...bench.live.values()].flatMap((a) => a.followups).filter((m) => m.content[0].text.includes(`session="${lost}"`)).length, 0)
  ctx.dispose()

  // The project is archived with stop: the reviewer goes first, as DSH counts it as the coordinator's work.
  const shut = await reviewBench()
  const last = await shut.spawn()
  await shut.end(last, 1)
  assert.equal((await shut.run('project archive dot stop')).kind, 'success')
  await wait(50)
  assert.deepEqual([shut.starts[0].disposed, shut.reports(last).length], [1, 0])
  shut.ctx.dispose()

  // Unloaded after the turn ended and before its report was stored: nothing would send it later, so it goes at once (p1#13).
  const cut = await reviewBench()
  const early = await cut.spawn()
  await cut.event(early, 'turn/start', { turn: 1 })
  await cut.event(early, 'assistant/message', { message: { content: [{ type: 'text', text: 'Status: done' }] } })
  for (const handler of cut.ctx.handlers['session/event']) handler({ id: early }, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } })
  cut.ctx.dispose()
  await wait(150)
  assert.deepEqual([cut.starts.length, cut.reports(early).map(cut.reviewOf)], [0, ['Review: not run, Hookah was reloaded.']])

  // A reviewer that is slow to go holds up neither its report nor the next review (p1#4).
  const slow = await reviewBench()
  const lazy = await slow.spawn()
  await slow.end(lazy, 1)
  slow.starts[0].slow = true
  await slow.event(lazy, 'turn/start', { turn: 2 })
  await wait(50)
  assert.equal(slow.reports(lazy).length, 1)
  assert.match(await slow.toolOf('projects_review_brief').execute({ thread: lazy }), /^The brief for /)
  await slow.end(lazy, 3)
  assert.equal(slow.starts.length, 2)
  slow.starts[1].end('A1: held\nA2: held')
  await wait(50)
  assert.equal((await slow.toolOf('projects_close_thread').execute({ thread: lazy, action: 'resolve' })).includes('resolved'), true)
  slow.ctx.dispose()

  // A DSH without the service: the report goes out as before (row 5).
  const bare = await reviewBench({ subagents: undefined })
  const id = await bare.spawn()
  await bare.end(id, 1)
  assert.deepEqual(bare.reports(id).map(bare.reviewOf), ['Review: not run, DSH offers no subagents.'])
  bare.ctx.dispose()
})

test("a coordinator does without the owner's list of tools, at a start and at a reload, and starts even when DSH refuses the list (0148 row 1)", async () => {
  const root = tmp()
  const repo = tmp()
  const denied = []
  const shown = []
  const warned = []
  const agent = (id) => ({
    id, status: 'idle', session: { id, header: {} }, followup() {},
    ctx: { effect: (fn) => fn(), tools: { register: () => () => {}, restrict: ({ deny }) => {
      if (deny.includes('run_code')) throw new Error('run_code is reserved')
      denied.push([id, deny])
      return () => shown.push(id)
    } } },
  })
  const project = { id: 'dot', name: 'Dot', dirs: [repo], coordinatorSessionId: 'hub' }
  for (const [list, expected, own] of [[undefined, [...COORDINATOR_HIDDEN_TOOLS]], [['only'], ['only']], [['run_code', 'x'], undefined], [['all'], ['mine'], { coordinatorHiddenTools: ['mine'] }]]) {
    denied.length = shown.length = warned.length = 0
    writeFileSync(join(root, 'store.json'), JSON.stringify({ format: 1, usageCursors: {}, threads: {}, projects: { dot: { ...project, own } }, defaults: list === undefined ? {} : { coordinatorHiddenTools: list } }))
    const hub = agent('hub')
    const ctx = fakeCtx({ commands: { register: () => () => {} }, tools: {}, agents: { get: (id) => (id === 'hub' ? hub : undefined), list: () => [hub] } })
    ctx.logger.warn = (line) => warned.push(line)
    // A coordinator live when Hookah loads, then one that starts.
    apply(ctx, { root })
    await ctx.listeners['agent/disposed']({ agent: hub })
    await ctx.listeners['agent/created']({ agent: hub, source: 'startup' })
    assert.deepEqual(denied, expected === undefined ? [] : [['hub', expected], ['hub', expected]])
    assert.deepEqual(warned.filter((line) => line.includes('hidden')), expected === undefined ? Array(2).fill('hookah-projects: no tool hidden from coordinator hub: run_code is reserved') : [])
    ctx.dispose()
    assert.equal(shown.length, expected === undefined ? 0 : 1, 'unloading gives the tools back')
  }
})

test('a start names the open work whose scope shares files, and a pull request that only waits for its merge says when nothing else runs (0150 P1)', async () => {
  const watched = new Map()
  const forge = {
    changeRequestFromUrl: (url) => ({ repository: { forge: 'github', host: 'github.com', owner: 'o', name: 'r' }, number: Number(url.split('/').at(-1)) }),
    status: { watch: (ref, listener) => { watched.set(ref.number, listener); return () => watched.delete(ref.number) }, fetchChecks: async () => ({ checks: [] }), latest: () => undefined },
    review: {},
  }
  const bench = await reviewBench({ forge, agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) }, llm: { listProviders: () => ({ providers: [{ id: 'p' }], defaultProvider: 'p' }), listModels: async () => [{ id: 'm' }] } })
  const { root, repo, live, hub, ctx, run, toolOf, event, end, starts, services } = bench
  for (const file of ['src/a.js', 'src/b.js', 'src/deep/c.js', 'docs/x.md', 'CHANGELOG.md']) {
    mkdirSync(join(repo, file, '..'), { recursive: true })
    writeFileSync(join(repo, file), file)
  }
  execFileSync('git', ['-C', repo, 'add', '-A'])
  const criteria = [{ id: 'A1', text: 'x', check: 'x' }]
  const start = (scope) => toolOf('projects_spawn_thread').execute({ dir: repo, title: 't', task: 't', criteria, ...(scope === undefined ? {} : { scope }) }, { agent: hub })
  const idOf = (text) => text.split(' ')[1]
  const share = (text) => /\. (Its scope [^]*)$/.exec(text)?.[1]

  // Rows 1-2: the files both scopes match, the three largest overlaps first; none for no scope or no shared file.
  const one = await start(['src/**', 'CHANGELOG.md'])
  assert.equal(share(one), undefined)
  assert.equal(share(await start()), undefined)
  assert.equal(share(await start(['docs/**'])), undefined)
  assert.equal(share(await start(['src/deep/**'])), 'Its scope shares 1 file with hookah/dot-1, such as src/deep/c.js: expect a conflict, or let one wait for the other.')
  assert.equal(share(await start(['**'])), ['Its scope shares 4 files with hookah/dot-1, such as CHANGELOG.md', 'Its scope shares 1 file with hookah/dot-3, such as docs/x.md', 'Its scope shares 1 file with hookah/dot-4, such as src/deep/c.js']
    .map((text) => `${text}: expect a conflict, or let one wait for the other.`).join(' '))
  // Largest first, and three at most.
  const named = (text) => [...share(text).matchAll(/shares (\d) files? with hookah\/dot-(\d)/g)].map(([, n, dot]) => `${dot}:${n}`)
  assert.deepEqual(named(await start(['src/**'])), ['1:3', '5:3', '4:1'])
  assert.deepEqual(named(await start(['src/**', 'docs/**'])), ['5:4', '1:3', '6:3'])
  // A file whose change needs no review is shared by nature.
  await bench.post('/hookah/projects/project', { id: 'dot', changes: { reviewSkip: { [repo]: 'CHANGELOG.md, docs/**' } } })
  assert.equal(share(await start(['CHANGELOG.md', 'docs/**'])), undefined)

  // Resolved work counts only while its branch has a pull request that Hookah follows.
  for (const thread of Object.keys((await bench.store()).threads)) if (thread !== hub.id) await run(`thread resolve ${thread}`)
  assert.equal(share(await start(['src/a.js'])), undefined)
  await toolOf('projects_watch_pull_request').execute({ url: 'https://github.com/o/r/pull/1' })
  const poll = async (over) => {
    watched.get(1)({ snapshot: { state: 'open', checksRollup: 'success', checks: [], updatedAt: new Date(Date.now() - 6 * 60_000).toISOString(), unresolvedThreads: 0, reviewDecision: 'approved', mergeability: 'mergeable', headBranch: 'hookah/dot-1', ...over } })
    await wait(30)
  }
  const told = () => hub.followups.filter((m) => m.source.kind === 'projects-pr-wait').map((m) => m.content[0].text)
  const IDLE = 'No thread is running. When an item is ready that shares no files with this pull request, start it now; otherwise tell the owner what waits for the merge.'
  await poll({ headSha: 'a1' })
  assert.ok(told().at(-1).endsWith(` ${IDLE}`))
  assert.match(share(await start(['src/a.js'])), /^Its scope shares 1 file with hookah\/dot-1, such as src\/a\.js/)

  // Row 3: only when nothing but the merge is left, and nothing runs, is under review or is queued.
  let n = 0
  const says = async (over = {}) => { await poll({ headSha: `b${++n}`, ...over }); assert.equal(told().length, n + 1); return told().at(-1).includes(IDLE) }
  assert.deepEqual([await says(), await says({ unresolvedThreads: 1 }), await says({ checksRollup: 'failure' }), await says({ mergeability: 'conflicting' }), await says({ reviewDecision: 'changes_requested' }), await says({ draft: true })], [true, false, false, false, false, false])
  const id = idOf(await start(['x/**']))
  live.get(id).status = 'running'
  assert.equal(await says(), false)
  live.get(id).status = 'idle'
  assert.equal(await says(), true)
  // Work of its own in the background, a turn not reported yet, and a thread that is still starting (p1#2).
  services.jobs = { list: (owner) => [{ owner, status: 'running' }] }
  assert.equal(await says(), false)
  delete services.jobs
  await event(id, 'turn/start', { turn: 1 })
  assert.equal(await says(), false)
  const { create } = services.worktrees
  let made
  services.worktrees.create = async (...args) => { await new Promise((resolve) => { made = resolve }); return create(...args) }
  await end(id, 1)
  starts[0].end('A1: held')
  await wait(50)
  const starting = start(['y/**'])
  await wait(50)
  assert.equal(await says(), false)
  made()
  await starting
  services.worktrees.create = create
  assert.equal(await says(), true)
  await end(id, 2)
  assert.equal(starts.length, 2)
  assert.equal(await says(), false, 'a thread under review is not done')
  starts[1].end('A1: held')
  await wait(50)
  assert.equal(await says(), true)
  await run('project pause dot')
  assert.equal(await says(), false, 'a paused project is held, not idle')
  await run('project resume dot')
  // A start that waits for its price counts as work to come.
  const hour = (h) => new Date(Date.now() + h * 3_600_000).toISOString().slice(11, 16)
  await services.hookahProviders.give({ provider: 'p', model: 'm', hours: `${hour(-2)}-${hour(2)}`, hit: 1, miss: 1, output: 1, peakFactor: 2 })
  const queued = await toolOf('projects_spawn_thread').execute({ dir: repo, title: 't', task: 't', criteria, start: 'cheap' }, { agent: hub })
  assert.match(queued, /^queued /)
  assert.equal(await says(), false)
  await toolOf('projects_close_thread').execute({ thread: idOf(queued).replace(':', ''), action: 'archive' })
  assert.equal(await says(), true)
  // A merge says nothing of it.
  await poll({ state: 'merged' })
  assert.ok(!told().at(-1).includes(IDLE))
  await wait(300)
  ctx.dispose()

  // Also open work: a resolved thread whose own pull request is open. Not: another folder's, an archived one's (p1#3).
  const other = tmp()
  const file = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
  const [first, second, third] = Object.keys(file.threads)
  for (const [key, t] of Object.entries(file.threads)) if (![first, second, third].includes(key)) t.removedAt = 1
  Object.assign(file.threads[first], { state: 'resolved', resolvedAt: Date.now(), pr: { url: 'https://github.com/o/r/pull/9', number: 9, state: 'open' } })
  for (const key of [second, third]) Object.assign(file.threads[key], { state: undefined, contract: { criteria, scope: ['src/**'] } })
  file.threads[second].dir = other
  file.projects.dot.dirs.push(other)
  writeFileSync(join(root, 'store.json'), JSON.stringify(file))
  services.workspaceRegistry.archivedSessionIds.push(third)
  const again = fakeCtx(services)
  const warned = []
  again.logger.warn = (text) => warned.push(text)
  apply(again, { root, maxOpenThreads: 20 })
  const later = (scope, worktree) => {
    services.worktrees.create = async (_a, { name }) => ({ path: worktree, branch: name, baseCommit: 'e'.repeat(40), repositoryRoot: repo })
    return bench.tools.findLast(([key, t]) => key === hub.id && t.name === 'projects_spawn_thread')[1].execute({ dir: repo, title: 't', task: 't', criteria, scope }, { agent: hub })
  }
  assert.equal(share(await later(['src/**'], repo)), 'Its scope shares 3 files with hookah/dot-1, such as src/a.js: expect a conflict, or let one wait for the other.')
  // A folder git cannot list never fails the start.
  assert.match(await later(['src/**'], tmp()), /^thread [^ ]+ started on /)
  assert.equal(warned.filter((text) => /^hookah-projects: scope of .* not compared: /.test(text)).length, 1)
  again.dispose()
})

test('what a review missed becomes a review rule: proposed from one thread, added by the owner alone, carried by every brief (0149 P1)', async () => {
  const bench = await reviewBench()
  const { root, hub, run, toolOf, spawn, end, starts, store, ctx } = bench
  const one = await spawn()
  const two = await spawn()
  const propose = (args) => toolOf('projects_propose_rule').execute({ rule: 'For every await: what is left when it is cancelled there?', threads: [one], why: 'A bot found it.', for: 'reviews', ...args })
  const answer = (id, action = 'add') => bench.post('/hookah/projects/rule', { projectId: 'dot', id, action })
  const said = (sent) => sent.then((body) => body.text, (error) => error.message)
  const edit = (changes) => bench.post('/hookah/projects/project', { id: 'dot', changes })
  const project = async () => (await store()).projects.dot
  const briefOf = (id) => readFileSync(join(realpathSync(join(root, 'projects', 'dot')), 'reviews', `${id}.md`), 'utf8')

  // Row 2: who it is for, and how many threads show it.
  await assert.rejects(propose({ for: 'all' }), /^Error: for must be threads or reviews$/)
  await assert.rejects(propose({ threads: [] }), /^Error: a review rule needs a thread whose review missed it$/)
  await assert.rejects(propose({ for: undefined }), /^Error: a rule needs two or more threads that show it$/)
  assert.equal(await propose(), 'Proposed rule 1; the owner adds or dismisses it in the panel. Once added, every review brief carries it.')
  await assert.rejects(propose(), /^Error: this rule is already proposed$/)
  // The same words may be a standing rule of their own.
  assert.equal(await propose({ for: 'threads', threads: [one, two] }), 'Proposed rule 2; the owner adds or dismisses it in the panel. Until then, keep giving threads what they need in their tasks.')
  await assert.rejects(propose({ for: 'threads', threads: [one, two] }), /^Error: this rule is already proposed$/)
  await answer(2, 'dismiss')
  await assert.rejects(propose({ for: 'threads', threads: [one, two] }), /^Error: the owner dismissed this rule$/)
  await assert.rejects(propose(), /^Error: this rule is already proposed$/, 'dismissed for threads, still waiting for reviews')
  assert.match(await propose({ for: 'threads', rule: 'Unset the proxies.', threads: [one, two] }), /Until then, keep giving threads what they need in their tasks\.$/)
  assert.deepEqual((await project()).ruleProposals.map((p) => p.for), ['reviews', undefined])
  assert.deepEqual((await bench.state()).ruleProposals.map((p) => p.for), ['reviews', undefined])

  // Row 1: nothing reaches a brief before the owner adds it; row 4: then every brief carries it, before the criteria's instructions.
  await end(one, 1)
  assert.ok(!briefOf(one).includes('Look for these'))
  starts[0].end('A1: held\nA2: held')
  assert.equal(await said(answer(1)), 'rule 1 added to the review rules')
  assert.equal((await project()).reviewRules, 'For every await: what is left when it is cancelled there?')
  assert.equal(existsSync(join(root, 'projects', 'dot', 'rules.md')), false, 'never a standing rule')
  assert.equal((await bench.state()).reviewRules, 'For every await: what is left when it is cancelled there?')
  await end(two, 1)
  assert.ok(briefOf(two).includes('\n\nLook for these in the changed code, one by one; earlier reviews in this project missed them:\nFor every await: what is left when it is cancelled there?\n\nTreat each criterion as failing'), briefOf(two))
  starts[1].end('A1: held\nA2: held')
  await assert.rejects(propose({ rule: 'for every AWAIT:  what is left when it is cancelled there?' }), /^Error: the review rules already say this$/)
  // A thread with no contract is reviewed against its task, with the same rules.
  const bare = (await run('thread dot plain work')).text.split(' ')[1]
  await toolOf('projects_review_brief').execute({ thread: bare })
  assert.match(briefOf(bare), /at most once\.\n\nLook for these in the changed code[^\n]*\nFor every await[^\n]*\n\nAnswer one line for each departure/)

  // Row 3: at most 4000 characters, added or edited; a second rule goes after a blank line.
  assert.equal(await propose({ rule: 'Second?' }), 'Proposed rule 4; the owner adds or dismisses it in the panel. Once added, every review brief carries it. The review rules so far:\nFor every await: what is left when it is cancelled there?')
  await edit({ reviewRules: 'x'.repeat(3993) })
  assert.equal(await said(answer(4)), 'the review rules would pass 4000 characters; shorten them in Settings first')
  await edit({ reviewRules: ' first \n' })
  await answer(4)
  assert.equal((await project()).reviewRules, 'first\n\nSecond?')
  assert.equal(await said(edit({ reviewRules: 'x'.repeat(4001) })), 'the review rules are at most 4000 characters')
  await edit({ reviewRules: ' ' })
  assert.equal((await project()).reviewRules, undefined)
  // The standing rule still goes to rules.md.
  await answer(3)
  assert.equal(readFileSync(join(root, 'projects', 'dot', 'rules.md'), 'utf8'), 'Unset the proxies.\n')
  // Dismissed for good, whoever it is for.
  await propose({ rule: 'Third?' })
  await answer(5, 'dismiss')
  await assert.rejects(propose({ rule: 'third?' }), /^Error: the owner dismissed this rule$/)
  ctx.dispose()
})

test('a report and a pull request message join the coordinator\'s running turn, and queue while it rolls over (0153 P1)', async () => {
  let poll
  const forge = {
    changeRequestFromUrl: () => ({ repository: { forge: 'github', host: 'github.com', owner: 'o', name: 'r' }, number: 1 }),
    status: { watch: (_ref, listener) => { poll = listener; return () => {} }, fetchChecks: async () => ({ checks: [] }), latest: () => undefined },
    review: {},
  }
  const { hub, ctx, run, spawn, end, toolOf } = await reviewBench({ forge })
  const ask = 'Status: question\nQuestions: which one?'
  const settle = async (headSha) => {
    poll({ snapshot: { state: 'open', checksRollup: 'success', checks: [], updatedAt: new Date(Date.now() - 6 * 60_000).toISOString(), unresolvedThreads: 0, reviewDecision: 'approved', mergeability: 'mergeable', headBranch: 'x', headSha } })
    await wait(30)
  }
  const id = await spawn()
  await toolOf('projects_watch_pull_request').execute({ url: 'https://github.com/o/r/pull/1' })
  await end(id, 1, ask)
  await settle('a1')
  // Row 1: both are steered, the report under its own id.
  assert.deepEqual(hub.steered.map((m) => [m.source.kind, m.id.startsWith('projects-report-') ? m.id : undefined]),
    [['projects-report', `projects-report-${id}-1`], ['projects-pr-wait', undefined]])

  // Rows 2-3: from the rollover's request on they queue, as the request itself does.
  assert.equal((await run('project rollover dot')).kind, 'success')
  await end(id, 2, ask)
  await settle('a2')
  assert.equal(hub.steered.length, 2)
  assert.deepEqual(hub.followups.slice(-3).map((m) => m.source.kind), ['projects-rollover', 'projects-report', 'projects-pr-wait'])
  ctx.dispose()
})

test('four reviewers read a change the first time, and their findings come as one list (0174 P2)', async (t) => {
  const waits = quickAgain(t)
  const { root, hub, starts, spawn, end, event, reports, reviewOf, store, toolOf } = await reviewBench({}, null)
  const a = await spawn()
  await end(a, 1)
  const { branch } = (await store()).threads[a], file = (ending) => join(realpathSync(join(root, 'projects', 'dot')), 'reviews', `${a}${ending}`)
  // Rows 1, 3: four unless changed, each with a brief of its own; only the first may run the whole suite (row 5).
  assert.deepEqual(starts.map((s) => [s.spec.label, s.spec.prompt[0].text]), [['', '.md'], [': unusual data', '.r2.md'], [': two at once', '.r3.md'], [': callers', '.r4.md']]
    .map(([name, ending]) => [`Review of ${branch}${name}`, `Read ${file(ending)} and do what it says.`]))
  const [whole, ...focused] = ['.md', '.r2.md', '.r3.md', '.r4.md'].map((ending) => readFileSync(file(ending), 'utf8'))
  assert.ok(whole.includes('and the whole suite at most once.') && !whole.includes('Your focus:'), whole)
  assert.deepEqual(focused.map((text) => [text.includes('never the whole suite.'), /\nYour focus: ([^.]+)\. .* Other reviewers take the rest, .*\n$/.exec(text)?.[1]]), [[true, 'unusual but real data'], [true, 'two at once'], [true, 'callers and siblings']])

  starts[0].end('A1: held\nA2: unproven — no way to run it\ndefect: two rows, a.js:1')
  starts[1].end('A1: broken — two rows, a.js:1\ndefect: slow, b.js:2\nA2: unproven — nor I')
  starts[2].end('Nothing found.')
  await wait(50)
  assert.deepEqual([starts.length, reports(a).length], [4, 0], 'one list, once all have answered')
  starts[3].end('defect: a caller passes null, c.js:3')
  await wait(50)
  // Row 10: the sorter reads the numbered lines, and the replies where they are.
  assert.deepEqual([starts.length, starts[4].spec.label, starts[4].spec.prompt[0].text], [5, `Review of ${branch}: one list`, `Read ${file('.sort.md')} and do what it says.`])
  const brief = readFileSync(file('.sort.md'), 'utf8')
  assert.ok(brief.includes('\nR1.1 defect: two rows, a.js:1\nR2.1 A1: broken — two rows, a.js:1\nR2.2 defect: slow, b.js:2\nR4.1 defect: a caller passes null, c.js:3\n'), brief)
  assert.equal(readFileSync(file('.r4.reply.md'), 'utf8'), 'defect: a caller passes null, c.js:3\n')
  starts[4].end('must (R1.1, R2.1): two rows lose one, a.js:1\nminor (R2.2): slow, b.js:2\nmust (R4.1): null, c.js:3')
  await wait(50)
  assert.equal(reviewOf(reports(a)[0]), ['Review: 1 broken, 1 unproven, 2 must fix, 1 minor.', 'must A1: two rows lose one, a.js:1', 'must: null, c.js:3', 'A2: unproven — no way to run it',
    `Minor, not to be sent back: ${file('.minor.md')}`, `Full replies: ${file('.reply.md')}`].join('\n'))
  assert.equal(readFileSync(file('.minor.md'), 'utf8'), 'minor: slow, b.js:2\n')
  assert.match(readFileSync(file('.reply.md'), 'utf8'), /^# One list\n\nmust A1: two rows lose one, a\.js:1\nmust: null, c\.js:3\n\n# the contract\n\nA1: held\n[^]*\n# two at once\n\nNothing found\.\n\n# callers\n\ndefect: a caller/)
  const { threads, projects } = await store(), { at, turn, head, ...kept } = threads[a].review
  assert.deepEqual(kept, { held: [], broken: ['A1'], unproven: ['A2'], missing: [], departures: 1, must: ['must A1: two rows lose one, a.js:1', 'must: null, c.js:3'], minor: 1 })
  assert.deepEqual([projects.dot.stats.reviews, projects.dot.stats.departures, projects.dot.stats.minor, threads[a].reviews], [1, 1, 1, 1], 'one review, however many read')
  // Row 1: a later one has one reviewer.
  await end(a, 2)
  assert.deepEqual([starts.length, starts[5].spec.label], [6, `Review of ${branch}`])
  starts[5].end('A1: held\nA2: held')
  await wait(50)
  // The owner is told of the minor ones when the work is finished, so a later review leaves them.
  assert.deepEqual([existsSync(file('.minor.md')), existsSync(file('.sort.md')), (await store()).threads[a].review.minor], [true, false, 1])
  await toolOf('projects_close_thread').execute({ thread: a, action: 'resolve' })

  // Row 9: without one of the others it stands and says so. One finding needs no sorting.
  const [b, c, d, e] = [await spawn(), await spawn(), await spawn(), await spawn()]
  const from = (id) => starts.filter((s) => s.spec.prompt[0].text.includes(id))
  await end(b, 1)
  for (let tries = 0; tries < 3; tries++) { from(b).filter((s) => s.spec.label.endsWith('callers')).at(-1).end('defect: half', 'error'); await wait(30) }
  assert.deepEqual(waits, [60000, 300000])
  from(b)[0].end('A1: held\nA2: held')
  from(b)[1].end('defect: x, a.js:1')
  from(b)[2].end('')
  await wait(2100)
  assert.match(reviewOf(reports(b)[0]), /^Review: 2 held \(A1, A2\), 1 must fix\.\nReviewers: 2 of 4 answered; missing: two at once, callers\.\nmust: defect: x, a\.js:1\nFull replies: /)
  // Without the first there is no verdict, but what the others found is told.
  await end(c, 1)
  from(c)[0].end('Fine.')
  from(c)[1].end('defect: y, a.js:1')
  from(c)[2].end('none')
  from(c)[3].end('none')
  await wait(50)
  assert.match(reviewOf(reports(c)[0]), /^Review: not run, its reply names no criterion as held, broken or unproven\.\nThe other reviewers found, not sorted:\ndefect: y, a\.js:1\nFull replies: /)
  // Row 12: a sorter that says nothing of use loses nothing.
  await end(d, 1)
  from(d).forEach((s, i) => s.end(i === 0 ? 'A1: broken — z, a.js:1\nA2: held' : 'defect: z, a.js:1'))
  await wait(50)
  from(d)[4].end('I sorted them all.')
  await wait(50)
  assert.match(reviewOf(reports(d)[0]), /^Review: 1 held \(A2\), 1 broken, 4 must fix\.\nNot sorted: [^\n]+\nmust A1: broken — z, a\.js:1\nmust: defect: z, a\.js:1\nmust: defect: z, a\.js:1\nmust: defect: z, a\.js:1\nFull replies: /)
  // Row 8: another turn ends all of them, the sorter as well.
  await end(e, 1)
  from(e).slice(0, 2).forEach((s) => s.end('A1: held\nA2: held\ndefect: w'))
  await event(e, 'turn/start', { turn: 2 })
  await wait(50)
  assert.deepEqual(from(e).map((s) => s.disposed), [0, 0, 1, 1])
  assert.match(reviewOf(reports(e)[0]), /^Review: put off, /)
  await event(e, 'turn/end', { turn: 2, reason: { kind: 'completed' } })
  await wait(100)
  await end(e, 3)
  from(e).slice(4).forEach((s) => s.end('A1: held\nA2: held\ndefect: w'))
  await wait(50)
  await event(e, 'turn/start', { turn: 4 })
  await wait(50)
  assert.deepEqual([from(e).length, from(e).at(-1).disposed, (await store()).threads[e].review], [9, 1, undefined])
})

test('a tester tries the change beside the reviewers of a first review, and writes in its own folder alone (0179 P1)', async (t) => {
  const waits = quickAgain(t), modes = new Map()
  const { root, repo, hub, starts, ctx, spawn, end, reports, reviewOf, store, post } = await reviewBench({ sandboxPolicy: { overrideOf: ({ id }) => modes.get(id), resolve: () => undefined } }, 1, true)
  const a = await spawn(), dir = join(realpathSync(join(root, 'projects', 'dot')), 'reviews'), folder = join(dir, `${a}.tests`)
  const from = (id) => starts.filter((s) => s.spec.prompt[0].text.includes(id))
  await end(a, 1)
  const { branch } = (await store()).threads[a], [reviewer, tester] = starts
  // Rows 1, 3, 4: the last to take a place, in a folder of its own.
  assert.deepEqual(starts.map(({ spec: { label, cwd, childId } }) => [label, cwd, typeof childId]), [[`Review of ${branch}`, undefined, 'undefined'], [`Review of ${branch}: the tester`, folder, 'string']])
  assert.equal(tester.spec.prompt[0].text, `Read ${join(dir, `${a}.r2.md`)} and do what it says.`)
  assert.ok(readFileSync(join(dir, `${a}.r2.md`), 'utf8').includes(`\nYour folder: ${folder}. `) && !readFileSync(join(dir, `${a}.md`), 'utf8').includes('Your folder'))

  // Row 5: what it may do, set as DSH makes it. Any other subagent, and one whose sandbox cannot be set, writes nothing.
  const denied = new Map(), made = async (id, append = (type, { mode }) => modes.set(id, mode)) => {
    await ctx.listeners['agent/created']({ source: 'subagent', agent: { id, session: { id, header: { origin: 'subagent', parentSession: hub.id }, append }, ctx: { effect: (fn) => fn(), tools: { restrict: ({ deny }) => { denied.set(id, deny); return () => {} } } } } })
    return [modes.get(id), ['write', 'edit', 'apply_patch', 'str_replace_editor', 'subagent', 'rtk_run'].filter((name) => denied.get(id).includes(name)).join()]
  }
  assert.deepEqual(await made('other'), ['read-only', 'write,edit,apply_patch,str_replace_editor,subagent,rtk_run'])
  assert.deepEqual(await made(tester.spec.childId), ['workspace-write', 'str_replace_editor,subagent,rtk_run'])

  // Row 9, and what it wrote is there when it is started again after an error.
  writeFileSync(join(folder, 'a.test.js'), '')
  tester.end('half', 'error')
  await wait(30)
  const again = starts[2]
  assert.deepEqual([waits, again.spec.cwd, again.spec.childId === tester.spec.childId, existsSync(join(folder, 'a.test.js'))], [[60000], folder, false, true])
  assert.deepEqual(await made(again.spec.childId, () => { throw new Error('closed') }), [undefined, 'write,edit,apply_patch,str_replace_editor,subagent,rtk_run'])
  reviewer.end('A1: held\nA2: held\ndefect: slow, a.js:1')
  again.end('A2: broken — no rows, test: a.test.js::none\ndefect: a guess\ntests: 4 written, 1 fail')
  await wait(50)
  assert.ok(readFileSync(join(dir, `${a}.sort.md`), 'utf8').includes('\nR1.1 defect: slow, a.js:1\nR2.1 A2: broken — no rows, test: a.test.js::none\n\n'), 'a line with no test is left out')
  starts[3].end('minor (R1.1): slow, a.js:1\nmust (R2.1): no rows')
  await wait(50)
  assert.ok(reviewOf(reports(a)[0]).startsWith(`Review: 1 held (A1), 1 broken, 1 must fix, 1 minor.\nmust A2: no rows [test: a.test.js::none]\nTests that show it: ${folder}\nMinor, `), reviewOf(reports(a)[0]))
  assert.ok(readFileSync(join(dir, `${a}.sort.md`), 'utf8').includes(`names a test in ${folder}. Run that test alone.`))
  // Row 1: a later review has none, and leaves the folder.
  await end(a, 2)
  assert.deepEqual([from(a).length, existsSync(join(folder, 'a.test.js'))], [5, true])
  assert.ok(readFileSync(join(dir, `${a}.md`), 'utf8').includes(`\nM1 must A2: no rows [test: a.test.js::none]\n'[test: …]' at the end of a line names a test in ${folder}. `))
  from(a)[4].end('A1: held\nA2: broken — M1\nM1: still there — a.js:1')
  await wait(50)
  assert.ok(reviewOf(reports(a)[1]).includes(`\nmust A2: no rows [test: a.test.js::none]\nTests that show it: ${folder}\n`), reviewOf(reports(a)[1]))

  const b = await spawn()
  await end(b, 1)
  from(b)[0].end('A1: held\nA2: held')
  from(b)[1].end('tests: none could run, and why: no packages')
  await wait(50)
  assert.match(reviewOf(reports(b)[0]), /^Review: 2 held \(A1, A2\)\.\nReviewers: 1 of 2 answered; missing: the tester \(no test could be run: no packages\)\.\nFull replies: /)

  // Rows 1 and 4: after a rewrite there is one again, also beside a single reviewer, and its folder is empty.
  writeFileSync(join(dir, `${b}.tests`, 'old.test.js'), '')
  mkdirSync(join(dir, `${b}.tests`, 'go', 'pkg'), { recursive: true })
  writeFileSync(join(dir, `${b}.tests`, 'go', 'pkg', 'x'), '')
  chmodSync(join(dir, `${b}.tests`, 'go', 'pkg'), 0o555)
  const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.email=t@t', '-c', 'user.name=t', ...args])
  writeFileSync(join(repo, 'new.js'), 'line\n'.repeat(3000)); git('add', '-A'); git('commit', '-qm', 'new')
  await end(b, 2)
  assert.deepEqual([from(b).length, from(b)[3]?.spec.cwd, readdirSync(join(dir, `${b}.tests`))], [4, join(dir, `${b}.tests`), []])

  await post('/hookah/projects/defaults', { changes: { tester: false } })
  const c = await spawn()
  await end(c, 1)
  assert.equal(from(c).length, 1)
  from(c)[0].end('A1: held\nA2: held')
  await wait(50)

  // A folder that cannot be made new costs the tester alone; without a tester, what an earlier one wrote goes too.
  await post('/hookah/projects/defaults', { changes: { tester: true } })
  const d = await spawn()
  mkdirSync(dir, { recursive: true })
  symlinkSync('/proc/1/fd', join(dir, `${d}.tests`))
  await end(d, 1)
  assert.equal(from(d).length, 1)
  from(d)[0].end('A1: held\nA2: held')
  await wait(50)
  assert.match(reviewOf(reports(d).at(-1)), /^Review: 2 held \(A1, A2\)\.\nReviewers: 1 of 2 answered; missing: the tester \(its folder could not be emptied: /)
  await post('/hookah/projects/defaults', { changes: { tester: false } })
  const e = await spawn(), left = join(dir, `${e}.tests`)
  mkdirSync(left)
  await end(e, 1)
  assert.deepEqual([from(e).length, existsSync(left)], [1, false])

  // The thread goes on and reports again while the stopped tester is still leaving: the new one's folder waits for it.
  await post('/hookah/projects/defaults', { changes: { tester: true } })
  const f = await spawn()
  await end(f, 1)
  let leave
  from(f)[1].slow = new Promise((resolve) => { leave = resolve })
  await ctx.listeners['session/event']({ id: f }, { type: 'turn/start', data: { turn: 2 } })
  await end(f, 2)
  const waited = from(f).length
  writeFileSync(join(dir, `${f}.tests`, 'late.test.js'), '')
  leave()
  await wait(50)
  assert.deepEqual([waited, from(f).length, readdirSync(join(dir, `${f}.tests`))], [2, 4, []])

  // Row 8: the tester's line is sorted also when it is the only one. Then a rewrite whose first reviewer breaks off: the
  // line of the last review stays, without the test that went with the folder.
  from(f)[2].end('A1: held\nA2: held')
  from(f)[3].end('defect: lost, test: f.test.js::lost\ntests: 5 written, 1 fail')
  await wait(50)
  const shown = `must: lost [test: f.test.js::lost]\nTests that show it: ${join(dir, `${f}.tests`)}\n`
  from(f)[4].end('must (R2.1): lost')
  await wait(50)
  assert.ok(reviewOf(reports(f).at(-1)).includes(`\n${shown}`), reviewOf(reports(f).at(-1)))
  writeFileSync(join(repo, 'new.js'), 'other\n'.repeat(9000)); git('add', '-A'); git('commit', '-qm', 'rewritten')
  await end(f, 3)
  from(f)[5].end('half')
  from(f)[6].end('defect: cut, test: f.test.js::cut\ntests: 5 written, 1 fail')
  await wait(50)
  const failed = reviewOf(reports(f).at(-1))
  assert.ok(failed.startsWith('Review: not run, ') && failed.includes(`not sorted:\ndefect: cut, test: f.test.js::cut\nThe tests they name are in: ${join(dir, `${f}.tests`)}`), failed)
  assert.deepEqual((await store()).threads[f].review.must, ['must: lost'])
})

test('reviewers leave the coordinator two places for subagents, and wait for one without losing a try (0174 row 6)', async (t) => {
  const waits = quickAgain(t), bench = await reviewBench({}, 4), { starts, spawn, end, reports, reviewOf, services } = bench
  services.subagents.maxActiveSubagents = 8
  const [a, b] = [await spawn(), await spawn()]
  await end(a, 1)
  await end(b, 1)
  assert.equal(starts.length, 6)
  starts[1].end('none')
  await wait(30)
  assert.equal(starts.length, 7)
  assert.match(starts[6].spec.label, /: two at once$/, 'in the order they asked')
  // DSH's own word that no place is free: the next start waits, as often as it takes.
  bench.refuse = Object.assign(new Error('subagent limit reached'), { code: 'ACTIVATION_LIMIT_REACHED' })
  starts[2].end('none')
  await wait(80)
  assert.deepEqual([starts.length, waits.length > 3, new Set(waits)], [7, true, new Set([30000])])
  bench.refuse = undefined
  await wait(30)
  assert.equal(starts.length, 8)
  starts.forEach((s, i) => s.end(i === 0 || i === 4 ? 'A1: held\nA2: held' : 'none'))
  await wait(60)
  for (const id of [a, b]) assert.match(reviewOf(reports(id)[0]), /^Review: 2 held \(A1, A2\)\.\nFull replies: /)
})

test('a pause, an unload, 90 minutes and a sorter that breaks: what several reviewers were at is ended or kept, never lost (0174 rows 8, 12)', async (t) => {
  const waits = quickAgain(t), bench = await reviewBench({}, 4), { root, ctx, starts, services, run, spawn, end, reports, reviewOf, store } = bench
  const from = (id) => starts.filter((s) => s.spec.prompt[0].text.includes(id))

  // The sorter breaks three times, and then for want of its files: every line counts as must.
  const a = await spawn()
  await end(a, 1)
  from(a).forEach((s, i) => s.end(i === 0 ? 'A1: held\nA2: held\ndefect: one' : i === 1 ? 'defect: two' : 'none'))
  await wait(30)
  for (let tries = 0; tries < 3; tries++) { from(a).at(-1).end('', 'error'); await wait(30) }
  await wait(2100)
  assert.deepEqual([from(a).length, waits], [7, [60000, 300000]])
  assert.match(reviewOf(reports(a)[0]), /^Review: 2 held \(A1, A2\), 2 must fix\.\nNot sorted: [^\n]+\nmust: defect: one\nmust: defect: two\nFull replies: /)
  const b = await spawn()
  await end(b, 1)
  mkdirSync(join(root, 'projects', 'dot', 'reviews', `${b}.r1.reply.md`))
  from(b).forEach((s, i) => s.end(i === 0 ? 'A1: held\nA2: held\ndefect: one' : 'defect: two'))
  await wait(60)
  assert.match(reviewOf(reports(b)[0]), /^Review: 2 held \(A1, A2\), 4 must fix\.\nNot sorted: /)

  // 90 minutes in all: what was said by then stands, unsorted.
  const timers = []
  t.mock.restoreAll()
  const real = globalThis.setTimeout
  t.mock.method(globalThis, 'setTimeout', (fn, ms, ...rest) => { if (ms === 90 * 60000) timers.push(fn); return real(fn, ms, ...rest) })
  const c = await spawn()
  await end(c, 1)
  from(c)[0].end('A1: held\nA2: held\ndefect: one')
  from(c)[1].end('defect: two')
  await wait(30)
  timers.at(-1)()
  await wait(60)
  assert.match(reviewOf(reports(c)[0]), /^Review: 2 held \(A1, A2\), 2 must fix\.\nReviewers: 2 of 4 answered; missing: two at once, callers\.\nNot sorted: /)
  assert.deepEqual([from(c).length, from(c).map((s) => s.disposed)], [4, [0, 0, 1, 1]])

  // A coordinator that never loads holds nothing up once the review is over.
  const load = services.sessionController.resolveAgent, d = await spawn()
  services.sessionController.resolveAgent = () => new Promise(() => {})
  await end(d, 1)
  services.sessionController.resolveAgent = load
  timers.at(-1)()
  await wait(60)
  assert.deepEqual([from(d).length, reviewOf(reports(d)[0])], [0, 'Review: not run, the review took longer than 90 minutes.'])

  // A pause ends the running ones and starts none that wait, for a place or for another try.
  const [e, f] = [await spawn(), await spawn()]
  await end(e, 1)
  await end(f, 1)
  assert.deepEqual([from(e).length, from(f).length], [4, 2])
  from(e)[3].end('', 'error')
  from(e)[0].end('A1: held\nA2: held\ndefect: one\ndefect: two')
  await wait(30)
  const before = starts.length
  await run('project pause dot')
  await wait(100)
  assert.equal(starts.length, before)
  assert.deepEqual([...from(e), ...from(f)].map((s) => s.disposed), [0, 1, 1, 0, 1, 1, 1, 1])
  const { threads, projects } = await store()
  assert.deepEqual([threads[e].review, threads[f].review], [undefined, undefined])
  for (const id of [e, f]) assert.match(JSON.stringify([projects.dot.held, reports(id)]), /Review: not run, the project was paused\./)
  await run('project resume dot')
  await wait(100)

  // Unloaded: all are ended, and the report waits for the next start.
  const g = await spawn()
  await end(g, 1)
  ctx.dispose()
  await wait(60)
  assert.deepEqual([from(g).map((s) => s.disposed), reports(g).length], [[1, 1, 1, 1], 0])
})

test('a place goes to the review that began first, and comes free once a reviewer has left (0174 row 6)', async (t) => {
  quickAgain(t)
  const { starts, spawn, end, event, services } = await reviewBench({}, 4)
  services.subagents.maxActiveSubagents = 6
  const [a, b] = [await spawn(), await spawn()], from = (id) => starts.filter((s) => s.spec.prompt[0].text.includes(id))
  await end(a, 1)
  await end(b, 1)
  from(a).forEach((s, i) => { if (i > 0) s.end('defect: x') })
  await wait(30)
  assert.deepEqual([from(a).length, from(b).length], [4, 3])
  from(a)[0].end('A1: held\nA2: held')
  await wait(30)
  assert.deepEqual([from(a).length, from(b).length], [4, 4])
  // The sorter of a asked after b's reviewers, and is next all the same once c waits too.
  const c = await spawn()
  await end(c, 1)
  assert.equal(from(c).length, 0)
  from(b)[1].end('none')
  await wait(30)
  assert.deepEqual([from(a).length, from(c).length], [5, 0])
  // Overtaken, but its reviewers are slow to leave: DSH counts them still, so nobody gets their places.
  from(b)[0].slow = from(b)[2].slow = from(b)[3].slow = true
  await event(b, 'turn/start', { turn: 2 })
  await wait(50)
  assert.deepEqual([from(b).map((s) => s.disposed), from(c).length], [[1, 0, 1, 1], 0])
})

test('a list too long for a report loses no must line unsaid (0174 row 14)', () => {
  const must = Array.from({ length: 40 }, (_, i) => `must: ${i} ${'x'.repeat(400)}`), review = { held: ['A1'], broken: [], unproven: [], missing: [], departures: 40, minor: 0, must }
  const text = listLines({ review, first: 'A1: held', criteria: [{ id: 'A1' }], left: 0, total: 40, missing: [], asked: 4, path: '/r.md' })
  assert.deepEqual([text.split('\n').filter((l) => l.startsWith('must: ')).length, text.split('\n').slice(-2)], [29, ['11 more lines are in the full replies, the must lines at their top.', 'Full replies: /r.md']])
})

test('a later review checks what is left and what changed; after a rewrite there are several again (0174 P3)', async () => {
  const { root, repo, starts, spawn, end, reports, reviewOf, store, toolOf } = await reviewBench({}, 4)
  const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { encoding: 'utf8' }).trim()
  const commit = (name, lines) => { writeFileSync(join(repo, name), Array.from({ length: lines }, (_, i) => `${name} ${i}\n`).join('')); git('add', '-A'); git('commit', '-qm', name); return git('rev-parse', 'HEAD') }
  commit('a.js', 100)
  const a = await spawn(), file = (ending) => join(realpathSync(join(root, 'projects', 'dot')), 'reviews', `${a}${ending}`)
  await end(a, 1)
  starts.forEach((s, i) => s.end(i === 0 ? 'A1: held\nA2: held' : ['defect: one', 'defect: two', 'defect: three'][i - 1]))
  await wait(50)
  starts[4].end('must (R2.1) A1: one\nmust (R3.1): two\nminor (R4.1): three')
  await wait(50)
  // Some lines more: one reviewer, asked for each must line and for none of the minor ones.
  commit('b.js', 20)
  await end(a, 2)
  assert.equal(starts.length, 6)
  const brief = readFileSync(file('.md'), 'utf8')
  assert.ok(brief.includes('\nM1 must A1: one\nM2 must: two\n') && !brief.includes('three'), brief)
  starts[5].end('A1: held\nA2: held\nM1: fixed — a.js:1\nM2: still there — a.js:2\nmust defect: four\nminor defect: five')
  await wait(50)
  assert.equal(reviewOf(reports(a)[1]), `Review: 2 held (A1, A2), 2 must fix, 1 minor.\nmust: two\nmust: defect: four\nMinor, not to be sent back: ${file('.minor.md')}\nFull reply: ${file('.reply.md')}`)
  assert.equal(readFileSync(file('.minor.md'), 'utf8'), 'minor: three\nminor: defect: five\n')
  assert.match(readFileSync(file('.reply.md'), 'utf8'), /^# One list\n\nmust: two\nmust: defect: four\n\nA1: held\n/)
  const { threads, projects } = await store()
  assert.deepEqual([threads[a].review.must, threads[a].review.minor, projects.dot.stats.minor], [['must: two', 'must: defect: four'], 2, 2])
  // Nothing changed, yet lines are left: the review does not stand for this report.
  await end(a, 3)
  assert.equal(starts.length, 7)
  starts[6].end('A1: held\nA2: held\nM1, M2: fixed')
  await wait(50)
  assert.equal(reviewOf(reports(a)[2]), `Review: 2 held (A1, A2).\nMinor, not to be sent back: ${file('.minor.md')}\nFull reply: ${file('.reply.md')}`)
  await end(a, 4)
  assert.match(reviewOf(reports(a)[3]), /^Review: none owed, nothing changed since/)
  // 130 of the 250 lines are new since: as a first review again, over the whole change.
  commit('c.js', 130)
  await end(a, 5)
  assert.deepEqual(starts.slice(7).map((s) => s.spec.label.split(': ')[1]), [undefined, 'unusual data', 'two at once', 'callers'])
  assert.doesNotMatch(readFileSync(file('.md'), 'utf8'), /The last review|Begin each/)
  starts.slice(7).forEach((s, i) => s.end(i === 0 ? 'A1: held\nA2: held' : 'none'))
  await wait(50)
  // What the coordinator's own reviewer says is read as its brief asked, and twice the same comes to the same.
  const say = async (reply) => { await toolOf('projects_review_record').execute({ thread: a, reply }); return (await store()).threads[a].review }
  const brief2 = () => toolOf('projects_review_brief').execute({ thread: a }, { agent: { model: { current: () => undefined } } })
  await brief2()
  const six = await say('A1: held\nA2: held\nmust defect: six\nmust defect: seven\nminor adds: eight')
  assert.deepEqual([six.must, six.minor], [['must: defect: six', 'must: defect: seven'], 3])
  await brief2()
  for (const time of [1, 2]) {
    const { must, minor } = await say('A1: held\nA2: held\nM1: fixed\nM2: still there\nminor adds: eight\nminor adds: nine')
    assert.deepEqual([must, minor], [['must: defect: seven'], 4], `time ${time}`)
  }
  assert.match(await toolOf('projects_review_record').execute({ thread: a, reply: 'A1: held\nA2: held\nM1, M2: fixed' }), / recorded: 2 held\nMinor, not to be sent back: \S+\.minor\.md$/)

  // A rewrite with a line still open: the sorter is asked about it, and without the sorter it stays.
  await brief2()
  await say('A1: held\nA2: held\nmust A2: ten')
  commit('d.js', 400)
  await end(a, 6)
  const again = starts.slice(11)
  assert.equal(again.length, 4)
  again.forEach((s, i) => s.end(i === 0 ? 'A1: held\nA2: held' : 'none'))
  await wait(50)
  assert.equal(starts.length, 16)
  assert.match(readFileSync(file('.sort.md'), 'utf8'), /\nR0\.1 A2: ten\n[^]*\nThe lines R0 are what the review before these left to fix: one that is fixed since is wrong\.\n/)
  starts[15].end('wrong (R0.1): fixed since, d.js:1')
  await wait(50)
  assert.match(reviewOf(reports(a)[5]), /^Review: 2 held \(A1, A2\)\.\nMinor, /)
})

test('with one reviewer, what a first review found is asked about in the next brief (0174 row 13)', async () => {
  const { starts, spawn, end, event, reports, reviewOf, store, ctx, toolOf, hub, root } = await reviewBench()
  const a = await spawn(), path = join(realpathSync(join(root, 'projects', 'dot')), 'reviews', `${a}.md`)
  await end(a, 1)
  starts[0].end('A1: held\nA2: unproven — no way\n- defect: null crash, c.js:3')
  await wait(50)
  // Its report is the one it always was.
  assert.match(reviewOf(reports(a)[0]), /^Review: 1 held \(A1\), 1 unproven, 1 departure\.\nA2: unproven — no way\n- defect: null crash, c\.js:3\nFull reply: /)
  // The coordinator's own reviewer still reads when the thread reports again: Hookah's review is the one that counts.
  const say = (type, data) => ctx.listeners['session/event']({ id: 'own', header: { origin: 'subagent', parentSession: hub.id } }, { type, data })
  await say('user/message', { content: [{ type: 'text', text: `Read ${path} and do what it says.` }] })
  await say('assistant/message', { message: { content: [{ type: 'text', text: 'A1: held\nA2: held' }] } })
  await end(a, 2)
  assert.ok(readFileSync(path, 'utf8').includes('\nM1 must: defect: null crash, c.js:3\n'))
  await say('turn/end', { reason: { kind: 'completed' } })
  await wait(50)
  assert.deepEqual((await store()).threads[a].review.must, ['must: defect: null crash, c.js:3'])
  starts[1].end('A1: held\nmust A2: unproven — still no way\nM1: fixed')
  await wait(50)
  assert.match(reviewOf(reports(a)[1]), /^Review: 1 held \(A1\), 1 unproven\.\nA2: unproven — still no way\nFull reply: /)
})
