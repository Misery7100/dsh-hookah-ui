// Spec 0032 rows 1-2, spec 0013 row 10: activity groups, and each group held a second before the latest shows.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupIn, groupOf, holder, placesIn, waiting } from '../client/work.js'
import { GLYPHS, NAME_BOX } from '../client/brand-art.js'

test('activities fall into the five groups and Wait', () => {
  const by = kinds => kinds.map(groupOf)
  assert.deepEqual(by(['thinking', 'plan']), ['think', 'think'])
  assert.deepEqual(by(['read', 'readImage', 'search', 'webSearch', 'webFetch']), Array(5).fill('look'))
  assert.deepEqual(by(['write', 'edit']), ['write', 'write'])
  assert.deepEqual(by(['commands', 'code', 'tools', 'someNewKind']), Array(4).fill('do'))
  assert.deepEqual(by(['subagents', 'questions']), ['delegate', 'wait'])
})

test('each conversation has its own group, and Wait while something waits in it', () => {
  // Stand-ins for the few lookups: the transcript's last rows, and the place of a card.
  const chat = ({ activities = [], phase, card }) => {
    const element = (dataset, is) => ({ dataset, isConnected: true, matches: s => s.includes(is), querySelectorAll: () => [], querySelector: () => null })
    const rows = [element({}, 'none'), ...activities.map(processActivity => element({ processActivity }, 'data-process-activity')), ...phase ? [element({ huiPhase: phase }, 'chat-running')] : []]
    rows.forEach((row, i) => { row.previousElementSibling = rows[i - 1] })
    const over = { hasAttribute: name => name === 'data-hui-takeover', querySelector: s => s.startsWith(':scope') || s.includes({ plan: 'plan-review', approval: 'approval-key', answer: 'hui-review' }[card] ?? 'none') ? {} : null }
    return { children: card ? [over] : [], querySelector: s => s.includes('chat.flow') ? { isConnected: true, lastElementChild: rows.at(-1) } : null }
  }
  const group = state => { const it = chat(state); return groupIn(it, waiting(it)) }
  assert.equal(group({ activities: ['read', 'subagents'] }), 'delegate', 'the last one that runs')
  assert.equal(group({ activities: ['questions'] }), 'wait')
  assert.deepEqual([group({ phase: 'waiting' }), group({ phase: 'writing' }), group({ phase: 'finishing' }), group({})], ['think', 'write', 'think', undefined])
  assert.deepEqual(['question', 'plan', 'approval', 'answer'].map(card => waiting(chat({ card }))), ['question', 'plan', 'approval', 'answer'])
  for (const card of ['question', 'plan', 'approval']) assert.deepEqual([group({ activities: ['commands'], card }), group({ phase: 'waiting', card }), group({ card })], ['wait', undefined, undefined], card)
  assert.equal(group({ activities: ['commands'], card: 'answer' }), 'do', 'an answer looked at again asks nothing')
})

test('a group stays a second, then the latest asked for shows', () => {
  let now = 0, pending
  const clock = { now: () => now, set: (fn, ms) => { pending = { fn, at: now + ms }; return 1 }, clear: () => { pending = undefined } }
  const shown = []
  const set = holder(g => shown.push(g ?? '-'), 1000, clock)
  set('think')                       // from idle: at once
  now = 300; set('look'); set('do')  // within the second: waits, and only the latest counts
  assert.deepEqual(shown, ['think'])
  assert.equal(pending.at, 1000)
  now = 1000; pending.fn()
  assert.deepEqual(shown, ['think', 'do'])
  now = 1200; set('think'); set('do') // back to the shown group before the timer: nothing changes
  now = 2000; pending.fn()
  assert.deepEqual(shown, ['think', 'do'])
  now = 2500; set(undefined)          // idle: at once
  assert.deepEqual(shown, ['think', 'do', '-'])
  set('look'); now = 2600; set('think'); set(undefined)  // idle while a hold waits: at once, and the hold is dropped
  assert.deepEqual(shown, ['think', 'do', '-', 'look', '-'])
  assert.equal(pending, undefined)

  now = 9000; shown.length = 0
  set('do'); now = 9100; set('think'); set('wait')
  assert.deepEqual([shown, pending], [['do', 'wait'], undefined], 'what waits for the user shows at once')
  now = 9200; set('think')
  assert.deepEqual(shown, ['do', 'wait', 'think'], 'and goes at once')
})

