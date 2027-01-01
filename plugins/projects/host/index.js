/** Host half of Hookah: takes the data folder, puts the parts together, and starts them. */
import { homedir } from 'node:os'
import { join } from 'node:path'
import { json } from './common.js'
import { holdFolder } from './lock.js'
import { openStore } from './store.js'
import { values } from './values.js'
import { projects } from './projects.js'
import { memory } from './memory.js'
import { said } from './said.js'
import { models } from './models.js'
import { threads } from './threads.js'
import { checkout } from './checkout.js'
import { clones } from './clones.js'
import { coordinator } from './coordinator.js'
import { recovery } from './recovery.js'
import { reports } from './reports.js'
import { checks } from './checks.js'
import { reviews } from './reviews.js'
import { spend } from './spend.js'
import { pulls } from './pulls.js'
import { requests } from './requests.js'
import { agents } from './agents.js'
import { routes } from './routes.js'

// A locally linked bundle may not resolve DSH packages; apply() applies the same defaults without the schema.
let z
try {
  z = (await import('@deepseek-ai/schemastery')).default
} catch {}

const DEFAULTS = { root: join(homedir(), '.dsh', 'hookah-harness', 'projects'), memoryMaxChars: 8000, rulesMaxChars: 8000, refreshMs: 5000, wakeSummaryChars: 6000, maxOpenThreads: 5, checkTimeoutMs: 600000, checkRetries: 2 }

export const Config = z?.object({
  root: z.string().default(DEFAULTS.root).description('Directory holding store.json and per-project memory files.'),
  memoryMaxChars: z.natural().default(DEFAULTS.memoryMaxChars).description('Longest project memory injected into a session, in characters; longer files are cut.'),
  rulesMaxChars: z.natural().default(DEFAULTS.rulesMaxChars).description('Longest project standing rules injected into a session, in characters; longer files are cut.'),
  refreshMs: z.natural().default(DEFAULTS.refreshMs).description('How often the open panel re-reads projects and threads, and the sidebar whose thread is whose, in milliseconds.'),
  wakeSummaryChars: z.natural().default(DEFAULTS.wakeSummaryChars).description('Longest thread result a coordinator receives in one report, in characters; longer text is cut.'),
  maxOpenThreads: z.natural().default(DEFAULTS.maxOpenThreads).description('Most open threads one project may have; a spawn past it is refused. 1 to 8.'),
  checkTimeoutMs: z.natural().default(DEFAULTS.checkTimeoutMs).description("Longest a project's check command may run when a thread reports done, in milliseconds."),
  checkRetries: z.natural().default(DEFAULTS.checkRetries).description('How many times one thread turn is sent back to fix a failed check before it reports the failure.'),
})

export const inject = ['agents']

/** How often a dsh that found the data folder in use asks for it again. */
const AGAIN_MS = 5000

export function apply(ctx, config) {
  const cfg = { ...DEFAULTS, ...config }
  const lock = holdFolder(cfg.root)
  if (lock.holder === undefined) return start(ctx, cfg, lock)
  // Another dsh works with this folder: nothing of projects runs here but the reason on the page, until it is free.
  const error = `another dsh (process ${lock.holder}) works with the projects in ${cfg.root}. Projects opens here once that one stops, or give this one a folder of its own (root).`
  ctx.logger?.warn?.(`hookah-projects: off, ${error}`)
  const waiting = ctx.inject(['webServer'], (ctx) => {
    ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/state', resource: async () => json({ error }, 503) }), 'hookah-projects: state route')
    ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: '/hookah/projects/owners', resource: async () => json({ refreshMs: cfg.refreshMs, owners: {} }) }), 'hookah-projects: owners route')
  })
  let gone = false
  const again = setInterval(async () => {
    const free = holdFolder(cfg.root)
    if (free.holder !== undefined) return
    clearInterval(again)
    await waiting?.dispose?.()
    if (gone) return free.release()
    try { start(ctx, cfg, free) } catch (failure) { ctx.logger?.warn?.(`hookah-projects: not started: ${failure?.message ?? failure}`) }
  }, cfg.lockAgainMs ?? AGAIN_MS)
  again.unref?.()
  ctx.effect(() => () => { gone = true; clearInterval(again) }, 'hookah-projects: wait for the folder')
}

/** The plugin itself, once the data folder is this process's own. */
function start(ctx, cfg, lock) {
  const store = (() => { try { return openStore(cfg.root) } catch (error) { lock.release(); throw error } })()
  ctx.effect(() => () => { store.close(); lock.release() }, 'hookah-projects: store flush')

  // A part adds what others call to app, and calls theirs through it.
  const app = { ctx, cfg, store }
  for (const part of [values, projects, memory, said, models, threads, checkout, clones, coordinator, recovery, reports, checks, reviews, spend, pulls, requests, agents, routes]) part(app)

  ctx.provide?.('hookahProjects', { kindOf: app.kindOf })

  // In this order: dsh calls the listeners of an event as they were added.
  app.giveMemory()
  app.keepEffort()
  app.readPresets()
  app.joinEarlier()
  app.endReviews()
  app.hearReviewers()
  app.equipAll()
  app.watchClones()
  app.watchQueue()
  app.watchRollovers()
  app.watchResolved()
  app.guardSteps()
  app.giveAfterSummary()
  app.watchTurns()
  app.watchThreads()
  app.guardStops()
  app.watchPrices()
  app.countCalls()
  app.watchCoordinators()
  app.countEarlier()
  app.findStops()
  app.sendPending()
  app.recover()
  app.watchPulls()
  app.shareRequests()
  app.serve()
}
