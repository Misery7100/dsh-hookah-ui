import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mock, test } from 'node:test'
import { apply } from '../host/index.js'
import { isNews, tmp, wait, fakeCtx } from './helpers.js'

test('pull request waits: the coordinator hears once when a pull request settles, merges, closes or 2 hours pass, and no model waits (0138 P1)', async () => {
  mock.timers.enable({ apis: ['setInterval'] })
  const root = tmp()
  const repo = tmp()
  let command
  const live = new Map()
  const tools = []
  const warned = []
  const watched = new Map()
  const stopped = []
  const started = []
  const latest = new Map()
  let readable = true
  let slow
  let sending
  let fullChecks = []
  const repository = { forge: 'github', host: 'github.com', owner: 'o', name: 'r' }
  const forge = {
    changeRequestFromUrl: (url) => (readable && /^https:\/\/github\.com\/o\/r\/pull\/\d+$/.test(url) ? { repository, number: Number(url.split('/').at(-1)) } : undefined),
    watch: (ref, fn) => { started.push(ref.number); watched.set(ref.number, fn); return () => { stopped.push(ref.number); watched.delete(ref.number) } },
    fetchChecks: async () => { if (fullChecks === 'throw') throw new Error('forge down'); await slow; return { checks: fullChecks } },
    latest: (ref) => latest.get(ref.number),
  }
  const newAgent = (sessionId) => {
    const agent = {
      id: sessionId, status: 'idle', session: { id: sessionId, header: {} }, followups: [], steers: [], model: { current: () => undefined },
      followup(m) { if (this.refuse) throw new Error('send refused'); this.followups.push(m) }, steer(m) { if (isNews(m)) this.followup(m); else this.steers.push(m) },
      ctx: { effect: (fn) => fn(), tools: { register: (tool) => { tools.push([sessionId, tool]); return () => {} }, restrict: () => () => {} } },
    }
    live.set(sessionId, agent)
    return agent
  }
  const services = {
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
    sessionController: { resolveAgent: async (id) => { await sending; return { agent: live.get(id) ?? newAgent(id) } } },
    workspaceRegistry: { archivedSessionIds: [], archiveSession: async (id) => { services.workspaceRegistry.archivedSessionIds.push(id) } },
  }
  const ctx = fakeCtx(services)
  ctx.logger.warn = (text) => warned.push(text)
  apply(ctx, { root })
  const run = (rawInput) => command.handler({ agent: { id: 'user' }, rawInput })
  assert.equal((await run(`project add Dot ${repo}`)).kind, 'success')
  assert.equal((await run('project coordinator dot')).kind, 'success')
  const hub = live.get([...live.keys()][0])
  const tool = tools.find(([id, t]) => id === hub.id && t.name === 'sensencajo_watch_pull_request')[1]
  const url = (n) => `https://github.com/o/r/pull/${n}`
  const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString()
  const snapshot = (over) => ({ state: 'open', checksRollup: 'success', checks: [], updatedAt: minutesAgo(6), unresolvedThreads: 2, reviewDecision: 'review-required', mergeability: 'mergeable', headSha: 'abcdef1234567', ...over })
  const poll = async (n, over) => { watched.get(n)?.({ snapshot: snapshot(over) }); await wait(100) }
  const said = () => hub.followups.filter((m) => m.source.kind !== 'user').map((m) => [m.source.kind, m.content[0].text])
  const stored = () => JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).projects.dot

  // Row 1: the refusals, in order.
  assert.equal(tool.description, 'Have sensencajo follow one pull request until it merges or closes. It tells you once the checks are done and it has been quiet for 5 minutes, again after each later change, once if it has not settled after 2 hours, and when it merges or closes. One call per pull request is enough. Costs no model calls; end your turn after calling it.')
  await assert.rejects(tool.execute({ url: url(1) }), /^Error: watching a pull request needs DSH's Change requests & worktrees plugin; ask the owner to turn it on$/)
  services.forge = forge
  await assert.rejects(tool.execute({ url: 'https://example.com/x' }), /^Error: https:\/\/example\.com\/x is not a pull request DSH's forge can read$/)
  assert.equal(await tool.execute({ url: url(1) }), `watching ${url(1)} until it merges or closes: sensencajo tells you once its checks are done and it has been quiet for 5 minutes, again after each later change, and when it merges or closes`)
  assert.equal(await tool.execute({ url: url(1) }), `already watching ${url(1)} until it merges or closes; no new call is needed`)
  assert.deepEqual([...watched.keys()], [1])

  // Row 2: pending checks, or a change 2 minutes old, say nothing.
  await poll(1, { checksRollup: 'pending' })
  await poll(1, { updatedAt: minutesAgo(2) })
  assert.deepEqual(said(), [])
  // Settled: one message, and the watch and its entry stay (0142 rows 1, 4).
  await poll(1)
  assert.deepEqual(said(), [['sensencajo-pr-wait', `Pull request #1 (${url(1)}) has settled: checks success, 2 unresolved review threads, review review-required, mergeable, head abcdef1. Still watching: you hear of its next change once it settles, and when it merges or closes.`]])
  assert.deepEqual([stopped, watched.has(1)], [[], true])
  await wait(300)
  assert.deepEqual([Object.keys(stored().prWaits), stored().stats.prWaits], [[url(1)], 1])

  // Failed checks named from the snapshot, up to 5 then 'and n more'; a truncated list asks the forge (row 3).
  await tool.execute({ url: url(2) })
  const check = (name, state) => ({ name, state })
  await poll(2, { checksRollup: 'failure', checks: [check('lint', 'failure'), check('unit', 'success'), check('e2e', 'cancelled')] })
  assert.match(said().at(-1)[1], /^Pull request #2 \(\S+\) has settled: checks failure \(failed: lint, e2e\), 2 unresolved/)
  await tool.execute({ url: url(3) })
  fullChecks = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => check(n, 'failure'))
  await poll(3, { checksRollup: 'failure', checks: [check('a', 'failure')], checksTruncated: true })
  assert.match(said().at(-1)[1], /checks failure \(failed: a, b, c, d, e and 2 more\), /)
  // A forge that cannot list them leaves the snapshot's names and still reports (p1#3); with none, no '(failed: …)' part.
  fullChecks = 'throw'
  await tool.execute({ url: url(12) })
  await poll(12, { checksRollup: 'failure', checks: [check('lint', 'failure')], checksTruncated: true })
  assert.match(said().at(-1)[1], /^Pull request #12 \(\S+\) has settled: checks failure \(failed: lint\), /)
  await tool.execute({ url: url(13) })
  await poll(13, { checksRollup: 'failure' })
  assert.match(said().at(-1)[1], /^Pull request #13 \(\S+\) has settled: checks failure, 2 unresolved/)
  fullChecks = []

  // Merged and closed report at once, quiet or not.
  await tool.execute({ url: url(4) })
  await poll(4, { state: 'merged', checksRollup: 'pending', updatedAt: minutesAgo(0) })
  assert.match(said().at(-1)[1], /^Pull request #4 \(\S+\) was merged: checks pending, /)
  await tool.execute({ url: url(5) })
  await poll(5, { state: 'closed', updatedAt: minutesAgo(0) })
  assert.match(said().at(-1)[1], /^Pull request #5 \(\S+\) was closed: /)

  // Two hours with checks still pending.
  await tool.execute({ url: url(6) })
  await poll(6, { checksRollup: 'pending' })
  const real = Date.now()
  mock.method(Date, 'now', () => real + 2 * 3600_000)
  try {
    await poll(6, { checksRollup: 'pending', updatedAt: new Date(real).toISOString() })
  } finally {
    mock.restoreAll()
  }
  assert.match(said().at(-1)[1], /^Pull request #6 \(\S+\) has not settled after 2 hours: checks pending, /)

  // Row 4: a failed send keeps the entry and the watch, logs, and tries again at the next poll.
  await tool.execute({ url: url(7) })
  hub.refuse = true
  await poll(7)
  assert.ok(warned.includes(`sensencajo: pull request ${url(7)} not reported to the coordinator, tried again at the next poll: send refused`), warned.join('\n'))
  assert.equal(watched.has(7), true)
  hub.refuse = false
  await poll(7)
  assert.match(said().at(-1)[1], /^Pull request #7 /)
  // A coordinator archived in DSH drops the wait without a message (p1#5).
  await tool.execute({ url: url(8) })
  services.workspaceRegistry.archivedSessionIds.push(hub.id)
  const before = said().length
  await poll(8)
  assert.deepEqual([said().length, watched.has(8)], [before, false])
  services.workspaceRegistry.archivedSessionIds.length = 0

  // 0142: one call follows the pull request to its merge. #1209 on 2026-12-22: told green, watched again, and still the merge is heard.
  const told = async (n, over) => { const from = said().length; await poll(n, over); return said().slice(from).map(([, text]) => /\) (.*?): checks (\w+)/.exec(text).slice(1).join(' ')) }
  await tool.execute({ url: url(20) })
  assert.deepEqual(await told(20), ['has settled success'])
  assert.equal(await tool.execute({ url: url(20) }), `already watching ${url(20)} until it merges or closes; no new call is needed`)
  assert.equal(started.filter((n) => n === 20).length, 1, 'no second watch')
  // Row 2: the same state is never told twice, nor is a mergeability the host is still computing.
  for (const over of [{}, { mergeability: 'unknown' }, {}, { updatedAt: minutesAgo(60) }]) assert.deepEqual(await told(20, over), [], JSON.stringify(over))
  // Each change is told once it settles, and once.
  let now = {}
  for (const change of [{ headSha: 'b'.repeat(40) }, { unresolvedThreads: 0 }, { reviewDecision: 'approved' }, { mergeability: 'conflicting' }, { checksRollup: 'failure' }]) {
    now = { ...now, ...change }
    assert.deepEqual(await told(20, { ...now, updatedAt: minutesAgo(1) }), [], 'not quiet yet')
    assert.deepEqual(await told(20, now), [`has settled ${now.checksRollup ?? 'success'}`], JSON.stringify(change))
    assert.deepEqual(await told(20, now), [])
    assert.deepEqual([...await told(20, { ...now, mergeability: 'unknown' }), ...await told(20, now)], [], 'a conflict stays told while the host computes')
  }
  // Row 3: the 2 hours start when it stops being settled, not at the call; told once a stretch, and the settled state after it always (p1#2).
  const start = Date.now()
  const at = async (hours, over) => {
    mock.method(Date, 'now', () => start + hours * 3600_000)
    try { return await told(20, over) } finally { mock.restoreAll() }
  }
  const pending = { ...now, checksRollup: 'pending' }
  assert.deepEqual(await at(10, pending), [])
  assert.deepEqual(await at(11.9, pending), [])
  assert.deepEqual(await at(12, pending), ['has not settled after 2 hours pending'])
  assert.deepEqual(await at(12.1, { ...pending, unresolvedThreads: 5 }), [])
  assert.deepEqual(await at(20, pending), [])
  assert.deepEqual(await at(20.1, now), ['has settled failure'], 'the state told before the stretch, told again after it')
  assert.deepEqual(await at(21, pending), [])
  assert.deepEqual(await at(23, pending), ['has not settled after 2 hours pending'], 'a new stretch has its own 2 hours')
  assert.deepEqual(await at(23.1, now), ['has settled failure'])
  // Comments keep it busy for hours with nothing changed: no news.
  const busyAt = (hours) => ({ ...now, updatedAt: new Date(start + hours * 3600_000).toISOString() })
  assert.deepEqual([...await at(24, busyAt(24)), ...await at(27, busyAt(27))], [])
  // After a late report, a settled look whose send fails and a new commit: the commit has its own 2 hours (p1#4).
  assert.deepEqual([...await at(28, pending), ...await at(30, pending)], ['has not settled after 2 hours pending'])
  hub.refuse = true
  assert.deepEqual(await at(30.1, now), [])
  hub.refuse = false
  assert.deepEqual(await at(30.2, { ...pending, headSha: 'd'.repeat(40) }), [])
  assert.deepEqual(await at(30.3, now), ['has settled failure'])
  // A change whose send fails is told at the next poll, not before.
  hub.refuse = true
  assert.deepEqual(await told(20, { ...now, headSha: 'c'.repeat(40) }), [])
  hub.refuse = false
  const minute = async () => { const from = said().length; mock.timers.tick(60000); await wait(100); return said().slice(from).map(([, text]) => /\) (.*?): /.exec(text)[1]) }
  assert.deepEqual(await minute(), [])
  assert.deepEqual(await told(20, { ...now, headSha: 'c'.repeat(40) }), ['has settled failure'])
  // DSH reads a merged pull request no more (p1#3): a merge seen while a look runs is told after it, and one whose send fails each minute until it goes.
  await tool.execute({ url: url(30) })
  let release
  slow = new Promise((resolve) => { release = resolve })
  fullChecks = [{ name: 'lint', state: 'failure' }]
  assert.deepEqual(await told(30, { checksRollup: 'failure', checksTruncated: true }), [])
  assert.deepEqual([...await told(30, { headSha: 'e'.repeat(40) }), ...await told(30, { state: 'merged' }), ...await minute()], [], 'one look at a time')
  const from = said().length
  hub.refuse = true
  release()
  await wait(100)
  hub.refuse = false
  assert.deepEqual([said().length, watched.has(30)], [from, true])
  assert.deepEqual([await minute(), await minute(), watched.has(30)], [['was merged'], [], false])
  slow = undefined
  fullChecks = []
  await tool.execute({ url: url(31) })
  hub.refuse = true
  assert.deepEqual([...await told(31, { state: 'merged' }), ...await minute()], [])
  hub.refuse = false
  assert.deepEqual([await minute(), await minute(), watched.has(31)], [['was merged'], [], false])
  // A close whose send fails gives way to the reopened pull request seen meanwhile.
  await tool.execute({ url: url(33) })
  slow = new Promise((resolve) => { release = resolve })
  fullChecks = [{ name: 'lint', state: 'failure' }]
  await told(33, { state: 'closed', checksRollup: 'failure', checksTruncated: true })
  await told(33, {})
  hub.refuse = true
  release()
  await wait(100)
  hub.refuse = false
  assert.deepEqual([await minute(), watched.has(33)], [['has settled'], true])
  // And with the send working: both looks are told, in order.
  await tool.execute({ url: url(32) })
  slow = new Promise((resolve) => { release = resolve })
  await told(32, { checksRollup: 'failure', checksTruncated: true })
  await told(32, { state: 'merged' })
  const before32 = said().length
  release()
  await wait(100)
  assert.deepEqual(said().slice(before32).map(([, text]) => /\) (.*?): /.exec(text)[1]), ['has settled', 'was merged'])
  slow = undefined
  // A merge or a close ends each of the others, once (row 1).
  for (const n of [...watched.keys()].filter((n) => n !== 20)) assert.deepEqual(await told(n, { state: n % 2 ? 'merged' : 'closed' }), [`${n % 2 ? 'was merged' : 'was closed'} success`])
  assert.deepEqual([...watched.keys()], [20])

  // Row 5: after a reload each stored wait is watched again; one 2 hours old reports at its first snapshot.
  await tool.execute({ url: url(9) })
  const real2 = Date.now()
  mock.method(Date, 'now', () => real2 - 30 * 60_000)
  try { await tool.execute({ url: url(10) }) } finally { mock.restoreAll() }
  mock.method(Date, 'now', () => real2 - 3 * 3600_000)
  try { await tool.execute({ url: url(11) }) } finally { mock.restoreAll() }
  await wait(300)
  ctx.dispose()
  assert.deepEqual(Object.keys(stored().prWaits).sort(), [url(10), url(11), url(20), url(9)].sort())
  // 0142 row 5: threads whose branch a merged or closed pull request can name.
  const file = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
  const branchOf = (n, extra = {}) => ({ projectId: 'dot', dir: repo, task: 't', branch: `sensencajo/dot-${n}`, worktree: join(repo, `w${n}`), createdAt: n, state: 'resolved', resolvedAt: Date.now(), ...extra })
  file.threads = { mine: branchOf(1), gone: branchOf(2, { removedAt: 1 }), shelved: branchOf(3), foreign: branchOf(4, { projectId: 'other' }), opened: branchOf(5, { pr: { state: 'open', url: url(40) } }),
    first: branchOf(6, { removedAt: 1, escalatedTo: 'shelved2' }), shelved2: branchOf(3, { branch: 'sensencajo/dot-7', escalatedTo: 'taker' }), taker: branchOf(8), left: branchOf(9, { escalatedTo: 'dropped' }), dropped: branchOf(10, { removedAt: 1 }) }
  writeFileSync(join(root, 'store.json'), JSON.stringify(file))
  services.workspaceRegistry.archivedSessionIds.push('shelved', 'shelved2')
  watched.clear()
  const again = fakeCtx({ ...services, forge, commands: { register: () => () => {} } })
  const arrivals = []
  const { inject } = again
  again.inject = (names, fn) => { if (names.includes('forge')) arrivals.push(() => fn(again)); return inject(names, fn) }
  // 0142 p1#6: at a DSH start the forge is there before the provider that reads its URLs; the waits are kept and start with it.
  readable = false
  apply(again, { root })
  assert.deepEqual([...watched.keys()], [])
  await wait(300)
  assert.deepEqual(Object.keys(stored().prWaits).sort(), [url(10), url(11), url(20), url(9)].sort())
  readable = true
  await again.listeners['forge/providers-changed']('github')
  assert.deepEqual([...watched.keys()].sort((a, b) => a - b), [9, 10, 11, 20, 40], "a thread's open pull request too")
  const startedOnce = started.length
  await again.listeners['forge/providers-changed']('gitlab')
  assert.equal(started.length, startedOnce, 'one watch each')
  // 0142: a state told before the reload is not told again; the merge is, names its thread, and ends the watch.
  assert.deepEqual(await told(20, { ...now, headSha: 'c'.repeat(40) }), [])
  assert.deepEqual(await told(20, { state: 'merged', headBranch: 'sensencajo/dot-1' }), ['was merged success'])
  assert.ok(said().at(-1)[1].endsWith(', head abcdef1. Its thread is sensencajo/dot-1 (mine). Archive it once nothing more is asked of it.'), said().at(-1)[1])
  assert.equal(watched.has(20), false)
  const again2 = tools.filter(([id, t]) => id === hub.id && t.name === 'sensencajo_watch_pull_request').at(-1)[1]
  for (const [n, headBranch, tail] of [[21, 'sensencajo/dot-1', ' Its thread is sensencajo/dot-1 (mine).'], [22, 'sensencajo/dot-2', ''], [23, 'sensencajo/dot-3', ''], [24, 'sensencajo/dot-4', ''], [25, undefined, '']]) {
    await again2.execute({ url: url(n) })
    assert.deepEqual(await told(n, { state: 'closed', headBranch }), ['was closed success'])
    assert.ok(said().at(-1)[1].endsWith(`, head abcdef1.${tail}`), said().at(-1)[1])
  }
  watched.get(11)({ snapshot: snapshot({ checksRollup: 'pending' }) })
  watched.get(10)({ snapshot: snapshot({ checksRollup: 'pending' }) })
  await wait(100)
  assert.match(said().at(-1)[1], /^Pull request #11 \(\S+\) has not settled after 2 hours: /)
  assert.equal(said().filter(([, text]) => text.startsWith('Pull request #10 ')).length, 0, '30 minutes old: still waiting')
  // 0142 p1#8: a merge DSH's own panel already saw is told at once, as no poll comes for it.
  latest.set(26, { snapshot: snapshot({ state: 'merged' }) })
  const from26 = said().length
  await again2.execute({ url: url(26) })
  await wait(100)
  assert.deepEqual([said().slice(from26).map(([, text]) => /^Pull request (#26) .*? (was merged)/.exec(text)?.slice(1)), watched.has(26)], [[['#26', 'was merged']], false])
  // p1#9: a conflict told of one commit says nothing of the next.
  await again2.execute({ url: url(27) })
  assert.equal((await told(27, { mergeability: 'conflicting' })).length, 1)
  assert.equal((await told(27, { headSha: 'f'.repeat(40), mergeability: 'unknown' })).length, 1)
  assert.equal((await told(27, { headSha: 'f'.repeat(40), mergeability: 'conflicting' })).length, 1)
  // 0154 row 1: something to fix names the thread that has the branch; a green pull request, and one whose thread is gone or archived, does not.
  const pass = ' Its thread is sensencajo/dot-1 (mine): pass this on to it now, unsorted, unless you have a reason to hold it.'
  await again2.execute({ url: url(90) })
  let commit = 0
  for (const [over, tail] of [
    [{ unresolvedThreads: 1 }, pass], [{ checksRollup: 'failure' }, pass], [{ mergeability: 'conflicting' }, pass], [{}, ''],
    [{ reviewDecision: 'changes_requested' }, ''], [{ unresolvedThreads: 1, headBranch: 'sensencajo/dot-2' }, ''],
    [{ unresolvedThreads: 1, headBranch: 'sensencajo/dot-3' }, ''], [{ unresolvedThreads: 1, headBranch: 'sensencajo/dot-4' }, ''],
    // 0156 row 3: after escalations, the last thread of the chain that is still there, under its own branch.
    [{ unresolvedThreads: 1, headBranch: 'sensencajo/dot-6' }, pass.replace('dot-1 (mine)', 'dot-8 (taker)')], [{ unresolvedThreads: 1, headBranch: 'sensencajo/dot-9' }, pass.replace('dot-1 (mine)', 'dot-9 (left)')],
  ]) {
    assert.deepEqual((await told(90, { unresolvedThreads: 0, headBranch: 'sensencajo/dot-1', headSha: String(++commit).repeat(40), ...over })).length, 1)
    assert.equal(/ Its thread is .*$/.exec(said().at(-1)[1])?.[0] ?? '', tail, JSON.stringify(over))
  }
  // p1#7: a forge that comes back during a look ends the old wait; the new one tells it, once.
  const slowly = () => { slow = new Promise((resolve) => { release = resolve }); fullChecks = [{ name: 'lint', state: 'failure' }] }
  const failing = { headSha: '1'.repeat(40), checksRollup: 'failure', checksTruncated: true }
  slowly()
  const from27 = said().length
  await told(27, failing)
  for (const arrive of arrivals) arrive()
  await told(27, failing)
  release()
  await wait(100)
  assert.equal(said().length, from27 + 1, 'told once')
  const running = (n) => started.filter((x) => x === n).length - stopped.filter((x) => x === n).length
  assert.deepEqual([running(27), running(40)], [1, 1], 'the old watches stopped, a thread\'s pull request too')
  assert.equal(watched.has(27), true)
  assert.deepEqual(await told(27, { state: 'closed' }), ['was closed success'], 'and still followed')
  // The forge comes back while a message is on its way: the old look ends there and stores nothing; the new wait goes on.
  await again2.execute({ url: url(29) })
  let send
  sending = new Promise((resolve) => { send = resolve })
  await told(29, {})
  for (const arrive of arrivals) arrive()
  send()
  await wait(100)
  sending = undefined
  await wait(300)
  assert.equal(stored().prWaits[url(29)].told, undefined)
  assert.deepEqual(await told(29, { state: 'merged' }), ['was merged success'])
  // A look that runs when the plugin is disposed sends and stores nothing.
  await again2.execute({ url: url(28) })
  slowly()
  await told(28, failing)
  const from28 = said().length
  again.dispose()
  const kept = readFileSync(join(root, 'store.json'), 'utf8')
  release()
  await wait(400)
  slow = undefined
  assert.deepEqual([said().length, readFileSync(join(root, 'store.json'), 'utf8') === kept, stored().prWaits[url(28)].told], [from28, true, undefined])
  // 0154 p1#2: with pull requests on, sensencajo sends the rounds of a pull request it opened itself, so its thread is not named.
  for (const [pullRequests, tail] of [[false, ' Its thread is sensencajo/dot-5 (opened): pass this on to it now, unsorted, unless you have a reason to hold it.'], [true, '']]) {
    const edited = JSON.parse(readFileSync(join(root, 'store.json'), 'utf8'))
    edited.projects.dot.pullRequests = pullRequests
    writeFileSync(join(root, 'store.json'), JSON.stringify(edited))
    const pulls = fakeCtx({ ...services, forge, commands: { register: () => () => {} } })
    apply(pulls, { root })
    await tools.filter(([id, t]) => id === hub.id && t.name === 'sensencajo_watch_pull_request').at(-1)[1].execute({ url: url(41) })
    // Its thread's pull request, and one of the same branch that sensencajo did not open.
    await tools.filter(([id, t]) => id === hub.id && t.name === 'sensencajo_watch_pull_request').at(-1)[1].execute({ url: url(40) })
    for (const n of [40, 41]) {
      assert.equal((await told(n, { headBranch: 'sensencajo/dot-5', headSha: String(Number(pullRequests) + 1).repeat(40) })).length, 1)
      assert.equal(/ Its thread is .*$/.exec(said().at(-1)[1])?.[0] ?? '', n === 41 ? ' Its thread is sensencajo/dot-5 (opened): pass this on to it now, unsorted, unless you have a reason to hold it.' : tail)
    }
    await wait(300)
    pulls.dispose()
  }
  // Row 4: an archived project drops the wait without a message, even with its coordinator not archived in DSH.
  let command2
  const archiving = fakeCtx({ ...services, forge, commands: { register: (def) => { command2 = def; return () => {} } } })
  watched.clear()
  apply(archiving, { root })
  assert.match((await command2.handler({ agent: { id: 'user' }, rawInput: 'project archive dot' })).text, /^project dot archived/)
  services.workspaceRegistry.archivedSessionIds.length = 0
  const count = said().length
  watched.get(10)({ snapshot: snapshot() })
  await wait(300)
  assert.deepEqual([said().length, watched.has(10), stored().prWaits?.[url(10)]], [count, false, undefined])
  archiving.dispose()
  mock.timers.reset()
})
