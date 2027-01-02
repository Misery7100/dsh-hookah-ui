import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { addOlder, memoryPage, searchMemory, splitTopic, cheapestStart, prBody, prReplies, prTitle, unanswered, reportBody, priceAt, periodOf, priceFactor, checkContract, checkInputs, contractText, criteriaNamed, failurePacket, parseReview, readTests, reviewBrief, testerBrief, reviewLines, numberLines, parseSort, sortBrief, reportStatus, withoutFigures, catalogRejects, checkTopic, newestMemory, datedLine, isPeak, usageCost, localDay, periodDays, nextThreadName, openStore, parseCommand, parsePeakHours, projectForCwd, reportText, readLater, sortedLine, withFindings, listLines, withoutTests } from '../host/store.js'
import { tmp, wait } from './helpers.js'

test('injected memory keeps the newest whole lines; topic names are checked (0111 rows 2, 4)', () => {
  assert.equal(newestMemory('a\nb', 10), 'a\nb', 'under the budget: as it is')
  assert.equal(newestMemory('- one\n\n- two\n- three', 14), '[1 older lines omitted; read them with projects_memory_read]\n- two\n- three', 'blank lines are not counted')
  assert.equal(newestMemory('- old\n' + 'x'.repeat(12), 10), `[1 older lines omitted; read them with projects_memory_read]\n${'x'.repeat(10)}\n\n[memory cut at 10 characters]`)
  for (const ok of ['api', 'db-2', 'a'.repeat(40)]) assert.equal(checkTopic(ok), ok)
  for (const bad of ['rules', '', 'A', '../x', 'a b', 'a'.repeat(41), 7]) assert.throws(() => checkTopic(bad), /^Error: topic must be 1-40 lowercase letters, digits or hyphens, and not rules$/, String(bad))
})

test('a memory page: newest whole lines, the left-out ones named, and pages that meet (0175 rows 2-3)', () => {
  const short = '- 2026-01-01: a\n\n- 2026-01-02: b\n'
  assert.equal(memoryPage(short), short, 'a file that fits is given as it is')
  const lines = Array.from({ length: 9 }, (_, n) => `- 2026-01-0${n + 1}: ${'x'.repeat(10)}`) // 24 characters each
  const text = `${lines.join('\n\n')}\n`
  assert.equal(memoryPage(text, { max: 99 }), `[lines 6-9 of 9; 5 older lines, 2026-01-01 to 2026-01-05, left out. Turn back with before: 6, or find one with search]\n${lines.slice(5).join('\n')}`)
  assert.equal(memoryPage(text, { max: 98 }).split('\n').length, 1 + 3, 'one character less, one line less')
  assert.equal(memoryPage(text, { max: 99, before: 2 }), `[lines 1-1 of 9]\n${lines[0]}`)
  assert.match(memoryPage(text, { max: 99, before: 3 }), /^\[lines 1-2 of 9\]\n/)
  assert.match(memoryPage(text, { max: 30, before: 3 }), /^\[lines 2-2 of 9; 1 older line, 2026-01-01 to 2026-01-01, left out\. Turn back with before: 2, /)
  assert.equal(memoryPage(text, { before: 1 }), '[no lines before line 1 of 9]')
  assert.equal(memoryPage(text, { max: 99, before: 50, archived: 1 }), memoryPage(text, { max: 99, archived: 1 }), 'past the end is the newest page')
  assert.equal(memoryPage(`a${'\n'.repeat(20)}b`, { max: 10 }), 'a\nb', 'blank lines do not make a page longer than it may be')
  // Turning back from the newest page to the first line gives each line once.
  const seen = []
  for (let before; ;) {
    const [head, ...rest] = memoryPage(text, { max: 99, before }).split('\n')
    seen.unshift(...rest)
    before = Number(/before: (\d+)/.exec(head)?.[1])
    if (!before) break
  }
  assert.deepEqual(seen, lines)
  // A line longer than a page comes alone and whole; lines without a date are counted without one.
  assert.equal(memoryPage(`old\n${'y'.repeat(50)}`, { max: 10 }), `[lines 2-2 of 2; 1 older line left out. Turn back with before: 2, or find one with search]\n${'y'.repeat(50)}`)
  // Archived lines are named on the newest page only.
  assert.equal(memoryPage('- a', { archived: 2 }), '[2 older lines of this topic are in the archive; find them with search]\n- a')
  assert.match(memoryPage(text, { archived: 1, max: 99 }), /search\]\n\[1 older line of this topic is in the archive; find it with search\]\n- /)
  assert.doesNotMatch(memoryPage(text, { archived: 1, max: 99, before: 5 }), /archive/)
})

test('a long topic is split: the newest lines that fit stay, the older ones move (0175 row 7)', () => {
  const text = 'a1\n\na2\na3\na4\n'
  assert.equal(splitTopic(text, 12, 5), undefined, 'at the limit nothing moves')
  assert.deepEqual(splitTopic(text, 11, 5), { older: ['a1', '', 'a2'], text: 'a3\na4\n' })
  assert.deepEqual(splitTopic('a1\n\nb2\n\nc3\n', 5, 7), { older: ['a1', ''], text: 'b2\n\nc3\n' }, 'blank lines stay where they are, but not at the top')
  assert.deepEqual(splitTopic('a1\nlonger than kept\n', 5, 5), { older: ['a1'], text: 'longer than kept\n' }, 'the newest line stays')
  assert.equal(splitTopic('one long line', 5, 5), undefined)
  // A move that wrote the archive and then stopped is made again without repeating a line.
  assert.equal(addOlder('', ['a', 'b']), 'a\nb\n')
  assert.equal(addOlder('x\na\nb\n', ['a', 'b', 'c']), 'x\na\nb\nc\n')
  assert.equal(addOlder('a\nx\n', ['a', 'b']), 'a\nx\na\nb\n')
})

test('a memory search: every word in any case and order, else the most of them, newest first, with a limit (0175 rows 4-6)', () => {
  const files = [
    { name: 'state, archived', text: '- 2026-01-01: PR #12 opened by the lock team\n' },
    { name: 'state', text: '- 2026-01-03: PR #12 merged\n- 2026-01-03: Lock order: rows, then pr #12\nno date, pr #12\n' },
    { name: 'MEMORY', text: undefined },
  ]
  assert.equal(searchMemory(files, ' #12  pr '), [
    '[4 lines have every word, newest first]', 'state: no date, pr #12', 'state: - 2026-01-03: Lock order: rows, then pr #12', 'state: - 2026-01-03: PR #12 merged',
    'state, archived: - 2026-01-01: PR #12 opened by the lock team'].join('\n'))
  assert.equal(searchMemory(files, 'LOCK order'), '[1 line has every word, newest first]\nstate: - 2026-01-03: Lock order: rows, then pr #12')
  assert.equal(searchMemory(files, 'lock team vanished'), '[1 line has 2 of the 3 words, none has more, newest first]\nstate, archived: - 2026-01-01: PR #12 opened by the lock team')
  // A number is whole, other signs in a word are themselves, and a line without a date has the date above it.
  const numbers = [{ name: 't', text: '- 2026-01-05: pr #12\nmore on #12\n- 2026-01-04: v1.2 of #129\n- 2026-01-06: 812 or v102' }]
  assert.equal(searchMemory(numbers, '#12'), '[2 lines have every word, newest first]\nt: more on #12\nt: - 2026-01-05: pr #12')
  assert.equal(searchMemory(numbers, '12').split('\n').length, 3)
  assert.equal(searchMemory(numbers, 'v1.2'), '[1 line has every word, newest first]\nt: - 2026-01-04: v1.2 of #129')
  assert.match(searchMemory([{ name: 't', text: `x${'y'.repeat(50)}` }], 'x', 10), /\nt: xyyyyyy…$/, 'one very long line is cut')
  assert.equal(searchMemory(files, 'zebra'), '[no line has the word: zebra]')
  assert.equal(searchMemory(files, 'zebra yak'), '[no line has any of the words: zebra, yak]')
  const many = [{ name: 't', text: Array.from({ length: 30 }, (_, n) => `- 2026-01-01: fact ${n}`).join('\n') }]
  const found = searchMemory(many, 'fact').split('\n')
  assert.deepEqual([found[0], found[1], found.length], ['[30 lines have every word; the newest 20 follow, add words to narrow it]', 't: - 2026-01-01: fact 29', 21])
  assert.equal(searchMemory(many, 'fact', 60).split('\n').length, 1 + 2, 'and a limit in characters')
  assert.equal(searchMemory(many, 'fact', 5).split('\n').length, 1 + 1, 'at least one line')
})

test('parseCommand: double quotes keep spaces in a name, folder or value; the thread task stays as written (0101 p0#101)', () => {
  assert.deepEqual(parseCommand('project add "My Dot" "/w/a b" /c memory="notes/x y.md"'),
    { action: 'project-add', name: 'My Dot', dirs: ['/w/a b', '/c'], options: { memory: 'notes/x y.md' } })
  assert.deepEqual(parseCommand('project edit dot name="Dot Two"'), { action: 'project-edit', id: 'dot', options: { name: 'Dot Two' } })
  const thread = parseCommand('thread dot dir="/w/a b" effort=high Fix the "quoted" bit,  then stop')
  assert.deepEqual([thread.dir, thread.effort, thread.task], ['/w/a b', 'high', 'Fix the "quoted" bit,  then stop'])
  assert.equal(parseCommand(`thread dot Don't say "hi`).task, `Don't say "hi`, 'an apostrophe and a lone quote stay as written')
})

