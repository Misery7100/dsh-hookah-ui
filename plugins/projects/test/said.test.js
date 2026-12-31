import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { apply } from '../host/index.js'
import { excerptOf, longerGroups } from '../host/said.js'
import { openStore } from '../host/store.js'
import { fakeCtx, tmp } from './helpers.js'

const day = (n) => Date.UTC(2026, 11, n)
/** DSH's index as its README states it: a message counts when it has every term, and a session gives one hit. */
function indexOf(messages, { complete = true, enabled = true, counts = true } = {}) {
  const asked = []
  return {
    asked,
    capabilities: () => ({ enabled, indexedFields: ['prompt', 'response'], maxLimit: 100 }),
    async search(query) { asked.push(query); return { items: [], hasMore: false, complete } },
    async * stream(query) {
      asked.push(query)
      const terms = [...query.query.matchAll(/"([^"]+)"/g)].map((m) => m[1])
      const hits = new Map()
      for (const m of messages) {
        if (!query.scope.paths.includes(m.cwd) || query.excludeSessionIds.includes(m.session) || !terms.every((term) => m.text.toLowerCase().includes(term))) continue
        hits.set(m.session, { sessionId: m.session, parentSession: m.parent, createdAt: m.began ?? 0, match: { field: m.field ?? 'response', seq: m.seq ?? 0, time: m.at, snippet: `short: ${m.text.slice(0, 20)}`, highlights: [] } })
      }
      yield { type: 'matches', items: [...hits.values()].slice(0, query.limit) }
      yield { type: 'done', hasMore: hits.size > query.limit, complete, ...(complete ? {} : { progress: { state: 'indexing', ...(counts ? { counts: { indexed: 3, total: 9 } } : {}) } }) }
    },
  }
}

async function open(messages, options) {
  const dsh = process.env.DSH_HOME = tmp(), root = join(dsh, 'hookah-harness', 'projects'), repo = tmp()
  const home = join(root, 'projects', 'dot'), old = join(dsh, 'earlier-name', 'projects', 'dot')
  mkdirSync(join(home, 'memory'), { recursive: true })
  mkdirSync(old, { recursive: true })
  writeFileSync(join(home, 'memory', 'MEMORY.md'), '- 2026-12-20: tables are plural\n')
  const store = openStore(root)
  store.data.projects.dot = { id: 'dot', name: 'Dot', dirs: [repo], memory: 'memory/MEMORY.md', createdAt: 'x', coordinatorSessionId: 'hub' }
  store.data.projects.other = { id: 'other', name: 'Other', dirs: [tmp()], memory: 'memory/MEMORY.md', createdAt: 'x' }
  store.data.threads.t1 = { projectId: 'dot', branch: 'hookah/dot-1', createdAt: 'x' }
  store.save()
  store.close()
  const list = messages({ home, old, repo }), search = options?.index === null ? undefined : options?.index ?? indexOf(list, options)
  const sessionController = {
    async events({ address, maxMessages, beforeSeq }) {
      const m = list.find((one) => one.session === (address.sessionId ?? address.childSessionId) && (one.seq ?? 0) === beforeSeq - 1)
      if (m === undefined || m.gone || (address.kind === 'subagent') !== (m.subagent === true) || maxMessages !== 1) throw new Error('no such session')
      const content = [{ type: 'text', text: m.text }]
      return { records: [{ event: { seq: beforeSeq - 1, type: m.field === 'prompt' ? 'user/message' : 'assistant/message', data: m.field === 'prompt' ? { content, source: { kind: 'user', ...(m.typed ? { rpcId: 'r' } : {}) } } : { message: { content } } } }], hasMore: true }
    },
  }
  const ctx = fakeCtx({ agents: {}, tools: {}, sessionController, ...(search === undefined ? {} : { sessionSearch: search }) })
  apply(ctx, { root, refreshMs: 0 })
  const read = async (id, header = { cwd: home }) => {
    let tool
    await ctx.listeners['agent/created']({ source: 'startup', agent: { id, session: { header, append() {} }, inject() {}, ctx: { effect: (fn) => fn(), tools: { restrict: () => () => {}, register: (one) => { if (one.name === 'projects_memory_read') tool = one; return () => {} } }, prompt: { section: () => () => {} } } } })
    return tool
  }
  return { ctx, read, search, home, repo }
}

