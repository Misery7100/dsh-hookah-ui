// Spec 0010 row 12: where the unread divider goes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-conversation/src/client/skeleton/huiNew.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { huiFirstUnreadTurn, huiNewItem } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

test('a session is unread past its read turn, and only while a later turn completed', () => {
  const reading = { ready: true, items: { a: { completedTurn: 7, readTurn: 4 }, b: { completedTurn: 4, readTurn: 4 } } }
  assert.equal(huiFirstUnreadTurn(reading, 'a'), 5)
  assert.equal(huiFirstUnreadTurn(reading, 'b'), undefined)
  assert.equal(huiFirstUnreadTurn(reading, 'unknown'), undefined)
})

test('the divider goes above the first unread item, after the reader\'s own message', () => {
  const item = (turn, kind) => ({ turn, kind, getAttribute: n => ({ 'data-chat-turn': String(turn), 'data-chat-flow-kind': kind })[n] ?? null })
  const items = [item(4, 'assistant-step'), item(5, 'turn-trigger'), item(5, 'assistant-step'), item(6, 'user'), item(6, 'assistant-step')]
  assert.equal(huiNewItem(items, 5), items[1])
  assert.equal(huiNewItem(items, 6), items[4])
  assert.equal(huiNewItem(items, 7), undefined)
  // An answer pressed in an interactive reply is the reader's own too (spec 0031 row 5).
  const pressed = { getAttribute: name => ({ 'data-chat-turn': '5', 'data-chat-flow-kind': 'question-reply', 'data-hui-own': '' })[name] ?? null }
  assert.equal(huiNewItem([pressed, items[1]], 5), items[1])
  assert.equal(huiNewItem([item(6, 'user')], 6), undefined)
})
