// Spec 0046 rows on updates: whether a newer version of an installed plugin waits that the reader has not been told of.
// dsh asks a registry only when its Refresh is pressed; this asks once a day, by the same call.
const DAY = 86_400_000, HOUR = 3_600_000, KEY = 'hookah-harness.updates'

/** The version dsh's Plugins page would offer: its own rule (updateCandidate in its manager-store). */
export const offered = list => list?.status === 'listed'
  ? list.versions.find(v => v.bundle && v.incompatible === undefined && v.deprecated === undefined && !v.prerelease)?.version : undefined

const versions = value => value !== null && typeof value === 'object'
const sound = kept => versions(kept?.found) && versions(kept.seen) && Number.isFinite(kept.at)
  && Object.values(kept.found).every(one => typeof one?.from === 'string' && typeof one.to === 'string')

/**
 * @param {() => Pick<Storage, 'getItem' | 'setItem'>} storage - this browser's, which may refuse; what was seen is not shared with others.
 * @param {() => number} now
 */
export function updateSource(storage = () => localStorage, now = Date.now) {
  const listeners = new Set()
  // found: by name, the version installed when it was looked up and the one offered. seen: by name, the one the reader knows of.
  let state = { at: 0, found: {}, seen: {} }, reading = false, again = false
  const waits = () => Object.entries(state.found).some(([name, { to }]) => state.seen[name] !== to)
  const take = next => {
    const before = waits()
    state = next
    if (waits() !== before) for (const listener of [...listeners]) listener()
  }
  /** What another tab has written since counts here too. */
  const sync = () => {
    try {
      const kept = JSON.parse(storage().getItem(KEY))
      if (sound(kept)) take(kept)
    } catch {}
  }
  const put = next => {
    try { storage().setItem(KEY, JSON.stringify(next)) } catch {}
    take(next)
  }
  /** What is offered for `mine`, by name: a version, undefined for none, no entry where nobody answered. */
  const ask = async (manager, mine) => {
    const answers = new Map()
    // One after another, as dsh does.
    for (const { name, version } of mine) {
      const list = await manager.listVersions(name, {})
      if (list.ok && list.value.status === 'listed') answers.set(name, { from: version, to: offered(list.value) })
    }
    return answers
  }
  const look = async manager => {
    sync()
    const due = Math.abs(now() - state.at) >= DAY
    if (!due && !Object.keys(state.found).length) return
    const bundles = await manager.listBundles({})
    if (!bundles.ok) return
    const mine = bundles.value.filter(one => one.update === 'registry')
    const answers = due ? await ask(manager, mine) : new Map()
    sync()
    // One that was updated or removed since has nothing to tell.
    const found = Object.fromEntries(Object.entries(state.found).filter(([name, { from }]) => mine.some(one => one.name === name && one.version === from)))
    for (const [name, { from, to }] of answers) {
      if (to) found[name] = { from, to }
      else delete found[name]
    }
    // Where nobody answers, a private plugin's registry for one, the next try is in six hours.
    put({ ...state, found, at: !due ? state.at : answers.size || !mine.length ? now() : now() - DAY + 6 * HOUR })
  }
  sync()
  return {
    face: { getSnapshot: waits, subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) } },
    sync,
    /** The reader looks at the plugins: the dot stays away until there is another version. */
    seen() {
      sync()
      if (waits()) put({ ...state, seen: Object.fromEntries(Object.entries(state.found).map(([name, { to }]) => [name, to])) })
    },
    /** Looks what is installed, and once a day what is offered. `manager` is dsh's `remote.pluginManager`. */
    async look(manager) {
      again = true
      if (reading) return
      reading = true
      // Asked for while it looked, after a plugin was updated: once more.
      try { while (again) { again = false; await look(manager) } } catch {} finally { reading = false }
    },
  }
}

/**
 * Looks from time to time, and ends the dot on the Plugins page: there it asks for dsh's own Refresh, so that the page
 * says which plugin the dot was about. Without that button, on the page of one plugin, the dot stays.
 * @param {ReturnType<typeof updateSource>} source
 * @param {{ manager: object, changed: (listener: () => void) => () => void, panel: { getSnapshot(): { activePanelId?: string }, subscribe(listener: () => void): () => void }, refresh: () => string }} dsh -
 *   its plugin manager, that manager's news, the open panel, and what it calls the button.
 * @returns {() => void} what ends it.
 */
export function watchUpdates(source, { manager, changed, panel, refresh }) {
  const look = () => void source.look(manager)
  let pressing
  const rest = () => { clearInterval(pressing); pressing = undefined }
  const press = () => {
    // Our copy of the page has this in a menu and says when it can (spec 0168); dsh's own page has a button.
    const page = document.querySelector('[data-plugin-panel][data-hui-refresh]')
    const button = [...document.querySelectorAll('[data-plugin-panel] button')].find(one => one.getAttribute('aria-label') === refresh())
    if (!page && (!button || button.disabled)) return
    rest()
    if (page) page.dispatchEvent(new Event('hui-refresh'))
    else button.click()
    source.seen()
  }
  const opened = () => {
    if (panel.getSnapshot().activePanelId !== 'plugins' || !source.face.getSnapshot()) rest()
    else pressing ??= setInterval(press, 250)
  }
  const other = event => { if (event.key === KEY) source.sync() }
  // Not among the requests of a page that starts; then every hour, for a page that stays open.
  const first = setTimeout(look, 10_000), hourly = setInterval(look, HOUR)
  const stops = [changed(look), panel.subscribe(opened), source.face.subscribe(opened)]
  window.addEventListener('storage', other)
  opened()
  return () => {
    clearTimeout(first)
    clearInterval(hourly)
    rest()
    window.removeEventListener('storage', other)
    for (const stop of stops) stop()
  }
}
