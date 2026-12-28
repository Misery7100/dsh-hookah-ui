// Spec 0160: what a toast says, as a title and its details; which of the sidebar's stand at once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const load = async file => {
  const out = await build({ entryPoints: [`plugins/ui/.forks/dsh-client-ui-workspace/src/client/toast/${file}`], bundle: true, format: 'esm', write: false, platform: 'node' })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
const { toastParts } = await load('parts.ts'), { stackToast } = await load('stack.ts')
const cut = text => { const { title, details } = toastParts(text); return details === undefined ? [title] : [title, details] }

test('a toast of two parts is a title and its details', () => {
  assert.deepEqual(cut('Archived; the worktree will be cleaned up'), ['Archived', 'The worktree will be cleaned up'])
  assert.deepEqual(cut('已归档，工作树将被清理'), ['已归档', '工作树将被清理'])
  assert.deepEqual(cut('Pin failed! Try again.'), ['Pin failed!', 'Try again.'])
  // A sentence comes before a semicolon: what failed stays in the title.
  assert.deepEqual(cut('Archived; worktree cleanup failed. The branch is retained. Check the worktree.'), ['Archived; worktree cleanup failed', 'The branch is retained. Check the worktree.'])
})

test('one part, a long first part and dots inside a word stay whole', () => {
  for (const text of ['Session ID copied', 'Saved v0.7.0 to a.b', 'Open the original session to complete migration before creating a branch.', `${'long '.repeat(13)}. More`]) assert.deepEqual(cut(text), [text])
})

test('three stand at once, and the same words only once', () => {
  let seq = 0
  const all = [['archived', 'a'], ['archived', 'b'], ['sessionIdCopied'], ['archived', 'c'], ['sessionIdCopied']]
    .reduce((list, [kind, sessionId]) => stackToast(list, { kind, sessionId, seq: ++seq }), [])
  assert.deepEqual(all.map(({ kind, sessionId, seq }) => [kind, sessionId, seq]), [['archived', 'b', 2], ['archived', 'c', 4], ['sessionIdCopied', undefined, 5]])
  // What becomes of the archive takes the place of what was promised.
  assert.deepEqual(stackToast(all, { kind: 'stoppedAndArchived', sessionId: 'b', message: 'cleanup failed', seq: 6 }).map(({ seq }) => seq), [4, 5, 6])
  // None goes while it is read.
  assert.equal(stackToast(all, { kind: 'pinFailed', seq: 6 }, true).length, 4)
})
