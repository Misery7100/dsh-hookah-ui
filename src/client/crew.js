// Spec 0048: the subagents of a session as small coals on the input field beside Mr. Coal, three at most and then a number.
import { stand } from './coal.js'

export const MOST = 3
/** Milliseconds: a finished one stays this long, a failed one's ash too; and how long the word on an end may take. */
const DONE = 5000, FAILED = 20000, UNSURE = 3000
/** When everything is stopped, the subagents' ends can come before the session's: none is to start burning by then. */
const HOLD = 600
/** How long the ash flies, how long one sinks behind the field, and how far apart they come. */
const FLICKED = 1000, SUNK = 500, APART = 600
/** A gap stays open this long after the last one left, so that nobody moves aside while another sinks; then it takes SHUT.
 * A failed one counts as about to leave for his last SOON. */
const QUIET = 1500, SHUT = 500, SOON = 2000

const live = state => state === 'wait' || state === 'work'

/**
 * Who has a seat. Who asks comes first, then who has just ended, then who sits there already.
 * @param {Map<string, string | undefined>} all - each subagent's state, from `crewOf`.
 * @param {string[]} here - those who sit, in the order they came.
 * @param {Set<string>} ended - those among them who have ended and stay for a moment.
 * @returns {{ seats: string[], more: number }} `more`: how many at work have none.
 */
export function seated(all, here, ended) {
  const at = [...all.keys()].filter(id => live(all.get(id))), waits = at.filter(id => all.get(id) === 'wait')
  const seats = [...new Set([...waits, ...here.filter(id => ended.has(id)), ...here.filter(id => at.includes(id)), ...at])].slice(0, MOST)
  return { seats: [...here.filter(id => seats.includes(id)), ...seats.filter(id => !here.includes(id))], more: at.filter(id => !seats.includes(id)).length }
}

/** The small ones in `box`. `place` puts one coal into its seat. */
export function crew(box, place = seat => stand(seat, () => seat, true)) {
  const here = new Map(), leaving = new Map(), unseen = new Set(), shutting = new Set(), number = document.createElement('span')
  // The places in the row, the first beside him: `id` of who sits there, none in a gap.
  let slots = [], quiet, all = new Map(), stopped = false, theme = 'dark'
  number.dataset.huiMore = ''
  box.append(number)
  const leave = (id, flick) => {
    const one = here.get(id)
    here.delete(id)
    clearTimeout(one.timer)
    clearTimeout(quiet)
    quiet = undefined
    one.slot.id = undefined
    one.slot.wait = flick ? FLICKED : SUNK
    const go = () => { leaving.delete(one); one.him.dispose(); one.seat.remove() }
    const sink = () => { one.seat.dataset.huiGone = ''; leaving.set(one, setTimeout(go, SUNK)) }
    // Without motion there is no flick, and the new coal would show.
    if (!flick || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { sink(); return }
    one.him.set('cold')
    // After the ash a new coal would come: he is taken away before, and only the seat closes.
    leaving.set(one, setTimeout(() => { one.him.dispose(); sink() }, FLICKED))
  }
  /** Closes the gaps in one move, once nobody is about to leave. */
  const settle = () => {
    if ([...here.values()].some(one => one.state === 'done' || one.soon)) { clearTimeout(quiet); quiet = undefined; return }
    if (quiet !== undefined || slots.every(slot => slot.id)) return
    quiet = setTimeout(() => {
      quiet = undefined
      for (const { id, el } of slots) {
        if (id) continue
        el.dataset.huiShut = ''
        const timer = setTimeout(() => { shutting.delete(timer); el.remove() }, SHUT)
        shutting.add(timer)
      }
      slots = slots.filter(slot => slot.id)
    }, QUIET)
  }
  const later = (one, fn, ms) => { clearTimeout(one.timer); one.timer = setTimeout(fn, ms) }
  const tell = (one, state) => { one.told = true; one.him.set(state) }
  const end = (id, one, state) => {
    one.state = state
    const go = () => { leave(id, state === 'fail'); update() }
    if (state === 'done') { tell(one, state); later(one, go, DONE); return }
    // Only a coal that has been seen can fall apart; the first picture of a failure is its heap.
    if (!one.told) tell(one, 'work')
    later(one, () => {
      tell(one, state)
      later(one, () => { one.soon = true; settle(); later(one, go, SOON) }, FAILED - SOON)
    }, HOLD)
  }
  const update = () => {
    for (const [id, one] of [...here]) {
      const state = all.get(id)
      if (live(state)) {
        if (state !== one.state || one.unsure) { clearTimeout(one.timer); one.unsure = one.guessed = one.soon = false; one.state = state; tell(one, state) }
      } else if (stopped || !all.has(id)) leave(id)
      else if (live(one.state)) {
        if (state) { one.unsure = false; end(id, one, state) } else if (!one.unsure) { one.unsure = true; later(one, () => { one.guessed = true; end(id, one, 'done') }, UNSURE) }
      } else if (one.guessed && state === 'fail') { one.guessed = false; end(id, one, state) }
    }
    // One that fails behind the number gets a seat for it, at the latest when one is free.
    const failed = [...unseen].filter(id => all.get(id) === 'fail' && !stopped)
    const { seats, more } = seated(all, [...here.keys(), ...failed], new Set([...[...here.keys()].filter(id => !live(all.get(id))), ...failed]))
    for (const id of [...here.keys()]) if (!seats.includes(id)) leave(id)
    for (const id of seats) {
      if (here.has(id)) continue
      const seat = document.createElement('div'), state = all.get(id)
      // The next one comes up in a gap, so that nobody has to move.
      let slot = slots.find(one => !one.id)
      if (!slot) {
        slot = { el: document.createElement('div'), wait: 0 }
        slot.el.dataset.huiSlot = ''
        number.before(slot.el)
        slots.push(slot)
      }
      slot.id = id
      seat.dataset.huiKid = ''
      slot.el.append(seat)
      const him = place(seat)
      him.theme(theme)
      // One after the other, so that they do not glow in step.
      const one = { seat, slot, him, state }
      if (live(state)) later(one, () => { tell(one, state) }, Math.max(slot.wait, here.size * APART)); else later(one, () => { end(id, one, state) }, slot.wait)
      here.set(id, one)
    }
    for (const [id, state] of all) if (live(state) && !here.has(id)) unseen.add(id); else if (here.has(id) || state === 'done' || stopped) unseen.delete(id)
    number.textContent = more ? `+${more}` : ''
    settle()
  }
  return {
    /** @param {boolean} over - the session itself was stopped, or what ended in it is seen: nobody stays for his end. */
    set(next, over) { all = next; stopped = over; update() },
    theme(name) { theme = name; for (const { him } of [...here.values(), ...leaving.keys()]) him.theme(name) },
    dispose() {
      for (const timer of [quiet, ...shutting, ...leaving.values()]) clearTimeout(timer)
      for (const { him, timer } of [...here.values(), ...leaving.keys()]) { clearTimeout(timer); him.dispose() }
      box.replaceChildren()
      here.clear()
      leaving.clear()
    },
  }
}