test('pull request title, body and the setting command (0105 rows 3, 6)', () => {
  assert.equal(prTitle('\n  Fix   the\tlogin  \nmore'), 'Fix the login')
  assert.equal(prTitle('x'.repeat(80)), `${'x'.repeat(71)}…`)
  assert.equal(prTitle('x'.repeat(72)), 'x'.repeat(72))
  const report = '<thread-report status="done">\nTask: Fix the login\n\nFixed it.\n\n\n\nAll good.\n- **Status:** done\nNo result under Verified: A2\nUsage since the last report: 3 calls\n</thread-report>'
  assert.equal(reportBody(report), 'Fixed it.\n\nAll good.')
  // 0143 row 10: stored reports keep the line's old words, which stay out too; row 7's line shows.
  assert.equal(reportBody('Fixed it.\n\nNot named under Verified: A2\n\nNot settled yet: A3 (CI)'), 'Fixed it.\n\nNot settled yet: A3 (CI)')
  const thread = { branch: 'hookah/dot-1', lastReport: report, lastNamed: ['A1'], contract: { criteria: [{ id: 'A1', text: 'logs in' }, { id: 'A2', text: 'logs out' }] } }
  assert.equal(prBody('Dot', thread), 'Fixed it.\n\nAll good.\n\nCriteria\n- [x] logs in\n- [ ] logs out\n\nOpened by Hookah Harness for thread hookah/dot-1 of project Dot.')
  // 0143 row 8: a criterion CI or the owner settles says so, unticked.
  assert.ok(prBody('Dot', { ...thread, contract: { criteria: [...thread.contract.criteria, { id: 'A3', text: 'is covered', by: 'ci' }, { id: 'A4', text: 'reads well', by: 'owner' }] } })
    .includes('\n- [ ] logs out\n- [ ] is covered (settled by CI)\n- [ ] reads well (settled by the owner)\n'))
  assert.equal(prBody('Dot', { branch: 'b' }), 'Opened by Hookah Harness for thread b of project Dot.')
  assert.deepEqual(parseCommand('project edit dot pullRequests=on'), { action: 'project-edit', id: 'dot', options: { pullRequests: true } })
  assert.deepEqual(parseCommand('project edit dot pullRequests=off name=X'), { action: 'project-edit', id: 'dot', options: { pullRequests: false, name: 'X' } })
  assert.equal(parseCommand('project edit dot pullRequests=yes').error, 'pullRequests is on or off')
})

test('parseCommand covers every action and rejects junk', () => {
  assert.deepEqual(parseCommand('project add Dot Dash /a /b model=m provider=p'),
    { action: 'project-add', name: 'Dot', dirs: ['Dash', '/a', '/b'], options: { model: 'm', provider: 'p' } })
  assert.deepEqual(parseCommand('project list'), { action: 'project-list' })
  assert.deepEqual(parseCommand('project rm dot'), { action: 'project-rm', id: 'dot' })
  // 0126 row 7.
  assert.deepEqual(parseCommand('project pause dot'), { action: 'project-pause', id: 'dot', paused: true })
  assert.deepEqual(parseCommand('project resume dot'), { action: 'project-pause', id: 'dot', paused: false })
  assert.equal(parseCommand('project resume').error, 'project resume takes one project id')
  // 0127 row 4.
  assert.deepEqual(parseCommand('project rollover dot'), { action: 'project-rollover', id: 'dot' })
  assert.equal(parseCommand('project rollover dot two').error, 'project rollover takes one project id')
  const thread = (fields) => ({ action: 'thread', projectId: 'dot', dir: undefined, preset: undefined, provider: undefined, model: undefined, effort: undefined, escalates: undefined, start: undefined, ...fields })
  assert.deepEqual(parseCommand('thread dot dir=/a fix the bug'), thread({ dir: '/a', task: 'fix the bug' }))
  // 0125 row 2: start= is one more leading token; its value is checked where the spawn is.
  assert.deepEqual(parseCommand('thread dot start=cheap dir=/a sweep deps'), thread({ dir: '/a', start: 'cheap', task: 'sweep deps' }))
  assert.deepEqual(parseCommand('thread dot model=strong preset=review-loop provider=p dir=/a review x=1'),
    thread({ dir: '/a', preset: 'review-loop', provider: 'p', model: 'strong', task: 'review x=1' }), 'leading options in any order; the rest is the task')
  assert.deepEqual(parseCommand('thread dot effort=max fix'), thread({ effort: 'max', task: 'fix' }), 'effort alone (0120 row 2)')
  assert.deepEqual(parseCommand('thread dot effort= fix').effort, undefined, 'an empty effort is unset')
  assert.deepEqual(parseCommand('thread dot escalates=hookah/dot-1 retry'), thread({ escalates: 'hookah/dot-1', task: 'retry' }), 'escalates (0120 row 6)')
  assert.equal(parseCommand('thread dot provider=p fix').error, 'thread takes provider= and model= together; model= is missing')
  assert.equal(parseCommand('thread dot model=m fix').error, 'thread takes provider= and model= together; provider= is missing')
  assert.equal(parseCommand('thread dot preset=plan').error, 'thread needs a task')
  assert.equal(parseCommand('thread dot provider=p').error, 'thread takes provider= and model= together; model= is missing', 'the lone half is named before the missing task')
  assert.equal(parseCommand('thread dot dir= fix').dir, undefined, 'an empty dir is unset')
  assert.equal(parseCommand('thread dot').action, 'usage')
  assert.equal(parseCommand('project add x /a bogus=1').error, 'unknown option bogus')
  assert.equal(parseCommand('').error, undefined)
  assert.deepEqual(parseCommand('project coordinator dot preset=plan model=m provider=p'),
    { action: 'project-coordinator', id: 'dot', options: { preset: 'plan', model: 'm', provider: 'p' } })
  assert.equal(parseCommand('project coordinator dot /a').action, 'usage')
  assert.equal(parseCommand('project coordinator dot memory=x').error, 'unknown option memory')
  assert.deepEqual(parseCommand('project edit dot model= name=Dot Two'), { action: 'usage', error: 'project edit takes only key=value options, not Two', usage: parseCommand('').usage })
  assert.deepEqual(parseCommand('project edit dot model= name=Dot2'), { action: 'project-edit', id: 'dot', options: { model: '', name: 'Dot2' } })
  assert.equal(parseCommand('project edit dot').error, 'project edit needs at least one key=value option')
  assert.equal(parseCommand('project edit dot dirs=/x').error, 'unknown option dirs')
  assert.deepEqual(parseCommand('memory set dot  # Rules\n\n- tabs  '), { action: 'memory-set', projectId: 'dot', text: '# Rules\n\n- tabs' })
  assert.deepEqual(parseCommand('memory append dot use pnpm'), { action: 'memory-append', projectId: 'dot', text: 'use pnpm' })
  assert.equal(parseCommand('memory append dot').action, 'usage')
  assert.deepEqual(parseCommand('memory append dot topic=api use v2'), { action: 'memory-append', projectId: 'dot', topic: 'api', text: 'use v2' })
  assert.equal(parseCommand('memory append dot topic=api').action, 'usage', 'a topic needs text')
  assert.deepEqual(parseCommand('rules set dot Never push.\nRun tests. '), { action: 'rules-set', projectId: 'dot', text: 'Never push.\nRun tests.' })
  assert.deepEqual(parseCommand('rules set dot'), { action: 'rules-set', projectId: 'dot', text: '' }, 'no text removes the rules')
  assert.equal(parseCommand('rules set').error, 'rules set needs a project id')
  assert.deepEqual(parseCommand('memory set dot topic=api x'), { action: 'memory-set', projectId: 'dot', text: 'topic=api x' }, 'only append files under a topic')
  assert.equal(datedLine(' a\n  b ', new Date('2026-12-16T23:30:00Z')), '- 2026-12-16: a b')
  assert.deepEqual(parseCommand('thread resolve session-1'), { action: 'thread-resolve', sessionId: 'session-1' })
  assert.deepEqual(parseCommand('thread archive session-1'), { action: 'thread-archive', sessionId: 'session-1', stop: false })
  assert.deepEqual(parseCommand('thread archive session-1 stop'), { action: 'thread-archive', sessionId: 'session-1', stop: true })
  assert.equal(parseCommand('thread archive session-1 now').error, 'thread archive takes one session id and an optional stop')
  assert.equal(parseCommand('thread resolve').error, 'thread resolve takes one session id')
  assert.equal(parseCommand('thread resolve fix the bug').action, 'usage', 'resolve is a verb, not a project id')
})

test('reportText: structured attributes, task, and a summary cut at the bound', () => {
  const report = { sessionId: 's1', projectId: 'dot', turn: 3, reason: 'completed', dir: '/r', branch: 'hookah/dot-1', task: 'fix "it"' }
  const text = reportText(report, 'x'.repeat(30), 10)
  assert.match(text, /^<thread-report session="s1" project="dot" turn="3" reason="completed" status="unknown" dir="\/r" branch="hookah\/dot-1">\nTask: fix "it"\n\nx{10}\n\[summary cut at 10 characters\]\n<\/thread-report>$/)
  assert.match(reportText(report, '  ', 10), /\(the turn produced no assistant text\)/)
  // 0156 row 1: the task by its title only, whatever the bound.
  assert.match(reportText({ ...report, task: `\n${'t'.repeat(80)}\nmore` }, 'ok', 10), /\nTask: t{71}…\n\nok\n<\/thread-report>$/)
  // 0137 row 5: a carried review's line, before the usage line.
  assert.match(reportText({ ...report, reviewLine: 'Review: none owed, nothing changed since the review of abcdef0.', usage: { 'p/m': { d: { miss: 1, write: 0, hit: 0, out: 1 } } } }, 'done', 10),
    /\n\nReview: none owed, nothing changed since the review of abcdef0\.\nUsage since the last report: 1 uncached/)
  // 0115 rows 4-5: the status comes from the block, and a long summary keeps its block whole.
  const block = '**Status:** done\nChanged: abc123\nDeviations: none\nQuestions: none\nVerified: npm test, 12 passed'
  const long = reportText(report, `${'y'.repeat(200)}\n${block}`, 120)
  assert.match(long, /status="done"/)
  assert.ok(long.endsWith(`\n${block}\n</thread-report>`), long)
  assert.match(long, /\n\[summary cut at \d+ characters\]\n\*\*Status/)
  // A block that alone fills the bound is cut like any summary.
  assert.match(reportText(report, `Status: done\n${'z'.repeat(300)}`, 50), /status="done"[^]*\nStatus: done\nz{37}\n\[summary cut at 50 characters\]\n<\/thread-report>$/)
  // 0106 row 10: the usage line closes the report, cache writes count as uncached, a cost only when every model is priced.
  const usage = { 'ds/pro': { offPeak: { miss: 90, hit: 900, write: 10, out: 10, calls: 1 } } }
  const price = { provider: 'ds', model: 'pro', hit: 0, miss: 10, output: 50, hours: '', peakFactor: 1 }
  assert.ok(reportText({ ...report, usage, prices: [price] }, 'ok', 10).endsWith('\nok\nUsage since the last report: 100 uncached, 900 cached, 10 out, $0.0015\n</thread-report>'))
  assert.ok(reportText({ ...report, usage, prices: [] }, 'ok', 10).endsWith('\nok\nUsage since the last report: 100 uncached, 900 cached, 10 out\n</thread-report>'))
  assert.ok(!reportText({ ...report, usage: {} }, 'ok', 10).includes('Usage'), 'nothing counted, no line')
  // 0173 row 16: the whole task's, over an escalation; what is not known is left out, and nobody but the coordinator reads it.
  const big = { 'ds/pro': { offPeak: { miss: 1e6, hit: 155e6, write: 0, out: 1e6, calls: 9 } } }
  const soFar = (given, prices = [price]) => reportText({ ...report, prices, soFar: { usage: [big, usage], turns: 88, reviews: 27, change: { added: 9184, removed: 41, files: 61 }, ...given } }, 'ok', 10)
  assert.ok(soFar().endsWith('\nok\nSo far: 157M tokens, $60.00, 88 turns, 27 reviews; the change is +9184 -41 in 61 files\n</thread-report>'), soFar())
  assert.ok(soFar({ usage: [usage], turns: 1, reviews: 1, change: { added: 1, removed: 0, files: 1 } }, []).endsWith('\nSo far: 1K tokens, 1 turn, 1 review; the change is +1 -0 in 1 file\n</thread-report>'))
  assert.ok(soFar({ usage: [undefined], reviews: undefined, change: undefined }).endsWith('\nSo far: 88 turns\n</thread-report>'))
  assert.equal(reportBody(soFar()), 'ok')
  // One model without a price: a cost of the others alone would be too low to decide on.
  assert.ok(soFar({ usage: [big, { 'ds/new': { offPeak: { miss: 1e6, hit: 0, write: 0, out: 0, calls: 1 } } }] }).includes('\nSo far: 158M tokens, 88 turns, 27 reviews; '))
  for (const own of ['So far: the parser works', 'So far: 3 of 5 parsers are converted; two are left.', 'So far: 3 turns of the crank were enough']) assert.equal(reportBody(own), own, 'a thread may say the same words')
  assert.equal(withoutFigures(soFar({ usage: [usage] })), soFar({ usage: [usage] }).split('\n').filter((line) => !/^So far/.test(line)).join('\n'))
})

