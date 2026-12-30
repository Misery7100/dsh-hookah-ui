import { test } from 'node:test'
import assert from 'node:assert/strict'
import { realpathSync } from 'node:fs'
import { apply } from '../host/index.js'
import { openStore } from '../host/store.js'
import { fakeCtx, tmp, wait } from './helpers.js'

const URL = 'https://github.com/o/r/pull/'
/** dsh with sessions that have lists of requests; `lists[id]` is `{ url: dismissed }`, or undefined while dsh does not know. */
function dsh(threads, { lists = {}, archived = [], had, prWaits } = {}) {
  const root = tmp(), said = [], woken = []
  const store = openStore(root)
  store.data.projects.dot = { id: 'dot', name: 'Dot', dirs: [realpathSync(tmp())], preset: '', threadDefaults: { provider: '', model: '' }, coordinatorSessionId: 'hub', createdAt: 0, updatedAt: 0, ...(prWaits && { prWaits }), ...(had && { requests: had }) }
  for (const id of threads) store.data.threads[id] = { projectId: 'dot', branch: id, task: id, createdAt: 0 }
  store.save(); store.close()
  const change = (what, off) => (session, url) => { said.push(`${what} ${session.id} ${url.slice(URL.length)}`); (lists[session.id] ??= {})[url] = off }
  const routes = {}
  const services = {
    webServer: { register: (route) => { routes[route.path] = route; return () => {} } },
    agents: { get: () => undefined, list: () => [] },
    workspaceRegistry: { archivedSessionIds: archived, list: () => [] },
    forge: { changeRequestFromUrl: (url) => url.startsWith(URL) ? { url } : undefined, status: { watch: () => () => {}, latest: () => undefined }, review: {} },
    forgeSession: { track: change('on', false), dismiss: change('off', true) },
    sessionController: {
      projections: async ({ sessionId }) => ({ values: lists[sessionId] === undefined ? {} : { forgeChangeRequests: Object.entries(lists[sessionId]).map(([url, dismissed]) => ({ url, dismissed })) } }),
      resolveAgent: async (id) => { woken.push(id); return { agent: { id, session: { id } } } },
    },
  }
  const ctx = fakeCtx(services)
  apply(ctx, { root, requestsSoonMs: 5 })
  /** What was attached and taken off since the last look, once all has settled. */
  const look = async () => { await wait(60); return said.splice(0) }
  const event = (id, type = 'tool/result') => ctx.listeners['session/event']({ id }, { type, data: { message: { content: [] } } })
  /** The project as the page gets it. */
  const project = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).json()).projects[0]
  return { project, ctx, lists, archived, services, woken, look, event, archive: async (id) => { archived.push(id); await ctx.listeners['workspace/session-archived']({ sessionId: id }) } }
}

test('the coordinator has the requests of its open threads, sleeping ones too, and nobody is woken for nothing (0159 rows 1, 3)', async () => {
  const b = dsh(['a', 'b', 'gone'], { lists: { hub: {}, a: { [`${URL}1`]: false }, b: { [`${URL}2`]: false, [`${URL}3`]: true, 'https://else.where/4': false }, gone: { [`${URL}9`]: false } }, archived: ['gone'] })
  assert.deepEqual(await b.look(), ['on hub 1', 'on hub 2'])
  assert.deepEqual([...new Set(b.woken)], ['hub'])
  b.woken.length = 0
  await b.event('a'); await b.event('stranger')
  assert.deepEqual([await b.look(), b.woken], [[], []])
  b.lists.a[`${URL}5`] = false
  await b.event('a', 'assistant/message')
  assert.deepEqual(await b.look(), [], 'a word changes no list')
  await b.event('a')
  assert.deepEqual(await b.look(), ['on hub 5'])
  b.ctx.dispose()
})

