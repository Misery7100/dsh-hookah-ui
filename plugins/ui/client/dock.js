// Spec 0166 rows 9 and 10: where the reader has put the dock under the input field away, for this browser. The field (the
// copy of ui-conversation) and the settings page are bundles of their own: they share the key, and an event says it changed.
const KEY = 'hookah-harness:dock'

/** @returns the name of a place: a mode's start screen or its sessions. */
export const placeOf = (mode, start) => `${mode}:${start ? 'start' : 'session'}`

/** A store of the places without their dock, as one string of names with spaces between. */
export function dockStore(page = globalThis) {
  // Storage may refuse: the choice then lasts as long as the page.
  const getSnapshot = () => { try { return page.localStorage.getItem(KEY) ?? '' } catch { return page[KEY] ?? '' } }
  const names = () => getSnapshot().split(' ').filter(Boolean)
  return {
    getSnapshot,
    // 'storage' comes from the browser's other tabs.
    subscribe: told => {
      for (const name of [KEY, 'storage']) page.addEventListener(name, told)
      return () => { for (const name of [KEY, 'storage']) page.removeEventListener(name, told) }
    },
    away: place => names().includes(place),
    set: (place, away) => {
      const next = [...names().filter(name => name !== place), ...away ? [place] : []].join(' ')
      try { page.localStorage.setItem(KEY, next) } catch { page[KEY] = next }
      page.dispatchEvent(new Event(KEY))
    },
  }
}
