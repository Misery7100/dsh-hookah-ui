// What a subagent's tokens cost, after them in its card beside the session panel (0045 row 3).
import { useEffect, useState } from 'react'
import { money } from '../../projects/client/state.js'

/** By subagent and tokens, so that a card opened again asks nothing. */
const known = new Map()

export function Spent({ itemId, tokens, read }) {
  const key = `${itemId} ${tokens}`, [cost, setCost] = useState(() => known.get(key))
  useEffect(() => {
    let over = false
    // Without an answer the tokens stand alone; the next card asks again.
    if (!known.has(key)) read(itemId).then(said => { known.set(key, said); if (!over) setCost(said) }, () => {})
    return () => { over = true }
  }, [key])
  return cost > 0 ? ` \u00b7 ${money(cost)}` : null
}
