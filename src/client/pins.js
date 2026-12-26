// Spec 0046 row 1: what the reader unpins, one list for all their browsers. The host keeps it with this plugin's settings;
// the browser keeps a copy, so that the first moment after a load shows it too. Used by the copies of ui-sidebar and
// ui-conversation, each with its own list.
const NONE = []
const list = value => Array.isArray(value) && value.every(id => typeof id === 'string') ? value : undefined
const same = (a, b) => a.length === b.length && a.every((id, i) => id === b[i])

/**
 * @param {{ getSnapshot(): unknown, set(value: string[]): void, subscribe(listener: () => void): () => void }} store - this browser's copy.
 * @param {string} fixed - the id that is always pinned.
 * @param {string} field - the list's name in the plugin's settings.
 */
export function keepPins(store, fixed, field) {
  let form, writing = 0, offered = false
  // Choices made before the host's list was heard: they are made again on top of it.
  const early = []
  const ids = () => list(store.getSnapshot()) ?? NONE
  const send = () => {
    writing++
    // Refused or not sent: what the host has counts again. One that was taken is heard of through `subscribe`; the form may
    // still be behind here, when a write of the other list waits after this one.
    form.set(field, ids()).catch(() => false).then(ok => { writing--; if (!ok) take() })
  }
  const take = () => {
    if (form === undefined || writing > 0) return
    const { status, user, writable } = form.getSnapshot()
    if (status !== 'ready') return
    // As it was saved, not `value`: there a list nobody has saved is an empty one.
    const saved = list(user?.[field])
    if (saved !== undefined) { if (!same(saved, ids())) store.set(saved) }
    // The first browser that has a list gives it to the others.
    else if (writable && !offered && ids().length > 0) { offered = true; send() }
    for (const [id, pinned] of early.splice(0)) setPinned(id, pinned)
  }
  const setPinned = (id, pinned) => {
    if (id === fixed || pinned !== ids().includes(id)) return
    store.set(pinned ? ids().filter(one => one !== id) : [...ids(), id])
    if (form?.getSnapshot().status === 'ready') send()
    else early.push([id, pinned])
  }
  return {
    unpinned: { getSnapshot: ids, subscribe: listener => store.subscribe(listener) },
    setPinned,
    /** From now on `settings`, the host's form of this plugin, has the say. @returns what ends that. */
    share(settings) {
      form = settings
      const stop = settings.subscribe(take)
      take()
      return () => { stop(); form = undefined }
    },
  }
}
