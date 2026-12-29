// Spec 0048 rows 3 to 8: what the start screen lists.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { life } from '../client/coal.js'
import { ashFirst, brokeOf, coalOf, leftOf, deskOf, ownerSource, quick, requestSource, taskSource, watchEnds } from '../client/desk.js'

// The hook that keeps the rows in place, under just enough of React: `show(waits)` renders until nothing changes.
const { outputFiles } = await build({ entryPoints: ['plugins/ui/client/desk.jsx'], bundle: true, format: 'esm', jsx: 'automatic', write: false,
  plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /^(react|@deepseek-ai)/ }, ({ path }) => ({ path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'module.exports = globalThis.__desk' }))
  } }] })
let cells = [], at = 0, dirty = false, effects = []
const effect = (run, deps) => { const i = at++, was = cells[i]; if (!was || !deps || deps.some((d, n) => d !== was[n])) effects.push(run); cells[i] = deps ?? [] }
globalThis.__desk = { useRef: value => cells[at] ? cells[at++] : (cells[at++] = { current: value }), useEffect: effect, useLayoutEffect: effect,
  useState(value) { const i = at++; cells[i] ??= [value]; return [cells[i][0], next => { cells[i] = [typeof next === 'function' ? next(cells[i][0]) : next]; dirty = true }] } }
const { standing, useAsked } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

const NOW = Date.parse('2026-12-25T12:00:00Z'), HOUR = 3_600_000
const question = (options, rest = {}) => ({ kind: 'question', key: 'q', questions: [{ id: 'one', question: 'Which store?', options: options.map(label => ({ label })), ...rest }] })
const asks = question(['Redis', 'Postgres'])
/** `rows`: id to [summary, status]; every session is in the workspace 'parser'. */
const desk = (rows, { archived = [], requests = {}, tasks = [], ownerOf, elsewhere } = {}) => {
  const byId = Object.fromEntries(Object.entries(rows).map(([id, [one]]) => [id, { id, displayTitle: id, updatedAt: NOW - HOUR, blank: false, ...one }]))
  return deskOf({
    sessions: { byId, ids: Object.keys(byId).filter(id => byId[id].origin !== 'subagent') },
    status: new Map(Object.entries(rows).map(([id, [, its]]) => [id, { running: false, completionUnread: false, completionFailed: false, pendingInteraction: undefined, ...its }])),
    spaces: { archivedSessionIds: archived, items: [{ title: 'parser', sessionIds: Object.keys(byId) }] },
    requests: new Map(Object.entries(requests)), tasks, now: NOW, words: text => text.en, ownerOf, elsewhere,
  })
}
const names = rows => rows.map(row => row.name)

test('sessions that wait come first, those that ended unread next, and none is in both', () => {
  const { waits, since, next } = desk({
    quiet: [{}, {}], older: [{ updatedAt: NOW - 5 * HOUR }, { pendingInteraction: asks }], newer: [{}, { pendingInteraction: asks, completionUnread: true }],
    done: [{ updatedAt: NOW - 2 * HOUR }, { completionUnread: true }], broken: [{}, { completionUnread: true, completionFailed: true }],
    runs: [{}, { running: true, completionUnread: true }], away: [{}, { pendingInteraction: asks }], gone: [{}, { completionUnread: true }],
  }, { archived: ['away', 'gone'] })
  assert.deepEqual(names(waits), ['older', 'newer'], 'a new one moves nothing')
  assert.deepEqual([waits[0].text, waits[0].space], ['Which store?', 'parser'])
  assert.deepEqual(since.map(row => [row.name, row.failed, row.busy]), [['broken', true, false], ['runs', false, true], ['done', false, false]])
  assert.deepEqual(next, [])
})

test('what ended unread stays listed while its subagents end one by one and wake it', () => {
  const at = (own, ...kids) => desk({ boss: [{}, { running: own, completionUnread: true }], ...Object.fromEntries(kids.map((running, i) => [`kid${i}`, [{ origin: 'subagent', parentId: 'boss' }, { running }]])) }).since.map(row => [row.name, row.busy])
  for (const [own, ...kids] of [[false, true, true], [true, false, true], [false, false, true], [true, false, false]]) assert.deepEqual(at(own, ...kids), [['boss', true]])
  assert.deepEqual(at(false, false, false), [['boss', false]])
  const asked = desk({ boss: [{}, { completionUnread: true }], kid: [{ origin: 'subagent', parentId: 'boss' }, { running: true, pendingInteraction: asks }] })
  assert.deepEqual([names(asked.waits), names(asked.since)], [['boss'], ['boss']], 'nor does its subagent\'s question take it away')
})