test('a coordinator\'s search also finds what past sessions said, with the date and who said it', async () => {
  const { ctx, read, search } = await open(({ home, old, repo }) => [
    { session: 'before', cwd: old, at: day(22), field: 'prompt', typed: true, text: 'Drop the Inngest\nintegration' },
    { session: 'hub', cwd: home, at: day(30), text: 'inngest integration, said by the session that searches' },
    { session: 'sub', parent: 'before', subagent: true, cwd: home, at: day(24), seq: 7, text: 'The Inngest integration is gone' },
    { session: 't1', parent: 'before', cwd: home, at: day(23), field: 'prompt', text: 'Remove the inngest integration' },
    { session: 'code', cwd: repo, at: day(29), text: 'inngest integration in a session outside the project' },
    { session: 'fork', parent: 'hub', cwd: home, at: day(20), began: day(25), text: 'inngest integration, copied from the session it was forked from' },
    { session: 'far', cwd: join(home, '..', 'other'), at: day(28), text: 'inngest integration of another project' },
    { session: 'lost', cwd: home, at: day(21), gone: true, text: 'inngest integration that can no longer be read' },
  ])
  const tool = await read('hub')
  assert.match(tool.description, /excerpts of what the owner and agents said/)
  assert.equal(await tool.execute({ search: 'Inngest integration' }), [
    '[no line has any of the words: inngest, integration]', '',
    '[4 past sessions have every word, newest first]',
    '2026-12-24, agent: The Inngest integration is gone',
    '2026-12-23, agent: Remove the inngest integration',
    '2026-12-22, owner: Drop the Inngest integration',
    '2026-12-21, agent: short: inngest integration',
  ].join('\n'))
  assert.equal(await tool.execute({ topic: 'none', search: 'inngest' }), 'no memory topic none; topics: none', 'a topic has no sessions')
  assert.equal(await tool.execute({ search: 'plural' }), '[1 line has every word, newest first]\nMEMORY: - 2026-12-20: tables are plural\n\n[no message in past sessions has the word]')
  assert.ok(!(await tool.execute({})).includes('session'), 'a read is only the file')
  assert.ok(search.asked.some((query) => query.limit === 1), 'its start had DSH build the index')
  ctx.dispose()
})

test('without a message that has every word, those with the most of them count', async () => {
  const { ctx, read } = await open(({ home }) => [
    { session: 'a', cwd: home, at: day(22), text: 'the envelope format was frozen' },
    { session: 'b', cwd: home, at: day(23), text: 'an independent review of the envelope' },
    { session: 'c', cwd: home, at: day(24), text: 'envelope' },
  ])
  const tool = await read('hub')
  assert.match(await tool.execute({ search: 'envelope review frozen "nobody' }), /\n\n\[2 past sessions have 2 of the 4 words, none has more, newest first\]\n2026-12-23, agent: an independent.*\n2026-12-22, agent: the envelope/)
  assert.match(await tool.execute({ search: 'envelope zebra' }), /\[3 past sessions have 1 of the 2 words, none has more, newest first\]\n2026-12-24/)
  assert.match(await tool.execute({ search: 'one two three four five six frozen envelope nine' }), /1 past session has 2 of the first 8 words, none has more, newest first\]\n2026-12-22/)
  assert.match(await tool.execute({ search: 'zebra lion' }), /\n\n\[no message in past sessions has any of the words\]$/)
  ctx.dispose()
})

test('more than five sessions, and an index that is still being built', async () => {
  const { ctx, read } = await open(({ home }) => Array.from({ length: 104 }, (_, i) => ({ session: `s${i}`, cwd: home, at: day(1) + i, text: 'kafka' })), { complete: false })
  const found = (await (await read('hub')).execute({ search: 'kafka' })).split('\n').slice(2)
  assert.equal(found[0], '[100 or more past sessions have every word; 5 of them follow, add words to narrow it; DSH has read 3 of 9 sessions so far]')
  assert.equal(found.length, 6)
  ctx.dispose()
  // Without counts it may only be the look through the stored sessions that takes long, so once complete is enough.
  const states = [false, true, false], list = [{ session: 'a', cwd: '', at: day(2), text: 'kafka' }]
  const slow = await open(({ home }) => { list[0].cwd = home; return list }, { index: { ...indexOf([]), stream: (query) => indexOf(list, { complete: states.shift(), counts: false }).stream(query) } })
  const tool = await slow.read('hub'), first = async () => (await tool.execute({ search: 'kafka' })).split('\n')[2]
  assert.equal(await first(), '[1 past session has every word, newest first; some sessions may be missing]')
  assert.equal(await first(), '[1 past session has every word, newest first]')
  assert.equal(await first(), '[1 past session has every word, newest first]')
  slow.ctx.dispose()
})

