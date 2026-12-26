// Spec 0049 rows 1-3: what the agent does is hookah smoke beside its words. A small fluid on a grid, lit from the upper
// left; each kind of work breathes out into the same air in another way. Lengths are in widths of the picture, y upwards.
import { clamp, ease } from '../coal/figure.js'

/** The grid, and the picture's own pixels: two for each of the page's. */
export const W = 60, H = 68
const N = W * H, TAU = Math.PI * 2
/** The shapes were found on a grid of 88. */
const FINE = 88 / W, DEEP = 0.9 ** FINE
const RANDOM = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s) })
const hash = (i, j) => RANDOM[(i * 1619 + j * 3119) & 4095]
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}
const field = () => new Float32Array(N)
/** How much faster the air's smoke thins out near the edges, so that it is gone before the picture ends. Rings fade by age. */
const RIM = Float32Array.from({ length: N }, (_, k) => {
  const i = k % W, j = Math.floor(k / W)
  return Math.max(7 * (1 - ease(j / (H * 0.28))), 7 * ease((i / W - 0.68) / 0.32), 4 * (1 - ease(i / 9)), 6 * (1 - ease((H - 1 - j) / 11)))
})

/**
 * By working group (work.js). `air`: how smoke rises, swirls and is roughed up, seconds it lasts, how fast it thins; `wind`
 * to the right, and the height `lie` it is drawn to, `hold` as strongly. `play` is called for each step.
 */
export const SMOKES = {
  // Deep puffs, one slow breath at a time.
  think: {
    air: { rise: 0.3, curl: 4, life: 1.5, rough: 3.2, thin: 0.2 },
    play(s) {
      const g = s.breath(3, 1.25)
      if (g) s.puff(0.5 + 0.05 * Math.sin(s.t * 2.3), 0.17, 0.085, 13 * g, 0.16 * Math.sin(s.t * 1.7), 0.5 * g, 4 * g)
    },
  },
  // Thick rings, left and right in turn.
  look: {
    air: { rise: 0.1, curl: 5, life: 0.8, rough: 5, thin: 0.1 },
    play(s) {
      if (!s.beat(1.5)) return
      const n = Math.floor(s.t / 1.5) % 2
      s.ring({ x: 0.46 + 0.08 * n, y: 0.2, vx: n ? 0.07 : -0.07, vy: 0.52, r1: 0.19, life: 2.2, turn: n ? -0.5 : 0.35, flat: 0.82 })
    },
  },
  // One long exhale.
  do: {
    air: { rise: 0.3, curl: 7, life: 0.7, rough: 8, thin: 0.1 },
    play(s) {
      const way = 0.86 + 0.1 * Math.sin(s.t * 2.2), g = 0.75 + 0.25 * Math.sin(s.t * 3.7)
      s.puff(0.21, 0.18, 0.055, 18 * g, 0.55 * Math.cos(way), 0.55 * Math.sin(way), 9)
    },
  },
  // Three small rings, thrown one after another.
  delegate: {
    air: { rise: 0.1, curl: 4, life: 0.5, rough: 5, thin: 0.1 },
    play(s) {
      for (let n = 0; n < 3; n++) if (s.beat(2.1, n * 0.16)) s.ring({ x: 0.5 + (n - 1) * 0.1, y: 0.14, vx: (n - 1) * 0.15, vy: n === 1 ? 0.7 : 0.5, r0: 0.04, r1: 0.115, thick: 0.042, turn: (1 - n) * 0.5, flat: 0.8, life: 2, trail: 0.5 })
    },
  },
  // A hand that writes: the wave settles into a line.
  write: {
    air: { rise: 0, curl: 1, life: 2.2, rough: 0.7, thin: 0.05, wind: 0.52, lie: 0.45, hold: 1.9 },
    play(s) { s.puff(0.11, 0.45 + 0.17 * Math.sin(s.t * 5.2), 0.05, 13, 0, 0) },
  },
}
/** Lit and shaded smoke by theme: on a light page it has to be darker than the page. */
const TONES = { dark: [[238, 234, 228], [112, 107, 102]], light: [[190, 185, 178], [92, 87, 82]] }

/** How long the old smoke is blown off, in seconds, before the new begins: at this size two shapes at once are a blot. */
const CLEAR = 0.28

const across = one => one.r0 + (one.r1 - one.r0) * (1 - Math.exp(-one.age * 1.3))

