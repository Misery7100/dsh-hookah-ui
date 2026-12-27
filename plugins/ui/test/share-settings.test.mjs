// Settings of dsh's packages that run as our copies: dsh's own row stays the one that counts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shareSettings } from '../host/index.js'

const editor = (rows) => {
  const list = Object.entries(rows).map(([id, { config, on }]) => ({ options: { id, config }, fiber: on ? {} : undefined }))
  return { list, edits: 0, entries: () => list, config: id => list.find(row => row.options.id === id).options.config, async editRow(row, change) { this.edits++; row.options.config = change() } }
}

test('a copy starts with what dsh\'s own row has saved', async () => {
  const ed = editor({ 'ui-chat': { config: { performanceUsage: 'compact' } }, 'ui-chat-copy': { on: true, config: { performanceUsage: 'detailed', linkOpening: 'browser' } }, 'ui-conversation': {}, 'ui-conversation-copy': { on: true } })
  await shareSettings(ed).start()
  assert.deepEqual(ed.config('ui-chat-copy'), { performanceUsage: 'compact' }, 'and nothing that dsh\'s row no longer has')
  assert.equal(ed.config('ui-conversation-copy'), undefined, 'nothing saved, nothing changed')
})

test('a change goes back to dsh\'s row, once, and a reset too', async () => {
  const ed = editor({ 'ui-chat': { config: { performanceUsage: 'compact' } }, 'ui-chat-copy': { on: true, config: { performanceUsage: 'detailed' } } })
  const share = shareSettings(ed)
  await share.changed('ui-chat-copy'); await share.changed('ui-chat-copy')
  assert.deepEqual([ed.config('ui-chat'), ed.edits], [{ performanceUsage: 'detailed' }, 1])
  ed.list[1].options.config = undefined
  await share.changed('ui-chat-copy')
  assert.deepEqual(ed.config('ui-chat'), {})
})

test('a row that cannot be written is reported, and the next one still gets its values', async () => {
  const ed = editor({ 'ui-chat': { config: { a: 1 } }, 'ui-chat-copy': { on: true }, 'ui-conversation': { config: { busyEnter: 'steer' } }, 'ui-conversation-copy': { on: true } })
  const write = ed.editRow, failures = []
  ed.editRow = async function (row, change) { if (row.options.id.startsWith('ui-chat')) throw new Error('overridden'); return write.call(this, row, change) }
  const share = shareSettings(ed, error => failures.push(error.message))
  await share.start()
  assert.deepEqual([ed.config('ui-conversation-copy'), failures], [{ busyEnter: 'steer' }, ['overridden']])
  await share.changed('ui-chat-copy')
  assert.equal(failures.length, 2, 'a change that cannot go back does not throw')
})

test('without a running copy, or for another row, nothing is touched', async () => {
  const ed = editor({ 'ui-chat': { on: true, config: { performanceUsage: 'compact' } }, 'ui-chat-copy': { config: { performanceUsage: 'detailed' } }, 'hookah-ui': { on: true, config: { replies: 'off' } } })
  const share = shareSettings(ed)
  await share.start(); await share.changed('ui-chat-copy'); await share.changed('hookah-ui'); await share.changed('ui-chat')
  assert.deepEqual([ed.config('ui-chat'), ed.config('ui-chat-copy'), ed.edits], [{ performanceUsage: 'compact' }, { performanceUsage: 'detailed' }, 0])
})
