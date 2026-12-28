// The sidebar's rows of sessions: which there are (spec 0163 row 11), and what a row tells.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { build } from 'esbuild'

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

test('a request a thread has as well is the thread\'s, not its coordinator\'s (spec 0159 row 4)', async () => {
  const { deriveGroups, deriveFlat } = await treeModule()
  const session = (id, ...urls) => ({ id, blank: false, title: id, updatedAt: 0, retainedBy: {}, projectionValues: { forgeChangeRequests: urls.map(url => ({ url })) } })
  const rows = (mine, owners = [['hub', 'hub'], ['t1', 'hub'], ['t2', 'hub']]) => {
    const all = [session('hub', ...mine), session('t1', 'u'), session('t2', 'v')], ids = all.map(s => s.id), state = { pinnedSessionIds: [], archivedSessionIds: [], archivedFilter: 'default' }
    const list = { projectionsBySession: {}, ids, byId: Object.fromEntries(all.map(s => [s.id, s])) }, huiOwners = new Map(owners)
    const [group] = deriveGroups(list, [{ workspaceId: 'w', path: '/w', title: 'w', createdAt: 0, sessionIds: ids }], state, new Map(), { expandedGroups: ['w'], ungroupedOrder: [], huiOwners })
    const flat = deriveFlat(list, ids, state, new Map(), huiOwners), told = list => list.map(row => `${row.id}${row.huiRequest ? '*' : ''}`).join(' ')
    assert.equal(told(flat), told(group.sessions), 'in one list as in groups')
    return told(flat)
  }
  assert.equal(rows(['u', 'v']), 'hub t1* t2*')
  assert.equal(rows(['u', 'v', 'mine']), 'hub* t1* t2*', 'one of its own')
  assert.equal(rows(['u'], []), 'hub* t1* t2*', 'without owners it stands alone')
})

test('Code has no row for a session another plugin named, whoever made it, and none stands under another (spec 0163 row 11)', async () => {
  const { deriveGroups, huiOffered, huiWithout } = await treeModule()
  const session = (id, parentId) => ({ id, parentId, blank: false, title: id, updatedAt: 0, retainedBy: {} })
  const all = [session('chat'), session('hub', 'chat'), session('t1', 'hub'), session('fork', 't1'), session('b', 'chat')]
  const list = { phase: 'ready', projectionsBySession: {}, ids: all.map(s => s.id), byId: Object.fromEntries(all.map(s => [s.id, s])) }
  const [group] = deriveGroups(huiWithout(list, new Map([['hub', 'hub'], ['t1', 'hub'], ['unknown', 'hub']])), [{ workspaceId: 'w', path: '/w', title: 'w', createdAt: 0, sessionIds: list.ids }],
    { pinnedSessionIds: [], archivedSessionIds: [], archivedFilter: 'show' }, new Map(), { expandedGroups: ['w'], ungroupedOrder: [] })
  assert.deepEqual([group.sessions.map(row => row.id), group.sessionCount], [['chat', 'fork', 'b'], 3], 'a fork of a thread is a plain session')
  assert.equal(huiWithout(list, new Map([['unknown', 'hub']])), list, 'nothing hidden: the same list')
  // Nor has a workspace that would stand empty for it: a coordinator's home, or a repository only threads work in.
  const owners = new Map([['hub', 'hub'], ['t1', 'hub']]), rows = (archived, filter, ...all) => huiOffered(all.map(sessionIds => ({ sessionIds })), list, owners, archived, filter).map(({ sessionIds }) => sessionIds.join())
  assert.deepEqual(rows([], undefined, ['hub'], ['t1', 'gone'], ['hub', 'b'], []), ['hub,b', ''], 'one without any session is a workspace like others')
  assert.deepEqual([rows(['b'], undefined, ['hub', 'b']), rows(['b'], 'show', ['hub', 'b'])], [[], ['hub,b']], 'an archived session counts where it is shown')
  list.byId.b = { ...list.byId.b, blank: true, retainedBy: { mainView: 1 } }
  assert.deepEqual(rows([], undefined, ['hub', 'b']), [], 'an unused new session has no row, so it holds none')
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
