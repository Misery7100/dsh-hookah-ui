// A project without a coordinator: the session its page writes to becomes the coordinator with the first message (0163 row 15).
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { apply } from '../host/index.js'
import { fakeCtx, tmp, wait } from './helpers.js'

function host({ project = {}, threads = {}, archivedIds = [] } = {}) {
  const root = tmp(), dir = tmp(), routes = {}, live = new Map(), created = [], pinned = [], archived = [], registered = []
  const store = join(root, 'store.json')
  writeFileSync(store, JSON.stringify({ format: 1, defaults: {}, threads, projects: { dot: { id: 'dot', name: 'Dot', dirs: [dir], preset: '', threadDefaults: { provider: '', model: '' }, ...project } } }))
  const ctx = fakeCtx({
    webServer: { register: (route) => { routes[route.path] = route; return () => {} } },
    tools: {},
    agents: {
      get: (id) => live.get(id), list: () => [...live.values()],
      create: async (options) => {
        await wait(5)
        const agent = {
          id: options.sessionId, status: 'idle', session: { id: options.sessionId }, sent: [], model: { current: () => undefined, select() {} }, followup(message) { this.sent.push(message) },
          ctx: { effect: (fn) => fn(), inject: () => ({ dispose() {} }), tools: { register: (tool) => { registered.push([options.sessionId, tool.name]); return () => {} }, restrict: () => () => {} } },
        }
        live.set(agent.id, agent)
        created.push(options)
        await options.setup?.({}, agent)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
    },
    agentPresets: { resolve: async (id) => ({ id: id ?? 'configured-default' }), mount: async () => {} },
    agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm1' }) },
    sessionPersistence: { stat: async () => undefined },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) }) },
    workspaceRegistry: {
      list: () => [], archivedSessionIds: archivedIds, pinnedSessionIds: pinned, create: async () => ({ attachSession: async () => {} }),
      pinSession: async (id) => { pinned.push(id) }, unpinSession: async () => {}, archiveSession: async (id) => { archived.push(id) },
    },
  })
  apply(ctx, { root })
  const post = async (path, body, kind = 'owner') => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(text) { this.body = JSON.parse(text) } }
    await routes[path].handler(req, res, { principal: { kind } })
    return [res.status, res.body]
  }
  const read = async (path) => (await routes[path].resource(new Request(`http://x${path}`))).json()
  return {
    live, created, pinned, archived, registered, post, routes,
    draft: (body = { projectId: 'dot' }, kind) => post('/hookah/projects/project/draft', body, kind),
    state: async () => (await read('/hookah/projects/state')).projects[0], owners: async () => (await read('/hookah/projects/owners')).owners,
    stored: () => JSON.parse(readFileSync(store, 'utf8')).projects.dot,
    /** One step of a session, with the messages its inbox gave. */
    step: (id, messages, step = 1) => ctx.handlers['agent/pre-step'][0]({ agent: live.get(id), messages, turn: 1, step }, async () => ({ kind: 'enter', messages })),
  }
}
const said = (text) => ({ id: text, role: 'user', content: [{ type: 'text', text }], source: { kind: 'user' } })

