// Spec 0001 row 82: the to-do card says that something is in progress only while the agent works.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const stubs = {
  react: 'export const useState = () => [false, () => {}]',
  'react/jsx-runtime': 'export const jsx = (type, props) => ({ type, props }), jsxs = jsx',
  '@deepseek-ai/dsh-client-ui-primitives/client': 'export const IconChecklistOutlineRegular = 0, IconChevronDownOutlineRegular = 0, IconChevronUpOutlineRegular = 0, StateDot = "dot"',
}
const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-conversation/src/client/skeleton/TodoPanel.tsx'], bundle: true, format: 'esm', write: false, jsx: 'automatic', loader: { '.css': 'empty' },
  plugins: [{ name: 'stubs', setup(b) {
    b.onResolve({ filter: /^react|primitives/ }, ({ path }) => ({ path, namespace: 'stub' }))
    b.onResolve({ filter: /locales\.ts$/ }, () => ({ path: 'locales', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: stubs[path] ?? 'export const NS = "conversation"' }))
    b.onLoad({ filter: /\.module\.css$/ }, () => ({ contents: 'export default {}', loader: 'js' }))
  } }],
})
const { TodoDock } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

/** The card's words and the state of each dot. */
const card = (todos, running) => {
  const words = [], dots = []
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk)
    if (typeof node === 'string') return words.push(node)
    if (typeof node?.type === 'function') return walk(node.type(node.props))
    if (node?.type === 'dot') dots.push(node.props.state)
    if (node?.props) walk(node.props.children)
  }
  walk(TodoDock({ useProjection: () => todos, useSession: pick => pick({ running }), t: (key, values) => `${key}${values ? ` ${Object.values(values).join('/')}` : ''}` }))
  return { words: words.join(' '), dots }
}

test('a list that a stopped agent left unfinished has nothing in progress', () => {
  const todos = [{ content: 'a', status: 'completed' }, { content: 'b', status: 'in_progress' }, { content: 'c', status: 'pending' }]
  assert.match(card(todos, true).words, /done 1.*active 1.*pending 1/)
  assert.deepEqual(card(todos, true).dots, ['done', 'ongoing', 'idle'])
  assert.match(card(todos, false).words, /todo\.completed 1\/3/)
  assert.deepEqual(card(todos, false).dots, ['done', 'idle', 'idle'])
  assert.equal(card(null, false).words, '')
})
