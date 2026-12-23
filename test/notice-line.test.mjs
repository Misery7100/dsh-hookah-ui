// Spec 0037 rows 1-3: what the lines about the conversation itself say, and which of them open.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// The components run once, without a browser: hooks give their first value, elements become text and attributes.
const stubs = {
  react: `export const memo = c => c, useState = v => [typeof v === 'function' ? v() : v, () => {}], useId = () => 'id', useRef = current => ({ current }), useEffect = () => {}, useMemo = f => f(), useCallback = f => f, useLayoutEffect = () => {}, useSyncExternalStore = (_, read) => read()`,
  'react/jsx-runtime': `export const Fragment = 'fragment', jsx = (type, props) => typeof type === 'function' ? type(props) : { type, props }, jsxs = jsx`,
  // Any part of dsh's, by its name.
  '@deepseek-ai/dsh-client-ui-primitives/client': `module.exports = Object.create(new Proxy({}, { get: (_, name) => typeof name === 'string' ? props => ({ type: name, props }) : undefined }))`,
}
const plugin = { name: 'stubs', setup(b) {
  b.onResolve({ filter: /^(react(\/jsx-runtime)?|@deepseek-ai\/.*)$/ }, ({ path }) => ({ path, namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: stubs[path] ?? '' }))
} }
const C = './.forks/dsh-client-ui-chat/src/client'
const out = await build({ bundle: true, format: 'esm', write: false, outdir: 'out', jsx: 'automatic', plugins: [plugin], stdin: { resolveDir: '.', loader: 'ts', contents: `
  export { CompactionCommandCard } from '${C}/chat/CompactionCommandCard.tsx'
  export { GenericCommandCard } from '${C}/chat/GenericCommandCard.tsx'
  export { NoticeLine } from '${C}/chat/NoticeLine.tsx'
  export { RetryNodeView, TurnMaxTokensNodeView } from '${C}/chat/MessageItem.tsx'
  export { TurnTriggerNodeView } from '${C}/chat/TurnTriggerNodeView.tsx'
  export { en } from '${C}/locale.ts'` } })
