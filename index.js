// Host face: teaches the agent to write interactive replies (spec 0031 rows 6-7),
// which the browser half draws. The look itself is browser-only; at startup this checks that
// the package copies (forks/<pkg>) were built for the dsh that is running,
// since cordis.patch.yml quietly keeps stock dsh when they were not
// (spec 0004 row 6).
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const copies = createRequire(import.meta.url)('./lib/copies.cjs')

const COPIES = ['dsh-client-ui-conversation', 'dsh-client-ui-session-panel', 'dsh-client-ui-user-questions', 'dsh-client-ui-workspace', 'dsh-client-ui-chat', 'dsh-client-ui-deliverables', 'dsh-client-ui-model-selection', 'dsh-client-ui-approval']
const LOOK = 'so the composer, session panel, question and approval cards, sidebar, turn work and model menu show stock dsh'

/**
 * The startup warning for the copies in `forks`, or null when all match.
 * @param {URL} forks - the folder holding the copies.
 * @param {(pkg: string) => string | null} installed - the running dsh's version of a stock package.
 * @returns {string | null} the warning text.
 */
export function updateWarning(forks, installed = pkg => copies.installed(pkg)) {
  // A checkout has build.mjs beside forks/; an npm install does not (spec 0007 row 5).
  const checkout = existsSync(new URL('../build.mjs', forks))
  const fix = `Run npm run build in ${dirname(fileURLToPath(forks))}, then restart dsh.`
  for (const pkg of COPIES) {
    let upstream
    try { upstream = JSON.parse(readFileSync(new URL(`${pkg}/upstream.json`, forks), 'utf8')) } catch {
      return checkout
        ? `dsh-hookah-ui: the package copies are not built, ${LOOK}. ${fix}`
        : `dsh-hookah-ui: this install has no package copies, ${LOOK}. Install dsh-hookah-ui from npm, which ships them built.`
    }
    const found = installed(pkg)
    const running = found ?? 'another version'
    if (running !== upstream.version) {
      const dsh = found ? `dsh ${found}` : null
      return checkout
        ? `dsh-hookah-ui: the package copies were built for dsh ${upstream.version}, but dsh ${running} is running, ${LOOK}. ${fix}`
        : `dsh-hookah-ui: this release's package copies were built for dsh ${upstream.version}, but ${dsh ?? 'another dsh version'} is running, ${LOOK}. Update dsh-hookah-ui to a release built for ${dsh ?? 'your dsh'}.`
    }
  }
  return null
}

const WHEN = {
  useful: 'Use one where it says more than prose: figures to compare, a trend, a table of four rows or more, progress, a choice you offer. Otherwise reply as usual.',
  asked: 'Use one only when the user asks for a chart, a table, a form or another interactive view. Otherwise reply as usual.',
}

/**
 * What the agent is told about interactive replies.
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
- choice, choices: the title is the question, a row is option | description; one tap answers a choice, choices takes several
- form, with these fields only: Label | pick | a | *b; Label | number | min | max | start | step; Label | switch | on; Label | text | hint; Label | date | 2026-01-31; send | Button

What the user picks comes back as a message with a hookah-ui block of the kind answer, one "question | answer" row each (several picks as further cells, — for nothing); go on from it. Put a choice or form last and end your turn. If you cannot go on without the answer, use your question tool instead. Never ask for passwords, keys or tokens in a form.`

// The schema library of the running dsh, as in the package copies; without it (a test, another host) there is no
// setting and the default holds.
const z = await (async () => (await import(copies.dshImport('@deepseek-ai/schemastery'))).default)().catch(() => undefined)

/** The setting 'Interactive replies' in Settings, General; read at every turn. Another value counts as none. */
export const Config = z?.object({ replies: z.union(['useful', 'asked', 'off']).loose().volatile() })
// Without the schema dsh hands over the value as it was saved.
const saved = replies => typeof replies?.get === 'function' ? replies.get() : replies

export function apply(ctx, config) {
  const warning = updateWarning(new URL('./forks/', import.meta.url))
  if (warning) console.warn(warning)
  ctx.inject(['systemPrompt'], c => c.systemPrompt.section({
    name: 'hookah-ui:interactive-replies',
    order: c.systemPrompt.getSectionOrder('DELIVERABLE_FILE_REFERENCES') + 1,
    interpolate: false,
    // A subagent answers to an agent, not to a reader.
    text: ({ session }) => session?.header.origin === 'subagent' ? '' : instructions(['asked', 'off'].includes(saved(config?.replies)) ? saved(config.replies) : 'useful'),
    retirement: 'The instructions for hookah-ui code blocks no longer apply: do not write them.',
  }))
  // The setting has its own row in General, so no page of its own.
  ctx.inject(['settings'], c => c.effect(() => c.settings.configure({ auto: false }, ctx.fiber)))
}
