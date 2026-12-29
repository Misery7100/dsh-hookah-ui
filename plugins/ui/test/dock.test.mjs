import test from 'node:test'
import assert from 'node:assert/strict'
import { dockStore, placeOf } from '../client/dock.js'

const page = (storage) => Object.assign(new EventTarget(), { localStorage: storage })
const kept = () => { const all = new Map(); return { getItem: key => all.get(key) ?? null, setItem: (key, value) => { all.set(key, value) } } }

test('each mode has a dock of its own on its start screen and in its sessions (0166 row 9)', () => {
  const at = page(kept()), field = dockStore(at), settings = dockStore(at), places = ['chat', 'code', 'projects'].flatMap(mode => [placeOf(mode, true), placeOf(mode, false)])
  assert.equal(new Set(places).size, 6)
  let told = 0
  const stop = settings.subscribe(() => { told++ })
  field.set('code:session', true); field.set('chat:start', true); field.set('code:session', true)
  assert.deepEqual(places.filter(settings.away), ['chat:start', 'code:session'], 'the settings page sees what the field did')
  assert.equal(told, 3)
  settings.set('code:session', false)
  assert.deepEqual(places.filter(field.away), ['chat:start'])
  stop(); field.set('chat:start', false); assert.equal(told, 4)
  assert.equal(field.getSnapshot(), '')
})

test('without storage the choice lasts as long as the page', () => {
  const refuse = () => { throw new Error('refused') }, at = page({ getItem: refuse, setItem: refuse })
  dockStore(at).set('code:start', true)
  assert.equal(dockStore(at).away('code:start'), true)
})
