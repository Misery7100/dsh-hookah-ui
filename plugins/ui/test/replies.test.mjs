// Spec 0031: the hookah-ui format an agent writes and the plugin draws.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amount, answerBlock, answerRows, askId, axis, cells, change, columnType, every, fields, findAnswer, headed, KINDS, parse, pieces, plain, progress, series, showAs, sorted, step, tabs, ticks, toned, waitingAnswer } from '../client/replies/parse.js'

const BLOCK = `numbers This week
Passed | 99.9% | +0.2 good
Failures | 3 | -8 good

table
Suite | Failures | State
| --- | --- | --- |
login | 3 | (warn) Flaky

note The old table goes
Make a backup first.`

test('parts are separated by empty lines; the first line is the kind and a title', () => {
  const parts = parse(BLOCK)
  assert.deepEqual(parts.map(p => [p.kind, p.title, p.rows.length, p.open]), [['numbers', 'This week', 2, false], ['table', '', 2, false], ['note', 'The old table goes', 1, false]])
  assert.deepEqual(parts[1].rows[1], ['login', '3', '(warn) Flaky'], 'a Markdown rule is no row')
  assert.deepEqual(parse('Table: Suites\r\na | b').map(p => [p.kind, p.title]), [['table', 'Suites']])
  assert.deepEqual(parse('facts\nSize | 3 KB\nsteps\n[x] a').map(p => p.kind), ['facts', 'steps'], 'a forgotten empty line')
  assert.deepEqual(parse('note Rename\nLine 40 holds the old name.\nTable users is dropped.').map(p => p.lines.length), [2], 'a sentence that starts with a kind')
  assert.deepEqual(parse('choice How should I show it?\nTable\nBars | wide\nForm').map(p => p.rows.length), [3], 'options that are called like a kind')
  assert.deepEqual(tabs(parse('tabs\n== a.yml\non: push\n\nsteps:\n  - run: x\n== b\ny')[0]).map(x => x.name), ['a.yml', 'b'], 'a line like a kind inside a tab')
  assert.deepEqual(parse('gauge\n1 | 2').map(p => [p.kind, p.lines]), [[undefined, ['gauge', '1 | 2']]], 'an unknown kind keeps its lines')
})

test('while it is written the last line waits, whatever it is so far', () => {
  for (let end = 0; end <= BLOCK.length; end++) {
    const parts = parse(BLOCK.slice(0, end), true)
    const whole = parse(BLOCK)
    parts.forEach((part, i) => {
      assert.equal(part.kind, whole[i].kind, `at ${end}`)
      part.rows.forEach((row, j) => assert.deepEqual(row, whole[i].rows[j], `at ${end}`))
      assert.equal(part.open, i === parts.length - 1)
    })
  }
})

test('cells', () => {
  assert.deepEqual(cells('a | b|c '), ['a', 'b|c'], 'only a bar with room on both sides splits')
  assert.deepEqual(cells('install | npm ci || npm i'), ['install', 'npm ci || npm i'])
  assert.deepEqual(cells('id | `a | b` | 2'), ['id', '`a | b`', '2'])
  assert.deepEqual([cells('|a|b|'), cells('| | a | b |'), cells('a |  | b'), cells('|'), cells('')], [['a', 'b'], ['', 'a', 'b'], ['a', '', 'b'], [''], ['']])
  assert.deepEqual(cells('| a | b |'), ['a', 'b'])
  assert.deepEqual(cells('grep a\\|b | 2'), ['grep a|b', '2'])
  assert.deepEqual(toned('(warn) Flaky'), { tone: 'warn', text: 'Flaky' })
  assert.deepEqual(toned('(see below)'), { tone: undefined, text: '(see below)' })
  assert.deepEqual([change('-8 good'), change('+3'), change('+40s bad')], [{ tone: 'ok', text: '-8' }, { tone: undefined, text: '+3' }, { tone: 'bad', text: '+40s' }])
  assert.deepEqual([step(['[~] Run', '31 of 50']), step(['1. [✓] Find']), step(['[docs] Push'])].map(s => [s.state, s.text, s.detail]), [['run', 'Run', '31 of 50'], ['done', 'Find', ''], ['next', '[docs] Push', '']])
})

