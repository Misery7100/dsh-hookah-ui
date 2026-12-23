// Spec 0013 rows 5-6: the home screen's dot-matrix hookah, in place of dsh's pixel whale and on its grid
// and scale (192 x 108 cells, the whale's scene box), drawn from the A1 mark's shapes at runtime. A thin
// wisp rises all the time; a click plays bubbles, glowing coals, a puff and two smoke rings for 5.5 s.
// Clicks alternate like the whale's: odd clicks in dots, even clicks in code lettering. At rest the
// hookah is sparse and faint (REST). Under Reduce Motion it is drawn once, at rest, and clicks do nothing.
import { BOWL, HOSE, MOUTH, STEM, TIP, TRAY, VASE } from './brand-art.js'

/**
 * Draw the hookah on a canvas until disposed.
 * @param {HTMLCanvasElement} canvas - styled like the whale's; its color is the dot ink, --hui-code-ink the lettering's.
 * @returns {{ play(): void, redraw(): void, dispose(): void }}
 */
export function attachPixelHookah(canvas) {
  const ctx = canvas.getContext('2d')
  if (ctx === null) return { play() {}, redraw() {}, dispose() {} }
  const COLS = 192, ROWS = 108, ABOVE = 60          // smoke may rise 60 cells above the scene
  const FPS = 24, CALM = 12                          // while a puff plays, and at rest: the wisp moves half a cell a frame
  const REST = 0.45
  const PHRASES = ['ctx.plugin(Hookah)', 'await coals.heat()', 'bowl.pack(flavour)', 'hose.draw()', 'water.bubble()', 'smoke.rise()',
    'await session.puff()', '// Into the Unknown', 'const ring = smoke.ring()', 'yield exhale', 'ctx.on("turn/end", inhale)',
    'await agent.run()', 'return next()', 'useSession()', 'type Context = Harness', 'MCP.connect()']
  let nextFill = 'pixels', fill = 'pixels'
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const S = 3.25, OX = 96 - 11 * S, OY = 104 - 23.2 * S   // mark units (24 box) to cells
  const g = (x, y) => [OX + x * S, OY + y * S]
  const WATER = 18.2                                   // water line, mark units
  const base = new Float32Array(COLS * ROWS)           // body coverage per cell, 0..1
  const vase = new Uint8Array(COLS * ROWS)             // 1 where a cell is water
  ;(() => {
    const off = document.createElement('canvas')
    off.width = COLS; off.height = ROWS
    const o = off.getContext('2d', { willReadFrequently: true })
    o.setTransform(S, 0, 0, S, OX, OY)
    const fill = (d, v) => { o.fillStyle = `rgb(${v},${v},${v})`; o.fill(new Path2D(d)) }
    // Light from the upper left: each shape takes a gradient, so dot size carries the shading.
    const lin = (x0, x1, c0, c1) => { const gr = o.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr }
    const grey = v => `rgb(${v},${v},${v})`
    const glass = o.createRadialGradient(8.6, 15.6, 0.4, 11, 18.6, 6.2)
    glass.addColorStop(0, grey(150)); glass.addColorStop(0.35, grey(70)); glass.addColorStop(1, grey(110))
    o.fillStyle = glass; o.fill(new Path2D(VASE))
    o.save(); o.clip(new Path2D(VASE))
    const water = o.createRadialGradient(8.4, 18.4, 0.5, 11.4, 20.4, 6)
    water.addColorStop(0, grey(255)); water.addColorStop(0.55, grey(200)); water.addColorStop(1, grey(120))
    o.fillStyle = water; o.fillRect(0, WATER, 24, 10)
    o.restore()
    o.strokeStyle = grey(235); o.lineWidth = 0.42; o.stroke(new Path2D(VASE))
    o.fillStyle = lin(7.9, 14.1, grey(255), grey(150)); o.fill(new Path2D(BOWL))
    o.fillStyle = lin(6, 16, grey(255), grey(140)); o.fill(new Path2D(TRAY))
    o.fillStyle = lin(9.4, 13, grey(255), grey(150)); o.fill(new Path2D(STEM))
    o.fillStyle = grey(190); o.fill(new Path2D(HOSE))
    o.fillStyle = lin(1.9, 4.1, grey(255), grey(160)); o.fill(new Path2D(TIP))
    const px = o.getImageData(0, 0, COLS, ROWS).data
    // A fixed dither, like the whale atlas's uneven dots.
    for (let i = 0; i < COLS * ROWS; i++) { const n = Math.sin(i * 12.9898 + (i % COLS) * 78.233) * 43758.5453; base[i] = px[i * 4] / 255 * (0.82 + 0.36 * (n - Math.floor(n))) }
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, COLS, ROWS)
    o.setTransform(S, 0, 0, S, OX, OY); o.save(); o.clip(new Path2D(VASE)); o.fillStyle = '#fff'; o.fillRect(0, WATER + 0.5, 24, 10); o.restore()
    const w = o.getImageData(0, 0, COLS, ROWS).data
    for (let i = 0; i < COLS * ROWS; i++) vase[i] = w[i * 4] > 200 ? 1 : 0
  })()
  const smoke = new Float32Array(COLS * (ROWS + ABOVE))
  // Value noise scrolled upward breaks the smoke into wisps.
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
  const fade = q => q * q * (3 - 2 * q)
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi)
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  let rings = []
  const field = new Float32Array(COLS * (ROWS + ABOVE))
  const ringf = new Float32Array(COLS * (ROWS + ABOVE))
  let parts = [], bubbles = []
  let width = 0, height = 0, cell = 0, left = 0, top = 0
  let raf = 0, timer = 0, last = 0, t0 = performance.now(), puffAt = -Infinity, spawnAcc = 0
  const [bx, by] = g(11, 0.9)                           // bowl top
  const [mx, my] = g(...MOUTH)                          // the mouthpiece points up
  function spawn(x, y, n, o) {
    for (let k = 0; k < n; k++) parts.push({
      x0: x + (Math.random() - 0.5) * (o.spread ?? 1.5), x, y, vx: (o.vx ?? 0) + (Math.random() - 0.5) * 0.8,
      vy: -(o.speed ?? 6) * (0.75 + Math.random() * 0.5), drift: (Math.random() - 0.5) * (o.drift ?? 3), r0: o.r0 ?? 1.1, r1: (o.r1 ?? 5) * (0.8 + Math.random() * 0.4),
      age: 0, life: (o.life ?? 6) * (0.8 + Math.random() * 0.4), k: o.k ?? 0.5, ph: Math.random() * 6.28, wob: o.wob ?? 2.2,
    })
  }
  function step(dt, now) {
    const t = (now - t0) / 1000
    const since = (now - puffAt) / 1000
    {                                                    // the idle wisp
      spawnAcc += dt * 3
      while (spawnAcc >= 1) { spawnAcc -= 1; spawn(bx, by, 1, { speed: 5, r1: 5, k: 0.26, life: 7, spread: 0.8, wob: 3 }) }
    }
    if (since < 5.5) {                // a puff: bubbles, then the bowl and the mouthpiece breathe out
      if (since < 2.4 && Math.random() < dt * 14) {
        const cols = []
        for (let x = Math.round(g(7, 0)[0]); x <= Math.round(g(15, 0)[0]); x++) cols.push(x)
        const x = cols[Math.floor(Math.random() * cols.length)]
        bubbles.push({ x, y: g(0, 22.4)[1], v: 7 + Math.random() * 6 })
      }
      if (since > 0.4 && since < 2.6) spawn(bx, by, Math.random() < dt * 7 ? 1 : 0, { speed: 8, r1: 7, k: 0.7, life: 6.5, wob: 5, drift: 7 })
      if (since > 1.1 && since < 1.9) spawn(mx, my - 1, Math.random() < dt * 30 ? 1 : 0, { speed: 8, vx: -3, r1: 8, k: 0.5, life: 5, spread: 2, wob: 4, drift: 8 })
      for (const at of [1.6, 2.5]) if (since - dt < at && since >= at) rings.push({ x: mx, y: my - 3, age: 0 })
    }
    smoke.fill(0); ringf.fill(0)
    // Smoke rings: an ellipse that rises, drifts a little left, widens and fades.
    rings = rings.filter(r => (r.age += dt) < 4.5)
    for (const r of rings) {
      const u = r.age / 4.5, R = 3 + 14 * Math.sqrt(u), cx = r.x - 8 * u, cy = r.y - 42 * u + ABOVE, a = 1.4 * Math.min(1, u * 10) * (1 - u) ** 1.2
      for (let y = Math.max(0, Math.floor(cy - R * 0.5 - 2)); y <= Math.ceil(cy + R * 0.5 + 2); y++) {
        for (let x = Math.max(0, Math.floor(cx - R - 2)); x <= Math.min(COLS - 1, Math.ceil(cx + R + 2)); x++) {
          const d = Math.abs(Math.hypot((x + 0.5 - cx) / R, (y + 0.5 - cy) / (R * 0.45)) - 1) * R
          if (d < 2 && y < ROWS + ABOVE) ringf[y * COLS + x] += a * (1 - d / 2)
        }
      }
    }
    parts = parts.filter(p => (p.age += dt) < p.life)
    for (const p of parts) {
      const u = p.age / p.life
      p.y += p.vy * dt * (1 - 0.45 * u)
      // A slow wind that bends with height curls the column; each puff adds its own sway.
      const wind = 4 * Math.sin((by - p.y) * 0.07 - t * 0.6) + 2.5 * Math.sin((by - p.y) * 0.17 + t * 0.9)
      p.x0 += (p.vx * (1 - 0.5 * u) + p.drift * u) * dt
      p.x = p.x0 + wind * Math.min(1, u * 2.5) + p.wob * u * Math.sin(p.ph + p.age * 1.4)
      const r = p.r0 + (p.r1 - p.r0) * Math.sqrt(u)
      const a = p.k * Math.min(1, u * 8) * (1 - u) ** 1.5
      const cx = p.x, cy = p.y + ABOVE
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(ROWS + ABOVE - 1, Math.ceil(cy + r)); y++) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(COLS - 1, Math.ceil(cx + r)); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r
          if (d < 1) smoke[y * COLS + x] += a * (1 - d * d)
        }
      }
    }
    bubbles = bubbles.filter(b => (b.y -= b.v * dt) > g(0, WATER + 0.6)[1])
  }
  function dot(x, y, a, size) {
    if (a < 0.02) return
    ctx.globalAlpha = Math.min(1, a)
    ctx.beginPath()
    ctx.arc(left + (x + 0.5) * cell, top + (y + 0.5) * cell, cell * size, 0, Math.PI * 2)
    ctx.fill()
  }
  // How far a puff has come: 0 at rest, 1 while it plays, easing in over .5 s and out over its last 1.5 s.
  function active(since) { return since < 0 || since > 5.5 ? 0 : Math.min(1, since / 0.5, (5.5 - since) / 1.5) }
  function build(now) {
    const t = (now - t0) / 1000
    const since = (now - puffAt) / 1000
    const level = REST + (1 - REST) * active(since)
    const glow = Math.max(0.15, since < 4 ? Math.sin(Math.min(1, since / 0.6) * Math.PI / 2) * (1 - Math.max(0, since - 2.5) / 1.5) : 0)
    field.fill(0)
    const hole = new Set(), cap = new Set()
    for (const b of bubbles) { const i = Math.round(b.y) * COLS + b.x; hole.add(i); hole.add(i + 1); cap.add(i - COLS); cap.add(i - COLS + 1) }
    for (let i = 0; i < COLS * ROWS; i++) {
      let v = base[i]
      if (hole.has(i) && vase[i]) v = 0.06
      else if (cap.has(i) && vase[i]) v = 1
      else if (vase[i] && since < 2.6) v *= 0.85 + 0.15 * Math.sin(t * 9 + (i % COLS) * 0.7)
      field[i + ABOVE * COLS] = v * level
    }
    for (const dx of [-2, 0, 2]) field[(Math.round(by) - 1 + ABOVE) * COLS + Math.round(bx) + dx] = 0.45 + 0.55 * glow * (0.75 + 0.25 * Math.sin(t * 7 + dx))
    for (let i = 0; i < COLS * (ROWS + ABOVE); i++) {
      let s = smoke[i]
      if (s > 0.02) {
        const x = i % COLS, y = (i - x) / COLS
        const n = 0.65 * noise(x * 0.14, (y + t * 5) * 0.14) + 0.35 * noise(x * 0.37 + 9, (y + t * 8) * 0.37)
        const m = Math.min(1, Math.max(0, (n - 0.3) / 0.35))
        s = (1 - Math.exp(-1.6 * s)) * m * m * (3 - 2 * m)
      }
      s = Math.min(1, s + ringf[i])
      if (s > field[i]) field[i] = s
    }
    return since
  }
  // Dots: sparse like the whale's; a cell is kept by chance, brighter cells more often, and drawn small.
  function paintDots(alpha) {
    for (let i = 0; i < COLS * (ROWS + ABOVE); i++) {
      const v = field[i]
      if (v < 0.035 || keep[i] > 0.4 + 0.75 * v) continue
      const x = i % COLS, y = (i - x) / COLS - ABOVE
      dot(x, y, alpha * 0.52 * (0.4 + 0.6 * v), 0.34 * v ** 0.6)
    }
  }
  // Code: lettering cut out by the field, as the whale's code fill does.
  function paintCode(alpha) {
    if (!lettered) letter()
    const img = matte.createImageData(COLS, ROWS + ABOVE)
    for (let i = 0; i < field.length; i++) img.data[i * 4 + 3] = Math.min(255, field[i] * 300)
    matte.putImageData(img, 0, 0)
    const h = cell * (ROWS + ABOVE)
    lay.clearRect(0, 0, layer.width, layer.height)
    lay.globalCompositeOperation = 'source-over'
    lay.drawImage(lettering, 0, 0, layer.width, layer.height)
    lay.globalCompositeOperation = 'destination-in'
    lay.drawImage(mask, 0, 0, layer.width, layer.height)
    ctx.globalAlpha = alpha
    ctx.drawImage(layer, left, top - ABOVE * cell, COLS * cell, h)
  }
  function paint(now) {
    ctx.clearRect(0, 0, width, height)
    const since = build(now)
    if (since > 5.5 || since < 0) fill = 'pixels'
    // Into and out of a code puff the two cross-fade.
    const c = fill === 'code' ? active(since) : 0
    if (c < 1) paintDots(1 - c)
    if (c > 0) paintCode(c)
    ctx.globalAlpha = 1
  }
  function tick(now) {
    // Asking for every frame of the screen would make the browser draw the page each time (spec 0036 row 4).
    const due = 1000 / (now - puffAt < 6000 ? FPS : CALM)
    timer = setTimeout(() => { raf = requestAnimationFrame(tick) }, due - 9)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    step(dt, now)
    paint(now)
  }
  function stop() { clearTimeout(timer); cancelAnimationFrame(raf); raf = 0 }
  // Back to rest: no puff, no smoke (Reduce Motion draws only this).
  function rest() { puffAt = -Infinity; fill = 'pixels'; parts = []; bubbles = []; rings = [] }
  function resize() {
    width = canvas.clientWidth; height = canvas.clientHeight
    const dpr = Math.min(devicePixelRatio, 2)
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = getComputedStyle(canvas).color
    const sceneWidth = Math.min(Math.max(width * 0.94, 720), height * 1.6, 1120) * 1.12
    cell = sceneWidth / COLS
    left = (width - sceneWidth) / 2
    top = height * 0.43 - sceneWidth * ROWS / COLS / 2
    lettered = false
    if (reduce.matches) { stop(); rest() }
    paint(performance.now())                           // a new size empties the canvas
  }
  const keep = new Float32Array(COLS * (ROWS + ABOVE)).map((_, i) => hash(i % COLS, Math.floor(i / COLS) + 0.5))
  const mask = document.createElement('canvas'), layer = document.createElement('canvas'), lettering = document.createElement('canvas')
  mask.width = COLS; mask.height = ROWS + ABOVE
  const matte = mask.getContext('2d'), lay = layer.getContext('2d'), ink = lettering.getContext('2d')
  let lettered = false                                 // the lettering is drawn for the first code puff, not at the start
  function letter() {
    lettered = true
    const dpr = Math.min(devicePixelRatio, 2), w = COLS * cell, h = (ROWS + ABOVE) * cell, size = 7
    for (const c of [layer, lettering]) { c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr) }
    ink.setTransform(dpr, 0, 0, dpr, 0, 0)
    const style = getComputedStyle(canvas)
    ink.fillStyle = style.getPropertyValue('--hui-code-ink').trim() || style.color
    ink.font = `500 ${size}px ${style.fontFamily}`
    ink.textBaseline = 'middle'
    let seed = 0x9e3779b9
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000 }
    for (let y = size; y < h; y += size * 1.2) {
      for (let x = -random() * size * 10; x < w;) {
        const text = PHRASES[Math.floor(random() * PHRASES.length)]
        ink.globalAlpha = 0.65 + random() * 0.35
        ink.fillText(text, x, y)
        x += ink.measureText(text).width + size * (0.35 + random() * 0.65)
      }
    }
    ink.globalAlpha = 1
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()
  const onReduce = () => { stop(); if (reduce.matches) { rest(); paint(performance.now()) } else raf = requestAnimationFrame(tick) }
  reduce.addEventListener('change', onReduce)
  if (!reduce.matches) raf = requestAnimationFrame(tick)
  return {
    play() { if (reduce.matches || performance.now() - puffAt < 5500) return; puffAt = performance.now(); fill = nextFill; nextFill = fill === 'pixels' ? 'code' : 'pixels'; stop(); raf = requestAnimationFrame(tick) },
    redraw() { ctx.fillStyle = getComputedStyle(canvas).color; lettered = false; if (reduce.matches) paint(performance.now()) },
    dispose() { stop(); ro.disconnect(); reduce.removeEventListener('change', onReduce) },
  }
}