test('only a coordinator and the owner\'s own session look through sessions, and only where DSH can', async () => {
  const messages = ({ home }) => [{ session: 'a', cwd: home, at: day(22), text: 'kafka' }]
  const { ctx, read, home, repo } = await open(messages)
  const hears = async (id, header) => { const tool = await read(id, header); return [/past sessions/.test(tool.description), /past session/.test(await tool.execute({ search: 'kafka' }))] }
  assert.deepEqual(await hears('mine', { cwd: home }), [true, true])
  assert.deepEqual(await hears('t1', { cwd: home }), [false, false], 'a thread')
  assert.deepEqual(await hears('reviewer', { cwd: home, origin: 'subagent', parentSession: 'hub' }), [false, false])
  assert.deepEqual(await hears('second', { cwd: home, origin: 'subagent', parentSession: 'reviewer' }), [false, false], 'a subagent of a subagent')
  assert.deepEqual(await hears('aside', { cwd: home, origin: 'side', parentSession: 't1' }), [false, false], 'a side conversation of a thread')
  assert.deepEqual(await hears('code', { cwd: repo }), [false, false], 'a session in a code folder')
  ctx.dispose()
  for (const options of [{ index: null }, { enabled: false }]) {
    const without = await open(messages, options)
    const tool = await without.read('hub')
    assert.ok(!/past sessions/.test(tool.description))
    assert.equal(await tool.execute({ search: 'kafka' }), '[no line has the word: kafka]')
    without.ctx.dispose()
  }
  const broken = indexOf([])
  broken.stream = async function * () { throw new Error('disk full') }
  const failing = await open(messages, { index: broken })
  assert.equal(await (await failing.read('hub')).execute({ search: 'kafka' }), '[no line has the word: kafka]\n\n[the past sessions could not be searched]')
  failing.ctx.dispose()
})

test('an excerpt is cut where most of the words stand together, and never through a letter', () => {
  assert.equal(excerptOf('one\n two', ['two']), 'one two')
  const text = `kafka ${'x'.repeat(3000)} kafka owner ${'y'.repeat(3000)}`
  const part = excerptOf(text, ['kafka', 'owner'])
  assert.match(part, /^…x+ kafka owner y+…$/)
  assert.equal(part.length, 1200)
  assert.match(excerptOf(`${'x'.repeat(3000)} the owner`, ['owner']), /^…x+ the owner$/)
  assert.equal(excerptOf(`${'🦊'.repeat(700)}`, ['none']).isWellFormed(), true)
  assert.equal(excerptOf(`x${'🦊'.repeat(700)}`, ['none']).isWellFormed(), true)
  assert.deepEqual(longerGroups([['a'], ['b'], ['c']]), [['a', 'b'], ['a', 'c'], ['b', 'c']])
  assert.deepEqual(longerGroups([['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'd']]), [['a', 'b', 'c']], 'b, c and d need c with d')
})

test('a number counts only when it stands whole, and a search that takes long keeps what it has', async (t) => {
  const list = ({ home }) => [
    { session: 'a', cwd: home, at: day(22), text: 'merged #12 today' },
    { session: 'b', cwd: home, at: day(23), text: 'merged #129 today' },
  ]
  const { ctx, read } = await open(list)
  const tool = await read('hub')
  assert.match(await tool.execute({ search: '#12' }), /\[1 past session has every word, newest first\]\n2026-12-22, agent: merged #12 today$/)
  assert.match(await tool.execute({ search: '29' }), /\n\n\[past sessions have 29 only inside longer numbers\]$/)
  ctx.dispose()
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const slow = await open(({ home }) => [{ session: 'a', cwd: home, at: day(22), text: 'one two' }, { session: 'b', cwd: home, at: day(23), text: 'three' }])
  const stream = slow.search.stream
  slow.search.stream = (query) => { now += 1500; return stream(query) }
  assert.match(await (await slow.read('hub')).execute({ search: 'one two three four' }), /\[2 past sessions have 1 of the 4 words, newest first\]\n2026-12-23/)
  slow.ctx.dispose()
})
