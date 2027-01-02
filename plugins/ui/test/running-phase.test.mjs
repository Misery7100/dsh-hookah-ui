// Spec 0032 row 5: what a running turn waits for while no tool group runs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-chat/src/client/chat/running-phase.ts'], bundle: true, format: 'esm', write: false })
const { runningPhase, textWritten } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const chat = (...list) => turnOf('open', list)
const turnOf = (status, list) => {
  const nodes = new Map(list.map((node, i) => [String(i), node]))
  return { timeline: { turnOrder: [1, 2], turns: new Map([[2, { status, start: { time: 3 } }]]) }, locations: { getTurn: turn => turn === 2 ? [...nodes.keys()] : [] }, nodes }
}
const user = time => ({ kind: 'user', data: { time } })
const step = (status, text, time) => ({ kind: 'assistant-step', data: { status, time, blocks: text === undefined ? [] : [{ kind: 'reasoning', text: 'hm' }, { kind: 'text', text }] } })

test('waiting until the first text, writing while it arrives, finishing once it is there', () => {
  assert.equal(runningPhase(chat()), 'waiting 3', 'nothing in the turn yet: from its start')
  assert.equal(runningPhase(chat({ kind: 'turn-process', data: {} }, user(5))), 'waiting 5')
  assert.equal(runningPhase(chat(user(5), step('running', undefined, 9))), 'waiting 5', 'a step without text')
  assert.equal(runningPhase(chat(user(5), step('running', ' ', 9))), 'waiting 5')
  assert.equal(runningPhase(chat(user(5), step('running', 'The parser', 9))), 'writing')
  assert.equal(runningPhase(chat(user(5), step('settled', 'The parser is done.', 9), { kind: 'turn-tail', data: {} })), 'finishing 9')
})

test('how much is written grows with the text alone, so that a silent model is not said to write', () => {
  const thinks = text => ({ kind: 'assistant-step', data: { status: 'running', time: 9, blocks: [{ kind: 'text', text: 'Let me' }, { kind: 'reasoning', text }] } })
  assert.deepEqual([chat(), chat(user(5)), chat(user(5), step('running', 'Let me', 9)), chat(thinks('a')), chat(thinks('a b c')), chat(step('running', 'Let me see', 9)), chat(step('settled', 'Done.', 9))].map(textWritten), [0, 0, 6, 6, 6, 10, 0])
})

test('a stop hook that sends the agent on makes it wait for the model again', () => {
  const said = step('settled', 'Done.', 9)
  assert.equal(runningPhase(chat(user(5), said, { kind: 'context', data: { time: 12 } })), 'waiting 12')
  assert.equal(runningPhase(chat(user(5), said, step('running', undefined, 13))), 'waiting 9')
  assert.equal(runningPhase(chat(user(5), said, { kind: 'steering', data: {} })), 'waiting', 'no time: the row counts from its own start')
})

test('a new message never reads the turn before it', () => {
  // The session runs before the new turn is recorded, and between two queued turns.
  assert.equal(runningPhase(turnOf('closed', [user(5), step('settled', 'Done.', 9)])), 'waiting')
  assert.equal(runningPhase({ timeline: { turnOrder: [], turns: new Map() }, locations: { getTurn: () => [] }, nodes: new Map() }), 'waiting')
})

// Spec 0037 row 3: a retry and a compaction have a line of their own that says so.
test('elsewhere while a retry waits or runs, and while a compaction runs', () => {
  const retry = (retryState, inFlight) => ({ kind: 'model-retry', data: { current: { time: 40, retryState }, inFlight } })
  const compaction = data => ({ kind: 'compaction', data })
  assert.equal(runningPhase(chat(user(5), retry('scheduled', false))), 'elsewhere')
  assert.equal(runningPhase(chat(user(5), retry('started', true))), 'elsewhere')
  assert.equal(runningPhase(chat(user(5), retry('started', true), step('running', undefined, 41))), 'elsewhere', 'nothing of the answer yet')
  const thinking = { kind: 'assistant-step', data: { status: 'running', time: 41, blocks: [{ kind: 'reasoning', text: 'Let me see' }] } }
  assert.equal(runningPhase(chat(user(5), retry('started', true), thinking)), 'waiting 40', 'its thinking is a group of its own that works')
  assert.equal(runningPhase(chat(user(5), retry('started', true), step('running', 'The', 41))), 'writing')
  assert.equal(runningPhase(chat(user(5), compaction({ kind: 'compaction-progress', status: 'running' }))), 'elsewhere')
  assert.equal(runningPhase(chat(user(5), compaction({ kind: 'compaction-progress', status: 'ended' }))), 'waiting')
  assert.equal(runningPhase(chat(user(5), compaction({ kind: 'compaction', time: 44 }))), 'waiting 44')
})

test('a settled retry and a tool call count from their own time', () => {
  assert.equal(runningPhase(chat(user(5), { kind: 'model-retry', data: { current: { time: 40, retryState: 'cancelled' }, inFlight: false } })), 'waiting 40')
  assert.equal(runningPhase(chat(user(5), { kind: 'tool-call', data: { root: { time: 50 } } })), 'waiting 50')
})
