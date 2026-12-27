// Spec 0049 row 1: what the agent does as a thing from a hookah evening beside its words: tins of tobacco are opened one
// after the other while it reads, a bowl is packed while it writes, coals glow in turn for its subagents. A picture of 30
// by 34, whose 16px slot has its middle at (15, 23); y downwards. One light from the upper left and few close tones, as on
// Mr. Coal. Each is drawn from the time alone, `t` seconds after it began.
import { clamp, ease } from '../coal/figure.js'

const TAU = Math.PI * 2, S = Math.sin, C = Math.cos
const rnd = n => { const v = S(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(a.slice(i, i + 2), 16); return Math.round(v + (parseInt(b.slice(i, i + 2), 16) - v) * clamp(k)).toString(16).padStart(2, '0') }).join('')
/** Glazed clay, his ash: the side to the light, the body, the underside. Then what is dark: the floor of a bowl or tin. */
const CLAY = { dark: ['#d3c7b9', '#b1a59a', '#8f837a', '#1d1816'], light: ['#cdc4bb', '#b5aba2', '#9b9087', '#5d544e'] }
/** Two kinds of tobacco, a dark and an amber one: the body, the light and the dark leaves of each. */
const LEAF = { dark: [['#3b2a22', '#573b2c', '#2a1e19'], ['#c2602b', '#e58a48', '#9a4720']], light: [['#4a352b', '#6a4a38', '#35261f'], ['#c56a35', '#e6975a', '#a04d25']] }
/** A tin: its side to the light and its lid, the front, the far side. */
const TIN = { dark: ['#8a7f77', '#5d534e', '#3f3734'], light: ['#857a72', '#5a504a', '#3f3733'] }
const BADGES = ['#c2602b', '#8a5a78']
/** A coal: front, top, side, and its crack. */
const COAL = { dark: ['#625a56', '#8d827b', '#3d3634', '#1d1816'], light: ['#5a524e', '#82776f', '#3a3431', '#1d1816'] }
const HOT = ['#ffd2a0', '#f4793f']

const oval = (brush, x, y, a, b, tone) => { brush.fillStyle = tone; brush.beginPath(); brush.ellipse(x, y, a, b, 0, 0, TAU); brush.fill() }
const shape = (brush, points, tone) => { brush.fillStyle = tone; brush.beginPath(); points.forEach(([x, y], i) => i ? brush.lineTo(x, y) : brush.moveTo(x, y)); brush.closePath(); brush.fill() }
/** One shred of tobacco. */
const shred = (brush, x, y, r, turn, tone) => {
  const c = C(turn) * r, s = S(turn) * r
  shape(brush, [[-1.25, -0.35], [0.1, -0.8], [1.3, 0.1], [-0.2, 0.75]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]), tone)
}

/** The shreds in the bowl: how far round they lie, how far out, how big, how turned, which shade. */
const PACKED = Array.from({ length: 92 }, (_, i) => [(i + 0.5) / 92, 3.7 + 4.3 * Math.sqrt(rnd(i * 2.3 + 1)), 1.38 + 0.8 * rnd(i + 9), rnd(i * 5.1) * TAU, Math.floor(rnd(i * 3.7) * 3)])
const PACKING = 5
/** The bowl from above, packed round its middle in four parts of two kinds; then it is empty again: the next one. */
function pack(brush, t, theme) {
  const [lit, clay, under, dark] = CLAY[theme], leaf = LEAF[theme], X = 15, Y = 22.4, u = t % PACKING
  const there = q => clamp((u / 3 - q) / 0.1) * (1 - ease((u - 4.35) / 0.3 - q))
  const at = q => q * TAU - Math.PI / 2
  oval(brush, X, Y + 0.5, 10.9, 10.9, under)
  oval(brush, X - 0.25, Y, 10.5, 10.5, clay)
  brush.strokeStyle = lit; brush.lineWidth = 1; brush.lineCap = 'round'
  brush.beginPath(); brush.arc(X - 0.2, Y, 9.9, 3.3, 5.1); brush.stroke()
  oval(brush, X, Y, 8.8, 8.8, dark)
  // A bed under the shreds, or the floor would show between them.
  for (let k = 0; k < 4; k++) {
    const q = there((k + 0.5) / 4)
    if (q <= 0) continue
    brush.globalAlpha = q; brush.fillStyle = leaf[k % 2][2]
    brush.beginPath(); brush.moveTo(X, Y); brush.arc(X, Y, 8.5, at(k / 4), at((k + 1) / 4)); brush.fill()
  }
  for (const [q, far, big, turn, shade] of PACKED) {
    const down = there(q), up = 1 - down
    if (down <= 0) continue
    brush.globalAlpha = ease(down * 2)
    shred(brush, X + far * C(at(q)), Y + far * S(at(q)) - 5 * up * up, big * (1 + 0.5 * up), turn + 2 * up, leaf[Math.floor(q * 4) % 2][shade])
  }
  brush.globalAlpha = 1
  for (const [r, d, tone] of [[2.9, 0.3, under], [2.6, 0, clay], [1.5, -0.4, lit], [1.25, 0.05, dark]]) oval(brush, X + Math.min(0, d), Y + d, r, r, tone)
}

