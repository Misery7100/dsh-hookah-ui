import assert from 'node:assert/strict'
import { test } from 'node:test'
import { faced } from '../client/command.js'

test("the command's row has a name and an icon like dsh's own, and only that row", async () => {
  const rows = [{ name: 'compact', label: 'Compact', icon: 'c' }, { name: 'projects', description: 'd' }, { name: 'other' }]
  const own = async (...all) => all.length === 2 ? rows : [], source = { trigger: '/', name: 'command', candidates: own }, icon = () => null
  const undo = faced([{ trigger: '@', name: 'command' }, source], { label: () => 'Projects', icon })
  assert.deepEqual(await source.candidates('session', 'request'), [rows[0], { ...rows[1], label: 'Projects', icon }, rows[2]])
  undo()
  assert.equal(source.candidates, own)
  // A dsh that keeps its sources elsewhere has the plain row.
  assert.equal(faced(undefined, {}), undefined)
  assert.equal(faced([], {}), undefined)
})
