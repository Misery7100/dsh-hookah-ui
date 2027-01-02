// Host face: teaches the agent to write interactive replies (spec 0031 rows 6-7),
// which the browser half draws. The look itself is browser-only; at startup this checks that
// the package copies (forks/<pkg>) were built for the dsh that is running,
// since cordis.patch.yml quietly keeps stock dsh when they were not
// (spec 0004 row 6).
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { hostname } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { artifactNames, gateway, gatewayKey, nameKey } from './gateway.js'
import { chat } from './chat.js'
import { sessionFiles } from './session-files.js'
import { sessionSpeed } from './session-speed.js'

const copies = createRequire(import.meta.url)('./copies.cjs')

const COPIES = ['dsh-client-ui-conversation', 'dsh-client-ui-plugin-manager', 'dsh-client-ui-session-panel', 'dsh-client-ui-user-questions', 'dsh-client-ui-workspace', 'dsh-client-ui-chat', 'dsh-client-ui-deliverables', 'dsh-client-ui-model-selection', 'dsh-client-ui-approval', 'dsh-client-ui-sidebar-browser', 'dsh-client-ui-layout', 'dsh-client-ui-sidebar', 'dsh-client-ui-input-trigger', 'dsh-client-input-trigger']
const LOOK = 'so the composer, session panel, question and approval cards, sidebar, turn work, model menu and Plugins page show stock dsh'

/**
 * The startup warning for the copies in `forks`, or null when all match.
 * @param {URL} forks - the folder holding the copies.
 * @param {(pkg: string) => string | null} installed - the running dsh's version of a stock package.
 * @returns {string | null} the warning text.
 */
export function updateWarning(forks, installed = pkg => copies.installed(pkg)) {
  // A checkout has the build scripts; an npm install does not (spec 0007 row 5).
  const checkout = existsSync(new URL('../../../build/index.mjs', forks))
  const fix = `Run npm run build in ${dirname(fileURLToPath(new URL('../../', forks)))}, then restart dsh.`
  for (const pkg of COPIES) {
    let upstream
    try { upstream = JSON.parse(readFileSync(new URL(`${pkg}/upstream.json`, forks), 'utf8')) } catch {
      return checkout
        ? `hookah-harness: the package copies are not built, ${LOOK}. ${fix}`
        : `hookah-harness: this install has no package copies, ${LOOK}. Install hookah-harness from npm, which ships them built.`
    }
    const found = installed(pkg)
    const running = found ?? 'another version'
    if (running !== upstream.version) {
      const dsh = found ? `dsh ${found}` : null
      return checkout
        ? `hookah-harness: the package copies were built for dsh ${upstream.version}, but dsh ${running} is running, ${LOOK}. ${fix}`
        : `hookah-harness: this release's package copies were built for dsh ${upstream.version}, but ${dsh ?? 'another dsh version'} is running, ${LOOK}. Update hookah-harness to a release built for ${dsh ?? 'your dsh'}.`
    }
  }
  return null
}

/** dsh packages with settings that run as our copies. */
const SETTINGS = ['ui-chat', 'ui-conversation', 'ui-workspace']

/**
 * Keep the settings of dsh's own rows in use while our copies run in their place. dsh reads and saves a setting under
 * the running row, `<id>-copy`; dsh's row keeps what was saved before the plugin came, and runs again when the copies
 * do not match dsh. So its row is the one that counts: a copy starts with its config, whatever its own row held, and
 * every change goes back to it.
 * @param {{ entries: () => { options: { id: string, config?: object }, fiber?: object }[], editRow: (row: object, change: () => object) => Promise<void> }} editor - dsh's config editor.
 * @param {(error: unknown) => void} failed - told of a row that could not be written; the others go on.
 * @returns {{ start: () => Promise<void>, changed: (id: string) => Promise<void> }} the first run, and what to do when a row's settings changed.
 */