const { CompactionCommandCard, GenericCommandCard, NoticeLine, RetryNodeView, TurnMaxTokensNodeView, TurnTriggerNodeView, en } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles.find(file => file.path.endsWith('.js')).text).toString('base64')}`)

// 'number.thousand' is one of dsh's shared words.
const t = (key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), en[key] ?? { 'number.thousand': '{value}K', 'duration.milliseconds': '{milliseconds} ms' }[key])
const walk = node => Array.isArray(node) ? node.flatMap(walk) : node === null || typeof node !== 'object' ? [node] : [node, ...walk(node.props.children)]
const words = tree => walk(tree).filter(x => typeof x === 'string' || typeof x === 'number').join('')
const has = (tree, test) => walk(tree).some(x => typeof x === 'object' && x !== null && test(x))
const opens = tree => has(tree, x => x.type === 'IconChevronRightOutlineRegular') && has(tree, x => x.type === 'button')
const live = tree => has(tree, x => x.props['data-chat-running'] === '') && has(tree, x => 'data-hui-sign' in x.props) && has(tree, x => x.type === 'TextShimmer')

const command = outcome => ({ kind: 'command', seq: 1, time: 1, commandId: 'c', name: 'compact', args: null, outcome })
const done = (items, tokens) => ({ kind: 'compaction', seq: 2, time: 2, summaryEventSeq: 2, shadowedItemCount: items, shadowedTokenCount: tokens })
const card = props => CompactionCommandCard({ t, openCompaction: undefined, ...props })

test('a compaction in words, without the command\'s name', () => {
  const running = card({ node: command(null) })
  assert.equal(words(running).replace(en['row.running'], ''), 'Compacting context')
  assert.ok(live(running) && !opens(running))
  const compacted = card({ node: command({ kind: 'success', text: 'ok' }), compaction: done(1131, 149811), openCompaction: async () => null })
  assert.equal(words(compacted).replace(en['message.compaction.open'], ''), 'Context compacted · 1,131 items, ~150K tokens')
  assert.ok(opens(compacted) && !live(compacted))
  assert.ok(!opens(card({ node: command(null), compaction: done(3, 900) })), 'nothing to open without the side panel')
  const failed = card({ node: command({ kind: 'error', text: 'No useful summary.' }) })
  assert.equal(words(failed).replace(en['row.failed'], ''), 'Context not compacted · No useful summary.')
  assert.ok(has(failed, x => x.props['data-tone'] === 'error') && !opens(failed))
})

test('any other command as typed, its long answer below', () => {
  const short = GenericCommandCard({ t, node: { ...command({ kind: 'success', text: 'Goal set' }), name: 'goal' } })
  assert.equal(words(short), '/goal · Goal set')
  assert.ok(!opens(short))
  const long = GenericCommandCard({ t, node: { ...command({ kind: 'success', text: 'one\ntwo' }), name: 'todos' } })
  assert.ok(opens(long) && has(long, x => x.props['data-cut'] === true), 'its line stays one')
})

test('a failure keeps its code last, and a line without a detail has no dot', () => {
  assert.equal(words(NoticeLine({ t, title: 'This turn failed', detail: 'Not reachable.', code: 'TRANSPORT', tone: 'error' })), 'This turn failed · Not reachable. · TRANSPORT')
  assert.equal(words(NoticeLine({ t, title: 'Context compacted', detail: '' })), 'Context compacted')
})

test('a retry shows that the turn works until its answer shows something, and not in a stopped session', () => {
  const retry = (retryState, inFlight) => ({ current: { seq: 7, turn: 1, step: 1, retry: 2, mode: 'normal', maxRetries: 5, delayMs: 4000, retryState, failure: { message: 'Not reachable.', code: 'TRANSPORT' } }, inFlight, failed: false })
  const row = (data, { running = true, later = [] } = {}) => {
    const nodes = new Map([['a', { kind: 'model-retry', data }], ...later.map((blocks, i) => [`b${i}`, { kind: 'assistant-step', data: { status: 'running', blocks } }])])
    const snapshot = { nodes, timeline: { turnOrder: [1], turns: new Map([[1, { status: 'open' }]]) }, locations: { getTurn: () => [...nodes.keys()] } }
    return RetryNodeView({ t, node: { data }, inspectRequest: undefined, useChat: f => f(snapshot), useSession: f => f({ running }) })
  }
  const said = tree => words(walk(tree).find(x => x?.props?.['data-hui-notice'] === ''))
  const waits = row(retry('scheduled', false))
  assert.equal(said(waits), 'Retrying model request (2/5) · 4s')
  assert.ok(live(waits) && opens(waits))
  const asked = row(retry('started', true))
  assert.equal(said(asked), 'Retrying model request (2/5)', 'no countdown once it is sent')
  assert.ok(live(asked))
  for (const [settled, why] of [[row(retry('started', true), { later: [[{ kind: 'reasoning', text: 'Hm' }]] }), 'thinking'], [row(retry('started', true), { running: false }), 'stopped'], [row(retry('started', false)), 'done']]) {
    assert.ok(!live(settled), why)
    assert.equal(words(settled), 'Retried model request (2/5)'.repeat(2), 'the same words for a screen reader')
  }
})

test('the output limit in amber, and the receipt of Continue without an icon', () => {
  assert.ok(has(TurnMaxTokensNodeView({ t }), x => x.props['data-tone'] === 'warning'))
  const receipt = TurnTriggerNodeView({ t, node: { data: { source: { kind: 'retry' }, content: [] }, location: { kind: 'unresolved' } }, turnProcess: undefined })
  assert.equal(words(receipt), en['message.continuation.requested'])
  assert.ok(!opens(receipt) && !has(receipt, x => /^Icon/.test(x.type)))
})
