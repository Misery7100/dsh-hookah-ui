// Spec 0048 row 2: Mr. Coal on the start screen's input field. One loop draws him, only as often as his state needs.
import { act, coal } from '../coal/figure.js'
import { burn } from '../coal/fire.js'

/** The moment that stands for a state where nothing may move. */
const STILL = { cold: 2.6, work: 6, wait: 3, done: 8, fail: 14 }
const HOT = new Set(['work', 'wait'])
/** How long one state runs into the next, in seconds: cooling down takes its time. */
const blendOf = next => next === 'cold' ? 1.6 : 0.6
const MIXED = ['heat', 'flame', 'y', 'rot', 'squash', 'cap', 'ember', 'sleep']
/** Clearing what is left of a broken one, then the new one landing, before he goes on to what he should show. */
const SWEEP = 0.8, LANDED = 1.1
const clamp = v => Math.min(1, Math.max(0, v)), ease = v => clamp(v) ** 2 * (3 - 2 * clamp(v))

/** Seconds after which an end is not shown as one that has just come. */
const OLD = 20

/** Where in its own time a state begins. `since`: seconds it has already lasted when he is first seen. */
export function start(state, from, since = 0) {
  if (from === undefined) return state === 'cold' ? 0 : state === 'done' ? Math.max(STILL.done, since) : STILL[state]
  // It ended before he knew of it.
  if (from === 'cold' && since > OLD && (state === 'done' || state === 'fail')) return start(state, undefined, since)
  // The same coal gone cold: only a new one lands.
  return state === 'cold' ? 1.4 : state === 'work' && HOT.has(from) ? 5 : state === 'wait' ? 2.3 : 0
}

/** Between two poses, `u` from 0 to 1. */
export function between(a, b, u) {
  const part = Object.fromEntries(MIXED.map(key => [key, (a[key] ?? 0) * (1 - u) + (b[key] ?? 0) * u]))
  const pastA = a.past ?? (() => a.heat ?? 0), pastB = b.past ?? (() => b.heat ?? 0)
  return { ...b, ...part, pivot: b.rot ? b.pivot : a.pivot, past: s => pastA(s) * (1 - u) + pastB(s) * u }
}

/** What he does over time, without a page: times are in milliseconds. */
export function life() {
  let state, then, age, began = 0, before, last, typed = -Infinity, near = 0, seen = 0
  const play = (next, now, at) => {
    before = last && state !== 'sweep' ? { pose: last, t: at, long: blendOf(next) } : undefined
    state = next
    began = now - at * 1000
  }
  return {
    get state() { return then ?? state },
    type(now) { typed = now },
    ask(next, now, since) {
      if (next === (then ?? state)) return
      if (last && (state === 'fail' || then !== undefined)) {
        then = next
        age = since
        if (state === 'fail') { state = 'sweep'; began = now; before = undefined }
      } else play(next, now, start(next, last && state, since))
    },
    /** @returns {{ pose: object, opacity: number, rate: number }} `rate`: frames a second this moment needs. */
    at(now) {
      let t = (now - began) / 1000
      if (state === 'sweep' && t >= SWEEP) { play('cold', now, 0); t = 0 }
      if (then !== undefined && state === 'cold' && t >= LANDED) {
        const next = then
        then = undefined
        if (next !== 'cold') { play(next, now, start(next, 'cold', age)); t = (now - began) / 1000 }
      }
      const dt = Math.min(0.1, (now - seen) / 1000), writes = state === 'cold' && t > LANDED && now - typed < 1600
      seen = now
      // He follows the writing, not each key: he leans in once, stays, and goes back some time after the last one.
      near += ((writes ? 1 : 0) - near) * (1 - Math.exp(-dt * 7))
      if (Math.abs(near - (writes ? 1 : 0)) < 0.004) near = writes ? 1 : 0
      if (state === 'sweep') return { pose: { ...last, pile: (last.pile ?? 0) * (1 - 0.5 * ease(t / SWEEP)), bits: [{ age: t, x: 0, n: 14, kind: 'dust' }, { age: t - 0.15, x: -16, n: 9, kind: 'dust' }] }, opacity: 1 - ease(t / SWEEP), rate: 60 }
      let pose = act(state, t)
      const u = before ? (t - before.t) / before.long : 1
      if (u < 1) {
        const was = before.pose, mixed = between(was, pose, ease(u))
        if (state === 'cold' && was.cap > 0.05) {
          // He shakes the ash off and opens his eyes.
          const s = t - before.t
          Object.assign(mixed, { rot: mixed.rot + 5 * Math.sin(s * 24) * ease(s / 0.15) * Math.exp(-s * 3.5), pivot: [4, 0], cap: was.cap * (1 - ease((s - 0.1) / 0.7)), bits: [{ age: s - 0.12, x: 0, n: 14, kind: 'dust' }, { age: s - 0.35, x: 10, n: 8, kind: 'dust' }] })
          if (s < 0.3) Object.assign(mixed, { glad: was.glad, sleep: was.sleep }); else mixed.lid = 0.16 + 0.84 * ease((s - 0.3) / 0.3)
        }
        pose = mixed
      }
      if (near > 0) {
        const [x, y] = pose.look ?? [0, 0], lid = pose.lid ?? (pose.eyes === 'low' ? 0.16 : 1)
        pose = { ...pose, lid: lid + (1 - lid) * near, look: [x + (-1.3 - x) * near, y + (1.5 - y) * near], rot: (pose.rot ?? 0) * (1 - near) - 5 * near, pivot: pose.rot && near < 0.5 && u < 1 ? pose.pivot : [-42, 0], squash: (pose.squash ?? 0) * (1 - near) }
      }
      last = pose
      return { pose, opacity: state === 'cold' && !before ? clamp(t / 0.18) : 1, rate: u < 1 || near > 0 && near < 1 ? 60 : pace(state, t) }
    },
  }
}

