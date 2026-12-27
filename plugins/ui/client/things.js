// Spec 0049 row 1: what the agent does as a thing beside its words, where smoke does not say it: small coals for its
// subagents. A picture of 30 by 34, whose slot has its middle at (15, 23); y downwards. Light from the upper left and few
// close tones, as on Mr. Coal, but no heat and no faces: the small ones beside him have those. Drawn from the time alone,
// `t` seconds after it began.
import { clamp, ease } from '../coal/figure.js'

/** Front, top, side, and the crack. */
const COAL = { dark: ['#6f6661', '#978b83', '#463f3b', '#211c19'], light: ['#6a615c', '#8f837a', '#48413d', '#1d1816'] }
const shape = (brush, points, tone) => { brush.fillStyle = tone; brush.beginPath(); points.forEach(([x, y], i) => i ? brush.lineTo(x, y) : brush.moveTo(x, y)); brush.closePath(); brush.fill() }

const FRONT = [[-0.36, 0], [-0.45, -0.1], [-0.47, -0.45], [-0.42, -0.74], [-0.36, -0.8], [0.22, -0.8], [0.24, -0.68], [0.4, -0.64], [0.4, -0.12], [0.33, 0]], SIDE = [[0.33, 0], [0.4, -0.12], [0.4, -0.64], [0.62, -0.78], [0.62, -0.3], [0.53, -0.14]]
const TOP = [[-0.36, -0.8], [-0.12, -0.97], [0.4, -0.97], [0.42, -0.84], [0.22, -0.8]], STEP = [[0.24, -0.68], [0.44, -0.83], [0.62, -0.78], [0.4, -0.64]], RISER = [[0.22, -0.8], [0.42, -0.95], [0.44, -0.83], [0.24, -0.68]]
const CRACK = [[0.22, -0.74], [0.14, -0.6], [0.22, -0.44], [0.12, -0.26], [0.17, -0.12], [0.12, 0]]
const BIG = 10.8, FLOOR = 31, UPON = 21.4
/** One coal on its foot at `x`, `y`; `size` from 0 to 1, `squash` presses it flat. */
function block(brush, x, y, theme, size = 1, squash = 0) {
  if (size < 0.02) return
  const [front, top, side, crack] = COAL[theme], on = points => points.map(([a, b]) => [x + a * BIG * size * (1 + squash / 2), y + b * BIG * size * (1 - squash)])
  shape(brush, on(SIDE), side)
  shape(brush, on(TOP), top)
  shape(brush, on(STEP), top)
  shape(brush, on(RISER), side)
  shape(brush, on(FRONT), front)
  brush.strokeStyle = crack; brush.lineWidth = BIG * 0.04 * size; brush.lineJoin = 'round'
  brush.beginPath(); on(CRACK).forEach(([a, b], k) => k ? brush.lineTo(a, b) : brush.moveTo(a, b)); brush.stroke()
}

/**
 * Seconds of a round; when the third sets out and how long it flies; when all of them are drawn together into the middle
 * and how long that takes. The next round begins before they are gone, so that there is always something to see.
 */
const ROUND = 3.95, OFF = 1.1, FLIES = 0.55, GOES = 3.7, SHUTS = 0.5
/** One coal comes at the left, one at the right, and a third jumps up from behind onto both; they stay, shrink into one point, and it begins anew. */
function coals(brush, t, theme) {
  const u = t % ROUND
  if (t >= ROUND && u + ROUND < GOES + SHUTS) round(brush, u + ROUND, theme)
  round(brush, u, theme)
}
/** One round, `u` seconds after it began. */
function round(brush, u, theme) {
  // They first press together, then grow small.
  const shut = clamp((u - GOES) / SHUTS), pull = ease(shut / 0.75), left = 1 - ease((shut - 0.2) / 0.8), landed = u - OFF - FLIES
  /** A coal with its foot at `x`, `y`, on its way to the middle of the pile. */
  const put = (x, y, size, squash) => block(brush, x + (14.3 - 0.8 * left - x) * pull, y + (21.5 + 5.2 * left - y) * pull, theme, size * left, squash)
  const third = () => {
    const f = clamp((u - OFF) / FLIES), rest = landed > 0 ? 0.16 * Math.exp(-landed * 9) * Math.cos(landed * 20) : 0
    // From the floor over the top of the two, 6 higher than where it lands.
    if (f > 0) put(13.4, FLOOR + (UPON - FLOOR) * f - 4 * 9.8 * f * (1 - f), ease(f / 0.4), rest)
  }
  const press = landed > 0 ? 0.07 * Math.exp(-landed * 8) * Math.cos(landed * 18) : 0
  // It is behind them until it is above them.
  if (u < OFF + FLIES * 0.6) third()
  put(6.6, FLOOR, ease(u / 0.35), press)
  put(20.4, FLOOR, ease((u - 0.55) / 0.35), press)
  if (u >= OFF + FLIES * 0.6) third()
}

/** By working group (work.js). */
export const THINGS = { delegate: coals }
