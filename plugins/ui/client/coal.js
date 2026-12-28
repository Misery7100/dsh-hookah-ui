// Spec 0048: Mr. Coal on the input field, of the start screen and of a session. One loop draws him, only as often as his state needs.
import { FLICK, SWING, act, blink, coal, crackBehind, inner, nods, pulse } from '../coal/figure.js'
import { SWAP, blade, swap } from '../coal/tongs.js'

/** The moment that stands for a state where nothing may move. */
const STILL = { cold: 2.6, work: 6, wait: 3, done: 150, fail: 14 }
/** How long one state runs into the next, in seconds: cooling down takes its time. */
const blendOf = next => next === 'cold' ? 1.6 : 0.6
const MIXED = ['heat', 'amber', 'blue', 'red', 'tide', 'y', 'rot', 'squash', 'cap', 'ember', 'sleep']
const clamp = v => Math.min(1, Math.max(0, v)), ease = v => clamp(v) ** 2 * (3 - 2 * clamp(v))

/** Two moods, `u` from the one to the other. */
const FEELS = { tilt: 0, under: 0, squeeze: 0, left: 1, right: 1, wink: 0 }
const feels = (a = {}, b = {}, u) => Object.fromEntries(Object.entries(FEELS).map(([key, none]) => [key, (a[key] ?? none) * (1 - u) + (b[key] ?? none) * u]))

/** Seconds after which an end is not shown as one that has just come. */
const OLD = 20

/** How far into heating up a surface of this heat is, in seconds: it takes 5 to its first peak. */
const heated = heat => { let t = 0; while (t < 5 && act('work', t).heat < heat) t += 0.05; return Math.min(5, t) }

/** Where in its own time a state begins. `since`: seconds it has already lasted when he is first seen; `heat`: his own then. */
export function start(state, from, since = 0, heat = 1) {
  // At work he comes between two draws: no spark is to fly before he is there.
  if (from === undefined) return state === 'cold' ? 0 : state === 'work' ? 8.6 : state === 'done' ? Math.max(8, since) : STILL[state]
  // It ended before he knew of it.
  if (from === 'cold' && since > OLD && (state === 'done' || state === 'fail')) return start(state, undefined, since)
  return state === 'cold' ? 1.4 : state === 'work' ? heated(heat) : state === 'wait' ? 2.3 : 0
}

/** Two glows in his crack as one, each [how high, how strong], by how much is to be seen of each: none leaps as it comes or goes. */
const glows = ([high, strong] = [0, 0], [low, weak] = [0, 0]) => {
  const one = high * strong, other = low * weak, all = one + other
  if (all <= 0.001) return undefined
  const most = Math.max(one, other), up = Math.max(most, (high * one + low * other) / all)
  return [up, most / up]
}

/** Between two poses, `u` from 0 to 1, `s` seconds after the first: its sparks fly on and go out. */
export function between(a, b, u, s = 0) {
  const part = Object.fromEntries(MIXED.map(key => [key, (a[key] ?? 0) * (1 - u) + (b[key] ?? 0) * u]))
  const pastA = a.past ?? (() => a.heat ?? 0), pastB = b.past ?? (() => b.heat ?? 0)
  const mix = (one, other) => s2 => one(s2) * (1 - u) + other(s2) * u, past = mix(pastA, pastB), ca = crackBehind(pastA), cb = crackBehind(pastB)
  past.inner = mix(inner(pastA), inner(pastB))
  past.behind = { less: ca.less * (1 - u) + cb.less * u, late: ca.late * (1 - u) + cb.late * u }
  // Each turns about its own point; the one that turns more has more of a say.
  const wa = Math.abs(a.rot ?? 0) * (1 - u), wb = Math.abs(b.rot ?? 0) * u, share = wa + wb ? wb / (wa + wb) : u, [ax, ay] = a.pivot ?? [0, 0], [bx, by] = b.pivot ?? [0, 0]
  const bits = [...b.bits ?? [], ...(a.bits ?? []).filter(one => one.kind === 'spark' && one.age > 0).map(one => ({ ...one, age: one.age + s, fade: (one.fade ?? 1) * (1 - u) }))]
  const vein = glows(a.vein && [a.vein[0], a.vein[1] * (1 - u)], b.vein && [b.vein[0], b.vein[1] * u])
  return { ...b, ...part, vein, bits, mood: { ...feels(a.mood, b.mood, u), squeeze: b.mood?.squeeze ?? 0, wink: b.mood?.wink ?? 0 }, look: [0, 1].map(i => (a.look?.[i] ?? 0) * (1 - u) + (b.look?.[i] ?? 0) * u), pivot: [ax + (bx - ax) * share, ay + (by - ay) * share], past }
}

/** How long he takes to a state's own heat, in seconds. */
const WARMING = { wait: 4, fail: 1.6 }
/** How long the inside keeps its heat once nothing heats him any more, and how fast he cools when he was stopped, in seconds. */
const KEEPS = { done: 2.1, cold: 1 }, stopped = t => t < 0 ? 1 : Math.exp(-((t / 2.2) ** 1.35))
/**
 * The heat goes on from what it was, `t` seconds after `was`: work that ends early leaves him half warm, and he cools from
 * there. The states themselves begin with a hot coal. When nothing heats him any more no part of him gets hotter, not by
 * what was still on its way up in him either, and the crack keeps its heat longer than the skin. New work goes on by itself
 * (start); only the light of a question goes out slowly in the crack.
 */
