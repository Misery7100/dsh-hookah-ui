// Spec 0049 rows 1 and 3: the picture of each kind of work, smoke or a thing, and the change from one into the next.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { H, SMOKES, THIN, W, air, draw, drawer, quench, smoke } from '../src/client/smoke.js'
import { THINGS } from '../src/client/things.js'
import { groupOf } from '../src/client/work.js'

const KINDS = Object.keys(SMOKES), SEEDS = [0, 3, 12.3, 48.7, 95.1]
/** All of them, the smoke first. */
const EVERY = [...KINDS, ...Object.keys(THINGS)]
const area = puffs => puffs.reduce((sum, { r }) => sum + r * r, 0)
/** The smoke of `kind` at each tenth of a second from 0.4 s on. */
const seen = (kind, seed, long = 14) => Array.from({ length: (long - 0.4) * 10 }, (_, i) => SMOKES[kind](0.4 + i / 10, Infinity, seed))

/** What a brush is told, and how far on the picture it paints: [left, top, right, bottom] in its own pixels. */
function recorder() {
  const told = [], box = [Infinity, Infinity, -Infinity, -Infinity], kept = []
  let m = [1, 0, 0, 1, 0, 0]
  const by = n => { const [a, b, c, d, e, f] = m, [g, h, i, j, k, l] = n; m = [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f] }
  const dot = (x, y) => { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Y) }
  const own = {
    save: () => kept.push(m), restore: () => { m = kept.pop() }, translate: (x, y) => by([1, 0, 0, 1, x, y]), scale: (x, y) => by([x, 0, 0, y, 0, 0]), rotate: a => by([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    moveTo: dot, lineTo: dot, arc: (x, y, r) => { dot(x - r, y - r); dot(x + r, y + r) }, ellipse: (x, y, a, b) => { dot(x - a, y - b); dot(x + a, y + b) },
    createLinearGradient: () => ({ addColorStop: (at, tone) => { assert.ok(at >= 0 && at <= 1, at); told.push(tone) } }),
  }
  const brush = new Proxy({}, { get: (_, name) => (...given) => { told.push([name, ...given]); assert.ok(given.every(one => typeof one !== 'number' || Number.isFinite(one)), `${name} ${given}`); return own[name]?.(...given) }, set: (_, name, value) => { told.push([name, value]); assert.doesNotMatch(String(value), /NaN|undefined/); return true } })
  return { brush, told, box, kept }
}
/** `kind` alone, `t` seconds after it began. */
const alone = (kind, t, theme = 'dark') => { const one = air(3), seen = recorder(); one.set(kind); one.step(t); draw(seen.brush, one.puffs(), theme, one.things()); return seen }

test('every group has its picture, and it is one: smoke or a thing', () => {
  for (const kind of ['thinking', 'read', 'write', 'commands', 'subagents', 'questions']) assert.ok(!SMOKES[groupOf(kind)] !== !THINGS[groupOf(kind)], kind)
  assert.deepEqual(Object.keys(THINGS), ['delegate'])
})

test('a thing stays in the picture at every moment, in both themes, and leaves the brush as it was', () => {
  for (const kind of Object.keys(THINGS)) for (const theme of ['dark', 'light']) for (let t = .05; t < 11; t += .07) {
    const { box, kept } = alone(kind, t, theme)
    assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= W && box[3] <= H, `${kind} after ${t.toFixed(2)} s: ${box.map(v => v.toFixed(1))}`)
    assert.equal(kept.length, 0)
  }
})

test('subagents: one coal comes at the left, one at the right, a third jumps onto both, and it begins anew', () => {
  // Every coal has one crack: where the crack ends is where the coal stands.
  const feet = t => { const all = [], { told } = alone('delegate', t); let at; for (const [name, x, y] of told) { if (name === 'lineTo') at = [x, y]; if (name === 'stroke') all.push(at) } return all.sort((a, b) => a[0] - b[0]) }
  assert.deepEqual([.4, .9, 2.5, 4.4, 5].map(t => feet(t).length), [1, 2, 3, 1, 2])
  assert.ok(feet(.4)[0][0] < 10 && feet(.9)[1][0] > 18)
  const [left, top, right] = feet(2.5)
  assert.ok(top[1] < left[1] - 8 && left[1] === right[1] && top[0] > left[0] && top[0] < right[0])
  // It comes from the floor and flies higher than where it lands, without a leap.
  let last, high = 99
  for (let t = 1.3; t < 2.4; t += 1 / 30) { const all = feet(t); if (all.length < 3) continue; const [, [, y]] = all; high = Math.min(high, y); assert.ok(last === undefined || Math.abs(y - last) < 3, `${t}: ${last} to ${y}`); last = y }
  assert.ok(high < top[1] - 2, `${high} over ${top[1]}`)
  // It jumps up from behind them: at first it is drawn before they are, above them after.
  const order = t => { const { told } = alone('delegate', t), all = []; let x; for (const [name, a] of told) { if (name === 'lineTo') x = a; if (name === 'stroke') all.push(x) } return all.findIndex(x => x > 12 && x < 18) }
  assert.deepEqual([order(1.3), order(1.6)], [0, 2])
  // One round goes over into the next: there is always a good piece of a coal.
  const wide = t => { let most = 0, x0 = 99, x1 = 0; for (const [name, x] of alone('delegate', t).told) { if (name === 'beginPath') { x0 = 99; x1 = 0 } if (name === 'moveTo' || name === 'lineTo') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); most = Math.max(most, x1 - x0) } } return most }
  for (let t = .3; t < 12; t += .02) assert.ok(wide(t) > 2, `${t.toFixed(2)}: ${wide(t)}`)
  // They go into the middle, not each where it stands.
  const [a, b, c] = feet(3.95)
  assert.ok(c[0] - a[0] < 5 && a[0] > 8 && Math.abs(a[1] - b[1]) < 4, `${[a, b, c]}`)
  // They stand still while they stand, and nothing on them glows.
  const seen = t => JSON.stringify(alone('delegate', t).told, (_, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v)
  assert.equal(seen(3.2), seen(3.69))
  for (const [name, tone] of alone('delegate', 3).told) if (name === 'fillStyle') { const [r, , b] = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16)); assert.ok(r - b < 24, tone) }
})

