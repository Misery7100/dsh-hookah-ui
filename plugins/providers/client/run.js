import { useState } from 'react'

/** One thing done at a time: [{ busy, error, done }, run], where `run(name, fn)` answers true once it is done; what `fn` throws is the error. */
export function useRun() {
  const [state, setState] = useState({})
  return [state, async (name, fn) => {
    setState({ busy: name })
    try { await fn(); setState({ done: name }); return true } catch (error) { setState({ error: error.message }); return false }
  }]
}