export function carry(state, pose, was, t) {
  if (state === 'work') return { ...pose, ember: (was.amber ?? 0) * (was.ember ?? 0) * (1 - ease(t / 3)) }
  const from = was.heat ?? 0, before = was.past ?? (() => from), own = pose.past ?? (() => pose.heat ?? 0), long = WARMING[state]
  let past
  if (state in KEEPS) {
    const left = state === 'done' ? own : s => stopped(t - s), inside = inner(before)
    past = s => before(s) * left(0)
    past.inner = s => inside(s) * left(KEEPS[state])
    past.behind = crackBehind(before)
  } else past = s => { if (s >= t) return before(s - t); const u = ease((t - s) / long); return from * (1 - u) + own(s) * u }
  const next = { ...pose, past, heat: past(0) }
  // The inside warms last: the crack is lit once he has been hot for three seconds. What still glows in it goes on.
  if (state === 'wait') next.ember = Math.max(Math.min(was.ember ?? 0, pose.ember), pose.ember * ease((past(3) - 0.3) / 0.35))
  // What is left of a finish stays blue, and the blue that has begun to climb goes on to the top.
  if (state === 'cold' && was.tide > 0) next.tide = was.tide + (1 - was.tide) * ease(t / 1.2)
  if (state === 'done') next.tide = Math.max(pose.tide, was.tide ?? 0)
  // A glow that still climbs in his crack is gone before he forgets the colour.
  if (state === 'cold') next.blue = (was.blue ?? 0) * (1 - ease((t - 0.8) / 0.8))
  // The light of a question stays in the crack until the blue ember is there.
  if (state === 'done') next.ember = Math.max(pose.ember, (was.ember ?? 0) * (1 - ease((t - 2.5) / 1.5)))
  // Work that was over at once leaves his crack dark: the blue climbs it from the foot, and the ember takes over from it.
  const weak = 1 - Math.min(1, from / 0.6)
  if (state === 'done') next.blue = Math.max(pose.blue, weak * ease(t / 0.9))
  if (state === 'done' && t < 4) next.vein = [Math.max(was.high ?? 0, 1.08 * ease((t - 0.2) / 1.3)), weak * ease(t / 0.5) * (1 - ease((t - 2.2) / 1.8))]
  return next
}

// The jump from behind the field: 95 down, up over the edge, 26 high, and down on it.
const RISE = 0.42, PULL = 2 * 121 / RISE ** 2, LAND = RISE + Math.sqrt(2 * 26 / PULL), SETTLED = LAND + 1
/** Into a failure, when there is a heap to flick away: he is not cleared before he has fallen apart. */
const HEAP = 5.2
/** How long an old heap takes to rise. */
const HEAPED = 0.9
/** So long after it began to rise it is seen, at least, before it is flicked away. */
const LIES = 1.6
/** In a session he only comes up. */
const UP = 0.55
/**
 * How he appears, `t` seconds after he set out: a jump from behind the field, with a little dust where he lands; `small`,
 * he comes up behind it as far as he looks over it. A heap from before does not jump: it rises slowly over the edge.
 * @returns {{ pose: object, behind?: boolean }} `behind`: the field still hides what is below its edge.
 */
export function enter(pose, t, small) {
  if (pose.since > 1) { const u = ease(t / HEAPED); return { behind: u < 1, pose: { ...pose, still: false, lit: ease((t - HEAPED) / 0.3), y: 40 * (1 - u) } } }
  // He arrives half asleep: a slit, pressed together where he lands, and then he opens his eyes.
  const opens = small ? UP : LAND + 0.18, u = ease((t - opens) / 0.4), full = lidOf(pose)
  const slit = small ? 0.14 : 0.22 - 0.16 * ease((t - LAND + 0.06) / 0.1)
  if (u < 1) pose = { ...pose, lid: Math.min(full, slit + (full - slit) * u) }
  if (small) { const u = clamp(t / UP) - 1; return { pose: { ...pose, y: (pose.y ?? 0) - 100 * u ** 3 - 26 * (u ** 3 + u ** 2) } } }
  const s = t - LAND, y = t < LAND ? -26 + PULL / 2 * (t - RISE) ** 2 : 0
  const squash = s < 0 ? -0.07 * clamp((RISE - t) / RISE) : 0.11 * Math.exp(-s * 9) * Math.cos(s * 22)
  return { behind: t < RISE, pose: { ...pose, lit: ease((t - RISE) / (LAND - RISE)), y: y + (pose.y ?? 0), squash: squash + (pose.squash ?? 0), bits: [...pose.bits ?? [], { age: s, x: 0, n: 10, kind: 'dust' }] } }
}

