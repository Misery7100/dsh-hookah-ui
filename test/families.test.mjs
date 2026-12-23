// Spec 0006: child sessions nested one level under their listed parent.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['.forks/dsh-client-ui-workspace/src/client/families.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { nestFamilies, familyRoll, nextFolded } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const row = id => ({ id, blank: false })
const nest = (order, parents, archived = []) => nestFamilies(order.map(row), id => parents[id], new Set(archived))
  .map(({ member, children }) => [member.id, ...children.map(c => c.id)].join('>'))

test('forks nest one level under the top listed ancestor, at the first member\'s place', () => {
  // r2 forks r1, which forks root; x's parent is a subagent (not listed) whose parent is root.
  const parents = { r1: 'root', r2: 'r1', x: 'sub', sub: 'root' }
  assert.deepEqual(nest(['r2', 'other', 'root', 'r1', 'x'], parents), ['root>r2>r1>x', 'other'])
})

test('a parent outside the group, archived, or blank takes no children', () => {
  assert.deepEqual(nest(['a', 'b'], { a: 'elsewhere' }), ['a', 'b'])
  assert.deepEqual(nest(['a', 'p'], { a: 'p' }, ['p']), ['a', 'p'])
  // c's parent p is archived (shown by the 'show' filter); p nests under g, c goes top level.
  assert.deepEqual(nest(['c', 'p', 'g'], { c: 'p', p: 'g' }, ['p']), ['c', 'g>p'])
  const blank = nestFamilies([{ id: 'n', blank: true }, row('a')], id => ({ a: 'n' })[id], new Set())
  assert.deepEqual(blank.map(f => f.children.length), [0, 0])
})

test('a parent cycle ends the walk', () => {
  assert.deepEqual(nest(['a', 'b'], { a: 'b', b: 'a' }), ['a', 'b'])
})

test('folded rollup: waiting, then failed, then unread, then running; archived children ignored', () => {
  const kid = over => ({ failed: false, completed: false, running: false, archived: false, ...over })
  assert.equal(familyRoll([kid({ running: true }), kid({ completed: true }), kid({ completed: true, failed: true }), kid({ pendingInteraction: 'question' })]), 'warning')
  assert.equal(familyRoll([kid({ running: true }), kid({ completed: true }), kid({ completed: true, failed: true })]), 'error')
  assert.equal(familyRoll([kid({ running: true }), kid({ completed: true })]), 'done')
  assert.equal(familyRoll([kid({ running: true })]), 'ongoing')
  assert.equal(familyRoll([kid({ runningSubagentCount: 2 })]), 'ongoing')
  assert.equal(familyRoll([kid({}), kid({ archived: true, pendingInteraction: 'approval' })]), undefined)
})

test('a toggle press flips the fold; from an open child it always folds (spec 0010 row 3)', () => {
  assert.deepEqual(nextFolded([], 'p'), ['p'])
  assert.deepEqual(nextFolded(['p', 'q'], 'p'), ['q'])
  assert.deepEqual(nextFolded(['p'], 'p', true), ['p'])
  assert.deepEqual(nextFolded([], 'p', true), ['p'])
  assert.deepEqual(nextFolded(['p'], 'p', false), [])
})

const treeModule = async () => {
  const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
  const tree = await build({
    entryPoints: ['.forks/dsh-client-ui-workspace/src/client/tree.ts'], nodePaths: [join(dshRoot, 'node_modules')],
    bundle: true, format: 'esm', write: false, platform: 'node',
  })
  return import(`data:text/javascript;base64,${Buffer.from(tree.outputFiles[0].text).toString('base64')}`)
}

