// Spec 0036 row 11: the page's first frame, before any of dsh's scripts. The server half puts it into the page; it lifts
// once the interface stands under it, or as soon as dsh has something to say.
import { KEY, WIDTHS, place } from './place.js'

const LIMIT = 700 // The interface is there, but its field is not where it was: do not wait for it any longer.
const JUMP = 250 // Without a sure place: as long as dsh shows its start screen before the last session, and a little more.
const END = 20_000 // Nothing came. What is under the frame says more than the frame.
const splash = document.getElementById('hookah-ui-splash')

function lift(softly) {
  if (!softly) return splash.remove()
  splash.dataset.lifted = ''
  setTimeout(() => splash.remove(), 200)
}

/** Lift when the input field has come to its place: dsh shows its start screen for a moment before the last session. */
function settle({ sure, input: [x, y, w] }) {
  const since = performance.now()
  const look = () => {
    const card = sure ? document.querySelector('[data-composer-card]')?.getBoundingClientRect() : undefined
    const there = card && Math.abs(card.x - x) < 3 && Math.abs(card.y - y) < 3 && Math.abs(card.width - w) < 3
    if (there || performance.now() - since > (sure ? LIMIT : JUMP)) lift(true)
    else requestAnimationFrame(look)
  }
  look()
}

function watch(frame) {
  let started = false
  const observer = new MutationObserver(() => {
    const root = document.getElementById('root'), boot = root?.querySelector(':scope > [data-dsh-boot]')
    if (boot?.querySelector('[data-dsh-boot-spinner]')) { started = true; return }
    // Not there yet. Emptied after the start, the interface failed to draw.
    if (!root?.firstElementChild && !started) return
    observer.disconnect()
    clearTimeout(end)
    // dsh's own start screen is under this one, and takes its ring away to say what failed.
    if (boot || !root?.firstElementChild) lift(); else settle(frame)
  })
  const end = setTimeout(() => { observer.disconnect(); lift(true) }, END)
  observer.observe(document.documentElement, { childList: true, subtree: true })
}

const read = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return undefined } }

if (splash) {
  try {
    // dsh's desktop app adds to its page once its own start screen shows: too late for a first frame.
    if (document.querySelector('[data-dsh-boot]')) throw 0
    const frame = place(read(KEY), read(WIDTHS), innerWidth, innerHeight), [x, y, w, h] = frame.input
    const set = (name, box) => Object.assign(splash.querySelector(`[data-part="${name}"]`).style, Object.fromEntries(Object.entries(box).map(([k, v]) => [k, `${v}px`])))
    set('side', { width: frame.side })
    set('input', { left: x, top: y, width: w, height: h, borderRadius: frame.round })
    // Under the field, or over it when it stands at the end of the window.
    set('words', { left: x, width: w, top: innerHeight - y - h < 100 ? y - 40 : y + h + 22 })
    if (frame.mark) set('mark', { left: frame.mark[0], top: frame.mark[1] })
    else splash.querySelector('[data-part="mark"]').remove()
    if (!frame.name) splash.querySelector('[data-part="name"]')?.remove()
    splash.dataset.placed = ''
    watch(frame)
  } catch { splash.remove() }
}
