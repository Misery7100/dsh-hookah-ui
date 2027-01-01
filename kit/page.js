/** Opens one section of dsh's settings once `before` ran, or undefined where dsh's settings are not the ones this was made for: only their own store can open one. */
export function sectionOpener(slots, section, before) {
  try {
    const { openSection } = slots.entries('sidebar.settings')[0].store.create().actions
    if (typeof openSection !== 'function' || !slots.entries('settings.section').some(entry => entry.options.id === section)) return undefined
    return () => { before?.(); openSection(section) }
  } catch { return undefined }
}