test('reading runs along lines, one below the other; writing draws loops from left to right', () => {
  // The youngest puff is where the smoke is being drawn.
  const tip = (kind, t) => { const now = SMOKES[kind](t, Infinity, 3), before = SMOKES[kind](t, t - .06, 3); return now.length > before.length ? now[now.length - 1] : undefined }
  const lines = [0, 1, 2].map(m => [.3, .6, .9].map(a => tip('look', 1.2 * m + a)))
  for (const line of lines) assert.ok(line[0].x < line[1].x && line[1].x < line[2].x && Math.abs(line[0].y - line[2].y) < .05)
  assert.ok(lines[0][1].y > lines[1][1].y + .15 && lines[1][1].y > lines[2][1].y + .15)
  const pen = Array.from({ length: 22 }, (_, i) => tip('write', 3.1 + i / 10)).filter(Boolean), turns = pen.slice(2).filter((p, i) => (p.y - pen[i + 1].y) * (pen[i + 1].y - pen[i].y) < 0).length
  assert.ok(pen.at(-1).x > pen[0].x + .4 && turns >= 4, `${turns} turns`)
})

test('no puff leaves the picture, and there is always some smoke', () => {
  for (const kind of KINDS) for (const seed of SEEDS) for (const puffs of seen(kind, seed)) {
    for (const { x, y, r } of puffs) assert.ok(r >= 0 && x - r * THIN > 0.02 && x + r * THIN < 0.98 && y - r * THIN > 0.02 && y + r * THIN < H / W - 0.02, `${kind}, seed ${seed}: ${x} ${y} ${r}`)
    assert.ok(area(puffs) > 0.002, `${kind}, seed ${seed}: ${area(puffs)}`)
  }
})

test('smoke rises, but for the question mark', () => {
  const middle = puffs => puffs.reduce((sum, { y, r }) => sum + y * r * r, 0) / area(puffs)
  const climb = kind => { const all = seen(kind, 3).slice(20).map(middle); return Math.max(...all) - Math.min(...all) }
  for (const kind of ['think', 'do']) assert.ok(climb(kind) > 5 * climb('wait'), `${kind} rises: ${climb(kind)}, waiting ${climb('wait')}`)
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
    for (let t = until; t < until + 0.5; t += 0.05) assert.ok(SMOKES[kind](t, until, 3).length <= last + (kind === 'do' ? 0 : 1), `${kind}, ended at ${until}, ${t}`)
  }
})

test('a thing grows where another shrinks away, and one of them is always there', () => {
  for (const from of EVERY) for (const to of EVERY) if (from !== to && (THINGS[from] || THINGS[to])) {
    const one = air(3), what = `${from} to ${to}`
    one.set(from); one.step(2.5)
    const old = one.things()
    one.set(to)
    assert.deepEqual(one.things().filter(thing => thing.kind === from), old, 'nothing changes at once')
    let was = old[0]?.big ?? 0, came = 0
    for (let i = 1; i < 30; i++) {
      one.step()
      const all = one.things(), goes = all.find(thing => thing.kind === from)?.big ?? 0, comes = all.find(thing => thing.kind === to)?.big ?? 0
      if (THINGS[from]) assert.ok(goes <= was && was - goes < .15, what)
      if (THINGS[to]) assert.ok(comes >= came && comes - came < .2, what)
      if (THINGS[from] && THINGS[to]) assert.ok(Math.max(goes, comes) > .5, `${what}: ${goes} and ${comes} after ${i} pictures`)
      if (i > 15) assert.ok(goes === 0 && (!THINGS[to] || comes === 1), what)
      was = goes; came = comes
    }
  }
})

test('work that changes twice at once is one change', () => {
  const one = air(3), two = air(3)
  for (const it of [one, two]) { it.set('do'); it.step(2) }
  one.set('think'); two.set('look'); two.set('think')
  one.step(0.7); two.step(0.7)
  assert.deepEqual([one.puffs(), one.things()], [two.puffs(), two.things()])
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
  const page = { calm: false, dark: true, hidden: false, frames: [], painted: 0, fills: 0, heard: new Set(), watched: new Set(), workers: [], urls: 0 }
  const was = Object.fromEntries(['document', 'matchMedia', 'IntersectionObserver', 'requestAnimationFrame', 'HTMLCanvasElement', 'Worker', 'SMOKE_WORKER', 'URL'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  const brush = () => new Proxy({}, { get: (_, name) => () => { if (name === 'clearRect') page.painted++; if (name === 'fill') page.fills++; if (name === 'createLinearGradient') return { addColorStop() {} } }, set: () => true })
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
  for (const kind of [...EVERY.slice(1), 'think']) { page.fills = 0; one.show(kind, [a]); page.see(true); assert.equal(play(3), 1, `${kind} stands still`); assert.ok(page.fills > 3, `${kind}: ${page.fills}`) }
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
