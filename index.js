// Host face. The plugin's look is browser-only; at startup this checks that
// the package copies (forks/<pkg>) were built for the dsh that is running,
// since cordis.patch.yml quietly keeps stock dsh when they were not
// (spec 0004 row 6).
import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const COPIES = ['dsh-client-ui-conversation', 'dsh-client-ui-session-panel', 'dsh-client-ui-user-questions', 'dsh-client-ui-workspace']
const LOOK = 'so the composer, session panel, question card and sidebar show stock dsh'

/**
 * The startup warning for the copies in `forks`, or null when all match.
 * @param {URL} forks - the folder holding the copies.
 * @returns {string | null} the warning text.
 */
export function updateWarning(forks) {
  const fix = `Run npm run build in ${dirname(fileURLToPath(forks))}, then restart dsh.`
  for (const pkg of COPIES) {
    let upstream
    try { upstream = JSON.parse(readFileSync(new URL(`${pkg}/upstream.json`, forks), 'utf8')) } catch {
      return `dsh-hookah-ui: the package copies are not built, ${LOOK}. ${fix}`
    }
    let installed = 'another version'
    try { installed = JSON.parse(readFileSync(upstream.manifest, 'utf8')).version } catch {}
    if (installed !== upstream.version) {
      return `dsh-hookah-ui: the package copies were built for dsh ${upstream.version}, but dsh ${installed} is running, ${LOOK}. ${fix}`
    }
  }
  return null
}

export function apply() {
  const warning = updateWarning(new URL('./forks/', import.meta.url))
  if (warning) console.warn(warning)
}
