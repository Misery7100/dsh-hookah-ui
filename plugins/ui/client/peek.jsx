// Spec 0048 row 11: in a session Mr. Coal looks over the input field's edge, and climbs up when he has something for you.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ATTACH, POKE, SAID, SENT, stand, wrote } from './coal.js'
import { crew } from './crew.js'
import { crewOf, sessionCoal, upFor } from './desk.js'
import { useHeld } from './held.js'

/** By session, the end after which somebody has begun to write. It outlives a look at another session. */
const written = new Map()
/** Further from the end than this one reads what was said before, and he is not to stand in the text. */
const AWAY = 48

/** Where something begins; Infinity for what is not there. A slot's wrapper has no box, only what is in it (a Range would do in Chrome; Safari's sees no more of it than the text). */
function topOf(node) {
  if (getComputedStyle(node).display === 'contents') return Math.min(...[...node.children].map(topOf))
  const { height, width, top } = node.getBoundingClientRect()
  return height > 1 && width > 1 ? top : Infinity
}

export function Peek({ sessionId, useSession, useSessions, useSessionStatus, useChat, useInput, useTheme }) {
  const spot = useRef(null), clip = useRef(null), row = useRef(null), kids = useRef(undefined), him = useRef(undefined), shown = useRef(undefined), timer = useRef(undefined)
  const blank = useSession(one => one.blank), open = useSession(one => one.openState === 'open'), running = useSession(one => one.running)
  const byId = useSessions(all => all.byId), status = useSessionStatus(all => all)
  const turn = useChat(({ timeline: { turnOrder, turns } }) => turns.get(turnOrder.at(-1)))
  const dark = useTheme(theme => theme.active.colorScheme) !== 'light'
  // Once somebody writes or wakes him, what ended is seen.
  const [seen, setSeen] = useState(() => written.get(sessionId))
  const says = useMemo(() => sessionCoal({ id: sessionId, byId, status, open, running, turn }), [sessionId, byId, status, open, running, turn]), known = useHeld(says, sessionId)
  const all = useMemo(() => crewOf({ id: sessionId, byId, status }), [sessionId, byId, status])
  const passed = known.at !== undefined && seen === known.at, state = passed ? 'cold' : known.state, at = passed ? undefined : known.at
  // The small coals sink at once when the session is stopped.
  const idle = state === 'cold' || says.state === 'cold'

  useEffect(() => {
    const seat = clip.current, card = seat?.closest('[data-composer-card]'), scroll = seat?.closest('[data-conversation-scroll]')
    if (!card || !scroll || !seat.closest('[data-conversation-variant="main"]')) return undefined
    him.current = stand(card, () => seat)
    kids.current = crew(row.current)
    shown.current = undefined
    const away = () => { seat.toggleAttribute('data-hui-away', scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > AWAY) }
    scroll.addEventListener('scroll', away, { passive: true })
    away()
    // What stands over the field, such as waiting messages: he looks over that.
    const dock = card.closest('[data-composer-seat]')
    const lift = () => {
      const top = card.getBoundingClientRect().top
      let first = top
      for (let one = card; one !== dock; one = one.parentElement) {
        for (let bar = one.previousElementSibling; bar; bar = bar.previousElementSibling) {
          first = Math.min(first, topOf(bar))
        }
      }
      const high = `${Math.round(top - first)}px`
      if (high !== seat.style.getPropertyValue('--hui-raise')) seat.style.setProperty('--hui-raise', high)
    }
    // A change of size, of the text's too, can bring the end into view without a scroll.
    const watch = new ResizeObserver(all => { if (all.some(one => one.target === dock)) lift(); away() })
    for (const one of [scroll, ...scroll.querySelectorAll(':scope > [data-slot] > *'), dock]) watch.observe(one)
    return () => {
      watch.disconnect()
      clearTimeout(timer.current)
      scroll.removeEventListener('scroll', away)
      him.current.dispose()
      him.current = undefined
      kids.current.dispose()
      kids.current = undefined
    }
  }, [sessionId, blank])
  useEffect(() => { for (const one of [him, kids]) one.current?.theme(dark ? 'dark' : 'light') }, [dark, sessionId, blank])
  useEffect(() => { kids.current?.set(all, idle) }, [all, idle, sessionId, blank])
  useEffect(() => {
    if (!him.current) return undefined
    const was = shown.current
    if (state === undefined) {
      // Not known for a moment, as after a lost connection: he stays as he is. He appears cold when it never comes: the
      // word on a turn follows at once, a long history takes its time.
      if (was) return undefined
      const late = setTimeout(() => { him.current?.set('cold'); for (const name of ['data-hui-up', 'data-hui-lit']) clip.current?.removeAttribute(name) }, open ? 500 : 3000)
      return () => { clearTimeout(late) }
    }
    if (was?.state === state && was.at === at) return undefined
    shown.current = { state, at }
    // An end he has seen come is new, whatever the host's clock says.
    const age = was || at === undefined ? 0 : Math.max(0, Date.now() - at), up = upFor(state, age)
    him.current.set(state, age / 1000)
    clip.current.toggleAttribute('data-hui-up', up > 0)
    clip.current.toggleAttribute('data-hui-lit', state === 'work')
    clearTimeout(timer.current)
    if (up > 0 && up < Infinity) timer.current = setTimeout(() => { clip.current?.removeAttribute('data-hui-up') }, up)
    return undefined
  }, [state, at, open, sessionId, blank])
  useEffect(() => {
    const card = clip.current?.closest('[data-composer-card]')
    if (!card || known.at === undefined) return undefined
    const write = event => { if (wrote(event)) { written.set(sessionId, known.at); setSeen(known.at) } }
    const names = [...SAID, POKE]
    for (const name of names) card.addEventListener(name, write, true)
    return () => { for (const name of names) card.removeEventListener(name, write, true) }
  }, [known.at, sessionId, blank])
  // A file can come by the menu, a drop or a paste: what tells is that the draft holds one more. Files that were there
  // when the session opened are not news. After the effects above, so that they hear it.
  // ponytail: dsh's desktop app puts files with a path into the text as references, which goes unheard; count those if it matters.
  const files = useInput(input => input.attachmentIds.length), had = useRef({ sessionId, files })
  useEffect(() => {
    const was = had.current
    had.current = { sessionId, files }
    if (was.sessionId === sessionId && files > was.files) (spot.current ?? clip.current)?.dispatchEvent(new CustomEvent(ATTACH, { bubbles: true }))
  }, [files, sessionId])
  // Spec 0049 row 5: a message on its way is a pull, and he breathes in.
  const sending = useInput(input => input.phase === 'sending')
  useEffect(() => {
    if (sending) (spot.current ?? clip.current)?.dispatchEvent(new CustomEvent(SENT, { bubbles: true }))
  }, [sending])
  // The start screen has him already; from here he only hears of files.
  return blank ? <i ref={spot} hidden /> : <div ref={clip} data-hui-peek="" aria-hidden="true"><div ref={row} data-hui-kids="" /></div>
}