test('a draft counts as no coordinator until its first message, which makes it one, its brief before the message', async () => {
  const h = host({ threads: { t1: { projectId: 'dot', branch: 'threads/one', state: 'idle', createdAt: 1, lastStatus: 'question' } } })
  assert.equal(h.routes['/hookah/projects/project/draft'].auth, 'required')
  assert.equal((await h.draft(undefined, 'guest'))[0], 403)
  assert.deepEqual(await h.draft({ projectId: 'nope' }), [400, { error: 'unknown project nope' }])
  // Two windows at once, and again later: one session.
  const [[status, { sessionId }], other] = await Promise.all([h.draft(), h.draft()])
  assert.equal(status, 200)
  assert.deepEqual([other[1].sessionId, (await h.draft())[1].sessionId, h.created.length], [sessionId, sessionId, 1])
  const agent = h.live.get(sessionId), before = await h.state()
  assert.deepEqual([before.coordinator, before.draft, agent.sent, h.pinned], [undefined, sessionId, [], []])
  assert.deepEqual(await h.owners(), { [sessionId]: 'dot', t1: 'dot' }, 'a session of the project, which nobody leads')
  assert.ok(h.registered.some(([id, name]) => id === sessionId && name === 'projects_spawn_thread'), 'its first turn has the tools')

  assert.deepEqual((await h.step(sessionId, [])).messages, [], 'an empty step changes nothing')
  assert.equal((await h.state()).coordinator, undefined)
  const decision = await h.step(sessionId, [said('build it')])
  assert.deepEqual(decision.messages.map((m) => m.source.kind), ['projects-brief', 'user'])
  const brief = decision.messages[0].content[0].text
  assert.match(brief, /^You are the coordinator of the project Dot \(id dot\)/)
  assert.match(brief, /threads\/one \(t1\): has a question/)
  assert.match(brief, /The owner's first message follows\.$/)
  const after = await h.state()
  assert.deepEqual([after.coordinator.sessionId, after.draft, h.pinned], [sessionId, undefined, [sessionId]])
  assert.deepEqual(await h.owners(), { [sessionId]: sessionId, t1: sessionId })
  assert.deepEqual((await h.step(sessionId, [said('more')], 2)).messages.length, 1, 'the brief comes once')
  assert.equal((await h.draft())[1].sessionId, sessionId, 'asked again it is the coordinator')
})

test('after an archived coordinator the first message starts a new one, and the old one is kept as a former', async () => {
  const h = host({ project: { coordinatorSessionId: 'old', coordinatorContext: 9000 }, archivedIds: ['old'] })
  const [, { sessionId }] = await h.draft()
  assert.notEqual(sessionId, 'old')
  assert.equal((await h.state()).coordinator.sessionId, 'old')
  await h.step(sessionId, [said('go on')])
  const { coordinatorSessionId, previousCoordinators, coordinatorContext, draftCoordinator } = h.stored()
  assert.deepEqual([coordinatorSessionId, previousCoordinators, coordinatorContext, draftCoordinator], [sessionId, ['old'], undefined, undefined])
})

test('a draft goes when another coordinator starts, its model changes, or dsh has archived it', async () => {
  const archivedIds = [], h = host({ archivedIds })
  const [, one] = await h.draft()
  assert.equal((await h.post('/hookah/projects/project', { id: 'dot', changes: { coordinatorPreset: 'review' } }))[0], 200)
  assert.deepEqual([(await h.state()).draft, h.archived], [undefined, [one.sessionId]])
  const [, two] = await h.draft()
  assert.notEqual(two.sessionId, one.sessionId)
  assert.equal(h.created[1].meta.agentPreset, 'review')
  archivedIds.push(two.sessionId)
  const [, three] = await h.draft()
  assert.notEqual(three.sessionId, two.sessionId)
  assert.equal((await h.post('/hookah/projects/project/coordinator', { projectId: 'dot' }))[0], 200)
  const { coordinator, draft } = await h.state()
  assert.ok(![one, two, three].some(({ sessionId }) => sessionId === coordinator.sessionId))
  assert.deepEqual([draft, h.archived.at(-1)], [undefined, three.sessionId])
})

test('a paused project keeps the first message, and its draft becomes the coordinator after Resume', async () => {
  const h = host({ project: { pausedAt: '2026-12-01T00:00:00.000Z', pauseReason: 'owner' } })
  const [, { sessionId }] = await h.draft()
  assert.deepEqual(await h.step(sessionId, [said('later')]), { kind: 'reject' })
  assert.deepEqual([(await h.state()).coordinator, h.stored().held.length], [undefined, 1])
  // Another preset drops the draft, not the message: Resume gives it to the next one.
  assert.equal((await h.post('/hookah/projects/project', { id: 'dot', changes: { coordinatorPreset: 'review' } }))[0], 200)
  assert.deepEqual(h.archived, [sessionId])
  const [, answer] = await h.post('/hookah/projects/project/pause', { projectId: 'dot', paused: false })
  assert.match(answer.text, /1 held messages delivered/)
  const next = (await h.state()).draft
  assert.notEqual(next, sessionId)
  assert.deepEqual(h.live.get(next).sent.map((message) => message.content[0].text), ['later'])
})

test('a draft dropped while it is being made is made again; archiving or removing the project drops it', async () => {
  const h = host(), first = h.draft()
  await wait(1)
  await h.post('/hookah/projects/project', { id: 'dot', changes: { coordinatorPreset: 'review' } })
  const [, { sessionId }] = await first
  assert.equal(sessionId, (await h.state()).draft)
  assert.deepEqual(h.created.map((one) => one.meta.agentPreset).at(-1), 'review')
  assert.ok(h.archived.includes(h.created[0].sessionId))
  assert.equal((await h.post('/hookah/projects/project/archive', { projectId: 'dot', archived: true }))[0], 200)
  assert.deepEqual([(await h.state()).draft, h.archived.at(-1)], [undefined, sessionId])
  assert.equal((await h.draft())[0], 400)
})
