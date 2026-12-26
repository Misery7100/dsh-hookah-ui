// Spec 0049 rows 1 and 3: the smoke of each kind of work, and the change from one into the next.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { H, SMOKES, THIN, W, air, draw, drawer, quench, smoke } from '../src/client/smoke.js'
import { groupOf } from '../src/client/work.js'

const KINDS = Object.keys(SMOKES), SEEDS = [0, 3, 12.3, 48.7, 95.1]
const area = puffs => puffs.reduce((sum, { r }) => sum + r * r, 0)
/** The smoke of `kind` at each tenth of a second from 0.4 s on. */
const seen = (kind, seed, long = 14) => Array.from({ length: (long - 0.4) * 10 }, (_, i) => SMOKES[kind](0.4 + i / 10, Infinity, seed))

test('every group has its smoke', () => {
  for (const kind of ['thinking', 'read', 'write', 'commands', 'subagents', 'questions']) assert.ok(SMOKES[groupOf(kind)], kind)
})

test('no puff leaves the picture, and there is always some smoke', () => {
  for (const kind of KINDS) for (const seed of SEEDS) for (const puffs of seen(kind, seed)) {
    for (const { x, y, r } of puffs) assert.ok(r >= 0 && x - r * THIN > 0.02 && x + r * THIN < 0.98 && y - r * THIN > 0.02 && y + r * THIN < H / W - 0.02, `${kind}, seed ${seed}: ${x} ${y} ${r}`)
    assert.ok(area(puffs) > 0.002, `${kind}, seed ${seed}: ${area(puffs)}`)
  }
})

test('the shapes differ: writing lies low, running widens to the upper right, the rest rises', () => {
  const middle = puffs => puffs.reduce((sum, { y, r }) => sum + y * r * r, 0) / area(puffs)
  for (const puffs of seen('write', 3).slice(20)) assert.ok(middle(puffs) > 0.3 && middle(puffs) < 0.45, `writing at ${middle(puffs)}`)
  const climb = kind => { const all = seen(kind, 3).slice(20).map(middle); return Math.max(...all) - Math.min(...all) }
  for (const kind of ['think', 'look', 'delegate']) assert.ok(climb(kind) > 3 * climb('write'), `${kind} rises: ${climb(kind)}, writing ${climb('write')}`)
  const all = seen('do', 3).slice(20).flat(), near = all.filter(p => p.x < 0.25), far = all.filter(p => p.x > 0.5), mean = (list, key) => list.reduce((sum, p) => sum + p[key], 0) / list.length
  assert.ok(mean(far, 'r') > 2 * mean(near, 'r') && mean(far, 'y') > mean(near, 'y') + 0.1)
})

test('a change of work lets the old puffs shrink away while the new begin, at any moment and without a gap', () => {
  for (const from of KINDS) for (const to of KINDS) if (from !== to) for (let at = 2.5; at < 5.7; at += 0.17) {
    const one = air(3), what = `${from} to ${to} after ${at} s`
    one.set(from); one.step(at)
    const old = one.puffs()
    one.set(to)
    assert.deepEqual(one.puffs(), old, 'nothing changes at once')
    for (let i = 1; i < 30; i++) {
      one.step()
      const now = one.puffs()
      if (area(old) > 0.004) assert.ok(now.some(p => p.r * 30 > 0.5), `${what}: nothing to see after ${i} pictures`)
      if (i > 15) assert.equal(now.length, SMOKES[to](i / 30, Infinity, 3).filter(p => p.r > 0.004).length, `${what}: only the new`)
    }
  }
})

test('no ring is thrown after its work has ended', () => {
  for (const kind of KINDS) for (let until = 4; until < 8.2; until += 0.05) {
    const last = SMOKES[kind](until, until, 3).length
    for (let t = until; t < until + 0.5; t += 0.05) assert.ok(SMOKES[kind](t, until, 3).length <= last + (kind === 'look' || kind === 'delegate' ? 0 : 1), `${kind}, ended at ${until}, ${t}`)
  }
})

test('work that changes twice at once is one change', () => {
  const one = air(3), two = air(3)
  for (const it of [one, two]) { it.set('do'); it.step(2) }
  one.set('look'); two.set('think'); two.set('look')
  one.step(0.7); two.step(0.7)
  assert.deepEqual(one.puffs(), two.puffs())
  assert.ok(one.puffs().length)
})

test('a late picture is not a slower smoke', () => {
  const one = air(3), two = air(3)
  for (const it of [one, two]) it.set('do')
  for (let i = 0; i < 64; i++) one.step(1 / 32)
  for (let i = 0; i < 8; i++) two.step(1 / 4)
  assert.deepEqual(one.puffs(), two.puffs())
})

test('it is drawn in tones apart from the page, light on a dark one and darker on a light one', () => {
  const tones = theme => { const out = []; draw({ set fillStyle(tone) { out.push(parseInt(tone.slice(1, 3), 16)) }, clearRect() {}, beginPath() {}, moveTo() {}, arc() {}, fill() {} }, SMOKES.do(3, Infinity, 3), theme); return out }
  assert.ok(Math.min(...tones('dark')) > 0x80)
  assert.ok(Math.max(...tones('light')) < 0xd8)
})

test('what waits for the user is a question mark in amber that stays in its place', () => {
  const [first, ...rest] = seen('wait', 3).slice(6)
  for (const now of rest) now.forEach((p, i) => assert.ok(Math.hypot(p.x - first[i].x, p.y - first[i].y) < 0.04 && p.r > 0.045, `puff ${i}`))
  for (const now of rest) { const [stem, dot] = now.slice(-2); assert.ok(stem.y - dot.y > stem.r + dot.r, 'its dot stands apart') }
  const tones = (theme, puffs) => { const out = new Set(); draw({ set fillStyle(tone) { out.add(tone) }, clearRect() {}, beginPath() {}, moveTo() {}, arc() {}, fill() {} }, puffs, theme); return out }
  for (const theme of ['dark', 'light']) {
    const ash = tones(theme, SMOKES.do(3, Infinity, 3)), amber = tones(theme, first)
    for (const tone of amber) { const [r, g, b] = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16)); assert.ok(r > g && g > b && r - b > 70, tone) }
    assert.deepEqual(tones(theme, [...first, ...SMOKES.do(3, Infinity, 3)]), new Set([...ash, ...amber]), 'each in its own while one turns into the other')
  }
})

test('the first puff and the first ring come at once', () => {
  for (const kind of KINDS) for (const seed of SEEDS) assert.ok(area(SMOKES[kind](0.35, Infinity, seed)) > 0.001, kind)
})

/** A page as far as the smoke needs one. `worker`: what a worker made from the script does with a message. */
function onPage(run, worker) {
  const page = { calm: false, dark: true, hidden: false, frames: [], painted: 0, arcs: 0, heard: new Set(), watched: new Set(), workers: [], urls: 0 }
  const was = Object.fromEntries(['document', 'matchMedia', 'IntersectionObserver', 'requestAnimationFrame', 'HTMLCanvasElement', 'Worker', 'SMOKE_WORKER', 'URL'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  const brush = () => ({ clearRect() { page.painted++ }, beginPath() {}, moveTo() {}, arc() { page.arcs++ }, fill() {} })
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
  for (const kind of [...KINDS.slice(1), 'think']) { page.arcs = 0; one.show(kind, [a]); page.see(true); assert.equal(play(3), 1, `${kind} stands still`); assert.ok(page.arcs > 12, `${kind}: ${page.arcs}`) }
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
