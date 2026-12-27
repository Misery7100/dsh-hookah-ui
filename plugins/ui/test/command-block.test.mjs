// Spec 0047 row 3: the block of a command.
import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'
import { watchCopied } from '../client/copied.js'

const { outputFiles: [{ text: code }] } = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-chat/src/client/chat/command-marks.ts'], bundle: true, format: 'esm', write: false })
const { commandMarks } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)
const call = (text, cwd, more = []) => ({ kind: 'tool-call', data: { root: { kind: 'tool-result', meta: cwd === undefined ? undefined : { cwd }, content: [{ type: 'text', text }, ...more] } } })

test('the folder is named only for a command that ran in another one than the session', () => {
  for (const same of ['/w/app', '/w/app/', '/w/app/.', '/w/app/web/..', '.', 'sub']) assert.equal(commandMarks(call('x', same), ['/w/app']), undefined, same)
  assert.equal(commandMarks(call('x', 'C:\\w\\app\\.'), ['C:\\w\\app']), undefined)
  assert.equal(commandMarks(call('x', '/trees/fix'), ['/w/app', '/trees/fix']), undefined, 'moved to a worktree')
  assert.equal(commandMarks(call('x', '/w/app/web'), ['/w/app', undefined]), 'elsewhere')
  assert.equal(commandMarks(call('x', undefined), ['/w/app']), undefined, 'an old result without a folder')
  assert.equal(commandMarks(call('x', '/w'), [undefined]), undefined)
  assert.equal(commandMarks({ kind: 'tool-call', data: { root: { phase: 'running' } } }, ['/w']), undefined)
  assert.equal(commandMarks({ kind: 'user', data: {} }, ['/w']), undefined)
})

test('a command that printed nothing has no second part, whatever it ended with', () => {
  assert.equal(commandMarks(call('(no output)', '/w'), ['/w']), 'silent')
  assert.equal(commandMarks(call('(no output)\n[exit code: 1]', '/tmp'), ['/w']), 'elsewhere silent')
  assert.equal(commandMarks(call('(no output)\n[timed out after 5000ms]', '/w'), ['/w']), undefined, 'the row does not say so')
  assert.equal(commandMarks(call('(no output)\n[stopped: by you]\n[killed by signal: SIGTERM]', '/w'), ['/w']), undefined)
  assert.equal(commandMarks(call('(no output)\nbut more', '/w'), ['/w']), undefined)
  assert.equal(commandMarks(call('(no output)', '/w', [{ type: 'image' }]), ['/w']), undefined)
})

test("Copy shows a check while dsh's word says so, and is plain again after", () => {
  let click, seen
  const marks = new Set()
  const button = { textContent: 'Copy', hasAttribute: name => marks.has(name), setAttribute: name => marks.add(name), removeAttribute: name => marks.delete(name) }
  globalThis.MutationObserver = class { constructor(f) { seen = f } observe() {} disconnect() { seen = undefined } }
  const stop = watchCopied({ addEventListener: (_, f) => { click = f }, removeEventListener: () => { click = undefined } })
  click({ target: { closest: () => null } })
  assert.equal(seen, undefined, 'another press')
  click({ target: { closest: () => button } })
  button.textContent = 'Copied'; seen()
  assert.ok(marks.has('data-hui-copied'))
  button.textContent = 'Copy'; seen()
  assert.deepEqual([marks.size, seen], [0, undefined])
  stop(); assert.equal(click, undefined)
})