test('the default clock calls setTimeout unbound, as a browser requires', async () => {
  const real = globalThis.setTimeout
  // A browser's setTimeout throws 'Illegal invocation' when called as another object's method.
  globalThis.setTimeout = function (fn, ms) {
    if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation')
    return real(fn, ms)
  }
  try {
    const shown = []
    const set = holder(g => shown.push(g), 20)
    set('think'); set('do')
    await new Promise(f => real(f, 60))
    assert.deepEqual(shown, ['think', 'do'])
  } finally {
    globalThis.setTimeout = real
  }
})

test('the smoke stands in the last rows and on the button back to the end', () => {
  const row = (...signs) => ({ querySelectorAll: () => signs })
  const rows = [row('far'), ...Array.from({ length: 22 }, () => row()), row('group'), row('running')]
  rows.forEach((one, i) => { one.previousElementSibling = rows[i - 1] })
  const flow = { isConnected: true, lastElementChild: rows.at(-1) }, box = { children: [flow] }, view = { children: [box] }, scroll = { children: [view], querySelector: () => flow }
  Object.assign(flow, { parentElement: box }); Object.assign(box, { parentElement: view }); Object.assign(view, { parentElement: scroll })
  for (const one of [flow, box, view]) one.hasAttribute = () => false
  assert.deepEqual(placesIn(scroll), ['running', 'group'], 'the 25th row from the end is not searched')
  view.children.push({ hasAttribute: name => name === 'data-hui-bottom-slot', firstElementChild: 'button' })
  assert.deepEqual(placesIn(scroll, 'do'), ['running', 'group', 'button'])
  assert.deepEqual(placesIn(scroll, 'wait'), ['running', 'group'], 'the button is a pill then')
})

// Spec 0013 row 2: h o o k a h on a 12.03 advance from x 26.96, 10.4 wide (k is BrandWordmark's own, which
// sits .06 off that grid), between the ascender 4.63 and the baseline 18.62; the badge 7.83 after the last h.
test('the wordmark letters keep BrandWordmark metrics', () => {
  const box = d => {
    const n = d.match(/-?\d*\.?\d+/g).map(Number)
    const out = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }
    // Absolute commands only: M, L, C (pairs), H (x), V (y). Control points bound the curves from outside.
    for (const [, cmd, args] of d.matchAll(/([MLCHVZ])([^MLCHVZ]*)/g)) {
      const v = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number)
      if (cmd === 'H') v.forEach(x => { out.x0 = Math.min(out.x0, x); out.x1 = Math.max(out.x1, x) })
      else if (cmd === 'V') v.forEach(y => { out.y0 = Math.min(out.y0, y); out.y1 = Math.max(out.y1, y) })
      else for (let i = 0; i + 1 < v.length; i += 2) {
        out.x0 = Math.min(out.x0, v[i]); out.x1 = Math.max(out.x1, v[i])
        out.y0 = Math.min(out.y0, v[i + 1]); out.y1 = Math.max(out.y1, v[i + 1])
      }
    }
    return n.length ? out : null
  }
  const boxes = GLYPHS.map(box)
  boxes.forEach((b, i) => {
    const x = 26.9563 + 12.03 * i
    assert.ok(Math.abs(b.x0 - x) < 0.1, `glyph ${i} starts at ${b.x0}, not ${x}`)
    assert.ok(Math.abs(b.x1 - b.x0 - 10.4) < 0.15, `glyph ${i} is ${b.x1 - b.x0} wide`)
    assert.ok(b.y0 > 4.5 && b.y1 < 18.75, `glyph ${i} spans y ${b.y0}-${b.y1}`)
  })
  assert.ok(NAME_BOX[0] < boxes[0].x0 && NAME_BOX[0] + NAME_BOX[2] > boxes[5].x1, 'the box holds the word')
})