/** What he does over time, without a page: times are in milliseconds. `small`: he is there all day, so he takes less. */
export function life(small = false) {
  let state, then, tells, age, began = 0, before, warm, last, out = -Infinity, typed = -Infinity, poked = -Infinity, turned = 0, swept, seen = 0, old, cleared, added = {}, nice, jolted = -Infinity, inhaled = -Infinity, deep = true, worked = -Infinity
  const play = (next, now, at) => {
    cleared = undefined
    // The ash on his head does not fade: woken by somebody he shakes it off himself, and new work flicks it off.
    if (last?.cap > 0.05 && last.swept === undefined && state !== 'sweep') swept = { at: now, cap: last.cap, shaken: next === 'cold' }
    // Where a shake or a start goes on in the next state, it is added there again.
    const goes = next === 'cold' || next === 'done' ? added : {}, less = key => (last[key] ?? 0) - (goes[key] ?? 0)
    before = last && state !== 'sweep' ? { pose: { ...last, cap: 0, rot: less('rot'), y: less('y'), squash: less('squash') }, t: at, long: blendOf(next) } : undefined
    // Only what comes live goes on from his heat; an old end is long cold.
    // The blue of a finish starts as high as a breath he is still taking is about to get.
    const breath = (now - inhaled) / 1000
    warm = before && (next === 'work' || at < 5) ? { was: { ...last, high: breath < BREATHES ? climbs(breath + 0.2, deep) : 0 }, t: at } : undefined
    state = next
    began = now - at * 1000
  }
  return {
    get state() { return then ?? state },
    /** Nothing is asked of him, and nothing is on its way: a click may wake him. */
    get rests() { return then === undefined && (state === 'cold' || state === 'done') },
    /** Whether he has slept so long that he is not woken, but exchanged for a fresh one. */
    spent(now) { return last !== undefined && then === undefined && state === 'done' && now - out > SETTLED * 1000 && now - began >= SPENT },
    /** The computer slept as well, and its clock with it: he has slept for `ms` more. */
    nap(ms) { if (state === 'done') { began -= ms; if (cleared !== undefined) cleared -= ms } },
    /** Whether he has shaken his ash off a short while ago. */
    clean(now) { return cleared !== undefined && now - cleared < AGAIN * 1000 },
    /** Somebody writes; he looks on for `hold` ms. */
    type(now, hold = 1850) { typed = Math.max(typed, now + hold) },
    /** A message went out, a pull on the hookah: he breathes in, deeper when he has long been cold. */
    breathe(now) {
      if (last) this.at(now)
      if (state === 'work') worked = now
      // A quick second message goes on with the breath he is taking; and he has none while he falls apart, is swept off or exchanged.
      if (now - inhaled < BREATHES * 1000 || state === 'fail' || then !== undefined) return
      inhaled = now
      deep = now - worked > COOLED * 1000
    },
    /** A file came: he looks at it, and is pleased. */
    file(now) { this.type(now, GLANCE); nice ??= now },
    /**
     * Somebody clicked him. Just finished he only shakes his ash off, and is glad and cools as before; asleep after a finish
     * he wakes, drowsy he opens his eyes. Without ash he starts.
     * @returns {boolean} Whether that woke him from a finish.
     */
    poke(now) {
      if (!this.rests) return false
      if (state === 'done') {
        this.at(now)
        if (last.sleep > 0.1) { this.ask('cold', now); return true }
        if (swept || now - out <= SETTLED * 1000 || now - poked <= HOP * 1000) return false
        if (last.cap > 0.05) { swept = { at: now, cap: last.cap, shaken: true }; cleared = now } else poked = now
      } else if (!swept && now - out > SETTLED * 1000 && now - jolted > JOLT * 1000 && now - poked > HOP * 1000) {
        this.at(now)
        const t = (now - began) / 1000
        before = { pose: last, t: 0, long: 0.4 }
        if (warm) warm.t -= t
        began = poked = jolted = now
      }
      return false
    },
    /**
     * Before he is first seen: what is left of him lies there, and once it is flicked away a fresh one asks.
     * `told` is called when a heap, this one or one that lies there already, is flicked away for a question.
     * @returns {boolean} Not once he was seen.
     */
    remains(now, told) {
      if (last) { if (state === 'fail') tells = told; return false }
      this.ask('fail', now, OLD + 1)
      then = 'wait'
      tells = told
      return true
    },
    /** While he asks: he falls apart for one that failed, and a fresh one goes on asking. @returns {boolean} Not while he cannot. */
    breaks(now) {
      if (!last || state !== 'wait') return false
      this.ask('fail', now, 0)
      this.ask('wait', now)
      return true
    },
    ask(next, now, since) {
      if (state === 'work') worked = now
      if (since !== undefined && (next === 'done' || next === 'fail')) worked = Math.max(worked, now - since * 1000)
      if (next === (then ?? state)) {
        // Another end came, of a turn nobody told him of: he has not slept since the former one.
        // ponytail: an end's time is the host's, `began` the browser's; clocks more than 10 s apart can make a former end look new.
        if (state === 'done' && then === undefined && now - since * 1000 > began + 10000) {
          const wiped = swept?.shaken ? swept : undefined
          play(next, now, start(next, undefined, since))
          // Old ash is flicked off, as by any new work; what he has shaken off stays off. New ash gathers from nothing.
          cleared = now
          if (wiped) swept = wiped
          if (before) before.pose = { ...last, cap: 0 }
        }
        return
      }
      const spent = next === 'cold' && this.spent(now)
      // He may have leaned to the writing when he was last drawn; that is long over.
      if (spent) turned = 0
      // Out of sight he is not drawn, and the last picture may be old.
      if (last) this.at(now)
      if (spent) {
        old = { ...last, breath: false }
        then = next
        age = since
        state = 'swap'
        began = now
        before = warm = swept = undefined
        // What is written meanwhile, the next one looks at.
        if (typed > now) typed += (SWAP + SETTLED) * 1000
      } else if (last && (state === 'fail' || then !== undefined)) {
        then = state === 'fail' && next === 'fail' ? undefined : next
        age = since
      } else {
        const heap = next === 'fail' && since > OLD
        then = tells = undefined
        if (!last || heap) out = now
        play(next, now, start(next, last && state, since, last?.heat))
        // Nothing of the one who stood there is left in an old heap.
        if (heap) before = warm = swept = undefined
      }
    },
    /** @returns {{ pose: object, behind?: boolean, rate: number }} `rate`: frames a second this moment needs. */
    at(now) {
      // A page that is busy, as while it loads, holds the jump up instead of swallowing it.
      if (seen - out < SETTLED * 1000) out += Math.max(0, now - Math.max(seen, out) - 40)
      let t = (now - began) / 1000
      if (state === 'fail' && then !== undefined && t >= HEAP && now - out >= LIES * 1000) { if (then === 'wait') tells?.(); tells = undefined; last = act('fail', t); state = 'sweep'; began = now; before = warm = undefined; t = 0 }
      if (state === 'sweep' && t >= FLICK || state === 'swap' && t >= SWAP) {
        // A new one, and he goes straight on to what he should show.
        const next = then
        then = old = undefined
        state = 'cold'
        last = act('cold', 1.4)
        out = now
        play(next, now, start(next, 'cold', age, 0))
        t = (now - began) / 1000
      }
      if (state === 'swap') { seen = now; return { ...swap(t, old, { ...act('cold', 1.4), cap: old.cap, blue: (old.blue ?? 0) * (1 - ease((t - 0.5) / 0.4)) }), rate: 60 } }
      const come = (now - out) / 1000
      const dt = Math.min(0.1, (now - seen) / 1000), writes = state === 'cold' && come > SETTLED && now < typed && !swept?.shaken
      seen = now
      // He follows the writing, not each key: he leans in once, stays, and goes back some time after the last one.
      turned = clamp(turned + (writes ? dt / LEAN : -dt / BACK))
      const near = ease(turned)
      if (state === 'sweep') return { pose: { ...last, still: false, bits: [], since: (last.since ?? 0) + t, flick: t }, rate: 60 }
      let pose = act(state, t)
      // While he watches the writing he has no other mood; one that is just ending may still fade.
      if (near > 0) pose = { ...pose, mood: feels(pose.mood, {}, near) }
      if (warm) {
        pose = carry(state, pose, warm.was, t - warm.t)
        if (t - warm.t > 30 || state === 'cold' && pose.heat < 0.004 && !pose.blue) warm = undefined
      }
      const u = before ? (t - before.t) / before.long : 1
      if (u < 1) {
        const was = before.pose, mixed = between(was, pose, ease(u), t - before.t)
        // Nor do his eyes snap open.
        const was0 = was.glad > 0.5 || was.mood?.wink > 0.5 ? 0.16 : lidOf(was), full = lidOf(mixed)
        if (was0 < full) mixed.lid = was0 + (full - was0) * ease((t - before.t) / 0.35)
        pose = mixed
      }
      added = {}
      // What he shook off gathers again, slowly.
      if (cleared !== undefined) pose = { ...pose, cap: pose.cap * ease((now - cleared) / 1000 / AGAIN) }
      if (swept) {
        const s = (now - swept.at) / 1000
        if (swept.shaken && (state === 'done' || state === 'cold')) { added.rot = shaking(s); pose = { ...pose, rot: (pose.rot ?? 0) + added.rot, pivot: [4, 0] }
          // Nobody shakes dust off with open eyes. After it he blinks twice.
          if (s < PRESSED) pose = { ...pose, sleep: 0, mood: { squeeze: 1 } }
          else if (state === 'cold') pose = { ...pose, lid: (0.16 + (lidOf(pose) - 0.16) * ease((s - PRESSED) / 0.18)) * (1 - 0.9 * blink(s, 1.06, 1.28)) }
          if (nice !== undefined) { nice = now; typed = Math.max(typed, now + GLANCE) }
        }
        if (s < (swept.shaken ? SHAKEN : FLICK)) pose = { ...pose, cap: swept.cap, swept: s, shaken: swept.shaken }; else swept = undefined
      }
      const hop = (now - poked) / 1000 / HOP
      if (hop < 1 && (state === 'cold' || state === 'done')) {
        added = { ...added, y: -9 * Math.sin(clamp(hop / 0.6) * Math.PI), squash: hop < 0.6 ? -0.05 * Math.sin(hop / 0.6 * Math.PI) : 0.07 * Math.sin((hop - 0.6) / 0.4 * Math.PI) }
        pose = { ...pose, y: (pose.y ?? 0) + added.y, squash: (pose.squash ?? 0) + added.squash }
      }
      // A click startles him: his eyes are small for a moment, then he blinks.
      const jolt = (now - jolted) / 1000, startled = state === 'cold' && jolt < JOLT
      if (startled) {
        const tiny = pulse(jolt, 0, 0.75, 0.07), small = 1 - 0.54 * tiny, [x, y] = pose.look ?? [0, 0]
        pose = { ...pose, lid: lidOf(pose) * (1 + 0.12 * tiny) * (1 - 0.92 * blink(jolt, 0.95, 1.2)), look: [x * (1 - tiny), y * (1 - tiny) - 0.5 * tiny], mood: feels(pose.mood, { left: small, right: small }, tiny) }
      }
      // He was woken: back from the writing he looks about again before he gets drowsy.
      if (state === 'cold' && near === 1 && u >= 1 && !warm && t > 6) { before = undefined; began = now - t % 6 * 1000 }
      if (near > 0) {
        const blink = now / 1000 % 3.7
        const [x, y] = pose.look ?? [0, 0], lid = lidOf(pose), own = (pose.rot ?? 0) * (1 - near), [px, py] = pose.pivot ?? [0, 0]
        // He turns about his own point as far as the turn is his own, and about his left foot as far as he leans.
        const part = Math.abs(own) / (Math.abs(own) + 5 * near)
        pose = { ...pose, breath: false, lid: (lid + (1 - lid) * near) * (1 - (blink < 0.18 ? 0.9 * near * Math.sin(blink / 0.18 * Math.PI) : 0)), look: [x + (-1.3 - x) * near, y + (1.5 - y) * near], rot: own - 5 * near, pivot: [-42 + (px + 42) * part, py * part], squash: (pose.squash ?? 0) * (1 - near) }
      }
      const joy = nice === undefined ? -1 : (now - nice) / 1000
      if (nice !== undefined && come < SETTLED) { nice = now; typed = Math.max(typed, now + GLANCE) }
      // The page tells of the file before it tells that he is awake.
      else if (joy > 2.8 || state !== 'cold' && state !== 'done') nice = undefined
      else if (state === 'cold' && joy >= 0 && near > 0) {
        // Wide eyes, then a smile and two small nods.
        const oh = near * pulse(joy, 0, 0.7, 0.15), yes = near * pulse(joy, 0.8, 2.4, 0.2), big = 1 + 0.08 * oh
        pose = { ...pose, lid: lidOf(pose) * (1 + 0.15 * oh) * (1 - 0.9 * blink(joy, 0.72, 2.6)), y: (pose.y ?? 0) - 2.5 * Math.abs(Math.sin((joy - 0.95) * 5.2)) * near * pulse(joy, 0.95, 2.15, 0.1), mood: feels(pose.mood, { under: 0.9 * yes, left: big, right: big }, ease(joy / 0.15)) }
      }
      last = pose
      const breath = (now - inhaled) / 1000, inhales = breath < BREATHES
      // Over the finished pose, so that nothing goes on from it.
      if (inhales) pose = breathed(pose, breath, deep, small)
      if (come < SETTLED) return { ...enter(pose, come, small), rate: 60 }
      return { pose, rate: u < 1 || inhales || startled || hop < 1 || nice !== undefined || swept || near > 0 && near < 1 ? 60 : (small ? sparing : pace)(state, t) }
    },
  }
}