test('what another mode has is not listed, its change request neither, and nothing is sure while no one can say', () => {
  const rows = { mine: [{}, { completionUnread: true }], thread: [{ projectionValues: { forgeChangeRequests: [{ url: 'u' }] } }, { completionUnread: true }], asks: [{}, { pendingInteraction: asks }], kid: [{ origin: 'subagent', parentId: 'asks' }, { pendingInteraction: asks }] }
  const requests = { u: { state: 'open', title: 'Fix', checksRollup: 'failure', number: 1 } }
  const said = elsewhere => { const { waits, since, next, unsure } = desk(rows, { requests, elsewhere }); return [names(waits), names(since), names(next), unsure] }
  assert.deepEqual(said(id => id !== 'mine'), [[], ['mine'], [], false])
  assert.deepEqual(said(id => id === 'mine' ? false : null), [[], ['mine'], [], true])
  assert.deepEqual(said(() => undefined)[1], ['mine', 'thread'], 'without modes all are Code\'s')
})

test('a change request waits until all work of its session is over', () => {
  const url = 'u', next = kid => names(desk({ boss: [{ projectionValues: { forgeChangeRequests: [{ url }] } }, {}], kid: [{ origin: 'subagent', parentId: 'boss' }, { running: kid }] },
    { requests: { u: { state: 'open', title: 'Fix', checksRollup: 'failure', number: 1 } } }).next)
  assert.deepEqual([next(true), next(false)], [[], ['Fix']])
})

test('an end has the time this page saw it at, not that of the last message', () => {
  const ends = new Map(), its = running => new Map([['a', { running, completionUnread: !running }]])
  let is = its(true), hear
  watchEnds({ getSnapshot: () => is, subscribe: one => { hear = one } }, ends, () => NOW)
  const says = () => coalOf({ sessions: { ids: ['a'], byId: { a: { id: 'a', updatedAt: NOW - HOUR } } }, status: is, spaces: { archivedSessionIds: [] } }, ends)
  is = its(false)
  assert.equal(says().at, NOW - HOUR, 'one it did not see')
  hear()
  assert.deepEqual(says(), { state: 'done', at: NOW })
})

test('the last failure this page saw, while nobody has looked at it', () => {
  const ends = new Map([['a', 5], ['b', 9], ['c', 12], ['d', 20], ['e', 30], ['f', 40]]), bad = { completionFailed: true, completionUnread: true }
  const byId = { a: {}, b: {}, c: {}, d: { origin: 'subagent' }, e: {}, f: {}, old: {} }
  const says = more => brokeOf({ sessions: { ids: Object.keys(byId), byId }, status: new Map(Object.entries({ a: bad, b: bad, c: { completionUnread: true }, d: bad, e: { ...bad, running: true }, f: bad, old: bad, ...more })), spaces: { archivedSessionIds: ['f'] } }, ends)
  assert.equal(says(), 9)
  assert.equal(says({ b: { completionFailed: true } }), 5, 'b was looked at')
  assert.equal(says({ a: {}, b: {} }), undefined, 'one from before the page was opened is no news')
  const left = more => leftOf({ sessions: { ids: Object.keys(byId), byId }, status: new Map(Object.entries({ a: bad, ...more })), spaces: { archivedSessionIds: ['f'] } }, ends)
  assert.deepEqual(left(), [])
  assert.deepEqual(left({ old: bad }), ['old'])
  assert.deepEqual(left({ old: { completionFailed: true } }), [], 'it was looked at')
  byId.old = { blank: true }
  assert.deepEqual(left({ old: bad }), [], 'an empty one is in no list')
})

