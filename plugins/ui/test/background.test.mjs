// Spec 0020: what the background work line counts and says.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
// island.ts needs the store package only for an equality check nothing here reaches.
const store = { name: 'store', setup(b) {
  b.onResolve({ filter: /^@deepseek-ai\/dsh-client-store$/ }, () => ({ path: 'store', namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const shallowEqual = Object.is' }))
} }
const load = async (options) => {
  const out = await build({ bundle: true, format: 'esm', write: false, platform: 'node', nodePaths: [join(dshRoot, 'node_modules')], plugins: [store], ...options })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
// dsh's own reader of tool-call arguments, so the test knows how it hands out strings.
const { PartialArguments } = await load({ entryPoints: [join(dshRoot, 'node_modules/@deepseek-ai/dsh-util-values/src/partial-json.ts')] })
const { atWork, backgroundWork, backgroundWords, chatCalls, jobDescription, notWaitedOn, oneLine, waitedOnCommands } = await load({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-session-panel/src/client/background.ts'],
})

const t = (key, params = {}) => ({ 'island.part': '{title} {count}', 'island.separator': ', ' })[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]))
const item = (text, status = 'running', time = 100) => ({ id: text, text, status, time })
const say = (activities, waitedOn = [], english = true) => {
  const items = new Map(activities.map(([id, , list]) => [id, list]))
  const parts = activities.map(([id, title, list, uncounted]) => {
    const count = list.filter(i => i.status === 'running' || i.status === 'attention').length
    return { id, title, count: uncounted && count > 0 ? undefined : count }
  })
  const { words, only } = backgroundWords(backgroundWork(parts, items, waitedOn), english, t)
  return only === undefined ? words : `${words} · ${oneLine(only.text)}`
}
const subagents = (...list) => ['subagents', 'Subagents', list]
const jobs = (...list) => ['background-jobs', 'Background jobs', list]

test('counts per kind, and the name of a single item', () => {
  assert.equal(say([subagents(item('Review J1-J4')), jobs()]), '1 subagent working · Review J1-J4')
  assert.equal(say([subagents(item('a')), jobs(item('b'), item('c'))]), '1 subagent working, 2 background jobs running')
  assert.equal(say([subagents(item('a'), item('b'), item('old', 'done')), jobs(item('c'))]), '2 subagents working, 1 background job running')
  assert.equal(say([subagents(item('old', 'done')), jobs()]), '')
})

test('the panel leaves out the command the agent waits on, and nothing else', () => {
  const list = [item('npm test', 'running', 300), item('npm run dev', 'running', 90), item('npm test', 'done', 310), item('npm test', 'failed', 40)]
  assert.deepEqual(notWaitedOn(list, [{ command: 'npm test', time: 200 }]), list.slice(1))
  assert.equal(notWaitedOn(list, []), list)
})

test('a job that has ended is found by when it started', () => {
  const call = { kind: 'tool-result', callTime: 100, time: 102, subCalls: [], args: { text: key => ({ command: 'npm run check', description: 'Run the check' })[key] } }
  const job = { ...item('npm run check', 'done', 900), details: { usage: { durationMs: 799 } } }
  assert.equal(jobDescription([call], [], job), 'Run the check')
  assert.equal(jobDescription([call], [], { ...job, details: undefined }), undefined)
})

// Spec 0172: dsh 0.4 gives the chat's nodes alone, in no order.
test('the calls of a chat: what runs, and what has ended by when it ended', () => {
  const call = (name, over) => ({ kind: 'tool-call', data: { root: { name, ...over } } })
  const { running, ended } = chatCalls({ nodes: { values: () => [
    call('late', { kind: 'tool-result', time: 9 }), { kind: 'user', data: {} }, call('now', { phase: 'start', time: 5 }), call('early', { kind: 'tool-result', time: 2 }),
  ] } })
  assert.deepEqual([running.map(c => c.name), ended.map(c => c.name)], [['now'], ['early', 'late']])
})

// Spec 0042 row 16.
test('what has ended is held back from the first one on, and an open row stays', async () => {
  const { foldItems } = await load({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-session-panel/src/client/fold.ts'] })
  const ids = folded => folded.shown.map(i => i.id).join('')
  const run = [...'abcdef'].map(id => item(id)); const done = [...'xyz'].map(id => ({ ...item(id, 'done'), action: { kind: 'expand' } })); const failed = item('w', 'failed')
  const some = foldItems(run.slice(0, 2), [...done, failed], false)
  assert.deepEqual([ids(some), some.others, some.finished, some.failed], ['ab', 0, 3, 1])
  const one = foldItems([], done.slice(0, 1), false)
  assert.deepEqual([one.folds, ids(one), one.finished], [true, '', 1])
  assert.equal(foldItems(run.slice(0, 2), [], false).folds, false, 'nothing has ended')
  const alone = foldItems([], done.slice(0, 1), false, 'x')
  assert.deepEqual([ids(alone), alone.finished], ['x', 0], 'the only one, open: nothing is held back, and ActivitySection draws no line')
  const open = foldItems([], done, false, 'y')
  assert.deepEqual([ids(open), open.finished], ['y', 2])
  assert.equal(ids(foldItems([], done, false, undefined, 'z')), 'z', 'the row with the focus')
  assert.equal(foldItems([], done.slice(0, 2), false, 'y').folds, true, 'the line stays beside the open row')
  assert.equal(foldItems([], done.map(({ action, ...rest }) => rest), false, 'y', 'z').finished, 3, 'a row without output has nothing to stay for')
  const long = foldItems(run, done, true)
  assert.deepEqual([ids(long), long.others, long.finished], ['abcd', 2, 3])
  assert.equal(ids(foldItems(run.slice(0, 5), [], true)), 'abcde')
})

test('other activities and other languages read as dsh names them', () => {
  assert.equal(say([['tasks', 'Tasks', [item('a'), item('b', 'attention')]]]), 'Tasks 2')
  assert.equal(say([['computer', 'Computer Use', [item('Firefox'), item('Files')], true]]), 'Computer Use')
  assert.equal(say([['computer', 'Computer Use', [item('Firefox')], true]]), 'Computer Use · Firefox')
  assert.equal(say([subagents(item('a')), jobs(item('b'))], [], false), 'Subagents 1, Background jobs 1')
})

test('a command the agent is waiting on is not background work', () => {
  const args = values => PartialArguments.fromText(JSON.stringify(values))
  const call = (values, subCalls = [], phase = 'start', time = 50) => ({ phase, args: args(values), subCalls, time })
  const waitedOn = waitedOnCommands([
    call({ command: 'npm test' }), call({ command: 'sleep 9', run_in_background: true }), call({ path: 'a.txt' }),
    call({ command: 'half' }, [], 'preparing'),
    call({ code: 'x' }, [call({ command: 'ls' }), { kind: 'tool-result', args: args({ command: 'done' }), subCalls: [] }]),
  ])
  assert.deepEqual(waitedOn, [{ command: 'npm test', time: 50 }, { command: 'ls', time: 50 }])
  assert.equal(say([jobs(item('npm test'))], waitedOn), '')
  assert.equal(say([jobs(item('sleep 9', 'running', 40), item('npm test'))], waitedOn), '1 background job running · sleep 9')
  assert.equal(say([jobs(item('npm test', 'running', 40), item('npm test'))], waitedOn.slice(0, 1)), '1 background job running · npm test', 'one call hides one job')
  assert.equal(say([subagents(item('ls'))], waitedOn), '1 subagent working · ls')
  // A hook rewrote the commands, so only the times tell: a job starts after its call was dispatched.
  const later = [{ command: 'git status', time: 200 }]
  assert.equal(say([jobs(item('rtk git status', 'running', 201))], later), '')
  assert.equal(say([jobs(item('npm run dev', 'running', 90), item('rtk git status', 'running', 201))], later), '1 background job running · npm run dev')
  assert.equal(say([jobs(item('npm run dev', 'running', 90))], later), '1 background job running · npm run dev', 'the call still waits for approval')
  assert.equal(say([jobs(item('git status', 'running', 90))], later), '1 background job running · git status', 'an older job with the same command')
  assert.equal(say([jobs(item('a', 'running', 201), item('git status', 'running', 205))], later), '1 background job running · a', 'the same text first')
})

test('a job is called what the agent called its command, on one line', () => {
  const args = values => PartialArguments.fromText(JSON.stringify(values))
  const result = (callTime, time, values, subCalls = []) => ({ kind: 'tool-result', callTime, time, args: args(values), subCalls })
  const job = { id: 'j', status: 'running', text: 'set -e\nrtk git commit', time: 100 }
  const nodes = [
    result(10, 20, { command: 'ls', description: 'List' }), { kind: 'assistant' },
    result(99, 101, { command: 'set -e\ngit commit', description: 'Commit the change' }), result(150, 160, { path: 'a' }),
    result(170, 180, { command: 'git log', description: 'Look back' }),
  ]
  assert.equal(jobDescription(nodes, [], job), 'Commit the change')
  assert.equal(jobDescription(nodes.slice(0, 2), [], job), undefined, 'its call is not loaded')
  // Two at once: the one with the job's command, else the one dispatched last before it.
  const both = [result(97, 120, { command: 'b', description: 'B' }), result(98, 110, { command: 'a', description: 'A' })]
  assert.equal(jobDescription(both, [], { ...job, text: 'b' }), 'B')
  assert.equal(jobDescription(both, [], { ...job, text: 'rtk a' }), 'A')
  assert.equal(jobDescription([result(90, 130, { code: 'x' }, both)], [], { ...job, text: 'b' }), 'B', 'called from a program')
  assert.equal(jobDescription([], [{ phase: 'start', time: 90, args: args({ code: 'x' }), subCalls: both }], { ...job, text: 'b' }), 'B', 'by a program that still runs')
  assert.equal(oneLine('set -e\n  MAIN=/x\n\ncp a b\n'), 'set -e MAIN=/x cp a b')
})

// ---- Spec 0042 rows 24 and 25: a job's page and card.
const { commandLines, jobReason } = await load({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-session-panel/src/client/job.ts'] })

test('a long command is read one command per line, and nothing in quotes or brackets is split', () => {
  const long = 'x'.repeat(60)
  assert.equal(commandLines('a && b | c; d'), 'a && b | c; d', 'a short one stays')
  assert.equal(commandLines(`cd /tmp && ls ${long} | head -n 2; echo done || true`), `cd /tmp &&\nls ${long} |\n  head -n 2;\necho done ||\ntrue`)
  assert.equal(commandLines(`[[ -f a || -f b ]] && ls ${long}`), `[[ -f a || -f b ]] &&\nls ${long}`)
  for (const patterns of ['a|b', 'start|stop|restart', '"a b"|"c"']) assert.equal(commandLines(`case $x in ${patterns}) echo ${long};; esac`), `case $x in ${patterns}) echo ${long};; esac`, 'the patterns of a case are no pipe')
  assert.equal(commandLines(`dir "C:\\a\\" ; ls ${long}`, 'pwsh'), `dir "C:\\a\\" ; ls ${long}`, 'another shell stays')
  for (const kept of [`echo "a && b; c | d" ${long}`, `echo 'it; is' \\; ${long}`, `echo $(ls | wc -l; true) ${long}`, `make > out 2>&1 ${long}`, `a |& b ${long}`, `echo x >| y ${long}`]) assert.equal(commandLines(kept), kept)
  assert.equal(commandLines(`case x in a) b;; esac ${long};`), `case x in a) b;; esac ${long};`, 'no empty line at the end')
  const script = `cat <<'E'\na && b | c\nE\n${long}`
  assert.equal(commandLines(script), script)
  const messy = `a "b && 'c ${long} && d; e | f`
  assert.equal(commandLines(messy).replace(/\n +|\n/g, ' ').replace(/\s+/g, ' '), messy, 'whatever it is, no letter is lost')
})

test('a job says why it ended unless it did what it should', () => {
  assert.equal(jobReason({ status: 'completed', exitCode: 0, detail: 'exit code: 0' }), undefined)
  assert.equal(jobReason({ status: 'completed', detail: 'done' }), undefined)
  assert.equal(jobReason({ status: 'completed', exitCode: 3, detail: 'exit code: 3' }), 'exit code: 3')
  assert.equal(jobReason({ status: 'killed', detail: 'signal: SIGTERM' }), 'signal: SIGTERM')
  assert.equal(jobReason({ status: 'running', progress: '3/10' }), '3/10')
  assert.equal(jobReason(undefined), undefined)
})

test('the panel\'s words are there in every language, with the same places to fill', async () => {
  const words = await load({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-session-panel/src/client/locales.ts'] }), places = text => [...text.matchAll(/\{\w+\}/g)].map(String).sort()
  for (const language of ['zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']) {
    assert.deepEqual(Object.keys(words[language]).sort(), Object.keys(words.en).sort(), language)
    for (const [key, text] of Object.entries(words.en)) assert.deepEqual(places(words[language][key]), places(text), `${language} ${key}`)
  }
})

test('what a show more or less control is called starts with what it reads', async () => {
  const at = name => load({ entryPoints: [`plugins/ui/.forks/dsh-client-ui-${name}/src/client/locales.ts`] }), talk = await at('conversation'), files = await at('deliverables')
  for (const language of ['zh', 'en', 'ja', 'es', 'fr', 'de', 'ru', 'pt']) {
    const of = words => words[language] ?? Object.values(words).find(value => value?.[language])?.[language]
    const [a, b] = [of(talk), of(files)]
    for (const kind of ['terminal', 'diff', 'read', 'search']) { assert.ok(a[`${kind}.collapseAria`].startsWith(a.collapse), `${language} ${kind}`); assert.ok(a[`${kind}.expandAria`].startsWith(a[`${kind}.expandRest`]), `${language} ${kind}`) }
    assert.ok(b['presented.collapseAria'].startsWith(b['presented.collapse']), language); assert.ok(b['presented.expandAria'].startsWith(b['presented.all']), language)
  }
})

// Spec 0045 row 3.
test('a card names a job\'s exit code and the reason somebody gave, and leaves a subagent\'s name out', async () => {
  const { jobNotes, namesSubagent } = await load({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-session-panel/src/client/card.ts'] })
  const says = detail => jobNotes(detail).map(({ icon, text }) => `${icon}: ${text}`)
  assert.deepEqual(says('signal: SIGTERM; Hanging; run suites separately.'), ['reason: Hanging; run suites separately.'])
  assert.deepEqual(says('killed before exit; cancelled by the user'), ['reason: cancelled by the user'])
  assert.deepEqual(says('signal: SIGKILL'), ['exit: Signal SIGKILL'], 'out of memory, which dsh calls stopped')
  assert.deepEqual(says('killed before exit'), ['exit: Killed before exit'])
  assert.deepEqual(says('exit code: 3'), ['exit: Exit code 3'])
  assert.deepEqual(says('exit code: 3; the sandbox\nwas not ready'), ['exit: Exit code 3', 'reason: the sandbox\nwas not ready'])
  assert.deepEqual(says('12 of 40 files'), ['reason: 12 of 40 files'])
  // dsh's own texts: were one to change, its line would only keep its first word.
  const dsh = readFileSync(join(dshRoot, 'node_modules/@deepseek-ai/dsh-client-ui-subagent/src/client/locales.ts'), 'utf8')
  const lines = key => [...dsh.matchAll(new RegExp(`'hover\\.${key}': '([^']+)'`, 'g'))].map(([, text]) => text.replace(/\{\w+\}/, 'agent-60'))
  assert.equal(lines('name').length, 8)
  assert.ok(lines('name').every(namesSubagent))
  assert.ok(!lines('from').some(namesSubagent), 'where it comes from stays')
})

test('threads at work are counted, and what the next part does as well is said once (0163 row 1)', () => {
  const threads = (...list) => ['hookah-threads', 'Threads', list]
  assert.equal(say([threads(item('Fix it'))]), '1 thread working · Fix it')
  assert.equal(say([threads(item('a')), subagents(item('b')), jobs()]), '1 thread, 1 subagent working')
  assert.equal(say([threads(item('a'), item('b')), subagents(), jobs(item('c'))]), '2 threads working, 1 background job running')
  assert.equal(say([threads(item('a')), subagents(item('b'), item('c')), jobs(item('d'))]), '1 thread, 2 subagents working, 1 background job running')
})

test('of a coordinator\'s threads the line tells those at work, not those that wait for the owner (0163 row 1)', () => {
  const items = new Map([['hookah-threads', [item('merge me', 'attention'), item('a'), item('b', 'waiting')]], ['subagents', [item('s', 'attention')]]])
  const left = atWork(items)
  assert.deepEqual([left.get('hookah-threads').map(({ text }) => text), left.get('subagents').length, items.get('hookah-threads').length], [['a'], 1, 3])
  const none = new Map([['subagents', []]])
  assert.equal(atWork(none), none)
  assert.equal(atWork(undefined), undefined)
})
