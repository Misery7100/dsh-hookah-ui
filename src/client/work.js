// Spec 0032 rows 1-2 and spec 0013 row 10: the working animation follows what the turn is doing, in five groups.
// The client entry watches each transcript and writes its group to data-hui-work on it, holding each
// one at least a second; styles.css draws the group's animation as a mask on the places that showed
// the working dots, and the one before it (data-hui-work-was) shrinking out for 0.2 s.
import { MARK } from './brand-art.js'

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
 * @param {(group: string | undefined, was: string | undefined) => void} show
 * @returns {(group: string | undefined) => void}
 */
export function holder(show, hold = 1000, clock = { now: () => performance.now(), set: (fn, ms) => setTimeout(fn, ms), clear: id => clearTimeout(id) }) {
  let shown, at = -Infinity, wanted, timer
  const flush = () => {
    timer = undefined
    if (wanted === shown) return
    show(wanted, shown)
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

const runningIn = scroll => last(scroll, LIVE_GROUP) ? 'group' : last(scroll, RUNNING_ROW) ? 'turn' : undefined

/**
 * Keep each conversation's state on its own element until disposed, since a subagent's can stand beside the main
 * one, so the stylesheet reads it there instead of searching the transcript with :has() on every restyle (spec
 * 0022 row 3): the working group (data-hui-work, and data-hui-work-was for the one before), data-hui-running
 * (group, turn) and data-hui-card (what waits). Its flow says with data-hui-footed that it ends with a turn's footer.
 */
export function watchWork() {
  let frame = 0
  const mark = (element, state) => {
    for (const [name, value] of Object.entries(state)) {
      if (element.dataset[name] === value) continue
      if (value === undefined) delete element.dataset[name]
      else element.dataset[name] = value
    }
  }
  const holders = new WeakMap() // conversation -> its own second of hold
  const holderOf = scroll => {
    let set = holders.get(scroll)
    if (!set) {
      let wasTimer
      set = holder((group, was) => {
        mark(scroll, { huiWork: group, huiWorkWas: was })
        // Once it has shrunk out, the old group goes, so a row mounted later does not replay its exit.
        clearTimeout(wasTimer)
        wasTimer = setTimeout(() => mark(scroll, { huiWorkWas: undefined }), 250)
      })
      holders.set(scroll, set)
    }
    return set
  }
  const conversations = () => document.querySelectorAll('[data-conversation-scroll]')
  const update = () => {
    for (const scroll of conversations()) {
      const card = waiting(scroll)
      mark(scroll, { huiRunning: runningIn(scroll), huiCard: card })
      const flow = kept(flows, scroll, FLOW), end = flow?.lastElementChild
      if (flow) mark(flow, { huiFooted: end?.matches('[data-chat-flow-kind="turn-tail"]') && end.querySelector('[data-clock]') ? '' : undefined })
      holderOf(scroll)(groupIn(scroll, card))
    }
  }
  // The first change of a frame is applied before that frame paints; the rest of it, once, in the next.
  const observer = new MutationObserver(() => {
    if (frame) return
    update()
    frame = requestAnimationFrame(() => { frame = 0; update() })
  })
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-process-activity', 'data-hui-live', 'data-hui-continued', 'data-shimmer', 'data-holding', 'data-hui-phase', 'data-hui-review'] })
  update()
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    for (const scroll of conversations()) {
      holders.get(scroll)?.(undefined)
      mark(scroll, { huiRunning: undefined, huiCard: undefined, huiWork: undefined, huiWorkWas: undefined })
    }
  }
}

// The drawings (canvas page '0032 · P1 Working animations'), on a 16-unit grid that is also their box, 16px beside
// text. Used as masks, so the ink is black. `still` is the frame shown under Reduce Motion where the first is empty.
const WAVE = 'M1.2 9.6C3 5.2 4.6 5.2 5.6 8.4S8 12.6 9.6 8.6S12.8 5.6 14.8 8'
const ART = {
  // 1A Ember: a coal and its halo, glowing in place.
  think: {
    body: '<circle class="h" cx="8" cy="8" r="6"/><circle class="e" cx="8" cy="8" r="3.4"/>',
    style: '.e{animation:e 2.6s ease-in-out infinite}.h{animation:h 2.6s ease-in-out infinite}'
      + '@keyframes e{0%,100%{transform:scale(.8);opacity:.6}50%{transform:scale(1.05);opacity:1}}'
      + '@keyframes h{0%,100%{transform:scale(.66);opacity:.08}50%{transform:scale(1.15);opacity:.24}}',
    still: '*{animation-delay:-1.3s!important}',
  },
  // Smoke rings: they rise and widen to the box's edges.
  look: {
    body: [0, -0.8, -1.6].map(d => `<ellipse style="animation-delay:${d}s" cx="8" cy="13.4" rx="2" ry="1" fill="none" stroke="#000" stroke-width="1.3"/>`).join(''),
    style: 'ellipse{animation:ring 2.4s ease-out infinite}'
      + '@keyframes ring{0%{cy:14px;rx:1.2px;ry:.5px;opacity:0}15%{opacity:1}100%{cy:2.6px;rx:7px;ry:2.3px;opacity:0}}',
    still: '',
  },
  // A wave that writes itself and leaves the way it came.
  write: {
    body: `<path pathLength="100" d="${WAVE}" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/>`,
    style: 'path{stroke-dasharray:100 100;animation:wr 2.4s cubic-bezier(.45,0,.4,1) infinite}'
      + '@keyframes wr{0%{stroke-dashoffset:100}55%,70%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:-100;opacity:.7}}',
    still: '*{animation-delay:-1.5s!important}',
  },
  // Bubbles: three rise, swaying, and pop at the top.
  do: {
    body: [[4.6, 0], [11, -0.8], [7.8, -1.6]].map(([x, d]) => `<circle style="animation-delay:${d}s" cx="${x}" cy="14" r="1.7" fill="none" stroke="#000" stroke-width="1.1"/>`).join(''),
    style: 'circle{animation:bub 2.4s cubic-bezier(.4,0,.7,1) infinite}'
      + '@keyframes bub{0%{transform:translate(0,0) scale(.45);opacity:0}12%{opacity:1}35%{transform:translate(.8px,-3.6px) scale(.8)}65%{transform:translate(-.8px,-8px) scale(1)}88%{transform:translate(0,-11px) scale(1.1);opacity:1}100%{transform:translate(0,-11.8px) scale(1.5);opacity:0}}',
    still: '',
  },
  // Hop: the hookah mark hops once and rests.
  delegate: {
    body: `<g class="m"><path transform="translate(1.4 1.4) scale(.6)" d="${MARK}"/></g>`,
    style: '.m{transform-origin:50% 100%;animation:hop 1.5s cubic-bezier(.3,0,.4,1) infinite}'
      + '@keyframes hop{0%,55%,100%{transform:translateY(0) scale(1,1)}12%{transform:translateY(0) scale(1.08,.88)}28%{transform:translateY(-1.2px) scale(.95,1.05)}42%{transform:translateY(0) scale(1.02,.98)}}',
    still: '',
  },
  // 5A Ripple, in amber: the user's turn (row 6). No group: styles.css draws it where something waits.
  wait: {
    body: '<circle cx="8" cy="8" r="3.2"/><circle class="r" cx="8" cy="8" r="6.6" fill="none" stroke="#000" stroke-width="1.3"/>',
    style: '.r{animation:r 2.6s ease-out infinite}'
      + '@keyframes r{0%,20%{transform:scale(.5);opacity:0}38%{opacity:.85}100%{transform:scale(1.08);opacity:0}}',
    still: '.r{animation-delay:-1.3s!important}',
  },
}

/** One animation as an SVG document; `still` freezes it on one frame (an SVG mask ignores Reduce Motion). */
export function svg(name, still = false) {
  const { body, style, still: pose } = ART[name]
  const freeze = still ? `*{animation-play-state:paused!important}${pose}` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><style>circle,ellipse,.m{transform-box:fill-box;transform-origin:center}${style}${freeze}</style>${body}</svg>`
}

const url = text => `url("data:image/svg+xml,${encodeURIComponent(text)}")`
const masks = still => Object.keys(ART).map(name => `--hui-mask-${name}: ${url(svg(name, still))};`).join('\n')
const each = f => Object.keys(ART).filter(name => name !== 'wait').map(f).join('\n')

// Spec 0036 row 6: only what draws the animation gets the group's variables. On the conversation, every element in it
// would inherit them and be restyled with each change of group.
const SIGNS = ['[data-step-process-icon]', '[data-hui-sign]', '[data-chat-running]:not([data-hui-phase]) > span:last-child', '[data-hui-bottom]']
const signs = state => SIGNS.map(sign => `html[data-hookah-ui] ${state} ${sign}`).join(',\n')

/**
 * The masks as custom properties and, per group, which mask and which entry and exit keyframes apply.
 * Each group has its own keyframe names, so a change of group restarts the 0.2 s swap.
 */
export const workCss = `html[data-hookah-ui] {
${masks(false)}
}
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] {
${masks(true)}
  }
}
html[data-hookah-ui] {
  --hui-work-mask: var(--hui-mask-think);
  --hui-work-in: hookah-ui-in-think;
}
${each(g => `${signs(`[data-hui-work="${g}"]`)} {
  --hui-work-mask: var(--hui-mask-${g});
  --hui-work-in: hookah-ui-in-${g};
}
${signs(`[data-hui-work-was="${g}"]`)} {
  --hui-was-mask: var(--hui-mask-${g});
  --hui-work-out: hookah-ui-out-${g};
}
@keyframes hookah-ui-in-${g} { from { opacity: 0; scale: 0.55 } }
@keyframes hookah-ui-out-${g} { from { opacity: 1 } to { opacity: 0; scale: 0.55 } }`)}
`
