// Spec 0048: the small coals of a session's subagents: who has a seat, and when one leaves.
import { afterEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { crew, seated } from '../src/client/crew.js'
import { crewOf } from '../src/client/desk.js'

afterEach(() => { mock.timers.reset() })
/** In small steps: a timer set on the way runs too. */
const pass = ms => { for (; ms > 0; ms -= 100) mock.timers.tick(100) }
const map = states => new Map(Object.entries(states))

test('each subagent of the session at any depth, and how its last turn ended', () => {
  const sub = (parentId, well) => ({ origin: 'subagent', parentId, projectionValues: { subagentTiming: { lastTurnCompleted: well } } })
  const byId = { a: {}, b: sub('a'), c: sub('b'), d: sub('a', true), e: sub('a', false), f: sub('a'), g: { origin: 'side', parentId: 'a' }, h: sub('other') }
  const status = map({ a: { running: true }, b: { running: true, pendingInteraction: {} }, c: { running: true }, d: {}, e: {}, f: {}, g: { running: true }, h: { running: true } })
  assert.deepEqual([...crewOf({ id: 'a', byId, status })], [['b', 'wait'], ['c', 'work'], ['d', 'done'], ['e', 'fail'], ['f', undefined]])
})

test('two seats, then a number; who asks gets one', () => {
  const all = map({ a: 'work', b: 'work', c: 'work', d: 'work', e: 'work', z: 'done' })
  assert.deepEqual(seated(all, [], new Set()), { seats: ['a', 'b'], more: 3 })
  assert.deepEqual(seated(map({ ...Object.fromEntries(all), e: 'wait' }), ['a', 'b'], new Set()), { seats: ['a', 'e'], more: 3 })
  assert.deepEqual(seated(map({ a: 'work', b: 'done', c: 'work', d: 'work' }), ['a', 'b'], new Set(['b'])), { seats: ['a', 'b'], more: 2 }, 'who has just ended keeps his')
  assert.deepEqual(seated(map({ z: 'done', y: 'fail' }), [], new Set()), { seats: [], more: 0 }, 'an old end is not shown')
})

/** As much of a page as the row needs, and what every coal was told. */
function page() {
  const element = () => ({ dataset: {}, kids: [], append(one) { one.up?.kids.splice(one.up.kids.indexOf(one), 1); one.up = this; this.kids.push(one) }, remove() { this.up.kids.splice(this.up.kids.indexOf(this), 1) }, replaceChildren() { this.kids = [] }, before(one) { one.up = this.up; this.up.kids.splice(this.up.kids.indexOf(this), 0, one) } })
  globalThis.document = { createElement: element }
  const box = element(), told = []
  const row = crew(box, () => { const mine = []; told.push(mine); return { set: s => mine.push(s), theme() {}, dispose: () => mine.push('gone') } })
  return { box, told, row, number: () => box.kids.at(-1).textContent, seats: () => box.kids.slice(0, -1).filter(slot => slot.kids.length).length, places: () => box.kids.slice(0, -1).map(slot => 'huiShut' in slot.dataset ? 'shut' : slot.kids.length) }
}

test('one leaves after its end, and the next takes the seat', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { row, told, number, seats } = page()
  row.set(map({ a: 'work', b: 'work', c: 'work' }), false)
  assert.deepEqual([seats(), number()], [2, '+1'])
  assert.deepEqual(told, [[], []])
  pass(1200)
  assert.deepEqual(told, [['work'], ['work']])
  row.set(map({ a: undefined, b: 'fail', c: 'work' }), false)
  pass(600)
  row.set(map({ a: 'done', b: 'fail', c: 'work' }), false)
  assert.deepEqual(told.map(one => one.at(-1)), ['done', 'fail'])
  pass(5000)
  assert.equal(number(), '')
  pass(1200)
  assert.deepEqual(told[2], ['work'])
  assert.equal(told[0].at(-1), 'gone')
  row.set(map({ a: 'done', b: 'fail', c: 'work' }), false)
  assert.equal(told.length, 3, 'an end is shown once')
  pass(13800)
  assert.equal(told[1].at(-1), 'cold', 'the ash is flicked away')
  pass(1000)
  pass(500)
  assert.deepEqual([told[1].at(-1), seats()], ['gone', 1])
})

