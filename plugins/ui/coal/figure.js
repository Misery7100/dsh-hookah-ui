// Spec 0048 row 1: Mr. Coal. A pose in, SVG out; no page and no clock in here. x to the right, y down, he stands on 0.
const f = v => Math.round(v * 100) / 100, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = v => (v = clamp(v)) * v * (3 - 2 * v)
const rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const mixc = (a, b, u) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - clamp(u)) + parseInt(b.slice(i, i + 2), 16) * clamp(u)).toString(16).padStart(2, '0')).join('')
// The glow of his skin, the light inside him, his sparks and his eyes: at work, and what they become when he asks, has finished
// or fails, in the colours the dots beside the sessions have. `coal` sets them for the picture it draws.
const EMBER = { skin: ['#54241c', '#ad4e33', '#e58d5e'], inside: ['#6d2b20', '#d8643a', '#f9bd86'], spark: ['#ffe0ae'], eyes: ['#d9ccbc', '#fff0dc', '#ffce8f'] }
const HUES = {
  amber: { skin: ['#83460f', '#e6a02e', '#ffdc8c'], inside: ['#83460f', '#e6a02e', '#ffdc8c'], spark: ['#fff0c0'], eyes: ['#e2cfa4', '#ffe9b4', '#ffcf66'] },
  blue: { inside: ['#2b3f66', '#5b93e6', '#bcd8ff'], eyes: ['#c3d3ea', '#dcebff', '#86b4ff'] },
  red: { skin: ['#5a1a1b', '#c23a35', '#f0745c'], inside: ['#5a1a1b', '#c23a35', '#f0745c'], spark: ['#ffb3a0'], eyes: ['#e6bab1', '#ffd0c5', '#ff8a78'] },
}
// What is left of his heat once he has finished.
const COLD = { skin: ['#22304f', '#3f6dba', '#86aee8'], inside: HUES.blue.inside }
export const hued = (part, much) => Object.keys(HUES).reduce((c, name) => much[name] > 0 && HUES[name][part] ? c.map((one, i) => mixc(one, HUES[name][part][i], clamp(much[name]))) : c, EMBER[part])
let FIRE = EMBER.skin, IN = EMBER.inside, HOT = EMBER.spark[0]
const OUT = [[6, 1], [33, -1], [61, 0], [63, 10], [83, 14], [85, 44], [84, 73], [79, 83], [40, 83.4], [6, 83], [0, 77], [-2, 42], [1, 11]], BACK = [21, -15]
const SEAM = [[63, 10], [58, 19], [66, 28], [60, 38], [64, 48], [55, 58], [59, 68], [52, 82.6]], SIDE = [[60, 38], [70, 42], [76, 39]]
// A point of his front, on his back: the side turns level towards the foot, so that he stands on all of it.
// `turn`: how much higher the far end of the side is drawn than its near one, by height.
const turn = y => BACK[1] + 12 * clamp((y - 44) / 29), back = p => [p[0] + BACK[0], p[1] + turn(p[1])]
const span = run => { const a = run.map(i => OUT[i]); return [...a, ...a.map(back).reverse()] }
const d = (p, shut = true) => 'M' + p.map(v => v.map(f).join(' ')).join('L') + (shut ? 'Z' : '')
const part = (p, u) => { const k = clamp(u) * (p.length - 1), i = Math.floor(k), out = p.slice(0, i + 1); if (i < p.length - 1) out.push(p[i].map((v, j) => v + (p[i + 1][j] - v) * (k - i))); return out }
const inside = (q, poly) => poly.reduce((on, a, i) => { const b = poly[(i + 1) % poly.length]; return (a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0] ? !on : on }, false)
const away = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], u = clamp(((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y)); return Math.hypot(q[0] - a[0] - u * x, q[1] - a[1] - u * y) }
const EYES = [[23, 47], [44, 47]]

