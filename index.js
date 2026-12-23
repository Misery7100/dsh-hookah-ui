// Host face. The plugin's look is browser-only; at startup this checks that
// the package copies (forks/<pkg>) were built for the dsh that is running,
// since cordis.patch.yml quietly keeps stock dsh when they were not
// (spec 0004 row 6).
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const copies = createRequire(import.meta.url)('./lib/copies.cjs')

const COPIES = ['dsh-client-ui-conversation', 'dsh-client-ui-session-panel', 'dsh-client-ui-user-questions', 'dsh-client-ui-workspace', 'dsh-client-ui-chat', 'dsh-client-ui-deliverables', 'dsh-client-ui-model-selection']
const LOOK = 'so the composer, session panel, question card, sidebar, turn work and model menu show stock dsh'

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

export function apply() {
  const warning = updateWarning(new URL('./forks/', import.meta.url))
  if (warning) console.warn(warning)
}
