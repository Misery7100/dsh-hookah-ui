// A coordinator on screen that hands over: its successor's session takes its place, in the same view and with what was typed (0165 row 20).
import { useEffect } from 'react'
import { kept } from './api.js'
import { owners } from './live.js'

// The old one stops being the coordinator a moment before its successor can be opened.
const LEFT = 10000

/** Remembers under `key` of `kept` that `sessionId` is on screen, and for a while after. */
export function useSeen(key, sessionId, more) {
  useEffect(() => {
    const seen = { sessionId, until: Infinity, ...more }
    kept[key] = seen
    return () => { seen.until = Date.now() + LEFT }
  }, [sessionId])
}

/**
 * Open the successor once dsh lists it with its first message; before that its page would be a start screen.
 * @param list - dsh's list of sessions. @param onScreen - the session in the main view; false where the reader is elsewhere.
 * @param hold - keeps a session while it takes over. @param open - brings one to the main view, in the view given.
 * @returns the stop.
 */
export function followSuccessor({ list, onScreen, hold, open }) {
  let letGo
  const look = () => {
    const { lead, viewed } = kept, next = lead && owners.getSnapshot().data?.[lead.sessionId]
    if (next === undefined || next === lead.sessionId) return
    const { byId } = list.getSnapshot(), at = onScreen(), here = at === lead.sessionId
    // Gone from it meanwhile; dsh itself leaves an archived session for a blank one.
    if (Date.now() > lead.until || at === false || !(here || at === undefined || byId[at]?.blank === true)) { kept.lead = undefined; return }
    if (byId[next] === undefined || byId[next].blank === true) return
    kept.lead = undefined
    letGo?.()
    letGo = hold(next, held => {
      try {
        // Words that cannot move stay with the old session; the switch goes on.
        try { if (here) lead.move?.(next) } catch (error) { console.error('hookah-projects: what was typed stays with the old coordinator:', error) }
        // Closed long before the coordinator was left, the view Project is not what the reader had on screen.
        open(next, viewed?.sessionId === lead.sessionId && viewed.until >= lead.until - 1000)
      } finally { held.release() }
    })
  }
  const stops = [owners.subscribe(look), list.subscribe(look)]
  return () => { for (const stop of stops) stop(); letGo?.() }
}