// The block in space: x right, y down, z away, 84 each. A face is where it sits and how it lands on the screen.
const E = 84, SX = BACK[0] / E, SY = BACK[1] / E
const FACES = {
  front: { m: [1, 0, 0, 1, 0, 0], at: 0, axis: 2 }, side: { m: [SX, SY, 0, 1, 84, 0], at: 84, axis: 0 }, top: { m: [1, 0, SX, SY, 0, 1], at: 0, axis: 1 },
  floor: { m: [1, 0, SX, SY, 0, 12], at: 12, axis: 1 }, wall: { m: [SX, SY, 0, 1, 62, 0], at: 62, axis: 0 },
}
// Where the cold keeps longest, how much sideways distance counts, and how the heat falls off towards it.
// Fitted to a simulation of a 25 mm coal over a flame, 4 % off at steady heat.
const M = { core: [42, -60, 42], side: .5, near: 95, fall: .9, bend: .7 }, C = M.core
M.far = Math.hypot(42 * M.side, 84 - C[1], 42 * M.side)
const LAG = 2.4 // seconds the middle runs behind the foot: heat has to travel through the coal
// Warmth of a point by its distance; `past(s)` is the heat s seconds ago.
const warmth = (dist, past, late = 0) => { const deep = clamp(1 - (dist - M.near) / (M.far - M.near)); return clamp(past(deep * LAG + late) * 1.03 - deep ** M.bend * M.fall) }
const inkOf = (c, w) => w < .5 ? mixc(c[0], c[1], (w - .12) / .38) : mixc(c[1], c[2], (w - .5) / .5), ink = w => inkOf(FIRE, w), within = w => inkOf(IN, w), veil = w => ease((w - .1) / .42) * .96 // below that it is warm, but does not glow
const GRAIN = {}
const speck = (n, seed) => GRAIN[seed] ??= Array.from({ length: n * 6 }, (_, i) => [84 * rnd(seed + i * 1.7), 84 * rnd(seed + i * 3.1 + 5), rnd(seed + i * 5.3)]).reduce((out, q) => (out.length < n && out.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > 84 / Math.sqrt(n) * .62) && out.push(q), out), [])
const GRAINS = [54, .5, .95, .36]
// Soft noise, 0 to 1.
const vn = (x, y2) => { const a = Math.floor(x), b = Math.floor(y2), u = ease(x - a), v = ease(y2 - b), at = (i, k) => rnd(i * 13.7 + k * 71.3); return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v }
const smooth = p => p.slice(1, -1).reduce((s2, q, i) => s2 + `Q${f(q[0])} ${f(q[1])} ${f((q[0] + p[i + 2][0]) / 2)} ${f((q[1] + p[i + 2][1]) / 2)}`, `M${f(p[0][0])} ${f(p[0][1])}`) + `L${p.at(-1).map(f).join(' ')}`
// How many seconds the inside holds its heat once the surface cools. It only ever keeps heat it had, it never adds any.
const HOLD = 2.1
// A `past` may say itself how the crack is behind, `past.behind`, and what the inside was heated by, `past.inner`.
export const inner = past => past.inner ?? past
export const crackBehind = past => { if (past.behind) return { ...past.behind }; const c = ease((past(1.8) - past(0)) / .3); return { less: .2 * (1 - c), late: 1.1 + (HOLD - 1.1) * c } }
// Warmth of the front at (x, y): on the surface and in the crack. For checks.
export const probe = (x, y2, past, rise = 0) => { const l = Math.hypot((x - 42) * M.side, y2 - C[1], 42 * M.side) + rise, b = crackBehind(past); return [warmth(l, past), clamp(warmth(l, inner(past), b.late) - b.less)] }
/** How blue his heat is at a distance, 0 to 1: `tide` is how far the blue has climbed, from his foot, or `rise` above it, to the top of the glow. */
export const wet = (dist, tide, rise = 0) => tide > 0 ? ease((dist + rise - (M.far + 24 - (M.far - 26) * clamp(tide))) / 34) : 0
let count = 0
export function coal({ heat = 0, look = [0, 0], y = 0, squash = 0, past, theme = 'dark', lid = 1, glad = 0, ash = 0, cap = 0, ember = 0, sleep = 0, broken = false, since = 0, pile = 0, tame = 0, chill = 0, cracks, blaze = 0, blazing = 1, x = 0, rot = 0, pivot = [0, 0], bits = [], steps = 28, plain = false, flick, swept, shaken, amber = 0, blue = 0, red = 0, lit: light = 1, end, mood = {}, vein = [0, 0], rise = 0, tide = 0, glare = 0, large = false }) { // `rise`: his heat starts that much above his foot, where something hides it
  const much = { amber, blue, red }, EYE = hued('eyes', much)
  FIRE = hued('skin', much); IN = hued('inside', much); HOT = hued('spark', much)[0]
  const id = 'hc' + count++, h = clamp(heat, 0, 1), ASH = theme === 'dark' ? '#8f8882' : '#a39c96', [stone, bright, SHADE, DEEP, PIT] = theme === 'dark' ? ['#48423f', '#8b817a', '#141111', '#130d0b', '#150e0c'] : ['#5f5853', '#a39a92', '#2a2523', '#1f1816', '#2f2825'], carbon = mixc(stone, ASH, ash), pale = mixc(bright, '#d9d3cc', ash), back2 = past ?? (() => h), deep = 1 - .34 * ease(tame); let defs = '' // overheated he is a deeper ember, or he would only be white
  const linear = (n, y1, y2, a, b, x1 = 0, x2 = 0) => { defs += `<linearGradient id="${id}${n}" gradientUnits="userSpaceOnUse" x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; return `url(#${id}${n})` }
  // His side is level at the foot and steeper further up. A gradient has one slope: the mean of that at his foot and that
  // where the glow ends, so that it stands about as high at the far end as at the near one.
  let low = 0, high = 84
  for (let i = 0; i < 7; i++) { const y2 = (low + high) / 2; if (warmth(Math.hypot((84 - C[0]) * M.side, y2 - C[1], C[2] * M.side) + rise, back2) > .25) high = y2; else low = y2 }
  const lean = (turn(high) + turn(E)) / 2 / E
  const map = (n, name, local, stop) => {
    const { m: own, at: p, axis } = FACES[name], tilt = name === 'side' ? lean - SY : 0, m = tilt ? [own[0], lean, ...own.slice(2)] : own, k = M.side, D = (p - C[axis]) * (axis === 1 ? 1 : k), u = axis === 0 ? C[2] : C[0], v = axis === 1 ? C[2] : C[1], kv = axis === 1 ? k : 1, R = Math.sqrt(Math.max(1, M.far ** 2 - D * D)), g = v4 => v4.map(q => Math.round(q * 1e4) / 1e4).join(' ')
    defs += `<radialGradient id="${id}${n}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${f(R)}" gradientTransform="${local ? tilt ? `matrix(${g([1, tilt, 0, 1, 0, 0])}) ` : '' : `matrix(${g(m)}) `}translate(${u} ${v}) scale(${g([1 / k, 1 / kv])})">${Array.from({ length: steps + 1 }, (_, i) => `<stop offset="${Math.round(i / steps * 1e3) / 1e3}" ${stop(Math.hypot(D, R * i / steps))}/>`).join('')}</radialGradient>`
    return `url(#${id}${n})`
  }
  // The same heat as on the face, some steps colder and later: for what lies deeper than the surface.
  // As he gets cold there is less and less left to turn blue, and his ember is blue by itself.
  const dyed = (how, w, dist) => { const u = ease((h - .02) / .1) * wet(dist, tide, rise); return u > 0 ? mixc(how(w), inkOf(how === ink ? COLD.skin : COLD.inside, w), u) : how(w) }
  // The pits lie in his skin and cool with it; the crack and the sockets of his eyes with the inside.
  const cooler = (n, name, less, late, dark, local, keep = 0, how = within) => map(n, name, local, dist => { const w = Math.max(clamp(warmth(dist + rise, how === ink ? back2 : inner(back2), late) - less), keep * clamp((dist - M.near * .86) / (M.far - M.near * .86)) ** .6); return `stop-color="${mixc(dark, dyed(how, w * deep, dist), veil(w) * .9)}"` })
  const lit = (name, pts, k = 1) => h < .01 && !past ? '' : `<path d="${d(pts)}" fill="${map(name, name, false, dist => { const w = warmth(dist + rise, back2); return `stop-color="${dyed(ink, w * deep, dist)}" stop-opacity="${f(veil(w) * k)}"` })}"/>`
  const grain = (name, pts, seed, dim = 1) => {
    const [n, lo, hi, o] = GRAINS, m = FACES[name].m, put = q => [q[0] * m[0] + q[1] * m[2] + m[4], q[0] * m[1] + q[1] * m[3] + m[5]]
    return speck(n, seed).map(([a, b, s]) => { const q = put([a, b]), w = lo + (hi - lo) * s ** 1.5, g = w + 1.2
      if (![[0, 0], [g, 0], [-g, 0], [0, g], [0, -g]].every(v => inside([q[0] + v[0], q[1] + v[1]], pts)) || name === 'front' && (EYES.some(e => Math.abs(e[0] - q[0]) < 8.5 && Math.abs(e[1] - q[1]) < 11.5) || SEAM.some((v, j) => j && away(q, SEAM[j - 1], v) < w + 1.6))) return ''
      return `<ellipse cx="${f(a)}" cy="${f(b)}" rx="${f(w * 1.15)}" ry="${f(w)}"/>` }).join('').replace(/^(.+)$/s, `<g transform="matrix(${m.map(v => Math.round(v * 1e4) / 1e4).join(' ')})" fill="${cooler('q' + name, name, .1, .3, PIT, true, 0, ink)}" opacity="${f(o * dim * (1 + .7 * h))}">$1</g>`)
  }
  const top = span([0, 1, 2]), side = span([4, 5, 6, 7]), wall = span([2, 3]), floor = span([3, 4])
  const face = (name, pts, fill, seed, k) => `<path d="${d(pts)}" fill="${fill}"/>` + lit(name, pts, k) + `@${name}!` + (seed && !plain ? grain(name, pts, seed, name === 'side' ? 1.1 : .85) : '')
  // The side is one surface that turns under at the foot, not two flat pieces.
  let burnt = {}
  let body = face('side', side, linear('a', 0, 78, mixc(carbon, SHADE, .22), mixc(carbon, SHADE, .62)), 71, .8)
  body += face('top', top, linear('b', -15, 1, mixc(carbon, pale, .34), mixc(carbon, pale, .62)), 23, .8)
  body += face('floor', floor, mixc(carbon, pale, .5), 0, .95) + face('wall', wall, mixc(carbon, SHADE, .3), 0, .95)
  body += face('front', OUT, linear('c', 0, 82, mixc(carbon, pale, .1), mixc(carbon, SHADE, .2), 0, 30), 5, 1)
  const line = (p, c2, w, o = 1) => `<path d="${d(p, false)}" fill="none" stroke="${c2}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round" opacity="${f(o)}"/>`
  // The light comes from above: the top edges catch it, the upright ones lose it on the way down. The right one is no
  // outline but a worn corner, so between the front and the darker side lies a strip that is half of each.
  const lightDown = (n, y1, y2, o) => { defs += `<linearGradient id="${id}${n}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y1}" y2="${y2}"><stop stop-color="#ffe9d6" stop-opacity="${o}"/><stop offset="1" stop-color="#ffe9d6" stop-opacity="0"/></linearGradient>`; return `url(#${id}${n})` }
  body += line([[83.3, 15], [85.2, 44], [84.2, 73], [79.6, 82]], mixc(carbon, SHADE, .3), 2.6, .55 * (1 - h) * (1 - clamp(blaze / 60)))
    + line([OUT[12], OUT[0], OUT[1], OUT[2]], '#ffe9d6', .8, .26) + line([OUT[3], OUT[4]], '#ffe9d6', .8, .26) + line([OUT[12], OUT[11], OUT[10]], lightDown('el', 11, 58, .26), .8) + line([OUT[4], OUT[5], OUT[6]], lightDown('er', 14, 46, .2), .8)
  // Once a flick has run over him there is none left, and it is dear to draw.
  if (cap > .01 && (shaken || !(swept > SWEEP))) {
    let hold = ''
    if (swept !== undefined && !shaken) {
      const front = -40 + 190 * swept / SWEEP
      defs += `<linearGradient id="${id}u" gradientUnits="userSpaceOnUse" x1="${f(front)}" x2="${f(front + 20)}" y1="0" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${id}v" maskUnits="userSpaceOnUse" x="-20" y="-40" width="180" height="140"><rect x="-20" y="-40" width="180" height="140" fill="url(#${id}u)"/></mask>`
      hold = ` mask="url(#${id}v)"`
    }
    body += `<g${hold}>${bloom(cap * (shaken ? 1 - loose(swept) : 1), id, ASH, carbon)}</g>`
  }
  if (blaze > 0) {
    const tone = w => [ink(clamp(w * blazing) * deep), veil(w * blazing)], bands = [...Array.from({ length: 12 }, (_, i) => [blaze - 14 * (i + 1) / 12, .2 + .66 * (i + 1) / 12]), ...Array.from({ length: 5 }, (_, i) => [blaze - 14 - 24 * (i + 1), .86 + .028 * (i + 1)])]
    const cover = (name, pts, shape) => {
      let before = 0, out = ''
      for (const [at, w] of bands) { if (at <= 0) break; const [c2, v] = tone(w), a = clamp(1 - (1 - v) / (1 - before + 1e-6), v > 0 ? .3 : 0); before = Math.max(before, v); const p = shape(at); if (p && a > 0) out += `<path d="${p}" fill="${c2}" fill-opacity="${f(a)}" fill-rule="evenodd"/>` }
      defs += `<clipPath id="${id}z${name}"><path d="${d(pts)}"/></clipPath>`
      // Together they stay opaque until the last moment, so the glow goes out as one.
      return `<g clip-path="url(#${id}z${name})" opacity="${f(ease(blazing / .6))}">${out}</g>`
    }
    const on = (name, a, b) => { const m = FACES[name].m; return [a * m[0] + b * m[2] + m[4], a * (name === 'side' ? turn(b) / E : m[1]) + b * m[3] + m[5]] }
    const up = name => at => { const p = Array.from({ length: 15 }, (_, i) => on(name, -3 + 90 * i / 14, 86 - 90 * climb(i / 14, at))); return 'M' + on(name, -3, 90).map(f).join(' ') + 'L' + p[0].map(f).join(' ') + smooth(p).slice(smooth(p).indexOf('Q')) + 'L' + on(name, 87, 90).map(f).join(' ') + 'Z' }
    const ring = at => { const p = Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10, l = closing(a, at); return on('top', 42 + 42 * Math.cos(a) * l, 42 + 42 * Math.sin(a) * l) }), hole = p.some(q => Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) > 1); return d([[-4, 4], [88, 4], [109, -19], [17, -19]]) + (hole ? d(p) : '') }
    const flat = at => blaze - at > 0 ? tone(Math.min(1, .2 + .66 * clamp((blaze - at) / 14) + .14 * clamp((blaze - at - 14) / 120))) : null, spot = (name, pts, at) => { const c2 = flat(at); return c2 ? `<path d="${d(pts)}" fill="${mixc(c2[0], '#2a1210', name === 'wall' ? .3 : 0)}" fill-opacity="${f(c2[1])}"/>` : '' }
    burnt = { side: cover('side', side, up('side')) + (blaze > 0 ? `<path d="${d(side)}" fill="#2a1210" opacity="${f(.2 * blazing * clamp(blaze / 60))}"/>` : ''), top: cover('top', top, ring), floor: spot('floor', floor, 62), wall: spot('wall', wall, 66), front: cover('front', OUT, up('front')) }
  }
  for (const n of ['side', 'top', 'floor', 'wall', 'front']) body = body.replace(`@${n}!`, burnt[n] ?? '')
  // The crack is a gap with depth. We look at him from the right and from above, so its left wall shows; the rest is the dark behind it.
  // It runs on over the floor of the lost corner, and its branch goes round to the side.
  const onFloor = ([x, z]) => [x + z * SX, 10 + (x - 63) * .2 + z * SY], onSide = ([z, yy]) => [85 + z * SX, yy + z * SY]
  // Colder than the surface while he heats; when the heat falls the inside keeps it longer, and the crack is the warmer part.
  const behind = crackBehind(back2); behind.less += chill // heated in a rush, the inside stays far behind
  const parts = [['front', SEAM, 3, 1.7], ['front', [...SIDE, [85, 43.6]], 1.7, 1.3], ['side', [[0, 43.6], [19, 41], [38, 46], [56, 43.5]].map(onSide), 1.4, .2], ['floor', [[63, 0], [68.5, 13], [67.5, 27], [73, 42], [71.5, 58]].map(onFloor), 2.6, .3]]
  const thin = broken && since > 0 ? 1 - ease(since / .13) : 1
  if (thin > 0) parts.forEach(([name, p, a, b], i) => {
    a *= thin; b *= thin
    const gap = cooler('g' + i, name, behind.less, behind.late, DEEP, false, ember), wall = cooler('w' + i, name, behind.less / 2, behind.late * .7, mixc(carbon, SHADE, .5), false, ember * .8)
    const [high, strong] = vein
    // `tip`: how much of its width is left where the glow in it ends.
    const band = (from, to, tip = 1) => { const edge = k => p.map((q, m) => { const u = p[Math.max(0, m - 1)], v = p[Math.min(p.length - 1, m + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), w = (a + (b - a) * m / (p.length - 1)) * k * (tip < 1 ? 1 + (tip - 1) * clamp((88 - q[1]) / (108 * high)) : 1); let nx = (v[1] - u[1]) / l, ny = -(v[0] - u[0]) / l; if (nx < 0 || (Math.abs(nx) < .4 && ny > 0)) { nx = -nx; ny = -ny } return [q[0] + nx * w, q[1] + ny * w] }); return d([...edge(from), ...edge(to).reverse()]) }
    const hole = `<path d="${band(-.5, .5)}" fill="${gap}"/>` + (a > 1.5 ? `<path d="${band(-.5, -.12)}" fill="${wall}"/>` : '')
    body += large && name === 'front' ? `<g clip-path="url(#${id}vc)">${hole}</g>` : hole
    // `glare`: the light his eyes have, out of his crack and the new ones in his front. On a skin that is red all over no red would be seen.
    if (glare > .01) body += `<path d="${band(-.27, .27)}" fill="${EYE[1]}" opacity="${f(glare)}"/>`
    // `vein`: a glow that climbs in the crack from the foot, how far up and how strong: a bright line that thins out upwards
    // between dark rims, and light on the stone of many faint strokes, so that it ends nowhere. It never darkens a crack that
    // is hotter, and on the front it ends with him: his foot can stand in sight.
    if (high * strong < .01) return
    const rising = (n, stops) => { defs += `<linearGradient id="${id}${n}${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="88" y2="${f(88 - 108 * high)}">${stops.map(([at, tone, o]) => `<stop offset="${at}" stop-color="${tone}" stop-opacity="${(o * strong).toFixed(3)}"/>`).join('')}</linearGradient>`; return `url(#${id}${n}${i})` }
    if (!i) defs += `<clipPath id="${id}vc"><path d="${d(OUT)}"/></clipPath>`
    // `large`: drawn so big that the rims would show as an outline, so it fills the crack, in a finer light.
    const halo = (large ? [15, 13.4, 11.9, 10.5, 9.2, 8, 6.9, 5.9, 5, 4.2, 3.5, 2.9, 2.4] : [10, 8, 6.4, 5, 3.7, 2.6]).map(w => `<path d="${d(p, false)}" stroke-width="${w}"/>`).join('')
    body += `<g style="mix-blend-mode:lighten"${name === 'front' ? ` clip-path="url(#${id}vc)"` : ''}><g fill="none" stroke="${rising('vh', [[0, IN[1], large ? .034 : .055], [.55, IN[0], large ? .026 : .039], [1, IN[0], 0]])}" stroke-linejoin="round" stroke-linecap="round">${halo}</g><path d="${large ? band(-.56, .56) : band(-.46, .46, .54)}" fill="${rising('v', [[0, IN[1], 1], [.5, mixc(IN[0], IN[1], .6), .95], [.82, IN[0], .7], [1, IN[0], 0]])}"/><path d="${large ? band(-.3, .3, .5) : band(-.2, .2, .25)}" fill="${rising('vk', [[0, IN[2], 1], [.35, mixc(IN[1], IN[2], .6), .9], [.7, IN[1], .5], [.9, IN[1], 0]])}"/></g>`
  })
  if (cracks && thin > 0) body += growing(cracks, thin, mixc(DEEP, FIRE[0], .3 * ease(blaze / 120)), mixc(FIRE[0], FIRE[1], .45 * ease(blaze / 90)), EYE[1], glare)
  EYES.forEach(([x, yy], i) => {
    // A hollow cut into the front, a little crooked as he is. It stays where it is; only the light in it moves.
    const box2 = i ? [-5.2, -8.9, 5.5, 8.7] : [-5.6, -8.7, 5.2, 9], b2 = i ? 2.3 : 2, [L, U, R2, B2] = box2
    const cut = [[L + b2, U], [R2 - b2 * 1.2, U - .3], [R2, U + b2], [R2 + .2, B2 - b2 * 1.1], [R2 - b2, B2], [L + b2 * 1.1, B2 + .2], [L, B2 - b2], [L - .2, U + b2 * 1.1]].map(([a, b]) => [x + a, yy + b]), deep2 = [1.5, -1]
    const n = `${id}e${i}`; defs += `<clipPath id="${n}"><path d="${d(cut)}"/></clipPath>`
    const floor2 = cut.map(q => [q[0] + deep2[0], q[1] + deep2[1]])
    // Seen from the right and from above: the left wall shows, and the sill below it, which catches the light.
    const inside2 = `<path d="${d(cut)}" fill="${cooler('es' + i, 'front', behind.less / 2, behind.late * .5, mixc(carbon, SHADE, .55))}"/><path d="${d([cut[6], cut[5], cut[4], cut[3], floor2[3], floor2[4], floor2[5], floor2[6]])}" fill="${cooler('ef' + i, 'front', 0, .2, mixc(carbon, pale, .08))}"/><path d="${d(floor2)}" fill="${DEEP}"/>`
    const w = 3.05, l = Math.max(.25, 6.7 * lid - 1.1), cx = x + deep2[0] * .7 + look[0] * 1.25, cy = yy + deep2[1] * .7 + look[1] * .9 + (1 - Math.min(1, lid)) * 2.4
    const e = Math.max(h, clamp(back2(1.5))), tint = mixc(EYE[0], EYE[1], ease(e * 1.15)), shut = lid < .03
    defs += `<radialGradient id="${n}h"><stop stop-color="${mixc(EYE[0], EYE[2], e)}" stop-opacity="${f((.2 + .34 * e) * Math.min(1, lid * 4))}"/><stop offset="1" stop-color="${EYE[2]}" stop-opacity="0"/></radialGradient>`
    body += `<g clip-path="url(#${n})">${inside2}<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="9" ry="${f(5 + l * 1.1)}" fill="url(#${n}h)"/>${shut ? '' : gaze(cx, cy, w, l, i, tint, glad, sleep, mood)}</g>`
    body += line([cut[5], cut[4], cut[3], cut[2]], '#ffe9d6', .5, .13)
  })
  // On the field he stands on lie his light and his shadow, and nothing of them in the air over its edge, at .8. `lit`: how
  // much of both is there, less while he comes and none where he is behind the field. The higher he is the wider it
  // falls, and the weaker; tipped on a corner he lets it out on the other side. `end`: where the field ends on the right,
  // and its round corner; without it he stands on open ground.
  const spread = 1 + .5 * clamp((Math.max(0, -y) + 35 * Math.abs(Math.sin(rot * Math.PI / 180))) / 30), weak = spread ** -2, faint = theme === 'dark' ? 1 : .45, aside = x - rot * .9
  const [, shine, far] = FIRE.map((one, i) => mixc(one, COLD.skin[i], ease(tide * 1.6))), field = h * light > .02 && end && !plain
  defs += `<radialGradient id="${id}s"><stop stop-color="${shine}" stop-opacity="${f(.36 * h * weak * faint)}"/><stop offset="1" stop-color="${shine}" stop-opacity="0"/></radialGradient>`
  if (field) defs += `<radialGradient id="${id}o"><stop stop-color="${mixc(shine, far, .5)}" stop-opacity="${f(.34 * h * weak * faint)}"/><stop offset="1" stop-color="${mixc(shine, far, .5)}" stop-opacity="0"/></radialGradient>`
  if (end) defs += `<clipPath id="${id}oc"><path d="M-300 .8H${f(end[0] - end[1])}A${f(end[1])} ${f(end[1])} 0 0 1 ${f(end[0])} ${f(.8 + end[1])}V60H-300Z"/></clipPath>`
  let whole = body
  if (broken && since > 0) {
    // He falls apart: every piece is cut out of the same drawing, has a thickness, and drops to its own place.
    const list = PIECES, centre = p => warmth(Math.hypot((p.c[0] - 42) * M.side, p.c[1] - C[1], 42 * M.side) + rise, back2, 1.2)
    defs += `<g id="${id}B">${body}</g>` + list.map((p, i) => `<clipPath id="${id}P${i}"><path d="${d(p.p)}"/></clipPath>`).join('')
    const one = (p, i) => {
      const s2 = dropAt(p, since), w = centre(p), glow = c2 => mixc(c2, ink(w * deep), veil(w) * .95), depth = .96 - .5 * ease((since - .15) / .9), flat = 1 - ease(since / .4), behindIt = q => [q[0] + BACK[0] * depth, q[1] + (BACK[1] + (back(q)[1] - q[1] - BACK[1]) * flat) * depth]
      const slow = Math.exp(-((since / (.8 + p.r * .035)) ** 1.5)), skin = blazing // small pieces cool first; the inside keeps its heat longer than the skin
      const n = `${id}I${i}`, inner = shade => { const g = n + shade; if (!defs.includes(`"${g}"`)) defs += `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="${f(p.c[0])}" y1="${f(p.c[1])}" x2="${f(p.c[0] + BACK[0] * depth)}" y2="${f(p.c[1] + BACK[1] * depth)}">${INWARDS.map(([at, w]) => { const v = w * (at < .08 ? skin * .5 + slow * .5 : slow); return `<stop offset="${at}" stop-color="${mixc(mixc(carbon, SHADE, shade ? .3 : .62), ink(v * deep), veil(v))}"/>` }).join('')}</linearGradient>`; return `url(#${g})` }
      if (s2.k < .02) return ''
      const sides = p.p.map((q, m) => { const v = p.p[(m + 1) % p.p.length], nx = v[1] - q[1], ny = q[0] - v[0]; if (nx * BACK[0] + ny * BACK[1] <= 0) return ''; const up = -ny / Math.hypot(nx, ny), quad = d([q, v, behindIt(v), behindIt(q)])
        if (!onLine([(q[0] + v[0]) / 2, (q[1] + v[1]) / 2], [...OUT, OUT[0]], .15)) return `<path d="${quad}" fill="${inner(up > .35 ? 1 : 0)}"/>`
        const w2 = .88 * skin; return `<path d="${quad}" fill="${mixc(mixc(up > .35 ? mixc(carbon, pale, .3 + .3 * up) : mixc(carbon, SHADE, .32), ink(w2 * deep), veil(w2)), '#2a1210', veil(w2) * (up > .35 ? .06 : .2))}"/>` }).join('')
      return `<g transform="translate(${f(s2.x)} ${f(s2.y)}) rotate(${f(s2.a)} ${f(p.c[0])} ${f(p.c[1])}) translate(${f(p.c[0])} ${f(p.c[1])}) scale(${f(s2.k)}) translate(${f(-p.c[0])} ${f(-p.c[1])})">${sides}<g clip-path="url(#${id}P${i})"><use href="#${id}B"/></g></g>`
    }
    // Ash runs off the pieces and piles up; a pile grows evenly in width and height.
    defs += `<linearGradient id="${id}m" x1="0" x2=".25" y1="0" y2="1"><stop stop-color="${mixc(ASH, '#ffffff', .24)}"/><stop offset="1" stop-color="${mixc(ASH, '#2a2523', .42)}"/></linearGradient>`
    const hill = (k, dx, tall) => `translate(${dx} 82) scale(${f(k)} ${f(k * tall)})`, skin = MOUND.map((q, i) => `<ellipse cx="${f(q[0])}" cy="${f(q[1])}" rx="${f(q[2] * 1.3)}" ry="${f(q[2])}" fill="${i % 3 ? mixc(ASH, '#2a2523', .5) : mixc(ASH, '#ffffff', .5)}" opacity="${i % 3 ? .5 : .6}"/>`).join('')
    const mound = (k, dx, tall, o = 1) => k < .03 ? '' : `<g transform="${hill(k, dx, tall)}" opacity="${o}"><path d="${HILL}" fill="url(#${id}m)"/>${skin}</g>`
    const grains = since < .5 || since > 2.6 ? '' : list.flatMap((p, i) => [0, 1, 2].map(n => { const life = .5 + .3 * rnd(i * 7 + n), u = ((since + rnd(i * 3.1 + n * 1.7)) % life) / life, s3 = dropAt(p, since), x0 = p.c[0] + s3.x + (rnd(i + n * 9 + Math.floor((since + rnd(i * 3.1 + n * 1.7)) / life) * 5) - .5) * p.r * 1.4, y0 = p.c[1] + s3.y + p.r * .3, y1 = y0 + (84 - y0) * u * u; return `<circle cx="${f(x0)}" cy="${f(y1)}" r="${f(.6 + .6 * rnd(i * 5 + n))}" fill="${mixc(ASH, '#ffffff', .15)}" opacity="${f(.8 * Math.sin(Math.PI * clamp((since - .5) / 2.1)))}"/>` })).join('')
    const back2s = list.map((p, i) => [p, i]), order = since < .3 ? back2s : back2s.slice().sort((a, b) => a[0].layer - b[0].layer)
    whole = order.filter(([p]) => p.layer < 1 || since < .3).map(q => one(...q)).join('') + mound(pile * 1.08, 45, 1.05) + (since < .3 ? '' : order.filter(([p]) => p.layer >= 1).map(q => one(...q)).join('')) + grains + floating(since, list, ASH)
  }
  // Behind the field there is no ground under him. His shadow reaches from the left corner of his front to the end of his
  // side and is deepest under the front; many faint ones, one in the other, give it an edge that fades out. It stays where it
  // is while he hops, nearly as wide, only fainter and softer. Under a heap, whose edges are thin, it is a flat faint line.
  const up = clamp(-y / 30), soft = 1 + .5 * up, half = (47 - 5 * up) * (1 + squash * .5), mid = 3 - 9 * pile + x + rot * .15
  const lens = i => { const wide = half + (-7 + 11 * i / 7) * soft, low = (2.4 + (6.4 * soft - 2.4) * i / 7) * (end ? 1 : .64) * (1 - .6 * pile), l = mid - wide, r = mid + wide; return `<path d="M${f(l)} 0C${f(l + 5)} ${f(low * .75)} ${f(l + 20)} ${f(low)} ${f(mid - 4)} ${f(low)}C${f(mid + 26)} ${f(low)} ${f(r - 14)} ${f(low * .78)} ${f(r)} 0Z"/>` }
  const shadow = `<g fill-opacity="${((theme === 'dark' ? .078 : .027) * (1 - .55 * up) * (1 - .3 * pile)).toFixed(4)}">${[0, 1, 2, 3, 4, 5, 6, 7].map(lens).join('')}</g>`
  let ground = clamp(1 - y / 12) * light, gust = ''
  if (flick !== undefined) {
    [whole, gust] = blown(whole, flick, 33 * pile, id, ASH)
    ground *= 1 - ease(flick / .4)
  }
  if (swept !== undefined && cap > .01) gust += shed(swept, cap, shaken, x, y, id, ASH)
  const under = ground < .004 ? '<g></g>' : `<g opacity="${f(ground)}"${end ? ` clip-path="url(#${id}oc)"` : ''}>${field ? `<ellipse cx="${f(2 + aside)}" cy="1" rx="${f(104 * spread)}" ry="${f(24 * spread)}" fill="url(#${id}o)"/>` : ''}<ellipse cx="${f(4 + aside)}" cy="1" rx="${f(70 * (.4 + .6 * spread))}" ry="8" fill="url(#${id}s)"/>${shadow}</g>`
  return `<defs>${defs}</defs>${under}<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)} ${f(pivot[0])} ${f(pivot[1])}) scale(${f(1 + squash * .5)} ${f(1 - squash)}) translate(-51 -82)">${whole}</g>${gust}${bits.map((b, i) => b.kind === 'spark' ? plain ? '' : spark(b) : scatter(b, b.seed ?? i, ASH)).join('')}`
}
// Ash as coal has it, `c` from 0 to 1 of it: his own skin turns pale, from the top and the edges down to his eyes. Where it
// can lie is a soft picture of each face; clouds of noise on that decide where it does, and finer noise is its powder.
function bloom(c, id, ASH, carbon) {
  if (c < .005) return ''
  const light = mixc(ASH, '#ffffff', .42), dim = mixc(ASH, carbon, .35), area = run => d(span(run)), g = c ** .8
  let defs = ''
  const box = 'x="-6" y="-6" width="98" height="98"', alpha = (k, less) => `<feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${k} 0 0 0 ${less}"`
  const face = (name, path, seed, source, main, bright) => {
    defs += `<clipPath id="${id}t${name}"><path d="${path}"/></clipPath><filter id="${id}b${name}" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".04 .05" numOctaves="4" seed="${seed}"/>${alpha(2.3, -.65)} result="n"/>`
      + `<feComposite in="n" in2="SourceAlpha" operator="arithmetic" k2="1" k3="1.7" k4="-1"/><feComponentTransfer result="w"><feFuncA type="linear" slope="1.15" intercept="-.14"/></feComponentTransfer>`
      + `<feTurbulence type="fractalNoise" baseFrequency=".95" numOctaves="4" seed="${seed + 5}"/>${alpha(2.4, -.85)} result="g"/>`
      + `<feFlood flood-color="${main}" flood-opacity=".72"/><feComposite in2="w" operator="in" result="b"/><feFlood flood-color="${bright}" flood-opacity=".5"/><feComposite in2="g" operator="in"/><feComposite in2="w" operator="in" result="p"/><feMerge><feMergeNode in="b"/><feMergeNode in="p"/></feMerge></filter>`
    return `<g clip-path="url(#${id}t${name})"><g transform="matrix(${FACES[name].m.map(v => Math.round(v * 1e4) / 1e4).join(' ')})"><g filter="url(#${id}b${name})">${source}</g></g></g>`
  }
  const fall = (n, stops) => { defs += `<linearGradient id="${id}f${n}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="84">${[0, .28, .58, .95].map((p, i) => `<stop offset="${p}" stop-opacity="${f(clamp(stops[i]))}"/>`).join('')}</linearGradient>`; return `<rect ${box} fill="url(#${id}f${n})"/>` }
  const front = fall('f', [.16 + .72 * g, .06 + .6 * g, .4 * g, 0]), side = fall('s', [.14 + .66 * g, .05 + .54 * g, .36 * g, 0]), flat = `<rect ${box} opacity="${f(.25 + .68 * g)}"/>`
  // The worn edges are the first to turn.
  const wear = `<path d="M0 3H62M63 13H86" fill="none" stroke="#000" stroke-width="5" opacity="${f(.5 * g)}"/>`
  const all = face('side', area([4, 5, 6, 7]), 13, side, dim, ASH) + face('front', d(OUT), 4, front + wear, mixc(ASH, dim, .35), light) + face('floor', area([3, 4]), 21, flat, ASH, light) + face('top', area([0, 1, 2]), 8, flat, mixc(ASH, light, .25), light)
  return `<defs>${defs}</defs><g opacity="${f(Math.min(1, c * 5))}">${all}</g>`
}
/**
 * The light of one eye, `i` 0 for the left. A mood is numbers, so one runs into the next. `tilt`: 1 the lid low at the
 * inner corner, set on something, -1 at the outer one, worried; `under`: the lower lid pushed up by a smile; `squeeze`:
 * pressed shut; `left` and `right`: how big each is; `wink`: the right one shuts.
 */