test('a session card names every live status, and its age once it has settled', async () => {
  const out = await build({ entryPoints: ['.forks/dsh-client-ui-workspace/src/client/rows/hover-status.ts'], bundle: true, format: 'esm', write: false })
  const { hoverStatusText } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
  const s = (state, label) => ({ state, label })
  assert.equal(hoverStatusText([s('idle', 'Idle')], '3h ago'), 'Idle · 3h ago')
  assert.equal(hoverStatusText([s('error', 'Run failed')], '3h ago'), 'Run failed · 3h ago')
  assert.equal(hoverStatusText([s('ongoing', 'Running'), s('ongoing', '2 subagents running')], 'now'), 'Running · 2 subagents running')
  assert.equal(hoverStatusText([s('warning', 'Waiting for answer'), s('done', 'Unread')], '3h ago'), 'Waiting for answer · Unread')
  assert.equal(hoverStatusText([s('idle', 'Idle')], undefined), 'Idle', 'a blank session has no age')
})

test('the context bar says how full, of how much, and how fast, as far as each is known', async () => {
  const out = await build({ entryPoints: ['.forks/dsh-client-ui-conversation/src/client/skeleton/session-glance.ts'], bundle: true, format: 'esm', write: false })
  const { glance, contextParts } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
  const context = { share: '7% of context used', used: '70.5K', window: '1M' }
  assert.equal(glance(context, { decodeTokens: 3180, decodeMs: 10_000 }), '7% of context used · 70.5K / 1M · 318 tok/s')
  assert.equal(glance(context, { decodeTokens: 94, decodeMs: 10_000 }), '7% of context used · 70.5K / 1M · 9.4 tok/s')
  assert.equal(glance(context, { decodeTokens: 0, decodeMs: 0 }), '7% of context used · 70.5K / 1M')
  // Spec 0035 row 5: the estimates are scaled to the provider's total, and with the free space they fill the window.
  const parts = contextParts({ usedTokens: 100_000, contextWindow: 1_000_000 }, { systemTokens: 10_000, toolsTokens: 30, messageTokens: 39_970 })
  assert.deepEqual(parts.map(part => [part.key, part.tokens, part.share]), [['messageTokens', 79_940, '8.0%'], ['toolsTokens', 60, '<0.1%'], ['systemTokens', 20_000, '2.0%'], ['free', 900_000, '90.0%']])
  assert.equal(parts.reduce((sum, part) => sum + part.tokens, 0), 1_000_000)
  assert.equal(contextParts({ usedTokens: 1_100, contextWindow: 1_000 }, { systemTokens: 1, toolsTokens: 0, messageTokens: 0 }).at(-1).tokens, 0, 'over the window: nothing free')
  assert.deepEqual(contextParts({ usedTokens: 5, contextWindow: 10 }, undefined), [])
  assert.equal(glance(undefined, undefined), 'Session details')
})

test('a row knows a change request dsh\'s forge plugin shows for its session', async () => {
  // Spec 0027 row 1: the row keeps room for the icon only when there is one.
  const { hasRequest } = await treeModule()
  const session = forgeChangeRequests => ({ id: 's', projectionValues: { forgeChangeRequests } })
  assert.equal(hasRequest(session([{ url: 'u' }])), true)
  assert.equal(hasRequest(session([{ url: 'u', dismissed: true }, { url: 'v', dismissed: false }])), true)
  assert.deepEqual([session([{ url: 'u', dismissed: true }]), session([]), session(undefined), { id: 's' }].map(hasRequest), [false, false, false, false])
})

test('a blank session has no row, even while it is open', async () => {
  const { deriveFlat, sessionMemberIds } = await treeModule()
  const session = (id, blank) => ({ id, blank, title: id, updatedAt: 0, retainedBy: blank ? { mainView: 1 } : {} })
  const list = { projectionsBySession: {}, ids: ['n', 'a'], byId: { n: session('n', true), a: session('a', false) } }
  const rows = l => deriveFlat(l, sessionMemberIds(l), { pinnedSessionIds: [], archivedSessionIds: [], archivedFilter: 'default' }, new Map()).map(r => r.id)
  assert.deepEqual(rows(list), ['a'])
  assert.deepEqual(sessionMemberIds(list), ['n', 'a'], 'its slot stays, so it leads once started')
  assert.deepEqual(rows({ ...list, byId: { ...list.byId, n: session('n', false) } }), ['n', 'a'])
})
