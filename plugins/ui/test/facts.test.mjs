// Spec 0163 row 46: a session's branch and changes, under the field.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { factSource, factsOf } from '../client/facts.js'

const ready = (branch, files = [], more = {}) => ({ checkout: { state: 'ready', checkout: { branch, commit: 'abc1234' } }, worktree: { missing: null }, local: { files }, ...more })
const file = (additions, deletions) => ({ additions, deletions })
const store = value => { const heard = new Set(); return { heard, getSnapshot: () => ({ state: value }), set(next) { value = next; for (const tell of [...heard]) tell() }, subscribe(tell) { heard.add(tell); return () => { heard.delete(tell) } } } }

test('the branch, or the commit without one, and what changed on it', () => {
  assert.deepEqual(factsOf(ready('fix', [file(30, 2), file(4, 10)])), { branch: 'fix', count: 2, added: 34, deleted: 12 })
  assert.deepEqual(factsOf(ready(null, [], { local: null })), { branch: 'abc1234', count: 0, added: 0, deleted: 0 })
  for (const none of [undefined, null, { checkout: { state: 'none' } }, ready('fix', [], { worktree: { missing: {} } })]) assert.equal(factsOf(none), undefined)
})

test('they come when dsh\'s plugin does, follow it, and go with it', () => {
  const panel = store(ready('one')), done = []
  let rows = [], tell
  const slots = { entries: () => rows, subscribe: (_name, listener) => { tell = listener; return () => { tell = undefined } } }
  const { hooks: { facts }, view, refresh } = factSource(slots, 's1')
  let told = 0
  const stop = facts.subscribe(() => { told += 1 })
  view(); refresh()
  assert.equal(facts.getSnapshot(), undefined)
  const entry = (id, face) => ({ options: { id }, inject: session => face(session) })
  rows = [entry('forge.checkout', session => ({ hooks: { panel }, refreshIfStale: () => done.push(['look', session]) })), entry('forge.local', session => ({ viewLocalChanges: () => done.push(['view', session]) }))]
  tell(); tell()
  assert.deepEqual([facts.getSnapshot().branch, told, panel.heard.size], ['one', 1, 1])
  panel.set(ready('two')); assert.equal(facts.getSnapshot().branch, 'two')
  view(); refresh(); assert.deepEqual(done, [['view', 's1'], ['look', 's1']])
  rows = []; tell(); assert.deepEqual([facts.getSnapshot(), panel.heard.size], [undefined, 0])
  stop(); assert.equal(tell, undefined)
})
