// Spec 0048 rows 1 and 2: Mr. Coal's drawing holds together in every state, and he shows the right one.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BREAK, PIECES, act, coal, hued, probe, nods, wet } from '../coal/figure.js'
import { blade } from '../coal/tongs.js'
import { looksOver, risen, SAID, stand, striker, between, breathed, dreams, enter, kidRate, life, slumbers, start, wrote } from '../client/coal.js'
import { coalOf, sessionCoal, upFor } from '../client/desk.js'

const STATES = ['cold', 'work', 'wait', 'done', 'fail'], BROKEN = /NaN|undefined|Infinity/

test('every state draws whole, in both themes', () => {
  for (const state of STATES) for (const theme of ['dark', 'light']) for (const t of [0, .1, .7, 1.2, 2.3, 3, 3.5, 4.2, 5, 9, 40, 400]) assert.doesNotMatch(coal({ ...act(state, t), theme }), BROKEN, `${state} at ${t}`)
})

test('nothing jumps from one frame to the next', () => {
  const most = { y: 7, rot: 14, x: 3.4, heat: .06, ash: .05, cap: .05, pile: .05, ember: .06, sleep: .05, cracks: .09, glare: .06, amber: 1, blue: .02, red: .04 }
  for (const state of STATES) for (let t = 1 / 60, last = act(state, 0); t < 34; t += 1 / 60) {
    const pose = act(state, t)
    for (const [key, step] of Object.entries(most)) assert.ok(Math.abs((pose[key] ?? 0) - (last[key] ?? 0)) <= step, `${state}: ${key} at ${t.toFixed(2)}`)
    last = pose
  }
})

test('the crack is colder than the surface while he heats, and the warmer part while he cools', () => {
  for (let t = .5; t < 5; t += .25) { const [skin, crack] = probe(60, 80, act('work', t).past); assert.ok(crack <= skin + 1e-6, `at ${t}`) }
  for (let t = 2; t < 6; t += .25) { const [skin, crack] = probe(60, 80, act('done', t).past); assert.ok(crack > skin, `at ${t}`) }
})

// Spec 0048 row 11: behind the field his foot is hidden, and his heat starts higher than there.
test('while he looks over the edge his glow is seen above it, and more of it than a small one has', () => {
  const past = act('work', 9).past, edge = 62, [foot] = probe(42, 84, past), glow = rise => probe(42, edge, past, rise)[0]
  assert.ok(glow(risen(undefined, true, false)) >= foot * .5, 'it is seen')
  // It stays below his eyes, but for about a fifth of the time, on each draw.
  const long = Array.from({ length: 130 }, (_, i) => act('work', 11.5 + i / 10).past), eyes = long.map(one => probe(33, 47, one, risen(undefined, true, false))[0])
  assert.ok(eyes.filter(warm => warm > .3).length < 33 && Math.max(...eyes) < .45, `${Math.max(...eyes)}`)
  assert.ok(glow(risen(undefined, true, false)) > glow(risen(undefined, true, true)) && glow(risen(undefined, true, true)) > glow(0))
  // Once he has climbed up it is his foot again, in no jump on the way.
  let rise = risen(undefined, true, false)
  for (const gap of [83, 5000, ...Array(150).fill(33)]) { const next = risen(rise, false, false, gap, 'wait'); assert.ok(next < rise && rise - next < 2); rise = next }
  assert.ok(rise < .01)
  const bare = one => coal(one).replace(/hc\d+/g, '')
  // Whatever glows on him glows higher up, his faces and his cracks.
  const fills = one => new Map([...coal(one).matchAll(/<radialGradient id="hc\d+(\w+)" gradientUnits.*?<\/radialGradient>/g)].map(m => [m[1], m[0].replace(/hc\d+/g, '')]))
  const cold = fills({ ...act('work', 9), heat: 0, past: () => 0 }), hot = fills(act('work', 9)), higher = fills({ ...act('work', 9), rise: 24 }), glowing = [...hot.keys()].filter(name => hot.get(name) !== cold.get(name))
  assert.ok(glowing.length > 3)
  for (const name of glowing) assert.notEqual(higher.get(name), hot.get(name), name)
  assert.equal(bare({ ...act('cold', 2), rise: 24 }), bare(act('cold', 2)), 'a cold one shows none')
  // A small one's ash stays on the edge when its subagent works again.
  assert.deepEqual([looksOver('work', {}, false, false), looksOver('cold', {}, false, false), looksOver('wait', {}, false, true)], [true, true, false])
  assert.deepEqual([looksOver('work', {}, true), looksOver('done', {}, true), looksOver('wait', {}, true), looksOver('work', { broken: true }, true)], [true, false, false, false])
})

// He climbs up as he finishes, and sinks as he is stopped: his heat neither falls back to his foot nor rises once more before it cools.
test('once nothing heats him any more no part of him gets hotter, or cold at once, on his skin or in his crack', () => {
  const over = (path, kid) => {
    const him = life(true), end = path.at(-1)[1]
    let rise, was, first, i = 0
    him.ask('work', 0)
    for (let now = 0; now < (end + 6) * 1000; now += 33) {
      while (i < path.length && now >= path[i][1] * 1000) him.ask(path[i++][0], now)
      const { pose } = him.at(now)
      rise = risen(rise, looksOver(him.state, pose, kid, ['wait', 'done'].includes(him.state)), kid, 33, him.state)
      const is = [20, 35, 50, 65, 80].flatMap(y => probe(55, y, pose.past ?? (() => pose.heat ?? 0), rise))
      if (i === path.length) is.forEach((warm, k) => { const less = was[k] - warm; assert.ok(less > -(first ? 1e-9 : .05) && less < .07, `${path}, at ${k}: ${was[k]} then ${warm}`) })
      if (i === path.length) first ??= is
      was = is
    }
    return [first, was]
  }
  for (const kid of [false, true]) for (let end = .5; end < 16; end += .7) {
    const [first, last] = over([['done', end]], kid)
    if (end > 7) assert.ok(first[8] > .5 && last[8] < .3)
    over([['cold', end]], kid)
    over([['done', end], ['cold', end + .4]], kid)
    over([['wait', end], ['cold', end + 5]], kid)
  }
  // What the inside keeps shows in the crack, not in the pits of his skin.
  const past = () => .5, fill = (one, name) => coal({ ...act('done', 1), past: one }).match(new RegExp(`id="hc\\d+${name}" .*?</radialGradient>`))[0].replace(/hc\d+/, '')
  const warmer = Object.assign(() => .5, { inner: () => .9 })
  assert.equal(fill(warmer, 'qfront'), fill(past, 'qfront'))
  assert.notEqual(fill(warmer, 'g0'), fill(past, 'g0'))
  // After work that had become even, the crack is the warmer part from the second second on.
  for (const t of [2, 3, 4]) { const him = life(true); him.ask('work', 0); for (let now = 0; now < 60000; now += 33) him.at(now); him.ask('done', 60000); let pose; for (let now = 60000; now <= 60000 + t * 1000; now += 33) pose = him.at(now).pose; const [skin, crack] = probe(55, 80, pose.past); assert.ok(crack > skin, `at ${t}: ${crack} on ${skin}`) }
})

