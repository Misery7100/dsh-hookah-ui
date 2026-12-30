import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { updateWarning } from '../host/index.js'

const checkedOut = root => { mkdirSync(join(root, 'build')); writeFileSync(join(root, 'build/index.mjs'), '') }

const forks = (built, { checkout = true } = {}) => {
  const root = mkdtempSync(join(tmpdir(), 'hookah-ui-'))
  if (checkout) checkedOut(root)
  for (const pkg of ['dsh-client-ui-conversation', 'dsh-client-ui-input-trigger', 'dsh-client-input-trigger', 'dsh-client-ui-plugin-manager', 'dsh-client-ui-session-panel', 'dsh-client-ui-user-questions', 'dsh-client-ui-workspace', 'dsh-client-ui-chat', 'dsh-client-ui-deliverables', 'dsh-client-ui-model-selection', 'dsh-client-ui-approval', 'dsh-client-ui-sidebar-browser', 'dsh-client-ui-layout', 'dsh-client-ui-sidebar']) {
    mkdirSync(join(root, 'plugins/ui/forks', pkg), { recursive: true })
    writeFileSync(join(root, 'plugins/ui/forks', pkg, 'upstream.json'), JSON.stringify({ version: built }))
  }
  return pathToFileURL(join(root, 'plugins/ui/forks/'))
}

test('copies built for the running dsh: no warning', () => {
  assert.equal(updateWarning(forks('0.3.0-rc.2'), () => '0.3.0-rc.2'), null)
})

test('dsh updated: names both versions and the fix', () => {
  const text = updateWarning(forks('0.3.0-rc.2'), () => '0.3.0-rc.3')
  assert.match(text, /built for dsh 0\.3\.0-rc\.2, but dsh 0\.3\.0-rc\.3 is running/)
  assert.match(text, /Run npm run build in \S+hookah-ui-\w+, then restart dsh\./)
})

test('copies never built: says so', () => {
  const root = mkdtempSync(join(tmpdir(), 'hookah-ui-'))
  checkedOut(root)
  assert.match(updateWarning(pathToFileURL(join(root, 'plugins/ui/forks/'))), /package copies are not built/)
})

test('installed from npm, dsh updated: asks for a matching release', () => {
  const text = updateWarning(forks('0.3.0-rc.2', { checkout: false }), () => '0.3.0-rc.3')
  assert.equal(text, "hookah-harness: this release's package copies were built for dsh 0.3.0-rc.2, but dsh 0.3.0-rc.3 is running, so the composer, session panel, question and approval cards, sidebar, turn work, model menu and Plugins page show stock dsh. Update hookah-harness to a release built for dsh 0.3.0-rc.3.")
})

test('installed without copies (from git): points to npm', () => {
  const root = mkdtempSync(join(tmpdir(), 'hookah-ui-'))
  assert.match(updateWarning(pathToFileURL(join(root, 'plugins/ui/forks/'))), /this install has no package copies, .+ Install hookah-harness from npm, which ships them built\.$/)
})

test('installed from npm, dsh version unreadable: no made-up version', () => {
  const text = updateWarning(forks('0.3.0-rc.2', { checkout: false }), () => null)
  assert.match(text, /but another dsh version is running, .+ Update hookah-harness to a release built for your dsh\.$/)
})
