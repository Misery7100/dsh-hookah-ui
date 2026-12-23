// Spec 0036 row 11: leaves the frame the window has now for the page's next first paint (src/splash), each time the page
// is hidden; the tab hidden last counts.
import { KEY } from '../splash/place.js'

const shown = selector => [...document.querySelectorAll(selector)].map(e => [e, e.getBoundingClientRect()]).find(([, r]) => r.width > 0 && r.right > 0)

/** @returns {import('../splash/place.js').Frame | undefined} nothing while no input field shows, as on the Plugins page. */
export function frameNow() {
  const [card, box] = shown('[data-composer-card]') ?? []
  if (!card) return undefined
  // The box is drawn before the row of chips under it, as ::before.
  const field = getComputedStyle(card, '::before')
  const [side, wide] = shown('[data-slot="sidebar"] > *') ?? []
  const [, mark] = side && innerWidth >= 768 ? shown('[data-slot="sidebar"] [data-window-drag] svg') ?? [] : []
  return {
    w: innerWidth, h: innerHeight, side: side && innerWidth >= 768 ? Math.round(wide.right) : 0,
    ...mark && { mark: [mark.x, mark.y] },
    input: [box.x, box.y, box.width, box.height - (parseFloat(field.bottom) || 0)], round: parseFloat(field.borderTopLeftRadius) || 14,
  }
}

export function rememberFrame() {
  // A page that is left or reloaded is hidden first, too.
  const save = () => {
    const frame = document.visibilityState === 'hidden' ? frameNow() : undefined
    if (frame) try { localStorage.setItem(KEY, JSON.stringify(frame)) } catch {}
  }
  document.addEventListener('visibilitychange', save)
  return () => { document.removeEventListener('visibilitychange', save) }
}
