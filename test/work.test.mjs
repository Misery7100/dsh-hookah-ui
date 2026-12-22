// Spec 0013 rows 9 and 10: activity groups, and each group held a second before the latest shows.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupOf, holder, svg, workCss } from '../src/client/work.js'
import { BADGE_SHIFT, GLYPHS } from '../src/client/brand-art.js'

test('activities fall into the four groups and Wait', () => {
  const by = kinds => kinds.map(groupOf)
  assert.deepEqual(by(['thinking', 'plan']), ['think', 'think'])
  assert.deepEqual(by(['read', 'readImage', 'search', 'webSearch', 'webFetch']), Array(5).fill('look'))
  assert.deepEqual(by(['write', 'edit', 'commands', 'code', 'tools', 'someNewKind']), Array(6).fill('do'))
  assert.deepEqual(by(['subagents', 'questions']), ['delegate', 'wait'])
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

test('each group has a mask, a still copy and its own swap keyframes', () => {
  for (const g of ['think', 'look', 'do', 'delegate']) {
    assert.match(svg(g), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="-2 -2 20 20">/)
    assert.match(svg(g, true), /animation-play-state:paused/)
    assert.match(workCss, new RegExp(`@keyframes hookah-ui-in-${g} `))
    assert.match(workCss, new RegExp(`@keyframes hookah-ui-out-${g} `))
  }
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

test('each group draws in its own box, and one of the two curls always shows', () => {
  // Spec 0025 row 3: boxes that make the four look equally tall beside text.
  const size = g => workCss.match(new RegExp(`data-hui-work="${g}"\\] \\{[^}]*--hui-work-size: (\\d+)px`))[1]
  assert.deepEqual(['think', 'look', 'do', 'delegate'].map(size), ['32', '30', '25', '21'])
  for (const g of ['think', 'look', 'do', 'delegate']) assert.match(workCss, new RegExp(`data-hui-work-was="${g}"\\] \\{[^}]*--hui-was-size: ${size(g)}px`))
  assert.deepEqual(svg('think').match(/animation-delay:-?[\d.]+s/g), ['animation-delay:0s', 'animation-delay:-0.7s'])
})
