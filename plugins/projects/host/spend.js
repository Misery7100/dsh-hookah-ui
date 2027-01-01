/** Tokens and money: counting every call once, the budgets, and their alerts. */
import { MESSAGE_TOOL, callOf, eventsAfter, subagentAddress } from './common.js'
import { allTokens, foldUsage, localDay, periodDays, pricedCost } from './store.js'

export function spend(app) {
  const { ctx, store } = app

  const nameOf = (price) => `${price.provider}/${price.model}`
  const SAID = ['miss', 'hit', 'output', 'hours', 'peakFactor', 'except']

  /** What the ledgers were counted under, as '<provider>/<model>@<from>', the key pricedCost looks up. */
  function counted() {
    const { threads, projects } = store.data
    const ledgers = [...Object.values(threads).flatMap((thread) => [thread.usage, thread.unreported]),
      ...Object.values(projects).flatMap((p) => [p.coordinatorUsage, ...Object.values(p.spend ?? {}), ...Object.values(p.coordinatorSpend ?? {})])]
    return new Set(ledgers.flatMap((ledger) => Object.entries(ledger ?? {}).flatMap(([name, periods]) => Object.keys(periods).map((key) => `${name}@${key.split('@')[1] ?? ''}`))))
  }

  /** A call is counted at its turn's end, so an entry stays this long after the next one began. */
  const KEEP_MS = 14 * 86400000

  /**
   * Put the prices Providers has now into the history (0158 row 7); one without numbers says that a model has none any
   * more. A changed price counts from now on and leaves earlier calls alone; a model's first price counts for its earlier
   * calls too, which are read again if it has hours.
   */
  function takePrices(given) {
    const now = Date.now(), keys = counted()
    let { prices } = store.data, changed = false, recount = false
    for (const { provider, model, ...said } of given) {
      const name = nameOf({ provider, model }), last = prices.findLast((one) => nameOf(one) === name)
      if (SAID.every((key) => String(last?.[key]) === String(said[key]))) continue
      changed = true
      prices.push({ provider, model, ...Object.fromEntries(SAID.filter((key) => said[key] !== undefined).map((key) => [key, said[key]])), ...(last === undefined ? {} : { from: now }) })
      recount ||= last === undefined && said.hours !== '' && keys.has(`${name}@`)
    }
    if (!changed) return
    // What no ledger needs any more goes, once nothing can still be on its way to it.
    store.data.prices = prices = prices.filter((price, i) => {
      const next = prices.find((one, k) => k > i && nameOf(one) === nameOf(price))
      return next === undefined || next.from > now - KEEP_MS || keys.has(`${nameOf(price)}@${price.from ?? ''}`)
    })
    store.save()
    if (recount) recountUsage()
  }

  /** While Providers runs, its prices; without it the last ones it gave go on counting. */
  function watchPrices() {
    ctx.inject(['hookahProviders'], (ctx) => {
      const providers = ctx.get('hookahProviders')
      let turn = 0
      const take = async () => {
        const mine = ++turn
        try {
          // Those typed here before go to Providers once, as the owner's own.
          if (store.data.defaults.prices !== undefined) {
            await providers.adopt(store.data.prices)
            const { prices, peakHours, ...rest } = store.data.defaults
            store.data.defaults = rest
            store.save()
          }
          const given = await providers.prices()
          // A later question has the later answer.
          if (mine === turn) takePrices(given)
        } catch (error) { ctx.logger?.warn?.(`hookah-projects: no new prices: ${error?.message ?? error}`) }
      }
      ctx.effect(() => providers.watch(take), 'hookah-projects: prices')
      take()
    })
  }

  /**
   * The usage ledger (0106). A root is a thread not removed, or a project's coordinator; its ledger is the thread's
   * usage, or the project's coordinatorUsage. [owner, key], or undefined for any other session.
   */
  function rootOwner(sessionId) {
    const thread = store.data.threads[sessionId]
    if (thread !== undefined) return thread.removedAt === undefined ? [thread, 'usage'] : undefined
    // A previous coordinator's last calls still count (0127 row 9).
    const project = Object.values(store.data.projects).find((p) => p.coordinatorSessionId === sessionId || p.previousCoordinators?.includes(sessionId))
    return project === undefined ? undefined : [project, 'coordinatorUsage']
  }

  /** A tracked session's cursor { root, seq }; a root gets one on first sight, a subagent at its start (0106 row 2). */
  function cursorOf(sessionId) {
    const cursors = store.data.usageCursors
    if (cursors[sessionId] === undefined && rootOwner(sessionId) !== undefined) cursors[sessionId] = { root: sessionId, seq: -1 }
    return cursors[sessionId]
  }

  /** Which kind of work a session is, for what its calls cost and how fast they are (0177 row 5); undefined for one that is no project's. */
  function kindOf(sessionId) {
    const cursor = cursorOf(sessionId), owner = cursor && rootOwner(cursor.root)
    if (owner === undefined) return undefined
    // ponytail: whatever a coordinator starts counts as a review; it has hardly any other subagents.
    return owner[1] === 'usage' ? 'threads' : cursor.root === sessionId ? 'coordinator' : 'reviews'
  }

  /** Per session, the catch-up running now: calls for one session run one after another (0106 row 4). */
  const catching = new Map()
  function catchUp(sessionId) {
    const next = (catching.get(sessionId) ?? Promise.resolve()).then(() => foldNew(sessionId)).catch((error) =>
      ctx.logger?.warn?.(`hookah-projects: usage of ${sessionId} not counted: ${error?.message ?? error}`))
    catching.set(sessionId, next)
    return next
  }

  /** The tracked session's log entries with a seq past `after`, oldest first. */
  const newer = (sessionId, cursor, after) => eventsAfter(ctx.get('sessionController'),
    cursor.parent === undefined ? { kind: 'session', sessionId } : subagentAddress(sessionId, cursor.parent), after)

  /** Fold the session's log entries past its cursor into its root's ledger, newest page first (0106 rows 1, 4, 5). */
  async function foldNew(sessionId) {
    const controller = ctx.get('sessionController')
    const cursor = cursorOf(sessionId)
    if (typeof controller?.events !== 'function' || cursor === undefined || rootOwner(cursor.root) === undefined) return
    const started = app.generation
    const fresh = await newer(sessionId, cursor, cursor.seq)
    // The root may have been removed while the log was read.
    const owner = rootOwner(cursor.root)
    if (fresh.length === 0 || owner === undefined) return
    // A recount started while the log was read: it reads this session again from the start.
    if (app.generation !== started) return
    const ledger = (owner[0][owner[1]] ??= {})
    // A thread also keeps what its next report has yet to count: calls past where its last report left each log (0106 row 10).
    const unreported = owner[1] === 'usage' ? (owner[0].unreported ??= {}) : undefined
    // And its project counts it by local day, for the budgets (0119 row 1).
    const project = owner[1] === 'usage' ? store.data.projects[owner[0].projectId] : owner[0]
    const spend = project === undefined ? undefined : (project.spend ??= {})
    // Its coordinators' part by day, for today's split (0128 p1#6).
    const coordinatorSpend = owner[1] === 'coordinatorUsage' ? (owner[0].coordinatorSpend ??= {}) : undefined
    for (const event of fresh) {
      const call = callOf(store.data.prices, event, cursor)
      if (call === undefined) continue
      const { model, period } = call
      foldUsage(ledger, model, period, event.data.usage)
      if (unreported !== undefined && event.seq > (cursor.reported ?? -1)) foldUsage(unreported, model, period, event.data.usage)
      if (spend !== undefined) foldUsage(spend[localDay(event.time)] ??= {}, model, period, event.data.usage)
      if (coordinatorSpend !== undefined) foldUsage(coordinatorSpend[localDay(event.time)] ??= {}, model, period, event.data.usage)
      // The coordinator's context is its own newest call's whole prompt, never a subagent's or a previous coordinator's (0127 rows 1, 9).
      if (event.type === 'assistant/message' && owner[1] === 'coordinatorUsage' && sessionId === owner[0].coordinatorSessionId) {
        const usage = event.data.usage
        owner[0].coordinatorContext = (usage.inputTokens ?? 0) + (usage.cacheReadTokens ?? 0) + (usage.cacheWriteTokens ?? 0)
      }
    }
    const { oldest } = periodDays(Date.now())
    for (const days of [spend, coordinatorSpend]) for (const day of Object.keys(days ?? {})) if (day < oldest) delete days[day]
    cursor.seq = Math.max(cursor.seq, ...fresh.map((event) => event.seq))
    store.save()
    if (project === undefined) return
    alertBudgets(project)
    // Whether or not the coordinator is live; it stays paused until the owner resumes it (0126 row 12).
    // A rollover cannot be paused; the first fold after it ends pauses the project (0127 p2#9).
    const [reached] = app.valueOf(project, 'pauseAtBudget') && project.archivedAt === undefined && project.pausedAt === undefined && project.rollover === undefined ? budgetsReached(project) : []
    if (reached !== undefined) app.pauseProject(project.id, `${reached.period} budget`)
  }

  /**
   * Tell the coordinator once per budget, period and level: at 80% and at the cap. Levels are recorded before they are
   * sent, so a restart or a recount never sends one twice (0119 row 7).
   */
  function alertBudgets(project) {
    const { today, week, oldest } = periodDays(Date.now())
    for (const key of Object.keys(project.budgetAlerts ?? {})) if (key.slice(key.indexOf(':') + 1) < oldest) delete project.budgetAlerts[key]
    const budget = app.budgetOf(project)
    if ((budget.daily === undefined && budget.weekly === undefined) || app.liveCoordinator(project) === undefined) return
    const spend = projectSpend(project)
    const sent = (project.budgetAlerts ??= {})
    for (const [period, key, spent, limit] of [['daily', `daily:${today}`, spend.today.cost, budget.daily], ['weekly', `weekly:${week[0]}`, spend.week.cost, budget.weekly]]) {
      const level = limit === undefined ? undefined : spent >= limit ? 'cap' : spent >= 0.8 * limit ? 'soft' : undefined
      if (level === undefined || sent[key] === 'cap' || sent[key] === level) continue
      sent[key] = level
      // On disk before it is sent, so a crash never sends it twice.
      store.save()
      store.flush()
      app.tellCoordinator(project, level === 'cap' && app.valueOf(project, 'pauseAtBudget')
        ? `Budget: project ${project.name} has reached its ${usd(limit)} ${period} budget (${usd(spent)}). The project is paused until the owner resumes it. Tell the owner.`
        : level === 'cap'
        ? `Budget: project ${project.name} has reached its ${usd(limit)} ${period} budget (${usd(spent)}). New threads are refused until ${period === 'daily' ? 'tomorrow' : 'Monday'}; running threads go on. Tell the owner.`
        : `Budget: project ${project.name} has spent ${usd(spent)} of its ${usd(limit)} ${period} budget (${Math.floor((100 * spent) / limit)}%). Finish what is running and start nothing new without asking the owner.`)
    }
  }

  /** Tell the coordinator once when a thread spends past runawayUsd without reporting; its next report rearms it (0119 row 8). */
  function alertRunaway(sessionId, thread) {
    const project = store.data.projects[thread.projectId]
    const limit = app.valueOf(project, 'runawayUsd')
    if (!(limit > 0) || thread.runawayAlerted || app.liveCoordinator(project) === undefined) return
    const { cost } = pricedCost(store.data.prices, thread.unreported)
    if (cost <= limit) return
    thread.runawayAlerted = true
    store.save()
    store.flush()
    app.tellCoordinator(project, `Thread ${thread.branch} (${sessionId}) has spent ${usd(cost)} since its last report without reporting. Check on it with ${MESSAGE_TOOL}; if it does not answer, ask the owner to stop it.`)
  }

  /**
   * Hours changed: clear every ledger, read every tracked log again from the start (0106 row 11). A fold in flight sees
   * the generation move and drops what it read.
   */
  app.generation = 0
  /** The recount running now, or the last one done: a report waits for it (0106 row 10). */
  app.recounting = Promise.resolve()
  /** What each thread had used when the recount running now began: its ledger is short until that ends (0173 row 18). */
  const before = new Map()
  function recountUsage() {
    const mine = app.generation += 1
    for (const thread of Object.values(store.data.threads)) before.set(thread, Math.max(before.get(thread) ?? 0, allTokens(thread.usage)))
    for (const thread of Object.values(store.data.threads)) {
      delete thread.usage
      delete thread.unreported
    }
    for (const project of Object.values(store.data.projects)) {
      delete project.coordinatorUsage
      delete project.spend
      delete project.coordinatorSpend
    }
    for (const cursor of Object.values(store.data.usageCursors)) {
      cursor.seq = -1
      delete cursor.sold
    }
    store.save()
    app.recounting = Object.keys(store.data.usageCursors).reduce((chain, id) => chain.then(() => catchUp(id)), Promise.resolve()).then(() => {
      if (app.generation === mine) before.clear()
    })
    return app.recounting
  }

  /**
   * Coordinators' spend by day came after their calls were folded (0128 p1#6): count, once, every coordinator call up
   * to each log's cursor from the logs, by day; later calls are folded by foldNew as they come (0128 p0#10).
   */
  function countCoordinatorSpend() {
    const started = app.generation
    const { oldest } = periodDays(Date.now())
    // Synchronously, so no fold lands between clearing and where each count stops.
    for (const project of Object.values(store.data.projects)) delete project.coordinatorSpend
    const counts = Object.entries(store.data.usageCursors).filter(([, cursor]) => rootOwner(cursor.root)?.[1] === 'coordinatorUsage')
      .map(([id, cursor]) => ({ id, cursor, upTo: cursor.seq }))
      .map(async ({ id, cursor, upTo }) => {
        const events = (await newer(id, cursor, -1)).filter((event) => event.seq <= upTo), seen = {}
        const owner = rootOwner(cursor.root)
        // A recount since rebuilds coordinatorSpend itself.
        if (app.generation !== started || owner?.[1] !== 'coordinatorUsage') return
        for (const event of events) {
          const call = callOf(store.data.prices, event, seen)
          if (call !== undefined && localDay(event.time) >= oldest) foldUsage((owner[0].coordinatorSpend ??= {})[localDay(event.time)] ??= {}, call.model, call.period, call.usage)
        }
      }).map((count) => count.catch((error) => ctx.logger?.warn?.(`hookah-projects: a coordinator's past spend not counted: ${error?.message ?? error}`)))
    return Promise.all(counts).then(() => {
      store.data.coordinatorSpendCounted = true
      store.save()
    })
  }

  /** [seq, tokens] of each call by session until a ledger has it, which is when its turn ends, up to 100 calls later (0173 p3). */
  const uncounted = new Map()
  /** Every token a task has used: its thread, the threads it was escalated from, and the subagents of them all (0173 row 18). */
  function tokensOf(thread) {
    const chain = app.chainOf(thread)
    let tokens = chain.reduce((sum, t) => sum + Math.max(allTokens(t.usage), before.get(t) ?? 0), 0)
    for (const [id, calls] of uncounted) {
      const cursor = store.data.usageCursors[id]
      if (chain.includes(store.data.threads[cursor?.root])) for (const [seq, n] of calls) if (seq > cursor.seq) tokens += n
    }
    return tokens
  }

  function countCalls() {
    ctx.on('session/event', (session, event) => {
      if (cursorOf(session.id) === undefined) return
      // Only its tokens count here, whoever sold them.
      const call = callOf(store.data.prices, event, {})
      if (call !== undefined) {
        const one = {}
        foldUsage(one, call.model, call.period, call.usage)
        uncounted.set(session.id, [...uncounted.get(session.id) ?? [], [event.seq, allTokens(one)]])
      }
      if (event.type !== 'turn/end') return
      catchUp(session.id).then(() => {
        const left = (uncounted.get(session.id) ?? []).filter(([seq]) => seq > (store.data.usageCursors[session.id]?.seq ?? Infinity))
        if (left.length > 0) uncounted.set(session.id, left)
        else uncounted.delete(session.id)
      })
    })
    ctx.on('subagent/start', ({ id, parentSessionId }) => {
      const parent = cursorOf(parentSessionId)
      if (parent === undefined || store.data.usageCursors[id] !== undefined) return
      // startedAt lets a reload's stop be found later; older cursors are never read for it (0131 row 9).
      store.data.usageCursors[id] = { root: parent.root, parent: parentSessionId, seq: -1, startedAt: Date.now() }
      store.save()
    })
  }

  function countEarlier() {
    ctx.on('subagent/end', ({ id }) => {
      if (store.data.usageCursors[id] === undefined) return
      // A subagent of a thread ended mid-turn: the thread has not reported what it spent (0119 row 8).
      catchUp(id).then(() => {
        const root = store.data.usageCursors[id]?.root
        const thread = store.data.threads[root]
        if (thread !== undefined && thread.removedAt === undefined) alertRunaway(root, thread)
      })
    })
    // At start, every root and every subagent already seen, one session at a time.
    ctx.inject(['sessionController'], () => {
      // Spend per day came after the ledgers: a store that folded calls before it is recounted once, so the budgets see them (0119 row 1).
      const folded = Object.values(store.data.usageCursors).some((cursor) => cursor.seq >= 0)
      const unspent = store.data.spendCounted !== true && folded
      store.data.spendCounted = true
      // The recount covers the coordinators' part too; a store with nothing folded has nothing to count.
      const uncounted = store.data.coordinatorSpendCounted !== true && folded && !unspent
      if (!uncounted) store.data.coordinatorSpendCounted = true
      const roots = [...Object.keys(store.data.threads), ...Object.values(store.data.projects).map((p) => p.coordinatorSessionId)]
      const ids = new Set([...roots.filter((id) => id !== undefined && cursorOf(id) !== undefined), ...Object.keys(store.data.usageCursors)])
      if (unspent) return void recountUsage()
      if (uncounted) countCoordinatorSpend()
      store.save()
      ;[...ids].reduce((chain, id) => chain.then(() => catchUp(id)), Promise.resolve())
    })
  }

  /**
   * The last 7 local days, oldest first, each { day, cost, cacheShare, hit, input }: cacheShare a whole percent of input tokens
   * read from cache, null on a day with none (0128 row 22).
   */
  function lastDays(project, now = Date.now()) {
    const date = new Date(now)
    const { prices } = store.data
    return Array.from({ length: 7 }, (_, i) => {
      const day = localDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + i - 6))
      const buckets = Object.values(project.spend?.[day] ?? {}).flatMap((periods) => Object.values(periods))
      const input = buckets.reduce((n, b) => n + b.miss + b.hit + b.write, 0)
      const hit = buckets.reduce((n, b) => n + b.hit, 0)
      return { day, cost: pricedCost(prices, project.spend?.[day]).cost, coordinator: pricedCost(prices, project.coordinatorSpend?.[day]).cost,
        cacheShare: input > 0 ? Math.floor((100 * hit) / input) : null, hit, input }
    })
  }

  /** Today's and this week's spend, each { cost, unpriced } with unpriced models at $0 (0119 row 2). */
  function projectSpend(project, now = Date.now()) {
    const { today, week } = periodDays(now)
    const { prices } = store.data
    return { today: pricedCost(prices, project.spend?.[today]), week: pricedCost(prices, ...week.map((day) => project.spend?.[day])) }
  }

  /** The project's budgets its spend has reached, daily first: [{ period, spent, budget }] (0119 rows 5, 6). */
  function budgetsReached(project) {
    const budget = app.budgetOf(project)
    if (budget.daily === undefined && budget.weekly === undefined) return []
    const spend = projectSpend(project)
    return [['daily', spend.today.cost, budget.daily], ['weekly', spend.week.cost, budget.weekly]]
      .filter(([, spent, limit]) => limit !== undefined && spent >= limit).map(([period, spent, limit]) => ({ period, spent, budget: limit }))
  }

  const usd = (n) => `$${n.toFixed(2)}`

  /** The coordinator starts no thread past a budget (0119 row 5). */
  function checkBudgets(project) {
    const [reached] = budgetsReached(project)
    if (reached === undefined) return
    throw new Error(reached.period === 'daily'
      ? `project ${project.id} has spent ${usd(reached.spent)} of its ${usd(reached.budget)} daily budget; new threads wait until tomorrow or until the owner raises it`
      : `project ${project.id} has spent ${usd(reached.spent)} of its ${usd(reached.budget)} weekly budget; new threads wait until Monday or until the owner raises it`)
  }

  /** The project's threads created on today's local day, removed ones included (0126 row 11). */
  function threadsToday(project) {
    const today = localDay(Date.now())
    return Object.values(store.data.threads).filter((t) => t.projectId === project.id && localDay(t.createdAt) === today).length
  }

  /** The coordinator starts no thread past the project's threads per day (0126 row 11). */
  function checkThreadCap(project) {
    const cap = app.valueOf(project, 'maxThreadsPerDay')
    const n = cap === null ? 0 : threadsToday(project)
    if (cap !== null && n >= cap) {
      throw new Error(`project ${project.id} has started ${n} threads today, its cap of ${cap}; new threads wait until tomorrow or until the owner raises it`)
    }
  }

  /**
   * The owner's spawn goes ahead past a budget or the threads per day, with this warning (0119 row 6, 0126 row 11). It is
   * read after the spawn, so the thread it started counts: over the cap means more than the cap.
   */
  function budgetWarning(projectId) {
    const project = store.data.projects[projectId]
    const notes = project === undefined ? [] : budgetsReached(project).map((r) => `over budget: ${usd(r.spent)} of ${usd(r.budget)} ${r.period === 'daily' ? 'today' : 'this week'}`)
    const cap = project === undefined ? null : app.valueOf(project, 'maxThreadsPerDay'), n = cap === null ? 0 : threadsToday(project)
    if (cap !== null && n > cap) notes.push(`over the daily thread cap: ${n} of ${cap}`)
    return notes.length === 0 ? undefined : notes.join('; ')
  }

  Object.assign(app, {
    watchPrices, rootOwner, catching, catchUp, tokensOf, alertRunaway, recountUsage, lastDays, projectSpend, usd,
    checkBudgets, checkThreadCap, budgetWarning, countCalls, countEarlier, kindOf,
  })
}
