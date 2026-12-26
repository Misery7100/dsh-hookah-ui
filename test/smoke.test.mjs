// Spec 0049 rows 1 and 3: the smoke of each kind of work, and the change from one into the next.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { H, SMOKES, W, air, drawer, quench, smoke } from '../src/client/smoke.js'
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

test('no smoke is cut off by the edge of its picture', () => {
  for (const kind of Object.keys(SMOKES)) for (const seed of [12.3, 95.1]) for (const step of [1 / 30, 1 / 15]) {
    const one = air(seed), most = { left: 0, right: 0, top: 0, foot: 0 }
    let count = 0
    one.set(kind)
    for (let i = 0; i < 8 / step; i++) {
      one.step(step)
      if (i * step < 1.5 || i % 3) continue
      const now = picture(one), at = (x, y) => now[(y * W + x) * 4 + 3], line = (n, of) => Math.max(...Array.from({ length: n }, (_, k) => of(k)))
      count++
      // Just within the seam where the picture itself fades.
      most.left += line(H, y => at(4, y)); most.right += line(H, y => at(W - 5, y)); most.top += line(W, x => at(x, 10)); most.foot += line(W, x => at(x, H - 4))
    }
    // Of 255. Writing begins at the left, so it is a little nearer there.
    for (const side in most) assert.ok(most[side] / count < 50, `${kind}, ${side}, seed ${seed} at ${step}: ${most[side] / count}`)
  }
})

test('a change of work blows the old smoke off, and the new one begins as the last of it goes', () => {
  for (const from of Object.keys(SMOKES)) for (const to of Object.keys(SMOKES)) if (from !== to) {
    const one = air(3), all = () => seen(picture(one)).all
    one.set(from)
    for (let i = 0; i < 75; i++) one.step()
    const old = all()
    one.set(to)
    let was = old
    for (let i = 0; i < 8; i++) { one.step(); const now = all(); assert.ok(was - now < Math.max(0.35 * was, 0.004), `${from} to ${to}: no smoke vanishes at once`); was = now }
    assert.ok(was < Math.max(0.6 * old, 0.012), `${from} to ${to}: most of the old smoke is gone`)
    for (let i = 0; i < 16; i++) one.step()
    assert.ok(all() > 0.012, `${from} to ${to}: the new smoke is there`)
  }
})

