// Spec 0048 rows 1 and 2: Mr. Coal's drawing holds together in every state, and he shows the right one.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BREAK, PIECES, act, coal, probe } from '../src/coal/figure.js'
import { between, life, start } from '../src/client/coal.js'
import { coalOf } from '../src/client/desk.js'

const STATES = ['cold', 'work', 'wait', 'done', 'fail'], BROKEN = /NaN|undefined|Infinity/

test('every state draws whole, in both themes', () => {
  for (const state of STATES) for (const theme of ['dark', 'light']) for (const t of [0, .1, .7, 1.2, 2.3, 3, 3.5, 4.2, 5, 9, 40, 400]) assert.doesNotMatch(coal({ ...act(state, t), theme }), BROKEN, `${state} at ${t}`)
})

test('nothing jumps from one frame to the next', () => {
  const most = { y: 7, rot: 14, x: 3.4, heat: .06, ash: .05, cap: .05, pile: .05, ember: .06, sleep: .05, cracks: .09 }
  for (const state of STATES) for (let t = 1 / 60, last = act(state, 0); t < 34; t += 1 / 60) {
    const pose = act(state, t)
    for (const [key, step] of Object.entries(most)) assert.ok(Math.abs((pose[key] ?? 0) - (last[key] ?? 0)) <= step, `${state}: ${key} at ${t.toFixed(2)}`)
    last = pose
  }
})

test('the crack is colder than the surface while he heats, and the warmer part while he cools', () => {
  for (let t = .5; t < 5; t += .25) { const [skin, crack] = probe(60, 80, act('work', t).past); assert.ok(crack <= skin + 1e-6, `at ${t}`) }
  for (let t = 2; t < 6; t += .25) { const [skin, crack] = probe(60, 80, act('done', t).past); assert.ok(crack > skin, `at ${t}`) }
})

test('he breaks along cracks that grew from the old ones, into pieces that fill him', () => {
  const area = p => Math.abs(p.reduce((n, q, i) => { const v = p[(i + 1) % p.length]; return n + q[0] * v[1] - v[0] * q[1] }, 0)) / 2
  const whole = area([[6, 1], [33, -1], [61, 0], [63, 10], [83, 14], [85, 44], [83, 70], [76, 81], [40, 83], [9, 82], [0, 73], [-2, 42], [1, 11]])
  assert.ok(Math.abs(PIECES.reduce((n, one) => n + area(one.p), 0) / whole - 1) < .01)
  assert.ok(PIECES.net.every(crack => crack.from >= 0 && crack.to <= 1))
  assert.ok(act('fail', BREAK - .01).cracks > .97)
})

test('a state begins where the one before leaves off', () => {
  assert.equal(start('work', 'wait'), 5, 'he is hot already')
  assert.equal(start('work', 'cold'), 0)
  assert.equal(start('done', undefined, 200), 200)
  assert.equal(start('fail', undefined), 14, 'a failure from before is a heap already')
  const a = act('work', 7), b = act('done', 0)
  assert.equal(between(a, b, 0).heat, a.heat)
  assert.equal(between(a, b, 1).heat, b.heat)
  assert.doesNotMatch(coal(between(a, b, .4)), BROKEN)
})

