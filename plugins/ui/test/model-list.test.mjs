// Spec 0161 row 8: the list of the command /model names each provider with its id, so Providers can write beside it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Neither dsh's packages nor React are installed here, and the model menu itself is not drawn.
const stand = { name: 'stand-ins', setup(b) {
  b.onResolve({ filter: /^@deepseek-ai\/|^react$|\/service\.ts$|\/ModelSelect\.tsx$/ }, args => ({ path: args.path, namespace: 'stand' }))
  b.onLoad({ filter: /.*/, namespace: 'stand' }, () => ({ contents: `
    export const createElement = (type, props, text) => ({ type, props, text })
    export const createSnapshotStore = () => ({}), IconDataOutlineRegular = null, ModelDirectoryResolver = null, ModelSelect = null` }))
} }
const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-model-selection/src/client/index.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node', plugins: [stand],
})
const { apply } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

test('each heading of the list of /model carries its provider\'s id', async () => {
  const directory = { groups: [{ id: 'a', name: 'A', models: [{ id: 'm', name: 'M' }, { id: 'n', name: 'N' }] }, { id: 'b', name: 'B', models: [{ id: 'm', name: 'M' }] }], failures: [], current: { provider: 'b', model: 'm' } }
  let list
  const ctx = {
    effect: run => run(), plugin() {}, locale: { register() {}, bind: () => key => key },
    inject: (names, use) => { if (names.includes('commandUi')) use(ctx) },
    get: () => ({ register: contribution => { list = contribution.ui } }),
    modelDirectories: { directoryFor: () => ({ load: async () => directory }) }, sessions: { subagentAddress: () => undefined },
  }
  apply(ctx)
  const rows = await list.options({ sessionId: 's' })
  assert.deepEqual(rows.map(({ id, group, active }) => [id, group.name, group.label.props['data-provider-id'], group.label.text, active]),
    [['a/m', 'a', 'a', 'A', undefined], ['a/n', 'a', 'a', 'A', undefined], ['b/m', 'b', 'b', 'B', true]])
})
