// Spec 0013 rows 7, 9 and 10: the working animation follows what the turn is doing, in four groups.
// The client entry watches the transcript and writes the group to html[data-hui-work], holding each
// one at least a second; styles.css draws the group's animation as a mask on the places that showed
// the working dots, and the one before it (html[data-hui-work-was]) shrinking out for 0.2 s.
import { HOSE, MARK } from './brand-art.js'

const GROUPS = {
  thinking: 'think', plan: 'think',
  read: 'look', readImage: 'look', search: 'look', webSearch: 'look', webFetch: 'look',
  subagents: 'delegate',
  questions: 'wait',
}

/** The group of a dsh process activity (row 9): write, edit, commands, code, tools and any newer kind are Do. */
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

/**
 * The group the transcript shows now: the last running tool group's, else Think while a turn runs.
 * A waiting question is none: its group keeps the amber dot (row 9).
 */
// ponytail: one group for the page, from the last running group header in document order; per
// conversation if two transcripts ever run side by side.
function current() {
  const live = document.querySelectorAll('button[data-process-activity] [data-shimmer]')
  if (live.length) {
    const group = groupOf(live[live.length - 1].closest('[data-process-activity]').dataset.processActivity)
    return group === 'wait' ? undefined : group
  }
  return document.querySelector('[data-chat-running]:not([data-holding])') ? 'think' : undefined
}

/** What one conversation shows: a running step group or turn, and the card below its transcript. */
function conversation(scroll) {
  // In the transcript from 480px up, in the input field's place on a phone (spec 0029 row 9).
  const place = scroll.querySelector(':scope > [data-hui-takeover] > * > *')?.closest('[data-hui-takeover]')
    ?? scroll.querySelector('[data-composer-seat] :is([data-question-key], [data-plan-review-key])')?.closest('[data-composer-seat]')
  const card = !place ? undefined
    : place.querySelector('[data-plan-review-key]') ? 'plan'
      : place.querySelector('[data-hui-review]') ? 'answer' : 'question'
  const running = scroll.querySelector('button[data-process-activity] [data-shimmer]') ? 'group'
    : scroll.querySelector('[data-chat-running]:not([data-holding])') ? 'turn' : undefined
  return { huiRunning: running, huiCard: card }
}

/**
 * Keep the page's state on attributes until disposed, so the stylesheet reads it there instead of
 * searching the transcript with :has() on every restyle (spec 0022 row 3): on <html> the working group
 * (data-hui-work, data-hui-work-was); on each conversation, since a subagent's can stand beside the main
 * one, data-hui-running (group, turn) and data-hui-card (question, plan, or answer: one reopened to look at).
 */
export function watchWork(root = document.documentElement) {
  let frame = 0, wasTimer
  const set = holder((group, was) => {
    if (group === undefined) delete root.dataset.huiWork
    else root.dataset.huiWork = group
    if (was === undefined) delete root.dataset.huiWorkWas
    else root.dataset.huiWorkWas = was
    // Once it has shrunk out, the old group goes, so a row mounted later does not replay its exit.
    clearTimeout(wasTimer)
    wasTimer = setTimeout(() => delete root.dataset.huiWorkWas, 250)
  })
  const mark = (element, state) => {
    for (const [name, value] of Object.entries(state)) {
      if (element.dataset[name] === value) continue
      if (value === undefined) delete element.dataset[name]
      else element.dataset[name] = value
    }
  }
  const conversations = () => document.querySelectorAll('[data-conversation-scroll]')
  const update = () => {
    set(current())
    for (const scroll of conversations()) mark(scroll, conversation(scroll))
  }
  // The first change of a frame is applied before that frame paints; the rest of it, once, in the next.
  const observer = new MutationObserver(() => {
    if (frame) return
    update()
    frame = requestAnimationFrame(() => { frame = 0; update() })
  })
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-process-activity', 'data-shimmer', 'data-holding', 'data-hui-review'] })
  update()
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    clearTimeout(wasTimer)
    delete root.dataset.huiWork
    delete root.dataset.huiWorkWas
    for (const scroll of conversations()) mark(scroll, { huiRunning: undefined, huiCard: undefined })
  }
}