test('he goes from any state to any other without a jump, and writing does not shake him', () => {
  const most = { y: 8, rot: 16, heat: .12, cap: .09, ember: .09, squash: .12 }
  for (const from of STATES) for (const to of STATES) {
    if (from === to) continue
    const him = life()
    him.ask(from, 0)
    let was = him.at(0)
    for (let now = 1000 / 60; now < 14000; now += 1000 / 60) {
      if (now > 7000) him.ask(to, now)
      const is = him.at(now)
      assert.doesNotMatch(coal(is.pose), BROKEN, `${from} to ${to}`)
      if (was.opacity > .1 && is.opacity > .1) for (const [key, step] of Object.entries(most)) assert.ok(Math.abs((is.pose[key] ?? 0) - (was.pose[key] ?? 0)) <= step, `${from} to ${to}: ${key} at ${Math.round(now - 7000)} ms`)
      assert.ok(Math.abs(is.opacity - was.opacity) < .15, `${from} to ${to}: opacity`)
      was = is
    }
    assert.equal(him.state, to)
  }
  const him = life(), turns = []
  him.ask('cold', 0)
  for (let now = 0, n = 0; now < 7000; now += 1000 / 60, n++) {
    if (now > 3000 && now < 5000 && n % 9 === 0) him.type(now)
    const { pose } = him.at(now)
    if (now > 3000) turns.push(pose.rot ?? 0)
  }
  const bends = turns.map((v, i) => Math.sign(v - (turns[i - 1] ?? v))).filter(Boolean).filter((v, i, all) => v !== all[i - 1]).length
  assert.equal(Math.min(...turns), -5)
  assert.equal(bends, 2, 'over once and back once, however many keys')
})

test('only what broke is replaced by a new coal', () => {
  const lowest = (from, to) => {
    const him = life()
    him.ask(from, 0)
    let y = 0
    for (let now = 0; now < 5000; now += 16) { if (now > 1000) him.ask(to, now); if (now > 1100) y = Math.min(y, him.at(now).pose.y ?? 0); else him.at(now) }
    return Math.abs(y)
  }
  assert.equal(lowest('done', 'cold'), 0, 'read: the same coal, its ash shaken off')
  assert.ok(lowest('fail', 'cold') > 40)
  assert.ok(lowest('fail', 'work') > 40)
})

test('an old end is not played as a new one', () => {
  const most = (...asks) => {
    const him = life()
    let flame = 0, state = 0
    for (let now = 0; now < 9000; now += 16) {
      if (asks[state]?.[0] <= now) him.ask(asks[state][1], now, asks[state++][2])
      const { pose } = him.at(now)
      if (state === asks.length && now > asks.at(-1)[0] + 800) flame = Math.max(flame, pose.flame ?? 0)
    }
    return flame
  }
  assert.ok(most([0, 'cold'], [2000, 'fail', 7200]) < .05)
  assert.ok(most([0, 'cold'], [2000, 'done', 7200]) < .05)
  assert.ok(most([0, 'fail', 7200], [2000, 'done', 7200]) < .05, 'the failure read, an older end still there')
  assert.ok(most([0, 'cold'], [2000, 'fail', 1]) > .5, 'a new one is')
  const him = life()
  him.ask('fail', 0)
  him.ask('work', 50)
  assert.doesNotMatch(coal(him.at(60).pose), BROKEN, 'superseded before he was drawn')
  assert.ok(act('fail', 20).still, 'a heap is drawn once')
})

test('one state for all sessions', () => {
  const session = (id, more) => ({ id, displayTitle: id, updatedAt: 5, ...more })
  const from = (status, more = {}, archivedSessionIds = []) => {
    const byId = { a: session('a'), b: session('b', { updatedAt: 9 }), sub: session('sub', { origin: 'subagent', parentId: 'a' }), ...more }
    return coalOf({ sessions: { ids: Object.keys(byId), byId }, status: new Map(Object.entries(status)), spaces: { archivedSessionIds, items: [] } })
  }
  const asks = { pendingInteraction: { key: 'q' } }, runs = { running: true }, ended = { completionUnread: true }, failed = { completionUnread: true, completionFailed: true }
  assert.deepEqual(from({}), { state: 'cold' })
  assert.equal(from({ a: ended, b: runs, sub: asks }).state, 'wait')
  assert.equal(from({ a: failed, sub: runs }).state, 'work')
  assert.deepEqual(from({ a: failed, b: ended }), { state: 'fail', at: 9 })
  assert.deepEqual(from({ a: ended, b: {} }), { state: 'done', at: 5 })
  assert.equal(from({ a: asks, sub: runs }, {}, ['a']).state, 'cold', 'an archived one does not count, nor what belongs to it')
})
