// What every part of the browser half looks at: one read of the host for all of them, only while somebody looks.
import { useSyncExternalStore } from 'react'
import { poll } from './api.js'
import { scrubOwn, threadRows } from './state.js'

/** A store over `url`, read now and every refreshMs while it is watched; a failure keeps the last answer. Its functions need no `this`. */
function shared(url, read = data => data) {
  let value = { loading: true }, stop
  const watchers = new Set()
  const tell = next => { value = next; for (const told of [...watchers]) told() }
  // An old answer stands until the new one is there, an old failure does not.
  const start = () => {
    value = value.data === undefined ? { loading: true } : { data: value.data }
    stop = poll(url, data => tell({ data: read(data) }), failure => tell({ ...value, loading: false, failure, error: String(failure?.message ?? failure) }))
  }
  return {
    getSnapshot: () => value,
    subscribe(told) {
      watchers.add(told)
      if (watchers.size === 1) start()
      return () => { if (watchers.delete(told) && watchers.size === 0) stop() }
    },
    /** Read again now, after something was changed. */
    reload() { if (watchers.size > 0) { stop(); start() } },
  }
}

/** The projects with their threads, as the pages show them. */
export const panel = shared('/hookah/projects/state', scrubOwn)
/** Each session of a project by the id of its current coordinator; a coordinator has its own (0144 rows 1, 2). */
export const owners = shared('/hookah/projects/owners', ({ owners: map }) => map)

/**
 * Read the owners as soon as dsh's `list` has a session they may name, one not seen yet or one with its first message
 * since, so a new thread is not a row of Code until the next read (0163 row 11). The host names a thread before it makes
 * its session. Returns the stop.
 */
export function askOnNew(list) {
  const seen = new Set()
  const look = () => {
    let fresh = false
    for (const { id, blank, origin } of Object.values(list.getSnapshot().byId)) {
      const key = `${id} ${blank === true}`
      if (seen.has(key)) continue
      seen.add(key)
      // A draft's first message makes it the coordinator, a moment after dsh's list has the message.
      if (blank !== true && seen.has(`${id} true`) && Object.hasOwn(owners.getSnapshot().data ?? {}, id)) setTimeout(reload, 300)
      fresh ||= origin !== 'subagent' && origin !== 'side' && !Object.hasOwn(owners.getSnapshot().data ?? {}, id)
    }
    return fresh
  }
  look()
  return list.subscribe(() => { if (look()) owners.reload() })
}

export const leads = sessionId => sessionId !== undefined && owners.getSnapshot().data?.[sessionId] === sessionId
export const projectOf = sessionId => panel.getSnapshot().data?.projects.find(project => project.coordinator?.sessionId === sessionId)

/** What was changed may have changed who coordinates, so both are read again. */
export const reload = () => { panel.reload(); owners.reload() }
/** The projects as a component reads them. */
export const usePanelState = () => ({ ...useSyncExternalStore(panel.subscribe, panel.getSnapshot), reload })
/** Whether a session coordinates a project now, as a component reads it. */
export const useLeads = sessionId => { useSyncExternalStore(owners.subscribe, owners.getSnapshot); return leads(sessionId) }

const made = new WeakMap()
/** The rows of a coordinator's section Threads: what needs the owner, what works or waits, then the resolved. Its own question stands in its input field. */
export function rowsOf(sessionId, asking) {
  // The two answers come apart: after a rollover the old coordinator can still stand in the last one of the projects.
  const project = leads(sessionId) ? projectOf(sessionId) : undefined
  if (project === undefined) return NONE
  let last = made.get(project)
  if (last?.asking !== asking) {
    const { needs, progress } = threadRows([project], { history: false, projectRows: false, asking })
    const { history } = threadRows([project], { history: true })
    made.set(project, last = { asking, rows: [...[...needs, ...progress].filter(row => row.kind !== 'coordinator'), ...history.filter(row => row.thread.state === 'resolved')] })
  }
  return last.rows
}
const NONE = []