export function shareSettings(editor, failed = () => {}) {
  const rows = (id) => {
    const find = name => editor.entries().find(row => row.options.id === name)
    const stock = find(id)
    const copy = find(`${id}-copy`)
    // No copy that runs, nothing to share: dsh's own row does its work.
    return stock === undefined || copy?.fiber === undefined ? undefined : { stock, copy }
  }
  const same = (a, b) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {})
  return {
    async start() {
      for (const id of SETTINGS) {
        const pair = rows(id)
        if (pair === undefined) continue
        if (same(pair.copy.options.config, pair.stock.options.config)) continue
        const config = structuredClone(pair.stock.options.config ?? {})
        // Written, not only set: dsh puts every row back to its files whenever one setting is saved.
        try { await editor.editRow(pair.copy, () => config) } catch (error) { failed(error) }
      }
    },
    async changed(id) {
      const pair = id.endsWith('-copy') && SETTINGS.includes(id.slice(0, -5)) ? rows(id.slice(0, -5)) : undefined
      if (pair === undefined || same(pair.copy.options.config, pair.stock.options.config)) return
      const config = structuredClone(pair.copy.options.config ?? {})
      try { await editor.editRow(pair.stock, () => config) } catch (error) { failed(error) }
    },
  }
}

/**
 * What dsh's page is as an app: its icons, and the manifest that names it (spec 0042 row 29). dsh keeps them outside the
 * page, so the browser half cannot reach them; a route of the same name comes before dsh's own file. Like that file they
 * are for anyone, since a phone asks for them without the sign-in; dsh still checks the host and the site that ask.
 * The touch icon has a second drawing, which the browser half asks for with ?dark (client/tab.js).
 * @param {URL} dir - the folder that holds them.
 * @returns {{ kind: 'exact', path: string, auth: 'anonymous', resource: () => Response }[]} routes for dsh's web server; for a file that is not there none, so dsh's own stays.
 */
export function homeScreen(dir) {
  return ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest'].flatMap((name) => {
    let body
    try { body = readFileSync(new URL(name, dir)) } catch { return [] }
    let dark
    if (name === 'apple-touch-icon.png') try { dark = readFileSync(new URL('apple-touch-icon-dark.png', dir)) } catch { /* the light one is for both */ }
    const headers = { 'content-type': name.endsWith('.png') ? 'image/png' : 'application/manifest+json', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }
    return [{ kind: 'exact', path: `/${name}`, auth: 'anonymous', resource: (request) => new Response(dark !== undefined && new URL(request.url).search === '?dark' ? dark : body, { headers }) }]
  })
}

const WHEN = {
  useful: 'Use one where it says more than prose: figures to compare, a trend, a table of four rows or more, progress. Otherwise reply as usual.',
  asked: 'Use one only when the user asks for a chart, a table, a form or another interactive view. Otherwise reply as usual.',
}

/**
 * What the agent is told about interactive replies. Not the kinds choice and choices (spec 0031 row 23): with them it
 * asked in a reply what it should have asked with dsh's question tool, and nothing said that it waits. They are still drawn.
 * @param {'useful' | 'asked' | 'off'} mode - the setting.
 * @returns {string} the section's text, empty when they are off.
 */
export const instructions = mode => WHEN[mode] === undefined ? '' : `# Interactive replies

The client draws a fenced code block with the language hookah-ui as live interface inside your reply. ${WHEN[mode]} In a reply with a block, say the main point in prose too, without repeating what the block shows.

It holds plain lines, no JSON or HTML. An empty line separates parts. A part's first line is its kind and an optional title; every further line is a row, its cells separated by " | " (a bar inside a cell: \\| or in \`code\`). Cells may hold \`code\`, **bold** and [web links](https://...), with files as \`code\`, and may start with (ok), (warn), (bad), (run) or (off) for a coloured dot.

\`\`\`hookah-ui
numbers
Failures | 3 | -8 good

line Failures per night
 | This week | Last week
Mon | 1 | 2
Tue | 0 | 1

table
Suite | Seconds | State
login | 12.4 | (warn) Flaky
\`\`\`

Kinds:
- numbers: label | value | change, ending in good or bad
- line, columns (upright bars), bars (lying, for long labels): label | value; with 2 to 4 series the first row names them
- table (sorts and filters itself), compare: the first row is the head
- steps: [x] done, [~] running, [!] failed or [ ] next, then | detail
- facts: name | value
- tabs: a line "== name" opens a tab, the lines below are its commands or code, shown as written
- note: title and text; "note (warn) Title" for a warning
- form, for values to set, with these fields only: Label | pick | a | *b; Label | number | min | max | start | step; Label | switch | on; Label | text | hint; Label | date | 2026-01-31; send | Button

Apart from a form, a block does not ask. When the user has to choose, confirm or decide something, call the tool ask_user_question, not a block and not a list in prose, even when it is the last thing in your turn: only the tool marks the session as waiting for them. If you do not have it, ask one plain question. Use a form only for several values the tool cannot take, such as numbers, dates or switches; put it last and end your turn. A sent form comes back as a message with a hookah-ui block of the kind answer, one "question | answer" row each (— for nothing); go on from it. Never ask for passwords, keys or tokens in a form.`

