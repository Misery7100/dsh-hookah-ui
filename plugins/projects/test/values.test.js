import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { apply } from '../host/index.js'
import { openStore } from '../host/store.js'
import { USUAL, valueOf } from '../host/values.js'
import { fakeCtx, tmp } from './helpers.js'

const none = { provider: '', model: '', effort: '' }
const flash = { provider: 'p', model: 'flash', effort: 'high' }

test('a store of before shared values: only what differs becomes a project\'s own, once, with a copy beside it (0165 row 6)', () => {
  const root = tmp(), file = join(root, 'store.json'), copy = join(root, 'store.before-0165.json')
  const base = { dirs: ['/w'], createdAt: 1 }, stored = { provider: 'p', model: 'flash', reasoningEffort: 'high' }, blank = { provider: '', model: '', reasoningEffort: '' }
  const text = JSON.stringify({ format: 1, threads: {}, defaults: { defaultThreadModel: flash, defaultCoordinatorModel: { provider: 'p', model: 'm1' }, defaultPreset: 'plan', reviewerModel: flash, rolloverTokens: 90000, peakHours: 'x' }, projects: {
    same: { id: 'same', ...base, preset: 'plan', threadDefaults: stored, coordinatorDefaults: { preset: '', provider: 'p', model: 'm1', reasoningEffort: '' } },
    // dsh's default beside a set shared model is a choice of its own; an empty reviewer model already followed (0131 row 17).
    blank: { id: 'blank', ...base, preset: '', threadDefaults: blank, reviewerDefaults: blank },
    own: { id: 'own', ...base, preset: 'implement', threadDefaults: stored, coordinatorDefaults: { preset: 'plan', ...stored }, reviewerDefaults: { ...stored, model: 'm2' },
      budget: { daily: 5, weekly: 20 }, pauseAtBudget: true, maxThreadsPerDay: 4, pullRequests: true },
  } })
  writeFileSync(file, text)
  const store = openStore(root)
  const { same, blank: bare, own } = store.data.projects
  assert.deepEqual(store.data.defaults, { reviewerModel: flash, rolloverTokens: 90000, peakHours: 'x', threadModel: flash, coordinatorModel: { ...none, provider: 'p', model: 'm1' }, preset: 'plan' })
  assert.deepEqual(same, { id: 'same', ...base }, 'a project with the values of all projects has none of its own')
  assert.deepEqual(bare, { id: 'blank', ...base, own: { threadModel: none, coordinatorModel: none, preset: '' } })
  assert.deepEqual(own, { id: 'own', ...base, own: {
    coordinatorModel: flash, preset: 'implement', coordinatorPreset: 'plan', reviewerModel: { ...flash, model: 'm2' },
    budgetDaily: 5, budgetWeekly: 20, pauseAtBudget: true, maxThreadsPerDay: 4, pullRequests: true,
  } })
  assert.equal(readFileSync(copy, 'utf8'), text, 'the file as it was')
  const after = readFileSync(file, 'utf8')
  assert.deepEqual(JSON.parse(after).projects, store.data.projects, 'written at once')
  store.close()
  // The next start finds nothing to bring, and leaves the copy alone.
  openStore(root).close()
  assert.deepEqual([JSON.parse(readFileSync(file, 'utf8')), readFileSync(copy, 'utf8')], [JSON.parse(after), text])
  // An older Hookah in between leaves old fields again: brought too, and the first copy stays.
  const again = JSON.parse(after)
  again.projects.same.preset = 'implement'
  writeFileSync(file, JSON.stringify(again))
  openStore(root).close()
  assert.deepEqual([JSON.parse(readFileSync(file, 'utf8')).projects.same.own.preset, readFileSync(copy, 'utf8')], ['implement', text])
  assert.equal(readdirSync(root).filter((name) => name.startsWith('store.before-0165')).length, 2)
  // A new store needs no copy.
  const fresh = tmp()
  openStore(fresh).close()
  assert.equal(existsSync(join(fresh, 'store.before-0165.json')), false)
})

test('valueOf: the project\'s own, else that of all projects, else the usual one; none is a value too (0165 row 5)', () => {
  const data = { defaults: { rolloverTokens: 90000, budgetDaily: 7 } }
  const read = (own, key) => valueOf(data, { own }, key)
  assert.deepEqual([read(undefined, 'rolloverTokens'), read({ rolloverTokens: 0 }, 'rolloverTokens'), read({}, 'maxStepsPerTurn')], [90000, 0, USUAL.maxStepsPerTurn])
  assert.deepEqual([read({}, 'budgetDaily'), read({ budgetDaily: null }, 'budgetDaily')], [7, null])
})

