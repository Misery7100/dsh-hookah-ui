import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ago, statusLine } from '../src/client/status-line.js'

const now = Date.UTC(2026, 11, 19, 12)
const min = 60000

test('ago uses dsh units', () => {
  assert.equal(ago(0, now), '')
  assert.equal(ago(now - 30000, now), 'now')
  assert.equal(ago(now - 5 * min, now), '5min ago')
  assert.equal(ago(now - 3 * 60 * min, now), '3h ago')
  assert.equal(ago(now - 2 * 1440 * min, now), '2d ago')
  assert.equal(ago(now - 65 * 1440 * min, now), '2mo ago')
  assert.equal(ago(now - 800 * 1440 * min, now), '2y ago')
})

test('statusLine ranks pending, running, unread, then time', () => {
  const t = now - 3 * 60 * min
  assert.equal(statusLine({ pendingInteraction: { kind: 'approval' }, running: true }, t, now), 'Waiting for approval')
  assert.equal(statusLine({ pendingInteraction: { kind: 'plan-review' } }, t, now), 'Plan awaiting review')
  assert.equal(statusLine({ pendingInteraction: { kind: 'question' } }, t, now), 'Waiting for answer')
  assert.equal(statusLine({ running: true, completionUnread: true }, t, now), 'Running · 3h ago')
  assert.equal(statusLine({ running: true }, 0, now), 'Running')
  assert.equal(statusLine({ completionUnread: true, completionFailed: true }, t, now), 'Run failed · 3h ago')
  assert.equal(statusLine({ completionUnread: true }, t, now), 'Unread · 3h ago')
  assert.equal(statusLine(undefined, t, now), '3h ago')
  assert.equal(statusLine(undefined, 0, now), '')
})