test('a rule for any input names what really produces it; no other criterion has to (0173 rows 8, 9)', () => {
  const of = (criteria) => checkContract({ criteria }).criteria
  const rule = { id: 'A1', text: 'for every request body, the parser answers or refuses', check: 'npm test' }
  const refusal = { message: 'criterion A1 speaks for any input: name in inputs what really produces them, or state the cases it is for' }
  for (const text of [rule.text, 'For any call, it is typed', 'holds for all rows']) assert.throws(() => checkInputs(of([{ ...rule, text }])), refusal, text)
  assert.throws(() => checkInputs(of([{ ...rule, inputs: '  ' }])), refusal)
  checkInputs(of([{ ...rule, inputs: 'any client of POST /items' }]))
  checkInputs(of([{ ...rule, text: 'the form works for everyone, for example Ann' }]))
  checkInputs(of([{ ...rule, by: 'owner' }, { id: 'A2', text: 't', check: 'c' }]))
  assert.equal(contractText({ criteria: of([{ ...rule, inputs: ' POST /items ' }, { id: 'A2', text: 't', check: 'c', inputs: '', by: 'ci' }, { id: 'A3', text: 't', check: 'c' }]) }),
    'Acceptance criteria (name each under Verified):\nA1: for every request body, the parser answers or refuses; check: npm test; inputs: POST /items\nA2: t; check: c; settled by CI\nA3: t; check: c')
})

test('reportStatus reads the last Status line, tolerating Markdown, else unknown', () => {
  const cases = [
    ['Status: done', 'done'], ['**Status:** working', 'working'], ['- Status: blocked', 'blocked'], ['  status: QUESTION', 'question'],
    ['> Status: `done`', 'done'], ['Status: done\nmore\nStatus: blocked', 'blocked'], ['Status: finished', 'unknown'],
    ['My Status: done', 'unknown'], ['', 'unknown'], [undefined, 'unknown'],
  ]
  for (const [text, status] of cases) assert.equal(reportStatus(text), status, JSON.stringify(text))
})

test('projectForCwd matches the dir itself and its descendants, longest dir first', () => {
  const projects = { a: { id: 'a', dirs: ['/r'] }, b: { id: 'b', dirs: ['/r/sub'] } }
  assert.equal(projectForCwd(projects, '/r')?.id, 'a')
  assert.equal(projectForCwd(projects, '/r/x')?.id, 'a')
  assert.equal(projectForCwd(projects, '/r/sub/.agents/worktrees/b-1')?.id, 'b')
  assert.equal(projectForCwd(projects, '/rx'), undefined)
  assert.equal(projectForCwd(projects, undefined), undefined)
  // 0113 row 6: with homeOf, a project's home and folders under it match too.
  const homeOf = (p) => `/h/${p.id}`
  assert.equal(projectForCwd(projects, '/h/a', homeOf)?.id, 'a')
  assert.equal(projectForCwd(projects, '/h/b/memory', homeOf)?.id, 'b')
  assert.equal(projectForCwd(projects, '/h/a', undefined), undefined, 'without homeOf, homes do not match')
})

test('nextThreadName counts past the highest recorded thread of the project', () => {
  const threads = {
    s1: { projectId: 'dot', branch: 'hookah/dot-1' },
    s2: { projectId: 'dot', branch: 'hookah/dot-7' },
    s3: { projectId: 'other', branch: 'hookah/other-9' },
  }
  assert.equal(nextThreadName(threads, 'dot'), 'dot-8')
  assert.equal(nextThreadName({}, 'dot'), 'dot-1')
})

test('catalogRejects names unknown providers and models', () => {
  const catalog = { groups: [{ id: 'p', models: [{ id: 'm' }] }] }
  assert.equal(catalogRejects(catalog, { provider: 'p', model: 'm' }), undefined)
  assert.match(catalogRejects(catalog, { provider: 'q', model: 'm' }), /unknown provider "q"/)
  assert.match(catalogRejects(catalog, { provider: 'p', model: 'x' }), /unknown model "x"/)
  assert.match(catalogRejects({ ...catalog, failures: [{ id: 'q', message: 'auth expired' }] }, { provider: 'q', model: 'm' }), /could not list its models: auth expired/)
})

test('openStore coalesces saves and writes format 1 atomically', async () => {
  const root = tmp()
  const store = openStore(root)
  store.data.projects.a = { id: 'a' }
  store.save()
  store.save()
  assert.throws(() => readFileSync(join(root, 'store.json')))
  await wait(300)
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'store.json'), 'utf8')).projects, { a: { id: 'a' } })
  assert.deepEqual(openStore(root).data.projects, { a: { id: 'a' } })
  // Closing writes what is pending; a save after it writes nothing, since the file is the next copy's (0135 p2#8).
  store.data.projects.b = { id: 'b' }
  store.save()
  store.close()
  store.data.projects.c = { id: 'c' }
  store.save()
  store.flush()
  await wait(300)
  assert.deepEqual(Object.keys(openStore(root).data.projects), ['a', 'b'])
  writeFileSync(join(root, 'store.json'), '{"format":2}')
  assert.throws(() => openStore(root), /format 2/)
})

test('peak hours parse the default grammar and refuse junk (0106 row 5)', () => {
  const peak = parsePeakHours('Mon-Fri 01:00-04:00, 06:00-10:00')
  assert.deepEqual([[...peak.days].sort(), peak.ranges], [[1, 2, 3, 4, 5], [[60, 240], [360, 600]]])
  assert.equal(isPeak(Date.UTC(2026, 11, 14, 3, 59), peak), true)
  assert.equal(isPeak(Date.UTC(2026, 11, 14, 4, 0), peak), false, 'the end is exclusive')
  assert.equal(isPeak(Date.UTC(2026, 11, 19, 3), peak), false, 'Saturday is off-peak')
  assert.deepEqual([...parsePeakHours('Sat-Mon 00:00-24:00').days].sort(), [0, 1, 6], 'a day range may wrap the week')
  assert.equal(parsePeakHours('22:00-23:00').days.size, 7, 'no days is every day')
  for (const junk of ['', 'Mon-Fri', 'Funday 01:00-02:00', '01:00-25:00', '24:00-02:00', '1:00-2:00']) assert.equal(parsePeakHours(junk), undefined, junk)
  // A range whose end is not after its start crosses midnight (0106 row 5): Model Studio's 22:00-08:00.
  const night = parsePeakHours('22:00-08:00')
  assert.deepEqual([22, 23, 0, 7, 8, 12].map((hour) => isPeak(Date.UTC(2026, 11, 14, hour), night)), [true, true, true, true, false, false])
  // Days are each minute's own: Mon-Fri 22:00-02:00 covers Monday 01:00 and Friday 23:00, not Saturday 01:00.
  const weeknights = parsePeakHours('Mon-Fri 22:00-02:00')
  assert.deepEqual([[14, 1], [18, 23], [19, 1]].map(([day, hour]) => isPeak(Date.UTC(2026, 11, day, hour), weeknights)), [true, true, false])
})

test('day keys: local days, the week from Monday, and the oldest day kept (0119 rows 1-2)', () => {
  const sunday = new Date(2026, 11, 20, 12).getTime()
  assert.equal(localDay(sunday), '2026-12-20')
  assert.deepEqual(periodDays(sunday), {
    today: '2026-12-20', week: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'], oldest: '2026-12-07',
  })
  assert.deepEqual(periodDays(new Date(2026, 11, 14, 0, 5).getTime()).week, ['2026-12-14'], 'Monday starts a week')
  assert.equal(periodDays(new Date(2027, 0, 2, 12).getTime()).oldest, '2026-12-20', 'across a year')
})

