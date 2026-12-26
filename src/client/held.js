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