test('a project follows all projects until a value is its own, and again once it is given back (0165 rows 5, 7)', async () => {
  const root = tmp(), routes = {}, selected = []
  const hub = { id: 'hub', status: 'idle', model: { select: (selection) => selected.push(selection.model), current: () => undefined } }
  writeFileSync(join(root, 'store.json'), JSON.stringify({ format: 1, defaults: {}, threads: {}, projects: {
    dot: { id: 'dot', name: 'Dot', dirs: [root], coordinatorSessionId: 'hub', createdAt: 1 }, two: { id: 'two', name: 'Two', dirs: [root], createdAt: 2 },
  } }))
  const ctx = fakeCtx({
    webServer: { register: (route) => { routes[route.path] = route; return () => {} } },
    agents: { get: (id) => (id === 'hub' ? hub : undefined) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm1' }) },
    modelController: { catalog: async () => ({ groups: [{ id: 'p', models: [{ id: 'm1' }, { id: 'flash', reasoning: { efforts: [{ id: 'high' }] } }] }] }) },
    agentPresets: { list: async () => [], resolve: async (id) => ({ id }) },
  })
  apply(ctx, { root })
  const post = async (path, body) => {
    const req = { method: 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) } }
    const res = { setHeader() {}, writeHead(status) { this.status = status }, end(text) { this.body = JSON.parse(text) } }
    await routes[`/hookah/projects/${path}`].handler(req, res, { principal: { kind: 'owner' } })
    return [res.status, res.body]
  }
  const all = (changes) => post('defaults', { changes }), one = (changes, follow) => post('project', { id: 'dot', changes, follow })
  const state = async () => (await (await routes['/hookah/projects/state'].resource(new Request('http://x/'))).json()).projects
  const dot = async () => (await state()).find((project) => project.id === 'dot')
  try {
    assert.equal((await all({ budgetDaily: 7, maxThreadsPerDay: 3, pauseAtBudget: true, coordinatorModel: flash }))[0], 200)
    assert.deepEqual((await state()).map(({ budget, maxThreadsPerDay, pauseAtBudget, own }) => [budget, maxThreadsPerDay, pauseAtBudget, own]), [[{ daily: 7 }, 3, true, {}], [{ daily: 7 }, 3, true, {}]])
    assert.deepEqual(selected, ['flash'], 'a running coordinator that follows takes the new model')
    // Its own, none among them; every shared value can be one.
    assert.equal((await one({ budgetDaily: null, ladder: [flash], rolloverTokens: 0, coordinatorHiddenTools: ['a'], coordinatorModel: { provider: 'p', model: 'm1' } }))[0], 200)
    assert.deepEqual([(await dot()).own, (await dot()).budget], [{ budgetDaily: null, ladder: [flash], rolloverTokens: 0, coordinatorHiddenTools: ['a'], coordinatorModel: { provider: 'p', model: 'm1', effort: '' } }, {}])
    assert.equal((await all({ coordinatorModel: null }))[0], 200)
    assert.deepEqual(selected, ['flash', 'm1'], 'one with a model of its own is left alone')
    // The reply has the values as they are now, so an emptied field shows the usual one again (row 16).
    assert.equal((await all({ rolloverTokens: 90000 }))[1].defaults.rolloverTokens, 90000)
    assert.equal((await all({ rolloverTokens: null }))[1].defaults.rolloverTokens, 150000)
    // Rules longer than what a session receives are kept, and the owner is told.
    assert.match((await one({ rules: 'x'.repeat(8001) }))[1].warning, /^the rules are 8001 characters and sessions receive the first 8000$/)
    assert.equal((await one({ rules: '' }))[1].warning, undefined)
    // Checked as those of all projects are, and nothing is written.
    assert.match((await one({ maxStepsPerTurn: 1.5 }))[1].error, /^maxStepsPerTurn must be a whole number/)
    assert.match((await one({ coordinatorHiddenTools: ['projects_status'] }))[1].error, /is one the coordinator needs$/)
    assert.match((await one({}, ['name']))[1].error, /^follow must be a list of values$/)
    assert.match((await one({ budgetDaily: 3 }, ['budgetDaily']))[1].error, /^budgetDaily is changed and given back at once$/)
    // Two edits at once of different values both hold; two of one value do not.
    const twice = await Promise.all([one({ rolloverTokens: 5, coordinatorPreset: 'x' }), one({ name: 'Dotted', runawayUsd: 2 })])
    assert.deepEqual([twice.map(([status]) => status), (await dot()).own.rolloverTokens, (await dot()).own.runawayUsd], [[200, 200], 5, 2])
    assert.equal((await one({ rolloverTokens: 0 }, ['runawayUsd', 'coordinatorPreset']))[0], 200)
    // Given back.
    assert.equal((await one({}, ['budgetDaily', 'ladder', 'coordinatorHiddenTools', 'coordinatorModel']))[0], 200)
    assert.deepEqual([(await dot()).own, (await dot()).budget], [{ rolloverTokens: 0 }, { daily: 7 }])
    assert.equal((await one({}, ['rolloverTokens']))[0], 200)
    assert.deepEqual((await dot()).own, {})
    // dsh changes no running session's preset (row 7).
    assert.match((await one({ coordinatorPreset: 'plan' }))[1].text, /the coordinator takes its new preset at the next rollover/)
  } finally { ctx.dispose() }
})