test('numbers are read as people write them', () => {
  const read = { '1,234.5': 1234.5, '−8': -8, '99.9%': 99.9, '$3.4M': 3.4e6, '6m 12s': 372, '1h 5m': 3900, '40s': 40, '0.4 ms': 0.0004, '12 KB': 12000, '+3': 3, '318 tok/s': 318, '-$20': -20, '1.2e3': 1200, '5 files': 5, '5m': 300, '5M': 5e6, '5 mins': 300, '2 hours': 7200, '30 minutes': 1800, '1h 5 min': 3900, '512 B': 512, '3B': 3e9, '2 GB': 2e9, '(bad) 12': 12, '**7**': 7, '[3](https://a.b/c)': 3 }
  for (const [text, value] of Object.entries(read)) assert.ok(Math.abs(amount(text) - value) < 1e-9, `${text} is ${amount(text)}`)
  for (const text of ['', 'login', '2026-12-23', 'v1.2.3', '3 of 4', '-', '1e999', '16 Dec', 'constructor']) assert.ok(Number.isNaN(amount(text)), text)
  assert.deepEqual([['3', '—', '1.5'], ['3', 'none'], ['', '-'], ['16 Dec', '—', '3 Dec'], ['2026-12-23', 'Dec 1, 2025']].map(columnType), ['number', 'word', 'word', 'date', 'date'])
  const order = (values, turned) => sorted(values.map(v => [v]), 0, columnType(values), turned).map(([v]) => v)
  assert.deepEqual(order(['512 B', '—', '2 GB', '3 KB']), ['2 GB', '3 KB', '512 B', '—'])
  assert.deepEqual(order(['512 B', '—', '2 GB', '3 KB'], true), ['512 B', '3 KB', '2 GB', '—'], 'a blank cell stays last')
  assert.deepEqual(order(['28 Nov', '3 Dec', '16 Dec']), ['16 Dec', '3 Dec', '28 Nov'])
  assert.deepEqual(order(['suite 10', '**Suite 2**', '(ok) a']), ['(ok) a', '**Suite 2**', 'suite 10'])
})

test('charts', () => {
  const { names, points } = series([['', 'This week', 'Last week'], ['16', '1', '2'], ['17', '0', 'x'], ['18', '', '']])
  assert.deepEqual(names, ['This week', 'Last week'])
  assert.deepEqual(points.map(p => p.values), [[1, 2], [0, NaN]], 'a row without a number is left out')
  assert.deepEqual(series(parse('line\n| A | B\n16 | 1 | 2')[0].rows).names, ['A', 'B'], 'a head without its empty first cell')
  assert.deepEqual(headed([['Redis', 'Postgres'], ['Read', '1', '2']]).head, ['', 'Redis', 'Postgres'])
  assert.deepEqual(series([['16', '1'], ['17', '2']]).names, [''], 'no names needed')
  assert.deepEqual(series([['Month', '2025', '2026'], ['Jan', '10', '12']]).names, ['2025', '2026'], 'names may be numbers')
  assert.deepEqual(series([['a', '(bad) 12']]).points[0].texts, ['12'])
  assert.deepEqual(headed([['Flag', 'Type', 'Default'], ['--color', 'bool', 'on'], ['--mode', 'a', 'b', 'a']]), { head: ['Flag', 'Type', 'Default'], body: [['--color', 'bool', 'on'], ['--mode', 'a', 'b | a']] }, 'a stray bar costs only its row')
  const days = ['16 Dec', '17', '18', '19', '20', '21', '22']
  assert.deepEqual([every(days, 480), every(days, 230), every([], 230), every(['a'.repeat(99), 'b'], 230)], [1, 2, 1, 2])
  assert.deepEqual(ticks(0, 3), [0, 1, 2, 3])
  assert.deepEqual(ticks(0, 182), [0, 50, 100, 150, 200])
  assert.deepEqual(ticks(96, 99.9).at(0) >= 90, true, 'a range far above zero does not start at zero')
  assert.deepEqual(ticks(1, 2)[0], 0)
  assert.deepEqual([ticks(-5, -5), ticks(-10, -8).at(-1), ticks(-10, -2).at(-1)], [[-6, -4, -2, 0], -8, 0])
  assert.deepEqual(ticks(5, 5), [0, 2, 4, 6])
  assert.deepEqual(ticks(0, 0), [0, 1])
  assert.deepEqual(ticks(-3, 5), [-4, -2, 0, 2, 4, 6])
})

