// Spec 0006: child sessions nested one level under their listed parent.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-workspace/src/client/families.ts'],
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
    entryPoints: ['plugins/ui/.forks/dsh-client-ui-workspace/src/client/tree.ts'], nodePaths: [join(dshRoot, 'node_modules')],
    bundle: true, format: 'esm', write: false, platform: 'node',
  })
  return import(`data:text/javascript;base64,${Buffer.from(tree.outputFiles[0].text).toString('base64')}`)
}

const ownersModule = async () => {
  const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-workspace/src/client/session-owners.ts'], bundle: true, format: 'esm', write: false })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}

test('the sidebar nests a session under the owner another plugin names, else under dsh\'s parent (spec 0038)', async () => {
  const { deriveGroups } = await treeModule()
  const { createSessionOwners } = await ownersModule()
  const session = (id, parentId) => ({ id, parentId, blank: false, title: id, updatedAt: 0, retainedBy: {} })
  // c1, the archived coordinator, made t1 and t2; the owner started t3 from a panel; r is a rewind of t1.
  const all = [session('c2'), session('c1'), session('t1', 'c1'), session('t2', 'c1'), session('t3'), session('r', 't1')]
  const list = { projectionsBySession: {}, ids: all.map(s => s.id), byId: Object.fromEntries(all.map(s => [s.id, s])) }
  const workspaces = [{ workspaceId: 'w', path: '/w', title: 'w', createdAt: 0, sessionIds: list.ids }]
  const state = { pinnedSessionIds: [], archivedSessionIds: ['c1'], archivedFilter: 'default' }
  const tree = huiOwners => deriveGroups(list, workspaces, state, new Map(), { expandedGroups: ['w'], ungroupedOrder: [], ...(huiOwners && { huiOwners }) })[0].sessions
  const shape = rows => rows.map(row => (row.huiChild ? '>' : '') + row.id).join(' ')
  const owners = createSessionOwners()
  assert.equal(shape(tree()), 'c2 t1 >r t2 t3')
  assert.deepEqual(tree(owners.getSnapshot()), tree(), 'a service without a source changes nothing')
  const dispose = owners.set('one', { t1: 'c2', t2: 'c2', t3: 'c2' })
  assert.equal(shape(tree(owners.getSnapshot())), 'c2 >t1 >t2 >t3 >r', 'a rewind of an owned session goes along, one level deep')
  dispose()
  assert.deepEqual(tree(owners.getSnapshot()), tree())
  // A chat, t3, started the coordinator: dsh's parent would take the whole family there.
  list.byId.c2 = session('c2', 't3')
  owners.set('one', { t1: 'c2', t2: 'c2' })
  assert.equal(shape(tree(owners.getSnapshot())), 't3 >c2 >t1 >t2 >r')
  owners.set('one', { c2: 'c2', t1: 'c2', t2: 'c2' })
  assert.equal(shape(tree(owners.getSnapshot())), 'c2 >t1 >t2 >r t3', 'its own owner: at the top level, and its threads with it')
  list.byId.c2 = session('c2')
  owners.set('one', { t3: 'not listed' })
  assert.deepEqual(tree(owners.getSnapshot()), tree(), 'an owner outside the group nests nothing')
})

test('the source that was set first keeps a session; a change gives one new snapshot (spec 0038)', async (t) => {
  const { createSessionOwners } = await ownersModule()
  const owners = createSessionOwners()
  let calls = 0
  const error = console.error
  console.error = () => {}
  t.after(() => { console.error = error })
  owners.subscribe(() => { throw new Error('a broken plugin') })
  const unsubscribe = owners.subscribe(() => { calls += 1 })
  const map = { t1: 'a', t2: 'a' }
  const disposeOne = owners.set('one', map)
  const disposeTwo = owners.set('two', { t1: 'b', t3: 'b' })
  assert.deepEqual(['t1', 't2', 't3', 'x'].map(owners.ownerOf), ['a', 'a', 'b', undefined])
  owners.set('one', { t1: 'c' })
  assert.deepEqual(['t1', 't2'].map(owners.ownerOf), ['c', undefined], 'a set replaces the whole map and keeps the source\'s place')
  assert.equal(calls, 3)
  const seen = owners.getSnapshot()
  owners.set('one', { t1: 'c' })
  owners.set('two', { t1: 'z', t3: 'b' })
  assert.equal(owners.getSnapshot(), seen, 'nobody changed owner: the same snapshot')
  assert.equal(calls, 3)
  owners.set('one', { t1: undefined })
  assert.equal(owners.ownerOf('t1'), 'z', 'an entry without an owner counts as absent')
  owners.set('one', {})
  owners.set('one', { t1: 'c' })
  assert.equal(owners.ownerOf('t1'), 'c', 'an empty map did not give the place up')
  map.t2 = 'changed later'
  disposeOne()
  disposeOne()
  assert.deepEqual(['t1', 't2'].map(owners.ownerOf), ['z', undefined], 'the first dispose clears what was set since')
  owners.set('one', { t1: 'c', t4: 'c' })()
  owners.set('one', { t1: 'c', t4: 'c' })
  assert.deepEqual(['t1', 't4'].map(owners.ownerOf), ['z', 'c'], 'a dispose gives the place up')
  const before = calls
  unsubscribe()
  disposeTwo()
  assert.equal(owners.ownerOf('t1'), 'c')
  assert.equal(calls, before)
})

test('a session card names every live status, and its age once it has settled', async () => {
  const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-workspace/src/client/rows/hover-status.ts'], bundle: true, format: 'esm', write: false })
  const { hoverStatusText } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
  const s = (state, label) => ({ state, label })
  assert.equal(hoverStatusText([s('idle', 'Idle')], '3h ago'), 'Idle · 3h ago')
  assert.equal(hoverStatusText([s('error', 'Run failed')], '3h ago'), 'Run failed · 3h ago')
  assert.equal(hoverStatusText([s('ongoing', 'Running'), s('ongoing', '2 subagents running')], 'now'), 'Running · 2 subagents running')
  assert.equal(hoverStatusText([s('warning', 'Waiting for answer'), s('done', 'Unread')], '3h ago'), 'Waiting for answer · Unread')
  assert.equal(hoverStatusText([s('idle', 'Idle')], undefined), 'Idle', 'a blank session has no age')
})

test('the context bar says how full, of how much, and how fast, as far as each is known', async () => {
  const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-conversation/src/client/skeleton/session-glance.ts'], bundle: true, format: 'esm', write: false })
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

test('a folded parent has the requests of its nested sessions, an unfolded one has not (spec 0042 row 26)', async () => {
  const { deriveGroups } = await treeModule()
  const session = (id, parentId, requests) => ({ id, parentId, blank: false, title: id, updatedAt: 0, retainedBy: {}, projectionValues: { forgeChangeRequests: requests } })
  const all = [session('p'), session('a', 'p', [{ url: 'u' }]), session('b', 'p'), session('c', 'p', [{ url: 'v' }]), session('gone', 'p', [{ url: 'w' }]), session('q'), session('d', 'q')]
  const list = { projectionsBySession: {}, ids: all.map(s => s.id), byId: Object.fromEntries(all.map(s => [s.id, s])) }
  const rows = huiFolded => deriveGroups(list, [{ workspaceId: 'w', path: '/w', title: 'w', createdAt: 0, sessionIds: list.ids }], { pinnedSessionIds: [], archivedSessionIds: ['gone'], archivedFilter: 'show' }, new Map(), { expandedGroups: ['w'], ungroupedOrder: [], huiFolded })[0].sessions
  const family = (folded, id) => rows(folded).find(row => row.id === id).huiFamily
  assert.deepEqual(family(['p', 'q'], 'p').requests, ['a', 'c'], 'not the archived one')
  assert.equal('requests' in family(['p', 'q'], 'q'), false)
  assert.equal('requests' in family([], 'p'), false, 'their own rows show them')
})

test('a request the parent is linked to as well does not show twice on its row (spec 0042 row 26)', async () => {
  const { deriveGroups } = await treeModule()
  const session = (id, parentId, ...requests) => ({ id, parentId, blank: false, title: id, updatedAt: 0, retainedBy: {}, projectionValues: { forgeChangeRequests: requests } })
  const u = { url: 'u' }, v = { url: 'v' }, gone = { url: 'u', dismissed: true }
  const rolled = (parent, ...kids) => {
    const all = [session('p', undefined, ...parent), ...kids.map((requests, i) => session(`k${i}`, 'p', ...requests))]
    const list = { projectionsBySession: {}, ids: all.map(s => s.id), byId: Object.fromEntries(all.map(s => [s.id, s])) }
    return deriveGroups(list, [{ workspaceId: 'w', path: '/w', title: 'w', createdAt: 0, sessionIds: list.ids }], { pinnedSessionIds: [], archivedSessionIds: [], archivedFilter: 'show' }, new Map(), { expandedGroups: ['w'], ungroupedOrder: [], huiFolded: ['p'] })[0].sessions[0].huiFamily.requests
  }
  assert.equal(rolled([u], [u]), undefined, 'the same one')
  assert.equal(rolled([{ url: 'https://github.com/Owner/repo/pull/5' }], [{ url: 'http://github.com/owner/repo/pull/5/?w=1#files' }]), undefined, 'as dsh compares them')
  assert.deepEqual(rolled([u], [u], [v]), ['k1'])
  assert.deepEqual(rolled([u], [u, v]), ['k0'], 'one more of its own')
  assert.deepEqual(rolled([], [u]), ['k0'])
  assert.deepEqual(rolled([gone], [u]), ['k0'], 'taken off the parent')
  assert.equal(rolled([u], [gone]), undefined)
})

test('a request a thread has as well is the thread\'s, not its coordinator\'s (spec 0159 row 4)', async () => {
  const { deriveGroups, deriveFlat } = await treeModule()
  const session = (id, ...urls) => ({ id, blank: false, title: id, updatedAt: 0, retainedBy: {}, projectionValues: { forgeChangeRequests: urls.map(url => ({ url })) } })
  const hub = (mine, huiFolded, owners = [['hub', 'hub'], ['t1', 'hub'], ['t2', 'hub']]) => {
    const all = [session('hub', ...mine), session('t1', 'u'), session('t2', 'v')]
    const list = { projectionsBySession: {}, ids: all.map(s => s.id), byId: Object.fromEntries(all.map(s => [s.id, s])) }
    const [group] = deriveGroups(list, [{ workspaceId: 'w', path: '/w', title: 'w', createdAt: 0, sessionIds: list.ids }], { pinnedSessionIds: [], archivedSessionIds: [], archivedFilter: 'default' }, new Map(), { expandedGroups: ['w'], ungroupedOrder: [], huiFolded, huiOwners: new Map(owners) })
    const row = group.sessions.find(one => one.id === 'hub')
    return [row.huiRequest === true, row.huiFamily?.requests]
  }
  assert.deepEqual(hub(['u', 'v'], []), [false, undefined], 'its threads\' rows have them')
  assert.deepEqual(hub(['u', 'v'], ['hub']), [false, ['t1', 't2']], 'folded, the toggle has')
  assert.deepEqual(hub(['u', 'v', 'mine'], []), [true, undefined], 'one of its own')
  assert.deepEqual(hub(['u'], [], []), [true, undefined], 'without owners it stands alone')
  const flat = (...mine) => {
    const all = [session('hub', ...mine), session('t1', 'u')], list = { projectionsBySession: {}, ids: ['hub', 't1'], byId: Object.fromEntries(all.map(s => [s.id, s])) }
    return deriveFlat(list, list.ids, { pinnedSessionIds: [], archivedSessionIds: [], archivedFilter: 'default' }, new Map(), new Map([['hub', 'hub'], ['t1', 'hub']])).map(row => row.huiRequest === true)
  }
  assert.deepEqual([flat('u'), flat('u', 'mine')], [[false, true], [true, true]], 'in one list as well')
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
