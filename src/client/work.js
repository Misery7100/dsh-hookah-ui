// Spec 0032 row 2, spec 0013 row 10 and spec 0049: the working sign follows what the turn is doing, in five groups.
// The client entry watches each transcript and writes its group to data-hui-work on it, holding each
// one at least two seconds; smoke.js draws it in the places that showed the working dots.
import { quench, smoke } from './smoke.js'

const GROUPS = {
  thinking: 'think', plan: 'think',
  read: 'look', readImage: 'look', search: 'look', webSearch: 'look', webFetch: 'look',
  write: 'write', edit: 'write',
  subagents: 'delegate',
  questions: 'wait',
}

/** The group of a dsh process activity: commands, code, tools and any newer kind are Do. */
export const groupOf = activity => GROUPS[activity] ?? 'do'

/**
 * Show each group for at least `hold` ms, then only the latest one asked for (row 10).
 * Leaving or entering idle (undefined) is not held.
 * @param {(group: string | undefined) => void} show
 * @returns {(group: string | undefined) => void}
 */
export function holder(show, hold = 1000, clock = { now: () => performance.now(), set: (fn, ms) => setTimeout(fn, ms), clear: id => clearTimeout(id) }) {
  let shown, at = -Infinity, wanted, timer
  const flush = () => {
    timer = undefined
    if (wanted === shown) return
    show(wanted)
    shown = wanted
    at = clock.now()
  }
  return group => {
    wanted = group
    if (group === undefined && timer !== undefined) { clock.clear(timer); timer = undefined }
    if (timer !== undefined || group === shown) return
    const left = at + hold - clock.now()
    if (shown === undefined || group === undefined || left <= 0) flush()
    else timer = clock.set(flush, left)
  }
}

// A running group: the chat copy marks it; the stock chat's words shimmer.
const LIVE_GROUP = 'button[data-process-activity]:is([data-hui-live], :has([data-shimmer]))'
const RUNNING_ROW = '[data-chat-running]:not([data-holding])'

// Spec 0036 row 2: this runs with every change of the page, and a transcript can hold thousands of rows. What runs is
// among its last ones, and the parts around it stay the same elements.
const flows = new WeakMap(), seats = new WeakMap()
function kept(cache, scroll, selector) {
  let element = cache.get(scroll)?.deref()
  if (!element?.isConnected) {
    element = scroll.querySelector(selector)
    // Held weakly: the scroll element outlives the sessions shown in it, and would keep the last one's rows.
    if (element) cache.set(scroll, new WeakRef(element)); else cache.delete(scroll)
  }
  return element
}
const TAIL = 24
const FLOW = '[data-slot="conversation.chat.flow"]'
/** The last match among the transcript's last rows. */
function last(scroll, selector) {
  let row = kept(flows, scroll, FLOW)?.lastElementChild
  for (let i = 0; row && i < TAIL; i++, row = row.previousElementSibling) {
    if (row.matches(selector)) return row
    const found = row.querySelectorAll(selector)
    if (found.length) return found[found.length - 1]
  }
}

/**
 * The group one conversation shows now: its last running tool group's, else its running row's: Write while the
 * reply is written, Think otherwise. None while something waits for the user: the group shows the amber sign
 * (spec 0032 row 6).
 * @param {ParentNode} scroll - the conversation's scroll element.
 * @param {string | undefined} card - what waits in it, from {@link waiting}.
 */
export function groupIn(scroll, card) {
  if (card && card !== 'answer') return undefined
  const live = last(scroll, LIVE_GROUP)
  if (live) {
    const group = groupOf(live.dataset.processActivity)
    return group === 'wait' ? undefined : group
  }
  const row = last(scroll, RUNNING_ROW)
  return !row ? undefined : row.dataset.huiPhase === 'writing' ? 'write' : 'think'
}

/** The card below a conversation's transcript: question, plan, approval, or answer (a question reopened to look at, or one the agent stopped waiting for). */
export function waiting(scroll) {
  // In the transcript from 480px up, in the input field's place on a phone (spec 0029 row 9).
  const over = [...scroll.children].find(child => child.hasAttribute('data-hui-takeover'))
  const seat = kept(seats, scroll, '[data-composer-seat]')
  const place = over?.querySelector(':scope > * > *') ? over
    : seat?.querySelector('[data-question-key], [data-plan-review-key], [data-approval-key]') ? seat : undefined
  return !place ? undefined
    : place.querySelector('[data-plan-review-key]') ? 'plan'
      : place.querySelector('[data-approval-key]') ? 'approval'
        : place.querySelector('[data-hui-review], [data-hui-continued]') ? 'answer' : 'question'
}

