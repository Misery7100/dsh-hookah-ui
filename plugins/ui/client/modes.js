// Spec 0163 rows 8, 9 and 11: what the sidebar shows, 'code' or a mode another plugin brings, as the service `hookahModes`.
// Used by the copy of ui-workspace, which provides it. No drawing here, so test/modes.test.mjs runs it without a browser.
export const CODE = 'code'
/** Where Code stands among the modes' `order`. */
export const CODE_ORDER = 10
const KEY = 'hookah-harness:mode'
/** Whether that mode's page was in the main view, over the session dsh brings back. */
const PAGE = 'hookah-harness:mode-page'
/** How long a window waits for the mode it is to start in: the one kept may belong to a plugin that is off now. */
const PATIENCE = 10000

/**
 * What a mode's sessions have for the reader, the dot of its button (row 9): one that asks comes before one that ended unread.
 * @param {Map<string, { pendingInteraction?: unknown, completionUnread?: boolean }>} status - dsh's word on each session.
 * @param {(session: string) => string | undefined} own - the session of the mode it is or belongs to, as a subagent does.
 * @returns {'asks' | 'news' | undefined}
 */
export function signOf(status, own) {
  let news
  for (const [id, { pendingInteraction, completionUnread }] of status) {
    if (pendingInteraction === undefined && !completionUnread) continue
    const at = own(id)
    if (at === undefined) continue
    if (pendingInteraction !== undefined) return 'asks'
    // What a subagent ended with is its parent's to read.
    if (at === id) news = 'news'
  }
  return news
}

/** The mode a window is to start in, by the look's setting: once for each window, so a reload stays where it was (row 13). */
export function opens(page = globalThis) {
  try {
    const { openAt, chat, code } = page.__HOOKAH_UI_MODES__ ?? {}
    if (page.sessionStorage.getItem(KEY) !== null) return undefined
    page.sessionStorage.setItem(KEY, '')
    return [code !== false && 'code', chat !== false && 'chat', 'projects'].includes(openAt) ? openAt : undefined
  } catch { return undefined }
}

/**
 * @param {object} page
 * @param {Pick<Storage, 'getItem' | 'setItem'>} page.storage - the browser's own; it may refuse.
 * @param {{ getSnapshot(): { session?: string, blank?: string, panel: string | null }, subscribe(listener: () => void): () => void }} page.screen -
 *   what the main view has: the started session, or as `blank` the new one, and the panel over it.
 * @param {() => boolean} page.all - whether Code shows the sessions of the other modes too.
 * @param {(session: string | undefined) => void} page.show - brings a session of Code to the main view, or a new one.
 * @param {(session: string) => boolean} [page.astray] - whether a new session stands where Code has no row.
 * @param {{ getSnapshot(): boolean, subscribe(listener: () => void): () => void }} [page.hidden] - whether the reader has hidden Code; it stands in
 *   all the same while there is no other mode.
 * @param {(run: () => void) => void} [page.calm] - runs it once nothing stands over the main view that a change there would close.
 * @param {{ getSnapshot(own: (session: string) => boolean): 'asks' | 'news' | undefined, subscribe(listener: () => void): () => void }} [page.sign] - what
 *   Code's sessions have for the reader; `own` says whether a session is Code's.
 * @param {string} [page.opens] - the mode this window is to start in, whatever it was the last time.
 * @param {() => number} [page.now]
 */
