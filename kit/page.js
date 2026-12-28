// Settings, Hookah Harness, opened at one plugin's own page. Each plugin is a browser file of its own, so the wish is kept on the page.
const WISH = Symbol.for('hookah-harness.settings.page')

/** The plugin whose page was asked for, once. */
export function askedPage() {
  const id = globalThis[WISH]
  delete globalThis[WISH]
  return id
}

/** Opens `id`'s page, or undefined where dsh's settings are not the ones this was made for: only their own store can open one page. */
export function pageOpener(slots, id) {
  try {
    const { openSection } = slots.entries('sidebar.settings')[0].store.create().actions
    if (typeof openSection !== 'function' || !slots.entries('settings.section').some(entry => entry.options.id === 'hookah-harness')) return undefined
    return () => { globalThis[WISH] = id; openSection('hookah-harness') }
  } catch { return undefined }
}
