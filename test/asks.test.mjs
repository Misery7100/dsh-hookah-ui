// Spec 0033: the words of a waiting line, an approval's reason in parts, and names in a question as code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const load = async (file) => {
  const out = await build({ entryPoints: [`.forks/${file}`], bundle: true, format: 'esm', write: false })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
const { asksFor } = await load('dsh-client-ui-chat/src/client/chat/asks.ts')
const { askedAccess, runsCommand } = await load('dsh-client-ui-approval/src/client/reason.ts')
const { inlineCode, questionMarkdown, withNames } = await load('dsh-client-ui-user-questions/src/client/names.ts')

test('what a session waits for', () => {
  assert.equal(asksFor(undefined), undefined)
  assert.equal(asksFor({ kind: 'approval' }), 'approval')
  assert.equal(asksFor({ kind: 'plan-review' }), 'review')
  assert.equal(asksFor({ kind: 'question', questions: [{ id: 'q' }] }), 'answer')
  assert.equal(asksFor({ kind: 'question', questions: [{ id: 'q' }], review: [] }), undefined, 'an answer opened to read')
  const state = value => ({ kind: 'question', questions: [{ id: 'q' }], snapshot: () => ({ state: value }) })
  assert.deepEqual(['open', 'continued'].map(value => asksFor(state(value))), ['answer', undefined], 'the agent stopped waiting')
  assert.equal(asksFor({ kind: 'question', questions: [{ id: 'cua-app-access', intent: { kind: 'approval' } }] }), 'approval', 'computer use')
})

test('dsh\'s audit reason in parts, and no part of any other reason', () => {
  assert.deepEqual(askedAccess('escalate sandbox to danger-full-access: Writes to: the main checkout\nand back'), { mode: 'danger-full-access', why: 'Writes to: the main checkout\nand back' })
  assert.deepEqual(askedAccess('escalate sandbox to workspace-write on build-1 in /srv/app: Builds it'), { mode: 'workspace-write', why: 'Builds it', where: { host: 'build-1', directory: '/srv/app' } })
  // What the agent writes comes after the colon and cannot pose as a host or an access.
  assert.deepEqual(askedAccess('escalate sandbox to danger-full-access: on my word in /tmp: fine'), { mode: 'danger-full-access', why: 'on my word in /tmp: fine' })
  for (const reason of [undefined, '', 'Rule: git push needs a word', 'please escalate sandbox to workspace-write: x']) assert.equal(askedAccess(reason), undefined)
  assert.deepEqual(['bash', 'pwsh', 'terminal_send', 'terminal_close', 'mcp__mail__send', 'write'].map(runsCommand), [true, true, true, false, false, false])
})

test('names in a text without backticks become code, prose does not', () => {
  const code = text => [...withNames(text).matchAll(/`([^`]+)`/g)].map(m => m[1])
  assert.deepEqual(code('issue_token refuses; see assurance.py:876,930 and src/client/work.js, then run it() with --owner.'), ['issue_token', 'assurance.py:876,930', 'src/client/work.js', 'it()', '--owner'])
  assert.deepEqual(code('The signer suite is no longer admitted for verify: what should issuance/refresh do? e.g. 3.5 or v1.2, A/B, well-known.'), [])
  assert.deepEqual(code('Read /etc/hosts, ~/.dsh/settings.yml:4, .env and __init__.py; or /srv/app/main.py.'), ['/etc/hosts', '~/.dsh/settings.yml:4', '.env', '__init__.py', '/srv/app/main.py'])
  assert.deepEqual(code('client.close() with _private_name, owner_id/user_id'), ['client.close()', '_private_name', 'owner_id/user_id'])
  const links = 'See [the plan](docs/plan.md) at https://a.dev/x?f=a_b.py and/or <https://a.dev/a_b>'
  assert.equal(withNames(links), links, 'links and addresses stay')
  assert.equal(withNames('Keep `a_b` and c_d'), 'Keep `a_b` and c_d', 'a writer who marks names marks them all')
  assert.deepEqual(inlineCode('Use a_b now'), ['Use ', 'a_b', ' now'])
  assert.deepEqual(inlineCode('No names'), ['No names'])
})

test('a question keeps its line breaks, and its lists', () => {
  assert.equal(questionMarkdown('One\nTwo\n\nThree'), 'One  \nTwo\n\nThree')
  assert.equal(questionMarkdown('Pick:\n- a\n- b\n1. c'), 'Pick:\n- a\n- b\n1. c')
})
