// Spec 0015 rows 4 and 10, spec 0016 row 2, spec 0017 row 10: counted step-group titles, relative
// footer times, and what a turn line folds.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { build } from 'esbuild'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
// relative-clock.ts's hook needs React only when rendered; the formatters are tested here.
const react = { name: 'react', setup(b) {
  b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useEffect = () => {}; export const useState = v => [v, () => {}]', loader: 'js' }))
} }
const load = async (entry) => {
  const out = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, platform: 'node', nodePaths: [join(dshRoot, 'node_modules')], plugins: [react] })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
const chat = '.forks/dsh-client-ui-chat/src/client'
const { countedTitle, processTitle } = await load(`${chat}/chat/step-process.ts`)
const { en, zh } = await load(`${chat}/locale.ts`)
const { relativeClock, relativeClocks } = await load(`${chat}/chat/relative-clock.ts`)

const translator = dict => (key, params = {}) => dict[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]))
const summary = (...counts) => ({ counts: counts.map(([kind, count]) => ({ kind, count })), running: undefined, runningDetail: '' })

test('closed group titles count up to three categories, then the rest', () => {
  const t = translator(en)
  assert.equal(countedTitle(summary(['commands', 2]), t), 'Ran 2 commands')
  assert.equal(countedTitle(summary(['write', 1], ['edit', 1]), t), 'Wrote a file and edited a file')
  assert.equal(countedTitle(summary(['commands', 2], ['search', 1], ['readImage', 1]), t), 'Ran 2 commands, searched a pattern, and read an image')
  assert.equal(countedTitle(summary(['commands', 2], ['search', 1], ['write', 1], ['edit', 1], ['subagents', 1]), t),
    'Ran 2 commands, searched a pattern, wrote a file, and 2 more')
  assert.equal(countedTitle(summary(['context', 3], ['webSearch', 2]), t), 'Injected context and searched the web')
  assert.equal(countedTitle(summary(), t), 'Analysis completed')
})

test('other languages keep dsh\'s title', () => {
  const t = translator(zh)
  const s = summary(['commands', 2], ['write', 1], ['edit', 1], ['read', 4])
  assert.equal(countedTitle(s, t), processTitle(s, t))
  assert.doesNotMatch(countedTitle(s, t), /\d/)
})

test('footer times read as relative words, then a date', () => {
  const now = new Date(2026, 11, 21, 12, 0).getTime()
  assert.equal(relativeClock(now - 59_000, now), 'now')
  assert.equal(relativeClock(now + 5_000, now), 'now')
  assert.equal(relativeClock(now - 3 * 60_000, now), '3 min ago')
  assert.equal(relativeClock(now - 59 * 60_000, now), '59 min ago')
  assert.equal(relativeClock(now - 5 * 3_600_000, now), '5 h ago')
  const day = new Date(2026, 11, 19, 8, 0).getTime()
  assert.equal(relativeClock(day, now), 'Dec 19')
  assert.equal(relativeClock(new Date(2025, 11, 19, 8, 0).getTime(), now), 'Dec 19, 2025')
})

test('relative times, under replies and your messages, only in English', () => {
  assert.equal(relativeClocks(translator(en)), true)
  assert.equal(relativeClocks(translator(zh)), false)
})

// Spec 0017 row 10: with every reply kept, a Turn line folds only what comes before its first reply.
const { foldedByTurnLine } = await load(`${chat}/conversation-nodes/turn-process-presentation.ts`)

test('a turn line folds only the work before its first kept reply', () => {
  assert.equal(foldedByTurnLine(40, false, null), true)
  assert.equal(foldedByTurnLine(9, false, 10), true)
  assert.equal(foldedByTurnLine(10, true, 10), true)
  assert.equal(foldedByTurnLine(10, false, 10), false)
  assert.equal(foldedByTurnLine(11, true, 10), false)
  assert.equal(foldedByTurnLine(30, false, 10), false)
})

