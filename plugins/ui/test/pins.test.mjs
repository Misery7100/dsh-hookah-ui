// Spec 0046 row 1: what is unpinned stays so after a reload, and in every browser, in the sidebar and in the views' menu.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { keepPins } from '../client/pins.js'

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
const { createPanelPins } = await load('plugins/ui/.forks/dsh-client-ui-sidebar/src/client/panel-pins.ts')
const { createViewPins } = await load('plugins/ui/.forks/dsh-client-ui-conversation/src/client/view-pins.ts')

for (const [what, create, name, fixed] of [['panels', createPanelPins, 'hookah-harness.unpinnedPanels', 'plugins'], ['views', createViewPins, 'hookah-harness.unpinnedViews', 'chat']]) {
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

// The host's settings as every browser sees them; a write is answered later, as over the wire.
const host = () => {
  const forms = new Set(), at = { user: undefined, status: 'ready', refuse: false, waiting: [] }
  const tell = () => { for (const listeners of forms) for (const f of [...listeners]) f() }
  const form = () => {
    const listeners = new Set()
    forms.add(listeners)
    return {
      // Resolved by the schema, a list nobody has saved is an empty one.
      getSnapshot: () => ({ status: at.status, writable: true, user: at.user, value: { unpinnedPanels: [], ...at.user } }),
      subscribe: f => { listeners.add(f); return () => listeners.delete(f) },
      set: (field, value) => new Promise(done => at.waiting.push(() => { if (!at.refuse) at.user = { ...at.user, [field]: value }; tell(); done(!at.refuse) })),
    }
  }
  return { at, form, tell, answer: async () => { while (at.waiting.length) { at.waiting.shift()(); await new Promise(setImmediate) } } }
}
const browser = (ids = []) => {
  let value = ids, seen = []
  const listeners = new Set(), store = { getSnapshot: () => value, set: next => { value = next; seen.push(next); for (const f of listeners) f() }, subscribe: f => { listeners.add(f); return () => listeners.delete(f) } }
  return Object.assign(keepPins(store, 'plugins', 'unpinnedPanels'), { ids: () => value, seen })
}

test('all browsers have one list, and the first that has one gives it to the others', async () => {
  const { at, form, answer } = host(), desktop = browser(['open-artifacts', 'review']), phone = browser()
  phone.share(form()); desktop.share(form())
  assert.deepEqual(phone.ids(), [], 'an empty browser says nothing, and takes nothing for a choice')
  await answer()
  assert.deepEqual([at.user.unpinnedPanels, phone.ids()], [['open-artifacts', 'review'], ['open-artifacts', 'review']])
  phone.setPinned('review', true)
  await answer()
  assert.deepEqual([desktop.ids(), phone.ids()], [['open-artifacts'], ['open-artifacts']])
  phone.setPinned('open-artifacts', true)
  await answer()
  const late = browser(['old'])
  late.share(form())
  await answer()
  assert.deepEqual([at.user.unpinnedPanels, desktop.ids(), late.ids()], [[], [], []], 'nothing unpinned is a choice too')
})

test('quick choices are not undone by the answers to the ones before; a refused one is', async () => {
  const { at, form, tell, answer } = host(), one = browser()
  const stop = one.share(form())
  one.setPinned('a', false); one.setPinned('b', false)
  at.waiting.shift()(); tell()
  assert.deepEqual(one.ids(), ['a', 'b'])
  await answer()
  assert.deepEqual([one.ids(), at.user.unpinnedPanels, one.seen], [['a', 'b'], ['a', 'b'], [['a'], ['a', 'b']]])
  at.refuse = true
  one.setPinned('a', true)
  await answer()
  assert.deepEqual(one.ids(), ['a', 'b'])
  stop()
  one.setPinned('a', true)
  assert.deepEqual([one.ids(), at.waiting.length], [['b'], 0], 'without the host it is this browser\'s own')
})

test('a choice made before the host is heard from is added to its list, not put in its place', async () => {
  const { at, form, tell, answer } = host(), phone = browser(['old'])
  Object.assign(at, { status: 'loading', user: { unpinnedPanels: ['a', 'b', 'd'] } })
  phone.share(form())
  phone.setPinned('c', false); phone.setPinned('old', true)
  assert.deepEqual([phone.ids(), at.waiting.length], [['c'], 0], 'seen here at once, and nothing sent')
  at.status = 'ready'; tell()
  await answer()
  assert.deepEqual([at.user.unpinnedPanels, phone.ids()], [['a', 'b', 'd', 'c'], ['a', 'b', 'd', 'c']])
})

test('a choice that was taken stays while the other list is still being written', async () => {
  // dsh tells of the last answer only, when several writes wait.
  let heard = { unpinnedPanels: ['a'] }, done
  const one = browser(['a']), form = { getSnapshot: () => ({ status: 'ready', writable: true, user: heard }), subscribe: () => () => {}, set: () => new Promise(resolve => { done = resolve }) }
  one.share(form)
  one.setPinned('b', false)
  done(true)
  await new Promise(setImmediate)
  assert.deepEqual([one.ids(), one.seen], [['a', 'b'], [['a', 'b']]])
})