/** The air in one picture. `seed` makes it the same every time. */
export function air(seed = Math.random() * 99) {
  let u = field(), v = field(), d = field(), a = field(), b = field(), c = field(), w = field()
  const p = field(), swell = field(), lump = field(), all = field(), shade = field()
  let kind, before, t = 0, began = 0, dt = 1 / 30, count = 0, blow = 0, hold = 0, level = 0, rings = []
  const sample = (f, x, y) => {
    x = x < 0 ? 0 : x > W - 1.001 ? W - 1.001 : x
    y = y < 0 ? 0 : y > H - 1.001 ? H - 1.001 : y
    const i = x | 0, j = y | 0, s = x - i, r = y - j, k = j * W + i
    return (f[k] * (1 - s) + f[k + 1] * s) * (1 - r) + (f[k + W] * (1 - s) + f[k + W + 1] * s) * r
  }
  const hand = {
    /** Seconds since this kind of work began: the first puff or ring comes at once. */
    get t() { return t - began },
    /** Whether the moment `at` of each `every` seconds has just come. */
    beat: (every, at = 0) => Math.floor((t - began - at) / every) !== Math.floor((t - began - dt - at) / every),
    /** How hard a breath of `long` seconds blows now, one in `every` seconds. */
    breath(every, long) { const q = (t - began) % every; return q < long ? Math.sin(q / long * Math.PI) : 0 },
    ring(one) { rings.push({ age: 0, life: 2.6, r0: 0.07, r1: 0.2, thick: 0.055, flat: 0.8, vx: 0, vy: 0.4, turn: 0, trail: 1, seed: seed + t * 7, ...one }) },
    /** `much` smoke a second breathed out at x, y, moving as vx, vy; `grow` spreads it from within. */
    puff(x, y, r, much, vx, vy, grow = 0) {
      const cx = x * W, cy = H - y * W, R = r * W, far = Math.ceil(R * 2)
      for (let j = Math.max(1, Math.floor(cy - far)); j < Math.min(H - 1, cy + far); j++) for (let i = Math.max(1, Math.floor(cx - far)); i < Math.min(W - 1, cx + far); i++) {
        const g = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (R * R)), k = j * W + i, pull = Math.min(1, g * 0.7)
        // No breath is even: denser here, thinner there.
        d[k] += much * g * dt * (0.35 + 1.3 * noise(i * 0.27 * FINE + seed, j * 0.27 * FINE + t * 7))
        if (vx || vy) { u[k] += (vx * W - u[k]) * pull; v[k] += (-vy * W - v[k]) * pull }
        swell[k] += grow * g
      }
    },
  }
  const flows = ({ rise, curl, rough }) => {
    for (let j = 1; j < H - 1; j++) for (let k = j * W + 1, end = k + W - 2; k < end; k++) w[k] = (v[k + 1] - v[k - 1] - u[k + W] + u[k - W]) * 0.5
    for (let j = 2; j < H - 2; j++) for (let k = j * W + 2, end = k + W - 4; k < end; k++) {
      const gx = Math.abs(w[k + 1]) - Math.abs(w[k - 1]), gy = Math.abs(w[k + W]) - Math.abs(w[k - W]), long = Math.sqrt(gx * gx + gy * gy) + 1e-3, m = d[k]
      if (m > 0.03) {
        const wild = rough * W * dt * Math.min(1, m * 2) / FINE
        u[k] += (lump[k + W] - lump[k - W]) * wild
        v[k] -= (lump[k + 1] - lump[k - 1]) * wild
      }
      // The swirls a coarse grid loses, put back.
      u[k] += curl * dt * gy / long * w[k] / FINE
      v[k] -= curl * dt * gx / long * w[k] / FINE + rise * W * Math.min(1.5, m) * dt
    }
    // Air neither piles up nor leaves holes, but for where a breath swells.
    for (let k = W; k < N - W; k++) a[k] = swell[k] - (u[k + 1] - u[k - 1] + v[k + W] - v[k - W]) * 0.5
    for (let n = 0; n < 11; n++) for (let j = 1; j < H - 1; j++) for (let k = j * W + 1, end = k + W - 2; k < end; k++) p[k] += 1.5 * ((a[k] + p[k - 1] + p[k + 1] + p[k - W] + p[k + W]) * 0.25 - p[k])
    for (let j = 1; j < H - 1; j++) for (let k = j * W + 1, end = k + W - 2; k < end; k++) { u[k] -= (p[k + 1] - p[k - 1]) * 0.5; v[k] -= (p[k + W] - p[k - W]) * 0.5 }
  }
  const carries = ({ life, thin }) => {
    const fade = Math.exp(-dt / life), calm = Math.exp(-dt * 0.35)
    const right = k => (u[k] + blow) * dt, down = (i, j, k) => (v[k] - (j - level) * hold * ease(i / W * 1.6 - 0.2)) * dt
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const x = i - right(k), y = j - down(i, j, k); b[k] = sample(u, x, y) * calm; c[k] = sample(v, x, y) * calm; a[k] = sample(d, x, y) }
    // Forth and back again: what does not come back the same was smeared, and is put right.
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      const dx = right(k), dy = down(i, j, k), back = sample(a, i + dx, j + dy), q = clamp(j - dy | 0, 0, H - 2) * W + clamp(i - dx | 0, 0, W - 2)
      const least = Math.min(d[q], d[q + 1], d[q + W], d[q + W + 1]), most = Math.max(d[q], d[q + 1], d[q + W], d[q + W + 1])
      w[k] = Math.max(0, Math.min(most, Math.max(least, a[k] + (d[k] - back) * 0.5)) * fade * (1 - RIM[k] * dt) - thin * dt)
    }
    ;[u, b] = [b, u]
    ;[v, c] = [c, v]
    ;[d, w] = [w, d]
  }
  const drawRing = one => {
    const R = across(one) * W, thick = one.thick * W * (1 + one.age * 0.25), cx = one.x * W, cy = H - one.y * W, far = R + thick * 2.6, cos = Math.cos(one.turn), sin = Math.sin(one.turn), e = one.age
    const much = 1.7 * ease(e / 0.2) * (1 - ease((e / one.life - 0.35) / 0.65)) * (one.left ?? 1)
    for (let j = Math.max(0, Math.floor(cy - far)); j < Math.min(H, cy + far); j++) for (let i = Math.max(0, Math.floor(cx - far)); i < Math.min(W, cx + far); i++) {
      const dx = i - cx, dy = j - cy, x = dx * cos + dy * sin, y = (dy * cos - dx * sin) / one.flat, rho = Math.sqrt(x * x + y * y)
      // Lumps that roll through it from its inside out, and a rim that frays with age.
      const roll = 1 - e * 5 / FINE / (rho + 1e-3), rolled = 0.6 * noise(x * roll * 0.2 * FINE + one.seed, y * roll * 0.2 * FINE) + 0.4 * noise(dx * 0.42 * FINE - one.seed, dy * 0.42 * FINE + e * 2)
      const q = (rho - R) / thick + (noise(dx * 0.12 * FINE + one.seed, dy * 0.12 * FINE - e * 0.6) - 0.5) * (0.5 + e * 0.55)
      all[j * W + i] += much * Math.max(Math.exp(-q * q * 1.4) * (0.45 + 1.05 * rolled), rho < R ? 0.3 * rolled * rolled : 0)
    }
  }
  return {
    /** What is breathed out from now on, once what is in the air is blown off. */
    set(next) {
      // Changed again before the last one began: it is being blown off already.
      if (t >= began) { before = kind; began = t + (kind === undefined ? 0 : CLEAR) + 1e-6 } // A hair later, so that the moment 0 is still to come.
      kind = next
    },
    step(seconds = 1 / 30) {
      dt = seconds
      t += dt
      const clearing = t < began && before !== undefined, { air: usual, play } = SMOKES[clearing ? before : kind]
      const now = clearing ? { ...usual, life: 0.19, rise: usual.rise + 0.5 } : usual, { wind = 0, lie, hold: held = 0 } = now
      const turn = 1 - Math.exp(-dt * 3.8)
      blow += (wind * W - blow) * turn
      hold += (held - hold) * turn
      if (lie) level = H - lie * W
      swell.fill(0)
      if (count++ % 2 === 0) for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) lump[k] = noise(i * 0.13 * FINE + seed, j * 0.13 * FINE + t * 0.55) + 0.6 * noise(i * 0.29 * FINE - seed, j * 0.29 * FINE + t * 0.9)
      if (!clearing) play(hand)
      for (const one of rings) {
        one.age += dt
        if (clearing || one.left !== undefined) one.left = (one.left ?? 1) * Math.exp(-dt / 0.17)
        const slow = Math.exp(-one.age * 0.55)
        one.x += one.vx * slow * dt
        one.y += one.vy * slow * dt
        // It loses a little smoke behind it, which the air plays with.
        if (one.left === undefined && one.age < one.life * 0.6) { const q = one.seed + one.age * 5, r = across(one) * 0.8; hand.puff(one.x + r * Math.cos(q * 2.1), one.y + r * one.flat * Math.sin(q * 2.1) - 0.03, 0.02, 5 * one.trail, one.vx * 0.5 + 0.25 * Math.cos(q * 3), one.vy * 0.5 * slow + 0.2 * Math.sin(q * 4)) }
      }
      rings = rings.filter(one => one.age < one.life && !(one.left < 0.02))
      flows(now)
      carries(now)
    },
    /** Puts the picture into `pixels`, W by H of red, green, blue and alpha. */
    paint(pixels, theme) {
      for (let j = 1; j < H - 1; j++) for (let k = j * W + 1, end = k + W - 2; k < end; k++) all[k] = d[k] * 0.5 + (d[k - 1] + d[k + 1] + d[k - W] + d[k + W]) * 0.125
      rings.forEach(drawRing)
      const [lit, dim] = TONES[theme]
      for (let j = 0, k = 0; j < H; j++) {
        const edge = ease(j / (H * 0.14)) * ease((H - 1 - j) / 3)
        for (let i = 0; i < W; i++, k++) {
          const m = all[k], n = k * 4
          shade[k] = ((j ? shade[k - W] : 0) * 0.45 + (j && i ? shade[k - W - 1] : 0) * 0.55) * DEEP + m * 0.115 * FINE
          const light = Math.exp((m * 0.1 - shade[k]) * 1.15)
          for (let q = 0; q < 3; q++) pixels[n + q] = dim[q] + (lit[q] - dim[q]) * light
          pixels[n + 3] = 250 * (1 - Math.exp(-2.9 * m * (m / (m + 0.22)))) * edge * ease(i / 4) * ease((W - 1 - i) / 4)
        }
      }
    },
  }
}

