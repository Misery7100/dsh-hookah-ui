import { test } from 'node:test'
import assert from 'node:assert/strict'
import { offered, updateSource, watchUpdates } from '../client/updates.js'

const DAY = 86_400_000
const version = (v, more) => ({ version: v, bundle: true, prerelease: false, ...more })
const world = (kept = {}) => {
  const store = { ...kept }, asked = [], it = { at: 100 * DAY, version: '1.0.0', list: { status: 'listed', versions: [version('1.1.0')] }, asked, store }
  it.manager = {
    listBundles: async () => { asked.push('bundles'); return { ok: true, value: [{ name: 'a', version: it.version, update: 'registry' }, { name: 'official', version: '1' }, { name: 'g', version: '1', update: 'git' }] } },
    listVersions: async name => { asked.push(name); if (it.list === 'throws') throw new Error('offline'); return { ok: true, value: it.list } },
  }
  it.open = () => updateSource(() => ({ getItem: key => store[key] ?? null, setItem: (key, value) => { store[key] = value } }), () => it.at)
  return it
}

test('what is offered is what the Plugins page would offer', () => {
  assert.equal(offered({ status: 'listed', versions: [version('3.0.0-rc', { prerelease: true }), version('2.2.0', { incompatible: {} }), version('2.1.0', { deprecated: 'x' }), version('2.0.0', { bundle: false }), version('1.9.0')] }), '1.9.0')
  assert.equal(offered({ status: 'refused' }), undefined)
})

test('a waiting update is told once, and again only for a newer one', async () => {
  const it = world(), first = it.open(); let told = 0
  first.face.subscribe(() => { told++ })
  await first.look(it.manager)
  assert.deepEqual([first.face.getSnapshot(), told, it.asked], [true, 1, ['bundles', 'a']])
  first.seen()
  assert.deepEqual([first.face.getSnapshot(), told], [false, 2])
  // After a reload and a day later the same version says nothing; a newer one does.
  it.at += DAY
  const later = it.open()
  await later.look(it.manager)
  assert.equal(later.face.getSnapshot(), false)
  it.at += DAY; it.list = { status: 'listed', versions: [version('1.2.0')] }
  await later.look(it.manager)
  assert.equal(later.face.getSnapshot(), true)
})

test('the registry is asked once a day; an update made meanwhile ends the dot', async () => {
  const it = world(), source = it.open()
  await source.look(it.manager); it.asked.length = 0
  await source.look(it.manager)
  assert.deepEqual([it.asked, source.face.getSnapshot()], [['bundles'], true])
  it.version = '1.1.0'
  await source.look(it.manager)
  assert.equal(source.face.getSnapshot(), false)
  it.asked.length = 0
  await source.look(it.manager)
  assert.deepEqual(it.asked, [], 'nothing to look after')
})

test('no answer is no news, and is asked for again', async () => {
  for (const list of [{ status: 'refused' }, 'throws']) {
    const it = world(), source = it.open()
    it.list = list
    await source.look(it.manager)
    assert.equal(source.face.getSnapshot(), false)
    it.list = { status: 'listed', versions: [version('1.1.0')] }; it.asked.length = 0
    if (list !== 'throws') {
      await source.look(it.manager)
      assert.deepEqual(it.asked, [], 'not at once')
      it.at += DAY / 4
    }
    await source.look(it.manager)
    assert.equal(source.face.getSnapshot(), true)
  }
  // A browser that keeps nothing: told once per page.
  const it = world(), bare = updateSource(() => { throw new Error('refused') }, () => it.at)
  await bare.look(it.manager)
  assert.equal(bare.face.getSnapshot(), true)
  for (const kept of ['{', 'null', '{"at":1}', '{"at":1,"found":{"a":null},"seen":{}}', '{"at":1,"found":{},"seen":null}']) assert.equal(world({ 'hookah-harness.updates': kept }).open().face.getSnapshot(), false)
})

test('two tabs are one reader', async () => {
  const it = world(), a = it.open(), b = it.open()
  await a.look(it.manager); await b.look(it.manager)
  assert.deepEqual([it.asked.filter(name => name === 'a').length, b.face.getSnapshot()], [1, true])
  a.seen()
  await b.look(it.manager)
  assert.deepEqual([b.face.getSnapshot(), it.open().face.getSnapshot()], [false, false])
})

test('a plugin updated while it looks is looked at again', async () => {
  const it = world(), source = it.open(), list = it.manager.listVersions
  it.manager.listVersions = async name => { it.manager.listVersions = list; const answer = await list(name); it.version = '1.1.0'; void source.look(it.manager); return answer }
  await source.look(it.manager)
  assert.equal(source.face.getSnapshot(), false)
})

// dsh's page has a button for it; our copy has it in a menu and says when it can (spec 0168).
for (const ours of [false, true]) test(`${ours ? 'our' : 'dsh\'s'} Plugins page ends the dot by naming the plugin, also when it is open already`, async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const it = world(), source = it.open(), heard = new Set(), gone = [], button = { disabled: false, pressed: 0, getAttribute: () => 'Refresh', click() { this.pressed++ }, dispatchEvent({ type }) { this.pressed += type === 'hui-refresh' } }
  const settle = () => new Promise(done => setImmediate(done))
  let buttons = [], active = 'plugins'
  Object.assign(globalThis, { document: { querySelectorAll: () => ours ? [] : buttons, querySelector: () => ours && buttons.find(one => !one.disabled) || null }, window: { addEventListener() {}, removeEventListener: () => gone.push('storage') } })
  const stop = watchUpdates(source, {
    manager: it.manager, changed: () => () => gone.push('changed'), refresh: () => 'Refresh',
    panel: { getSnapshot: () => ({ activePanelId: active }), subscribe: listener => { heard.add(listener); return () => { heard.delete(listener); gone.push('panel') } } },
  })
  const open = id => { active = id; for (const listener of heard) listener() }
  t.mock.timers.tick(9_999); await settle()
  assert.deepEqual(it.asked, [], 'not while the page starts')
  t.mock.timers.tick(1); await settle()
  t.mock.timers.tick(20_000)
  assert.equal(source.face.getSnapshot(), true, 'one plugin\'s page has no Refresh: nothing was told')
  open('schedules'); buttons = [button]; t.mock.timers.tick(1_000)
  assert.equal(button.pressed, 0)
  button.disabled = true; open('plugins'); t.mock.timers.tick(1_000)
  assert.deepEqual([button.pressed, source.face.getSnapshot()], [0, true])
  button.disabled = false; t.mock.timers.tick(1_000); open('plugins'); t.mock.timers.tick(1_000)
  assert.deepEqual([button.pressed, source.face.getSnapshot()], [1, false])
  stop()
  it.asked.length = 0; it.at += DAY; t.mock.timers.tick(DAY); await settle()
  assert.deepEqual([it.asked, gone.sort()], [[], ['changed', 'panel', 'storage']])
})
