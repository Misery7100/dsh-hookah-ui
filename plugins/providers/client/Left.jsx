// Usage and balance, at the right end of dsh's account row: a ring, and a card with every provider (0158 row 19).
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { IconRefreshOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { ago, gauge, inFoot, low, when } from './say.js'

// The round ends add the line's 2px to its length.
const TURN = 2 * Math.PI * 6

const Ring = ({ percent }) => <svg className="hui-pv-ring" viewBox="0 0 16 16" aria-hidden="true" data-low={low(percent)} data-blank={percent === undefined ? '' : undefined}>
  <circle cx="8" cy="8" r="6" />
  {percent > 0 && <circle cx="8" cy="8" r="6" strokeDasharray={percent < 100 ? `${Math.max(0.1, TURN * percent / 100 - 2).toFixed(2)} ${TURN.toFixed(2)}` : undefined} />}
</svg>

const Arrow = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9.2 4.2 13 8l-3.8 3.8" /></svg>

const Wallet = () => <svg className="hui-pv-wallet" viewBox="0 0 16 16" aria-hidden="true"><path d="M11.5 6V4H4a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 4 13h8a1.5 1.5 0 0 0 1.5-1.5v-4A1.5 1.5 0 0 0 12 6H3.3M10.8 9.5h.01" /></svg>

const One = ({ name, sum, bonus, expires, windows = [], bad, signIn, toPage }) => <li>
  <div className="hui-pv-foot-name"><span>{name}</span>{bonus && <span>{bonus} bonus</span>}{expires && <span>{expires}</span>}{sum && <span>{sum}</span>}</div>
  {windows.map(({ name, left, resetsAt }) => <div key={name} className="hui-pv-foot-line" data-low={low(100 - left)}>
    <span>{name}</span><span>{resetsAt > Date.now() && `Resets ${when(resetsAt)}`}</span><span>{100 - left}% used</span><span className="hui-pv-meter">{left < 100 && <span style={{ width: `${100 - left}%` }} />}</span>
  </div>)}
  {bad && <p data-bad="">{bad}{signIn && toPage && <> · <button type="button" onClick={toPage}>Sign in again</button></>}</p>}
</li>

export function Left({ source, opener, wide }) {
  const [state, setState] = useState(source.get()), [busy, setBusy] = useState(false), [open, setOpen] = useState(false), [failed, setFailed] = useState(undefined)
  const id = useId(), own = useRef(null), button = useRef(null), card = useRef(null)
  useEffect(() => { setState(source.get()); return source.watch(setState) }, [])
  const shown = wide === false ? [] : inFoot(state?.providers), says = gauge(shown), there = says !== undefined
  // The foot is dsh's: page.css makes room in its account row while the ring is there.
  useLayoutEffect(() => {
    const foot = own.current?.closest('[data-slot="sidebar.footer.action"]')?.parentElement?.parentElement
    if (!there || !foot) return undefined
    foot.setAttribute('data-hui-left', '')
    // A card that leaves the page while open says nothing of it.
    return () => { foot.removeAttribute('data-hui-left'); setOpen(false) }
  }, [there])
  if (!there) return null

  const place = () => {
    const { right, top } = button.current.getBoundingClientRect(), width = Math.min(345, innerWidth - 24)
    Object.assign(card.current.style, { width: `${width}px`, left: `${Math.max(12, right - width)}px`, bottom: `${innerHeight - top + 8}px` })
  }
  const hide = () => { if (card.current?.matches(':popover-open')) card.current.hidePopover() }
  // dsh's narrow sidebar takes Escape for itself, and its settings can open over the card by a shortcut.
  const key = event => { if (event.key !== 'Escape' || !open) return; event.preventDefault(); event.stopPropagation(); hide() }
  const away = ({ currentTarget, relatedTarget }) => { if (relatedTarget && !currentTarget.contains(relatedTarget)) hide() }
  const again = async () => {
    setBusy(true); setFailed(undefined)
    for (const one of shown) if (one.again) await source.send('refresh', { provider: one.id }).catch(error => { setFailed(error.message) })
    setBusy(false)
  }
  const page = opener(), toPage = page && (() => { hide(); page() }), oldest = Math.min(...shown.flatMap(({ at }) => at ?? []))
  return <span ref={own} className="hui-pv-foot" onKeyDown={key} onBlur={away}>
    <Tooltip label={says.text} side="top" portal disabled={open}><button ref={button} type="button" className="hui-pv-foot-open" aria-label={`Usage and balance. ${says.text}`} aria-haspopup="dialog" aria-expanded={open} popoverTarget={id}>
      {says.wallet ? <Wallet /> : <Ring percent={says.percent} />}
    </button></Tooltip>
    <div ref={card} id={id} popover="auto" role="dialog" aria-label="Usage and balance" className="hui-pv-card"
      onBeforeToggle={event => { if (event.newState === 'open') place() }} onToggle={event => { const now = event.newState === 'open'; setOpen(now); if (!now) setFailed(undefined) }}>
      <div className="hui-pv-card-top"><span aria-hidden="true">Usage and balance</span>{toPage && <button type="button" aria-label="See all in Providers" onClick={toPage}>See all<Arrow /></button>}</div>
      <ul>{shown.map(one => <One key={one.id} {...one} toPage={toPage} />)}</ul>
      {failed && <p role="alert" data-bad="">{failed}</p>}
      <div className="hui-pv-card-end">
        <span role="status">{busy ? 'Reading…' : Number.isFinite(oldest) ? `Read ${ago(oldest)}` : ''}</span>
        {shown.some(one => one.again) && <button type="button" aria-label="Read again" aria-disabled={busy || undefined} onClick={busy ? undefined : again}><IconRefreshOutlineRegular size={14} aria-hidden="true" /></button>}
      </div>
    </div>
  </span>
}
