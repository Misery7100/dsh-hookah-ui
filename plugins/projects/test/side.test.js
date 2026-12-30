// A project's row in the sidebar's mode Projects (0163 row 10).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dayGroup, projectOnScreen, sideRow, waitsOf } from '../client/state.js'
import { EN } from '../client/words.js'

const now = 1e12, hour = 3600000
const row = (extra, asking = new Map()) => { const { words, tone, sessionId } = sideRow(project(extra), asking, now, key => EN[key]); return [words, tone, sessionId] }
const project = extra => ({ id: 'p', name: 'P', threads: [], coordinator: { sessionId: 'c', state: 'idle' }, ...extra })
const thread = (sessionId, state, extra) => ({ sessionId, state, createdAt: 1, worktree: '/w', branch: 'b', ...extra })

test('a row says who waits and what works, else since when it rests', () => {
  assert.deepEqual(row({}), ['Idle', undefined, 'c'])
  assert.deepEqual(row({ coordinator: { sessionId: 'c', state: 'idle', lastTurnAt: now - 5 * hour }, threads: [thread('t', 'idle', { lastReportAt: now - 3 * hour })] }), ['Idle · 3h ago', undefined, 'c'])
  const threads = [thread('a', 'working'), thread('b', 'idle')]
  assert.deepEqual(row({ threads }), ['1 thread working', 'work', 'c'])
  assert.deepEqual(row({ threads }, new Map([['b', { pendingInteraction: 'question' }]])), ['1 needs you · 1 thread working', 'ask', 'c'])
  assert.deepEqual(row({}, new Map([['c', { running: true }]])), ['Working', 'work', 'c'], 'the coordinator itself')
  assert.deepEqual(row({ pausedAt: '2026-01-01', pauseReason: 'owner', ruleProposals: [{}, {}] }), ['Paused · 2 need you', 'ask', 'c'])
})

test('between its turns a row says what the coordinator waits on, in the session panel\'s words', () => {
  const said = (coordinator, threads = [], more) => row({ coordinator: { sessionId: 'c', state: 'idle', ...coordinator }, threads, ...more }).slice(0, 2)
  const a = thread('a', 'working'), b = thread('b', 'working')
  assert.deepEqual(said({ state: 'working', subagents: 2, jobs: 1 }, [a]), ['Working', 'work'], 'its own turn first')
  assert.deepEqual([said({ subagents: 2, jobs: 1 }, [a]), said({ subagents: 2 }, [a, b])], [['1 thread working', 'work'], ['2 threads working', 'work']])
  assert.deepEqual([said({ subagents: 1, jobs: 1 }), said({ subagents: 2 })], [['1 subagent working', 'work'], ['2 subagents working', 'work']])
  // A server left running is no work: the words, and no dot that pulses for days.
  assert.deepEqual([said({ jobs: 1 }), said({ jobs: 2 })], [['1 background job running', undefined], ['2 background jobs running', undefined]])
  assert.deepEqual(said({ subagents: 1 }, [], { ruleProposals: [{}] }), ['1 needs you · 1 subagent working', 'ask'])
  assert.deepEqual(said({ state: 'working' }, [a], { rollover: { from: 'c' } }), ['Rolling over · 1 thread working', 'work'])
})

test('a project at rest whose coordinator ended a turn unread says so; between its turns it does not (0163 row 9)', () => {
  const said = extra => row({ coordinator: { sessionId: 'c', state: 'idle', ...extra?.coordinator }, ...extra?.more }, new Map([['c', { completionUnread: true }]])).slice(0, 2)
  assert.deepEqual(said(), ['Unread', 'news'])
  assert.deepEqual([said({ more: { threads: [thread('a', 'working')] } }), said({ coordinator: { subagents: 1 } }), said({ coordinator: { jobs: 1 } })], [['1 thread working', 'work'], ['1 subagent working', 'work'], ['1 background job running', undefined]])
  assert.equal(said({ more: { ruleProposals: [{}] } })[1], 'ask')
})