const LOOKED = 2.4
/** A tin is opened, looked into and shut; then it turns, and is the next one. */
function tin(brush, t, theme) {
  const n = Math.floor(t / LOOKED), u = t / LOOKED - n, open = ease((u - 0.02) / 0.18) * (1 - ease((u - 0.6) / 0.16)), turn = ease((u - 0.78) / 0.2)
  const [edge, front, shade] = TIN[theme], X = 15, Y = 21.4, A = 10, B = 3.5
  const side = brush.createLinearGradient(X - A, 0, X + A, 0)
  side.addColorStop(0, edge); side.addColorStop(0.3, front); side.addColorStop(1, shade)
  const wall = (top, high) => { brush.beginPath(); brush.ellipse(X, top, A, B, 0, Math.PI, 0, true); brush.lineTo(X + A, top + high); brush.ellipse(X, top + high, A, B, 0, 0, Math.PI); brush.closePath() }
  const drum = (top, high) => { wall(top, high); brush.fillStyle = side; brush.fill() }
  drum(Y, 8.6)
  brush.save(); wall(Y + 2.4, 4.4); brush.clip()
  for (const k of [0, 1]) { brush.fillStyle = BADGES[(n + k) % 2]; brush.fillRect(X + (k - turn) * 21 - 5.6, Y + 2, 11.2, 9) }
  brush.restore()
  if (open > 0) {
    oval(brush, X, Y, A, B, edge)
    oval(brush, X, Y + 0.2, A - 1.1, B - 0.7, CLAY[theme][3])
    brush.save(); brush.beginPath(); brush.ellipse(X, Y + 0.2, A - 1.1, B - 0.7, 0, 0, TAU); brush.clip()
    for (let i = 0; i < 34; i++) shred(brush, X - 9 + 18 * rnd(i * 1.9), Y - 2 + 5.4 * rnd(i * 3.3 + 1), 1.2 + 0.7 * rnd(i), rnd(i * 7) * TAU, LEAF[theme][n % 2][i % 3])
    brush.restore()
  }
  // The lid turns about its left edge.
  brush.save(); brush.translate(X - A, Y - 2.2 * open); brush.rotate(-0.46 * open); brush.translate(A - X, -Y)
  drum(Y - 2.4, 2.4)
  oval(brush, X, Y - 2.4, A, B, edge)
  brush.restore()
}

const FRONT = [[-0.36, 0], [-0.45, -0.1], [-0.47, -0.45], [-0.42, -0.74], [-0.36, -0.8], [0.22, -0.8], [0.24, -0.68], [0.4, -0.64], [0.4, -0.12], [0.33, 0]], SIDE = [[0.33, 0], [0.4, -0.12], [0.4, -0.64], [0.62, -0.78], [0.62, -0.3], [0.53, -0.14]]
const TOP = [[-0.36, -0.8], [-0.12, -0.97], [0.4, -0.97], [0.42, -0.84], [0.22, -0.8]], STEP = [[0.24, -0.68], [0.44, -0.83], [0.62, -0.78], [0.4, -0.64]], RISER = [[0.22, -0.8], [0.42, -0.95], [0.44, -0.83], [0.24, -0.68]]
const CRACK = [[0.22, -0.74], [0.14, -0.6], [0.22, -0.44], [0.12, -0.26], [0.17, -0.12], [0.12, 0]]
/** Three coals glow in turn, from below as he does. No faces: the small ones beside him have them. */
function coals(brush, t, theme) {
  const [front, top, side, crack] = COAL[theme], big = 10.8
  for (const [i, [x, y]] of [[6.6, 31], [20.4, 31], [13.4, 21.4]].entries()) {
    const u = (t / 2.4 + 1 - i / 3) % 1, heat = 0.2 + 0.8 * ease(u / 0.25) * (1 - ease((u - 0.32) / 0.5)), on = points => points.map(([a, b]) => [x + a * big, y + b * big])
    const warm = clamp(heat * 3), lit = tone => {
      const g = brush.createLinearGradient(0, y, 0, y - big)
      g.addColorStop(0, mix(tone, mix(HOT[1], HOT[0], heat * 1.4 - 0.9), warm))
      g.addColorStop(0.1 + 0.26 * heat, mix(tone, HOT[1], 0.8 * warm))
      g.addColorStop(0.26 + 0.5 * heat, tone)
      return g
    }
    shape(brush, on(SIDE), lit(side))
    shape(brush, on(TOP), top)
    shape(brush, on(STEP), top)
    shape(brush, on(RISER), side)
    shape(brush, on(FRONT), lit(front))
    brush.strokeStyle = mix(crack, HOT[0], heat * 1.5 - 0.7); brush.lineWidth = big * 0.032; brush.lineJoin = 'round'
    brush.beginPath(); on(CRACK).forEach(([a, b], k) => k ? brush.lineTo(a, b) : brush.moveTo(a, b)); brush.stroke()
  }
}

/** By working group (work.js). */
export const THINGS = { look: tin, write: pack, delegate: coals }