test('an old failure counts as told once its ash was flicked away for a question, not before', () => {
  const begin = () => {
    const him = life(), news = { old: new Set() }
    let now = 0
    return { him, news, draw(ms) { for (const end = now + ms; now < end; now += 16) him.at(now) },
      show(state, since) { if (state !== 'wait' || !ashFirst({ remains: told => him.remains(now, told) }, ['x'], news)) him.ask(state, now, since) }, fell: () => him.at(now).pose.broken }
  }
  const early = begin()
  early.show('wait')
  early.show('fail', 600)
  early.draw(5000)
  assert.equal(early.news.old.size, 0, 'answered before he was seen')
  assert.ok(early.fell(), 'so the heap lies there')

  const seen = begin()
  seen.show('wait')
  seen.draw(1000)
  assert.equal(seen.news.old.size, 0, 'it still rises')
  seen.draw(4000)
  assert.deepEqual([...seen.news.old], ['x'])
  assert.ok(!ashFirst({ remains: () => assert.fail('once') }, ['x'], seen.news))

  const later = begin()
  later.show('fail', 600)
  later.draw(3000)
  later.show('wait')
  later.draw(3000)
  assert.deepEqual([...later.news.old], ['x'], 'a question that comes when the heap is there already')
  assert.ok(!later.fell())

  const work = begin()
  work.show('fail', 600)
  work.draw(500)
  work.show('wait')
  work.show('work')
  work.draw(3000)
  assert.equal(work.news.old.size, 0, 'flicked away for something else')
  assert.ok(!ashFirst({ remains: () => assert.fail('nothing to tell') }, [], work.news))
})

test('an end holds for a moment before it counts, and a new turn within it was no end', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const out = await build({ entryPoints: ['plugins/ui/client/held.js'], bundle: true, format: 'esm', write: false, plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /^react$/ }, ({ path }) => ({ path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'module.exports = globalThis.__held' }))
  } }] })
  let slots = [], n = 0, runs = [], again = false
  globalThis.__held = { useRef: value => slots[n++] ??= { current: value }, useState: () => { n++; return [0, () => { again = true }] },
    useEffect(run, deps) { const i = n++, was = slots[i]; if (!was || deps.some((d, k) => d !== was.deps[k])) { runs.push(() => { was?.stop?.(); slots[i] = { deps, stop: run() } }) } } }
  const { useHeld } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
  const show = (state, at, key = 'a') => { n = 0; runs = []; again = false; const says = useHeld({ state, at }, key); for (const run of runs) run(); return says.state }
  const after = ms => { again = false; t.mock.timers.tick(ms); return again }
  show('work')
  assert.equal(show('done', 1), 'work')
  assert.equal(after(50), false)
  assert.equal(show('work'), 'work')
  assert.equal(after(1000), false, 'the turn went on')
  assert.equal(show('done', 2), 'work')
  assert.equal(after(300), true)
  assert.equal(show('done', 2), 'done')
  show('work')
  assert.equal(show('wait'), 'wait', 'a question does not wait')
  show('work')
  assert.equal(show(undefined), undefined)
  assert.equal(show('done', 3), 'work', 'what is not known for a moment is no state')
  assert.equal(show('done', 4, 'b'), 'done', 'another session is another matter')
})

test('a failure beside a question is played once: whatever comes after it, wherever one has been, and when somebody looks', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 })
  const out = await build({ entryPoints: ['plugins/ui/client/held.js'], bundle: true, format: 'esm', write: false, plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /^react$/ }, ({ path }) => ({ path, namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'module.exports = globalThis.__broke' }))
  } }] })
  let was, looks
  globalThis.__broke = { useEffect(run, deps) { if (!was || deps.some((one, i) => one !== was.deps[i])) { was?.stop?.(); was = { deps, stop: run() } } } }
  const before = globalThis.document
  globalThis.document = { hidden: false, addEventListener: (_, fn) => { looks = fn }, removeEventListener: () => { looks = undefined } }
  t.after(() => { globalThis.document = before })
  const { useBroke } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
  let plays = 0, news, can = true
  const show = (state, broke, ms = 300) => { useBroke(state, broke, news, () => { if (can) plays++; return can }); t.mock.timers.tick(ms); return plays }
  const leave = () => { was?.stop?.(); was = undefined }, anew = () => { leave(); plays = 0; can = true; news = { shown: 0, played: [] } }

  anew()
  assert.equal(show('fail', 10), 0, 'shown already, by itself')
  assert.equal(show('wait', 10, 9000), 0, 'and not again when a question comes after it')
  assert.equal(show('wait', 20, 299), 0)
  assert.equal(show('wait', 20, 1), 1)
  assert.deepEqual(news.played, [[10, 20]])
  assert.equal(show('wait', undefined), 1, 'looked at')
  show('cold', undefined)
  assert.equal(show('wait', 20, 9000), 1, 'marked as unread again')
  leave()
  assert.equal(show('wait', 20, 9000), 1, 'back from another page')

  anew()
  show('wait', 10, 200)
  assert.equal(show('cold', undefined, 9000), 0, 'answered and read before it came to it')
  show('work', 30)
  assert.equal(show('wait', 30, 9000), 0, 'beside one at work the list has told it')
  show(undefined, 40, 9000)
  assert.equal(show('wait', 40), 1, 'it failed while one was in another session')
  can = false
  assert.equal(show('wait', 50, 6900), 1, 'he is still at the former')
  assert.equal(news.shown, 40, 'and it is not taken for shown')
  can = true
  assert.equal(show('wait', 50), 2)
  can = undefined
  show('wait', 60)
  assert.deepEqual([news.shown, news.played.length], [60, 2], 'where he never falls it is told, but not played, and not tried again')

  anew()
  document.hidden = true
  assert.equal(show('wait', 10, 60000), 0, 'nobody looks')
  document.hidden = false
  looks()
  assert.equal(show('wait', 10), 1)
  for (let n = 0; n < 2; n++) { document.hidden = true; looks(); document.hidden = false; looks(); assert.equal(show('wait', 10, 9000), 1, 'nor again for each look at the page') }

  anew()
  document.hidden = true
  show('fail', 10, 9000)
  assert.equal(news.shown, 0, 'by itself it is not shown either while nobody looks')
  document.hidden = false
  looks()
  assert.equal(news.shown, 10)
})