test('tabs and inline text', () => {
  assert.deepEqual(tabs(parse('tabs\n== npm\nnpm install x\n  --save\n== pnpm\npnpm add x')[0]), [{ name: 'npm', text: 'npm install x\n  --save' }, { name: 'pnpm', text: 'pnpm add x' }])
  assert.deepEqual(parse('tabs\n== a.yaml\n---\nkind: Pod\n\nspec: {}\n== b\nx | y\n\nnote Done').map(p => p.kind === 'tabs' ? tabs(p) : p.title), [[{ name: 'a.yaml', text: '---\nkind: Pod\n\nspec: {}' }, { name: 'b', text: 'x | y' }], 'Done'], 'a tab keeps its lines')
  assert.deepEqual(tabs(parse('tabs\nci | npm ci || npm i')[0]), [{ name: 'ci', text: 'npm ci || npm i' }])
  assert.deepEqual(tabs(parse('tabs\nnpm | npm i x\nbun | bun add x')[0]).map(t => t.name), ['npm', 'bun'])
  assert.deepEqual(pieces('a `b` **c** [d](https://e.f/g) <i>'), [{ text: 'a ' }, { code: 'b' }, { text: ' ' }, { bold: 'c' }, { text: ' ' }, { text: 'd', href: 'https://e.f/g' }, { text: ' <i>' }])
  assert.deepEqual(pieces('[x](javascript:alert(1))'), [{ text: '[x](javascript:alert(1))' }], 'only http links')
  assert.deepEqual(pieces('[Foo](https://a.b/Foo_(bar))'), [{ text: 'Foo', href: 'https://a.b/Foo_(bar)' }])
  assert.equal(plain('**a `b`** [c](https://d.e)'), 'a b c')
})

test('an axis speaks the unit of its values', () => {
  const labels = (...texts) => axis(texts).labels
  assert.deepEqual(labels('4 ms', '12 ms'), ['0 ms', '5 ms', '10 ms', '15 ms'])
  assert.deepEqual(labels('$0', '$3.4M'), ['$0M', '$1M', '$2M', '$3M', '$4M'])
  assert.deepEqual(labels('1m 40s', '6m 12s'), ['0m', '2m', '4m', '6m', '8m'])
  assert.deepEqual(labels('1,000,100', '1,000,400'), ['1,000,100', '1,000,200', '1,000,300', '1,000,400'], 'never the same label twice')
  assert.deepEqual(labels('120', '45000'), ['0', '20K', '40K', '60K'])
  assert.deepEqual(labels('-5', '-5'), ['-6', '-4', '-2', '0'])
  assert.deepEqual([axis(['30', '31']).labels[0], axis(['30', '31'], true).labels], ['30', ['0', '10', '20', '30', '40']], 'bars stand on zero')
  assert.deepEqual(axis(['512 MB', '2 GB']), { values: [0, 5e8, 1e9, 1.5e9, 2e9], labels: ['0 GB', '0.5 GB', '1 GB', '1.5 GB', '2 GB'] })
})

test('what cannot be drawn shows its own lines, and a grey shape only stands in for a part without a row', () => {
  const as = (code, streaming) => showAs(parse(code, streaming)[0])
  assert.equal(as('numbers\nPassed | 3'), 'draw')
  assert.equal(as('numbers\nAll suites ran on the new runner.'), 'text')
  assert.equal(as('facts\nSize: 3 KB'), 'text')
  assert.equal(as('table\na | b'), 'text')
  assert.equal(as('table\na | b\n', true), 'draw')
  assert.equal(as('line\n', true), 'shape')
  assert.equal(as('gauge CPU\n72', true), 'text', 'an unknown kind hides nothing')
})