function gaze(cx, cy, w, l, i, tint, glad, sleep, { tilt = 0, under = 0, squeeze = 0, left = 1, right = 1, wink = 0 }) {
  const k = i ? right : left, out = i ? 1 : -1, W = w * (.5 + .5 * k), L = l * k, stroke = (path, wide) => `<path d="${path}" fill="none" stroke="${mixc(tint, '#a0958a', sleep)}" stroke-width="${f(wide)}" stroke-linecap="round" stroke-linejoin="round"/>`
  if (squeeze > .5) return stroke(`M${f(cx + out * 3)} ${f(cy - 3.3)}L${f(cx - out * 2.6)} ${f(cy)}L${f(cx + out * 3)} ${f(cy + 3.3)}`, 2.5)
  if (glad > .5 || i && wink > .5) return stroke(`M${f(cx - 3.3)} ${f(cy + 2.2 - .6 * sleep)}Q${f(cx)} ${f(cy - 5.6 + 11 * sleep)} ${f(cx + 3.3)} ${f(cy + 2.2 - .6 * sleep)}`, 3.1 - .7 * sleep)
  const solid = (path, wide) => `<path d="${path}Z" fill="${tint}" stroke="${tint}" stroke-width="${f(wide)}" stroke-linejoin="round"/>`
  if (under > .03) {
    // From a block to a thick bow: the lower edge is pushed up in the middle, and the upper one rounds with it.
    const top = cy - L + .4 * L * under, foot = cy + L - .55 * L * under, x = W + .5 * under, bend = under * 2.2, crown = top - .5 * under
    return solid(`M${f(cx - x)} ${f(foot)}L${f(cx - x)} ${f(top + bend)}Q${f(cx - x)} ${f(top)} ${f(cx - x + bend)} ${f(crown)}Q${f(cx)} ${f(top - 1.6 * under)} ${f(cx + x - bend)} ${f(crown)}Q${f(cx + x)} ${f(top)} ${f(cx + x)} ${f(top + bend)}L${f(cx + x)} ${f(foot)}Q${f(cx)} ${f(foot - under * (foot - top) * 1.02)} ${f(cx - x)} ${f(foot)}`, 2.7 - 1.3 * under)
  }
  const low = cy + L, edge = side => Math.min(cy - L + Math.max(0, tilt * -side * out) * Math.min(6.2, L * 1.25), low - .3)
  return solid(d([[cx - W, edge(-1)], [cx + W, edge(1)], [cx + W, low], [cx - W, low]], false), 2.7)
}
/** How long a flick takes to clear what is left of him, in seconds. */
export const FLICK = 1
/** How long it takes to run over his head, in seconds. */
const SWEEP = .42
/** Seconds from one side to the other when he shakes himself. */
export const SWING = .13
/** What has come off `s` seconds after he began to shake himself, 0 to 1: a share with every swing. */
const SHARES = [.3, .27, .2, .14, .09], loose = s => SHARES.reduce((sum, share, k) => sum + share * ease((s - .04 - SWING * k) / .11), 0)
/**
 * The grains and the haze that come off with it, from everywhere ash lay: up and away from the top, down along the front
 * and the side. Shaken, to either side with each swing; flicked, to the right as the flick gets there.
 */