/** How far up his crack the glow of a breath is, `s` seconds after it began. */
const climbs = (s, deep) => (deep ? 1.08 : 0.62) * ease((s - 0.06) / 0.42)

/** A pose with a breath over it, `s` seconds after it began: he swells, shuts his eyes, and a glow climbs his crack and dims. */
export function breathed(pose, s, deep, small) {
  const wave = (a, b, c, d) => ease((s - a) / (b - a)) * (1 - ease((s - c) / (d - c))), full = wave(0, 0.28, 0.42, 1.08)
  return { ...pose, vein: glows(pose.vein, [climbs(s, deep), 1 - ease((s - 0.62) / 0.63)]) ?? [0, 0], y: (pose.y ?? 0) - (deep ? 1 : 0.5) * (small ? 20 : 8) * full, squash: (pose.squash ?? 0) - 0.06 * full, lid: lidOf(pose) * (1 - 0.9 * wave(0, 0.17, 0.5, 0.73)) }
}

/** So long he sleeps, in ms, before the tongs come for him. */
const SPENT = 30 * 60000
/** So long somebody was away, in ms, when his coming back brings the tongs. */
const ABSENT = 5 * 60000
/** Peek tells with this event that a file was attached. */
export const ATTACH = 'hui-attach'
/** What somebody does in the input field that he watches. The editor keeps a paste, a cut and the keys that delete from
 * becoming a `beforeinput`. */
