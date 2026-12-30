// Spec 0161: which rows the "+" and "/" cards have.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-input-trigger/src/core/hui-lists.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { huiLists, PLUS } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const group = (source, names, status = 'ready') => ({ source, status, items: names.map(name => ({ name })) })
const commands = group('command', ['file', 'goal', 'plan', 'feedback', 'compact', 'permission', 'model', 'export', 'effort'])
const skills = group('skill', ['a', 'b', 'c', 'd'])
const plus = group(PLUS, [])
const seen = parts => parts.map(part => `${part.title ?? '-'}: ${part.rows.map(row => row.open === undefined ? row.item.name : `${row.open}>`).join(' ')}${part.pending ? ' …' : ''}`)

test('"+": a file, goal, plan mode, then the way to the "/" card', () => {
  const { main, side } = huiLists([commands, skills, plus], true, '')
  assert.deepEqual(seen(main), ['-: file goal plan slash>'])
  assert.deepEqual(side, { commands: [], skills: [] })
})

test('"/": three skills, what the session has, then all commands', () => {
  const { main, side } = huiLists([commands, skills], false, '')
  assert.deepEqual(seen(main), ['skill: a b c skills>', '-: model effort permission compact goal', '-: commands>'])
  assert.deepEqual(seen(side.skills), ['-: a b c d'])
  assert.deepEqual(seen(side.commands), ['-: file goal plan feedback compact permission model export effort'])
})

test('three skills or fewer need no list of their own', () => {
  assert.deepEqual(seen(huiLists([commands, group('skill', ['a', 'b', 'c'])], false, '').main)[0], 'skill: a b c')
})

test('typed: one list, each row with its kind and its place in its own source', () => {
  const { main, side } = huiLists([group('command', ['compact', 'context']), group('skill', ['conventional'])], false, 'co')
  assert.deepEqual(seen(main), ['-: compact context conventional'])
  assert.deepEqual(main[0].rows.map(row => [row.source, row.index, row.end]), [['command', 0, 'kind'], ['command', 1, 'kind'], ['skill', 0, 'kind']])
  assert.deepEqual(side, { commands: [], skills: [] })
})

test('a row picks its own candidate, not its place in our list', () => {
  const rows = huiLists([commands, skills], false, '').main[1].rows
  assert.deepEqual(rows.map(row => row.index), [6, 8, 5, 4, 1])
})

test('no commands, as in a subagent\'s session: no rows and nothing to open', () => {
  const { main, side } = huiLists([group('command', []), plus], true, '')
  assert.deepEqual([main, side.commands], [[], []])
})

test('while dsh still asks its sources the list says so', () => {
  assert.deepEqual(seen(huiLists([group('command', [], 'pending'), plus], true, '').main), ['-:  …'])
  assert.deepEqual(seen(huiLists([group('command', [], 'pending')], false, 'co').main), ['-:  …'])
})

test('after other text dsh offers no plan command; the switch stays where plan mode can be switched', () => {
  const inline = group('command', ['file', 'export'])
  assert.deepEqual(seen(huiLists([inline, plus], true, '', true).main), ['-: file plan slash>'])
  assert.deepEqual(seen(huiLists([inline, plus], true, '').main), ['-: file slash>'])
  assert.deepEqual(seen(huiLists([commands, plus], true, '', true).main), ['-: file goal plan slash>'])
})
