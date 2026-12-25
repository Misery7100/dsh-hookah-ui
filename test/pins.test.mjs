// Spec 0046 row 1: what is unpinned stays so after a reload, in the sidebar and in the views' menu.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// dsh's store, as far as the pins use it: a value kept under a name.
const kept = globalThis.huiKept = new Map()
const store = `export const createSnapshotStore = (value, { persist: { name } }) => ({ getSnapshot: () => globalThis.huiKept.has(name) ? globalThis.huiKept.get(name) : value, set: next => { globalThis.huiKept.set(name, next) }, subscribe: () => () => {} })`
const plugin = { name: 'stub', setup(b) {
  b.onResolve({ filter: /^@deepseek-ai\// }, ({ path }) => ({ path, namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: store }))
} }
const load = async (path) => {
  const out = await build({ entryPoints: [path], bundle: true, format: 'esm', write: false, plugins: [plugin] })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
const { createPanelPins } = await load('.forks/dsh-client-ui-sidebar/src/client/panel-pins.ts')
const { createViewPins } = await load('.forks/dsh-client-ui-conversation/src/client/view-pins.ts')

for (const [what, create, name, fixed] of [['panels', createPanelPins, 'dsh-hookah-ui.unpinnedPanels', 'plugins'], ['views', createViewPins, 'dsh-hookah-ui.unpinnedViews', 'chat']]) {
  test(`unpinned ${what} are kept`, () => {
    const ids = () => create().unpinned.getSnapshot()
    create().setPinned('open-artifacts', false); create().setPinned(fixed, false)
    assert.deepEqual(ids(), ['open-artifacts'], 'another page reads the same; the fixed one stays')
    assert.equal(ids(), ids(), 'the same list until it changes')
    create().setPinned('open-artifacts', true)
    assert.deepEqual(ids(), [])
    for (const broken of [null, 'x', { unpinned: ['a'] }, ['a', 1]]) { kept.set(name, broken); assert.deepEqual(ids(), []) }
  })
}
