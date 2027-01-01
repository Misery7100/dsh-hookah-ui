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
    commandUi: { register: contribution => { if (contribution.name === 'model') list = contribution.ui } },
    modelDirectories: { lanes: { getSnapshot: () => undefined }, directoryFor: () => ({ load: async () => directory }) }, sessions: { subagentAddress: () => undefined },
  }
  apply(ctx)
  const rows = await list.options({ sessionId: 's' })
  assert.deepEqual(rows.map(({ id, group, active }) => [id, group.name, group.label.props['data-provider-id'], group.label.text, active]),
    [['a/m', 'a', 'a', 'A', undefined], ['a/n', 'a', 'a', 'A', undefined], ['b/m', 'b', 'b', 'B', true]])
})

test('/effort lists the efforts of the model in use and keeps the model (0161 row 2)', async () => {
  const efforts = [{ id: 'off', name: 'Off' }, { id: 'hi', name: 'High' }], picked = []
  const groups = [{ id: 'deepseek-official', name: 'D', models: [{ id: 'm', name: 'M', reasoning: { efforts, defaultEffort: 'hi' } }] }, { id: 'b', name: 'B', models: [{ id: 'm', name: 'M', reasoning: { efforts } }, { id: 'plain', name: 'P' }] }]
  let state, command
  const directory = { store: { getSnapshot: () => state }, load: async () => state, select: async selection => { picked.push(selection); return { ok: true } } }
  const ctx = {
    effect: run => run(), plugin() {}, locale: { register() {}, bind: () => key => key },
    inject: (names, use) => { if (names.includes('commandUi')) use(ctx) },
    commandUi: { register: contribution => { if (contribution.name === 'effort') command = contribution } },
    modelDirectories: { directoryFor: () => directory }, sessions: { subagentAddress: () => undefined },
  }
  apply(ctx)
  const at = (provider, model, reasoningEffort) => { state = { groups, failures: [], current: { provider, model, reasoningEffort } } }
  const seen = async () => (await command.ui.options({})).map(({ label, active }) => active ? `${label}*` : label)
  at('deepseek-official', 'm'); assert.deepEqual(await seen(), ['High*'], 'dsh hides Off there')
  at('b', 'm'); assert.deepEqual(await seen(), ['effort.providerDefault*', 'Off', 'High'])
  at('b', 'm', 'off')
  const [none, , high] = await command.ui.options({})
  await command.ui.onSelect(high, {}); await command.ui.onSelect(none, {})
  assert.deepEqual(picked, [{ provider: 'b', model: 'm', reasoningEffort: 'hi' }, { provider: 'b', model: 'm' }])
  assert.equal(command.available({}), true)
  at('b', 'plain'); assert.equal(command.available({}), false, 'a model without efforts has no such command')
})

test('with lanes each model is there once, a session in any of them has it ticked, and it stays in its lane with another model (0177 rows 1, 9)', async () => {
  const model = (id, name) => ({ id, name }), lane = (id, ...models) => ({ id, name: id, models })
  const all = [model('maker/flash', 'Flash'), model('maker/pro', 'Pro')]
  const groups = [lane('deep', model('flash', 'Flash'), model('odd', 'Odd')), lane('hookah-usual', ...all), lane('hookah-fast', ...all), lane('hookah-cheap', ...all), lane('hookah-seller', model('swap/flash@marin', 'Flash · Marin')), lane('swap', model('flash', 'Flash'))]
  const desk = { sold: { 'deep/flash': 'maker/flash', 'swap/flash': 'maker/flash' } }, picked = []
  let current, list
  const directory = { load: async () => ({ groups, failures: [], current }), store: { getSnapshot: () => ({ groups, failures: [], current }) }, select: async one => { picked.push(one); return { ok: true } } }
  const ctx = {
    effect: run => run(), plugin() {}, locale: { register() {}, bind: () => key => key },
    inject: (names, use) => { if (names.includes('commandUi')) use(ctx) },
    commandUi: { register: contribution => { if (contribution.name === 'model') list = contribution.ui } },
    modelDirectories: { lanes: { getSnapshot: () => desk }, directoryFor: () => directory }, sessions: { subagentAddress: () => undefined },
  }
  apply(ctx)
  for (const [provider, id, ticked] of [['hookah-cheap', 'maker/flash', 'Flash'], ['hookah-seller', 'swap/flash@marin', 'Flash'], ['deep', 'flash', 'Flash'], ['deep', 'odd', 'Odd']]) {
    current = { provider, model: id }
    const rows = await list.options({ sessionId: 's' })
    assert.deepEqual([rows.map(({ label }) => label), rows.filter(({ active }) => active).map(({ label }) => label)], [['Flash', 'Pro', 'Odd'], [ticked]], provider)
    await list.onSelect(rows[0], { sessionId: 's' }); await list.onSelect(rows[1], { sessionId: 's' })
  }
  assert.deepEqual(picked.slice(0, 4).map(one => [one.provider, one.model]), [['hookah-cheap', 'maker/flash'], ['hookah-cheap', 'maker/pro'], ['hookah-seller', 'swap/flash@marin'], ['hookah-usual', 'maker/pro']], 'the ticked one keeps what it has')
})