test('usage cost: priced per bucket with the peak multiplier, or the unpriced models named (0106 rows 8-9)', () => {
  const prices = [{ provider: 'ds', model: 'pro', hit: 0.02, miss: 0.6, output: 2, peakFactor: 2 }]
  const ledger = { 'ds/pro': {
    offPeak: { miss: 1e6, hit: 10e6, write: 1e6, out: 1e6, calls: 3 },
    peak: { miss: 1e6, hit: 0, write: 0, out: 0, calls: 1 },
  } }
  // Off-peak: (1M + 1M) * 0.6 + 10M * 0.02 + 1M * 2 = 1.2 + 0.2 + 2 = 3.4; peak: 1M * 0.6 * 2 = 1.2.
  assert.ok(Math.abs(usageCost(prices, ledger).cost - 4.6) < 1e-9, JSON.stringify(usageCost(prices, ledger)))
  assert.deepEqual(usageCost(prices, ledger, { 'qw/max': { offPeak: { miss: 1, hit: 0, write: 0, out: 0, calls: 1 } } }), { unpriced: ['qw/max'] })
  assert.deepEqual(usageCost([], {}), { cost: 0 })
})

test('price history: a call counts under the price in force at its time, and keeps it (0158 row 7)', () => {
  const one = { provider: 'ds', model: 'pro', hit: 0, miss: 1, output: 0, hours: '', peakFactor: 1 }
  const prices = [one, { ...one, miss: 3, hours: '00:00-24:00', peakFactor: 2, from: 1000 }, { ...one, model: 'flash', miss: 9 }]
  assert.deepEqual([0, 999, 1000, 5000].map((time) => priceAt(prices, 'ds/pro', time).miss), [1, 1, 3, 3])
  assert.equal(priceAt(prices, 'qw/max', 5), undefined)
  assert.deepEqual([periodOf(prices[0], 5), periodOf(prices[1], 1000), periodOf(undefined, 5)], ['offPeak', 'peak@1000', 'offPeak'])
  const bucket = { miss: 1e6, hit: 0, write: 0, out: 0, calls: 1 }
  assert.equal(usageCost(prices, { 'ds/pro': { offPeak: bucket, 'peak@1000': bucket } }).cost, 1 + 3 * 2)
})

test('contract: checked field by field, rendered criteria last, counted under Verified (0122 rows 1, 2, 4)', () => {
  const criteria = [{ id: 'A1', text: ' parses ', check: 'npm test' }, { id: 'A10', text: 'renders', check: 'npm run e2e' }]
  assert.equal(checkContract({}), undefined)
  assert.equal(checkContract({ spec: '' }), undefined, 'an empty spec is unset')
  assert.deepEqual(checkContract({ criteria }), { criteria: [{ id: 'A1', text: 'parses', check: 'npm test' }, { id: 'A10', text: 'renders', check: 'npm run e2e' }] }, 'only the fields given, trimmed')
  for (const [args, message] of [
    [{ criteria: [] }, 'criteria must list 1 to 30 items'],
    [{ criteria: Array.from({ length: 31 }, (_, i) => ({ id: `A${i}`, text: 't', check: 'c' })) }, 'criteria must list 1 to 30 items'],
    [{ criteria: 'A1' }, 'criteria must list 1 to 30 items'],
    [{ criteria: [{ id: 'A1', text: 't', check: 'c' }, { id: 'A1', text: 'u', check: 'c' }] }, 'criteria id A1 is used twice'],
    [{ criteria: [{ id: 'A1', text: 't', check: ' ' }] }, 'criteria A1 needs text and a check'],
    [{ criteria: [{ id: 'A 1', text: 't', check: 'c' }] }, 'criteria id must be non-empty, without spaces'],
    [{ criteria: [{ id: ' A1', text: 't', check: 'c' }] }, 'criteria id must be non-empty, without spaces'],
    [{ decisions: [{ id: 'D1', grade: 'FIRM', text: 't' }] }, 'decision D1 needs a grade of LOCKED, ASSUMED or OPEN'],
    [{ decisions: [{ id: 'D1', grade: 'OPEN', text: '' }] }, 'decision D1 needs its text'],
    [{ decisions: [{ id: 'D1', grade: 'OPEN', text: 't' }, { id: 'D1', grade: 'OPEN', text: 'u' }] }, 'decision id D1 is used twice'],
    [{ decisions: {} }, 'decisions must be a list'],
    [{ scope: 'src/**' }, 'scope must be a list of globs'],
    [{ scope: ['src/**', ''] }, 'scope must be a list of globs'],
    [{ spec: 7 }, 'spec must be a path'],
    [{ criteria: [{ id: 'A1', text: 't', check: 'c', inputs: ['x'] }] }, 'criteria A1: inputs must be text'],
    // 0143 row 1.
    [{ criteria: [{ id: 'A1', text: 't', check: 'c', by: 'me' }] }, 'criteria A1: by must be reviewer, ci or owner'],
    [{ criteria: [{ id: 'A1', text: 't', check: 'c', by: 'ci' }, { id: 'A2', text: 't', check: 'c', by: 'owner' }] }, 'criteria must leave at least one to the reviewer'],
  ]) assert.throws(() => checkContract(args), { message }, message)
  assert.deepEqual(checkContract({ criteria: ['reviewer', '', undefined, 'ci', 'owner'].map((by, i) => ({ id: `A${i}`, text: 't', check: 'c', by })) }).criteria.map((c) => ['by' in c, c.by]),
    [[false, undefined], [false, undefined], [false, undefined], [true, 'ci'], [true, 'owner']], 'only ci and owner are stored')

  const contract = { spec: '/s/specs/x.md', decisions: [{ id: 'D1', grade: 'LOCKED', text: 'keep the API' }, { id: '0021#5', grade: 'ASSUMED', text: 'one table' }], scope: ['src/**', 'test/x.test.js'], criteria: checkContract({ criteria }).criteria }
  assert.equal(contractText(contract), [
    'Decisions:', 'D1 LOCKED: keep the API', '0021#5 ASSUMED: one table',
    'Change only: src/**, test/x.test.js',
    'Spec: /s/specs/x.md',
    'Acceptance criteria (name each under Verified):', 'A1: parses; check: npm test', 'A10: renders; check: npm run e2e',
  ].join('\n'))
  assert.equal(contractText({ decisions: [], scope: [], criteria: [{ id: 'A1', text: 't', check: 'c' }] }), 'Acceptance criteria (name each under Verified):\nA1: t; check: c', 'empty parts are left out')
  assert.equal(contractText(undefined), '')
  // 0143 row 2.
  assert.equal(contractText({ criteria: [{ id: 'A1', text: 't', check: 'c' }, { id: 'A2', text: 'u', check: 'codecov', by: 'ci' }, { id: 'A3', text: 'v', check: 'look', by: 'owner' }] }),
    'Acceptance criteria (name each under Verified):\nA1: t; check: c\nA2: u; check: codecov; settled by CI\nA3: v; check: look; settled by the owner')

  // Whole words in the last Verified section only: A1 is not named by A10, and an earlier Verified line does not count.
  assert.deepEqual(criteriaNamed(criteria, 'Verified: A1 ran npm test\nmore\nVerified: A10 passed'), ['A10'])
  assert.deepEqual(criteriaNamed(criteria, 'Status: done\n- **Verified:** A1: npm test passed; A10: e2e passed'), ['A1', 'A10'], 'Markdown around the line is tolerated')
  assert.deepEqual(criteriaNamed(criteria, 'A1 and A10 pass'), [], 'no Verified line names nothing')
  // 0143 row 9: a result, not a name.
  const three = ['A1', 'A2', 'A3'].map((id) => ({ id }))
  for (const [verified, ids] of [
    ['A1, A2, A3', []],
    ['A1 and A2, A3', []],
    ['A1/A2/A3 green', ['A1', 'A2', 'A3']],
    ['A1, A2 and A3: `npm test` 12 passed', ['A1', 'A2', 'A3']],
    ['A1-A3 pass', ['A1', 'A3']],
    ['\n- **A1**: 3 passed\n- A2: `npm run e2e` Not run\n- A3: exit 0', ['A1', 'A3']],
    ['A1 held; A2, A3', ['A1']],
    ['A1, A2 not-run; A3 ok', ['A3']],
    // forze-29's report.
    ['not run — no code change; A1/A2/A3 unchanged from prior round.', []],
    ['** _not run_: A1 later', []],
    ['A1 _not run_; A2 passed', ['A2']],
    ['the e2e job was not run; A1 passed', ['A1']],
    // p1#3, as forze's threads write: the project's check is Hookah's to run, and later prose is not the answer.
    ['A1 passed; A2 the project check (not run by thread)', ['A1', 'A2']],
    ['A1 local checks passed (ruff, mypy); push not run pending grant', ['A1']],
    ['A1 3 passed. Full suite not run.', ['A1']],
    ['A1:\n  not run\nA2: v1.2 smoke not run, no host', []],
    ['A1: npm test; not run', []],
    ['A1: npm run e2e. Did not run', []],
    ['A1: npm run e2e; cannot run here', []],
    ['A1: `cd web; npm test` not run', []],
    ['A1: `cd web; npm test` 4 passed', ['A1']],
    ['A1: npm run lint:\n  (not run)', []],
    ['A1: the e2e suite cannot run here', []],
    ['A1: 12 passed. 3 not run', ['A1']],
    ['A2 not run; A2 passed on the second try', ['A2']],
    ['A1 failed, 2 of 9', ['A1']],
  ]) assert.deepEqual(criteriaNamed(three, `Status: done\nVerified: ${verified}`), ids, verified)
  assert.deepEqual(criteriaNamed([{ id: 'A1' }, { id: 'A1-b' }], 'Verified: A1-b passed'), ['A1-b'], 'an id that begins another is not named by it')
  assert.deepEqual(criteriaNamed([], 'Verified: npm test passed'), [])

  const report = { sessionId: 's', projectId: 'p', turn: 2, reason: 'completed', dir: '/r', branch: 'b', task: 't', check: { status: 'passed' }, contract: { criteria } }
  const text = reportText(report, 'Done.\nStatus: done\nVerified: A10 passed', 2000)
  assert.match(text, /^<thread-report session="s" project="p" turn="2" reason="completed" status="done" check="passed" criteria="1\/2" dir="\/r" branch="b">\n/)
  assert.match(text, /Verified: A10 passed\n\nNo result under Verified: A1\n<\/thread-report>$/)
  const failed = reportText({ ...report, check: { status: 'failed', command: 'npm test', exit: '[exit code: 1]', output: 'boom' } }, 'Status: done\nVerified: not run', 2000)
  assert.match(failed, /not run\n\nNo result under Verified: A1, A10\n\nCheck failed: npm test\n/, 'the no-result line comes before the check verdict')
  assert.doesNotMatch(reportText(report, 'Status: done\nVerified: A1, A10 pass', 2000), /No result|Not settled/)
  // 0143 row 7: what CI or the owner settles counts in neither number; only a done report names it, after the no-result line.
  const mixed = { ...report, outside: ['x.md'], contract: { criteria: [...criteria, { id: 'A2', text: 'u', check: 'codecov', by: 'ci' }, { id: 'A3', text: 'v', check: 'look', by: 'owner' }] } }
  const left = reportText(mixed, 'Status: done\nVerified: A10 passed; A2 98%', 2000)
  assert.match(left, / criteria="1\/2" /)
  assert.ok(left.includes('A2 98%\n\nNo result under Verified: A1\n\nNot settled yet: A2 (CI), A3 (the owner)\n\nChanged outside scope: x.md\n'), left)
  assert.doesNotMatch(reportText(mixed, 'Status: blocked\nVerified: A10 passed', 2000), /Not settled yet/)
  assert.doesNotMatch(reportText({ ...mixed, stepCap: 50 }, 'Status: done\nVerified: A10 passed', 2000), /Not settled yet/)
  assert.doesNotMatch(reportText({ ...report, contract: undefined }, 'Status: done', 2000), /criteria=/, 'no contract, no count')
})

