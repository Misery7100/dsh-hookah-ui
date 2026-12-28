// Spec 0161: what "Commands and skills" in the "+" card does to the draft.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// dsh's own packages are not installed here: two small stand-ins for what the controller takes of them.
const stand = { name: 'stand-ins', setup(b) {
  b.onResolve({ filter: /^@deepseek-ai\// }, args => ({ path: args.path, namespace: 'stand' }))
  b.onLoad({ filter: /.*/, namespace: 'stand' }, () => ({ contents: `
    export const activeAtToken = () => undefined
    export const createSnapshotStore = value => ({ getSnapshot: () => value, set: next => { value = next }, subscribe: () => () => {} })` }))
} }
const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-input-trigger/src/client/controller.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node', plugins: [stand],
})
const mod = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
const Controller = Object.values(mod).find(value => typeof value === 'function' && value.prototype?.arbitrate)

function field(draft, { caret = draft.length, tier = 'plain', refuse = false } = {}) {
  let rev = 1
  const sources = ['command', 'skill'].map(name => ({ name, trigger: '/', candidates: async () => [], onPick: () => 'handled' }))
  const self = { get draft() { return draft }, get caret() { return caret } }
  const actx = { bail: (_, event, { text, span }) => {
    if (refuse || event !== 'slash/input-insert-text' || span.draftRev !== rev) return undefined
    draft = draft.slice(0, span.start) + text + draft.slice(span.end); caret = span.start + text.length; rev += 1
    self.menu.track(draft, caret, { tier }, rev)
    return true
  } }
  self.menu = new Controller({ actx, sessionId: 's', roster: { sources: () => sources, all: () => [] } })
  self.type = text => { draft = draft.slice(0, caret) + text + draft.slice(caret); caret += text.length; rev += 1; self.menu.track(draft, caret, { tier }, rev) }
  self.plus = () => { self.menu.track(draft, caret, { tier }, rev); self.menu.toggleSource('command', { trigger: '/', query: '', quoted: false, position: draft ? 'inline' : 'leading', span: { start: caret, end: caret, draftRev: rev } }, true) }
  self.open = () => { const { open, groups } = self.menu.menu.getSnapshot(); return open ? groups.map(group => group.source).join(' ') : 'closed' }
  return self
}

test('a "/" goes before the draft, and goes again when the card closes without a pick', () => {
  for (const text of ['', 'fix the build', '/usr/bin is full']) {
    const f = field(text); f.plus(); assert.equal(f.open(), '#plus command skill')
    f.menu.huiSlash(); assert.deepEqual([f.draft, f.caret, f.open()], [`/${text}`, 1, 'command skill'])
    f.menu.arbitrate('escape', false); assert.deepEqual([f.draft, f.open()], [text, 'closed'])
  }
})

test('a "/" with letters after it is the reader\'s own and stays', () => {
  const f = field('fix'); f.plus(); f.menu.huiSlash(); f.type('co'); f.menu.dismiss()
  assert.equal(f.draft, '/cofix')
})

test('a "/" just typed serves as it is, and stays', () => {
  const f = field(''); f.type('/'); f.plus(); f.menu.huiSlash()
  assert.deepEqual([f.draft, f.open()], ['/', 'command skill'])
  f.menu.dismiss(); assert.equal(f.draft, '/')
})

test('a draft with a command in it, or one that refuses the "/", opens the card without', () => {
  for (const how of [{ tier: 'claimed' }, { refuse: true }]) {
    const f = field('x', how); f.plus(); f.menu.huiSlash()
    assert.deepEqual([f.draft, f.open()], ['x', 'command skill'])
  }
})