function shed(s, c, shaken, x, y, id, ASH) {
  const puff = (px, py, rx, ry, o) => `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#${id}hz)" opacity="${f(o)}"/>`
  let out = `<defs><radialGradient id="${id}hz"><stop stop-color="${ASH}"/><stop offset=".45" stop-color="${ASH}" stop-opacity=".5"/><stop offset="1" stop-color="${ASH}" stop-opacity="0"/></radialGradient></defs>`
  // What falls down settles as a low haze at his foot.
  for (let i = 0; i < 10; i++) {
    const u = (s - .12 - .03 * i) / .6, k = 1 - (1 - u) ** 2
    if (u > 0 && u < 1) out += puff(x + 3 + (i % 2 ? 1 : -1) * (16 + 30 * rnd(i * 3.7) + 16 * k), -2 - 4 * rnd(i * 5.3) * k, 9 + 13 * k, 3 + 4.5 * k, .4 * (1 - u) ** 1.3 * Math.min(1, u * 6) * Math.min(1, c * 1.5))
  }
  for (let i = 0; i < 260 * Math.min(1, c / .5); i++) {
    const name = i % 10 < 4 ? 'top' : i % 10 < 8 ? 'front' : 'side', top = name === 'top', { m } = FACES[name], a = 84 * rnd(i * 2.7 + 1), b = top ? 84 * rnd(i * 5.1) : (26 + 24 * c) * rnd(i * 5.1) ** 1.25
    const x0 = a * m[0] + b * m[2] + m[4] - 51 + x, y0 = a * m[1] + b * m[3] + m[5] - 82 + y, k = Math.min(4, Math.floor(5 * rnd(i * 9.1) ** 1.35)), way = shaken && k % 2 ? -1 : 1
    const age = s - (shaken ? .05 + SWING * k + .07 * rnd(i * 6.1) : (x0 + 58) / 190 * SWEEP + .02), life = (top ? .42 : .34) + .3 * rnd(i * 3.3), u = age / life
    if (u <= 0 || u >= 1) continue
    const px = x0 + way * (18 + 92 * rnd(i * 7.9)) * (shaken ? top ? 1 : .5 : top ? 1.5 : 1.1) * age * (1 - .35 * u), py = Math.min(-1 + rnd(i) * 2, y0 - (top ? 24 + 58 * rnd(i * 4.1) : 4 + 16 * rnd(i * 4.1)) * age + 170 * age * age)
    if (i % 11 === 0) { const w = 7 + 12 * u; out += puff(px, py, w * 1.4, w * .9, .42 * (1 - u) * Math.min(1, u * 5)); continue }
    const w = .38 + .8 * rnd(i * 6.7) ** 3
    out += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(w * 1.25)}" ry="${f(w)}" fill="${mixc(ASH, i % 3 ? '#ffffff' : '#2a2523', i % 3 ? .3 : .25)}" opacity="${f(.95 * (1 - u) ** .8)}"/>`
  }
  return out
}
/** Grains and haze that fly off to the right; `from` gives where the i-th lay, and when it sets out. */
const grains = (n, s, from, ASH) => Array.from({ length: n }, (_, i) => {
  const [x0, y0, at] = from(i), life = .34 + .3 * rnd(i * 3.3), age = s - at, u = age / life
  if (u <= 0 || u >= 1) return ''
  const big = i % 9 === 0, px = x0 + (70 + 150 * rnd(i * 7.9)) * age * (1 - .3 * u), py = Math.min(-1, y0 - (14 + 62 * rnd(i * 4.1)) * age + 105 * age * age), w = big ? 5 + 9 * u : .7 + 1.2 * rnd(i * 6.7)
  return big ? `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(w * 1.5)}" ry="${f(w * .8)}" fill="${ASH}" opacity="${f(.3 * (1 - u) * Math.min(1, u * 6))}"/>`
    : `<rect x="${f(px - w * 1.5)}" y="${f(py - w * .6)}" width="${f(w * 3)}" height="${f(w * 1.2)}" rx=".5" transform="rotate(${f(-18 + 50 * u)} ${f(px)} ${f(py)})" fill="${mixc(ASH, i % 3 ? '#ffffff' : '#2a2523', i % 3 ? .3 : .35)}" opacity="${f(.95 * (1 - u) ** .7)}"/>`
}).join('')
// A flick from the left, `s` seconds ago: it runs through what lies there, `tall` high, and every grain it reaches flies off to the right.
function blown(whole, s, tall, id, ASH) {
  const run = .4, front = -70 + 150 * s / run, high = q => tall * Math.exp(-((q / 29) ** 2))
  const heap = front > 72 ? '' : `<mask id="${id}k" maskUnits="userSpaceOnUse" x="-40" y="-40" width="200" height="140"><rect x="-40" y="-40" width="200" height="140" fill="url(#${id}j)"/></mask><linearGradient id="${id}j" gradientUnits="userSpaceOnUse" x1="${f(front + 45)}" x2="${f(front + 63)}" y1="0" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><g mask="url(#${id}k)"><g transform="translate(0 82) skewX(${f(-16 * ease(s / .3))}) translate(0 -82)">${whole}</g></g>`
  const out = grains(90, s, i => { const x0 = -44 + 88 * rnd(i * 2.7); return [x0, -high(x0) * rnd(i * 5.1) ** .8, (x0 + 70) / 150 * run] }, ASH)
  return [heap, out]
}
// Overheat, from a simulation: air is blown at him and the hot skin burns by itself. Seconds until the burning edge
// arrives, by height (foot first) and by distance from an upright edge (edge first). It climbs, runs ahead along the edges, and closes in on the middle of the top.
const CLIMB = [[0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [1, 2, 2, 2, 3], [4, 7, 9, 11, 12], [7, 11, 16, 20, 22], [15, 20, 28, 36, 41], [27, 32, 43, 55, 62], [41, 46, 59, 74, 83], [57, 61, 70, 83, 95]], CLOSE = [[57, 61, 70, 83, 95], [61, 65, 76, 89, 99], [70, 76, 89, 103, 112], [83, 89, 103, 119, 128], [95, 99, 112, 128, 139]]
const pick2 = (t2, a, b) => { const i = Math.min(t2.length - 2, Math.floor(a)), j = Math.min(t2[0].length - 2, Math.floor(b)), u = a - i, v = b - j; return (t2[i][j] * (1 - v) + t2[i][j + 1] * v) * (1 - u) + (t2[i + 1][j] * (1 - v) + t2[i + 1][j + 1] * v) * u }
const climb = (x, at) => { const e = (1 - Math.abs(2 * x - 1)) * 4; let last = 0; for (let i = 1; i <= 24; i++) { const v = pick2(CLIMB, i / 3, e); if (v > at) { const u = pick2(CLIMB, last / 3, e); return (last + clamp((at - u) / (v - u || 1))) / 24 } last = i } return 1.08 }
const closing = (a, at) => { const m = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), time = l => pick2(CLOSE, (1 - Math.abs(Math.cos(a)) * l / m) * 4, (1 - Math.abs(Math.sin(a)) * l / m) * 4); for (let i = 0; i <= 16; i++) if (time(i / 16) <= at) { if (!i) return 0; const u = time((i - 1) / 16), v = time(i / 16); return (i - 1 + clamp((u - at) / (u - v || 1))) / 16 / m } return 1.1 / m }
// Where he breaks. The cracks he has come first: they part him in three, left of the seam, and right of it above and below its branch.
// Each part breaks further into cells, so every new crack starts from an old one or from a new one that did.
const BRANCH = [...SIDE, [85, 43.6]], PARTS = [
  [...OUT.slice(0, 3), ...SEAM, ...OUT.slice(8)],
  [...SEAM.slice(0, 4), ...BRANCH.slice(1), OUT[4]].reverse(),
  [...SEAM.slice(3), OUT[7], OUT[6], OUT[5], ...BRANCH.slice(1).reverse()].reverse(),
]
const onLine = (q, run, e = .3) => run.some((a, i) => i && away(q, run[i - 1], a) < e)
const cells = (part, seeds) => seeds.map((a, i) => seeds.reduce((p, b, j) => { if (i === j) return p; const side = q => (q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2 - (q[0] - b[0]) ** 2 - (q[1] - b[1]) ** 2; return p.flatMap((q, m) => { const v = p[(m + 1) % p.length], s = side(q), e = side(v), hit = s === e ? 0 : s / (s - e), x = [q[0] + (v[0] - q[0]) * hit, q[1] + (v[1] - q[1]) * hit]; return s <= 0 ? (e <= 0 ? [v] : [x]) : e <= 0 ? [x, v] : [] }) }, part))
// A crack is not a straight line. Both neighbours get the same bends, whichever way round they are drawn.
const bend = (a, b) => { const flip = a[0] > b[0] || a[0] === b[0] && a[1] > b[1], [p, q] = flip ? [b, a] : [a, b], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = l > 17 ? 3 : l > 7 ? 2 : 0, k = Math.round(p[0] * 10) + Math.round(q[1] * 10) * .37, out = Array.from({ length: n }, (_, i) => { const u = (i + 1) / (n + 1) + (rnd(k + i * 3) - .5) * .16, o = (i % 2 ? 1 : -1) * (rnd(k) > .5 ? 1 : -1) * l * (.05 + .07 * rnd(k + i)); return [p[0] + (q[0] - p[0]) * u - (q[1] - p[1]) / l * o, p[1] + (q[1] - p[1]) * u + (q[0] - p[0]) / l * o] }); return flip ? out.reverse() : out }
const pieces = groups => {
  const edges = [], nodes = [], node = q => { let i = nodes.findIndex(v => Math.hypot(v.q[0] - q[0], v.q[1] - q[1]) < .1); if (i < 0) i = nodes.push({ q, at: onLine(q, SEAM) || onLine(q, BRANCH) ? 0 : Infinity }) - 1; return i }
  const part2 = groups.flatMap((seeds, g) => seeds.map(() => g)), list = groups.flatMap((seeds, g) => cells(PARTS[g], seeds).map(p => p.filter((q, i) => Math.hypot(q[0] - p[(i + 1) % p.length][0], q[1] - p[(i + 1) % p.length][1]) > .05)).map(p => p.flatMap((a, i) => {
    const b = p[(i + 1) % p.length], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (onLine(mid, [...PARTS[g], PARTS[g][0]], .05)) return [a]
    const more = bend(a, b), i1 = node(a), i2 = node(b); if (!edges.some(e => e.a === i2 && e.b === i1)) edges.push({ a: i1, b: i2, run: [a, ...more, b] }); return [a, ...more] }))).map((p, i) => { const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]); return { p, c, r: Math.max(...p.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))), i, g: part2[i] } })
  // When a crack gets where: the shortest way from the old ones, quicker where he is hotter, near the foot.
  for (const e of edges) { e.l = e.run.reduce((n, q, i) => i ? n + Math.hypot(q[0] - e.run[i - 1][0], q[1] - e.run[i - 1][1]) : 0, 0); e.cost = e.l / (.65 + .7 * (nodes[e.a].q[1] + nodes[e.b].q[1]) / 166) }
  for (let n = 0; n < nodes.length; n++) for (const e of edges) { nodes[e.a].at = Math.min(nodes[e.a].at, nodes[e.b].at + e.cost); nodes[e.b].at = Math.min(nodes[e.b].at, nodes[e.a].at + e.cost) }
  // A growing crack speeds up: the longer it is, the more it opens at its tip.
  const far = Math.max(...nodes.map(v => v.at)), when = v => (v / far) ** .62
  list.net = edges.map(e => { const back2 = nodes[e.b].at < nodes[e.a].at, from = nodes[back2 ? e.b : e.a], to = nodes[back2 ? e.a : e.b]; return { run: back2 ? e.run.slice().reverse() : e.run, from: when(from.at) * .86, to: Math.max(when(to.at), when(Math.min(far, from.at + e.cost))) * .86 } })
  list.over = nodes.filter(v => onLine(v.q, OUT.slice(0, 3)) || onLine(v.q, OUT.slice(3, 8))).map(v => ({ q: v.q, from: when(v.at) * .86 }))
  // They come to rest one on another, the lowest first; the ground under each is what already lies there.
  const ground = new Array(30).fill(0)
  for (const q of list.slice().sort((a, b) => b.c[1] - a.c[1])) {
    q.k = .24 + .16 * rnd(q.i * 3.7); q.a = (rnd(q.i * 5.3 + 2) - .5) * 150
    const tx = 44 + (q.c[0] - 44) * 1.12 + (rnd(q.i * 9.1) - .5) * 10, w = q.r * .7, on = ground.map((_, m) => m).filter(m => Math.abs(m * 5 - 28 - tx) < w), high = Math.max(0, ...on.map(m => ground[m])) * .62
    const tall = q.r * .6; q.x = tx - q.c[0]; q.high = high; for (const m of on) ground[m] = high + tall * 1.5
    q.late = .04 + .3 * (1 - q.c[1] / 83) + .12 * rnd(q.i * 2.9) - (q.c[0] > 60 ? .1 : 0); q.layer = rnd(q.i * 6.1) > .72 ? 1 : 0
  }
  return Object.assign(list.sort((a, b) => a.c[0] * BACK[0] + a.c[1] * BACK[1] - b.c[0] * BACK[0] - b.c[1] * BACK[1]), { net: list.net, over: list.over })
}
const RIGHT = [[[67, 24], [79, 28]], [[66, 50], [79, 54], [61, 72], [74, 73]]]
const PIECES = pieces([[[9, 13], [29, 10], [49, 14], [10, 38], [31, 37], [52, 36], [20, 60], [43, 58], [11, 78], [31, 78], [49, 77]], ...RIGHT])
export { PIECES, clamp, ease }
// The new cracks as far as they have come, thin at the tip; from the edge they run on over the top and the side.
// We look from the right and from above, so each shows its lit left or lower wall, going dark inwards, as the old crack does.
function growing(k, thin, dark, wall, core, glare) {
  const lid = from => Math.min(2.5, .3 + 3.6 * Math.max(0, k - from)) * thin
  const strip = (p, w1, w2, from = -.5, to = .5) => { const e = o => p.map((q, m) => { const u = p[Math.max(0, m - 1)], v = p[Math.min(p.length - 1, m + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, w = (w1 + (w2 - w1) * m / (p.length - 1)) * o; let nx = (v[1] - u[1]) / l, ny = -(v[0] - u[0]) / l; if (nx * BACK[0] + ny * BACK[1] < 0) { nx = -nx; ny = -ny } return [q[0] + nx * w, q[1] + ny * w] }); return d([...e(from), ...e(to).reverse()]) }
  const lines = PIECES.net.map(({ run, from, to }) => { const u = clamp((k - from) / Math.max(.02, to - from)); if (u <= 0) return ''; const p = part(run, u), a = lid(from), b = u < 1 ? .15 : lid(to); return `<path d="${strip(p, a, b)}" fill="${dark}"/><path d="${strip(p, a, b, -.5, -.08)}" fill="${wall}"/>${glare > .01 ? `<path d="${strip(p, a, b, -.27, .27)}" fill="${core}" opacity="${f(glare)}"/>` : ''}` })
  const over = PIECES.over.map(({ q, from }) => { const u = clamp((k - from) / .14); return u <= 0 ? '' : `<path d="${strip([q, [q[0] + BACK[0] * u * .5, q[1] + BACK[1] * u * .5 + .7], [q[0] + BACK[0] * u, q[1] + BACK[1] * u]], lid(from) * .8, u < 1 ? .1 : .7 * thin)}" fill="${dark}"/>` })
  return lines.join('') + over.join('')
}
// Ash in the air: flakes that leave the pieces, rise on the last warmth, sway and fade, with a thin haze under them.
function floating(s, list, ASH) {
  if (s < .3 || s > 7) return ''
  const pale = mixc(ASH, '#ffffff', .28), out = []
  for (let i = 0; i < 46; i++) {
    const born = .35 + 2.6 * rnd(i * 3.3 + 1) ** 1.25, life = 1.9 + 1.9 * rnd(i * 7.1), age = s - born, u = age / life; if (u <= 0 || u >= 1) continue
    const p = list[Math.floor(rnd(i * 5.7) * list.length)], at = dropAt(p, born), x = p.c[0] + at.x + (rnd(i * 2.1) - .5) * 26, y2 = Math.min(78, p.c[1] + at.y), rise = (20 + 44 * rnd(i * 9.7)) * (1 - (1 - u) ** 1.7), sway = 15 * (vn(i * 3.1, s * .55) - .5) + 11 * u * (rnd(i * 4.9) - .3), w = .55 + 1.05 * rnd(i * 6.3) ** 2, hot = i % 5 === 0 && u < .5
    out.push(`<rect x="${f(x + sway - w)}" y="${f(y2 - rise - w * .5)}" width="${f(w * 2)}" height="${f(w * (.6 + .7 * Math.abs(Math.sin(s * 2 + i))))}" rx=".4" transform="rotate(${f(i * 47 + s * 50 * (i % 2 ? 1 : -1))} ${f(x + sway)} ${f(y2 - rise)})" fill="${hot ? mixc(FIRE[1], pale, u * 2) : pale}" opacity="${f(.8 * Math.min(1, u * 6) * (1 - u) ** .8)}"/>`)
  }
  for (let i = 0; i < 9; i++) { const born = .4 + i * .22, u = (s - born) / 2.6; if (u <= 0 || u >= 1) continue; const x = 44 + 74 * (rnd(i * 8.1) - .5) + 12 * (vn(i * 2.3, s * .4) - .5); out.push(`<ellipse cx="${f(x)}" cy="${f(72 - 34 * u * (.5 + rnd(i * 3.9)))}" rx="${f(14 + 24 * u)}" ry="${f(6 + 10 * u)}" fill="url(#hc-haze)" opacity="${f(.2 * Math.sin(Math.PI * u))}"/>`) }
  return `<radialGradient id="hc-haze"><stop stop-color="${pale}" stop-opacity=".8"/><stop offset="1" stop-color="${pale}" stop-opacity="0"/></radialGradient>` + out.join('')
}
const lowest = (q, a, k) => { const n = a * Math.PI / 180; return Math.max(...q.p.map(v => (v[0] - q.c[0]) * Math.sin(n) + (v[1] - q.c[1]) * Math.cos(n))) * k }
// Where a piece is, `s` seconds after the break: it loosens, falls freely, knocks and lies still. Then it wears down to ash.
const INWARDS = [[0, .9], [.06, .78], [.12, .66], [.19, .54], [.27, .43], [.36, .37], [.5, .33], [1, .3]]
const dropAt = (q, s) => {
  const loose = ease(s / .13) * .075, lift = (q.c[1] - 44) * loose - (q.g === 1 ? 1.2 : 0) * loose / .075 // the old crack parts him first
  const wear = ease((s - .85 - q.i * .03) / 1.4), u = Math.max(0, s - .12 - Math.max(0, q.late)), fall = 330 * u * u, need = Math.max(.5, 82 - q.high - lowest(q, q.a, .95) - q.c[1] - lift), land = Math.sqrt(need / 330), v = clamp(u / Math.max(.1, land)), rest = Math.max(0, u - land), hop = rest > 0 ? -5 * Math.abs(Math.sin(rest * 13)) * Math.exp(-rest * 8) : 0
  const away = (q.c[0] - 44) * loose + [-1, 1.9, 1.5][q.g] * loose / .075, a = q.a * (v * .86 + .14 * ease(rest / .3)), k = 1 + (q.k - 1) * (.08 * v + .92 * wear), x = away + (q.x - away) * (v * .9 + .1 * ease(rest / .25))
  // It never goes under the ground; as it wears down it sinks into the ash that ran off it.
  const under = q.high * (1 - wear) + 31 * Math.exp(-(((q.c[0] + q.x - 46) / 27) ** 2)) * wear * .72, floor = 82 - under * v - lowest(q, a, k) * (1 - .3 * wear) - q.c[1]
  return { x, y: s < .12 ? lift : Math.min(floor, lift + fall) + hop, a, k }
}
const HILL = 'M-56 0C-46 -1.5 -36 -9 -26 -17C-18 -24 -10 -31 0 -31C9 -31 14 -26 22 -20C33 -12 42 -2 55 0Q0 3.4 -56 0Z'
const MOUND = Array.from({ length: 170 }, (_, i) => [-54 + 108 * rnd(i * 1.9 + 3), -30 * rnd(i * 4.3 + 1), .5 + .75 * rnd(i * 2.3)]).filter(([x, y]) => -y < 30 * Math.exp(-((x / 27) ** 2)) - 1.5).slice(0, 62)
// Sparks and chips that fly off, or dust that rolls out, `age` seconds after a knock on the ground at x.
function scatter({ age, x, n, kind }, m, ASH) {
  const life = kind === 'dust' ? 1 : .85
  if (age < 0 || age > life) return ''
  return Array.from({ length: n }, (_, i) => {
    const a = rnd(m * 31 + i * 4.7 + x), b = rnd(m * 17 + i * 8.3 + 2), side = i % 2 ? 1 : -1, u = age / life
    if (kind === 'dust') { const k = 1 - (1 - u) ** 2; return `<ellipse cx="${f(x + side * (30 + (10 + 22 * a) * k))}" cy="${f(-1.5 - 6 * b * k)}" rx="${f(3 + 6 * k * (.5 + a))}" ry="${f(1.6 + 3.4 * k * (.5 + b))}" fill="${ASH}" opacity="${f(.36 * (1 - u) ** 1.4 * Math.min(1, u * 8))}"/>` }
    const px = x + side * (6 + 30 * b) + side * (18 + 58 * a) * age, py = Math.min(-1, -3 - (62 + 74 * b) * age + 118 * age * age), w = (i % 3 ? 1.6 : 2.3) * (1 - u * .5), chip = i % 3 === 0
    return `<rect x="${f(px - w)}" y="${f(py - w)}" width="${f(w * 2)}" height="${f(w * 2)}" rx=".5" transform="rotate(${f(a * 90 + age * 300 * side)} ${f(px)} ${f(py)})" fill="${chip ? mixc(FIRE[1], '#48423f', u * 1.6) : mixc(HOT, FIRE[1], u * 1.3)}" opacity="${f(1 - ease((u - .55) / .45))}"/>`
  }).join('')
}
/** One that came loose on a draw: it rises beside him, slower and slower, and goes out. `x` is its number. */
function spark({ age, x: k, fade = 1 }) {
  const u = age / (1.5 + .9 * rnd(k * 2.9)), side = rnd(k * 4.1) > .5 ? 1 : -1
  if (u <= 0 || u >= 1) return ''
  const x = side * (34 + 8 * rnd(k * 3.3) + 9 * u) + 18 * (vn(k, age * 1.3) - .5) * u, y = -8 - (40 + 34 * rnd(k * 5.7)) * (1 - (1 - u) ** 1.6), w = 1.15 * (1 - .5 * u)
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(w * 2.6)}" fill="${FIRE[2]}" opacity="${f(.22 * (1 - u) * fade)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(w)}" fill="${mixc(HOT, FIRE[1], u)}" opacity="${f(Math.min(1, u * 8) * (1 - u ** 3) * fade)}"/>`
}
// On each draw one or two come loose, now and then three.
const sparks = t => { const s = (t - 5) % 6.5, n = Math.floor((t - 5) / 6.5) * 7; return t < 5 ? [] : [0, 1, 2].filter(i => i < 1 || rnd(n + i) > .5).map(i => ({ kind: 'spark', x: n + i, age: s - .5 - .7 * rnd((n + i) * 1.7) })) }
// How the heat comes and goes once he is hot.
export const BEAT = {
  breath: t => .8 + .16 * Math.cos(t * 2 * Math.PI / 7),
  draw: t => { const u = t % 6.5; return .64 + .36 * (u < 1.3 ? ease(u / 1.3) : Math.exp(-(u - 1.3) / 1.9) * (1 - ease((u - 5.5) / 1)) ) },
  steady: t => .84 + .035 * Math.sin(t * 1.9) + .025 * Math.sin(t * 5.3),
}
const heatAt = (t, beat) => t < 0 ? 0 : t < 5 ? BEAT[beat](0) * ease(t / 5) : BEAT[beat](t - 5)
// Work is over: the surface cools first, the inside last.
const fall = t => t < 0 ? 1 : Math.exp(-((t / 4.2) ** 1.35))
const jump = (t, at, dur, high) => t > at && t < at + dur ? -high * 4 * (t - at) / dur * (1 - (t - at) / dur) : 0
const thud = (t, at, k) => t < at ? 0 : k * Math.exp(-(t - at) * 10) * Math.cos((t - at) * 24)
const mix = (a, b, u) => a + (b - a) * u
/** 1 from `a` to `b`, with soft ends of `soft` seconds. */
export const pulse = (t, a, b, soft = .12) => ease((t - a) / soft) * (1 - ease((t - b) / soft))
/** 1 where an eye is shut in a blink at one of these moments. */
export const blink = (t, ...at) => Math.max(0, ...at.map(one => 1 - Math.abs(t - one) / .11))
// He needs an answer: one eye big and one small, in turn, and two quick blinks. An even glow, then a knock on the ground every four seconds.
const knock = t => {
  const how = Math.floor(t / 4) % 2 ? 'rock' : 'hop'
  const u = t % 4, turn = Math.floor(t / 8) % 2 ? -1 : 1, heat = .72, p = { heat, past: () => heat, amber: 1 }
  // Between the knocks he rests tipped on one corner, like a head to one side. That is what tells him from the one at work.
  const lean = 9 * (1 - ease(u / .22)) + 9 * ease((u - 2.3) / .45) + (u > 2.75 ? 1.6 * Math.exp(-(u - 2.75) * 5) * Math.sin((u - 2.75) * 14) : 0)
  if (lean > .01) Object.assign(p, { rot: lean, pivot: [25, 0] })
  if (how === 'hop') return { ...p, y: jump(u, .3, .44, 24) + jump(u, .82, .34, 12), squash: .08 * ease(u / .2) * (u < .3 ? 1 : 0) + (u < .82 ? thud(u, .74, .09) : thud(u, 1.16, .07)), bits: [{ age: u - .74, x: 0, n: 10 }, { age: u - 1.16, x: 0, n: 5 }] }
  if (how === 'rock') { if (u > 2.3) return p; const a = u < 2.4 ? 13 * turn * Math.sin(u * Math.PI / .48) * Math.exp(-u * .75) * ease((2.25 - u) / .5) : 0; return { ...p, rot: a + (u < .22 ? lean : 0), pivot: [a + lean > 0 ? 25 : -42, 0], bits: [.48, .96, 1.44].map((at, i) => ({ age: u - at, x: (i % 2 ? 24 : -30) * turn, n: 7 - i * 2 })) } }
}
const wait = t => {
  const u = t % 4, on = pulse(u, 1.9, 3.8, .2), big = mix(1, 1.13, on), little = mix(1, .74, on), side = Math.floor(t / 4) % 2
  return { ...knock(t), ember: .88 + .06 * Math.sin(t * 1.9), lid: mix(1.1, 1.02, on) * (1 - .92 * blink(u, 1.6, 3.3, 3.6)), look: [(side ? .5 : -.5) * on, -.5], mood: side ? { left: big, right: little } : { left: little, right: big } }
}
// Done: he cools and an ember stays in the crack. Ash gathers as slowly as on real coal, over some four minutes. It dies down with time, and he falls asleep.
// The smile grows out of his open eyes: the lower lids come up, and at 1.9 s they shut. Once, soon after, he winks.
const smile = t => ({ glad: t > 1.9 && !(t > 4.15 && t < 5.1) ? 1 : 0, lid: (1 + .15 * pulse(t, 0, .6, .2)) * (1 - .7 * blink(t, 1.9, 4.15, 5.1)), mood: { under: ease((t - .7) / .8) * (t > 4 && t < 5.2 ? .5 : 1), wink: t > 4.3 && t < 5.1 ? 1 : 0 } })
export const NAP = 300 // seconds from the end of the work to asleep; `nap` shortens it for a demonstration
const done = (t, nap = NAP) => {
  const rest = clamp((t - 6) / (nap - 6)), sleep = ease((rest - .45) / .5), nod = t > 2.4 && t < 3.2 ? .045 * Math.sin((t - 2.4) * Math.PI / .4) : 0
  return { heat: fall(t), past: s2 => fall(t - s2), blue: ease((t - .6) / 2.4), tide: ease((t - .25) / 2.2), squash: nod, breath: sleep > .1, ...smile(t), sleep, look: [0, 0], cap: clamp((t / nap - .04) / .8), ember: ease((t - 1.5) / 2.5) * (.86 + .1 * Math.sin(t * 1.3)) * (1 - ease(rest / .92)) }
}
// Failed: the burning runs away. It climbs all over him while he shakes, the cracks run through him in three bursts, he breaks, and what he was goes to ash.
// First the red goes dark, then the ash turns pale: red straight into light grey would be pink.
export const BREAK = 2.4
const JERKS = [1.35, 1.7, 2.05], out2 = t => t < BREAK ? 1 : Math.exp(-(((t - BREAK) / .7) ** 1.1)), over = t => t < BREAK ? .85 : .85 * out2(t)
const fail = t => {
  const since = t - BREAK, jerk = JERKS.reduce((n, at) => n + (t > at ? Math.exp(-(t - at) * 7) : 0), 0), shake = since > 0 ? 0 : .3 * ease(t / .4) + .55 * ease((t - .5) / 1.3) + 1.1 * jerk
  const run = JERKS.reduce((n, at, i) => n + [.3, .33, .37][i] * (.86 * ease((t - at) / .2) + .14 * ease((t - at) / .5)), 0)
  return { still: t > 10, red: ease(t / .8), heat: over(t), past: s2 => over(t - s2 * .2), tame: ease(t / .6), rot: shake * Math.sin(t * 41), x: .8 * shake * Math.sin(t * 57 + 1), lid: since > 0 ? .4 * (1 - ease(since / .45)) : 1.05,
    // Worried, his look trembles; just before he breaks he presses his eyes shut.
    look: [.5 * Math.sin(t * 23) * pulse(t, .4, 2, .4), -.3 * ease(t / .5)], mood: { tilt: -ease(t / .5), left: 1 - .14 * ease(t / .6), right: 1 - .14 * ease(t / .6), squeeze: t > 2.1 && since <= 0 ? 1 : 0 },
    // The fire shoots through his crack first, then through the new ones, and is out before he falls apart along them.
    glare: .95 * ease(t / .6) * (1 - ease((t - 1.5) / .8)), blaze: 165 * clamp(t / 1.5) ** 1.45 + 20 * clamp((t - 1.5) / .9), blazing: out2(t), broken: true, cracks: run, since: Math.max(0, since), ash: ease((since - .8) / 1.9), pile: ease((since - .6) / 2.1) ** .7,
    bits: [...JERKS.map((at, i) => ({ age: t - at, x: [6, 14, -8][i], n: 5 + i })), { age: since - .06, x: 4, n: 12 }, { age: since - .6, x: 0, n: 10 }, { age: since - .55, x: 2, n: 14, kind: 'dust' }, { age: since - .9, x: -6, n: 10, kind: 'dust' }] }
}
// At work he narrows his eyes on each draw and lets go after it. When it takes long his lids get heavy now and then: he
// nods off, and catches himself.
const LONG = 300, AGAIN = 150, NOD = 9
/** Whether he is about to nod off, `t` seconds into the work. */
export const nods = t => t > LONG && (t - LONG) % AGAIN < NOD
const set = (t, look) => {
  const u = t < 5 ? 0 : (t - 5) % 6.5, from = ease((t - .3) / 1.2), on = pulse(u, .1, 1.7, .5), off = pulse(u, 2, 3.1, .35)
  const lid = mix(mix(mix(1.1, .86, from), .6, on), 1.05, off) * (1 - .9 * blink(t % 4.6, 4.5)), tilt = mix(mix(.34 * from, .8, on), 0, off)
  if (!nods(t)) return { lid, look, mood: { tilt } }
  const v = (t - LONG) % AGAIN, k = pulse(v, 0, NOD - .8, .8), nod = ease((v - 3.2) / 2.2) * (1 - ease((v - 5.5) / .15)), up = pulse(v, 5.55, 6.3, .15)
  return { lid: mix(lid, mix(mix(.56, .13, nod), 1.12, up) * (1 - .8 * blink(v, 1.4, 6.8, 7.1)), k), look: [mix(look[0], mix(-.5, .2, nod), k), mix(look[1], mix(.4, 1.4, nod) * (1 - up), k)], mood: { tilt: mix(tilt, -.4 * (1 - up), k) }, ...(nod > 0 ? { rot: -3 * nod, pivot: [-42, 0] } : {}) }
}
// At rest he looks about, one brow up at what he sees; then his lids sink, he stares to the side, and dozes off.
const DOZE = 14
const bored = t => {
  const left = pulse(t, 2, 3.4, .16), right = pulse(t, 4.4, 6.2, .2), low = pulse(t, 7.4, 12.6, .7), side = pulse(t, 9, 11.4, .3)
  return { lid: mix(.95, .5, low) * (1 - .92 * blink(t, 1.8, 4.2, 7.1, 11.7, 13)), look: [-1.1 * left + 1.1 * right + 1.2 * side, -.7 * right + .3 * low], mood: { left: mix(1, .72, right), right: mix(1, 1.12, right), tilt: -.25 * low } }
}
/** `breath`: he sleeps, and whoever shows him lets him breathe: the picture itself stays the same. */
export const act = (state, t, beat = 'draw') => {
  if (state === 'wait') return wait(t); if (state === 'done') return done(t, +beat || NAP); if (state === 'fail') return fail(t)
  if (state === 'cold') return { heat: 0, squash: 0, ...bored(t), ...(t > DOZE ? { lid: .95 - .81 * ease((t - DOZE) / 2.5), breath: true, look: [0, .4 * ease((t - DOZE) / 2)] } : {}) }
  const heat = t < 5 ? BEAT[beat](0) * ease(t / 5) : BEAT[beat](t - 5), r = t % 1.7 / 1.7
  return { heat, past: s2 => heatAt(t - s2, beat), squash: .012 * Math.sin(t * 2.4), ...set(t, [(r < .82 ? -.9 + 1.8 * r / .82 : .9 - 1.8 * (r - .82) / .18) * ease((t - 1) / .6), .35 * ease((t - 1) / .6)]), bits: beat === 'draw' ? sparks(t) : [] }
}