// The four animations (canvas page '0013 · P1 Hookah identity', board S13P1Working), drawn on a 16-unit
// grid inside a 20-unit box so a puff can leave its slot. Used as masks, so the ink is black.
const SPIRAL = 'M' + Array.from({ length: 51 }, (_, k) => {
  const a = k * 0.25, r = 0.6 + 0.43 * a
  return `${(8 + r * Math.cos(a)).toFixed(2)} ${(8 + r * Math.sin(a)).toFixed(2)}`
}).join(' L')
// size: the box, in px, that makes a group look about 15px tall beside text (spec 0025 row 3).
const ART = {
  // B3 Swirl: a curl of smoke spinning out from the centre, and the next one half a cycle behind it.
  think: {
    size: 32,
    body: `<g class="s">${[0, -0.7].map(d => `<path style="animation-delay:${d}s" d="${SPIRAL}" pathLength="100" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round"/>`).join('')}</g>`,
    style: '.s{transform-box:view-box;transform-origin:8px 8px;animation:spin 1.4s linear infinite}'
      + '.s path{stroke-dasharray:28 72;animation:curl 1.4s ease-in-out infinite}'
      + '@keyframes spin{to{transform:rotate(360deg)}}'
      + '@keyframes curl{0%{stroke-dashoffset:28;opacity:0}20%{opacity:1}75%{opacity:1}100%{stroke-dashoffset:-72;opacity:0}}',
    still: '.s,.s path{animation-delay:-.7s!important}',
  },
  // B2 Smoke rings: rings rise from the bottom and widen to the box's edges.
  look: {
    size: 30,
    body: [0, -0.5, -1].map(d => `<ellipse style="animation-delay:${d}s" cx="8" cy="13" rx="2.3" ry="1" fill="none" stroke="#000" stroke-width="1.3"/>`).join(''),
    style: 'ellipse{animation:ring 1.5s ease-out infinite}'
      + '@keyframes ring{0%{cy:13.5px;rx:1.2px;ry:.5px;opacity:0}15%{opacity:1}100%{cy:2.6px;rx:6.6px;ry:2.5px;opacity:0}}',
    still: '',
  },
  // B1 Bubbles: four bubbles rise, swaying, and pop at the top.
  do: {
    size: 25,
    body: [[5, 0], [10.5, -0.4], [7.6, -0.8], [12, -1.2]].map(([x, d]) => `<circle style="animation-delay:${d}s" cx="${x}" cy="14" r="1.6" fill="none" stroke="#000" stroke-width=".95"/>`).join(''),
    style: 'circle{animation:bub 1.6s cubic-bezier(.4,0,.7,1) infinite}'
      + '@keyframes bub{0%{transform:translate(0,0) scale(.45);opacity:0}12%{opacity:1}35%{transform:translate(1px,-4px) scale(.8)}65%{transform:translate(-1px,-8.5px) scale(1)}86%{transform:translate(0,-11.2px) scale(1.1);opacity:1}100%{transform:translate(0,-12px) scale(1.7);opacity:0}}',
    still: '',
  },
  // B5 Hop: the hookah mark hops, squashing and stretching, and puffs a ring at each hop.
  delegate: {
    size: 21,
    body: `<g class="h"><g transform="matrix(.6667 0 0 .6667 -1.0667 0)"><path d="${MARK}"/><path d="${HOSE}" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/></g></g>`
      + '<ellipse class="p" cx="8.4" cy=".6" rx="1.6" ry=".7" fill="none" stroke="#000" stroke-width="1"/>',
    style: '.h{transform-origin:50% 100%;animation:hop .9s cubic-bezier(.3,0,.4,1) infinite}'
      + '@keyframes hop{0%,100%{transform:translateY(0) scale(1,1)}22%{transform:translateY(0) scale(1.1,.86)}50%{transform:translateY(-2px) scale(.94,1.08)}75%{transform:translateY(0) scale(1.02,.98)}}'
      + '.p{animation:pop .9s ease-out infinite}'
      + '@keyframes pop{0%,40%{transform:translateY(1px) scale(.4);opacity:0}55%{opacity:1}100%{transform:translateY(-3.5px) scale(1.5);opacity:0}}',
    still: '',
  },
}

/** One group's animation as an SVG document; `still` freezes it on one frame (an SVG mask ignores Reduce Motion). */
export function svg(group, still = false) {
  const { body, style, still: pose } = ART[group]
  const freeze = still ? `*{animation-play-state:paused!important}${pose}` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 20 20"><style>circle,.h,.p{transform-box:fill-box;transform-origin:center}${style}${freeze}</style>${body}</svg>`
}

const url = text => `url("data:image/svg+xml,${encodeURIComponent(text)}")`
const each = f => Object.keys(ART).map(f).join('\n')

/**
 * The masks as custom properties and, per group, which mask and which entry and exit keyframes apply.
 * Each group has its own keyframe names, so a change of group restarts the 0.2 s swap.
 */
export const workCss = `html[data-hookah-ui] {
${each(g => `  --hui-mask-${g}: ${url(svg(g))};`)}
}
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] {
${each(g => `    --hui-mask-${g}: ${url(svg(g, true))};`)}
  }
}
html[data-hookah-ui] {
  --hui-work-mask: var(--hui-mask-think);
  --hui-work-size: ${ART.think.size}px;
  --hui-work-in: hookah-ui-in-think;
}
${each(g => `html[data-hookah-ui][data-hui-work="${g}"] {
  --hui-work-mask: var(--hui-mask-${g});
  --hui-work-size: ${ART[g].size}px;
  --hui-work-in: hookah-ui-in-${g};
}
html[data-hookah-ui][data-hui-work-was="${g}"] {
  --hui-was-mask: var(--hui-mask-${g});
  --hui-was-size: ${ART[g].size}px;
  --hui-work-out: hookah-ui-out-${g};
}
@keyframes hookah-ui-in-${g} { from { opacity: 0; scale: 0.55 } }
@keyframes hookah-ui-out-${g} { from { opacity: 1 } to { opacity: 0; scale: 0.55 } }`)}
`