test('under the coordinator\'s field stand the threads alone (0163 row 46)', () => {
  const counts = (extra, asking = new Map()) => { const { counts, need } = sideRow(project(extra), asking, now, key => EN[key]); return [counts, need] }
  assert.deepEqual(counts({}, new Map([['c', { running: true }]])), ['', 0], 'its own work is seen')
  assert.deepEqual(counts({ threads: [thread('a', 'working'), thread('b', 'idle')], pausedAt: '2026-01-01' }, new Map([['b', { pendingInteraction: 'question' }]])), ['1 needs you · 1 thread working', 1])
})

test('without a coordinator, or with one archived in dsh, the row opens no session', () => {
  assert.deepEqual(row({ coordinator: undefined }), ['No coordinator', undefined, undefined])
  assert.deepEqual(row({ coordinator: { sessionId: 'c', state: 'archived' }, threads: [thread('b', 'idle', { lastStatus: 'blocked' })] }), ['1 needs you · No coordinator', 'ask', undefined])
  assert.deepEqual(row({ archivedAt: new Date(now - 48 * hour).toISOString() }), ['Archived 2d ago', undefined, undefined])
})

test('the project on screen is the one of its session, also from a subagent\'s and without a coordinator', () => {
  const projects = [project({ id: 'p' }), project({ id: 'q', coordinator: undefined })], owners = { c: 'c', t: 'c', u: 'q' }
  const on = (id, more = {}) => projectOnScreen(projects, { ...more, [id]: { id, retainedBy: { mainView: 1 }, ...more[id] } }, owners)
  assert.deepEqual([on('c'), on('t'), on('u'), on('chat')], ['p', 'p', 'q', undefined])
  assert.equal(on('s', { s: { origin: 'subagent', parentId: 'side' }, side: { id: 'side', origin: 'side', parentId: 't' }, t: { id: 't' } }), 'p')
  assert.equal(on('s', { s: { origin: 'subagent', parentId: 's' } }), undefined, 'a loop ends')
  assert.deepEqual([projectOnScreen(projects, {}, owners), projectOnScreen(projects, { c: { id: 'c', retainedBy: { mainView: 1 } } }, undefined)], [undefined, undefined])
})

test('the dot in the switch counts a paused project and a proposed rule too', () => {
  assert.deepEqual([{}, { pausedAt: '2026-01-01' }, { ruleProposals: [{}] }].map(extra => waitsOf(project(extra))), [0, 1, 1])
})

test('the days of Done are the reader\'s, also after one with 25 hours (0167 row 6)', () => {
  const zone = process.env.TZ
  process.env.TZ = 'Europe/Berlin'
  try {
    const at = (...of) => new Date(...of).getTime(), now = at(2026, 9, 26, 9)
    assert.deepEqual([at(2026, 9, 26, 0, 30), at(2026, 9, 25, 0, 30), at(2026, 9, 24, 23), at(2026, 9, 20, 0, 30), at(2026, 9, 19, 23)].map((time) => dayGroup(time, now)),
      ['dayToday', 'dayYesterday', 'dayWeek', 'dayWeek', 'dayEarlier'])
  } finally { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone }
})

test('repositories on their way are work, one that failed waits for the owner (0171 row 11)', () => {
  const of = (...states) => ({ clones: states.map((state, i) => ({ name: `a/${i}`, dir: `/r/${i}`, state })) })
  assert.deepEqual(row(of('cloning', 'ready')), ['Cloning a/0', 'work', 'c'])
  assert.deepEqual(row(of('cloning', 'cloning', 'failed')), ['1 needs you · 2 repositories are being cloned', 'ask', 'c'])
  assert.deepEqual([waitsOf(project(of('failed'))), waitsOf(project(of('stopped', 'cloning')))], [1, 0])
})