export const SAID = ['beforeinput', 'paste', 'cut', 'keydown', ATTACH]
/** Whether `event`, one of SAID, changes what is written: a cut takes something along, and of the keys only those that
 * delete count, and only where something is written. */
export const wrote = ({ type, key, target }, picked = () => !getSelection()?.isCollapsed) => type === 'cut' ? picked()
  : type !== 'keydown' || (key === 'Backspace' || key === 'Delete') && Boolean(target.closest?.('[contenteditable="true"]')?.textContent)
/** Peek tells with this event that a message went out. */
export const SENT = 'hui-sent'
/** How long he breathes in when a message is sent, in seconds, and after how long without work he does so deeply. */
const BREATHES = 1.3, COOLED = 600
/** He sends this when he is clicked. */
export const POKE = 'hui-poke'
/** How long he starts when he is clicked, in seconds. */
const HOP = 0.45
/** How long he looks at what came all at once, in ms: long enough to shake himself first. */
const GLANCE = 2800
/** How far his eyes are open. */
const lidOf = pose => pose.mood?.squeeze > 0.5 ? 0.16 : pose.lid ?? 1
/** So long he is startled by a click, in seconds. */
const JOLT = 1.4
/** So long he presses his eyes shut while he shakes himself, in seconds. */
const PRESSED = 0.72
/** Until the last grain he has shaken off is gone, in seconds. */
const SHAKEN = 1.4
/** How far he swings to a side, `s` seconds after he began to shake himself. */
const shaking = s => 9 * Math.sin(s / SWING * Math.PI) * ease(s / 0.1) * (1 - ease((s - 0.3) / 0.45))
/** Seconds until ash he has shaken off lies on him again. */
const AGAIN = 180
/** Seconds he takes to lean over to the writing, and to go back. */
const LEAN = 0.5, BACK = 1.3