test('a request goes with its last open thread, and only what Hookah attached goes (0159 row 2)', async () => {
  const b = dsh(['a', 'b'], { lists: { hub: { [`${URL}7`]: false, [`${URL}8`]: true }, a: { [`${URL}1`]: false, [`${URL}7`]: false, [`${URL}8`]: false }, b: { 'https://GitHub.com/O/r/pull/1/': false, [`${URL}1`]: false } } })
  assert.deepEqual(await b.look(), ['on hub 1'], 'not the one it had, nor the one the owner took off it')
  await b.archive('a')
  assert.deepEqual(await b.look(), [], 'the other thread has it')
  b.lists.b[`${URL}1`] = true; delete b.lists.b['https://GitHub.com/O/r/pull/1/']
  await b.event('b')
  assert.deepEqual(await b.look(), ['off hub 1'])
  b.lists.b[`${URL}1`] = false
  await b.event('b')
  assert.deepEqual(await b.look(), ['on hub 1'], 'taken off here, so it comes back')
  b.lists.hub[`${URL}1`] = true
  await b.event('b')
  assert.deepEqual(await b.look(), [], 'taken off by the owner, so it stays off')
  await b.archive('b')
  assert.deepEqual(await b.look(), [])
  assert.equal(b.lists.hub[`${URL}7`], false, 'its own stays')
  b.ctx.dispose()
})

test('a list dsh does not know yet takes nothing off, and a new coordinator gets all of them (0159 rows 2, 3)', async () => {
  const b = dsh(['a'], { lists: { hub: {}, a: { [`${URL}1`]: false } } })
  assert.deepEqual(await b.look(), ['on hub 1'])
  const known = b.lists.a
  delete b.lists.a
  await b.event('a')
  assert.deepEqual(await b.look(), [])
  b.lists.a = known
  b.services.forgeSession.track = () => { throw new Error('no provider') }
  known[`${URL}2`] = false
  await b.event('a')
  assert.deepEqual(await b.look(), [], 'one that fails is tried again')
  b.services.forgeSession.track = (session, url) => { b.lists[session.id][url] = false }
  await b.event('a')
  await b.look()
  assert.deepEqual(Object.keys(b.lists.hub), [`${URL}1`, `${URL}2`])
  b.ctx.dispose()
})

test('a coordinator that took over gets all of them, whatever the one before it had (0159 row 3)', async () => {
  const b = dsh(['a'], { lists: { hub: {}, a: { [`${URL}1`]: false } }, had: { of: 'before', urls: { 'github.com/o/r/pull/1': { url: `${URL}1`, from: ['a'], ours: true } } } })
  assert.deepEqual(await b.look(), ['on hub 1'])
  b.ctx.dispose()
  const same = dsh(['a'], { lists: { hub: {}, a: { [`${URL}1`]: false } }, had: { of: 'hub', urls: { 'github.com/o/r/pull/1': { url: `${URL}1`, from: ['a'], ours: true } } } })
  assert.deepEqual(await same.look(), [], 'after a restart nothing is done twice')
  same.ctx.dispose()
})

