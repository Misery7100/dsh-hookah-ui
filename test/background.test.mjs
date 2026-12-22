// Spec 0020: what the background work line counts and says.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { build } from 'esbuild'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
const load = async (options) => {
  const out = await build({ bundle: true, format: 'esm', write: false, platform: 'node', nodePaths: [join(dshRoot, 'node_modules')], ...options })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
// dsh's own reader of tool-call arguments, so the test knows how it hands out strings.
const { PartialArguments } = await load({ entryPoints: [join(dshRoot, 'node_modules/@deepseek-ai/dsh-util-values/src/partial-json.ts')] })
const { backgroundWork, backgroundWords, waitedOnCommands } = await load({
  entryPoints: ['.forks/dsh-client-ui-session-panel/src/client/background.ts'],
  // island.ts needs the store package only for an equality check the words never reach.
  plugins: [{ name: 'store', setup(b) {
    b.onResolve({ filter: /^@deepseek-ai\/dsh-client-store$/ }, () => ({ path: 'store', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const shallowEqual = Object.is' }))
  } }],
})

const t = (key, params = {}) => ({ 'island.part': '{title} {count}', 'island.separator': ', ' })[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]))
const item = (text, status = 'running') => ({ id: text, text, status })
const say = (activities, waitedOn = [], english = true) => {
  const items = new Map(activities.map(([id, , list]) => [id, list]))
  const parts = activities.map(([id, title, list, uncounted]) => {
    const count = list.filter(i => i.status === 'running' || i.status === 'attention').length
    return { id, title, count: uncounted && count > 0 ? undefined : count }
  })
  const { words, detail } = backgroundWords(backgroundWork(parts, items, waitedOn), english, t)
  return detail === '' ? words : `${words} · ${detail}`
}
const subagents = (...list) => ['subagents', 'Subagents', list]
const jobs = (...list) => ['background-jobs', 'Background jobs', list]

test('counts per kind, and the name of a single item', () => {
  assert.equal(say([subagents(item('Review J1-J4')), jobs()]), '1 subagent working · Review J1-J4')
  assert.equal(say([subagents(item('a')), jobs(item('b'), item('c'))]), '1 subagent working, 2 background jobs running')
  assert.equal(say([subagents(item('a'), item('b'), item('old', 'done')), jobs(item('c'))]), '2 subagents working, 1 background job running')
  assert.equal(say([subagents(item('old', 'done')), jobs()]), '')
})

test('other activities and other languages read as dsh names them', () => {
  assert.equal(say([['tasks', 'Tasks', [item('a'), item('b', 'attention')]]]), 'Tasks 2')
  assert.equal(say([['computer', 'Computer Use', [item('Firefox'), item('Files')], true]]), 'Computer Use')
  assert.equal(say([['computer', 'Computer Use', [item('Firefox')], true]]), 'Computer Use · Firefox')
  assert.equal(say([subagents(item('a')), jobs(item('b'))], [], false), 'Subagents 1, Background jobs 1')
})

test('a command the agent is waiting on is not background work', () => {
  const args = values => PartialArguments.fromText(JSON.stringify(values))
  const call = (values, subCalls = [], phase = 'start') => ({ phase, args: args(values), subCalls })
  const waitedOn = waitedOnCommands([
    call({ command: 'npm test' }), call({ command: 'sleep 9', run_in_background: true }), call({ path: 'a.txt' }),
    call({ command: 'half' }, [], 'preparing'),
    call({ code: 'x' }, [call({ command: 'ls' }), { kind: 'tool-result', args: args({ command: 'done' }), subCalls: [] }]),
  ])
  assert.deepEqual(waitedOn, ['npm test', 'ls'])
  assert.equal(say([jobs(item('npm test'))], waitedOn), '')
  assert.equal(say([jobs(item('sleep 9'), item('npm test'))], waitedOn), '1 background job running · sleep 9')
  assert.equal(say([jobs(item('npm test'), item('npm test'))], waitedOn), '1 background job running · npm test', 'one call hides one job')
  assert.equal(say([subagents(item('ls'))], waitedOn), '1 subagent working · ls')
})
