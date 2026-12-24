// Spec 0029 row 6: on a phone every menu, the session card and the session panel are sheets from the bottom
// (styles.css). What takes the taps beside one is the sheet's own pseudo-element, so to dsh's listeners such a tap is
// inside. This hands it on as the press outside that they close on; a drag down from the grip does the same.
const SHEET = '[data-menu-material], [data-hui-sheet]'
const GRIP = 28 // px from the sheet's top
const PULL = 60 // px down that close it

/** The sheet around `target`; what the input field suggests is a menu too, but no sheet. */
function sheetOf(target) {
  const sheet = target?.closest?.(SHEET)
  return sheet && !sheet.closest('[data-composer-overlay]') ? sheet : null
}

/** Whether the page runs as an app on an iPhone whose screen has no home button beside it: these are all taller than 2:1. */
export const onGlass = (nav = globalThis.navigator, size = globalThis.screen) => nav?.standalone === true
  && Math.max(size.width, size.height) > 2 * Math.min(size.width, size.height)

export function watchSheets(doc = document) {
  const phone = () => matchMedia('(width < 480px)').matches
  const top = sheet => sheet.getBoundingClientRect().top
  // A menu opened from the panel or the card closes alone: the press lands on the sheet under it.
  const close = sheet => {
    const under = [...doc.querySelectorAll('[data-hui-sheet]')].find(other => other !== sheet) ?? doc.body
    under.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
  }
  // A mouse in a narrow window. On click, not on press: with the sheet gone first, the click would land under it.
  const click = event => {
    const sheet = sheetOf(event.target)
    if (sheet !== event.target || !phone() || event.clientY >= top(sheet)) return
    event.stopPropagation()
    close(sheet)
  }
  // Fingers, on their own events: iOS sends no click for a tap on something without a click handler.
  let touch
  const back = sheet => { sheet.style.removeProperty('translate') }
  const start = event => {
    if (touch) back(touch.sheet)
    touch = undefined
    const sheet = event.touches.length === 1 ? sheetOf(event.target) : null
    if (!sheet || !phone()) return
    const from = event.touches[0].clientY
    const down = from - top(sheet)
    if (down <= GRIP) touch = { sheet, from, by: 0, beside: down < 0 }
  }
  const move = event => {
    if (!touch) return
    touch.by = event.touches[0].clientY - touch.from
    if (!touch.beside) touch.sheet.style.setProperty('translate', `0 ${Math.max(0, touch.by)}px`)
  }
  const end = event => {
    if (!touch) return
    const { sheet, by, beside } = touch
    touch = undefined
    if (event.type === 'touchend' && (beside ? Math.abs(by) < 10 : by >= PULL)) {
      if (event.cancelable) event.preventDefault() // no click after it, on what is under the sheet
      close(sheet)
      // It leaves from where the finger left it; one that stays open goes back.
      setTimeout(back, 400, sheet)
    } else back(sheet)
  }
  // Where the browser can (Chrome and Firefox on Android), the page gives way to the on-screen keyboard, so the row
  // under the input field and a question's buttons stand above it.
  const meta = doc.querySelector('meta[name="viewport"]')
  const content = meta?.getAttribute('content')
  if (content && !content.includes('interactive-widget')) meta.setAttribute('content', `${content}, interactive-widget=resizes-content`)
  // Elsewhere (iOS) it lies over the page; a sheet stands on it.
  const root = doc.documentElement
  const view = globalThis.visualViewport
  // Its height is told to the sheets alone: on the root it is inherited, and WebKit takes half a second to restyle a
  // page with a long chat (spec 0042 row 34).
  let covered = 0
  const lift = (node) => {
    for (const sheet of [node, ...node.querySelectorAll?.(SHEET) ?? []]) if (sheetOf(sheet) === sheet) sheet.style.setProperty('--hui-keyboard', `${covered}px`)
  }
  // One that opens while it is up.
  const later = new MutationObserver((changes) => { for (const { addedNodes } of changes) for (const node of addedNodes) lift(node) })
  const keyboard = () => {
    const height = view.scale === 1 ? Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) : 0
    // Open, also once the page has moved up by its height.
    const open = view.scale === 1 && innerHeight - view.height > 100
    root.toggleAttribute('data-hui-keyboard', open)
    if (height !== covered) { covered = height; lift(doc.body) }
    if (open || covered) later.observe(doc.body, { childList: true, subtree: true }); else later.disconnect()
  }
  // Spec 0042 row 31: opened from the home screen of an iPhone without a home button, the page goes down to the glass,
  // into the round corners and under the home indicator. iOS tells a page like dsh's nothing of it: its safe area is 0.
  root.toggleAttribute('data-hui-glass', onGlass())
  const on = [['click', click, true], ['touchstart', start, { passive: true }], ['touchmove', move, { passive: true }],
    ['touchend', end, { passive: false }], ['touchcancel', end, { passive: true }]]
  for (const args of on) doc.addEventListener(...args)
  view?.addEventListener('resize', keyboard)
  return () => {
    for (const args of on) doc.removeEventListener(...args)
    view?.removeEventListener('resize', keyboard)
    later.disconnect()
    for (const sheet of doc.querySelectorAll(SHEET)) sheet.style.removeProperty('--hui-keyboard')
    for (const name of ['data-hui-keyboard', 'data-hui-glass']) root.removeAttribute(name)
    if (content) meta.setAttribute('content', content)
  }
}
