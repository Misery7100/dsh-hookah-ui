// Spec 0035 rows 2, 3: plugins' entries around the input field, and what their rows are called.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-conversation/src/client/skeleton/plugin-entries.ts'], bundle: true, format: 'esm', write: false })
const { packageName, pluginEntries } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

test('a package name reads as a name', () => {
  const names = { 'dsh-artifact-studio': 'Artifact studio', '@krtclcdy/tersio': 'Tersio', '@local/qwen-quota-chip': 'Qwen quota', '@pkc278/dsh-balance': 'Balance', 'dsh-plugin': 'Plugin', 'dsh-chip': 'Chip', '@x/dsh-client-ui-notes_plugin': 'Notes plugin' }
  for (const [pkg, name] of Object.entries(names)) assert.equal(packageName(pkg), name, pkg)
})

test('entries keep the slot\'s order, take a registered label, and tell dsh\'s own apart', () => {
  const entries = [
    { options: { id: 'b', order: 5 }, module: 'dsh-artifact-studio' },
    { options: { id: 'a' }, module: '@deepseek-ai/dsh-client-ui-agent-preset' },
    { options: { id: 'c', order: 9 }, module: '@pkc278/dsh-balance', label: 'Kontostand' },
    { options: { id: 'loose-one', order: 9 } },
    { options: { key: 'no id' }, module: 'x' },
  ]
  assert.deepEqual(pluginEntries('conversation.input.left', entries, entry => entry.label).map(entry => [entry.id, entry.name, entry.own]), [
    ['a', 'Agent preset', true], ['b', 'Artifact studio', false], ['c', 'Kontostand', false], ['loose-one', 'Loose one', false],
  ])
})