test('nothing is lost to a provider that comes late, a read or a removal that fails, or an archive taken back (0159 rows 2, 3)', async () => {
  const lists = { hub: { [`${URL}1`]: false }, a: {} }, urls = { 'github.com/o/r/pull/1': { url: `${URL}1`, from: ['a'], ours: true } }
  const b = dsh(['a'], { lists, had: { of: 'hub', urls } }), read = b.services.forge.changeRequestFromUrl
  b.services.forge.changeRequestFromUrl = () => undefined
  assert.deepEqual(await b.look(), [], 'no provider yet, so dsh leaves it out')
  lists.a[`${URL}1`] = false
  b.services.forge.changeRequestFromUrl = read
  await b.ctx.listeners['forge/providers-changed']()
  assert.deepEqual(await b.look(), [])
  // A read that fails once.
  const { projections } = b.services.sessionController
  lists.a[`${URL}2`] = false
  b.services.sessionController.projections = async () => { throw new Error('busy') }
  await b.event('a'); assert.deepEqual(await b.look(), [])
  b.services.sessionController.projections = projections
  await b.ctx.listeners['agent/created']({ agent: { id: 'hub', session: { id: 'hub' }, ctx: { effect: () => {}, tools: { register: () => () => {}, restrict: () => () => {} } } } })
  assert.deepEqual(await b.look(), ['on hub 2'], 'read again with the project\'s next pass')
  // A removal that fails once.
  const { dismiss } = b.services.forgeSession
  b.services.forgeSession.dismiss = () => { throw new Error('busy') }
  await b.archive('a'); assert.deepEqual(await b.look(), [])
  b.services.forgeSession.dismiss = dismiss
  await b.ctx.listeners['forge/providers-changed']()
  assert.deepEqual(await b.look(), ['off hub 1', 'off hub 2'], 'still known as Hookah\'s')
  await b.ctx.listeners['workspace/session-unarchiving']({ sessionId: 'a' }); b.archived.length = 0
  assert.deepEqual(await b.look(), ['on hub 1', 'on hub 2'])
  b.ctx.dispose()
})

test('a pull request the coordinator follows is shown at its thread, whatever its branch is called, until it closes (0163 row 14)', async () => {
  const wait = (n, branch) => [`${URL}${n}`, { at: 1, told: '', branch }]
  const b = dsh(['hookah/dot-1', 'hookah/dot-2', 'hookah/dot-3', 'hookah/dot-4'], {
    lists: { hub: {}, 'hookah/dot-1': { [`${URL}1`]: false }, 'hookah/dot-2': {}, 'hookah/dot-3': {} },
    prWaits: Object.fromEntries([wait(1, 'feature/one'), wait(2, 'hookah/dot-2'), wait(3, 'someone/else'), ['https://else.where/4', { at: 1, branch: 'hookah/dot-3' }]]),
  })
  b.services.forge.changeRequestFromUrl = (url) => url.startsWith(URL) ? { url, number: Number(url.slice(URL.length)) } : undefined
  b.services.forge.status.latest = ({ number }) => number === 2 ? { snapshot: { state: 'open', checksRollup: 'pending', updatedAt: new Date().toISOString(), reviewDecision: 'approved' } } : undefined
  await b.look()
  const pr = (number, rest = {}) => ({ state: 'open', watched: true, url: `${URL}${number}`, number, ...rest })
  assert.deepEqual(Object.fromEntries((await b.project()).threads.map((t) => [t.branch, t.pr])), { 'hookah/dot-1': pr(1), 'hookah/dot-2': pr(2, { review: 'approved' }), 'hookah/dot-3': undefined, 'hookah/dot-4': undefined })
  b.ctx.dispose()
})

test('the page is told what goes on between turns: the subagents and jobs of a coordinator, and a thread whose subagents work is at work (0163 row 10)', async () => {
  const b = dsh(['a', 'b'])
  b.services.agents.get = (id) => ({ id, status: 'idle', session: { id }, model: { current: () => undefined } })
  b.services.subagents = { capacityOf: ({ id }) => ({ running: { hub: 2, a: 1 }[id] ?? 0 }) }
  // dsh lists jobs of others too.
  b.services.jobs = { list: (id) => [{ owner: 'hub', status: 'running' }, { owner: 'hub', status: 'exited' }, { owner: 'b', status: 'running' }] }
  const { coordinator, threads } = await b.project()
  assert.deepEqual([coordinator.state, coordinator.subagents, coordinator.jobs], ['idle', 2, 1])
  assert.deepEqual(Object.fromEntries(threads.map((t) => [t.branch, t.state])), { a: 'working', b: 'idle' })
  b.services.subagents = undefined; b.services.jobs = undefined
  const { coordinator: now } = await b.project()
  assert.deepEqual([now.subagents, now.jobs], [undefined, undefined])
  b.ctx.dispose()
})