test('a form', () => {
  const form = fields(parse(`form Nightly run
Branch | pick | main | *New branch
Runs | number | 10 | 100 | 50 | 10
Wait | slider | 0 s | 60 s
Tell me | switch | on
Name | text | e.g. nightly
Day | date | 2026-12-24
Key | password
send | Start`)[0].rows)
  assert.equal(form.button, 'Start')
  assert.deepEqual(form.fields.map(f => [f.label, f.type, f.write(f.first)]), [['Branch', 'pick', 'New branch'], ['Runs', 'number', '50'], ['Wait', 'number', '0 s'], ['Tell me', 'switch', 'Yes'], ['Name', 'text', '—'], ['Day', 'date', '2026-12-24']], 'a password is no field')
  for (const f of form.fields) assert.deepEqual(f.read(f.write(f.first)), f.first, f.label)
  assert.deepEqual([form.fields[1].min, form.fields[1].max, form.fields[1].step, form.fields[2].step], [10, 100, 10, 1])
  const range = (...cells) => { const { min, max, first, write } = fields([['x', 'number', ...cells]]).fields[0]; return [min, max, write(first)] }
  assert.deepEqual(range('512 MB', '2 GB'), [512, 2000, '512 MB'])
  assert.deepEqual(range('0', '2 GB', '512 MB'), [0, 2000, '512 MB'])
  assert.deepEqual(range('1', '10k', '5'), [1, 10000, '5'])
  assert.deepEqual(range('$1k', '$1M'), [1000, 1e6, '$1000'])
  assert.deepEqual(range('5m', '1h 30m', '30m'), [5, 90, '30m'])
  assert.deepEqual(range('30 s', '5 min'), [30, 300, '30 s'])
  assert.equal(fields([['Runs', 'number', '9', '1'], ['x', 'constructor']]).fields.length, 0)
  assert.deepEqual(fields([['x', 'pick', '`main`', 'main', '*5\u00a0GB']]).fields[0], { ...fields([['x', 'pick', 'main', '*5 GB']]).fields[0] }, 'options without marks, each once')
})

test('the queue and the turn rail show an answer as text', async () => {
  for (const file of ['chat/src/client/answer-text.ts', 'conversation/src/client/queue/answer-text.ts']) {
    const { answerPreview, isAnswerText } = await import(`../.forks/dsh-client-ui-${file}`).catch(() => ({}))
    if (!answerPreview) continue // a checkout has the copies as patches only
    const shows = rows => answerPreview(answerBlock('#1.2.1', rows))
    assert.equal(shows([['DB?', 'Postgres']]), 'DB? Postgres')
    assert.equal(shows([['', 'Yes']]), 'Yes')
    assert.equal(shows([['Which?', 'One', 'Two']]), 'Which? One, Two')
    assert.equal(shows([['Branch', 'a|b'], ['Name', ''], ['Runs', '70']]), 'Branch: a|b, Name: —, Runs: 70')
    assert.equal(answerPreview('```hookah-ui answer #1.2.1 DB? | Post'), 'DB? Post', 'cut and joined')
    assert.equal(answerPreview('Plain | text'), 'Plain | text')
    if (isAnswerText) assert.deepEqual([isAnswerText(answerBlock('#1.2.1', [['a', 'b']])), isAnswerText('Look: ' + answerBlock('', [['a', 'b']]))], [true, false])
  }
})

test('an answer is a message the part that asked can find again', () => {
  const rows = [['Which `a|b`?', 'One | two', 'three\nfour'], ['', 'Postgres', 'Redis'], ['Name', '']]
  const text = answerBlock('#4.1.1', rows)
  assert.equal(text, '```hookah-ui\nanswer #4.1.1\nWhich `a\\|b`? | One \\| two | three four\n— | Postgres | Redis\nName | —\n```')
  assert.deepEqual(answerRows(text, '#4.1.1'), [['Which `a|b`?', 'One | two', 'three four'], ['—', 'Postgres', 'Redis'], ['Name', '—']])
  assert.deepEqual([answerRows(text, '#4.1.2'), answerRows('Look:\n' + text, '#4.1.1'), answerRows(text, undefined), answerRows('```hookah-ui\nnumbers\na | 1\n```', '#4.1.1')], [undefined, undefined, undefined, undefined])
  assert.deepEqual([askId('14:assistant-step150:2', 0), askId('14:assistant-step150:2', -1), askId('13:input-messageab-1', 0), askId(undefined, 0)], ['#150.2.1', undefined, undefined, undefined])
  const user = answer => ({ kind: 'user', data: { content: [{ type: 'text', text: answer }] } })
  const nodes = new Map([['a4:1', {}], ['chat', user('Why?')], ['a5:1', {}], ['new', user(answerBlock('#5.1.1', [['DB?', 'Postgres']]))]])
  const chat = { order: [...nodes.keys()], nodes }
  assert.equal(findAnswer(chat, 'a4:1', '#4.1.1'), undefined, 'the same question asked again and answered there')
  assert.deepEqual(answerRows(findAnswer(chat, 'a5:1', '#5.1.1'), '#5.1.1'), [['DB?', 'Postgres']])
  const inbox = { 'next-turn': [{ content: [{ type: 'text', text }] }], 'next-step': [] }
  assert.deepEqual([waitingAnswer(inbox, '#4.1.1'), waitingAnswer(inbox, '#4.1.2'), waitingAnswer(undefined, '#4.1.1')], [text, undefined, undefined])
})

