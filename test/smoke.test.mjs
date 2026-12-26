// Spec 0049 rows 1 and 3: the smoke of each kind of work, and the change from one into the next.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { H, SMOKES, W, air, smoke } from '../src/client/smoke.js'
import { groupOf } from '../src/client/work.js'

const picture = (one, theme = 'dark') => { const pixels = new Uint8ClampedArray(W * H * 4); one.paint(pixels, theme); return pixels }
/** How much smoke shows, and where its middle is, in parts of the picture; the height from its foot. */
const seen = pixels => {
  let all = 0, x = 0, y = 0
  for (let k = 0; k < W * H; k++) { const a = pixels[k * 4 + 3] / 255; all += a; x += a * (k % W); y += a * Math.floor(k / W) }
  return { all: all / (W * H), x: x / all / W, y: 1 - y / all / H }
}

test('every group that works has its smoke', () => {
  for (const kind of ['thinking', 'read', 'write', 'commands', 'subagents']) assert.ok(SMOKES[groupOf(kind)], kind)
})

test('it stays within bounds, whatever the step, and there is always some', () => {
  for (const kind of Object.keys(SMOKES)) for (const step of [1 / 30, 1 / 15]) {
    const one = air(3)
    one.set(kind)
    let most = 0
    for (let t = 0; t < 15; t += step) {
      one.step(step)
      if (t > 2 && Math.round(t / step) % 45 === 0) most = Math.max(most, seen(picture(one)).all)
    }
    assert.ok(most > 0.015 && most < 0.5, `${kind} at ${step}: ${most}`)
  }
})

test('the shapes differ: writing lies to the side, the rest rises', () => {
  const at = kind => { const one = air(3), all = []; one.set(kind); for (let i = 0; i < 240; i++) { one.step(); if (i > 90 && i % 15 === 0) all.push(seen(picture(one))) } return all }
  const low = at('write')
  for (const { y } of low) assert.ok(y > 0.35 && y < 0.55, `writing at ${y}`)
  for (const kind of ['think', 'look', 'delegate']) assert.ok(Math.max(...at(kind).map(one => one.y)) > 0.62, `${kind} rises`)
})

test('a change of work takes the old smoke over instead of a new picture', () => {
  const one = air(3)
  one.set('do')
  for (let i = 0; i < 90; i++) one.step()
  const change = () => { const was = picture(one); one.step(); const is = picture(one); let sum = 0; for (let k = 3; k < was.length; k += 4) sum += Math.abs(was[k] - is[k]); return sum }
  const usual = change()
  one.set('write')
  assert.ok(change() < 1.6 * usual, 'no more than from one picture to the next')
  for (let i = 0; i < 120; i++) one.step()
  assert.ok(seen(picture(one)).y < 0.56, 'and two breaths later it writes')
})

test('on a light page it is darker than the page', () => {
  const one = air(3)
  one.set('do')
  for (let i = 0; i < 90; i++) one.step()
  const light = picture(one, 'light')
  for (let k = 0; k < light.length; k += 4) if (light[k + 3] > 20) assert.ok(light[k] <= 190)
})

test('the first puff and the first ring come at once, whenever the work changes', () => {
  for (const kind of ['think', 'look', 'delegate']) for (const early of [0, 37]) {
    const one = air(3)
    one.set('write')
    for (let i = 0; i < early; i++) one.step()
    one.set(kind)
    const least = early ? seen(picture(one)).all : 0
    for (let i = 0; i < 15; i++) one.step()
    const now = picture(one)
    // New smoke is near the foot, where writing has none.
    let low = 0
    for (let k = W * Math.floor(H * 0.66) + 0; k < W * H; k++) low += now[k * 4 + 3]
    assert.ok(low > 3000, `${kind} after ${early} steps, which had ${least}: ${low}`)
  }
})

test('one smoke in every place: only in view, still under Reduce Motion, and nothing left behind', () => {
  const page = { calm: false, dark: true, frames: [], painted: 0, eye: undefined, heard: new Set() }
  const was = Object.fromEntries(['document', 'matchMedia', 'IntersectionObserver', 'requestAnimationFrame', 'ImageData'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  const canvas = () => ({ dataset: {}, setAttribute() {}, getContext: () => ({ putImageData() { page.painted++ } }), remove() { if (this.parentNode) this.parentNode.kids.delete(this); this.parentNode = null } })
  const place = () => ({ dataset: {}, isConnected: true, kids: new Set(), append(one) { this.kids.add(one); one.parentNode = this } })
  Object.assign(globalThis, {
    document: { body: { hasAttribute: () => page.dark }, createElement: canvas },
    matchMedia: () => ({ get matches() { return page.calm }, addEventListener: (_, fn) => page.heard.add(fn), removeEventListener: (_, fn) => page.heard.delete(fn) }),
    IntersectionObserver: class { constructor(tell) { page.eye = tell } observe(target) { this.all = [...this.all ?? [], target]; page.see = isIntersecting => page.eye(this.all.map(one => ({ target: one, isIntersecting }))) } unobserve(target) { this.all = this.all.filter(one => one !== target) } },
    requestAnimationFrame: fn => page.frames.push(fn),
    ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4) } },
  })
  let clock = 1000
  /** Runs `n` frames, if any are asked for; how many pictures were painted. */
  const play = n => { const from = page.painted; for (let i = 0; i < n; i++) { clock += 40; for (const fn of page.frames.splice(0)) fn(clock) } return page.painted - from }
  try {
    const one = smoke(), a = place(), b = place()
    one.show('think', [a, b])
    assert.equal(play(3), 0, 'not in view')
    page.see(true)
    assert.equal(play(4), 8, 'both places')
    assert.deepEqual([a.dataset.huiSmoking, a.kids.size], ['', 1])
    a.kids.clear(); [...b.kids][0].parentNode = b
    one.show('think', [b])
    assert.deepEqual(['huiSmoking' in a.dataset, b.kids.size], [false, 1])
    page.see(false); play(1)
    assert.equal(play(3) + page.frames.length, 0, 'out of view nothing is asked for')

    page.see(true); play(1); page.calm = true
    for (const fn of page.heard) fn()
    assert.equal(play(5), 1, 'one still picture')
    page.dark = false; one.show('think', [b])
    assert.equal(play(3), 1, 'and one for the other theme')
    one.show(undefined)
    assert.deepEqual([b.kids.size, page.heard.size, play(3)], [0, 0, 0])
    one.show('think', [b]); page.see(true)
    assert.equal(play(3), 1, 'the same work again, in a new canvas')
    one.show('think', [a]); page.see(true)
    assert.equal(play(3), 1, 'another row in its place')
    page.calm = false
    for (const fn of page.heard) fn()
    assert.ok(play(5) >= 4, 'and it moves again')
    one.show(undefined)
  } finally {
    for (const [key, own] of Object.entries(was)) if (own) Object.defineProperty(globalThis, key, own); else delete globalThis[key]
  }
})