test('review: the brief from the stored contract, the reply read per criterion (0122 rows 6-7)', () => {
  const contract = { spec: '/s/x.md', decisions: [{ id: 'D1', grade: 'LOCKED', text: 'keep the API' }], scope: ['src/**'], criteria: [{ id: 'A1', text: 'parses', check: 'npm test' }, { id: 'A2', text: 'renders', check: 'npm run e2e' }, { id: 'A3', text: 'logs', check: 'grep' }] }
  assert.equal(reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }), [
    'Review one change against its contract. You are read-only: change nothing.',
    'Worktree: /w/t',
    'Base commit: b0',
    'Read the change with: git -C /w/t diff b0, and git -C /w/t status for files not committed.',
    'Spec: /s/x.md',
    'Decisions:', 'D1 LOCKED: keep the API', 'Change only: src/**',
    'Acceptance criteria (name each under Verified):', 'A1: parses; check: npm test', 'A2: renders; check: npm run e2e', 'A3: logs; check: grep',
    '',
    // 0136 row 6: one full run at most.
    'Treat each criterion as failing until evidence shows otherwise; run its check when your tools allow it. Run the tests nearest the change first, and the whole suite at most once.',
    "Answer one line per criterion: 'A1: held | broken | unproven — evidence'. A broken line cites a failing check, an input that fails, or the spec line and the code line that disagree; a broken line without one does not count.",
    // 0143 row 16.
    "A criterion that says 'for every' is not held by the listed cases alone: try other inputs that what it names under inputs can produce, or, where it names none, that the code's real callers can. When one breaks it, name the whole class it belongs to. An input none of those can produce breaks no criterion: give it one line, 'note: the input, and why nothing real makes it'.",
    "Then one line for each departure no criterion covers: 'contradicts | omits | adds | settles: what, path:line'. contradicts: the change goes against a decision. omits: it leaves out what the task or the spec requires. adds: it does what nothing asked for. settles: it decides an OPEN decision, or a choice no decision covers, without saying so.",
    "Also one line for each change that weakens a test or check: a test deleted, skipped or loosened, or a test script, check configuration or baseline changed: 'weakens: what, path:line'.",
    // 0151 row 3.
    "Also one line for each defect the change has or leaves in the code it edits, whether or not a criterion names it: 'defect: what goes wrong and when, path:line'.",
    'Finding nothing is a valid answer. Skip style.',
    'Your last message is the whole answer: Hookah records it from there, so look for no tool to record it with.',
  ].join('\n'))
  assert.ok(!reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract: { ...contract, spec: undefined } }).includes('Spec:'), 'no spec, no Spec line')
  // 0136 row 5: Hookah's passing run, right after the line that says how to read the change.
  const ranLine = "Hookah ran the project's check on this commit (abcdef0) after the thread's last turn, and it passed: npm test. Do not run it again; a criterion whose check is the project check is held by that run."
  assert.ok(reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }, { command: 'npm test', head: 'abcdef0123456789' })
    .includes(`status for files not committed.\n${ranLine}\nSpec: /s/x.md\n`))
  assert.ok(!reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }).includes('Hookah ran'), 'no run, no line')
  // 0137 row 6: the earlier review's verdicts in the contract's order, a criterion it did not name as unproven, right after
  // the read line and before the ran line; none without the earlier review, or without a contract.
  const last = { head: '1234567890ab', held: ['A1'], broken: ['A2'], unproven: [], missing: ['A3'] }
  assert.ok(reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }, { command: 'npm test', head: 'abcdef0123456789' }, last).includes([
    'status for files not committed.',
    'The last review saw 1234567 and found: A1 held, A2 broken, A3 unproven.',
    "Read what changed since: git -C /w/t diff 1234567890ab. A criterion that review held and the delta does not touch may be answered 'held: unchanged since 1234567'. Check every broken or unproven criterion again.",
    "Hookah ran the project's check on this commit (abcdef0)",
  ].join('\n')))
  assert.ok(!reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }).includes('The last review saw'))
  // 0174 row 16: what the last review left to fix, one answer each, and new defects in what changed since alone.
  const again = reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }, undefined, { ...last, must: ['must A2: two rows', 'must: null'], minor: 3 })
  assert.ok(again.includes('\nThe whole change, to look things up in: git -C /w/t diff b0, and'), again)
  assert.ok(again.includes("\nLook for all of these in what changed since the last review. Do not look for defects elsewhere; when you meet one that is must, report it.\nBegin each of these lines with must, minor or known: "), again)
  assert.ok(again.includes("\n\nThe last review left these to fix:\nM1 must A2: two rows\nM2 must: null\nFirst answer one line for each: 'M1: fixed | still there | minor | known | wrong — evidence'."), again)
  assert.ok(again.indexOf('M1 must A2') < again.indexOf('Acceptance criteria'), 'what is left comes first')
  // Its commit is gone from the branch: the same questions, and the whole change.
  const gone = reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract }, undefined, { ...last, head: undefined, must: ['must: null'] })
  assert.ok(gone.includes('\nRead the change with: ') && gone.includes('\nM1 must: null\n') && !/The last review saw|Do not look for defects elsewhere/.test(gone), gone)
  // 0143 rows 2, 4, 6: no verdict asked on what CI or the owner settles; the delta line names it only once broken.
  const split = { ...contract, criteria: [contract.criteria[0], { ...contract.criteria[1], by: 'ci' }, { ...contract.criteria[2], by: 'owner' }] }
  const splitBrief = reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract: split }, undefined, { ...last, broken: [], missing: [] })
  assert.ok(splitBrief.includes("\nA2: renders; check: npm run e2e; settled by CI\nA3: logs; check: grep; settled by the owner\n"))
  assert.ok(splitBrief.includes("a broken line without one does not count.\nGive no verdict on a criterion settled by CI or the owner, unless you can show it broken.\nA criterion that says 'for every'"))
  assert.ok(splitBrief.includes('The last review saw 1234567 and found: A1 held.\n'))
  assert.ok(reviewBrief({ worktree: '/w/t', baseCommit: 'b0', contract: split }, undefined, { ...last, missing: [] }).includes('and found: A1 held, A2 broken.\n'))
  assert.ok(!reviewBrief({ worktree: '/w/t', baseCommit: 'b0', task: 'tidy' }, undefined, last).includes('The last review saw'), 'no contract, no verdicts')
  // A brief without a contract: the sentence after its task (0136 row 6), and the ran line too.
  assert.ok(reviewBrief({ worktree: '/w/t', baseCommit: 'b0', task: 'tidy' }, { command: 'make', head: 'abcdef0123' })
    .includes("for files not committed.\nHookah ran the project's check on this commit (abcdef0) after the thread's last turn, and it passed: make. Do not run it again; a criterion whose check is the project check is held by that run.\nTask:\ntidy\nRun the tests nearest the change first, and the whole suite at most once.\n\nAnswer one line for each departure from the task: "))

  const reply = [
    'Findings:',
    '- **A1:** held — npm test passes',
    '2. A2: **Broken** — test/e2e.test.js:9 fails',
    '`A1`: broken — a later line does not change the first',
    'A9: broken — not a criterion of this thread',
    '**contradicts**: D1, src/api.js:3',
    '> omits: the docs page',
    '- weakens: skips the parse test, test/parse.test.js:4',
    'adds nothing else',
  ].join('\n')
  // 0134 row 5: a weakens line is a departure.
  assert.deepEqual(parseReview(reply, contract.criteria), { held: ['A1'], broken: ['A2'], unproven: [], missing: ['A3'], departures: 3 })
  assert.deepEqual(parseReview(`${reply}\nnote: a class changed while it runs, and no caller does that`, contract.criteria), parseReview(reply, contract.criteria), 'a note is no departure (0173 row 10)')
  assert.equal(parseReview('Looks good to me.', contract.criteria), undefined)
  // 0151 row 3 and p1#2: a defect is a departure, and a line whose whole text is none is not.
  const departures = (reply) => parseReview(`A1: held\n${reply}`, contract.criteria).departures
  assert.equal(departures('- **defect:** loses the last row when empty, a.js:3\nDefect: none of the handlers closes the file, a.js:9'), 2)
  assert.equal(departures('defect: `None` is passed to parse(), a.py:3\nomits: None check on x, a.py:4\ndefect: none handled when empty, a.js:3\nadds: nonexistent flag, a.js:1'), 4)
  assert.equal(departures('defect: none\nweakens: none.\n**weakens:** None found.\n- **omits**: `none`;\n**settles: none**\nadds: none  \r'), 0)
  // 0143 row 5: of what CI or the owner settles, only a broken verdict counts, and silence is no gap.
  assert.deepEqual(parseReview('A1: held\nA2: unproven — CI only\nA3: held', split.criteria), { held: ['A1'], broken: [], unproven: [], missing: [], departures: 0 })
  assert.deepEqual(parseReview('A1: held\nA2: held\nA2: broken — coverage fell', split.criteria).broken, ['A2'], 'a held on it hides no later broken')
  assert.equal(parseReview('A2: held\nA3: unproven', split.criteria), undefined, 'no verdict on a criterion the reviewer settles')
  assert.deepEqual(parseReview('A2: broken — coverage fell to 90%', split.criteria), { held: [], broken: ['A2'], unproven: [], missing: ['A1'], departures: 0 })
  // Ids are matched as the contract gives them: any character but whitespace, and exactly.
  assert.deepEqual(parseReview('A_1: held\n**x:1**: broken\na_1: broken', [{ id: 'A_1' }, { id: 'x:1' }]), { held: ['A_1'], broken: ['x:1'], unproven: [], missing: [], departures: 0 })
})

