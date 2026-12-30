// Spec 0163 row 14: Escape twice stops the turn one sees, not that of a coordinator one writes to from a start screen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-conversation/src/client/stop-shortcut.ts'], bundle: true, format: 'esm', write: false, platform: 'node' })
const { installStopShortcut } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

function press(contentPhase) {
  let hear
  const store = value => ({ getSnapshot: () => value, subscribe: () => () => {} }), stopped = []
  const region = {}, occurrence = { dataset: { conversationSession: 'c', contentPhase }, contains: () => true }
  const target = { closest: selector => selector === '[data-conversation-session]' ? occurrence : selector === '[data-conversation-region]' ? region : null }
  const binding = { session: store({ running: true, subagent: null }) }
  installStopShortcut({ stopSequenceMs: 500, observeFixedInput: listen => { hear = listen; return () => {} } }, { binding: () => binding }, () => store(1), { pendingInteractions: store(new Map()) }, id => { stopped.push(id) })
  for (let i = 0; i < 2; i++) hear({ type: 'press', gesture: { code: 'Escape' }, context: { modal: null, target }, consume() {} })
  return stopped
}

test('Escape twice stops the turn in a session and none from a start screen', () => {
  assert.deepEqual([press('active'), press('hero')], [['c'], []])
})
