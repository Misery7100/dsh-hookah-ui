// Spec 0163 rows 8, 9 and 11: what the sidebar shows, 'code' or a mode another plugin brings, as the service `hookahModes`.
// Used by the copy of ui-workspace, which provides it. No drawing here, so test/modes.test.mjs runs it without a browser.
export const CODE = 'code'
const KEY = 'hookah-harness:mode'

/**
 * @param {object} page
 * @param {Pick<Storage, 'getItem' | 'setItem'>} page.storage - the browser's own; it may refuse.
 * @param {{ getSnapshot(): { session?: string, panel: string | null }, subscribe(listener: () => void): () => void }} page.screen -
 *   what the main view has: the started session, undefined for a new one, and the panel over it.
 * @param {() => boolean} page.all - whether Code shows the sessions of the other modes too.
 * @param {(session: string | undefined) => void} page.show - brings a session of Code to the main view, or a new one.
 */
export function createModes({ storage, screen, all, show }) {
  const entries = new Map(), listeners = new Set()
  let wanted = CODE, last, seen, snapshot
  try { wanted = storage.getItem(KEY) ?? CODE } catch {}
  const make = () => {
    const modes = [...entries.values()].sort((a, b) => a.order - b.order)
    snapshot = { mode: entries.has(wanted) ? wanted : CODE, modes: modes.map(entry => ({ ...entry, waits: entry.waits.getSnapshot() })) }
  }
  const tell = () => {
    make()
    // One listener that fails must not cost the others their call.
    for (const listener of [...listeners]) try { listener() } catch (error) { console.error('hookahModes: a listener failed:', error) }
  }
  const go = (id) => {
    if (id === wanted) return
    wanted = id
    try { storage.setItem(KEY, id) } catch {}
    tell()
  }
  /** The mode a session belongs to; undefined while a mode cannot say yet. */
  const modeOf = (session) => {
    const said = [...entries.values()].map(entry => [entry.id, entry.holds(session)])
    return said.find(([, held]) => held === true)?.[0] ?? (said.some(([, held]) => held === undefined) ? undefined : CODE)
  }
  /** The mode goes with what comes to the main view, once for each thing: what the reader picks after that stays. */
  const follow = () => {
    // The mode kept from last time may still have to come.
    if (wanted !== CODE && !entries.has(wanted)) return
    const { session, panel } = screen.getSnapshot()
    const to = panel === null ? session && modeOf(session) : [...entries.values()].find(entry => entry.panel === panel)?.id
    if (panel === null && to === CODE) last = session
    if (to === undefined) { if (panel !== null || session === undefined) seen = undefined; return }
    const now = `${panel ?? session} ${to}`
    if (now === seen) return
    seen = now
    // Where Code has the sessions of the others as well, opening one there is no reason to leave it.
    if (panel === null && to !== CODE && snapshot.mode === CODE && all()) return
    go(to)
  }
  make()
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    /**
     * Bring a mode. `label` and `first.label` are functions, for the language may change; `Icon` takes `size`; `first` is its
     * row in place of New session; `panel` the main panel that belongs to it; `open` shows its page; `holds` says whether a
     * session is its own, undefined while that is not known, and `heard` calls back when its answers may have changed;
     * `waits` is a store of whether something waits for the reader.
     * @param {{ id: string, order: number, label: () => string, Icon: Function, first: { label: () => string, run: () => void }, panel?: string, open: () => void, holds: (session: string) => boolean | undefined, heard: (listener: () => void) => () => void, waits: { getSnapshot(): boolean, subscribe(listener: () => void): () => void } }} entry
     * @returns what takes it away again.
     */
    register(entry) {
      entries.set(entry.id, entry)
      let waited = entry.waits.getSnapshot()
      const stops = [entry.heard(follow), entry.waits.subscribe(() => { if (waited !== (waited = entry.waits.getSnapshot())) tell() })]
      tell()
      follow()
      return () => {
        if (entries.get(entry.id) !== entry) return
        for (const stop of stops) stop()
        entries.delete(entry.id)
        seen = undefined
        tell()
      }
    },
    /** The reader picked a mode; `quiet` changes the list only, unless it is that mode's already. */
    pick(id, quiet = false) {
      const already = snapshot.mode === id
      go(id)
      if (quiet && !already) return
      if (id !== CODE) return entries.get(id)?.open()
      // Asked again: a session kept before its mode was here may turn out to be that mode's.
      show([screen.getSnapshot().session, last].find(session => session !== undefined && [CODE, undefined].includes(modeOf(session))))
    },
    /** Follow the main view from now on; returns the stop. */
    start: () => { const stop = screen.subscribe(follow); follow(); return stop },
  }
}