test('failure packet: failing lines with their context, then the last lines, in 2000 characters (0122 row 11)', () => {
  const tap = 'TAP version 13\nok 1 - adds\nnot ok 2 - parses\n  ---\n  expected: 3\n  actual: 4\n  ...\nok 3 - logs\n# pass 2\n# fail 1\n'
  assert.equal(failurePacket(tap, ''), [
    'Failing lines:', 'ok 1 - adds', 'not ok 2 - parses', '  ---', '  expected: 3', '  actual: 4', '  ...', 'ok 3 - logs', '# pass 2', '# fail 1',
    'Last lines:', 'TAP version 13', 'ok 1 - adds', 'not ok 2 - parses', '  ---', '  expected: 3', '  actual: 4', '  ...', 'ok 3 - logs', '# pass 2', '# fail 1',
  ].join('\n'))
  const pytest = `${'collected 200 items\n'}${'.'.repeat(80)}\n${Array.from({ length: 40 }, (_, i) => `tests/test_mod.py::test_${i} PASSED`).join('\n')}\nFAILED tests/test_mod.py::test_parse - AssertionError: assert 3 == 4\n========= 1 failed, 199 passed in 2.1s =========\n`
  const packet = failurePacket(pytest, '')
  assert.ok(packet.startsWith('Failing lines:\ntests/test_mod.py::test_39 PASSED\nFAILED tests/test_mod.py::test_parse - AssertionError: assert 3 == 4\n'))
  assert.ok(!packet.includes('collected 200 items'), 'lines far from a failure are left out of the failing lines and the last lines')
  assert.match(failurePacket('', 'FAIL src/parse.test.js\n  ● parses\n\n    Expected: 3\n    Received: 4\n'), /^Failing lines:\n\[stderr\]\nFAIL src\/parse\.test\.js\n  ● parses\n\n    Expected: 3\n    Received: 4\nLast lines:\n/, 'stderr is read after stdout as one stream')
  // Many failures: at most 40 lines, each cut to 200 characters, and the whole within 2000, the failing lines giving way first.
  const many = [...Array.from({ length: 60 }, (_, i) => `not ok ${i} ${'x'.repeat(300)}`), ...Array.from({ length: 15 }, (_, i) => `# summary ${i}`)].join('\n')
  const cut = failurePacket(many, '')
  assert.ok(cut.length <= 2000, String(cut.length))
  const [failing, last] = cut.split('\nLast lines:\n')
  assert.equal(last, Array.from({ length: 15 }, (_, i) => `# summary ${i}`).join('\n'), 'the last lines survive whole')
  assert.ok(failing.startsWith('Failing lines:\nnot ok 0 '))
  assert.ok(failing.split('\n').slice(1).every((line) => line.length <= 200) && failing.split('\n').length > 2)
  const long = failurePacket(Array.from({ length: 20 }, (_, i) => `not ok ${i} ${'x'.repeat(300)}`).join('\n'), '')
  assert.ok(long.startsWith('Last lines:\n') && long.length <= 2000, 'last lines too long for the bound leave no room for failing lines')
  assert.equal(failurePacket('x'.repeat(2500), 'all good'), `${'x'.repeat(2500)}\n[stderr]\nall good`.slice(-2000), 'no failing line: the last 2000 characters')
})

test('cheapestStart: the first minute a model pays its lowest factor, from the owner\'s price (0125 row 1)', () => {
  const at = (text) => Date.parse(`${text}Z`)
  const peak = { hours: 'Mon-Fri 01:00-04:00, 06:00-10:00', peakFactor: 2 }
  const night = { hours: '22:00-08:00', peakFactor: 0.5 }
  // A factor above 1: the hours are the expensive time. Friday evening is already cheap; Monday 03:00 waits for 04:00.
  assert.equal(cheapestStart(peak, at('2026-12-18T20:00')), at('2026-12-18T20:00'))
  assert.equal(cheapestStart(peak, at('2026-12-21T03:00:30')), at('2026-12-21T04:00'))
  assert.equal(cheapestStart(peak, at('2026-12-21T05:59')), at('2026-12-21T05:59'), 'between the two ranges is cheap')
  assert.equal(cheapestStart(peak, at('2026-12-21T09:15')), at('2026-12-21T10:00'))
  // A factor below 1: the hours are the cheap time, across midnight.
  assert.equal(cheapestStart(night, at('2026-12-21T12:00')), at('2026-12-21T22:00'))
  assert.equal(cheapestStart(night, at('2026-12-21T23:30')), at('2026-12-21T23:30'))
  assert.equal(cheapestStart(night, at('2026-12-22T07:59')), at('2026-12-22T07:59'))
  assert.equal(cheapestStart(night, at('2026-12-22T08:00')), at('2026-12-22T22:00'))
  // Every minute the same: no price, no hours, a factor of 1, or hours that cover every minute.
  const noon = at('2026-12-21T12:00')
  for (const price of [undefined, { hours: '', peakFactor: 2 }, { hours: '22:00-08:00', peakFactor: 1 }, { hours: '00:00-00:00', peakFactor: 2 }]) {
    assert.equal(cheapestStart(price, noon), noon, JSON.stringify(price))
  }
  // The same answers as a walk one minute at a time over the 8 days, for day ranges, midnight crossings and both factors.
  const walk = (price, now) => {
    const hours = price?.hours ? parsePeakHours(price.hours) : undefined
    if (hours === undefined || price.peakFactor === 1) return now
    const cheap = (time) => isPeak(time, hours) === price.peakFactor < 1
    if (cheap(now)) return now
    for (let time = Math.floor(now / 60000) * 60000 + 60000; time <= now + 8 * 86400000; time += 60000) if (cheap(time)) return time
    return now
  }
  const prices = [peak, night, { hours: 'Sat-Sun 10:00-12:30', peakFactor: 0.5 }, { hours: 'Mon 23:00-01:00', peakFactor: 0.5 }, { hours: 'Fri-Mon 07:15-07:45, 20:00-02:00', peakFactor: 3 }, { hours: 'Wed 00:00-24:00', peakFactor: 0.25 }]
  let seed = 7
  const next = () => (seed = (seed * 48271) % 2147483647)
  for (const price of prices) {
    for (let i = 0; i < 40; i += 1) {
      const now = at('2026-12-14T00:00') + (next() % (9 * 86400)) * 1000
      assert.equal(cheapestStart(price, now), walk(price, now), `${price.hours} at ${new Date(now).toISOString()}`)
    }
  }
  // The factor in effect at a time.
  assert.equal(priceFactor(peak, at('2026-12-21T03:00')), 2)
  assert.equal(priceFactor(peak, at('2026-12-21T04:00')), 1)
  assert.equal(priceFactor(night, at('2026-12-21T23:00')), 0.5)
  assert.equal(priceFactor(undefined, noon), 1)
  // A holiday has none of the hours: the first cheap minute is at its midnight, and its calls are off-peak (0158 row 16).
  const free = { ...peak, except: ['2026-12-21'] }
  assert.deepEqual([priceFactor(free, at('2026-12-21T03:00')), priceFactor(free, at('2026-12-22T03:00'))], [1, 2])
  assert.deepEqual([cheapestStart(free, at('2026-12-21T03:00')), cheapestStart({ ...peak, hours: 'Mon-Tue 00:00-24:00', except: ['2026-12-22'] }, at('2026-12-21T03:00'))], [at('2026-12-21T03:00'), at('2026-12-22T00:00')])
  assert.equal(periodOf({ ...free, from: 5 }, at('2026-12-21T03:00')), 'offPeak@5')
})

test('a round report\'s replies, and which review threads are unanswered (0105 rows 9, 11)', () => {
  const replies = prReplies('Fixed it.\nR1 is not a reply yet\n**Replies:**\n- [R1] renamed it\n* [R2]   kept it: the API needs it  \n[R1] second\n[R3]\nStatus: done')
  assert.deepEqual([...replies], [['R1', 'renamed it'], ['R2', 'kept it: the API needs it']])
  assert.deepEqual([...prReplies('[R1] no heading')], [])
  const t = (resolved, ...bodies) => ({ resolved, comments: bodies.map((body) => ({ body, pending: body === 'draft' })) })
  assert.equal(unanswered(t(false, 'Rename this.')), true)
  assert.equal(unanswered(t(false, 'Rename this.', 'Hookah (thread hookah/dot-1): done')), false)
  assert.equal(unanswered(t(false, 'Hookah (thread x): done', 'Still wrong.')), true)
  assert.equal(unanswered(t(false, 'Hookah (thread x): done', 'draft')), false, 'a pending comment is not yet posted')
  assert.equal(unanswered(t(true, 'Rename this.')), false)
  assert.equal(unanswered(t(false)), false)
})

test('the Review part counts verdicts and keeps only the lines that need an answer (0147 row 4)', () => {
  const criteria = [{ id: 'A1' }, { id: 'A2' }, { id: 'A3' }, { id: 'A.4' }]
  const part = (reply) => reviewLines(reply, parseReview(reply, criteria), criteria, '/r.md')
  assert.equal(part('A1: held\nA2: held\nA3: held\nA.4: held — ok'), 'Review: 4 held (A1, A2, A3, A.4).\nFull reply: /r.md')
  assert.equal(part('  > 1. **A1**: unproven — no way to run it\nAx4: broken\nsettles: a name, a.js:1\nadds: b, b.js:2\ndefect: none of c closes, c.js:3\nweakens: none'),
    'Review: 1 unproven, 3 departures, not named: A2, A3, A.4.\n> 1. **A1**: unproven — no way to run it\nsettles: a name, a.js:1\nadds: b, b.js:2\ndefect: none of c closes, c.js:3\nFull reply: /r.md')
  const long = part(`A1: held\nA2: broken — ${'x'.repeat(5000)}`)
  assert.equal(long.length, 'Review: 1 held (A1), 1 broken, not named: A3, A.4.'.length + 1 + 4000 + ' […]'.length + '\nFull reply: /r.md'.length)
})

