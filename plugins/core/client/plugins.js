// Which of our plugins run, and the switch that starts and stops them: dsh's own plugin manager, which writes the
// profile's patch file (spec 0051 row 4).

/**
 * @param {{ id: string, reloads?: boolean }[]} mine - our plugins, by the id of their row. One that `reloads` takes the
 * packages that draw the page with it, so a page that is open when it is switched is blank until it is loaded again.
 * @param {() => void} reload
 */
export function pluginSource(mine, reload = () => location.reload()) {
  const listeners = new Set()
  // By id: whether dsh says it runs, and what came of the last press of its switch. Nothing where dsh lists none.
  let state = {}, manager, turn = 0
  // How the page began, which outlives the manager: that one goes and comes with what is switched.
  const began = new Map()
  const take = next => { state = next; for (const listener of [...listeners]) listener() }
  const note = (id, what) => { if (state[id]) take({ ...state, [id]: { ...state[id], ...what } }) }
  const read = async () => {
    const asked = ++turn, list = await manager?.listPlugins()
    if (asked !== turn || !list?.ok) return
    take(Object.fromEntries(mine.flatMap(({ id, reloads }) => {
      const row = list.value.find(one => one.patchId === id), last = state[id]
      if (!row) return []
      if (!began.has(id)) began.set(id, row.enabled)
      if (reloads && began.get(id) !== row.enabled) { began.set(id, row.enabled); reload() }
      // A change that waits for a restart is over once dsh runs as asked.
      const restart = last?.restart === true && last.on !== row.enabled
      return [[id, { busy: false, failed: false, ...last, entryId: row.entryId, restart, on: restart ? last.on : row.enabled }]]
    })))
  }
  return {
    face: { getSnapshot: () => state, subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) } },
    /** While this reader may manage plugins. */
    open(remote, changed) {
      manager = remote
      const again = () => { read().catch(() => {}) }, stop = changed(again)
      again()
      return () => { stop(); manager = undefined; turn++; take({}) }
    },
    async set(id, on) {
      const plugin = state[id]
      if (!plugin || plugin.busy || !manager) return
      note(id, { busy: true, failed: false })
      let result
      try { result = await manager.setPluginEnabled(plugin.entryId, on) } catch {}
      const became = result?.ok ? result.value.application : 'failed'
      // Until the restart dsh lists it as it still runs; the switch shows what was asked for.
      note(id, became === 'restart-required' ? { on, restart: true } : { failed: became !== 'applied' })
      await read().catch(() => {})
      note(id, { busy: false })
    },
  }
}