test('a failure he has fallen apart for beside a question does not make him do so again', () => {
  const byId = { a: { updatedAt: 1 }, b: { updatedAt: 2 }, c: { updatedAt: 3 } }, bad = { completionFailed: true, completionUnread: true }
  const says = (status, played) => coalOf({ sessions: { ids: Object.keys(byId), byId }, status: new Map(Object.entries(status)), spaces: { archivedSessionIds: [] } }, new Map([['a', 10], ['b', 20]]), { played: played ? [[0, played]] : [], old: new Set() })
  assert.deepEqual(says({ a: bad }, 0), { state: 'fail', at: 10 })
  assert.deepEqual(says({ a: bad }, 10), { state: 'cold' })
  assert.deepEqual(says({ a: bad, b: { completionUnread: true } }, 10), { state: 'done', at: 20 })
  assert.deepEqual(says({ a: bad, b: bad }, 10), { state: 'fail', at: 20 }, 'a newer one counts')
  assert.deepEqual(coalOf({ sessions: { ids: ['a', 'b'], byId }, status: new Map([['a', bad], ['b', bad]]), spaces: { archivedSessionIds: [] } }, new Map([['a', 10], ['b', 20]]), { played: [[10, 20]], old: new Set() }), { state: 'fail', at: 10 }, 'one he did not fall apart for')
  assert.deepEqual(coalOf({ sessions: { ids: ['a', 'c'], byId }, status: new Map([['a', bad], ['c', bad]]), spaces: { archivedSessionIds: [] } }, new Map([['a', 10]]), { played: [], old: new Set(['a', 'c']) }), { state: 'fail', at: 10 }, 'his ash told only of those from before')
  assert.deepEqual(coalOf({ sessions: { ids: ['c'], byId }, status: new Map([['c', bad]]), spaces: { archivedSessionIds: [] } }, new Map(), { played: [], old: new Set(['c']) }), { state: 'cold' })
  assert.equal(coalOf({ sessions: { ids: ['c'], byId }, status: new Map([['c', bad]]), spaces: { archivedSessionIds: [] } }, new Map(), { played: [], old: new Set(['b']) }).state, 'fail', 'one his ash did not tell of')
  assert.deepEqual(says({ c: bad }, 10), { state: 'fail', at: 3 }, 'one from before the page was opened, too')
})

test('a subagent that waits has the name of its session and opens itself', () => {
  const rows = { boss: [{}, { running: true }], helper: [{ origin: 'subagent', parentId: 'boss' }, { pendingInteraction: asks }], lost: [{ origin: 'subagent', parentId: 'nobody' }, { completionUnread: true }] }
  const { waits, since } = desk(rows)
  assert.deepEqual(waits.map(row => [row.id, row.name]), [['helper', 'boss']])
  assert.deepEqual(since, [])
  assert.deepEqual(desk(rows, { archived: ['boss'] }).waits, [])
  assert.equal(desk({ a: [{ origin: 'subagent', parentId: 'b' }, { pendingInteraction: asks }], b: [{ origin: 'side', parentId: 'a' }, {}] }).waits.length, 1, 'a circle ends')
})