test('several reviewers\' findings become one list, and none is lost (0174 rows 10-12)', () => {
  const criteria = [{ id: 'A1', text: 'saves', check: 'npm test' }, { id: 'A.2', text: 'loads', check: 'npm test' }]
  const replies = ['A1: held\nA.2: broken — an empty file, b.js:2\ndefect: none', 'defect: two rows, a.js:1\nnote: nothing real\nA1: unproven — no way to run it', '', 'A1: broken — a caller passes null, c.js:3\ndefect: slow, d.js:4']
    .map((reply) => ({ reply }))
  const lines = numberLines(replies, criteria)
  assert.deepEqual(lines.map((l) => [l.id, l.broken]), [['R1.1', 'A.2'], ['R2.1', undefined], ['R4.1', 'A1'], ['R4.2', undefined]], 'neither held, notes nor unproven')

  const brief = sortBrief({ worktree: '/w/t', baseCommit: 'b0', contract: { decisions: [], scope: [], criteria } }, lines, [{ name: 'the contract', path: '/r/1.md' }, { name: 'unusual data', path: '/r/2.md' }, { name: 'two at once' }, { name: 'callers', path: '/r/4.md' }])
  assert.ok(brief.includes('\nR2.1 defect: two rows, a.js:1\nR4.1 A1: broken — a caller passes null, c.js:3\n'), brief)
  assert.ok(brief.includes('R1 (the contract): /r/1.md; R2 (unusual data): /r/2.md; R4 (callers): /r/4.md.'), 'a reviewer with no reply has no file')

  const of = (answer) => { const { must, rest, left } = parseSort(answer, lines, criteria); return [left, ...[must, rest].map((list) => list.map((e) => [e.word, e.ids.join(), e.criteria.join(), e.text]))] }
  const own = { 'R1.1': ['must', 'R1.1', 'A.2', 'A.2: broken — an empty file, b.js:2'], 'R2.1': ['must', 'R2.1', '', 'defect: two rows, a.js:1'], 'R4.1': ['must', 'R4.1', 'A1', 'A1: broken — a caller passes null, c.js:3'], 'R4.2': ['must', 'R4.2', '', 'defect: slow, d.js:4'] }
  assert.deepEqual(of('Here is the list.\n- **must** (R2.1, r4.1 and R1.1) `A1`: rows and null,\n  only when empty, a.js:1\nminor (R4.2): slow\nmust (R9.9): made up\n\nThat is all.'), [0,
    [['must', 'R2.1,R4.1,R1.1', 'A1,A.2', 'rows and null, only when empty, a.js:1']],
    [['minor', 'R4.2', '', 'slow']]], 'every criterion of its lines, and the lines below it')
  assert.deepEqual(of('must (R2.1): rows\nwrong (R4.1): c.js:9 refuses null'), [2, [['must', 'R2.1', '', 'rows'], own['R1.1'], own['R4.2']], [['wrong', 'R4.1', '', 'c.js:9 refuses null']]], 'what it leaves out comes back as must')
  assert.deepEqual(of('wrong (R1.1, R4.2): b.js:9 handles both\nminor (R2.1):\n\nknown (R4.1, not R2.1): D1'), [3, [own['R1.1'], own['R2.1'], own['R4.1']], [['wrong', 'R4.2', '', 'b.js:9 handles both']]],
    'a criterion reviewer 1 called broken, a line with no words, and one that says more than numbers stay as their reviewers wrote them')
  for (const [text, named, words] of [['a.2: x', 'A.2', 'x'], [': A1, A.2 — x', 'A1,A.2', 'x'], [' [A1]: x', 'A1', 'x'], [': A1 is red', '', 'A1 is red'], [': A12: x', '', 'A12: x']]) {
    assert.deepEqual(of(`must (R2.1)${text.startsWith(':') || text.startsWith(' ') ? text : ` ${text}`}`)[1][0], ['must', 'R2.1', named, words], text)
  }
  for (const answer of ['', 'All good.', undefined]) assert.deepEqual(of(answer), [4, Object.values(own), []])
})

test('the tester gets the rules without their checks, and only what it has a failing test for counts (0179 rows 6-8)', () => {
  const contract = { spec: '/s/x.md', decisions: [{ id: 'D1', grade: 'LOCKED', text: 'keep the API' }], scope: ['src/**'], criteria: [{ id: 'A1', text: 'parses', check: 'npm test', inputs: 'any file' }, { id: 'A2', text: 'renders', check: 'npm run e2e' }] }
  const brief = testerBrief({ worktree: '/w/t', baseCommit: 'b0', contract }, '/h/t.tests', 'Empty files.')
  assert.ok(brief.startsWith(['Try to break one finished change with tests you write from its rules.', 'Worktree: /w/t. You can read it and run its code, not change it.', "Your folder: /h/t.tests. Write your tests there and nowhere else. Run them against the worktree, with the worktree's own packages and test settings.",
    'Base commit: b0', 'Spec: /s/x.md', 'Decisions:', 'D1 LOCKED: keep the API', 'Change only: src/**', 'Acceptance criteria:', 'A1: parses; inputs: any file', 'A2: renders', '', 'Earlier reviews in this project missed these, so have cases for them where they fit:', 'Empty files.', '', 'Work in this order:', '1. '].join('\n')), brief)
  assert.ok(brief.includes('\n1. Read the rules and the spec. Do not') && testerBrief({ worktree: '/w/t', baseCommit: 'b0', contract: { criteria: contract.criteria } }, '/h').includes('there is no other spec. Do not'))
  assert.ok(!brief.includes('npm') && !/undefined|held/.test(brief))
  assert.ok(brief.indexOf('git -C /w/t show b0:path') < brief.indexOf('5. Only now read the change (git -C /w/t diff b0'))

  const read = (reply) => readTests(reply, contract.criteria)
  assert.deepEqual(read('I wrote these.\n- **A1**: broken — an empty file, test: a.test.js::empty\ndefect: two rows lose one,\n  only when sorted, `test`: a.test.js::rows\ndefect: slow, a.js:1\nA2: held\n\ntests: 9 written, 2 fail'),
    { reply: '- **A1**: broken — an empty file, test: a.test.js::empty\ndefect: two rows lose one, only when sorted, `test`: a.test.js::rows' }, 'a finding may go on below; one without a test does not count')
  assert.deepEqual(read('defect: slow\ntests: 3 written, 0 fail'), { reply: '' }, 'the line that counts the tests names none')
  assert.deepEqual([read('tests: none could run, and why: no packages here'), read('**tests**: none could run — no npm'), read('tests: none could run')].map(({ why }) => why),
    ['no test could be run: no packages here', 'no test could be run: no npm', 'no test could be run'])
  assert.deepEqual([read('tests: none could be run, pytest is not installed'), read('tests: 0 written, none could run: no npm'), read('A1: unproven — no pytest, test: a::b\ntests: could not run, no pytest'), read('### A1: broken — x\ntests: 4 written, 2 fail')].map(({ reply, why }) => [reply, why]),
    [['', 'no test could be run: pytest is not installed'], ['', 'no test could be run: no npm'], ['', 'no test could be run: no pytest'], ['', 'it says that 2 of its tests fail, and names none of them in a form Hookah reads']])
  assert.deepEqual(read('A1: broken — one, tests: a.js::x, a.js::y\nA2: broken — two\nTests: a.js::z\ndefect: three\n\ntest: a.js::w\ndefect: four, failing test a.js::v\ndefect: a guess, test: none\n\ntests: 9 written, 5 fail').reply.split('\n'),
    ['A1: broken — one, tests: a.js::x, a.js::y', 'A2: broken — two Tests: a.js::z', 'defect: three test: a.js::w', 'defect: four, failing test a.js::v'])
  assert.deepEqual(numberLines([{ reply: 'A1: held' }, read('A2: broken — x, test: b::c')], contract.criteria).map((l) => [l.id, l.broken, l.line]), [['R2.1', 'A2', 'A2: broken — x, test: b::c']])
})

