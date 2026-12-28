// Specs 0013 and 0048: Mr. Coal in place of the whale, as the sidebar's mark beside 'hookah' and on the start screen.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BADGE_LETTERS, BADGE_RECT, BADGE_SHIFT, COAL, COAL_BOX, LETTERS } from './brand-art.js'
import { POKE, stand } from './coal.js'
import { NEWS, ashFirst, brokeOf, coalOf, leftOf } from './desk.js'
import { useBroke, useHeld } from './held.js'

/** The logo (spec 0048 row 10), `size` px square, in currentColor. */
export function CoalMark({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox={COAL_BOX} fill="none" aria-hidden="true">
      <path d={COAL} fill="currentColor" />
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

/** The end after which he was last woken. It outlives a change of the workspace, for which dsh builds the start screen anew. */
let roused = -Infinity
/** The conversation.hero.frame layer: Mr. Coal on the start screen's input field (spec 0048 row 2). */
export function CoalFrame({ hero, useTheme, useSessions, useSessionStatus, useWorkspaces, useReady, children }) {
  const frame = useRef(null), him = useRef(undefined)
  const dark = useTheme(theme => theme.active.colorScheme) !== 'light'
  const sessions = useSessions(all => all), status = useSessionStatus(all => all), spaces = useWorkspaces(all => all)
  const says = useHeld(useMemo(() => coalOf({ sessions, status, spaces }), [sessions, status, spaces])), newest = useRef(undefined)
  // Woken by a click he stays awake until something newer ends.
  const [woken, setWoken] = useState(roused)
  const passed = says.state === 'done' && says.at <= woken, state = passed ? 'cold' : says.state, at = passed ? undefined : says.at
  newest.current = says.state === 'done' ? says.at : undefined
  // What ended unread comes on a stream of its own: before it he would take an old end for a new one. A guest never has it.
  const marks = useReady(ready => ready), [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => { setLate(true) }, 3000)
    return () => { clearTimeout(timer) }
  }, [])
  const known = sessions.phase === 'ready' && (marks || late)
  useLayoutEffect(() => {
    if (!hero) return undefined
    him.current = stand(frame.current)
    const wake = () => { if (newest.current !== undefined) setWoken(roused = newest.current) }
    const page = frame.current
    page.addEventListener(POKE, wake)
    return () => { page.removeEventListener(POKE, wake); him.current.dispose(); him.current = undefined }
  }, [hero])
  useEffect(() => { him.current?.theme(dark ? 'dark' : 'light') }, [dark, hero])
  useEffect(() => {
    if (!known || !him.current) return
    if (state === 'wait' && ashFirst(him.current, leftOf({ sessions, status, spaces }))) return
    him.current.set(state, at === undefined ? 0 : (Date.now() - at) / 1000)
  }, [state, at, known, hero])
  // He falls apart for it, and a fresh one goes on asking.
  useBroke(hero && known ? state : undefined, useMemo(() => brokeOf({ sessions, status, spaces }), [sessions, status, spaces]), NEWS, () => him.current?.breaks())
  return <div ref={frame} data-hookah-ui-hero="">{children}</div>
}