test('once he has finished his heat turns blue from his foot up, and what is left of it stays blue', () => {
  // The distances of his foot, his middle and the top of him, as `coal` measures them.
  const at = [146, 110, 80], blue = (pose, rise) => at.map(dist => wet(dist, pose.tide ?? 0, rise))
  for (const rise of [0, 24]) {
    const him = life(true)
    let was = [0, 0, 0]
    him.ask('work', 0)
    for (let now = 0; now < 14000; now += 33) assert.deepEqual(blue(him.at(now).pose, rise), [0, 0, 0], 'none at work')
    him.ask('done', 14000)
    for (let now = 14000; now < 18000; now += 33) {
      const is = blue(him.at(now).pose, rise)
      assert.ok(is[0] >= is[1] && is[1] >= is[2], 'the foot first')
      is.forEach((one, i) => assert.ok(one >= was[i] && one - was[i] < .12, `${i} at ${now}: ${was[i]} then ${one}`))
      was = is
    }
    assert.ok(was[0] === 1 && was[1] === 1)
  }
  // Somebody writes while he is still warm, and he finishes once more: no orange comes back, nor does any stay.
  for (const gap of [.6, 1, 4]) {
    const him = life(true)
    let was = 0
    him.ask('work', 0)
    for (let now = 0; now < 14000; now += 33) him.at(now)
    him.ask('done', 14000)
    for (let now = 14000; now < 14000 + gap * 1000; now += 33) was = him.at(now).pose.tide
    for (const [state, from] of [['cold', 14000 + gap * 1000], ['done', 16500 + gap * 1000]]) {
      him.ask(state, from)
      for (let now = from; now < from + 2500; now += 33) { const { tide } = him.at(now).pose; assert.ok(tide >= was - 1e-9, `${gap}, ${state}: ${was} then ${tide}`); was = tide }
      assert.equal(was, 1)
    }
  }
  // What is seen of it: his skin and his light, near and far, from the foot up.
  const tones = (pose, name) => [...new RegExp(`id="hc\\d+${name}"[^>]*>(.*?)</radialGradient>`).exec(coal(pose))[1].matchAll(/#(..)(..)(..)" stop-opacity="([\d.]+)/g)].filter(m => m[4] > .05).map(m => parseInt(m[3], 16) - parseInt(m[1], 16))
  const pose = tide => ({ ...act('work', 9), tide, end: [104, 27] })
  for (const name of ['front', 's', 'o']) { assert.ok(tones(pose(0), name).every(one => one < 0), `${name} is orange`); assert.ok(tones(pose(1), name).length > 0 && tones(pose(1), name).every(one => one > 0), `${name} is blue`) }
  const half = tones(pose(.5), 'front')
  assert.ok(half.at(-1) > 0 && half[0] < 0, 'half way up')
  const foot = (tide, rise) => tones({ ...pose(tide), rise }, 'front').at(-1)
  assert.ok(foot(.15, 24) > foot(0, 24) + 30 && foot(.15, 0) === foot(0, 0), 'from the edge that hides his foot')
  // Work too short to heat him: what climbs his crack is blue by the time it is up.
  const short = life(true)
  short.ask('cold', 0)
  for (let now = 0; now < 3000; now += 33) short.at(now)
  short.ask('work', 3000)
  for (let now = 3000; now < 3500; now += 33) short.at(now)
  short.ask('done', 3500)
  let up
  for (let now = 3500; now < 5000; now += 33) up = short.at(now).pose
  assert.ok(up.vein[1] > .5 && up.blue > .95)
})

test('his crack is lit in each state that has something to say, in its own colour', () => {
  const bare = one => coal(one).replace(/hc\d+/g, ''), light = (state, t, key) => { const pose = act(state, t); return pose[key] > .5 && bare(pose) !== bare({ ...pose, [key]: 0 }) }
  for (let t = 3; t < 12; t += .5) assert.ok(light('wait', t, 'ember'), `waiting at ${t}`)
  assert.ok(light('done', 6, 'ember') && light('fail', 1, 'glare'))
  // In the light red of what is inside him, not in the cream of his eyes.
  const red = coal(act('fail', 1.2)), inside = hued('inside', { red: 1 })[2]
  assert.ok(red.split(`fill="${inside}" opacity=`).length > 3, inside)
  assert.ok(!red.includes(`fill="${hued('eyes', { red: 1 })[1]}" opacity=`))
  // It has gone out before he breaks, and nothing glows in a cold one.
  assert.ok(act('fail', BREAK).glare < .01)
  assert.ok(!act('cold', 5).ember && !act('cold', 5).glare)
})

test('a hot one strikes a few sparks as he comes to stand on the edge, half as many as at the strongest knock at most', () => {
  const most = Math.max(...Array.from({ length: 80 }, (_, i) => act('wait', i / 10).bits ?? []).flat().map(one => one.n))
  const climb = (kid, heat, low = true) => { const strikes = striker(kid); strikes(low, heat, 0); return Array.from({ length: 60 }, (_, i) => strikes(false, heat, 33 + i * 33)) }
  const [his] = climb(false, .8)[12], [small] = climb(true, .8)[12]
  assert.ok(small.n > 0 && small.n < his.n && his.n <= most / 2)
  assert.ok(climb(false, .8)[2][0].age < 0 && his.age > 0, 'not before he is there')
  assert.deepEqual(climb(false, .8).at(-1), [])
  assert.ok(climb(false, .1).flat().length === 0 && climb(false, .8, false).flat().length === 0, 'none for a cold one, none if he stood there')
})

test('in the page: the sparks fly on in one line, and Reduce Motion has none', t => {
  const real = Object.fromEntries(['document', 'matchMedia', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame'].map(name => [name, globalThis[name]]))
  t.after(() => Object.assign(globalThis, real))
  const film = calm => {
    let clock = 20000, next
    t.mock.method(performance, 'now', () => clock)
    const element = () => { const on = new Set(); return { dataset: {}, style: {}, classList: { toggle() {} }, isConnected: true, append() {}, setAttribute() {}, addEventListener() {}, attachShadow: () => ({ append() {} }), closest: () => null, hasAttribute: name => on.has(name), toggleAttribute: name => on.has(name) ? on.delete(name) : on.add(name) } }
    const made = [], seat = element(), page = element()
    Object.assign(globalThis, { document: { createElement: element, createElementNS: () => { const one = { ...element(), animate: () => ({ cancel() {} }) }; made.push(one); return one }, getElementById: () => null }, matchMedia: () => ({ matches: calm }), ResizeObserver: class { observe() {} }, requestAnimationFrame: fn => { next = fn; return 1 }, cancelAnimationFrame() {} })
    const create = document.createElement
    document.createElement = () => ({ ...create(), parentElement: seat })
    const him = stand(page, () => seat, true), out = []
    const run = ms => { for (const end = clock + ms; clock < end; clock += 17) { next(clock); out.push([...made[0].innerHTML?.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)"[^>]*rx=".5" transform/g) ?? []].map(m => [+m[1], +m[2]])) } }
    him.set('work')
    run(12000)
    out.length = 0
    him.set('done')
    run(2500)
    return out
  }
  const flown = film(false).filter(one => one.length)
  assert.ok(flown.length > 30 && flown.every(one => one.length === 2), 'two, once')
  for (let i = 1; i < flown.length; i++) flown[i].forEach(([x, y], k) => assert.ok(Math.hypot(x - flown[i - 1][k][0], y - flown[i - 1][k][1]) < 5, `picture ${i}`))
  assert.ok(film(true).every(one => one.length === 0))
})

test('he breaks along cracks that grew from the old ones, into pieces that fill him', () => {
  const area = p => Math.abs(p.reduce((n, q, i) => { const v = p[(i + 1) % p.length]; return n + q[0] * v[1] - v[0] * q[1] }, 0)) / 2
  const whole = area([[6, 1], [33, -1], [61, 0], [63, 10], [83, 14], [85, 44], [84, 73], [79, 83], [40, 83.4], [6, 83], [0, 77], [-2, 42], [1, 11]])
  assert.ok(Math.abs(PIECES.reduce((n, one) => n + area(one.p), 0) / whole - 1) < .01)
  assert.ok(PIECES.net.every(crack => crack.from >= 0 && crack.to <= 1))
  assert.ok(act('fail', BREAK - .01).cracks > .97)
})

test('a state begins where the one before leaves off', () => {
  assert.equal(start('work', 'wait'), 5, 'he is hot already')
  assert.equal(start('work', 'cold', 0, 0), 0)
  assert.equal(start('done', undefined, 200), 200)
  assert.equal(start('fail', undefined), 14, 'a failure from before is a heap already')
  const a = act('work', 7), b = act('done', 0)
  assert.equal(between(a, b, 0).heat, a.heat)
  assert.equal(between(a, b, 1).heat, b.heat)
  assert.doesNotMatch(coal(between(a, b, .4)), BROKEN)
})

test('he goes from any state to any other without a jump, and writing does not shake him', () => {
  const most = { y: 10, rot: 16, heat: .12, cap: .09, ember: .09, squash: .12 }
  for (const from of STATES) for (const to of STATES) {
    if (from === to) continue
    const him = life()
    him.ask(from, 0)
    let was = him.at(0)
    for (let now = 1000 / 60; now < 14000; now += 1000 / 60) {
      if (now > 7000) him.ask(to, now)
      const is = him.at(now)
      // Every pose is compared, each seventh is drawn too: drawing all of them took ten seconds.
      if (Math.round(now * .06) % 7 === 0) assert.doesNotMatch(coal(is.pose), BROKEN, `${from} to ${to}`)
      // Once the ash is gone there is nobody, until the new one sets out behind the field.
      if (was.pose.flick === undefined) for (const [key, step] of Object.entries(most)) if (key !== 'cap' || was.pose.swept === undefined) assert.ok(Math.abs((is.pose[key] ?? 0) - (was.pose[key] ?? 0)) <= step, `${from} to ${to}: ${key} at ${Math.round(now - 7000)} ms`)
      was = is
    }
    assert.equal(him.state, to)
  }
  const him = life(), turns = []
  him.ask('cold', 0)
  for (let now = 0, n = 0; now < 9000; now += 1000 / 60, n++) {
    if (now > 3000 && now < 5000 && n % 9 === 0) him.type(now)
    const { pose } = him.at(now)
    if (now > 3000) turns.push(pose.rot ?? 0)
  }
  const bends = turns.map((v, i) => Math.sign(v - (turns[i - 1] ?? v))).filter(Boolean).filter((v, i, all) => v !== all[i - 1]).length
  assert.equal(Math.min(...turns), -5)
  assert.equal(bends, 2, 'over once and back once, however many keys')
})

test('only what broke is replaced by a new coal', () => {
  const lowest = (from, to) => {
    const him = life()
    him.ask(from, 0)
    let y = 0
    for (let now = 0; now < 5000; now += 16) { if (now > 1000) him.ask(to, now); if (now > 1100) y = Math.min(y, him.at(now).pose.y ?? 0); else him.at(now) }
    return Math.abs(y)
  }
  assert.equal(lowest('done', 'cold'), 0, 'read: the same coal, its ash shaken off')
  assert.ok(lowest('fail', 'cold') > 20)
  assert.ok(lowest('fail', 'work') > 20)
})

test('an old end is not played as a new one', () => {
  const most = (...asks) => {
    const him = life()
    let heat = 0, state = 0
    for (let now = 0; now < 9000; now += 16) {
      if (asks[state]?.[0] <= now) him.ask(asks[state][1], now, asks[state++][2])
      const { pose } = him.at(now)
      if (state === asks.length && now > asks.at(-1)[0] + 800) heat = Math.max(heat, pose.heat ?? 0)
    }
    return heat
  }
  assert.ok(most([0, 'cold'], [2000, 'fail', 7200]) < .05)
  assert.ok(most([0, 'cold'], [2000, 'done', 7200]) < .05)
  assert.ok(most([0, 'fail', 7200], [2000, 'done', 7200]) < .05, 'the failure read, an older end still there')
  assert.ok(most([0, 'cold'], [2000, 'fail', 1]) > .5, 'a new one is')
  const him = life()
  him.ask('fail', 0)
  him.ask('work', 50)
  assert.doesNotMatch(coal(him.at(60).pose), BROKEN, 'superseded before he was drawn')
  assert.ok(act('fail', 20).still, 'a heap is drawn once')
})

test('one state for all sessions', () => {
  const session = (id, more) => ({ id, displayTitle: id, updatedAt: 5, ...more })
  const from = (status, more = {}, archivedSessionIds = []) => {
    const byId = { a: session('a'), b: session('b', { updatedAt: 9 }), sub: session('sub', { origin: 'subagent', parentId: 'a' }), ...more }
    return coalOf({ sessions: { ids: Object.keys(byId), byId }, status: new Map(Object.entries(status)), spaces: { archivedSessionIds, items: [] } })
  }
  const asks = { pendingInteraction: { key: 'q' } }, runs = { running: true }, ended = { completionUnread: true }, failed = { completionUnread: true, completionFailed: true }
  assert.deepEqual(from({}), { state: 'cold' })
  assert.equal(from({ a: ended, b: runs, sub: asks }).state, 'wait')
  assert.equal(from({ a: failed, sub: runs }).state, 'work')
  assert.deepEqual(from({ a: failed, b: ended }), { state: 'fail', at: 9 })
  assert.deepEqual(from({ a: ended, b: {} }), { state: 'done', at: 5 })
  assert.equal(from({ a: asks, sub: runs }, {}, ['a']).state, 'cold', 'an archived one does not count, nor what belongs to it')
})

test('in a session he shows that session alone, and how its last turn ended', () => {
  const byId = { a: { id: 'a' }, sub: { id: 'sub', origin: 'subagent', parentId: 'a' }, b: { id: 'b' } }
  const quiet = { running: false }, ended = kind => ({ end: { time: 5, data: { reason: { kind } } } })
  const of = ({ status = {}, ...rest }) => sessionCoal({ id: 'a', byId, status: new Map(Object.entries(status)), open: true, running: false, turn: undefined, ...rest })
  assert.deepEqual(of({ status: { b: { running: true, pendingInteraction: {} } } }), { state: 'cold' }, 'another session is none of his')
  assert.deepEqual(of({ status: { sub: { running: true } }, turn: ended('completed') }), { state: 'work' }, 'its subagent still works')
  assert.deepEqual([of({ turn: { status: 'open' } }), of({ turn: { status: 'unknown' } })], [{}, { state: 'cold' }], 'no word is to come on a turn dsh does not know')
  assert.deepEqual(of({ status: { sub: { pendingInteraction: {} } } }), { state: 'work' }, 'its small coal asks')
  assert.deepEqual(of({ id: 'sub', status: { sub: { pendingInteraction: {} } } }), { state: 'wait' }, 'in its own conversation he asks')
  assert.deepEqual(of({ status: { a: { pendingInteraction: {} } }, running: true }), { state: 'wait' })
  assert.deepEqual(['completed', 'max-tokens', 'error', 'aborted', 'interrupted', 'blocked', 'forked'].map(kind => of({ status: { a: quiet }, turn: ended(kind) }).state), ['done', 'done', 'fail', 'cold', 'cold', 'cold', 'cold'])
  assert.equal(of({ turn: ended('error') }).at, 5)
  assert.deepEqual(of({ turn: {} }), {}, 'over, but not yet said how')
  assert.deepEqual(of({ open: false, turn: ended('error') }), {})
})

test('in a session he takes few pictures, and moves on time all the same', () => {
  const him = life(true), rate = now => him.at(now).rate
  him.ask('work', 0)
  for (let now = 0; now < 3000; now += 16) him.at(now)
  assert.deepEqual([rate(5000), rate(9000)], [30, 12], 'more only while sparks fly')
  assert.deepEqual([kidRate('work', 30), kidRate('work', 12), kidRate('wait', 60), kidRate('fail', 30)], [8, 8, 60, 30])
  him.ask('done', 9000)
  assert.equal(rate(9100), 60, 'one state runs into the next')
  assert.deepEqual([rate(13000), rate(30000), rate(200000)], [30, 4, 1])
  assert.ok(coal({ ...act('work', 9), steps: 9 }).length < coal(act('work', 9)).length * .7)
})

test('work that ends early leaves him as warm as he was, seen or not', () => {
  for (const next of ['done', 'cold', 'wait', 'fail']) for (const early of [600, 1500, 2600]) for (const hidden of [false, true]) {
    const him = life(true)
    him.ask('cold', 0)
    for (let now = 0; now < 5000; now += 16) him.at(now)
    him.ask('work', 5000)
    for (let now = 5000; now < 5000 + (hidden ? 100 : early); now += 16) him.at(now)
    const was = act('work', early / 1000).heat
    him.ask(next, 5000 + early)
    let last = him.at(5000 + early).pose.heat
    assert.ok(Math.abs(last - was) < .06, `${next} after ${early}: goes on from ${was}, not ${last}`)
    for (let t = 16; t < 3000; t += 16) {
      const { heat } = him.at(5000 + early + t).pose
      if (next === 'done' || next === 'cold') assert.ok(heat <= last + .002, `${next} after ${early}: does not heat up again`)
      else assert.ok(heat - last < .02, `${next} after ${early}: no leap`)
      last = heat
    }
  }
})

test('after work of any length the blue comes into his crack by itself: it climbs, and nothing in it leaps', () => {
  for (const work of [300, 1000, 6000, 40000]) for (const small of [false, true]) {
    const him = life(small)
    let now = 0, last
    const run = (ms, look) => { for (const end = now + ms; now < end; now += 16) { const { pose } = him.at(now); look?.(pose) } }
    him.ask('cold', 0)
    run(8000)
    him.breathe(now)
    run(160)
    him.ask('work', now)
    run(work)
    him.ask('done', now, 0)
    let least = 1
    const end = now
    run(45000, pose => {
      const [high, strong] = pose.vein ?? [0, 0], is = { ember: pose.ember ?? 0, glow: high * strong, blue: pose.blue ?? 0 }
      for (const key in is) if (last) assert.ok(Math.abs(is[key] - last[key]) < .09, `${key} after ${work} ms, ${now - end} ms on: ${last[key]} to ${is[key]}`)
      last = is
      if (now - end > 700 && now - end < 20000) least = Math.min(least, Math.max(is.ember, strong, pose.heat))
    })
    assert.ok(least > .35, `after ${work} ms the crack does not go dark on the way: ${least}`)
    assert.ok(last.ember > .7)
  }
})

test('he falls apart for one that failed, is flicked away, and a fresh one goes on asking, from any moment of the question', () => {
  for (const after of [0, 200, 700, 1500, 4000, 60000]) {
    const him = life()
    him.ask('cold', 0)
    for (let now = 0; now < 5000; now += 16) him.at(now)
    him.ask('wait', 5000)
    for (let now = 5000; now < 5000 + after; now += 16) him.at(now)
    const from = 5000 + after
    assert.ok(him.breaks(from))
    const seen = []
    for (let now = from; now < from + 9000; now += 16) seen.push(him.at(now).pose)
    const at = s => seen[Math.round(s * 1000 / 16)]
    assert.ok(at(2).cracks > 0 && at(2).broken, `${after}: he cracks`)
    assert.ok(at(5).pile > .9 && at(5).flick === undefined, `${after}: a heap`)
    assert.ok(at(5.5).flick > 0, `${after}: flicked away`)
    assert.ok(!at(8.9).broken && at(8.9).amber > .9, `${after}: and asks`)
    assert.equal(him.state, 'wait')
  }
  // While he cannot he says so, however long nobody draws him.
  const him = life()
  him.ask('wait', 0)
  assert.equal(him.breaks(0), false, 'nobody has seen him')
  for (let now = 0; now < 4000; now += 16) him.at(now)
  assert.ok(him.breaks(4000))
  for (let now = 4000; now < 6000; now += 16) him.at(now)
  assert.equal(him.breaks(60000), false, 'he still falls apart')
  for (let now = 60000; now < 64000; now += 16) him.at(now)
  assert.ok(him.breaks(64000))
  him.ask('cold', 64100)
  assert.equal(him.breaks(64200), false, 'nobody asks any more')
})

test('on a page opened with a question and an old failure his ash lies there first, and is flicked away', () => {
  for (const [shown, before] of [[0, 'cold'], [9000, undefined]]) {
    const him = life()
    if (before) him.ask(before, 0)
    assert.ok(him.remains(0))
    him.ask('wait', 100)
    assert.equal(him.state, 'wait')
    const seen = []
    for (let now = shown; now < shown + 6000; now += 16) seen.push(him.at(now))
    const at = s => seen[Math.round(s * 1000 / 16)]
    assert.ok(at(0).behind && at(0.8).pose.pile === 1 && !(at(0.8).pose.heat > .02), `shown after ${shown} ms: old ash`)
    assert.ok(seen.every(({ pose }) => !pose.broken || pose.since > 1), 'he does not fall apart')
    const flicked = seen.findIndex(({ pose }) => pose.flick > 0) * 16
    assert.ok(flicked > 1500 && flicked < 2000, `${flicked}`)
    assert.ok(!at(4).pose.broken && at(4).pose.amber > .9, 'and a fresh one asks')
    assert.equal(him.remains(shown + 6000), false, 'only before he was seen')
  }
  const him = life()
  him.remains(0)
  him.ask('cold', 100)
  him.at(200)
  assert.equal(him.state, 'cold', 'answered before he was seen')
})

test('two glows in his crack are as bright as the brighter one', () => {
  const lit = ([high, strong]) => high * strong
  for (const [high, strong] of [[1, 0.2], [0.3, 1], [0.9, 0.5]]) {
    const breath = breathed({}, 0.5, false).vein, both = breathed({ vein: [high, strong] }, 0.5, false).vein
    assert.ok(Math.abs(lit(both) - Math.max(lit(breath), high * strong)) < 1e-6, `${breath} and ${[high, strong]}: ${both}`)
  }
})

test('he takes a click in a session, too: his body is the second group of the drawing, with a shadow or without', () => {
  for (const more of [{}, { lit: 0 }, { lit: 0, steps: 9, end: [300, 0] }]) {
    const top = []
    let depth = 0
    for (const [, close, name, rest, self] of coal({ ...act('cold', 3), ...more }).matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
      if (close) { depth--; continue }
      if (!depth && name === 'g') top.push(rest)
      if (!self) depth++
    }
    assert.match(top[1], /^ transform=/, JSON.stringify(more))
  }
})

test('a glow in his crack neither leaps nor sinks and climbs again, whatever comes after a finish and when', () => {
  const run = (work, wait, then) => {
    const him = life(true), seen = []
    let now = 0
    const go = ms => { for (const end = now + ms; now < end; now += 16) { const [high, strong] = him.at(now).pose.vein ?? [0, 0]; seen.push([high, strong]) } }
    him.ask('cold', 0)
    go(8000)
    him.breathe(now)
    go(160)
    him.ask('work', now)
    go(work)
    him.ask('done', now, 0)
    const end = seen.length
    go(wait)
    if (then === 'send') { him.breathe(now); go(160); him.ask('work', now) } else if (then) him.ask(then, now)
    go(4000)
    for (let i = 1; i < seen.length; i++) {
      const [a, b] = [seen[i - 1], seen[i]]
      assert.ok(Math.abs(a[0] * a[1] - b[0] * b[1]) < .1, `${work} ${wait} ${then}: ${a} to ${b}`)
    }
    return seen.slice(end)
  }
  for (const work of [200, 600, 1100, 3000, 40000]) for (const wait of [700, 1500, 2500, 3500, 3950, 10000, 25000]) for (const then of ['cold', 'work', 'send']) run(work, wait, then)
  for (const work of [300, 600, 900, 1100]) {
    const seen = run(work, 0).slice(0, 125).map(([high]) => high)
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i] > Math.max(...seen.slice(0, i)) - .1, `after ${work} ms it does not sink: ${seen[i]}`)
  }
  // Read, and a new message while the blue still fades: no flash.
  for (const cool of [900, 1500, 2700, 3900]) for (const gap of [0, 300, 1000, 1400, 2000]) {
    const him = life(true)
    let now = 0, last
    const go = ms => { for (const end = now + ms; now < end; now += 16) { const [high, strong] = him.at(now).pose.vein ?? [0, 0], is = high * strong; assert.ok(last === undefined || Math.abs(is - last) < .1, `${cool} ${gap}: ${last} to ${is}`); last = is } }
    him.ask('work', 0); go(1000); him.ask('done', now, 0); go(cool); him.ask('cold', now); go(gap); him.breathe(now); go(160); him.ask('work', now); go(1500)
  }
  // Long after a finish the breath climbs from the foot.
  const seen = run(40000, 10000, 'send').slice(626)
  assert.ok(seen.slice(0, 5).every(([high]) => high < .1))
})

test('keys that delete, and a cut, are writing too; other keys and an empty field are not', () => {
  const on = (type, key, textContent = 'a', picked = true, field = { textContent }) => wrote({ type, key, target: { textContent: 'a button', closest: () => field } }, () => picked)
  assert.deepEqual([on('keydown', 'Backspace'), on('keydown', 'Delete'), on('cut'), on('beforeinput', undefined, ''), on('paste', undefined, '')], [true, true, true, true, true])
  assert.deepEqual([on('keydown', 'Backspace', ''), on('keydown', 'a'), on('keydown', 'Enter'), on('cut', undefined, 'a', false), on('keydown', 'Backspace', '', true, null)], [false, false, false, false, false])
  assert.ok(['cut', 'keydown'].every(name => SAID.includes(name)))
})

test('written to while still warm, he heats up from there', () => {
  assert.equal(start('work', 'done', 0, 0), 0)
  assert.ok(Math.abs(act('work', start('work', 'done', 0, .3)).heat - .3) < .03)
})

test('he stands up for what is new', () => {
  assert.deepEqual([upFor('wait', 1e9), upFor('fail', 1e9), upFor('done', 0), upFor('done', 5000), upFor('done', 8000), upFor('work', 0), upFor('cold', 0)], [Infinity, Infinity, 7000, 2000, 0, 0, 0])
})

test('a subagent opened by itself has its own under it', () => {
  const byId = { a: { id: 'a' }, sub: { id: 'sub', origin: 'subagent', parentId: 'a' }, deep: { id: 'deep', origin: 'subagent', parentId: 'sub' } }
  const of = (id, busy) => sessionCoal({ id, byId, status: new Map([[busy, { running: true }]]), open: true, running: false }).state
  assert.deepEqual([of('sub', 'deep'), of('a', 'deep'), of('deep', 'sub')], ['work', 'work', 'cold'])
})

test('he jumps out from behind the field, and in a session only comes up', () => {
  const path = (small, t) => enter(act('cold', t), t, small)
  assert.ok(path(false, 0).pose.y > 90 && path(false, 0).behind && path(true, 0).pose.y > 90)
  let top = 0, was = path(false, 0)
  for (let t = 0; t < 1.6; t += 1 / 60) {
    const is = path(false, t)
    // The field may let go of him only while he is over its edge.
    if (was.behind && !is.behind) assert.ok(is.pose.y < -20)
    assert.ok(is.behind || is.pose.y <= 0.001, `under the edge at ${t}`)
    top = Math.min(top, is.pose.y)
    assert.ok(path(true, t).pose.bits === undefined, 'no dust in a session')
    was = is
  }
  assert.ok(top < -24 && Math.abs(was.pose.y) < .01 && Math.abs(path(true, .55).pose.y) < .01)
  const him = life()
  him.ask('fail', 0, 3600)
  let y = 41, heap
  for (let now = 16; now < 3000; now += 16) {
    heap = him.at(now)
    const is = heap.pose.y ?? 0
    assert.ok(is >= 0 && is <= y && y - is < 2.5, 'an old heap rises, and does not jump')
    y = is
  }
  assert.ok(y === 0 && !heap.behind && heap.pose.still)
})

test('he opens his eyes once he has arrived', () => {
  for (const [small, there] of [[false, .62], [true, .55]]) {
    const lid = t => enter(act('cold', .5), t, small).pose.lid ?? 1
    assert.ok(lid(0) < .25 && lid(there) < .25, 'a slit on the way')
    // Landing presses them together for a moment more.
    let was = lid(there + .06)
    for (let t = there + .07; t < 1.3; t += 1 / 60) { assert.ok(lid(t) >= was && lid(t) - was < .1, `${small} at ${t}`); was = lid(t) }
    assert.equal(was, act('cold', .5).lid ?? 1)
  }
})

test('the ash is flicked away to the right, and only once he has fallen apart', () => {
  const him = life()
  him.ask('cold', 0)
  for (let now = 0; now < 3000; now += 16) him.at(now)
  him.ask('fail', 3000)
  him.ask('work', 5000)
  let from
  for (let now = 5000; now < 20000 && from === undefined; now += 16) if (him.at(now).pose.flick !== undefined) from = now
  assert.ok(from > 8000 && from < 8500, `${from}`)
  assert.equal(him.at(from + 500).pose.still, false, 'an old heap is drawn anew then')
  const grains = coal({ ...act('fail', 20), flick: .4, lit: 0 }).split('</g>').at(-1), xs = [...grains.matchAll(/<rect x="([-\d.]+)"/g)].map(m => +m[1])
  assert.ok(xs.length > 15 && xs.reduce((a, b) => a + b, 0) / xs.length > 15)
  assert.equal(him.at(from + 1100).pose.flick, undefined)
  assert.equal(him.state, 'work')
})

test('a page that is busy does not swallow his jump', () => {
  const him = life()
  him.ask('cold', 1000)
  assert.ok(him.at(1900).pose.y > 60, 'first drawn late')
  assert.ok(him.at(2900).pose.y > 30, 'and held up again')
  for (let now = 2916; now < 5000; now += 16) him.at(now)
  assert.equal(him.at(5000).pose.y ?? 0, 0)
  const other = life()
  other.ask('cold', 1000)
  other.at(1010)
  other.at(1100)
  assert.ok(other.at(4000).pose.y > 0, 'nor does a tab left for seconds')
})

test('not drawn for a while, he still falls apart before he is flicked away, and an old heap never jumps', () => {
  const him = life()
  him.ask('cold', 0)
  for (let now = 0; now < 3000; now += 16) him.at(now)
  him.ask('fail', 3000)
  him.at(3016)
  him.ask('work', 4500)
  const { pose } = him.at(30000)
  assert.ok(pose.flick === 0 && pose.pile === 1 && pose.since > 10)
  // Asked for at any moment, it comes from below the edge, and goes only once it lies there.
  for (const small of [false, true]) for (const when of [0, 300, 500, 900, 4000]) for (const off of [300, 700, 2000]) {
    const late = life(small)
    if (when) late.ask('cold', 0)
    for (let now = 0; now < when; now += 16) late.at(now)
    late.ask('fail', when, 3600)
    let was = 41, flicked
    for (let now = when; now < when + 4000 && !flicked; now += 16) {
      if (now >= when + off) late.ask('work', now)
      const { pose: is, behind } = late.at(now), y = is.y ?? 0
      assert.ok(is.pile === 1 && y >= 0 && y <= was && was - y < 2.5, `${small} ${when} ${off}: ${was} to ${y}`)
      assert.ok(y === 0 || behind)
      was = y
      flicked = is.flick !== undefined
    }
    assert.ok(flicked && was === 0)
  }
})

test('he blinks while he watches the writing, goes back slowly, and is awake then', () => {
  const him = life(), at = {}
  him.ask('cold', 0)
  let blinks = 0, was = 1, back
  for (let now = 0; now < 34000; now += 1000 / 60) {
    if (now > 20000 && now < 30000) him.type(now)
    const { pose } = him.at(now), lid = pose.lid ?? 1, second = Math.floor(now / 1000)
    at[second] = lid
    if (now > 21000 && now < 30000) { assert.equal(Math.round(pose.rot * 100), -500); if (was >= .5 && lid < .5) blinks++ }
    if (now > 31850 && !pose.rot) back ??= now - 31850
    was = lid
  }
  assert.ok(at[19] < .2, 'drowsy before')
  assert.ok(blinks >= 2 && blinks <= 3, `${blinks}`)
  assert.ok(back > 1100 && back < 1500, `${back}`)
  assert.ok(at[33] > .9)
})

test('the ash on his head is flicked off to the right, whatever comes next', () => {
  for (const next of ['cold', 'work', 'wait']) {
    const him = life()
    him.ask('done', 0, 180)
    for (let now = 0; now < 3000; now += 16) him.at(now)
    const cap = him.at(3000).pose.cap
    him.ask(next, 3000)
    const { pose, rate } = him.at(3200)
    assert.ok(cap > .5 && pose.cap === cap && pose.swept === .2 && rate === 60, next)
    const xs = [...coal({ ...act('cold', 1), cap, swept: .3, lit: 0 }).split('</g>').at(-1).matchAll(/<ellipse cx="([-\d.]+)"[^>]*fill="#/g)].map(m => +m[1])
    assert.ok(xs.length > 10 && xs.reduce((a, b) => a + b, 0) / xs.length > 0)
    assert.equal(pose.shaken, next === 'cold', 'woken, he shakes it off himself')
    for (let now = 3216; now < 6000; now += 16) if (now > 4450) assert.ok(!him.at(now).pose.cap, `${next}: none comes back`)
  }
})

/** Where a corner of him is drawn. */
const corner = ({ x = 0, y = 0, rot = 0, pivot = [0, 0] }) => { const a = rot * Math.PI / 180, dx = 25 - pivot[0], dy = -80 - pivot[1]; return [x + pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), y + pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)] }

test('a question while he watches the writing does not move him in one frame', () => {
  for (const next of ['wait', 'work', 'done']) {
    const him = life()
    him.ask('cold', 0)
    let was
    for (let now = 0; now < 10000; now += 1000 / 60) {
      if (now > 3000 && now < 5000) him.type(now)
      if (now > 5000) him.ask(next, now)
      const [x, y] = corner(him.at(now).pose)
      if (was && now > 3000) assert.ok(Math.hypot(x - was[0], y - was[1]) < 9, `${next} at ${Math.round(now)}: ${Math.hypot(x - was[0], y - was[1])}`)
      was = [x, y]
    }
  }
})

test('the key that wakes him does not cut the shake short, and his eyes never snap open', () => {
  const run = (from, next, type) => {
    const him = life(), all = []
    him.ask(from, 0, 60)
    for (let now = 0; now < 18000; now += 16) him.at(now)
    him.ask(next, 18000)
    for (let now = 18000; now < 21000; now += 16) {
      if (type && now < 18800) him.type(now)
      all.push(him.at(now).pose)
    }
    return all
  }
  const shaken = run('done', 'cold', true), turns = shaken.slice(0, 40).map(pose => pose.rot)
  assert.ok(Math.max(...turns) > 7 && Math.min(...turns) < -7)
  assert.ok(shaken.some(pose => pose.rot < -4.9 && !pose.swept), 'then he leans over')
  for (const [from, next] of [['done', 'work'], ['cold', 'work'], ['cold', 'wait'], ['done', 'cold']]) {
    const lids = run(from, next).map(pose => pose.glad > .5 ? .16 : pose.lid ?? 1).slice(0, 60)
    assert.ok(lids[0] < .3, `${from} to ${next}: ${lids[0]}`)
    lids.forEach((lid, i) => { if (i) assert.ok(lid - lids[i - 1] < .2, `${from} to ${next} at ${i * 16}`) })
  }
})

test('woken by a paste or a file, all at once, he shakes himself and then still looks at it', () => {
  const him = life()
  him.ask('done', 0, 60)
  for (let now = 0; now < 15000; now += 16) him.at(now)
  him.ask('cold', 15000)
  him.type(15000, 2800)
  him.type(15010)
  let leans = 0
  for (let now = 15000; now < 21000; now += 16) {
    const { pose } = him.at(now)
    if (!pose.swept && pose.rot < -4.9) leans += 16
    if (now > 20000) assert.ok(Math.abs(pose.rot ?? 0) < 4, 'and turns back')
  }
  assert.ok(leans > 900, `${leans}`)
})

test('a click wakes him: drowsy he opens his eyes with a start, asleep after a finish he shakes the ash off', () => {
  const him = life()
  him.ask('cold', 0)
  for (let now = 0; now < 18000; now += 16) him.at(now)
  const was = him.at(18000).pose
  assert.ok(was.lid < .2)
  him.poke(18000)
  let high = 0, last = was
  for (let now = 18000; now < 19600; now += 16) {
    const { pose, rate } = him.at(now), lid = pose.lid ?? 1
    if (now < 18400) assert.equal(rate, 60)
    assert.ok(lid - (last.lid ?? 1) < .2 && Math.abs((pose.y ?? 0) - (last.y ?? 0)) < 3, `${now}`)
    high = Math.min(high, pose.y ?? 0)
    last = pose
  }
  assert.ok(high < -7 && (last.lid ?? 1) > .9)
  for (let now = 19600; now < 25000; now += 16) assert.ok(!him.at(now).pose.breath, 'and stays awake')
  const done = life()
  done.ask('done', 0, 280)
  for (let now = 0; now < 15000; now += 16) done.at(now)
  done.poke(15000)
  assert.equal(done.state, 'cold')
  assert.ok(done.at(15200).pose.shaken)
  const fresh = life()
  fresh.ask('work', 0)
  fresh.at(9000)
  fresh.ask('done', 9000)
  for (let now = 9000; now < 11000; now += 16) fresh.at(now)
  fresh.poke(11000)
  assert.ok(fresh.at(11100).pose.y < -3 && fresh.state === 'done', 'no ash yet: he hops')
  const broken = life()
  broken.ask('fail', 0)
  broken.at(2000)
  broken.ask('done', 2000)
  broken.poke(2100)
  assert.deepEqual([broken.state, broken.rests], ['done', false], 'nothing is waved away before it was shown')
  const busy = life()
  busy.ask('work', 0)
  busy.at(9000)
  busy.poke(9000)
  assert.equal(busy.state, 'work')
})

test('a click just after a finish takes only his ash: he stays glad, and cools as if nobody had touched him', () => {
  for (const at of [40000, 60000, 90000]) {
    const [him, twin] = [life(), life()]
    for (const one of [him, twin]) { one.ask('work', 0); one.at(9000); one.ask('done', 9000) }
    for (let now = 9000; now < 9000 + at; now += 16) { him.at(now); twin.at(now) }
    assert.equal(him.poke(9000 + at), false, 'the end is not seen by that')
    let was, swings = 0
    for (let now = 9000 + at; now < 14000 + at; now += 16) {
      const [a, b] = [him, twin].map(one => one.at(now).pose)
      for (const key of ['heat', 'ember', 'glad', 'sleep', 'lid', 'eyes']) assert.equal(a[key], b[key], `${key} at ${now}`)
      swings = Math.max(swings, Math.abs(a.rot ?? 0))
      if (was) assert.ok(Math.abs((a.rot ?? 0) - (was.rot ?? 0)) < 5, `${now}`)
      was = a
    }
    assert.ok(him.state === 'done' && swings > 5 && !was.swept && was.cap < .02 && !was.rot)
    assert.ok(him.at(14000 + at + 200000).pose.cap > .8, 'it gathers again')
  }
})

test('a click, and something else within its half second: no jerk', () => {
  for (const [ends, gap] of [[8000, 100], [8000, 192], [8000, 320], [8000, 640], [1900, 100], [1900, 250]]) for (const next of ['cold', 'work', 'done', 'wait']) {
    const him = life()
    him.ask('work', 0)
    him.at(9000)
    him.ask('done', 9000)
    let now = 9000, was
    for (; now < 9000 + ends; now += 16) him.at(now)
    him.poke(now)
    const asked = now + gap
    for (; now < asked + 2000; now += 16) {
      if (now >= asked && now < asked + 16) him.ask(next, now, 0)
      const { pose } = him.at(now)
      if (was) for (const [key, most] of [['rot', 5], ['y', 3], ['squash', .05], ['lid', was.glad > .5 === pose.glad > .5 ? .3 : 2]]) { const [a, b] = [was, pose].map(one => one[key] ?? (key === 'lid' ? 1 : 0)); assert.ok(Math.abs(a - b) < most, `${next} ${gap} after ${ends}, ${key} at ${now}: ${a} to ${b}`) }
      was = pose
    }
  }
  const clean = life()
  clean.ask('done', 0, 30)
  for (let now = 0; now < 5000; now += 16) clean.at(now)
  clean.poke(5000)
  for (let now = 5000; now < 20000; now += 16) clean.at(now)
  clean.ask('done', 20000, 5)
  assert.ok(clean.at(20016).pose.cap < .05 && clean.clean(20016), 'a newer end brings no ash at once')
  clean.nap(3600000)
  assert.ok(clean.at(23000).pose.cap > .9 && !clean.clean(23000), 'but an hour does')
})

test('his shadow goes with the jump: fainter the higher he is, but nearly as wide and in its place', () => {
  // Of its eight lenses: how strong each is, and the left and right ends of the outermost.
  const shadow = more => { const [, o, l, r] = /<g fill-opacity="([^"]*)">(?:<path[^>]*>){7}<path d="M([-\d.]+) [-\d.]+C.* ([-\d.]+) [-\d.]+L[^"]*Z"\/><\/g>/.exec(coal({ end: [90, 20], ...more })); return { o: +o, l: +l, r: +r } }
  const rest = shadow({ y: 0 })
  let o = rest.o
  for (const y of [-5, -10, -20, -26]) {
    const next = shadow({ y })
    assert.ok(next.o < o && next.o > rest.o * .4, `${next.o} after ${o}`)
    assert.ok(Math.abs(next.l - rest.l) < 4 && Math.abs(next.r - rest.r) < 4, `${JSON.stringify(rest)} ${JSON.stringify(next)}`)
    o = next.o
  }
  const tipped = shadow({ rot: 12 })
  assert.ok(Math.abs(tipped.l - rest.l) < 4 && Math.abs(tipped.r - rest.r) < 4)
  assert.ok(shadow({ theme: 'light' }).o < rest.o)
  // A heap lies flat, and more to the left than he stood.
  const heap = shadow({ ...act('fail', 14) }), low = pose => Math.max(...[...coal({ end: [90, 20], ...pose }).matchAll(/<path d="M[-\d.]+ ([\d.]+)C[-\d.]+ [\d.]+ [-\d.]+ ([\d.]+) /g)].map(one => one[2] - one[1]))
  assert.ok(Math.abs((heap.l + heap.r) / 2 + 6) < 1 && heap.o < rest.o && low(act('fail', 14)) < low({}) / 2, JSON.stringify(heap))
})

test('he is a true block, and the edge of the field runs under the middle of his base', () => {
  const rises = 10, drawn = more => coal({ ...act('work', 25), end: [90, 20], ...more }), corner = (x, y) => `L${x} ${y}L`
  // The far corners, of his foot and of his top, each as high above the near one, and so his heat.
  assert.ok(drawn().includes(corner(100, 83 - rises)) && drawn().includes(corner(104, 14 - rises)))
  const lean = /id="hc\d+side"[^>]*gradientTransform="matrix\([-\d.]+ ([-\d.]+)/.exec(drawn())[1]
  assert.ok(Math.abs(-84 * lean - rises) < .02)
  const seat = more => +/<g transform="translate\(0 ([-\d.]+)\) rotate/.exec(drawn(more))[1]
  assert.equal(seat(), rises / 2)
  assert.equal(seat({ lit: 0 }), 0, 'behind the field all of him is behind it')
})

test('on a light page he is lighter and glows half as much on the field', () => {
  const drawn = theme => coal({ ...act('work', 25), end: [90, 20], theme })
  const glow = theme => +/id="hc\d+s"><stop stop-color="[^"]*" stop-opacity="([^"]*)"/.exec(drawn(theme))[1]
  assert.ok(glow('dark') > 0 && Math.abs(glow('light') / glow('dark') - .45) < .05, `${glow('light')} of ${glow('dark')}`)
  const stone = theme => parseInt(/id="hc\d+c"[^>]*><stop stop-color="#(..)/.exec(drawn(theme))[1], 16)
  assert.ok(stone('light') > stone('dark') + 15)
})

test('asleep he sends up three letters, one after another, and none once he is awake', t => {
  const way = dreams(1), high = way.map(one => +/, (-[\d.]+)px/.exec(one.transform)[1])
  assert.ok(way.every((one, i) => one.opacity <= .5 && (!i || one.offset > way[i - 1].offset)) && way[0].opacity === 0 && way.at(-1).opacity === 0)
  assert.ok(high.every((y, i) => !i || y <= high[i - 1]) && high[0] - high.at(-1) > 40, 'only upwards')
  // Side by side none touches the next, in a session either: what one has climbed when the next sets out is more than its height.
  for (const big of [.8, .9]) { const [first, ...others] = dreams(big).map(one => [one.offset * 7500, +/, (-[\d.]+)px/.exec(one.transform)[1], +/scale\(([\d.]+)/.exec(one.transform)[1]]), then = others.find(([at]) => at > 1150); assert.ok(first[1] - then[1] > first[2], `${big}: ${first} then ${then}`) }
  // Three of them are apart, and then there is a rest.
  assert.ok(way.findLast(one => one.opacity > 0).offset * 7500 + 2 * 1150 < 7500 - 1000)
  const real = Object.fromEntries(['document', 'matchMedia', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'addEventListener'].map(name => [name, globalThis[name]]))
  t.after(() => Object.assign(globalThis, real))
  const film = (kid, calm) => {
    let clock = 20000, next
    t.mock.method(performance, 'now', () => clock)
    const element = () => { const on = new Set(), kids = []; return { dataset: {}, style: {}, kids, classList: { toggle() {}, add(name) { this.name = name } }, isConnected: true, append(...all) { kids.push(...all) }, remove() { this.gone = true }, setAttribute() {}, addEventListener() {}, attachShadow: () => ({ append() {} }), closest: () => null, hasAttribute: name => on.has(name), toggleAttribute: name => on.has(name) ? on.delete(name) : on.add(name), children: [0, 1, 2].map(() => ({ animate: (way, how) => runs.push({ ...how, way }) })), animate: () => { const one = { cancel() {} }; ends.push(one); return one } } }
    const runs = [], ends = [], made = [], seat = element()
    Object.assign(globalThis, { addEventListener() {}, getComputedStyle: () => ({ transform: 'none' }), document: { addEventListener() {}, createElement: () => ({ ...element(), parentElement: seat }), createElementNS: () => { const one = element(); made.push(one); return one }, getElementById: () => null }, matchMedia: () => ({ matches: calm }), ResizeObserver: class { observe() {} }, requestAnimationFrame: fn => { next = fn; return 1 }, cancelAnimationFrame() {} })
    const him = stand(element(), () => seat, kid), run = ms => { for (const end = clock + ms; clock < end; clock += 17) next(clock) }
    him.set('cold')
    run(8000)
    const early = runs.length
    run(16000)
    const asleep = runs.length
    him.set('work')
    run(1500)
    for (const one of ends) one.onfinish?.()
    return { early, asleep, big: runs[0] && Math.max(...runs[0].way.map(one => +/scale\(([\d.]+)/.exec(one.transform)[1])), delays: runs.map(one => one.delay), left: made.filter(one => one.classList.name === 'dream' && !one.gone).length }
  }
  const one = film(false, false)
  assert.deepEqual([one.early, one.asleep, one.left], [0, 3, 0])
  assert.ok(one.delays[0] < one.delays[1] && one.delays[1] < one.delays[2])
  // Small to him: at most a ninth of his 118.
  assert.ok(one.big > 11 && one.big < 14, `${one.big}`)
  assert.equal(film(false, true).asleep, 0, 'none under Reduce Motion')
  assert.equal(film(true, false).asleep, 0, 'nor on a small coal')
})

test('no letter rises before his eyes are shut', () => {
  // After a finish he smiles for a good while after his breath has begun; then the smile sinks into closed eyes.
  assert.ok(act('done', 180).breath && !slumbers(act('done', 180)) && slumbers(act('done', 300)))
  for (let t = 0; t < 400; t += 1) { const pose = act('done', t); if (slumbers(pose)) assert.ok(pose.sleep > .75, `${t}`) }
  assert.ok(!slumbers(act('cold', 14.5)) && slumbers(act('cold', 17)) && !slumbers(act('work', 400)) && !slumbers(act('wait', 400)))
})

test('asleep he breathes, but his picture stays the same, so that it need not be drawn', () => {
  assert.ok(!act('cold', 8).breath && !act('done', 60).breath && !act('work', 60).breath)
  assert.ok(act('cold', 17).breath && act('done', 400).breath)
  const flat = t => { const { past, ...rest } = act('cold', t); return rest }
  for (let t = 17; t < 36; t += .7) assert.deepEqual(flat(t), flat(17), `${t}`)
})

test('one who has slept for half an hour is fetched by tongs, the next one jumps out, and what is asked meanwhile comes after', () => {
  const sleeper = (minutes, small) => { const him = life(small); him.ask('done', 0, minutes * 60); for (let now = 0; now < 5000; now += 16) him.at(now); return him }
  const early = sleeper(20)
  early.ask('cold', 5000)
  assert.ok(early.at(5200).pose.shaken && !early.at(5200).pose.tongs)
  for (const small of [false, true]) for (const next of ['cold', 'work', 'fail']) {
    const him = sleeper(31, small)
    assert.ok(him.spent(5000))
    him.poke(5000)
    assert.deepEqual([him.state, him.rests, him.spent(5100)], ['cold', false, false])
    him.at(5500)
    him.ask(next, 5600, next === 'fail' ? 900 : 0)
    let was, gone = 0, tongs = 0, swept = 0
    for (let now = 5600; now < 12000; now += 16) {
      const { pose, behind } = him.at(now)
      for (const side of [-1, 1]) if (pose.tongs) assert.doesNotMatch(blade(pose.tongs, side), BROKEN)
      if (!pose.gone) assert.doesNotMatch(coal(pose), BROKEN)
      gone += pose.gone ? 16 : 0
      tongs += pose.tongs ? 16 : 0
      if (pose.swept) swept++
      // He goes and comes out of sight only: behind the field, and below its edge.
      if (was && !pose.gone !== !was.gone) assert.ok((small || behind) && (pose.gone ? was : pose).y > 39, `${next} at ${now}`)
      if (was && !pose.gone && !was.gone) for (const [key, most] of [['y', 28], ['lid', .25], ['rot', 3], ['squash', .12]]) { const [a, b] = [was, pose].map(one => one[key] ?? (key === 'lid' ? 1 : 0)); assert.ok(Math.abs(a - b) < most, `${next}, ${key} at ${now}: ${a} to ${b}`) }
      was = pose
    }
    assert.ok(gone > 300 && gone < 600 && tongs > 700 && tongs < 1000, `${gone} ${tongs}`)
    assert.equal(swept, 0, 'his ash went with him')
    assert.ok(him.state === next && !was.cap && !was.tongs)
  }
})

test('how long he has slept: the computer asleep counts, a newer end starts anew, and a paste is looked at by the next one', () => {
  const sleeper = minutes => { const him = life(); him.ask('done', 0, minutes * 60); for (let now = 0; now < 5000; now += 16) him.at(now); return him }
  const slept = sleeper(10)
  slept.nap(25 * 60000)
  assert.ok(slept.spent(5000))
  slept.ask('done', 5000, 5)
  assert.ok(!slept.spent(5000))
  for (let now = 5000; now < 8000; now += 16) { const { pose } = slept.at(now); if (now < 5900) assert.ok(pose.swept !== undefined && pose.cap > .9, 'his old ash is flicked off'); else if (now > 6100) assert.ok(pose.cap < .05, 'and new ash takes its time') }
  const same = sleeper(31)
  same.ask('done', 5000, 31 * 60 + 5)
  same.ask('done', 5000)
  assert.ok(same.spent(5000))
  same.type(5000, 2800)
  same.ask('cold', 5010)
  let near = 0
  for (let now = 5010; now < 14000; now += 16) near = Math.max(near, -(same.at(now).pose.rot ?? 0))
  assert.ok(near > 4.5, `${near}`)
})

test('ash gathers slowly, as on real coal, also when the end was a while ago', () => {
  assert.ok(act('done', 10).cap === 0 && act('done', 60).cap < .25 && act('done', 150).cap > .5 && act('done', 260).cap === 1)
  for (const [since, least, most] of [[5, 0, 0], [60, .1, .25], [3600, 1, 1]]) { const him = life(true); him.ask('done', 0, since); const { cap } = him.at(16).pose; assert.ok(cap >= least && cap <= most, `${since} s ago: ${cap}`) }
})

test('shaken or flicked, the ash comes off every side, bit by bit, and leaves nothing', () => {
  const grains = more => [...coal({ ...act('cold', 1), cap: 1, lit: 0, ...more }).split('</g>').at(-1).matchAll(/<ellipse cx="([-\d.]+)" cy="([-\d.]+)"[^>]*fill="#/g)].map(m => [+m[1], +m[2]])
  for (const shaken of [true, false]) {
    const all = [.1, .2, .3, .45].flatMap(swept => grains({ swept, shaken }))
    assert.ok(all.filter(([x, y]) => x < 30 && y > -70 && y < -25).length > 20, 'the front')
    assert.ok(all.filter(([x, y]) => x > 36 && y > -80 && y < -25).length > 8, 'the side')
    assert.ok(all.every(([, y]) => y <= 1), 'none falls through the field')
    const last = coal({ ...act('cold', 1), cap: 1, swept: shaken ? 1.4 : 1, shaken, lit: 0 }).split('</g>').at(-1)
    assert.doesNotMatch(last, /<ellipse/, 'nothing is cut off in the air')
  }
  // With his own clock: nothing hangs in the air when it is over.
  for (const how of ['shake', 'flick']) {
    const him = life(), air = pose => /<ellipse/.test(coal({ ...pose, lit: 0 }).split('</g>').at(-1))
    him.ask('done', 0, 180)
    for (let now = 0; now < 3000; now += 16) him.at(now)
    him.ask(how === 'shake' ? 'cold' : 'wait', 3000)
    let last, flew = 0
    for (let now = 3000; now < 5000; now += 16) { const { pose } = him.at(now); if (pose.swept !== undefined) { last = { ...pose, bits: [] }; flew += air(last) } }
    assert.ok(flew > 40 && !air(last), how)
  }
  const sides = grains({ swept: .5, shaken: true }).map(([x]) => x)
  assert.ok(Math.min(...sides) < -48 && Math.max(...sides) > 62, 'shaken, to both sides')
  for (const more of [{}, { swept: .2 }, { swept: .3, shaken: true }]) {
    const svg = coal({ ...act('done', 200), cap: 1, ...more }), ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1]))
    for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id), id)
    assert.equal(/<g mask=/.test(svg), more.swept !== undefined && !more.shaken, 'a flick runs over him')
  }
  // How much of it is left on the front.
  const left = swept => +(/id="hc\d+ff"[^>]*><stop offset="0" stop-opacity="([\d.]+)"/.exec(coal({ ...act('cold', 1), cap: 1, swept, shaken: true }))?.[1] ?? 0)
  const steps = [0, .1, .23, .36, .49, .62, .8].map(left)
  assert.ok(steps.every((v, i) => !i || v < steps[i - 1] || v === 0) && steps[1] > .7 && steps[3] > .3 && steps.at(-1) === 0, `${steps}`)
})

test('ash of a newer end that is old already grows on, without a jump', () => {
  for (const since of [60, 130, 250]) {
    const him = life()
    him.ask('done', 0, 600)
    for (let now = 0; now < 40000; now += 16) him.at(now)
    him.ask('done', 40000, since)
    let was
    for (let now = 41500; now < 60000; now += 16) { const { cap } = him.at(now).pose; if (was !== undefined) assert.ok(cap - was < .02, `${since}: ${was} to ${cap} at ${now}`); was = cap }
  }
})

/** The colours of his crack as they are drawn, from the middle of his heat outwards. */
const crackOf = pose => { const g = /id="hc\d+g0"[^>]*>(.*?)<\/radialGradient>/.exec(coal({ ...pose, steps: 10 }))?.[1] ?? ''; return [...g.matchAll(/stop-color="rgb\(([^)]*)\)"|stop-color="#(\w{6})"/g)].map(m => m[1] ? m[1].split(',').map(Number) : [0, 2, 4].map(i => parseInt(m[2].slice(i, i + 2), 16))) }

test('the drawn colour of his crack never jumps, and a question\'s light goes over into the blue one', () => {
  for (const [first, rest, to] of [...[5, 12, 13.6, 14, 20].flatMap(rest => ['wait', 'work', 'fail', 'cold'].map(to => ['done', rest, to])), ['wait', 8, 'done'], ['wait', 8, 'work']]) {
    const him = life(true), end = (14 + rest) * 1000
    him.ask('work', 0)
    for (let now = 0; now < end; now += 16) { if (now === 14000) him.ask(first, now); him.at(now) }
    him.ask(to, end)
    let was, blue
    // Broken he has no crack any more.
    for (let now = end; now < end + (to === 'fail' ? 2300 : 3000); now += 16) {
      const { pose } = him.at(now), is = crackOf(pose), what = `${first} for ${rest} s, then ${to}, after ${now - end} ms`
      assert.ok(is.length > 5, what)
      was?.forEach((one, i) => one.forEach((v, k) => assert.ok(Math.abs(v - is[i][k]) <= 35, `${what}: ${one} to ${is[i]}`)))
      assert.ok(blue === undefined || Math.abs((pose.blue ?? 0) - blue) < .06, `${what}: his eyes, ${blue} to ${pose.blue}`)
      blue = pose.blue ?? 0
      if (first === 'wait' && to === 'done') assert.ok(Math.max(...is[Math.round(is.length * .75)]) > 90, `${what} it is dark`)
      was = is
    }
  }
})

test('the inside warms last: a question lights his crack once he is hot, and at once when he comes from work', () => {
  const ember = (path, after) => { const him = life(true), end = path.at(-1)[1]; let i = 0, pose; for (let now = 0; now <= end + after; now += 16) { while (path[i] && now >= path[i][1]) him.ask(path[i++][0], now); pose = him.at(now).pose } return pose }
  const cold = [['cold', 0], ['wait', 4000]]
  assert.ok(ember(cold, 2500).ember < .02 && ember(cold, 2500).heat > .3, 'the skin first')
  assert.ok(ember(cold, 7500).ember > .75)
  assert.ok(ember([['work', 0], ['wait', 14000]], 900).ember > .75)
  // New work lets it go out slowly.
  const goes = after => ember([['work', 0], ['wait', 14000], ['work', 22000]], after).ember
  assert.ok(goes(1000) > .5 && goes(2000) < goes(1000) && goes(3100) < .01, `${[1000, 2000, 3100].map(goes)}`)
  // Stopped just after a finish: what still glows stays blue until it is out.
  let glowed = 0
  for (let after = 0; after < 1500; after += 100) {
    const { vein: [high, strong] = [0, 0], blue } = ember([['cold', 0], ['work', 3000], ['done', 3700], ['cold', 4700]], after)
    if (high * strong > .1) { glowed++; assert.ok(blue > .5, `${after}: ${high * strong}, ${blue}`) }
  }
  assert.ok(glowed > 3, `${glowed}`)
})

test('he glows evenly while he waits', () => {
  assert.equal(new Set(Array.from({ length: 200 }, (_, i) => act('wait', i / 7).heat)).size, 1)
})

test('heat and colours run from one state into the next: nothing flares up, drops out or switches', () => {
  const most = { heat: .07, amber: .05, blue: .05, tide: .05, red: .05 }
  for (const small of [false, true]) for (const from of ['cold', 'work', 'wait', 'done']) for (const to of STATES) for (const at of [2300, 5600, 8100, 9700, 13500, 14000]) {
    if (from === to) continue
    const him = life(small)
    him.ask(from, 0)
    for (let now = 0; now < at; now += 16) him.at(now)
    let last = him.at(at).pose
    him.ask(to, at)
    for (let now = at + 16; now < at + 2300; now += 16) {
      const { pose } = him.at(now)
      // Which colour his heat has does not show once there is none.
      for (const [key, step] of Object.entries(most)) assert.ok(key === 'tide' && last.heat < .02 || Math.abs((pose[key] ?? 0) - (last[key] ?? 0)) <= step, `${from} to ${to} at ${at}: ${key} after ${now - at}`)
      last = pose
    }
  }
})

test('he has the colours of the dots beside the sessions, and none while he rests', () => {
  const at = { cold: 3, work: 9, wait: 3, done: 9, fail: 2 }
  assert.deepEqual(STATES.map(state => { const { amber = 0, blue = 0, red = 0 } = act(state, at[state]); return [amber, blue, red] }), [[0, 0, 0], [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]])
  const picture = state => coal({ ...act(state, at[state]), theme: 'dark' })
  assert.notEqual(picture('wait'), coal({ ...act('wait', 3), amber: 0, theme: 'dark' }))
  assert.equal(picture('cold').replace(/hc\d+/g, ''), (picture('fail'), picture('cold')).replace(/hc\d+/g, ''), 'one picture leaves no colour behind for the next')
})

test('sparks come loose on a draw, rise, and go out by themselves when the work ends', () => {
  const flying = pose => (pose.bits ?? []).filter(one => one.kind === 'spark' && one.age > 0 && one.age < 1.5 && (one.fade ?? 1) > .01)
  assert.equal(flying(act('work', 4)).length, 0, 'none while he heats up')
  assert.ok([0, 1, 2, 3].every(n => flying(act('work', 5 + 6.5 * n + 1.9)).length > 0), 'on every draw')
  assert.equal(flying(act('work', 11.4)).length, 0, 'and none between two')
  const him = life()
  him.ask('cold', 0)
  for (let now = 0; now < 3000; now += 16) assert.equal(flying(him.at(now).pose).length, 0)
  him.ask('work', 3000)
  let now = 3000
  for (; now < 16000 && !flying(him.at(now).pose).length; now += 16);
  const [first] = flying(him.at(now).pose)
  assert.ok(first.age < .05, 'it comes loose, and is not there at once')
  him.ask('done', now)
  const [after] = flying(him.at(now + 200).pose)
  assert.ok(after.x === first.x && Math.abs(after.age - first.age - .2) < .03 && after.fade < 1)
  assert.equal(flying(him.at(now + 700).pose).length, 0)
  const seen = life()
  seen.ask('work', 0)
  for (let now = 0; now < 1500; now += 16) assert.equal(flying(seen.at(now).pose).length, 0, 'none before he is there')
  // Two changes in a row: what goes out does not light up again, and none is born after the work.
  for (let ends = 8600; ends < 10500; ends += 150) {
    const one = life(), was = new Map()
    one.ask('cold', 0); one.at(0); one.ask('work', 3000)
    for (let now = 3000; now < ends; now += 16) for (const it of one.at(now).pose.bits ?? []) if (it.kind === 'spark' && it.age > 0) was.set(it.x, 1)
    for (let now = ends; now < ends + 1500; now += 16) {
      if (now === ends) one.ask('wait', now)
      if (now === ends + 160) one.ask('done', now)
      for (const it of (one.at(now).pose.bits ?? []).filter(it => it.kind === 'spark' && it.age > 0)) { assert.ok((it.fade ?? 1) <= was.get(it.x) + 1e-9, `${it.x} at ${now}`); was.set(it.x, it.fade ?? 1) }
    }
  }
  assert.doesNotMatch(coal({ ...act('work', 6.9), plain: true }), /<circle/, 'a small coal has none')
})

test('he does not slip when he fails or goes on while he leans', () => {
  // Where his left foot is.
  const foot = ({ x = 0, y = 0, rot = 0, pivot = [0, 0] }) => { const a = rot * Math.PI / 180, dx = -42 - pivot[0], dy = -pivot[1]; return [x + pivot[0] + dx * Math.cos(a) - dy * Math.sin(a), y + pivot[1] + dx * Math.sin(a) + dy * Math.cos(a)] }
  for (const to of ['fail', 'work', 'done']) for (let at = 8000; at < 16000; at += 330) {
    const him = life()
    him.ask('wait', 0)
    for (let now = 0; now < at; now += 16) him.at(now)
    him.ask(to, at)
    let last = foot(him.at(at).pose)
    for (let now = at + 16; now < at + 700; now += 16) { const next = foot(him.at(now).pose); assert.ok(Math.hypot(next[0] - last[0], next[1] - last[1]) < 4.5, `${to} at ${at}, after ${now - at}: ${last} to ${next}`); last = next }
  }
})

test('his light lies on the field and goes with the heat', () => {
  const light = more => +(/id="hc\d+o"><stop [^>]*stop-opacity="([\d.]+)"/.exec(coal({ ...act('work', 6.3), end: [104, 27], ...more }))?.[1] ?? 0)
  assert.ok(light({ heat: 1 }) > light({ heat: .6 }) && light({ heat: .6 }) > 0)
  assert.deepEqual([light({ heat: 0 }), light({ plain: true }), light({ lit: 0 })], [0, 0, 0])
  // Higher: wider and weaker; tipped to the right it comes out on the left; and never past the field's end.
  const spot = more => { const svg = coal({ ...act('work', 6.3), end: [104, 27], rot: 0, ...more }), [, cx, rx] = /<ellipse cx="([^"]*)" cy="[^"]*" rx="([^"]*)"[^>]*o\)"/.exec(svg); return [+cx, +rx, light({ rot: 0, ...more })] }
  const [low, high] = [spot({ y: 0 }), spot({ y: -24 })]
  assert.ok(high[1] > low[1] * 1.3 && high[2] < low[2] * .6, `${low} ${high}`)
  const near = more => { const svg = coal({ ...act('work', 6.3), rot: 0, ...more }), [, cx, rx] = /<ellipse cx="([^"]*)" cy="[^"]*" rx="([^"]*)"[^>]*s\)"/.exec(svg); return [+cx, +rx, +/id="hc\d+s"><stop [^>]*stop-opacity="([\d.]+)"/.exec(svg)[1]] }, [n0, n1, n2] = [near({ y: 0 }), near({ y: -24 }), near({ rot: 12 })]
  assert.ok(n1[1] > n0[1] * 1.2 && n1[2] < n0[2] * .6 && n2[0] < n0[0] - 8, `${n0} ${n1} ${n2}`)
  assert.ok(spot({ rot: 12 })[0] < low[0] - 8 && spot({ rot: -12 })[0] > low[0] + 8)
  assert.match(coal({ ...act('work', 6.3), end: [90, 20] }), /M-300 \.8H70A20 20 0 0 1 90 20\.8V60/)
  assert.match(coal({ ...act('wait', .5), end: [90, 20] }), /<g opacity="[^"]*" clip-path="url\(#hc\d+oc\)">(<ellipse[^>]*>){2}<g fill-opacity="[^"]*">(<path[^>]*>){8}<\/g><\/g>/, 'light and shadow lie on the field, not in the air over its edge')
  const rising = [.42, .5, .55, .7].map(t => enter(act('work', 9), t).pose.lit)
  assert.ok(rising[0] < .05 && rising[1] > rising[0] && rising[2] > rising[1] && rising[3] === 1, `${rising}`)
})

test('light and shadow come and go softly, also where he passes the edge of the field', () => {
  // As it is seen: while he is behind the field its edge hides both. The shadow, then the light near him.
  const seen = ({ pose, behind }) => {
    if (behind || pose.gone) return [0, 0]
    const svg = coal({ ...pose, end: [104, 27] }), all = +(/<g opacity="([^"]*)" clip-path/.exec(svg)?.[1] ?? 0)
    if (!all) return [0, 0]
    return [all * 5.4 * /<g fill-opacity="([^"]*)">/.exec(svg)[1], all * /id="hc\d+s"><stop [^>]*stop-opacity="([^"]*)"/.exec(svg)[1]]
  }
  for (const [name, from, age, then] of [['jumps in', 'work', 0], ['an old heap', 'fail', 100], ['asks', 'wait', 0], ['fetched', 'done', 31 * 60, 'poke'], ['flicked', 'fail', 100, 'work']]) {
    const him = life()
    him.ask(from, 0, age)
    let was = [0, 0], most = 0
    for (let now = 0; now < 7000; now += 1000 / 60) {
      if (then && now > 3000) { if (then === 'poke') him.poke(now); else him.ask(then, now); if (then === 'poke' && him.state === 'cold') { for (; now < 7000; now += 1000 / 60) step(now); break } }
      step(now)
    }
    function step(now) { const is = seen(him.at(now)); is.forEach((one, i) => assert.ok(Math.abs(one - was[i]) < .09, `${name} at ${Math.round(now)}: ${was} to ${is}`)); most = Math.max(most, is[0]); was = is }
    assert.ok(most > .25, name)
  }
})

test('his eyes tell each moment, and none of them makes his look jump', () => {
  const lid = pose => pose.lid ?? 1, mood = (pose, key) => pose.mood?.[key] ?? (key === 'left' || key === 'right' ? 1 : 0)
  // Within a state: by itself, long work included. A blink is the fastest thing his lids do.
  for (const [state, from, to] of [['cold', 0, 20], ['work', 0, 20], ['work', 298, 312], ['wait', 0, 16], ['done', 0, 12], ['fail', 0, 2.3]]) {
    for (let t = from + 1 / 60, was = act(state, from); t < to; t += 1 / 60) {
      const is = act(state, t)
      assert.ok(Math.abs(lid(is) - lid(was)) < .3, `${state} lid at ${t}: ${lid(was)} to ${lid(is)}`)
      for (const [key, most] of [['tilt', .15], ['left', .1], ['right', .1]]) assert.ok(Math.abs(mood(is, key) - mood(was, key)) < most, `${state} ${key} at ${t}`)
      for (const i of [0, 1]) assert.ok(Math.abs((is.look?.[i] ?? 0) - (was.look?.[i] ?? 0)) < .3, `${state} look at ${t}: ${was.look} to ${is.look}`)
      assert.ok(Math.abs((is.rot ?? 0) - (was.rot ?? 0)) < 2.5, `${state} rot at ${t}: ${was.rot} to ${is.rot}`)
      if (Math.round(t * 60) % 7 === 0) assert.doesNotMatch(coal(is), BROKEN)
      was = is
    }
  }
  assert.ok(mood(act('work', 6), 'tilt') > .6 && mood(act('fail', 1), 'tilt') < -.9)
  assert.ok(mood(act('wait', 3), 'right') > mood(act('wait', 3), 'left') && mood(act('wait', 7), 'right') < mood(act('wait', 7), 'left'), 'one brow, in turn')
  let winks = 0
  for (let t = 0, was = 0; t < 60; t += 1 / 60) { const is = mood(act('done', t), 'wink'); winks += is > was; was = is }
  assert.equal(winks, 1)
  assert.ok(![60, 200, 299].some(nods) && nods(303) && !nods(320), 'only long work makes him nod')
  // In his life.
  const him = life(), seen = {}
  him.ask('done', 0, 280)
  for (let now = 0; now < 5000; now += 16) him.at(now)
  // As the page does it: the file first, and only then that he is awake.
  him.file(5000)
  him.at(5016)
  him.ask('cold', 5032)
  for (let now = 5000; now < 14000; now += 16) {
    const { pose } = him.at(now)
    if (mood(pose, 'squeeze') > .5) seen.squeeze = now
    if (mood(pose, 'under') > .8) { seen.smile ??= now; assert.ok(!pose.swept) }
  }
  assert.ok(seen.squeeze > 5650 && seen.squeeze < 5800 && seen.smile > 6400, JSON.stringify(seen))
  assert.equal(mood(him.at(14000).pose, 'under'), 0)
  him.poke(14000)
  assert.ok(mood(him.at(14400).pose, 'left') < .6 && mood(him.at(15600).pose, 'left') > .7, 'a click startles him')
})

test('whatever comes at an awkward moment, his eyes go on from where they are', () => {
  // How open each eye is, as drawn: shut in a wink, a smile or pressed.
  const opens = pose => ['left', 'right'].map(side => (pose.glad > .5 || pose.mood?.squeeze > .5 || side === 'right' && pose.mood?.wink > .5 ? .16 : pose.lid ?? 1) * (pose.mood?.[side] ?? 1))
  const run = (name, from, age, at, does, until = 5000) => {
    const him = life()
    him.ask(from, 0, age)
    let was
    for (let now = 0, left = [...does]; now < at + until; now += 16) {
      while (left.length && now >= at + left[0][0]) { const [, how, what] = left.shift(); him[how](...what ? [what, now] : [now]) }
      const { pose } = him.at(now)
      if (was && now >= at) {
        // Only the shutting may be sudden: a blink, a wink, a smile that closes.
        opens(pose).forEach((open, i) => assert.ok(open - opens(was)[i] < .3, `${name}, eye ${i} at +${now - at}: ${opens(was)[i]} to ${open}`))
        for (const [key, most] of [['under', .25], ['tilt', .2], ['left', .25], ['right', .25]]) { if (Math.min(...opens(was), ...opens(pose)) < .3) continue; const none = key === 'left' || key === 'right' ? 1 : 0, a = was.mood?.[key] ?? none, b = pose.mood?.[key] ?? none; assert.ok(Math.abs(a - b) < most, `${name}, ${key} at +${now - at}: ${a} to ${b}`) }
        for (const i of [0, 1]) assert.ok(Math.abs((was.look?.[i] ?? 0) - (pose.look?.[i] ?? 0)) < .4, `${name}, look at +${now - at}: ${was.look} to ${pose.look}`)
      }
      was = pose
    }
    return him
  }
  for (const to of ['work', 'wait', 'cold', 'fail']) {
    for (const at of [1200, 1800, 3000, 4600]) run(`done ${at} ms, then ${to}`, 'done', 0, at, [[0, 'ask', to]])
    if (to !== 'cold') for (const gap of [100, 400, 700, 1000]) run(`shaking ${gap} ms, then ${to}`, 'done', 280, 3000, [[0, 'ask', 'cold'], [gap, 'ask', to]])
    if (to !== 'cold') for (const gap of [100, 600, 1000]) { run(`clicked ${gap} ms, then ${to}`, 'cold', 0, 3000, [[0, 'poke'], [gap, 'ask', to]]); run(`a file ${gap} ms, then ${to}`, 'cold', 0, 3000, [[0, 'file'], [gap + 400, 'ask', to]]) }
  }
  for (const gap of [300, 500, 800, 1300]) run(`two clicks, ${gap} ms`, 'cold', 0, 4000, [[0, 'poke'], [gap, 'poke']])
  for (const gap of [300, 1200, 2000, 2900]) run(`two files, ${gap} ms`, 'cold', 0, 4500, [[0, 'file'], [gap, 'file']])
  for (const at of [0, 400, 900, 1500]) run(`a file ${at} ms after he set out`, 'cold', 0, at, [[0, 'file']])
  for (const gap of [100, 300, 700]) run(`a file ${gap} ms after a click`, 'cold', 0, 3000, [[0, 'poke'], [gap, 'file']])
  run('clicked while glad, then written', 'done', 0, 3000, [[0, 'poke'], [300, 'ask', 'cold']])
  for (const to of ['done', 'wait', 'cold']) run(`nodding, then ${to}`, 'work', 0, 305000, [[0, 'ask', to]])
})

test('a sent message makes him breathe in: deep when long cold, short while warm, never while he falls apart (spec 0049)', () => {
  // He is drawn all the while, or he would still be on his way up.
  const live = (him, from, to) => { let one; for (let ms = from; ms <= to; ms += 20) one = him.at(ms); return one }
  const most = (him, from) => { const { y = 0 } = him.at(from).pose; let high = 0, lid = 1, vein = 0; him.breathe(from); for (let ms = from; ms < from + 1300; ms += 20) { const { pose, rate } = him.at(ms); high = Math.max(high, y - (pose.y ?? 0)); lid = Math.min(lid, pose.lid ?? 1); vein = Math.max(vein, pose.vein[0] * pose.vein[1]); assert.equal(rate, 60) } return { high, lid, vein } }
  const cold = life(true)
  cold.ask('cold', 0); live(cold, 0, 5000)
  const deep = most(cold, 5000)
  assert.ok(deep.high > 18 && deep.high < 22 && deep.lid < 0.2 && deep.vein > 1, JSON.stringify(deep))
  cold.ask('work', 6900); live(cold, 6900, 14000)
  const busy = most(cold, 14000)
  assert.ok(busy.high > 6 && busy.high < 12 && busy.vein > 0.55 && busy.vein < 0.65, `one more message while he works: ${JSON.stringify(busy)}`)
  cold.ask('cold', 16000); live(cold, 16000, 26000)
  const short = most(cold, 26000)
  assert.ok(short.high > 6 && short.high < 12 && short.vein < 0.65, `he is warm: ${JSON.stringify(short)}`)
  const late = life(true)
  late.ask('done', 0, 30); live(late, 0, 5000); late.ask('cold', 5000); live(late, 5000, 9000)
  assert.ok(most(late, 9000).high < 12, 'work that ended half a minute before he was shown counts')

  const [broken, same] = [life(true), life(true)]
  for (const one of [broken, same]) { one.ask('fail', 0); live(one, 0, 9000) }
  broken.breathe(9000)
  assert.equal(broken.at(9500).pose.y, same.at(9500).pose.y)
  const quick = life(true)
  quick.ask('cold', 0); live(quick, 0, 5000); quick.breathe(5000)
  let y = live(quick, 5000, 5600).pose.y
  quick.ask('fail', 5620)
  for (let ms = 5620; ms < 7400; ms += 20) { const next = quick.at(ms).pose.y ?? 0; assert.ok(Math.abs(next - y) < 2.5, `a turn that fails at once: ${y} to ${next}`); y = next }
})

test('a breath begins and ends without a jump, over any pose', () => {
  for (const state of ['cold', 'work', 'done', 'wait']) for (const s of [0, 1.3]) {
    const pose = act(state, 7), one = breathed(pose, s, true, true)
    assert.equal(coal({ ...one, lit: 0 }).replace(/hc\d+/g, ''), coal({ ...pose, y: one.y, squash: one.squash, lid: one.lid, lit: 0 }).replace(/hc\d+/g, ''), `${state} at ${s}: no glow is left`)
    assert.ok(Math.abs((one.y ?? 0) - (pose.y ?? 0)) < 0.2 && Math.abs((one.heat ?? 0) - (pose.heat ?? 0)) < 0.02, `${state} at ${s}`)
  }
})

test('the glow of a breath climbs his crack from the foot, and only the crack', () => {
  // How far up the gradient of the crack ends, by the breath's second.
  const top = (s, deep) => { const all = [...coal(breathed(act('cold', 3), s, deep, true)).matchAll(/id="hc\d+v0"[^>]* y2="([-\d.]+)"/g)]; return all.length ? +all[0][1] : 88 }
  const climb = [0.14, 0.2, 0.28, 0.36, 0.46].map(s => top(s, true))
  climb.forEach((y, i) => assert.ok(i === 0 || y < climb[i - 1], `${climb}`))
  assert.ok(climb.at(-1) < -20, 'past the top of the crack after a long break')
  assert.ok(top(0.6, false) > 15 && top(0.6, false) < 30, `on a usual message it stops on the way: ${top(0.6, false)}`)
  assert.equal(breathed(act('cold', 3), 0.6, true, true).heat, 0, 'his surface stays cold')
  for (const [state, t] of [['cold', 3], ['work', 15], ['done', 20], ['wait', 8]]) {
    const drawn = coal(breathed(act(state, t), 0.6, true, true)), [, r, g, b] = /id="hc\d+v0".*?offset="0.5" stop-color="#(..)(..)(..)"/.exec(drawn).map(v => parseInt(v, 16))
    assert.ok(state === 'done' ? b > r + 60 : r > b + 60, `${state}: in the colour his crack has, ${[r, g, b]}`)
    assert.equal(drawn.match(/mix-blend-mode:lighten/g).length, 4, 'and it never darkens a hot one')
    const ids = [...drawn.matchAll(/ id="([^"]+)"/g)].map(one => one[1])
    assert.equal(new Set(ids).size, ids.length)
  }
})