// The schema library of the running dsh, as in the package copies; without it (a test, another host) there is no
// setting and the default holds.
const z = await (async () => (await import(copies.dshImport('@deepseek-ai/schemastery'))).default)().catch(() => undefined)

/** The setting 'Interactive replies' in Settings, Hookah Harness, Look; read at every turn. Another value counts as none. */
export const Config = z?.object({
  replies: z.union(['useful', 'asked', 'off']).loose().volatile(),
  /** The other plugins that keep their own look, 'requests', 'insights' or 'artifacts' (spec 0051 row 17; client/restyle.js). */
  stockLook: z.array(z.string()).volatile(),
  /** Whether the session panel has dsh's section Environment, which the line under the field makes needless (spec 0045). */
  environment: z.boolean().volatile(),
  /** Whether the sidebar's mode Code shows the sessions of projects too (spec 0163 row 13). */
  projectSessions: z.boolean().volatile(),
  /** Whether there is the mode Code (spec 0163 row 13); it is there anyway while it would be the only one. */
  code: z.boolean().volatile(),
  /** The mode Chat (spec 0163 rows 12, 13; host/chat.js): there unless it is off, its folders, that of new chats first. */
  chat: z.boolean().volatile(),
  chatFolders: z.array(z.string()).volatile(),
  /** Whether new chats have files and commands, dsh's preset 'standard' instead of 'chat' (host/preset.js). */
  chatTools: z.boolean().volatile(),
  /** The mode a new window starts in, 'last' when not set. */
  openAt: z.union(['last', 'code', 'chat', 'projects']).loose().volatile(),
  /** What the reader has unpinned in the sidebar and in the views' menu (spec 0046 row 1; client/pins.js). */
  unpinnedPanels: z.array(z.string()).volatile(),
  unpinnedViews: z.array(z.string()).volatile(),
  /** The names of artifacts when dsh is open under a domain, '*.dsh.example.com' (spec 0041); set in cordis.patch.yml. */
  artifactNames: z.any(),
})
// Spec 0039: the projection's schemas have to be the running dsh's own.
const zod = await (async () => (await import(copies.dshImport('zod'))).z)().catch(() => undefined)
// Without the schema dsh hands over the value as it was saved.
const saved = replies => typeof replies?.get === 'function' ? replies.get() : replies

// Spec 0036 row 11: the page's first frame. An install without it starts as dsh does.
const splash = (() => { try { return JSON.parse(readFileSync(new URL('../lib/splash.json', import.meta.url), 'utf8')) } catch { return [] } })()