/** A step may take so long, in ms; where it takes longer the smoke moves in half as many. */
const SLOW = 8

/**
 * Draws every conversation's smoke into the canvases it is given. It knows no page, so it runs in a worker as well.
 * @returns {(news: { id: number, over?: boolean, kind?: string, theme?: string, calm?: boolean, hidden?: boolean, add?: [number, HTMLCanvasElement | OffscreenCanvas], drop?: number, seen?: [number, boolean][] }) => void}
 */
export function drawer() {
  const all = new Map(), image = new ImageData(W, H)
  const put = one => { one.air.paint(image.data, one.theme); for (const brush of one.brushes.values()) brush.putImageData(image, 0, 0) }
  /** Under Reduce Motion: the same moment of each kind of work. */
  const still = one => {
    const key = `${one.kind} ${one.theme}`
    if (key === one.drawn) return
    one.drawn = key
    one.air = air(7)
    one.air.set(one.kind)
    for (let i = 0; i < 40; i++) one.air.step(1 / 15)
    put(one)
  }
  const draw = one => now => {
    one.frame = undefined
    if (one.over || one.hidden || !one.seen.size) return
    if (one.calm) { still(one); return }
    one.drawn = undefined
    one.frame = requestAnimationFrame(one.draw)
    one.slow = one.cost > (one.slow ? SLOW / 2 : SLOW)
    const gone = now - one.last
    if (gone < (one.slow ? 1000 / 15 : 1000 / 30) - 4) return
    one.last = now
    const from = performance.now()
    // As much time as has gone by: a late picture is not a slower smoke.
    one.air.step(clamp(gone / 1000, 1 / 60, 1 / 15))
    put(one)
    one.cost += (performance.now() - from - one.cost) * 0.05
  }
  return ({ id, over, kind, theme, calm, hidden, add, drop, seen = [] }) => {
    let one = all.get(id)
    if (over) { if (one) one.over = true; all.delete(id); return }
    if (!one) { one = { air: air(), brushes: new Map(), seen: new Set(), last: 0, cost: 0, slow: false }; one.draw = draw(one); all.set(id, one) }
    if (kind !== undefined && kind !== one.kind) one.air.set(one.kind = kind)
    if (theme !== undefined) Object.assign(one, { theme, calm, hidden })
    if (add) { one.brushes.set(add[0], add[1].getContext('2d')); one.drawn = undefined }
    if (drop !== undefined) { one.brushes.delete(drop); one.seen.delete(drop) }
    for (const [n, is] of seen) if (is && one.brushes.has(n)) one.seen.add(n); else one.seen.delete(n)
    one.frame ??= requestAnimationFrame(one.draw)
  }
}

// dsh draws a changed transcript for up to half a second on a phone, just when the work changes; the smoke would stand
// still with the page. build.mjs puts `drawer` as a worker's own script into SMOKE_WORKER; where the page may not start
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