// Where the smoke stands: a running group's icon, but not of one that asks something, the running row, and the button
// back to the end.
const PLACES = 'button[data-process-activity][data-hui-live]:not([data-process-activity="questions"]) [data-step-process-icon], [data-chat-running] [data-hui-sign], [data-chat-running]:not([data-hui-phase]) > span:last-child'
/** The places in a transcript that show its sign now, all among its last rows. */
export function placesIn(scroll) {
  const flow = kept(flows, scroll, FLOW), found = []
  let row = flow?.lastElementChild
  for (let i = 0; row && i < TAIL; i++, row = row.previousElementSibling) found.push(...row.querySelectorAll(PLACES))
  // The button comes and goes beside one of the boxes around the transcript; looked for there, no row is searched.
  for (let box = flow; box && box !== scroll; box = box.parentElement) {
    const button = [...box.parentElement.children].find(one => one.hasAttribute('data-hui-bottom-slot'))?.firstElementChild
    if (button) { found.push(button); break }
  }
  return found
}

const runningIn = scroll => last(scroll, LIVE_GROUP) ? 'group' : last(scroll, RUNNING_ROW) ? 'turn' : undefined

/**
 * Keep each conversation's state on its own element until disposed, since a subagent's can stand beside the main
 * one, so the stylesheet reads it there instead of searching the transcript with :has() on every restyle (spec
 * 0022 row 3): the working group (data-hui-work), data-hui-running
 * (group, turn) and data-hui-card (what waits). Its flow says with data-hui-footed that it ends with a turn's footer.
 */
export function watchWork() {
  // An agent turns between thinking and reading every second or two; a puff takes one, a ring one and a half.
  const HOLD = 2000
  let frame = 0
  const mark = (element, state) => {
    for (const [name, value] of Object.entries(state)) {
      if (element.dataset[name] === value) continue
      if (value === undefined) delete element.dataset[name]
      else element.dataset[name] = value
    }
  }
  // By conversation: its own hold, and its own smoke.
  const signs = new Map()
  const signOf = scroll => {
    let sign = signs.get(scroll)
    if (!sign) {
      const drawn = smoke()
      sign = { drawn, hold: holder(group => { mark(scroll, { huiWork: group }); drawn.show(group, group && placesIn(scroll)) }, HOLD) }
      signs.set(scroll, sign)
    }
    return sign
  }
  const conversations = () => document.querySelectorAll('[data-conversation-scroll]')
  const update = () => {
    for (const [scroll, sign] of signs) if (!scroll.isConnected) { sign.hold(undefined); signs.delete(scroll) }
    for (const scroll of conversations()) {
      const card = waiting(scroll)
      mark(scroll, { huiRunning: runningIn(scroll), huiCard: card })
      const flow = kept(flows, scroll, FLOW), end = flow?.lastElementChild
      if (flow) mark(flow, { huiFooted: end?.matches('[data-chat-flow-kind="turn-tail"]') && end.querySelector('[data-clock]') ? '' : undefined })
      const sign = signOf(scroll), shown = scroll.dataset.huiWork
      sign.hold(groupIn(scroll, card))
      // A row can come or go while the group stays.
      if (shown !== undefined && scroll.dataset.huiWork === shown) sign.drawn.show(shown, placesIn(scroll))
    }
  }
  // The first change of a frame is applied before that frame paints; the rest of it, once, in the next.
  const observer = new MutationObserver(() => {
    if (frame) return
    update()
    frame = requestAnimationFrame(() => { frame = 0; update() })
  })
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-ds-dark-theme', 'data-process-activity', 'data-hui-live', 'data-hui-continued', 'data-shimmer', 'data-holding', 'data-hui-phase', 'data-hui-review'] })
  update()
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    for (const { hold } of signs.values()) hold(undefined)
    for (const scroll of conversations()) mark(scroll, { huiRunning: undefined, huiCard: undefined, huiWork: undefined })
    quench()
  }
}

// 5A Ripple, in amber: the user's turn (spec 0032 row 6). On a 16-unit grid that is also its box, 16px beside text. Used as
// a mask, so the ink is black.
const BODY = '<circle cx="8" cy="8" r="3.2"/><circle class="r" cx="8" cy="8" r="6.6" fill="none" stroke="#000" stroke-width="1.3"/>'
const STYLE = 'circle{transform-box:fill-box;transform-origin:center}.r{animation:r 2.6s ease-out infinite}'
  + '@keyframes r{0%,20%{transform:scale(.5);opacity:0}38%{opacity:.85}100%{transform:scale(1.08);opacity:0}}'
/** The sign as an SVG document; `still` freezes it on one frame (an SVG mask ignores Reduce Motion). */
export const ripple = still => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><style>${STYLE}${still ? '*{animation-play-state:paused!important}.r{animation-delay:-1.3s!important}' : ''}</style>${BODY}</svg>`

const mask = still => `--hui-mask-wait: url("data:image/svg+xml,${encodeURIComponent(ripple(still))}");`
export const workCss = `html[data-hookah-ui] { ${mask(false)} }
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] { ${mask(true)} }
}
`