test('an approval says its tool and the agent\'s reason, a plan nothing of its own', () => {
  const says = pending => desk({ one: [{}, { pendingInteraction: { key: 'k', ...pending } }] }).waits[0].text
  assert.equal(says({ kind: 'approval', toolName: 'bash', reason: 'escalate sandbox to danger-full-access: It needs the network.', displayReason: { en: 'Allow this: It needs the network.' } }), 'Bash: It needs the network.')
  assert.equal(says({ kind: 'approval', toolName: 'bash', reason: 'escalate sandbox to workspace-write on box in /srv: Build there.' }), 'Bash: Build there.')
  assert.equal(says({ kind: 'approval', toolName: 'write', displayReason: { en: 'Outside the workspace' } }), 'Write: Outside the workspace')
  assert.equal(says({ kind: 'approval', toolName: 'bash' }), 'Bash')
  assert.equal(says({ kind: 'question', questions: [{ question: 'raw', intent: { kind: 'approval', display: { question: { en: 'Allow the browser?' } } } }] }), 'Allow the browser?')
  assert.equal(says({ kind: 'plan-review', questions: asks.questions }), undefined)
  assert.equal(says({ kind: 'question', questions: [...asks.questions, ...asks.questions] }), 'Which store? (+1)')
})

test('one press answers a simple question only, with what dsh\'s card would send', () => {
  assert.deepEqual(quick(question(['Redis (Recommended)', 'Postgres'])), { id: 'one', options: [{ label: 'Redis', value: 'Redis' }, { label: 'Postgres', value: 'Postgres' }] })
  assert.equal(quick(question(['Redis (Recommended)', 'Redis'])).options[0].value, 'Redis (Recommended)', 'another one is called that')
  assert.equal(quick({ ...asks, questions: [{ id: 'x', question: 'Which?', options: [{ label: 'A', description: 'First' }, { label: 'B' }] }] }).options[0].about, 'First')
  for (const [why, pending] of Object.entries({
    'several answers': question(['A', 'B'], { multiSelect: true }), 'more to read': question(['A', 'B'], { detail: 'A long text' }), 'two questions': { ...asks, questions: [...asks.questions, ...asks.questions] },
    'one option': question(['A']), 'four options': question(['A', 'B', 'C', 'D']), 'free text': question([]), 'a long label': question(['A label of twenty-five let', 'B']),
    'long together': question(['Seventeen letters', 'Seventeen letterz', 'Seventeen lettery']), plan: { ...asks, kind: 'plan-review' }, 'a permission': question(['Allow', 'Deny'], { intent: { kind: 'approval', approve: 'Allow', reject: 'Deny' } }), 'a long question': question(['A', 'B'], { question: 'x'.repeat(201) }), approval: { kind: 'approval' }, 'answered before': { ...asks, review: [] },
  })) assert.equal(quick(pending), undefined, why)
})

test('next: change requests that need somebody, once each, then the tasks of a day', () => {
  const bound = (...urls) => ({ projectionValues: { forgeChangeRequests: urls.map(url => ({ url, dismissed: false })) } })
  const state = rest => ({ state: 'open', draft: false, checksRollup: 'success', reviewDecision: 'none', mergeability: 'mergeable', title: 'T', number: 7, ...rest })
  const requests = { red: state({ title: 'Red', checksRollup: 'failure', mergeability: 'conflicting' }), clash: state({ title: 'Clash', mergeability: 'conflicting' }), asked: state({ title: 'Asked', reviewDecision: 'changes-requested' }),
    fine: state(), draft: state({ draft: true, checksRollup: 'failure' }), merged: state({ state: 'merged', checksRollup: 'failure' }) }
  const task = (title, hours, rest) => ({ id: title, title, status: 'active', scheduledAt: new Date(NOW + hours * HOUR).toISOString(), ...rest })
  const { next } = desk({
    first: [{ ...bound('red', 'clash', 'fine', 'draft', 'merged', 'unknown'), updatedAt: NOW - 3 * HOUR }, {}], second: [bound('red'), {}], third: [{ ...bound('asked'), updatedAt: NOW - 4 * HOUR }, {}],
    works: [bound('clash'), { running: true }], hidden: [{ projectionValues: { forgeChangeRequests: [{ url: 'asked', dismissed: true }] } }, {}],
  }, { requests, tasks: [task('late', 23), task('soon', 1), task('tomorrow', 25), task('paused', 2, { status: 'paused' }), task('held', 0.5, { deliveryFloorEndsAt: new Date(NOW + 2 * HOUR).toISOString() })] })
  assert.deepEqual(next.map(row => [row.name, row.why ?? 'task', row.id]), [['Red', 'checks', 'second'], ['Clash', 'conflict', 'first'], ['Asked', 'changes', 'third'], ['soon', 'task', undefined], ['held', 'task', undefined], ['late', 'task', undefined]])
})

