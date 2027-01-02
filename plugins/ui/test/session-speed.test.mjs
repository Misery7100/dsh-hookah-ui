// Spec 0035: how fast a session's model writes, folded from its log.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { sessionSpeed } from '../host/session-speed.js'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
const { z } = createRequire(join(dshRoot, 'package.json'))('zod')
const unit = sessionSpeed(z)
const shown = (...events) => {
  const state = events.reduce((state, [type, time, data]) => unit.apply(state, { type, time, data }), unit.init())
  unit.stateSchema.parse(state)
  return unit.wire.viewSchema.parse(unit.wire.view(state))
}
const answer = (time, first, outputTokens, ...content) => ['assistant/message', time, { stream: [{ type: 'chunk', time: first }], usage: { outputTokens }, message: { content } }]
const text = (length, type = 'text') => ({ type, text: 'x'.repeat(length) })

test('a model that shows what it writes is timed from its first token', () => {
  assert.deepEqual(shown(['step/start', 0], answer(3000, 1000, 200, text(600, 'reasoning'), text(300))), { tokens: 200, ms: 2000 })
  assert.deepEqual(shown(['step/start', 0], answer(3000, 1000, 200, { type: 'tool-call', id: 'c', name: 'write', arguments: 'x'.repeat(900) })), { tokens: 200, ms: 2000 }, 'what it gives a tool is written too')
})

test('thinking out of sight is writing too, also where only a summary of it shows', () => {
  assert.deepEqual(shown(['step/start', 0], answer(220_000, 214_000, 28_000, text(2200))), { tokens: 28_000, ms: 220_000 })
  assert.deepEqual(shown(['step/start', 0], answer(200_000, 3000, 27_000, text(23_000, 'reasoning'), text(2000))), { tokens: 27_000, ms: 200_000 })
})

test('calls add up; the time of one that failed and an answer without a count are left out', () => {
  assert.deepEqual(shown(['step/start', 0], ['llm/retry-started', 300_000], answer(310_000, 309_000, 1000, text(90)), ['step/start', 400_000], answer(403_000, 401_000, 100, text(450)), ['step/start', 500_000], answer(501_000, 500_500, undefined, text(9))), { tokens: 1100, ms: 12_000 })
  assert.deepEqual(shown(['turn/start', 1]), { tokens: 0, ms: 0 })
})
