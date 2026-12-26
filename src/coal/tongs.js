// Spec 0048: the tongs that fetch a coal which has slept long. They reach up from behind the field on both sides of him,
// close, and pull him down there; the fresh one then jumps out as he always does.
// Hookah tongs as they are sold: two broad blades that run to a point, bare steel inside the points. The bend that joins them
// and the cuts stay behind the field, so they are not drawn. A blade is a body in space: `x` from blade to blade, `y` along
// it, `z` across it. That body is turned and seen from afar, so every part keeps its true shape.
const f = v => Math.round(v * 10) / 10, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = p => { p = clamp(p); return p * p * (3 - 2 * p) }, mix = (a, b, u) => a + (b - a) * u, part = (t, from, long) => clamp((t - from) / long)
const [sy, cy, sp, cp, sl, cl] = [27, 20, -4].flatMap(a => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)])
/** Half a blade's width at each twentieth of the tongs' length, from the point to where the field hides it. */
const WIDE = [2.6, 4.4, 6, 7.8, 9.5, 11.3, 13, 14.6, 16, 17.3, 18.5, 19.2, 19.5], LONG = 204
// The outside at the point and further down, the inside at the point and further down, bare steel, the cut edge. Black on a
// light page; nothing on them is as bright as his eyes.
const STEEL = { dark: ['#625d59', '#54504d', '#3d3a38', '#3e3b39', '#66605b', '#857e78'], light: ['#35312f', '#33302d', '#1d1b1a', '#221f1e', '#4b4642', '#6f6862'] }
/** `y`: how far down they are, in his units; `gap` 1.02 holds him. `side` -1 is the blade behind him, 1 the one before. */
export function blade({ y, gap }, side, theme = 'dark') {
  const [NEAR, NEAR2, FAR, FAR2, BARE, EDGE] = STEEL[theme], half = 47 * gap
  const see = (px, py, pz) => { const u = px * cy + pz * sy, w = py * cp + (pz * cy - px * sy) * sp; return [f(1 + u * cl + w * sl), f(y - 43 + u * sl - w * cl)] }
  const on = (i, across) => { const v = i / 20; return see(side * (19 + (half - 19) * (1 - v) ** 1.15 + 7 * Math.sin(Math.PI * v) * half / 49), -v * LONG, across * WIDE[i]) }
  const strip = to => { const all = [...WIDE.keys()].slice(0, to); return `M${all.map(i => on(i, -1)).join('L')}L${all.reverse().map(i => on(i, 1)).join('L')}Z` }
  const [a, b] = [on(2, 0), on(12, 0)], id = side < 0 ? 'far' : 'near', edge = [...WIDE.keys()].map(i => on(i, -1)).join('L')
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"><stop stop-color="${side < 0 ? FAR : NEAR}"/><stop offset="1" stop-color="${side < 0 ? FAR2 : NEAR2}"/></linearGradient>`
    + `<path d="${strip(13)}" fill="url(#${id})"/>${side < 0 ? `<path d="${strip(5)}" fill="${BARE}"/>` : ''}<path d="M${edge}" fill="none" stroke="${EDGE}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
}

/** How long it takes until the next one sets out, in seconds. */
export const SWAP = 1.75
/** `t` seconds after they set out for `old`, who sleeps; `awake` is he with his eyes open. `behind` as in `enter`; `gone`: there is no coal just now. */
export function swap(t, old, awake) {
  const down = part(t, 0.98, 0.3) ** 2, y = 215 * down - 24 * smooth(part(t, 0.82, 0.16)), s = t - 0.56
  const tongs = { y: mix(130, -26, 1 - (1 - part(t, 0, 0.42)) ** 3) + y, gap: mix(2.15, 1.02, smooth(part(t, 0.46, 0.13))) }
  if (t > 1.3) return { behind: true, pose: { gone: true, ...(t < 1.4 ? { tongs } : {}) } }
  // They have him, and his eyes fly open.
  const him = s < 0 ? old : { ...awake, lid: mix(0.16, 1.1, smooth(s / 0.12)), look: [0, 0.9 * smooth(s / 0.12)] }
  return { behind: t > 0.9, pose: { ...him, lit: 1 - part(t, 0.78, 0.12), y, tongs, squash: (him.squash ?? 0) + (s < 0 ? 0 : 0.08 * Math.exp(-s * 9) * Math.sin(s * 22)) - 0.08 * down } }
}