test('a request a coordinator has from its threads is the thread\'s: it opens the thread, and rests while that works (0159 row 5)', () => {
  const bound = (...urls) => ({ projectionValues: { forgeChangeRequests: urls.map(url => ({ url, dismissed: false })) } })
  const state = title => ({ state: 'open', draft: false, checksRollup: 'failure', title, number: 1 }), seen = 'https://github.com/O/r/pull/1'
  const next = (its, rest) => desk({ hub: [{ ...bound(seen, 'own'), updatedAt: NOW }, {}], thread: [bound('https://github.com/o/r/pull/1/'), its] },
    { requests: { [seen]: state('Shared'), 'https://github.com/o/r/pull/1/': state('Shared'), own: state('Own') }, ownerOf: id => 'hub', ...rest }).next.map(row => [row.name, row.id])
  assert.deepEqual(next({}), [['Own', 'hub'], ['Shared', 'thread']])
  assert.deepEqual(next({ running: true }), [['Own', 'hub']])
  assert.deepEqual(next({}, { archived: ['thread'] }), [['Shared', 'hub'], ['Own', 'hub']], 'the thread is gone from the page')
  let tell
  const source = ownerSource(), named = new Map(), stop = source.from({ ownerOf: id => named.get(id), subscribe: run => { tell = run; return () => { tell = undefined } } })
  const was = source.face.getSnapshot()
  named.set('thread', 'hub'); tell()
  assert.notEqual(source.face.getSnapshot(), was, 'the start screen looks again')
  assert.equal(source.face.getSnapshot()('thread'), 'hub')
  stop()
  assert.deepEqual([source.face.getSnapshot()('thread'), tell], [undefined, undefined])
})

test('the tasks are read while somebody looks, and the newest answer counts', async () => {
  const source = taskSource(), answers = [], changed = new Set()
  const list = () => new Promise((resolve, reject) => { answers.push({ resolve, reject }) })
  const stop = source.open(list, run => { changed.add(run); return () => changed.delete(run) })
  assert.equal(answers.length, 0, 'nobody looks')
  let said = 0
  const leave = source.face.subscribe(() => { said++ })
  for (const run of changed) run()
  assert.equal(answers.length, 2)
  answers[1].resolve({ ok: true, value: ['new'] }); await new Promise(setImmediate)
  answers[0].resolve({ ok: true, value: ['old'] }); await new Promise(setImmediate)
  assert.deepEqual([source.face.getSnapshot(), said], [{ items: ['new'], ready: true }, 1])
  for (const run of changed) run()
  answers[2].reject(new Error('gone')); await new Promise(setImmediate)
  assert.deepEqual(source.face.getSnapshot().items, ['new'], 'a failed read leaves what was there')
  leave()
  for (const run of changed) run()
  assert.equal(answers.length, 3)
  stop()
  assert.deepEqual([source.face.getSnapshot(), changed.size], [{ items: [], ready: false }, 0])
})

test('the change request states come from the sidebar\'s own icons, also when those come later', () => {
  let entries = [], hear, own = 0
  const slots = { entries: name => name === 'sidebar.session.row.trailing' ? entries : [], subscribe: (_, run) => { hear = run; return () => { hear = undefined } } }
  const face = requestSource(slots), states = { getSnapshot: () => ({ state: new Map([['u', 1]]) }), subscribe: () => { own++; return () => { own-- } } }
  const leave = face.subscribe(() => {})
  assert.equal(face.getSnapshot().size, 0)
  entries = [{ options: { id: 'other' } }, { options: { id: 'forge-panel.row' }, inject: () => ({ hooks: { states } }) }]
  hear(); hear()
  assert.deepEqual([face.getSnapshot().get('u'), own], [1, 1])
  leave()
  assert.deepEqual([hear, own], [undefined, 0])
})