export function createModes({ storage, screen, all, show, astray = () => false, hidden = { getSnapshot: () => false, subscribe: () => () => {} }, calm = run => run(), sign = { getSnapshot: () => undefined, subscribe: () => () => {} }, opens, now = () => performance.now() }) {
  const entries = new Map(), listeners = new Set(), learners = new Set(), last = new Map()
  const born = now()
  let wanted = opens ?? CODE, seen, snapshot, arrived = false, first, homed, paged = false
  if (opens === undefined) try { wanted = storage.getItem(KEY) ?? CODE; paged = storage.getItem(PAGE) === '1' } catch {}
  /** What the session in the main view says of itself, a new one its greeting too, where it is one of a mode with own words. */
  const homeNow = () => {
    const { session, blank = session } = screen.getSnapshot(), of = blank && [...entries.values()].find(entry => entry.home && entry.holds(blank) === true)?.home
    return homed = of && (homed?.of === of && homed.session === blank ? homed : { ...of, of, session: blank })
  }
  const sorted = () => [...entries.values()].sort((a, b) => a.order - b.order)
  const codeless = () => entries.size > 0 && hidden.getSnapshot()
  /** The mode wanted, or where that is not there, the first one there is. */
  const current = () => entries.has(wanted) ? wanted : codeless() ? sorted()[0].id : CODE
  // Without another mode there is no switch, and what is not known to be Code's is not said to be.
  const signed = () => entries.size > 0 && !codeless() ? sign.getSnapshot(session => modeOf(session) === CODE) : undefined
  const make = () => {
    const modes = sorted()
    snapshot = { mode: current(), code: !codeless(), codeSign: signed(), modes: modes.map(entry => ({ ...entry, waits: entry.waits.getSnapshot() })), home: homeNow() }
  }
  const tell = () => {
    make()
    // One listener that fails must not cost the others their call.
    for (const listener of [...listeners]) try { listener() } catch (error) { console.error('hookahModes: a listener failed:', error) }
  }
  const learn = () => { if (snapshot.codeSign !== signed()) tell(); for (const listener of [...learners]) try { listener() } catch (error) { console.error('hookahModes: a listener failed:', error) } }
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
  /**
   * What a window that has just opened shows: dsh brings back the last session, or a new one of Code. A mode with
   * nothing of its own there opens its first page, and a new session does not stand in a project's folder.
   * @returns {boolean} whether something else comes to the main view now.
   */
  const arrive = ({ session, blank, panel }) => {
    if (opens === undefined && paged && panel === null && entries.get(wanted)?.panel !== undefined) {
      arrived = true
      entries.get(wanted).open(undefined, false)
      return true
    }
    if (session === undefined && blank === undefined && panel === null) return false
    if (panel !== null) { arrived = true; return false }
    const to = current()
    if (opens !== undefined || (blank !== undefined && to !== CODE)) {
      const at = modeOf(session ?? blank)
      if (at === undefined) return false
      arrived = true
      const away = at !== to || (session === undefined && at === CODE && astray(blank))
      if (away) pick(to)
      return away
    }
    first ??= blank
    if (blank === undefined || blank !== first) { arrived = true; return false }
    const at = modeOf(blank)
    if (at === undefined || (at === CODE && !astray(blank))) return false
    arrived = true
    show(undefined)
    return true
  }
  /** The mode goes with what comes to the main view, once for each thing: what the reader picks after that stays. */
  const follow = () => {
    // The mode kept from last time may still have to come.
    if (wanted !== CODE && !entries.has(wanted)) {
      if (now() - born < PATIENCE) return
      arrived = true
      if (codeless()) settle()
      else go(CODE)
    }
    const leaves = !arrived && arrive(screen.getSnapshot())
    const { session, blank, panel } = screen.getSnapshot()
    if (snapshot.home !== homeNow()) tell()
    const to = panel === null ? session && modeOf(session) : [...entries.values()].find(entry => entry.panel === panel)?.id
    // Still there until the other one comes, it says nothing of the mode.
    if (leaves && panel === null) { seen = `${session} ${to}`; return }
    if (panel === null && to !== undefined) last.set(to, session)
    // Left from its page, a mode comes back to the page.
    else if (panel !== null) last.delete(to)
    // Left from its start screen, a new session, it comes back to that. One with a page has that for its start screen.
    else if (session === undefined && blank !== undefined) {
      const of = modeOf(blank)
      if (entries.get(of)?.panel === undefined) last.delete(of)
      else last.set(of, blank)
    }
    if (to === undefined) { if (panel !== null || session === undefined) seen = undefined; return }
    if (paged !== (panel !== null)) {
      paged = panel !== null
      try { storage.setItem(PAGE, paged ? '1' : '') } catch {}
    }
    const shown = `${panel ?? session} ${to}`
    if (shown === seen) return
    seen = shown
    // Where Code has the sessions of the others as well, opening one there is no reason to leave it.
    if (panel === null && to !== CODE && snapshot.mode === CODE && all()) return
    // A session of a hidden Code, found by the search or a link, stands in the main view and the sidebar stays.
    if (to === CODE && codeless()) return
    go(to)
  }
  /** The reader picked a mode; `quiet` changes the list only, unless it is that mode's already. */
  const pick = (id, quiet = false) => {
    if (id === CODE && codeless()) return
    const already = snapshot.mode === id
    go(id)
    if (quiet && !already) return
    const { session, blank, panel } = screen.getSnapshot(), entry = entries.get(id), there = session ?? blank
    if (id !== CODE) return entry?.open(last.get(id), panel === null ? there !== undefined && there === last.get(id) : panel === entry.panel)
    // Asked again: a session kept before its mode was here may turn out to be that mode's.
    show([session, last.get(CODE)].find(one => one !== undefined && [CODE, undefined].includes(modeOf(one))))
  }
  /** A mode went while Code is hidden, or Code itself: what it leaves in the main view gives way to a mode that is there. */
  const settle = () => { calm(() => {
    if (!codeless()) return
    const { session, blank, panel } = screen.getSnapshot(), there = session ?? blank, to = current()
    if (panel === null && there !== undefined && modeOf(there) === CODE) pick(to)
    else go(to)
  }) }
  make()
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    /**
     * Bring a mode. `label` and `first.label` are functions, for the language may change; `Icon` takes `size`; `first` is its
     * row in place of New session; `top` opens its start screen from the name above, where `first` does something else; `panel` the main panel that belongs to it; `open` shows its page, or the session it had
     * last, which it is given, with whether that or its page is on screen already; `holds` says whether a session is its own, undefined while that is not known, and `heard`
     * calls back when its answers may have changed; `waits` is a store of what its sessions have for the reader, as `signOf` says it. A mode
     * with workspaces of its own also has `keeps`, which knows them, `start`, the workspace a new session goes to, and
     * `home`, the greeting and the field's words of a new session, and the field's in a started one. With `lists` the sidebar
     * draws its sessions itself, under these headings, and the mode puts no list into `hookah.mode`.
     * @param {{ id: string, order: number, label: () => string, Icon: Function, first: { label: () => string, run: () => void }, top?: { label: () => string, run: () => void }, panel?: string, open: (last?: string, shown?: boolean) => void, holds: (session: string) => boolean | undefined, heard: (listener: () => void) => () => void, waits: { getSnapshot(): boolean, subscribe(listener: () => void): () => void }, keeps?: (workspace: { path: string }) => boolean, start?: () => string | undefined, home?: { headline: () => string, placeholder: () => string, reply: () => string }, lists?: { pinned: () => string, recents: () => string, none: () => string } }} entry
     * @returns what takes it away again.
     */
    register(entry) {
      entries.set(entry.id, entry)
      let waited = entry.waits.getSnapshot()
      const stops = [entry.heard(() => { follow(); learn() }), entry.waits.subscribe(() => { if (waited !== (waited = entry.waits.getSnapshot())) tell() })]
      tell()
      follow()
      learn()
      return () => {
        if (entries.get(entry.id) !== entry) return
        for (const stop of stops) stop()
        entries.delete(entry.id)
        seen = undefined
        tell()
        learn()
        settle()
      }
    },
    pick,
    modeOf,
    /** Opens the mode's own start screen where a new session would be one of a hidden Code; returns whether it did. */
    instead: () => {
      const entry = entries.get(snapshot.mode)
      if (!codeless() || entry === undefined || entry.start !== undefined) return false
      entry.open(undefined, true)
      return true
    },
    /** Whether another mode has a session and Code no row for it; null while a mode cannot say yet. */
    elsewhere: (session) => { if (all()) return false; const at = modeOf(session); return at === undefined ? null : at !== CODE },
    /** Calls back when what `elsewhere` says may have changed. */
    learnt: (listener) => { learners.add(listener); return () => { learners.delete(listener) } },
    /** Follow the main view from now on; returns the stop. */
    start: () => { const stops = [sign.subscribe(() => { if (snapshot.codeSign !== signed()) tell() }), screen.subscribe(follow), hidden.subscribe(() => { tell(); settle() })]; follow(); return () => { for (const stop of stops) stop() } },
  }
}