test('work that changes twice at once is one change', () => {
  const one = air(3), two = air(3)
  for (const it of [one, two]) { it.set('do'); for (let i = 0; i < 60; i++) it.step() }
  one.set('look'); two.set('think'); one.step(); two.step(); two.set('look')
  for (let i = 0; i < 20; i++) { one.step(); two.step() }
  assert.deepEqual(picture(one), picture(two))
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

/** A page as far as the smoke needs one. `worker`: what a worker made from the script does with a message. */
function onPage(run, worker) {
  const page = { calm: false, dark: true, hidden: false, frames: [], painted: 0, heard: new Set(), watched: new Set(), workers: [], urls: 0 }
  const was = Object.fromEntries(['document', 'matchMedia', 'IntersectionObserver', 'requestAnimationFrame', 'ImageData', 'HTMLCanvasElement', 'Worker', 'SMOKE_WORKER', 'URL'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  const brush = () => ({ putImageData() { page.painted++ } })
  class HTMLCanvasElement {
    dataset = {}
    setAttribute() {}
    getContext() { assert.ok(!this.gone, 'a canvas that was handed over is not drawn here'); return brush() }
    transferControlToOffscreen() { this.gone = true; return { getContext: brush } }
    remove() { this.parentNode?.kids.delete(this); this.parentNode = null }
  }
  if (!worker) delete HTMLCanvasElement.prototype.transferControlToOffscreen
  page.place = () => ({ dataset: {}, isConnected: true, kids: new Set(), append(one) { this.kids.add(one); one.parentNode = this } })
  Object.assign(globalThis, {
    HTMLCanvasElement,
    document: {
      body: { hasAttribute: () => page.dark }, createElement: () => new HTMLCanvasElement(), get hidden() { return page.hidden },
      addEventListener: (_, fn) => page.watched.add(fn), removeEventListener: (_, fn) => page.watched.delete(fn),
    },
    matchMedia: () => ({ get matches() { return page.calm }, addEventListener: (_, fn) => page.heard.add(fn), removeEventListener: (_, fn) => page.heard.delete(fn) }),
    IntersectionObserver: class { constructor(tell) { this.tell = tell } observe(target) { this.all = [...this.all ?? [], target]; page.see = isIntersecting => this.tell(this.all.map(one => ({ target: one, isIntersecting }))) } unobserve(target) { this.all = this.all.filter(one => one !== target) } },
    requestAnimationFrame: fn => page.frames.push(fn),
    ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4) } },
    SMOKE_WORKER: worker && 'the script',
    Worker: class { constructor() { this.news = []; this.act = worker?.(); page.workers.push(this) } postMessage(news, given) { assert.ok(!this.ended); this.news.push(news); if (news.add) assert.deepEqual(given, [news.add[1]]); this.act?.(news) } terminate() { this.ended = true } },
    URL: { createObjectURL: () => { page.urls++; return 'blob:' }, revokeObjectURL: () => { page.urls-- } },
  })
  let clock = 1000
  /** Runs `n` frames, if any are asked for; how many pictures were painted. */
  page.play = n => { const from = page.painted; for (let i = 0; i < n; i++) { clock += 40; for (const fn of page.frames.splice(0)) fn(clock) } return page.painted - from }
  try { run(page) } finally {
    quench()
    for (const [key, own] of Object.entries(was)) if (own) Object.defineProperty(globalThis, key, own); else delete globalThis[key]
  }
}

test('one smoke in every place: only in view, still under Reduce Motion, and nothing left behind', () => onPage(page => {
  const { play } = page, one = smoke(), a = page.place(), b = page.place()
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

  page.see(true); play(1); page.hidden = true
  for (const fn of page.watched) fn()
  play(1)
  assert.equal(play(3) + page.frames.length, 0, 'nor on a hidden page')
  page.hidden = false
  for (const fn of page.watched) fn()
  assert.ok(play(3) >= 2, 'it goes on when the page is back')

  page.calm = true
  for (const fn of page.heard) fn()
  assert.equal(play(5), 1, 'one still picture')
  page.dark = false; one.show('think', [b])
  assert.equal(play(3), 1, 'and one for the other theme')
  one.show(undefined)
  assert.deepEqual([b.kids.size, page.heard.size, page.watched.size, play(3)], [0, 0, 0, 0])
  one.show('think', [b]); page.see(true)
  assert.equal(play(3), 1, 'the same work again, in a new canvas')
  one.show('think', [a]); page.see(true)
  assert.equal(play(3), 1, 'another row in its place')
  page.calm = false
  for (const fn of page.heard) fn()
  assert.ok(play(5) >= 4, 'and it moves again')
  one.show(undefined)
}))

test('a worker draws it, told once of each change and in an order it can follow', () => onPage(page => {
  const one = smoke(), a = page.place(), b = page.place()
  one.show('think', [a]); page.see(true)
  one.show('think', [a]); one.show('look', [a, b]); one.show(undefined)
  const [worker, ...more] = page.workers, words = worker.news.map(({ id, ...news }) => Object.keys(news)[0])
  assert.deepEqual([more.length, words], [0, ['kind', 'add', 'seen', 'kind', 'add', 'drop', 'drop', 'over']])
  assert.equal(new Set(worker.news.map(news => news.id)).size, 1)
  worker.onmessage()
  assert.equal(page.urls, 0)
  one.show('do', [a]); page.see(true)
  assert.ok(page.play(4) >= 3, 'the same drawing, from what it was told')
  assert.equal(page.workers.length, 1, 'one worker for the page')
}, drawer))

test('a worker that fails gives its places back to the page, once, and does not end the next one', () => onPage(page => {
  const one = smoke(), a = page.place()
  one.show('think', [a]); page.see(true)
  const [first] = page.workers, [lost] = a.kids
  first.onerror()
  assert.deepEqual([first.ended, page.urls, a.kids.size, a.kids.has(lost)], [true, 0, 1, false])
  page.see(true)
  assert.ok(page.play(4) >= 3, 'drawn in the page')
  const [now] = a.kids
  first.onerror()
  assert.ok(a.kids.has(now), 'a second error changes nothing')
  one.show(undefined); quench()

  one.show('think', [a])
  assert.equal(page.workers.length, 2, 'on again: a new worker')
  first.onerror()
  assert.ok(!page.workers[1].ended)
  one.show(undefined)
}, () => undefined))
