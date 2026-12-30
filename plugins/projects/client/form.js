// The form of a page of settings, and what saves it: one field at a time, one after another, so a refused one holds up
// no other (0162 row 20). It serves a project's window and the page of all projects (0165 row 8).
import { useRef, useState } from 'react'
import { changeOf, formOf, isOwn, ofDirs, savedAs, shown } from './changes.js'

/** `send` posts { changes, follow? } and gives the reply; `stored` is what the page opened with. */
export function useForm(stored, send, onSaved = () => {}) {
  // As the page opened: a later poll must not turn an edit made elsewhere into a change of ours.
  const base = useRef(stored), turn = useRef(Promise.resolve()), refused = useRef({}), news = useRef(0)
  const [form, setForm] = useState(() => formOf(stored)), now = useRef(form), [state, setState] = useState({})
  const set = patch => { now.current = { ...now.current, ...patch }; setForm(now.current) }
  const isUnsaved = key => changeOf(base.current, key, now.current[key]) !== undefined
  const store = async (key, value, change = changeOf(base.current, key, value)) => {
    let error, reply
    if (change !== undefined) {
      setState({ saving: true })
      try { reply = await send(change) } catch (e) { error = String(e?.message ?? e) }
    }
    if (reply !== undefined) {
      base.current = savedAs(base.current, key, value, change, reply)
      if (key === 'dirs') set(ofDirs(now.current, base.current.dirs))
      if (reply.warning !== undefined) news.current += 1
      onSaved()
    }
    // As it is stored, unless it was edited meanwhile.
    if (error === undefined && now.current[key] === value) set({ [key]: shown(base.current, key) })
    // A refusal stands until its text is mended or put back.
    refused.current = { ...Object.fromEntries(Object.entries(refused.current).filter(([other]) => other !== key && isUnsaved(other))), ...error !== undefined && { [key]: error } }
    setState(before => reply === undefined && error === undefined ? { ...before } : { done: reply !== undefined, warning: reply?.warning })
    return error === undefined
  }
  /** Folders the project got by itself while the page is open: repositories that are cloned by now (0171 row 1). */
  const grow = dirs => {
    const more = to => [...to, ...dirs.filter(dir => !to.includes(dir))]
    base.current = { ...base.current, dirs: more(base.current.dirs) }
    set({ dirs: more(now.current.dirs) })
  }
  /** Resolves to false after a refusal. */
  const save = (key, value = now.current[key], change) => turn.current = turn.current.then(() => store(key, value, change))
  /** A choice: shown and saved at once; refused, it goes back, unless another was made meanwhile. */
  const keep = async patch => {
    const [[key, value]] = Object.entries(patch)
    set(patch)
    const taken = await save(key)
    if (!taken) news.current += 1
    if (!taken && now.current[key] === value) set({ [key]: shown(base.current, key) })
    return taken
  }
  /** Saves all that is not yet; what the owner has still to read of it, if anything. */
  const settle = async () => {
    const before = news.current
    // Those with nothing to save keep what was said of them: a refused choice has gone back, but its refusal is still to be read.
    for (const key of Object.keys(now.current).filter(isUnsaved)) await save(key)
    const left = Object.entries(refused.current).filter(([key]) => isUnsaved(key)).map(([key, why]) => [key, now.current[key], why])
    return left.length > 0 || news.current > before ? JSON.stringify([left, news.current]) : undefined
  }
  return {
    form, state: { ...state, error: Object.values(refused.current)[0] }, set, keep, grow, settle, leave: key => () => save(key),
    /** Whether a value is the project's own; undefined on the page of all projects. */
    own: key => base.current.own && isOwn(base.current, key),
    /** Back to the value of all projects. */
    // What the field holds once the saves before it are through, or it would stay and be saved again.
    back: key => turn.current = turn.current.then(() => store(key, now.current[key], { changes: {}, follow: [key] })),
  }
}