/** Frames a second a state needs. */
const pace = (state, t) => state === 'done' && t > 320 ? 1 : state === 'fail' && t < 7 || state === 'wait' ? 60 : state === 'cold' && t > 17 || state === 'done' && t > 8 || state === 'fail' ? 12 : 30

/** The same in a session, where a picture shows him at half the size and his foot is hidden: 30 a second took a third of a core. At work he takes them only while sparks fly. */
const sparing = (state, t) => state === 'work' ? nods(t) || t > 5 && (t - 5) % 6.5 > 0.1 && (t - 5) % 6.5 < 3.5 ? 30 : 12 : state === 'done' && t > 8 ? t > 120 ? 1 : 4 : Math.min(30, pace(state, t))

/** He knocks on the field's edge so long after he began to climb onto it, in seconds (the climb is in the stylesheet). */
const KNOCKS = 0.27
/**
 * The few sparks a hot one strikes as he comes to stand on the edge: it is no jump. Asked for every picture, `low` while
 * he only looks over it. They fly where they flew in the last picture, whatever else is in the air (`seed`).
 */
export const striker = kid => {
  let lay, climbed = -Infinity
  return (low, heat, now) => {
    if (lay && !low && heat > 0.3) climbed = now
    lay = low
    const age = (now - climbed) / 1000 - KNOCKS
    return age < 0.85 ? [{ age, x: 0, n: kid ? 2 : 4, seed: 7 }] : []
  }
}
/** A small coal has no sparks at work, and two of them at work cost more than he does. */
export const kidRate = (state, rate) => rate === 12 || rate === 30 && state === 'work' ? 8 : rate

/** How far above his foot his heat starts while he only looks over the edge: so high that it is seen, and stays below his eyes but on a draw. A small coal's is weaker, so that he leads. */
const EDGE = 8, KID_EDGE = 3
/** Whether he only looks over the edge: a small one at work alone. What has broken lies on it, whatever comes next. */
export const looksOver = (state, pose, kid, up) => !pose.broken && (kid ? state === 'work' : !up)
/**
 * Where it starts now, `ms` after `was`. When nothing heats him any more, or he breaks, the heat stays on him where it
 * is, though he climbs up or sinks; else it moves slowly, from the first picture on, however old the last one is.
 */
export const risen = (was, low, kid, ms, state) => {
  const goal = was !== undefined && ['done', 'cold', 'fail'].includes(state) ? was : low ? kid ? KID_EDGE : EDGE : 0
  return was === undefined ? goal : goal + (was - goal) * Math.exp(-Math.min(ms, 34) / 450)
}

/**
 * His breath in his sleep: a stretch from his foot, which lies 108 of 118 down in his box. The browser moves the finished
 * picture by itself, smoothly, where drawing him anew that often would cost far more.
 */
const BREATH = [1, 1 - 0.013, 1, 1 + 0.013, 1].map((high, i) => ({ transform: `scale(${1 + (1 - high) / 2}, ${high})`, easing: i % 2 ? 'cubic-bezier(0.12, 0, 0.39, 0)' : 'cubic-bezier(0.61, 1, 0.88, 1)' }))
/** Whether his eyes are shut in his sleep: he breathes long before that, still smiling after a finish. */
export const slumbers = ({ breath, sleep = 0, lid = 1 }) => breath === true && (sleep > 0.8 || lid < 0.3)
/**
 * Asleep he sends up three letters, one after another, and then rests: each one's way as the browser moves it, in his own
 * units; `big` is their size. They are a picture of their own beside his, which stays as it is.
 */
