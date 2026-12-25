// Spec 0013 rows 1-6: the hookah in place of the whale. The sidebar's mark and name, and the home
// screen's frame layer, which keeps the pixel whale's behaviour: a canvas behind the blank home, and a
// click on blank space (not a control, not a text selection) plays the art.
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { BADGE_LETTERS, BADGE_RECT, BADGE_SHIFT, LETTERS, MARK, MARK_BOX } from './brand-art.js'
import { attachPixelHookah } from './pixel-hookah.js'

/** Drawing A1 (row 3) with spec 0030's hose, `size` px square, in currentColor. */
export function HookahMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox={MARK_BOX} fill="none" aria-hidden="true">
      <path d={MARK} fill="currentColor" />
    </svg>
  )
}

/**
 * 'hookah' and dsh's HARNESS badge (row 2), on BrandWordmark's metrics: 24 units tall.
 * dsh draws the name only while the sidebar is open, so it also says so to the stylesheet:
 * html[data-hui-side] (spec 0022 row 3), set before the browser paints.
 */
export function HookahName({ size = 24 }) {
  useLayoutEffect(() => {
    document.documentElement.dataset.huiSide = ''
    return () => { delete document.documentElement.dataset.huiSide }
  }, [])
  return (
    <svg width={(size * 132) / 24} height={size} viewBox="26 0 132 24" fill="none" aria-hidden="true">
      <path d={LETTERS} fill="currentColor" />
      <g transform={`translate(${BADGE_SHIFT} 0)`}>
        <rect {...BADGE_RECT} fill="currentColor" />
        <g clipPath="url(#hookah-ui-badge-clip)">
          {BADGE_LETTERS.map(d => <path key={d} d={d} fill="var(--dsw-alias-label-primary-inverted)" />)}
        </g>
        <defs>
          <clipPath id="hookah-ui-badge-clip">
            <rect width="46" height="14" transform="translate(132.348 5.5)" />
          </clipPath>
        </defs>
      </g>
    </svg>
  )
}

/** Run `work` once the browser has nothing to do, at the latest in half a second; the returned function calls it off. */
function whenIdle(work) {
  if (typeof requestIdleCallback !== 'function') { const timer = setTimeout(work, 200); return () => { clearTimeout(timer) } }
  const id = requestIdleCallback(work, { timeout: 500 })
  return () => { cancelIdleCallback(id) }
}

const CONTROLS = 'button, a, input, textarea, select, label, [contenteditable], [role="button"], [role="dialog"], [role="menu"], [role="listbox"], [data-composer-card], [data-hui-lists]'

function isBlankClick(event) {
  const target = event.target
  const frame = event.currentTarget
  const selection = window.getSelection()
  return event.button === 0
    && frame.contains(target)
    && target.closest(CONTROLS) === null
    && !(selection !== null && !selection.isCollapsed && frame.contains(selection.anchorNode))
}

/** The conversation.hero.frame layer (rows 5, 6); the canvas only on the blank home. */
export function PixelHookah({ hero, useTheme, children }) {
  const art = useRef(undefined)
  const palette = useTheme(theme => theme.active)
  const waiting = useRef(undefined)
  const canvasRef = useCallback(canvas => {
    waiting.current?.()
    art.current?.dispose()
    waiting.current = art.current = undefined
    // Behind everything else, so after everything else (spec 0036 row 4).
    if (canvas !== null) waiting.current = whenIdle(() => { art.current = attachPixelHookah(canvas) })
  }, [])
  useEffect(() => { art.current?.redraw() }, [palette])
  const onClick = event => {
    if (art.current !== undefined && isBlankClick(event)) art.current.play()
  }
  return (
    <div data-hookah-ui-hero="" onClick={onClick}>
      {hero && <canvas ref={canvasRef} data-hookah-ui-hero-art="" aria-hidden="true" />}
      {children}
    </div>
  )
}
