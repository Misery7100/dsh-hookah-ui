// Spec 0168: what the Plugins page works out for itself.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-plugin-manager/src/client/hui-facts.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { catalogName, compareVersions, found, misfit, orderConnectors } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

test('versions stand in SemVer order, a prerelease before its release (row 6)', () => {
  const order = ['0.2.9', '0.3.0-alpha', '0.3.0-rc.2', '0.3.0-rc.10', '0.3.0-rc.10.1', '0.3.0', '0.10.0', '1.0.0']
  assert.deepEqual([...order].reverse().sort(compareVersions), order)
  assert.equal(compareVersions('1.0.0+a', '1.0.0+b'), 0)
})

test('a plugin that does not fit names the lowest dsh above yours that it accepts, or says there is none (row 6)', () => {
  const says = (...ranges) => misfit({ runtimeVersion: '0.3.0-rc.2', requirements: Object.fromEntries(ranges.map((range, i) => [`p${i}`, range])) })
  assert.equal(says('>=0.2.0-rc.2 || >=0.2.1-rc.2 || >=0.3.0-rc.5 || >=0.4.0-rc.1'), 'Needs dsh 0.3.0-rc.5')
  assert.equal(says('>=0.4.0-rc.1 <0.5.0'), 'Needs dsh 0.4.0-rc.1')
  assert.equal(says('^0.4.0'), 'Needs dsh 0.4.0')
  assert.equal(says('0.3.0'), 'Needs dsh 0.3.0')
  assert.deepEqual([says('>=0.4'), says('^0.4'), says('0.4.x'), says('1')], ['Needs dsh 0.4.0', 'Needs dsh 0.4.0', 'Needs dsh 0.4.0', 'Needs dsh 1.0.0'])
  assert.equal(says('>=0.4.0', '>=0.5.0'), 'Needs dsh 0.5.0', 'both have to hold')
  assert.equal(says('>=0.4.0-0'), 'Needs dsh 0.4.0')
  assert.equal(says('>=0.2.1-rc.2 <0.3.0'), 'Not for dsh 0.3.0-rc.2', 'an upper bound is not a version to get')
  assert.equal(says('<=0.3.0-rc.1'), 'Not for dsh 0.3.0-rc.2')
})

test('a catalog plugin titled by its repository shows its name and whose it is (row 5)', () => {
  assert.deepEqual(catalogName('dsh-x', 'someone/dsh-x', undefined), { title: 'dsh-x', author: 'someone' })
  assert.deepEqual(catalogName('@a/one', 'someone/many#packages/one', undefined), { title: 'one', author: 'someone' })
  assert.deepEqual(catalogName('dsh-x', 'someone/dsh-x', 'A Person'), { title: 'dsh-x', author: 'A Person' })
  assert.deepEqual(catalogName('dsh-x', 'A nice plugin', undefined), { title: 'A nice plugin', author: undefined })
  assert.deepEqual(catalogName('dsh-x', undefined, undefined), { title: 'dsh-x', author: undefined })
})

test('a search wants each of its words, in any text and any case (row 3)', () => {
  assert.equal(found('mcp SERV', 'Connectors', 'your own MCP servers'), true)
  assert.equal(found('mcp zebra', 'Connectors', 'your own MCP servers'), false)
  assert.equal(found('  ', undefined), true)
})

test('Notion and Linear lead the connectors, except in Chinese', () => {
  const ids = language => orderConnectors([{ id: 'feishu' }, { id: 'notion' }, { id: 'linear' }], language).map(({ id }) => id)
  assert.deepEqual([ids('en'), ids('zh')], [['notion', 'linear', 'feishu'], ['feishu', 'notion', 'linear']])
})
