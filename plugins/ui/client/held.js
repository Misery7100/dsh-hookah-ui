// Spec 0048 row 2: an end counts once it has held for a moment.
import { useEffect, useRef, useState } from 'react'

/** dsh wakes a session 10 to 50 ms after a subagent of it has ended, for a turn of its own. */
const HOLD = 300

/** `says`, but what follows on work only after it has held; `key` tells whose state it is. */
export function useHeld(says, key) {
  const last = useRef({ key, says }), [, again] = useState(0)
  const waits = last.current.key === key && last.current.says.state === 'work' && says.state !== undefined && says.state !== 'work' && says.state !== 'wait'
  useEffect(() => {
    // Not known for a moment: what comes after that follows on what was before.
    if (says.state === undefined && last.current.key === key) return undefined
    if (!waits) { last.current = { key, says }; return undefined }
    const timer = setTimeout(() => { last.current = { key, says }; again(n => n + 1) }, HOLD)
    return () => { clearTimeout(timer) }
  }, [waits, key, says.state, says.at])
  return waits ? last.current.says : says
}

/**
 * Has a session that fails while another one waits shown once, by `play`; alone he would only show the one that waits.
 * `state` is what he shows, none while he is not there, `broke` when it failed, and `news` what of that has been shown, for
 * as long as the page lives. Behind another tab it waits until somebody looks. `play` says false while he cannot, as when he
 * still falls apart for another one, and nothing where he never does.
 */
export function useBroke(state, broke, news, play) {
  useEffect(() => {
    if (broke === undefined || !['wait', 'work', 'fail'].includes(state)) return undefined
    let timer
    const start = () => {
      clearTimeout(timer)
      if (document.hidden || broke <= news.shown) return
      if (state === 'fail') { news.shown = broke; return }
      timer = setTimeout(() => {
        // Beside one at work a failure is told by the list alone, and a question that comes later does not bring it up again.
        const did = state === 'wait' ? play() : undefined
        if (did === false) { start(); return }
        if (did) news.played.push([news.shown, broke])
        news.shown = broke
      }, HOLD)
    }
    start()
    document.addEventListener('visibilitychange', start)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', start) }
  }, [state, broke])
}
