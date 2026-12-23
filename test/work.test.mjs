// Spec 0032 rows 1-2, spec 0013 row 10: activity groups, and each group held a second before the latest shows.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupIn, groupOf, holder, svg, waiting, workCss } from '../src/client/work.js'
import { BADGE_SHIFT, GLYPHS } from '../src/client/brand-art.js'

test('activities fall into the five groups and Wait', () => {
  const by = kinds => kinds.map(groupOf)
  assert.deepEqual(by(['thinking', 'plan']), ['think', 'think'])
  assert.deepEqual(by(['read', 'readImage', 'search', 'webSearch', 'webFetch']), Array(5).fill('look'))
  assert.deepEqual(by(['write', 'edit']), ['write', 'write'])
  assert.deepEqual(by(['commands', 'code', 'tools', 'someNewKind']), Array(4).fill('do'))
  assert.deepEqual(by(['subagents', 'questions']), ['delegate', 'wait'])
})

test('each conversation has its own group, and none while something waits in it', () => {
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
  assert.equal(group({ activities: ['questions'] }), undefined)
  assert.deepEqual([group({ phase: 'waiting' }), group({ phase: 'writing' }), group({ phase: 'finishing' }), group({})], ['think', 'write', 'think', undefined])
  assert.deepEqual(['question', 'plan', 'approval', 'answer'].map(card => waiting(chat({ card }))), ['question', 'plan', 'approval', 'answer'])
  for (const card of ['question', 'plan', 'approval']) assert.equal(group({ activities: ['commands'], card }), undefined, card)
  assert.equal(group({ activities: ['commands'], card: 'answer' }), 'do', 'an answer looked at again asks nothing')
})

test('a group stays a second, then the latest asked for shows', () => {
  let now = 0, pending
  const clock = { now: () => now, set: (fn, ms) => { pending = { fn, at: now + ms }; return 1 }, clear: () => { pending = undefined } }
  const shown = []
  const set = holder((g, was) => shown.push(`${was ?? '-'}>${g ?? '-'}`), 1000, clock)
  set('think')                       // from idle: at once
  now = 300; set('look'); set('do')  // within the second: waits, and only the latest counts
  assert.deepEqual(shown, ['->think'])
  assert.equal(pending.at, 1000)
  now = 1000; pending.fn()
  assert.deepEqual(shown, ['->think', 'think>do'])
  now = 1200; set('think'); set('do') // back to the shown group before the timer: nothing changes
  now = 2000; pending.fn()
  assert.deepEqual(shown, ['->think', 'think>do'])
  now = 2500; set(undefined)          // idle: at once
  assert.deepEqual(shown, ['->think', 'think>do', 'do>-'])
  set('look'); now = 2600; set('think'); set(undefined)  // idle while a hold waits: at once, and the hold is dropped
  assert.deepEqual(shown, ['->think', 'think>do', 'do>-', '->look', 'look>-'])
  assert.equal(pending, undefined)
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

test('each group has a mask, a still copy and its own swap keyframes, all in one 16px box', () => {
  for (const g of ['think', 'look', 'write', 'do', 'delegate', 'wait']) {
    assert.match(svg(g), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 16 16">/)
    assert.match(svg(g, true), /animation-play-state:paused/)
    assert.equal(workCss.match(new RegExp(`--hui-mask-${g}: url`, 'g')).length, 2)
    assert.equal(workCss.includes(`@keyframes hookah-ui-in-${g} `), g !== 'wait', 'waiting is no group')
  }
  // What is empty in its first frame needs another one to stand still in.
  for (const g of ['think', 'write', 'wait']) assert.match(svg(g, true), /animation-delay:-[\d.]+s!important/)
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
  assert.ok(Math.abs(129.348 + BADGE_SHIFT - boxes[5].x1 - 7.83) < 0.1)
})