test('a session that is stopped: they sink, none falls apart; one that works again stays', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { row, told, seats } = page()
  row.set(map({ a: 'work', b: 'work' }), false)
  pass(600)
  row.set(map({ a: 'fail', b: 'done' }), false)
  row.set(map({ a: 'fail', b: 'work' }), false)
  pass(30000)
  assert.deepEqual([told[1].at(-1), seats()], ['work', 1])
  row.set(map({ a: 'fail', b: 'fail' }), true)
  pass(500)
  assert.deepEqual([told[1].slice(-2), seats()], [['work', 'gone'], 0])
  row.dispose()
})

test('the subagents end before the session that was stopped does', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { row, told } = page()
  row.set(map({ a: 'work' }), false)
  pass(100)
  row.set(map({ a: 'fail' }), false)
  pass(400)
  row.set(map({ a: 'fail' }), true)
  pass(1000)
  assert.deepEqual(told, [['work', 'gone']])
})

test('a failure behind the number is seen, and one that is told late', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { row, told, seats, number } = page(), others = { a: 'work', b: 'work' }
  row.set(map({ ...others, d: 'work', e: 'work' }), false)
  pass(1200)
  row.set(map({ ...others, d: undefined, e: 'done' }), false)
  row.set(map({ ...others, d: 'fail', e: 'done' }), false)
  assert.deepEqual(told[2], [], 'not before the one who made room is gone')
  pass(500)
  assert.deepEqual(told[2], ['work'])
  pass(600)
  assert.deepEqual([told[2], number(), told.length], [['work', 'fail'], '+1', 3], 'a finish behind it is not')
  assert.equal(seats(), 2)
  row.dispose()
  const late = page()
  late.row.set(map({ a: 'work' }), false)
  pass(100)
  late.row.set(map({ a: undefined }), false)
  pass(3000)
  late.row.set(map({ a: 'fail' }), false)
  pass(600)
  assert.deepEqual(late.told, [['work', 'done', 'fail']])
})

test('nobody moves aside while another sinks, and the next one comes up in the gap', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { row, places } = page()
  row.set(map({ a: 'work', b: 'work' }), false)
  pass(1200)
  row.set(map({ a: 'done', b: 'work' }), false)
  pass(3000)
  row.set(map({ a: 'done', b: 'done' }), false)
  // a is gone after 5 s, b 3 s later.
  pass(4900)
  assert.deepEqual(places(), [0, 1], 'the gap waits for b')
  pass(1500)
  // Changes elsewhere do not put it off.
  row.set(map({ a: 'done', b: 'done' }), false)
  assert.deepEqual(places(), [0, 0])
  pass(200)
  assert.deepEqual(places(), ['shut', 'shut'], 'both in one move')
  pass(500)
  assert.deepEqual(places(), [])
  // One who works on keeps his place while the gap beside him closes.
  row.set(map({ a: 'work', b: 'work' }), false)
  pass(1200)
  row.set(map({ a: 'done', b: 'work' }), false)
  pass(5600)
  assert.deepEqual(places(), [0, 1])
  pass(1000)
  assert.deepEqual(places(), ['shut', 1])
  pass(500)
  assert.deepEqual(places(), [1])
  row.set(map({ b: 'done' }), false)
  pass(8000)
  row.set(map({ c: 'work', d: 'work', e: 'work' }), false)
  pass(1200)
  row.set(map({ c: 'done', d: 'work', e: 'work' }), false)
  pass(5600)
  assert.deepEqual(places(), [1, 1])
  row.dispose()
})

test('a failure behind the number waits for a seat, and one before its first picture still falls apart', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  const { row, told } = page()
  row.set(map({ a: 'work', b: 'work', c: 'work' }), false)
  pass(1200)
  row.set(map({ a: 'wait', b: 'wait', c: 'fail' }), false)
  pass(1000)
  assert.equal(told.length, 2)
  row.set(map({ a: 'wait', b: 'done', c: 'fail' }), false)
  pass(5000)
  pass(1100)
  assert.deepEqual(told[2], ['work', 'fail'])
  row.dispose()
  const early = page()
  early.row.set(map({ a: 'work', b: 'work' }), false)
  early.row.set(map({ a: 'work', b: 'fail' }), false)
  pass(600)
  assert.deepEqual(early.told[1], ['work', 'fail'])
  // Its neighbour leaves while its ash is about to go: the gap waits for both.
  pass(17000)
  early.row.set(map({ a: 'done', b: 'fail' }), false)
  pass(6400)
  assert.deepEqual(early.places(), [0, 0])
  early.row.dispose()
})