test('the tests that show a finding go with it: to the sorter, the thread and the next reviewer (0179 rows 8, 10, 12)', () => {
  const contract = { criteria: [{ id: 'A1', text: 'parses', check: 'x' }, { id: 'A2', text: 'renders', check: 'x' }] }, { criteria } = contract
  const lines = numberLines([{ reply: 'A1: broken — no rows\ndefect: slow, test: mine' }, { reply: readTests('A1: broken — none, test: a.js::no rows at all.\nA1: broken — one, test: a.js::one\nA1: broken — two, test: a.js::two\nA1: broken — three, `test`: `a.js::three`\ndefect: lost, failing test a.js::lost', criteria).reply, tests: true }], criteria)
  assert.deepEqual(lines.map((l) => l.test), [undefined, undefined, 'a.js::no rows at all', 'a.js::one', 'a.js::two', 'a.js::three', 'a.js::lost'])
  const sort = (from) => sortBrief({ worktree: '/w', baseCommit: 'b', contract }, from, [{ name: 'the contract' }], '/h/t.tests')
  assert.ok(sort(lines).includes('\nA line of the tester names a test in /h/t.tests. Run that test alone. It is wrong when the test passes, or asks for something neither the contract nor the spec says and the base commit did not do.\n'))
  assert.ok(!sort(lines.slice(0, 2)).includes('tester'))

  // Whatever the sorter writes, a must line keeps the tests of the tester's lines in it, three at most, and a minor one has none.
  const list = parseSort('must (R1.1, R2.1, R2.2, R2.3, R2.4) A1: crashes without rows, a.js:1.\nminor (R1.2): slow\nmust (R2.5): it is lost, test: a.js::lost', lines, criteria)
  const must = ['must A1: crashes without rows, a.js:1 [test: a.js::no rows at all; a.js::one; a.js::two; and 1 more]', 'must: it is lost [test: a.js::lost]']
  assert.deepEqual([list.must.map(sortedLine), list.rest.map(sortedLine)], [must, ['minor: slow']])
  assert.deepEqual(parseSort('wrong (R2.1): the test asks for more than the rule', lines.slice(2, 3), criteria).must, [])
  assert.deepEqual(parseSort('', lines.slice(2, 3), criteria).must.map(sortedLine), ['must A1: broken — none [test: a.js::no rows at all]'])

  const review = withFindings(parseReview('A1: broken\nA2: held', criteria), list)
  const part = (more) => listLines({ review, first: '', criteria, asked: 2, path: '/h/t.reply.md', ...more }).split('\n')
  assert.deepEqual(part({ tests: '/h/t.tests' }).slice(1), [...must, 'Tests that show it: /h/t.tests', 'Full replies: /h/t.reply.md'])
  assert.deepEqual(part().slice(1), [...must, 'Full replies: /h/t.reply.md'], 'no folder, no line')

  const later = (last) => reviewBrief({ worktree: '/w', baseCommit: 'b', contract }, undefined, { held: ['A2'], broken: ['A1'], head: 'abcdef123', ...last })
  const ask = "'[test: …]' at the end of a line names a test in /h/t.tests. Run that test alone, against the worktree: when it still fails, the line is still there."
  assert.ok(later({ must, tests: '/h/t.tests' }).includes(`\nM1 ${must[0]}\nM2 ${must[1]}\n${ask}\nFirst answer`))
  assert.ok(!later({ must }).includes(ask.slice(0, 25)) && !later({ must: ['must: slow'], tests: '/h/t.tests' }).includes(ask.slice(0, 25)))
  const about = { review: withFindings(review, { must: [{ word: 'must', criteria: [], text: 'weakens: the test a.py::test_x is skipped, test: mine' }], rest: [] }), first: '', criteria, asked: 2, path: '/p', tests: '/h/t.tests' }
  assert.ok(!listLines(about).includes('/h/t.tests'), 'what a reviewer says of a test is no test of the tester')
  // A line that is still there keeps its test for the round after.
  assert.deepEqual(readLater('A1: broken — M1\nA2: held\nM1: still there — a.js:1\nM2: fixed', criteria, must).review.must, [must[0]])
  const silent = readLater('A1: held\nA2: held', criteria, ['must: lost [test: a.js::lost]']).review.must
  assert.deepEqual([silent, withoutTests(silent[0])], [['must: lost [test: a.js::lost] (not answered in this review)'], 'must: lost (not answered in this review)'])
  for (const said of ['a.js::keeps all but the last passes', "'keeps all but the last' passes"]) assert.deepEqual(readLater(`A1: held\nA2: held\nM1: fixed — ${said}`, criteria, ['must: lost [test: a.js::keeps all but the last]']).review.must, [])

  // The names real frameworks give, and the sorter's own words about a test.
  const name = (line) => numberLines([{ reply: line, tests: true }], criteria)[0].test
  assert.deepEqual(['test: src/lib.rs::tests::rejects_empty', 'test: t.py::Test::test_a', 'tests: sum.test::adds', 'shown by the failing test (src/a.py:12): t.py::test_add)', 'test: `a.js::the test: works` fails (3 != 2)'].map((said) => name(`defect: x, ${said}`)),
    ['src/lib.rs::tests::rejects_empty', 't.py::Test::test_a', 'sum.test::adds', 't.py::test_add', 'a.js::the test: works'])
  for (const words of ['the test for emptiness in Parser::parse is never true, src/p.rs:9', 'no test: the guard is missing']) assert.deepEqual(parseSort(`must (R1.1): ${words}`, [{ id: 'R1.1', reviewer: 1, line: 'defect: x', test: 'a::b' }], criteria).must.map(sortedLine), [`must: ${words} [test: a::b]`])
})

test('a reviewer may qualify a finding, or write a criterion in another case (0174 p1)', () => {
  const criteria = [{ id: 'A1' }], found = (reply) => numberLines([{ reply }], criteria).map((l) => l.broken ?? l.line)
  assert.deepEqual(found('defect (minor): a\n**defect** (only here): b\ncontradicts D3: c\ndefect 2: d\ndefect (x): none\nDefects:\ndefects are rare: e'), ['defect (minor): a', '**defect** (only here): b', 'contradicts D3: c', 'defect 2: d'])
  assert.deepEqual(found('a1: broken — x'), ['A1'])
  assert.equal(parseReview('A1: held\ndefect (minor): a', criteria).departures, 1)
})

test('a later reviewer\'s reply: what is still there, what is new, and nothing lost for want of a word (0174 rows 13, 16)', () => {
  const criteria = [{ id: 'A1' }, { id: 'A2' }]
  const read = (reply, last) => { const got = readLater(reply, criteria, last); return got && [got.review.must, got.rest.map(sortedLine), got.review.broken] }
  const last = ['must A1: two rows', 'must: null, c.js:3', 'must: slow']
  assert.deepEqual(read('A1: held\nA2: held\nM1: fixed — a.js:1\n- **M2**: still there — c.js:3\nM3: fixed', last), [['must: null, c.js:3'], [], []])
  assert.deepEqual(read('A1: held\nA2: held\nM1 and M3: fixed', last), [['must: null, c.js:3 (not answered in this review)'], [], []])
  // Not answered twice says so once. A criterion held answers for what names it, unless that is still there.
  assert.deepEqual(read('A1: unproven\nA2: held', ['must A1: two rows (not answered in this review)', 'must A2: x']), [['must A1: two rows (not answered in this review)'], [], ['A1']])
  assert.deepEqual(read('A1: held\nA2: held\nM1: still there', ['must A1: two rows']), [['must A1: two rows'], [], ['A1']])
  // Its own lines: with a word before, with one in brackets, with none, and a broken criterion that is called minor.
  assert.deepEqual(read(['A1: held', 'minor A2: broken — x', 'must defect: y', '- minor adds: z', 'defect (minor): w', 'defect: v', 'must: u', 'must: none', 'minor defect: none', 'must A1: held', 'Must be read again.'].join('\n')),
    [['must A2: broken — x', 'must: defect: y', 'must: defect: v', 'must: u'], ['minor: adds: z', 'minor: defect: w'], ['A2']])
  // What an answer on M1 comes to; only a plain 'fixed' closes it, also on several lines at once.
  const answers = (...lines) => read(['A1: held', 'A2: held', ...lines].join('\n'), last)[0].map((line) => line.replace(/^must(?: A1)?: /, ''))
  const three = ['two rows', 'null, c.js:3', 'slow']
  for (const said of ['M1: not fixed — still fails', 'M1: partly fixed — one row', 'M1 — still there', 'M1 (A1): still there', '| M1 | still there | a.js:1 |', 'M1: fixed in part; none still fails',
    'M1: fixed? No, it still crashes', 'M1: fixed for two rows, but still there for none', 'M1: fixed\nM1: still there', 'M1 must A1: still there', 'M1: see above']) assert.deepEqual(answers(said, 'M2, M3: fixed'), ['two rows'], said)
  for (const said of ['M1-M3: fixed', 'M1 to M3: fixed', 'M1, M2, and M3: fixed', 'M1/M2/M3: fixed', 'M1: fixed, M2: fixed, M3: fixed', '### M1: fixed\n**M2** - fixed\nM3: now fixed — not lost any more', '| M1 | fixed |\n| M2 | fixed |\n| M3 | fixed |', 'M2 must: fixed\nM1 and M3: fixed'])
    assert.deepEqual(answers(said), [], said)
  assert.deepEqual(answers('M1: fixed'), three.slice(1).map((text) => `${text} (not answered in this review)`))
  assert.deepEqual(read('A1: held\nA2: held\nM1: wrong — never happens\nM2: minor — cosmetic\nM3: not a defect', last), [[], ['wrong A1: two rows', 'minor: null, c.js:3', 'wrong: slow'], []])
  // However a new line says must, it is not lost.
  const fresh = (...lines) => read(['A1: held', 'A2: held', ...lines].join('\n')).slice(0, 2)
  for (const said of ['must A2: two rows', 'must (A2): two rows', 'must defect A2: two rows', 'must: A2: two rows', '| must | A2 | two rows']) assert.match(fresh(said)[0].join('|'), /^must A2: (?:defect: )?two rows$/, said)
  for (const said of ['must — two rows', 'must, defect: two rows', 'must (defect): two rows', '[must] defect: two rows', 'defect [must]: two rows', 'must/defect: two rows', 'must new defect: two rows', 'must fix: two rows', 'must defect:\ntwo rows', 'must:\n- two rows', '### Must\n\n- two rows', 'must:\n- defect: two rows'])
    assert.match(fresh(said)[0].join('|'), /^must: (?:defect: )?two rows$/, said)
  assert.deepEqual(fresh('must:', '- one', '- two', '', 'minor:', '1. three', '', 'That is all I found.'), [['must: one', 'must: two'], ['minor: three']])
  assert.deepEqual(fresh('must: None is passed, a.js:1', 'must: no check on null', 'must: 0 rows crash'), [['must: None is passed, a.js:1', 'must: no check on null', 'must: 0 rows crash'], []])
  for (const said of ['must: none in what changed', 'must: no defects found', 'must: n/a', 'Must: 0, minor: 2', 'must: none\nminor: none', 'minor: it is true, and none of these.', 'The change must be read: again']) assert.deepEqual(fresh(said), [[], []], said)
  // One problem is one line, though the criterion it breaks has a verdict too.
  assert.deepEqual(read('A1: broken — M1\nA2: held\nM1: still there', last.slice(0, 1)), [['must A1: two rows'], [], ['A1']])
  assert.deepEqual(read('A1: held\nA2: held\nM1: still there\ndefect: slow', ['must: defect: slow'])[0], ['must: defect: slow'])
  // Ids as contracts have them: with a colon, and like the names of the must lines.
  const odd = [{ id: 'AC:1' }, { id: 'M1' }]
  assert.deepEqual(readLater('AC:1: held\nM1: held', odd, ['must AC:1: two rows', 'must: x']).review.must, ['must: x (not answered in this review)'])
  assert.deepEqual(readLater('AC:1: held\nM1: broken — z\nM1: still there\nM2: fixed', odd, ['must AC:1: two rows', 'must: x']).review.must, ['must AC:1: two rows', 'must M1: broken — z'])
  assert.equal(read('M1: fixed', last), undefined, 'no verdict on a criterion, no review')
})
