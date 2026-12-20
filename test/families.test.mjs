// Spec 0006: child sessions nested one level under their listed parent.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['.forks/dsh-client-ui-workspace/src/client/families.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { nestFamilies, familyRoll, nextFolded } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const row = id => ({ id, blank: false })
const nest = (order, parents, archived = []) => nestFamilies(order.map(row), id => parents[id], new Set(archived))
  .map(({ member, children }) => [member.id, ...children.map(c => c.id)].join('>'))

test('forks nest one level under the top listed ancestor, at the first member\'s place', () => {
  // r2 forks r1, which forks root; x's parent is a subagent (not listed) whose parent is root.
  const parents = { r1: 'root', r2: 'r1', x: 'sub', sub: 'root' }
  assert.deepEqual(nest(['r2', 'other', 'root', 'r1', 'x'], parents), ['root>r2>r1>x', 'other'])
})

test('a parent outside the group, archived, or blank takes no children', () => {
  assert.deepEqual(nest(['a', 'b'], { a: 'elsewhere' }), ['a', 'b'])
  assert.deepEqual(nest(['a', 'p'], { a: 'p' }, ['p']), ['a', 'p'])
  // c's parent p is archived (shown by the 'show' filter); p nests under g, c goes top level.
  assert.deepEqual(nest(['c', 'p', 'g'], { c: 'p', p: 'g' }, ['p']), ['c', 'g>p'])
  const blank = nestFamilies([{ id: 'n', blank: true }, row('a')], id => ({ a: 'n' })[id], new Set())
  assert.deepEqual(blank.map(f => f.children.length), [0, 0])
})

test('a parent cycle ends the walk', () => {
  assert.deepEqual(nest(['a', 'b'], { a: 'b', b: 'a' }), ['a', 'b'])
})

test('folded rollup: waiting, then failed, then unread, then running; archived children ignored', () => {
  const kid = over => ({ failed: false, completed: false, running: false, archived: false, ...over })
  assert.equal(familyRoll([kid({ running: true }), kid({ completed: true }), kid({ completed: true, failed: true }), kid({ pendingInteraction: 'question' })]), 'warning')
  assert.equal(familyRoll([kid({ running: true }), kid({ completed: true }), kid({ completed: true, failed: true })]), 'error')
  assert.equal(familyRoll([kid({ running: true }), kid({ completed: true })]), 'done')
  assert.equal(familyRoll([kid({ running: true })]), 'ongoing')
  assert.equal(familyRoll([kid({ runningSubagentCount: 2 })]), 'ongoing')
  assert.equal(familyRoll([kid({}), kid({ archived: true, pendingInteraction: 'approval' })]), undefined)
})

test('a toggle press flips the fold; from an open child it always folds (spec 0010 row 3)', () => {
  assert.deepEqual(nextFolded([], 'p'), ['p'])
  assert.deepEqual(nextFolded(['p', 'q'], 'p'), ['q'])
  assert.deepEqual(nextFolded(['p'], 'p', true), ['p'])
  assert.deepEqual(nextFolded([], 'p', true), ['p'])
  assert.deepEqual(nextFolded(['p'], 'p', false), [])
})