export function apply(ctx, config) {
  const warning = updateWarning(new URL('../forks/', import.meta.url))
  if (warning) console.warn(warning)
  const profile = ctx.get('profileContext')
  // First in the table: dsh's own scripts there hold the page back until they have run. Then which dsh this is, for the
  // sidebar's foot (spec 0042 row 37), only for who is signed in: a computer's name is nobody else's.
  ctx.on('webserver/index-inject', (table, peer) => {
    table.unshift(...splash, ...peer?.principal?.kind === 'owner' ? [{ kind: 'global', name: '__HOOKAH_UI_HERE__', value: { host: hostname().split('.')[0], profile: profile?.name } }] : [])
  })
  if (profile !== undefined) chat(ctx, config, profile.home)
  // Routes come after what listens to every request, so an artifact's page keeps its own files of these names.
  for (const route of homeScreen(new URL('../home/', import.meta.url))) ctx.inject(['webServer'], c => c.effect(() => c.webServer.register(route)))
  // The pages of Open Artifacts through dsh's own port (spec 0041), where that plugin is installed.
  if (profile !== undefined && existsSync(join(profile.dir, 'node_modules/dsh-open-artifacts'))) {
    const key = gatewayKey(profile.home)
    const live = (path, handler) => ctx.inject(['webServer'], c => c.effect(() => c.webServer.registerUpgrade({ path, handler, auth: 'anonymous' })))
    const names = artifactNames(config?.artifactNames, text => console.warn(text))
    // dsh's own check, as it stands before its pages: a sign-out there ends it here.
    const signedIn = (headers, socket) => {
      const web = ctx.get('webServer')
      const admission = web && ctx.bail(web, 'webserver/authorize', { headers, method: 'GET', url: new URL('http://dsh.invalid/'), transport: 'http', socket }, 'required')
      return admission?.kind === 'allow' && admission.peer?.principal?.kind === 'owner'
    }
    const { request, authorize } = gateway({ key, live, names, signedIn, coloured: () => !(saved(config?.stockLook) ?? []).includes('artifacts') })
    ctx.on('webserver/request', request, { prepend: true })
    ctx.on('webserver/authorize', authorize, { prepend: true })
    // The way in is the owner's: nobody else's page is told its name.
    ctx.on('webserver/index-inject', (table, peer) => {
      if (peer?.principal?.kind === 'owner') table.unshift({ kind: 'global', name: '__HOOKAH_UI_GATEWAY__', value: { name: nameKey(key, 'open-artifacts'), host: names?.hostOf('open-artifacts') } })
    })
  }
  ctx.inject(['systemPrompt'], c => c.systemPrompt.section({
    name: 'hookah-ui:interactive-replies',
    order: c.systemPrompt.getSectionOrder('DELIVERABLE_FILE_REFERENCES') + 1,
    interpolate: false,
    // A subagent answers to an agent, not to a reader.
    text: ({ session }) => session?.header.origin === 'subagent' ? '' : instructions(['asked', 'off'].includes(saved(config?.replies)) ? saved(config.replies) : 'useful'),
    retirement: 'The instructions for hookah-ui code blocks no longer apply: do not write them.',
  }))
  // What the session panel lists as Outputs and Sources (spec 0039).
  if (zod !== undefined) {
    ctx.inject(['sessionProjections'], async (c) => { await c.sessionProjections.register(sessionSpeed(zod)) })
    ctx.inject(['sessionProjections', 'attachments'], async (c) => {
      await c.sessionProjections.register(sessionFiles(zod, (ref) => {
        // An imported chat names files that were never saved here.
        const path = c.attachments.fileHostPath(ref)
        return path !== undefined && existsSync(path) ? path : undefined
      }))
    })
  }
  ctx.inject(['configEditor', 'settings', 'loader'], (c) => {
    const share = shareSettings(c.configEditor, (error) => {
      c.logger?.warn('hookah-harness: a setting could not be written to its other row: %s', error?.message ?? error)
    })
    // dsh refuses a write asked for from inside another one: it announces a change there, and a plugin that is
    // installed or switched on starts there. These wait for their turn outside it.
    const outside = run => c.get('hmr')?.executing?.exit?.(run) ?? run()
    // Only once the copies run; until they carry the saved values, nothing goes back to dsh's rows.
    let started = false
    void outside(async () => { await c.loader.await(); await share.start(); started = true })
    c.on('settings/document-updated', (id) => { if (started) void outside(() => share.changed(id)) })
  })
  // The setting has its row on the package's page, so no page of its own.
  ctx.inject(['settings'], c => c.effect(() => c.settings.configure({ auto: false }, ctx.fiber)))
}