test('the agent is told the whole format, in few words', async () => {
  const { apply, Config, instructions } = await import('../host/index.js')
  const text = instructions('useful')
  // About four characters a token (row 6: at most 600 tokens).
  assert.ok(text.length <= 2400, String(text.length))
  const told = text.slice(text.indexOf('Kinds:'), text.indexOf('Apart from a form')).match(/^- [^:]+:/gm).join(' ')
  // Row 23: a decision is asked with dsh's question tool, so the agent does not learn the parts that offer one.
  for (const kind of KINDS) if (kind !== 'answer') assert.equal(new RegExp(`\\b${kind}\\b`).test(told), !['choice', 'choices'].includes(kind), kind)
  for (const mode of ['useful', 'asked']) { assert.match(instructions(mode), /call the tool ask_user_question/); assert.doesNotMatch(instructions(mode), /choices?\b/) }
  const parts = parse(text.match(/```hookah-ui\n([\s\S]*?)\n```/)[1])
  assert.deepEqual(parts.map(part => [part.kind, showAs(part)]), [['numbers', 'draw'], ['line', 'draw'], ['table', 'draw']])
  const form = /- form, for values to set, with these fields only: (.*)/.exec(text)[1].split('; ').map(cells)
  assert.deepEqual(fields(form.map(row => row.map(cell => ({ min: '1', max: '9', start: '5', step: '1' })[cell] ?? cell))).fields.map(f => f.type), ['pick', 'number', 'switch', 'text', 'date'])
  assert.notEqual(instructions('asked'), text)
  assert.equal(instructions('off'), '')
  assert.equal(Config, undefined, 'no dsh around this test')

  const sections = []
  const ctx = { on() {}, get() {}, inject: (deps, fn) => { if (deps[0] === 'systemPrompt') fn({ systemPrompt: { getSectionOrder: () => 9000, section: s => sections.push(s) } }) } }
  let mode = 'asked'
  const warn = console.warn
  console.warn = () => {}
  apply(ctx, { replies: { get: () => mode } })
  console.warn = warn
  const told2 = origin => sections[0].text({ session: { header: { origin } } })
  assert.equal(told2(undefined), instructions('asked'))
  assert.equal(told2('subagent'), '')
  mode = 'off'
  assert.equal(told2(undefined), '')
  mode = 'never'
  assert.equal(told2(undefined), instructions('useful'), 'a value nobody knows')
  // Saved in the profile, but no schema library: dsh hands over the bare value.
  console.warn = () => {}
  for (const [replies, expected] of [['off', 'off'], ['asked', 'asked'], [undefined, 'useful']]) { sections.length = 0; apply(ctx, { replies }); assert.equal(told2(undefined), instructions(expected)) }
  sections.length = 0; apply(ctx, undefined); assert.equal(told2(undefined), instructions('useful'))
  console.warn = warn
})

test('beside the title of steps: how many are done and every state, no strip for more than 8, nothing for one (0170 row 3)', () => {
  const rows = marks => [...marks].map(m => [`[${m}] A step`])
  assert.deepEqual(progress(rows('x~! ')), { done: 1, of: 4, marks: ['done', 'run', 'bad', 'next'] })
  assert.deepEqual([progress(rows('xx')).marks.length, progress(rows('xxxxxxxx')).marks.length], [2, 8])
  assert.deepEqual(progress(rows('xxxxxxxxx')), { done: 9, of: 9, marks: [] })
  assert.equal(progress(rows('x')), undefined)
})
