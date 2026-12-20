import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { updateWarning } from '../index.js'

const forks = (built, installed) => {
  const root = mkdtempSync(join(tmpdir(), 'claude-ui-'))
  for (const pkg of ['dsh-client-ui-conversation', 'dsh-client-ui-session-panel', 'dsh-client-ui-user-questions', 'dsh-client-ui-workspace']) {
    mkdirSync(join(root, 'forks', pkg), { recursive: true })
    const manifest = join(root, `${pkg}.json`)
    writeFileSync(manifest, JSON.stringify({ version: installed }))
    writeFileSync(join(root, 'forks', pkg, 'upstream.json'), JSON.stringify({ manifest, version: built }))
  }
  return pathToFileURL(join(root, 'forks/'))
}

test('copies built for the running dsh: no warning', () => {
  assert.equal(updateWarning(forks('0.3.0-rc.2', '0.3.0-rc.2')), null)
})

test('dsh updated: names both versions and the fix', () => {
  const text = updateWarning(forks('0.3.0-rc.2', '0.3.0-rc.3'))
  assert.match(text, /built for dsh 0\.3\.0-rc\.2, but dsh 0\.3\.0-rc\.3 is running/)
  assert.match(text, /Run npm run build in .+, then restart dsh\./)
})

test('copies never built: says so', () => {
  const root = mkdtempSync(join(tmpdir(), 'claude-ui-'))
  assert.match(updateWarning(pathToFileURL(join(root, 'forks/'))), /package copies are not built/)
})