/** Frames a second a state needs. */
const pace = (state, t) => state === 'fail' && t < 9 || state === 'wait' || state === 'cold' && t < 1.4 ? 60 : state === 'cold' && t > 12 || state === 'done' && t > 300 || state === 'fail' ? 12 : 30

/** Puts him on the input field in `page`. @returns {{ set(state: string, since?: number): void, theme(name: string): void, dispose(): void }} */
export function stand(page) {
  const box = document.createElement('div'), inner = document.createElement('div'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  box.dataset.huiCoal = ''
  box.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '-66 -108 132 118')
  // In a root of its own: drawn in the page itself, every picture would have the browser go through the page's whole
  // stylesheet again, 0.4 s of every second.
  const style = document.createElement('style')
  style.textContent = 'div{position:relative;width:100%;height:100%}svg{display:block;width:100%;height:100%;overflow:visible}canvas{position:absolute;pointer-events:none}'
  inner.append(svg)
  box.attachShadow({ mode: 'open' }).append(style, inner)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const him = life()
  let frame, drawn = -Infinity, rate = 60, seen, theme = 'dark'
  const draw = now => {
    frame = requestAnimationFrame(draw)
    if (him.state === undefined || document.hidden) return
    // dsh builds the field anew when the window becomes a phone's, or no longer is one.
    if (!box.isConnected) {
      const card = page.querySelector('[data-composer-card]')
      if (!card) return
      card.append(box)
      seen = undefined
    }
    if (now - drawn < 1000 / rate - 4) return
    drawn = now
    const one = calm.matches ? { pose: act(him.state, STILL[him.state]), opacity: 1, rate: 12 } : him.at(now), last = one.pose
    rate = one.rate
    inner.style.opacity = one.opacity
    // Cold he stands still between two glances: the same picture is not drawn twice.
    const { past, bits = [], ...rest } = last, still = last.still || !past && !bits.some(one => one.age >= 0 && one.age <= 1) || calm.matches, key = last.still ? `${theme} heap` : still ? theme + JSON.stringify(rest, (_, v) => typeof v === 'number' ? Math.round(v * 500) / 500 : v) : undefined
    if (key !== undefined && key === seen) return
    seen = key
    svg.innerHTML = coal({ ...last, theme })
    burn(svg, { flame: last.flame, t: now / 1000 })
  }
  const go = (next, since) => {
    him.ask(next, performance.now(), since)
    box.dataset.huiCoal = next
    rate = 60
  }
  const write = () => { him.type(performance.now()); rate = 60 }
  // On the way down: the editor lets no typing event past itself.
  page.addEventListener('beforeinput', write, true)
  frame = requestAnimationFrame(draw)
  return {
    set: go,
    theme(name) { theme = name; seen = undefined },
    dispose() {
      cancelAnimationFrame(frame)
      page.removeEventListener('beforeinput', write, true)
      box.remove()
    },
  }
}
