// Spec 0163 row 46: the branch a session works on and the size of its changes, for the row under the input field. dsh's
// forge plugin has them for its rows of the session panel; as in requests.js they are read from the entries it registers.
import { holder } from './desk.js'

const ROWS = 'conversation.session.panel.environment.row'

/** What the row says; undefined outside a Git checkout, before the first look at it, and where its folder is gone. */
export function factsOf(state) {
  if (state?.checkout?.state !== 'ready' || state.worktree?.missing) return undefined
  const { branch, commit } = state.checkout.checkout, files = state.local?.files ?? []
  const sum = key => files.reduce((all, file) => all + file[key], 0)
  return { branch: branch ?? commit ?? undefined, count: files.length, added: sum('additions'), deleted: sum('deletions') }
}

/** The facts of one session, whenever dsh's plugin comes; `view` opens its changes, `refresh` has it look again. */
export function factSource(slots, sessionId) {
  const face = id => { try { return slots.entries(ROWS).find(entry => entry.options.id === id)?.inject?.(sessionId) } catch { return undefined } }
  let from, stop
  const held = holder(undefined, () => {
    const read = () => { held.set(factsOf(from?.getSnapshot().state)) }
    const find = () => {
      const next = face('forge.checkout')?.hooks?.panel
      if (next === from) return
      stop?.()
      from = next
      stop = from?.subscribe(read)
      read()
    }
    const off = slots.subscribe(ROWS, find)
    find()
    return () => { off(); stop?.(); from = stop = undefined }
  })
  return { hooks: { facts: held.face }, view: () => face('forge.local')?.viewLocalChanges?.(), refresh: () => face('forge.checkout')?.refreshIfStale?.() }
}