const DREAM = { every: 7500, apart: 1150, takes: 3100 }
export const dreams = big => [...Array.from({ length: 9 }, (_, i) => {
  const a = i / 8
  return { offset: a * DREAM.takes / DREAM.every, opacity: 0.5 * ease(a / 0.18) * (1 - ease((a - 0.55) / 0.45)), transform: `translate(${34 + (34 * a + 4 * Math.sin(a * 7)) * big}px, ${-88 - 50 * a * big}px) scale(${(7 + 8 * a) * big})` }
}), { offset: 1, opacity: 0, transform: `translate(${34 + 34 * big}px, ${-88 - 50 * big}px) scale(${15 * big})` }]
// dsh takes the start screen down for a moment when the workspace changes. Whoever stood there goes on where he was.
const STAYS = 2000
let parked
/** Puts him on the input field in `page`, or, `small`, into what `place` finds; a `kid` is a subagent's, half his size. @returns {{ set(state: string, since?: number): void, breaks(): boolean | undefined, remains(told: () => void): boolean, theme(name: string): void, dispose(): void }} */
export function stand(page, place, kid = false) {
  const box = document.createElement('div'), inner = document.createElement('div'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  box.dataset.huiCoal = ''
  box.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '-66 -108 132 118')
  // In a root of its own: drawn in the page itself, every picture would have the browser go through the page's whole
  // stylesheet again, 0.4 s of every second.
  const style = document.createElement('style')
  style.textContent = 'div{position:relative;width:100%;height:100%}svg{display:block;width:100%;height:100%;overflow:visible;transform-origin:50% 91.5%}.idle>g:nth-of-type(2){pointer-events:auto;cursor:pointer}.dream{position:absolute;inset:0;opacity:var(--hui-dream,1);transition:opacity .2s;fill:none;stroke:#8f867e;stroke-width:.15;stroke-linecap:round;stroke-linejoin:round}.dark{stroke:#a9a099}'
  inner.append(svg)
  box.attachShadow({ mode: 'open' }).append(style, inner)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const small = place !== undefined, stood = !small && parked && performance.now() - parked.at < STAYS ? parked : undefined, him = stood?.him ?? life(small), detail = kid ? { steps: 5, plain: true, lit: 0, end: [300, 0] } : small ? { steps: 9, lit: 0, end: [300, 0] } : { steps: 28, end: [104, 27] }
  place ??= () => page.querySelector('[data-composer-card]')
  // His light ends where the field does, at its round corner.
  const sized = new ResizeObserver(() => {
    const field = box.offsetParent, k = 132 / box.offsetWidth
    if (field && k < 9) detail.end = [66 + (field.clientWidth - box.offsetLeft - box.offsetWidth) * k, parseFloat(getComputedStyle(field).borderTopRightRadius) * k || 0]
    seen = undefined
  })
  if (!small) sized.observe(box)
  let frame, drawn = -Infinity, rate = 60, seen, rise, theme = stood?.theme ?? 'dark'
  const strikes = striker(kid)
  const mark = (name, on = false) => { if (on !== box.hasAttribute(name)) box.toggleAttribute(name, on) }
  // While the page loads, frames take long and the field still moves. He comes once it runs smoothly, `need` frames in a
  // row, his own among them: the first pictures of all are slow, so he rehearses the jump where nobody sees it.
  const need = performance.now() < 10000 ? 8 : 3
  if (stood) { inner.style.opacity = 0.999; detail.end = stood.end }
  let calmed = stood ? true : 0, before, since
  const ready = now => {
    if (calmed === true) return true
    const splash = document.getElementById('hookah-ui-splash'), loading = splash !== null && splash.dataset.lifted === undefined
    if (!loading) since ??= now
    // One slow frame sets him back a little, and not to the start.
    calmed = loading ? 0 : now - before < 45 ? calmed + 1 : Math.max(0, calmed - 3)
    before = now
    if (calmed >= need || now - since > 2000) {
      calmed = true
      // Not 1: the browser would paint him in another way then, and take 0.1 s for the first time.
      inner.style.opacity = 0.999
      return true
    }
    if (!loading) {
      const t = calmed / need * LAND, { pose, behind } = enter(act('cold', t), t, small)
      inner.style.opacity = 0.004
      mark('data-hui-behind', behind)
      svg.innerHTML = coal({ ...pose, theme, ...detail })
    }
    return false
  }
  const draw = now => {
    frame = requestAnimationFrame(draw)
    if (him.state === undefined || document.hidden || box.closest('[data-hui-peek]')?.hasAttribute('data-hui-away') && (kid || !box.hasAttribute('data-hui-fell'))) return
    // dsh builds the field anew when the window becomes a phone's, or no longer is one.
    if (!box.isConnected) {
      const seat = place()
      if (!seat) return
      seat.append(box)
      seen = undefined
    }
    // A menu over the field that reaches him: he is behind it (spec 0161 row 7). Asked here and not in the stylesheet, where a `:has()` costs at every change of the page.
    if (!kid) {
      const seat = small ? box.parentElement : box, menus = box.closest('[data-composer-card]')?.querySelectorAll(':scope > [data-composer-overlay] [data-menu-material]') ?? []
      const under = menus.length > 0 && [...menus].some(menu => menu.getBoundingClientRect().right > box.getBoundingClientRect().left)
      if (under !== seat.hasAttribute('data-hui-under')) seat.toggleAttribute('data-hui-under', under)
    }
    // Only what is painted of him takes a click, and only while he rests.
    svg.classList.toggle('idle', !kid && him.rests)
    if (!ready(now) || now - drawn < 1000 / rate - 4) return
    const one = calm.matches ? { pose: { ...act(him.state, STILL[him.state]), bits: [], ...(him.clean(now) ? { cap: 0 } : {}) }, rate: 12 } : him.at(now)
    let struck = []
    // On the start screen all of him is seen.
    if (small) {
      const low = looksOver(him.state, one.pose, kid, box.parentElement.hasAttribute('data-hui-up'))
      rise = risen(calm.matches ? undefined : rise, low, kid, now - drawn, him.state)
      if (kid) mark('data-hui-low', low)
      if (!calm.matches) one.pose = { ...one.pose, bits: [...one.pose.bits ?? [], ...struck = strikes(low, one.pose.heat, now)] }
    }
    drawn = now
    const last = { ...one.pose, rise }
    rate = struck.length ? 60 : kid ? kidRate(him.state, one.rate) : one.rate
    mark('data-hui-behind', one.behind)
    breathe(last.breath === true && !calm.matches)
    snore(!kid && !calm.matches && slumbers(last))
    // What is left of him, low once he has fallen, stays in sight until it is gone.
    mark('data-hui-fell', last.since > 1)
    // Cold he stands still between two glances: the same picture is not drawn twice.
    const { past, bits = [], ...rest } = last, still = last.still || !past && !bits.some(one => one.age >= 0 && one.age <= 1) || calm.matches, key = last.still ? `${theme} heap` : still ? theme + JSON.stringify(rest, (_, v) => typeof v === 'number' ? Math.round(v * 500) / 500 : v) : undefined
    if (key !== undefined && key === seen) return
    seen = key
    const { tongs } = last
    // They stand behind the field, whose top edge is at 0.6 here, while he still stands on it.
    const hold = side => tongs ? `<g clip-path="url(#edge)">${blade(tongs, side, theme)}</g>` : ''
    svg.innerHTML = (tongs ? '<clipPath id="edge"><path d="M-300-300H300V.6H-300Z"/></clipPath>' : '') + hold(-1) + (last.gone ? '' : coal({ ...last, theme, ...detail })) + hold(1)
  }
  let breath, dream
  const breathe = on => {
    if (on === (breath !== undefined)) return
    if (on) {
      breath = svg.animate(BREATH, { duration: 4400, iterations: Infinity })
      return
    }
    // From where he is just now, not in one step.
    const { transform } = getComputedStyle(svg)
    breath.cancel()
    breath = undefined
    svg.animate([{ transform }, { transform: 'none' }], { duration: 250, easing: 'ease-out' })
  }
  const snore = on => {
    if (on === (dream !== undefined)) return
    if (on) {
      dream = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      dream.setAttribute('viewBox', '-66 -108 132 118')
      dream.classList.add('dream')
      dream.classList.toggle('dark', theme === 'dark')
      dream.innerHTML = '<path d="M0 0H1L0 1H1" opacity="0"/>'.repeat(3)
      inner.append(dream)
      for (const [i, letter] of [...dream.children].entries()) letter.animate(dreams(small ? 0.9 : 0.8), { duration: DREAM.every, delay: 1200 + i * DREAM.apart, iterations: Infinity })
      return
    }
    // Awake he has none left in the air. Where they were not to be seen, they do not come up to go.
    const last = dream
    dream = undefined
    if (getComputedStyle(last).opacity < 0.5) last.remove()
    else last.animate([{ opacity: 0 }], { duration: 250, fill: 'forwards' }).onfinish = () => last.remove()
  }
  // The clock of the pictures may stand while the computer sleeps. That time counts for who slept then, not for a later end.
  let clock = Date.now() - performance.now()
  const wake = () => {
    const lost = Date.now() - performance.now() - clock
    if (Math.abs(lost) < 1000) return
    clock += lost
    him.nap(Math.max(0, lost))
  }
  const go = (next, since) => {
    wake()
    him.ask(next, performance.now(), since)
    box.dataset.huiCoal = next
    rate = 60
  }
  // Under Reduce Motion he shows one picture for each state, and nothing between them.
  const breaks = () => {
    if (calm.matches) return undefined
    wake()
    rate = 60
    return him.breaks(performance.now())
  }
  const remains = told => {
    if (calm.matches || !him.remains(performance.now(), told)) return false
    box.dataset.huiCoal = 'wait'
    return true
  }
  const write = event => {
    if (!wrote(event)) return
    if (event.type === ATTACH) him.file(performance.now()); else him.type(performance.now(), event.type === 'paste' ? GLANCE : undefined)
    rate = 60
  }
  const inhale = () => { him.breathe(performance.now()); rate = 60 }
  // At the press: a moment later the picture under the pointer is another one, and no click would come.
  const poke = () => {
    wake()
    if (!him.rests) return
    rate = 60
    if (!him.poke(performance.now())) return
    box.dataset.huiCoal = him.state
    box.dispatchEvent(new CustomEvent(POKE, { bubbles: true }))
  }
  // He is exchanged for whoever comes back after a while, too.
  let gone
  const watch = event => {
    wake()
    // Whoever works in a frame of the page has not left it.
    if (document.hidden || event.type === 'blur' && !document.hasFocus()) { gone ??= Date.now(); return }
    if (gone === undefined || event.type === 'blur') return
    const long = Date.now() - gone
    gone = undefined
    if (long >= ABSENT && !box.closest('[data-hui-away]') && him.spent(performance.now())) poke()
  }
  if (!kid) { addEventListener('blur', watch); addEventListener('focus', watch); document.addEventListener('visibilitychange', watch) }
  svg.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    // A finger may be about to scroll: then no `pointerup` comes.
    if (event.pointerType === 'touch') svg.setPointerCapture(event.pointerId); else poke()
  })
  svg.addEventListener('pointerup', event => { if (event.pointerType === 'touch') poke() })
  // Nor does he take the caret from the field, or stand for a click on the field.
  box.addEventListener('mousedown', event => { event.preventDefault() })
  box.addEventListener('click', event => { event.stopPropagation() })
  // On the way down: the editor lets no typing event past itself.
  for (const name of SAID) page.addEventListener(name, write, true)
  if (!kid) page.addEventListener(SENT, inhale, true)
  // Without a frame in which he is not there.
  if (stood) draw(performance.now()); else frame = requestAnimationFrame(draw)
  return {
    set: go, breaks, remains,
    theme(name) { theme = name; seen = undefined; dream?.classList.toggle('dark', theme === 'dark') },
    dispose() {
      if (!small && calmed === true && him.state !== undefined) parked = { him, theme, end: detail.end, at: performance.now() }
      cancelAnimationFrame(frame)
      sized.disconnect()
      removeEventListener('blur', watch)
      removeEventListener('focus', watch)
      document.removeEventListener('visibilitychange', watch)
      for (const name of SAID) page.removeEventListener(name, write, true)
      page.removeEventListener(SENT, inhale, true)
      box.remove()
    },
  }
}