test('a press counts only in a list that stands still, and what was answered keeps its place', async () => {
  let clock = 0, sent = [], settle
  const row = (key, id = key) => ({ key, id, quick: { id: 'q' }, pending: { answer: body => { sent.push([key, body.answers[0].selected[0]]); return new Promise((yes, no) => { settle = { yes, no } }) } } })
  const show = waits => { let out; do { dirty = false; at = 0; effects = []; out = useAsked(waits, () => clock); for (const run of effects) run() } while (dirty); return out }
  const keys = out => out.rows.map(one => one.key), redis = { value: 'Redis', label: 'Redis' }, turn = () => new Promise(setImmediate)
  cells = []
  const [a, b, c, a2] = [row('a'), row('b'), row('c'), row('a2', 'a')]
  let desk = show([a, b])
  assert.equal(desk.answer(a, redis), false, 'the list has just come')
  clock = 1000
  assert.equal(desk.answer(a, redis), true)
  assert.equal(desk.answer(b, redis), false, 'the second press of a double click')
  desk = show([b])
  assert.deepEqual([keys(desk), desk.mine.a.state], [['a', 'b'], 'sending'], 'gone before the answer is confirmed')
  settle.yes(); await turn()
  clock = 3000; desk = show([a2, b, c])
  assert.deepEqual(keys(desk), ['a', 'b', 'a2', 'c'], 'the next question of the same session comes after the others')
  assert.equal(desk.mine.a.state, 'sent')
  assert.equal(desk.steady(), false, 'new rows came'); clock = 3400
  assert.equal(desk.steady(), false, 'a held key does not wait it out'); clock = 3800; assert.equal(desk.steady(), false); clock = 4400
  assert.equal(desk.steady(), true)
  desk = show([a, b, a2, c])
  assert.deepEqual([keys(desk), desk.mine.a], [['a', 'b', 'a2', 'c'], undefined], 'it waits again: not answered after all')
  assert.equal(desk.answer(b, redis), true); settle.no(new Error('gone')); await turn()
  desk = show([a, a2, c])
  assert.deepEqual([keys(desk), desk.mine.b.state], [['a', 'b', 'a2', 'c'], 'lost'], 'an answer that was not taken stays to say so')
  assert.deepEqual(sent, [['a', 'Redis'], ['b', 'Redis']])
})

test('the field\'s place belongs to the main start screen alone, and is given up under a keyboard', () => {
  const copy = readFileSync('plugins/ui/forks/dsh-client-ui-conversation/lib/client.js', 'utf8')
  const rules = [...copy.matchAll(/html\[data-hui-desk\][^{}]*\{/g)].map(([rule]) => rule)
  assert.ok(rules.length >= 4)
  for (const rule of rules) assert.match(rule, /\[data-phase=\\?["']?hero|\[data-conversation-variant=\\?["']?main/, rule)
  assert.ok(rules.some(rule => rule.includes(':not([data-hui-keyboard])')))
  assert.match(readFileSync('plugins/ui/lib/client.js', 'utf8'), /data-hui-lists/)
})

test('a row ends in how the session stands, and one that works again is not a failure', () => {
  const t = key => key, end = (failed, busy) => standing({ failed }, busy, '5 min ago', t)
  assert.deepEqual([end(false, false), end(false, true), end(true, false), end(true, true)], [{ end: '5 min ago' }, { end: 'busy' }, { end: 'failed', bad: true }, { end: 'busy' }])
})

test('every language has every word, and the conversation copy has the place', () => {
  const text = readFileSync('plugins/ui/client/desk.jsx', 'utf8'), words = Function(`return ${/deskTexts = (\{[\s\S]*?\n\})/.exec(text)[1]}`)()
  assert.deepEqual(Object.keys(words).sort(), ['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh'])
  for (const [lang, own] of Object.entries(words)) {
    assert.deepEqual(Object.keys(own), Object.keys(words.en), lang)
    assert.ok(own.in.includes('{t}') && own.more.includes('{n}'), lang)
  }
  for (const [, key] of text.matchAll(/\bt\('(\w+)'/g)) assert.ok(key in words.en, key)
  assert.match(readFileSync('plugins/ui/patches/dsh-client-ui-conversation.patch', 'utf8'), /'conversation\.hero\.desk': \{ kind: 'single', scope: 'root' \}/)
})
