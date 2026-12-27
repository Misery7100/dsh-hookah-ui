// Spec 0049 rows 1-3 and 6: what the agent does is a small moving picture beside its words. Here is the smoke, drawn as
// Mr. Coal is: round puffs under one light from the upper left, in the warm greys of his ash, or in amber where it asks
// something; lengths are in widths of the picture, y upwards. Subagents are a thing, not smoke (things.js).
import { clamp, ease } from '../coal/figure.js'
import { THINGS } from './things.js'

/** The picture's own pixels, nearly four for each of the page's. */
export const W = 90, H = 102
const HIGH = H / W, TAU = Math.PI * 2, S = Math.sin, C = Math.cos
const rnd = n => { const v = S(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** Seconds the old puffs take to shrink away when the work changes. */
const GONE = 0.5

/** Rings of `n` puffs, one every `every` seconds; `at` is how the ring `g` flies. */
const rings = ({ every, life, n, at }) => (t, until, seed) => {
  const out = []
  for (let g = Math.max(0, Math.ceil((t - life - 1) / every)); g * every <= Math.min(t, until); g++) {
    const o = at(g), from = g * every, a = t - from
    if (a <= 0 || a >= life || from >= until) continue
    const far = (1 - Math.exp(-0.55 * a)) / 0.55, R = o.r0 + (o.r1 - o.r0) * (1 - Math.exp(-1.3 * a)), left = ease(a / 0.2) * (1 - ease((a / life - 0.5) / 0.5)), own = seed + g * 2.1
    for (let i = 0; i < n; i++) {
      // Not every ring is as thick all round, and it breaks up at one side first.
      const w = i / n * TAU + a * 0.35, x = R * C(w), y = R * S(w) * o.flat
      const r = o.thick * (1 + 0.17 * S(w * 3 + own) + 0.12 * S(w * 5 - own)) * (1 + a * 0.25) * clamp(left * 1.35 - 0.35 * (0.5 + 0.5 * S(w * 2 + own)))
      out.push({ x: o.x + o.vx * far + x * C(o.turn) - y * S(o.turn), y: o.y + o.vy * far + x * S(o.turn) + y * C(o.turn), r })
    }
  }
  return out
}
/** Single puffs, `rate` a second while `blows`: `from` says how the `n`th begins, `path` where it is after `a` seconds. */
const breath = ({ rate, life, blows = () => true, from, path, size = () => 1 }) => (t, until, seed) => {
  const out = []
  for (let n = Math.max(0, Math.ceil((t - life) * rate)); n <= Math.min(t, until) * rate; n++) {
    const at = n / rate, a = t - at
    if (!blows(at)) continue
    const p = { n, h: rnd(seed + n * 1.7) - 0.5, q: rnd(seed + n * 3.1 + 5) - 0.5 }
    Object.assign(p, from(at, p))
    const [x, y] = path(p, a)
    out.push({ x, y, r: (p.r0 + (p.r1 - p.r0) * (1 - Math.exp(-1.7 * a))) * ease(a / 0.18) * (1 - ease((a / life - 0.5) / 0.5)) * size(p, a) })
  }
  return out
}

/** Strokes of `n` puffs, one begun every `every` seconds and drawn in `takes`: `at` is where the puff at `s` of the `m`th is, `a` seconds old. */
const strokes = (t, until, { every, n, takes, life, r, stays, grows }, at) => {
  const out = []
  for (let m = Math.max(0, Math.floor((t - takes - life) / every)); m * every <= Math.min(t, until); m++) for (let i = 0; i < n; i++) {
    const s = i / (n - 1), born = m * every + s * takes, a = t - born
    if (a <= 0 || a >= life || born > until) continue
    const [x, y] = at(s, a, m)
    out.push({ x, y, r: r * (1 + grows * a + 0.12 * S(i * 1.9 + m)) * ease(a / 0.13) * (1 - ease((a - stays) / (life - stays))) })
  }
  return out
}

/** The line of a question mark, and its dot. */
const MARK = [[0.36, 0.5], [0.375, 0.565], [0.43, 0.615], [0.5, 0.63], [0.57, 0.61], [0.615, 0.555], [0.61, 0.49], [0.565, 0.435], [0.515, 0.385], [0.5, 0.33], [0.5, 0.17]]

/**
 * By working group (work.js): the puffs `t` seconds after it began, the oldest first, if none came after `until`.
 * @type {Record<string, (t: number, until: number, seed: number) => { x: number, y: number, r: number, ask?: boolean }[]>}
 */
export const SMOKES = {
  // One slow breath, then a rest.
  think: breath({
    rate: 9, life: 2.8, blows: at => at % 3.2 < 1.4,
    from: (at, { q }) => ({ late: at % 3.2, r0: 0.05, r1: 0.15 + 0.07 * q }),
    path: (p, a) => [0.5 + p.h * 0.32 * ease(a / 1.2), 0.21 + 0.42 * (1 - Math.exp(-a * 1.1)) + p.q * 0.12 * ease(a) - p.late * 0.05],
  }),
  // Rings, left and right in turn: a steady beat while a command takes its time.
  do: rings({
    every: 1.6, life: 2.3, n: 24,
    at: g => ({ x: g % 2 ? 0.55 : 0.45, y: 0.22, vx: g % 2 ? 0.07 : -0.07, vy: 0.46, r0: 0.07, r1: 0.18, thick: 0.05, flat: 0.78, turn: g % 2 ? -0.5 : 0.35 }),
  }),
  // It reads: a wisp runs along three lines, one after another.
  look: (t, until) => strokes(t, until, { every: 1.2, n: 24, takes: 1.1, life: 2.1, r: 0.062, stays: 0.7, grows: 0 }, (s, a, m) => [0.14 + 0.7 * s + 0.02 * a, [0.6, 0.39, 0.18][m % 3] + 0.014 * S(s * 8 + m)]),
  // It writes: a thread draws loops from left to right, as a pen does.
  write: (t, until) => strokes(t, until, { every: 3, n: 70, takes: 2.4, life: 2.4, r: 0.039, stays: 1.3, grows: 0.15 }, (s, a) => [0.15 + 0.66 * s - 0.1 * S(s * TAU * 3), 0.4 - 0.17 * C(s * TAU * 3) + 0.02 * a * a]),
  // It asks: a question mark that stays and sways a little.
  wait: (t, until) => MARK.map(([x, y], i) => ({
    ask: true, x: x + 0.008 * S(t * 1.6 + i * 0.7), y: y + 0.008 * C(t * 1.3 + i * 0.6),
    r: i * 0.05 < until ? (0.058 + 0.008 * S(t * 1.9 + i * 0.9)) * ease((t - i * 0.05) / 0.3) : 0,
  })),
}
/** What Reduce Motion shows of each: the seconds after it began. */
const STILL = { think: 1.5, look: 3.4, do: 2.3, delegate: 2.6, write: 2.6, wait: 2 }

/** The smoke of one conversation. `seed` makes it the same every time. */
export function air(seed = Math.random() * 99) {
  let now = 0, runs = []
  return {
    /** What is breathed out from now on. */
    set(kind) {
      // Changed again within one picture: it takes the other's place.
      runs = runs.filter(run => run.from < now)
      for (const run of runs) run.until ??= now
      runs.push({ kind, from: now })
    },
    step(seconds = 1 / 30) {
      now += seconds
      runs = runs.filter(run => run.until === undefined || now - run.until < GONE)
    },
    /** All puffs there are, the oldest first. */
    puffs: () => runs.flatMap(({ kind, from, until = Infinity }) => {
      const left = 1 - ease((now - until) / GONE)
      return SMOKES[kind]?.(now - from, until - from, seed).map(p => ({ ...p, r: p.r * left })) ?? []
    }).filter(p => p.r > 0.004),
    /** The things there are, `t` seconds after each began and how `big` it is: one that goes shrinks as the smoke does. */
    things: () => runs.filter(({ kind }) => THINGS[kind]).map(({ kind, from, until = Infinity }) => ({ kind, t: now - from, big: ease((now - from) / 0.35) * (1 - ease((now - until) / GONE)) })),
  }
}

/** How far the thin smoke reaches past a puff. */
export const THIN = 1.28
/** His ash by theme: the side to the light, the body, the underside, and what is thin round it. */
const TONES = { dark: ['#d3c7b9', '#b1a59a', '#8f837a', '#8f8882'], light: ['#cdc4bb', '#b5aba2', '#9b9087', '#a39c96'] }
/** The same of --hui-amber. */
const ASK = { dark: ['#f0c777', '#d99f38', '#a97722', '#d99f38'], light: ['#d9a441', '#b67a12', '#8a5606', '#c08a2c'] }
/** Each tone is one shape made of all puffs, a little smaller and nearer to the light than the one below it. */
export function draw(brush, puffs, theme, things = []) {
  const layer = (some, tone, big, dx, dy, alpha = 1) => {
    brush.globalAlpha = alpha
    brush.fillStyle = tone
    brush.beginPath()
    for (const p of some) { const x = (p.x + dx * p.r) * W, y = (HIGH - p.y + dy * p.r) * W, r = p.r * big * W; brush.moveTo(x + r, y); brush.arc(x, y, r, 0, TAU) }
    brush.fill()
  }
  brush.clearRect(0, 0, W, H)
  for (const [tones, some] of [[TONES, puffs.filter(p => !p.ask)], [ASK, puffs.filter(p => p.ask)]]) {
    if (!some.length) continue
    const [lit, body, under, thin] = tones[theme]
    layer(some, thin, THIN, 0, 0, 0.22)
    layer(some, under, 1, 0, 0)
    layer(some, body, 0.86, -0.08, -0.15)
    layer(some, lit, 0.55, -0.2, -0.36)
  }
  brush.globalAlpha = 1
  for (const { kind, t, big } of things) {
    if (big < 0.02) continue
    brush.save()
    brush.scale(W / 30, W / 30)
    // From the middle of its slot.
    brush.translate(15, 23); brush.scale(big, big); brush.translate(-15, -23)
    THINGS[kind](brush, t, theme)
    brush.restore()
  }
}

/**
 * Draws every conversation's smoke into the canvases it is given. It knows no page, so it runs in a worker as well.
 * @returns {(news: { id: number, over?: boolean, kind?: string, theme?: string, calm?: boolean, hidden?: boolean, add?: [number, HTMLCanvasElement | OffscreenCanvas], drop?: number, seen?: [number, boolean][] }) => void}
 */
export function drawer() {
  const all = new Map()
  const put = one => { const puffs = one.air.puffs(), things = one.air.things(); for (const brush of one.brushes.values()) draw(brush, puffs, one.theme, things) }
  /** Under Reduce Motion: the same moment of each kind of work. */
  const still = one => {
    const key = `${one.kind} ${one.theme}`
    if (key === one.drawn) return
    one.drawn = key
    one.air = air(7)
    one.air.set(one.kind)
    one.air.step(STILL[one.kind])
    put(one)
  }
  const frame = one => now => {
    one.frame = undefined
    if (one.over || one.hidden || !one.seen.size) return
    if (one.calm) { still(one); return }
    one.drawn = undefined
    one.frame = requestAnimationFrame(one.next)
    const gone = now - one.last
    if (gone < 1000 / 30 - 4) return
    one.last = now
    // After a longer gap it goes on where it was, so that no change of work is skipped.
    one.air.step(Math.min(gone / 1000, 0.25))
    put(one)
  }
  return ({ id, over, kind, theme, calm, hidden, add, drop, seen = [] }) => {
    let one = all.get(id)
    if (over) { if (one) one.over = true; all.delete(id); return }
    if (!one) { one = { air: air(), brushes: new Map(), seen: new Set(), last: 0 }; one.next = frame(one); all.set(id, one) }
    if (kind !== undefined && kind !== one.kind) one.air.set(one.kind = kind)
    if (theme !== undefined) Object.assign(one, { theme, calm, hidden })
    if (add) { one.brushes.set(add[0], add[1].getContext('2d')); one.drawn = undefined }
    if (drop !== undefined) { one.brushes.delete(drop); one.seen.delete(drop) }
    for (const [n, is] of seen) if (is && one.brushes.has(n)) one.seen.add(n); else one.seen.delete(n)
    one.frame ??= requestAnimationFrame(one.next)
  }
}

// dsh draws a changed transcript for up to half a second on a phone, just when the work changes; the smoke would stand
// still with the page. plugins/ui/build.mjs puts `drawer` as a worker's own script into SMOKE_WORKER; where the page may not start
// one, it is drawn here.
let worker, own, count = 0
const alive = new Set()
const inWorker = () => {
  if (worker !== undefined) return worker !== null
  worker = null
  if (typeof SMOKE_WORKER !== 'string' || !HTMLCanvasElement.prototype.transferControlToOffscreen) return false
  try {
    const url = URL.createObjectURL(new Blob([SMOKE_WORKER], { type: 'text/javascript' })), mine = new Worker(url)
    worker = mine
    mine.onmessage = () => URL.revokeObjectURL(url)
    mine.onerror = () => {
      URL.revokeObjectURL(url)
      mine.terminate()
      // Several can come from one that fails, and one from before it was ended.
      if (worker !== mine) return
      worker = null
      for (const again of [...alive]) again()
    }
  } catch { worker = null }
  return worker !== null
}
const tell = (news, transfer) => { if (inWorker()) worker.postMessage(news, transfer ?? []); else (own ??= drawer())(news) }
/** Ends the worker, when nothing shows smoke any more. */
export const quench = () => { worker?.terminate(); worker = own = undefined }

/**
 * One conversation's smoke, drawn into every place that shows its sign.
 * @returns {{ show(kind: string | undefined, places?: Element[]): void }} Without a kind the smoke is gone.
 */
export function smoke() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), pictures = new Map()
  let kind, id, told, at = []
  const eye = new IntersectionObserver(all => {
    if (id !== undefined) tell({ id, seen: all.map(({ target, isIntersecting }) => [+target.dataset.huiSmoke, isIntersecting]) })
  })
  const leave = place => { const canvas = pictures.get(place); eye.unobserve(canvas); tell({ id, drop: +canvas.dataset.huiSmoke }); canvas.remove(); delete place.dataset.huiSmoking; pictures.delete(place) }
  /** What is shown, where it differs from what was told last. */
  const say = () => {
    const theme = document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light', key = `${kind} ${theme} ${calm.matches} ${document.hidden}`
    if (key === told) return
    told = key
    tell({ id, kind, theme, calm: calm.matches, hidden: document.hidden })
  }
  const end = () => {
    for (const place of [...pictures.keys()]) leave(place)
    if (id !== undefined) tell({ id, over: true })
    kind = id = told = undefined
    calm.removeEventListener('change', say)
    document.removeEventListener('visibilitychange', say)
    alive.delete(again)
  }
  const again = () => { const was = kind; end(); show(was, at) }
  const show = (next, places = []) => {
    if (next === undefined) { end(); return }
    at = places
    if (id === undefined) { id = ++count; calm.addEventListener('change', say); document.addEventListener('visibilitychange', say); alive.add(again) }
    for (const place of [...pictures.keys()]) if (!place.isConnected || !places.includes(place)) leave(place)
    kind = next
    say()
    for (const place of places) {
      // React may have emptied a place it has kept.
      const had = pictures.get(place)
      if (had?.parentNode === place) continue
      const canvas = had ?? document.createElement('canvas')
      if (!had) {
        canvas.width = W; canvas.height = H; canvas.dataset.huiSmoke = ++count; canvas.setAttribute('aria-hidden', 'true')
        pictures.set(place, canvas)
        const brush = inWorker() ? canvas.transferControlToOffscreen() : canvas
        tell({ id, add: [count, brush] }, [brush])
        eye.observe(canvas)
      }
      place.dataset.huiSmoking = ''
      place.append(canvas)
    }
  }
  return { show }
}
