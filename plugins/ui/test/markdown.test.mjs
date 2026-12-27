// Spec 0001 P10 and spec 0012: the live-Markdown parser of the conversation copy's composer.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-conversation/src/client/input/editor/markdown-parse.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { lineKinds, leadLength, inlineRuns, fenceInfo, layoutLines, nextListMarker } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

test('line kinds, with an unclosed fence shading the rest', () => {
  assert.deepEqual(
    lineKinds(['# Plan', '## Fix', '- item', '1. step', '> keep', 'text', '```js', '**not bold**', '```', 'after', '```', 'open']),
    ['h1', 'h2', 'li', 'li', 'quote', 'p', 'fence', 'code', 'fence', 'p', 'fence', 'code'])
  assert.equal(leadLength('h2', '## Fix'), 3)
  assert.equal(leadLength('li', '- item'), 2)
  assert.equal(leadLength('p', 'text'), 0)
})

test('inline runs keep the text and dim the markers', () => {
  const runs = inlineRuns('Fix **login** in `auth.ts`, _soon_ and a*b')
  assert.equal(runs.map(r => r.text).join(''), 'Fix **login** in `auth.ts`, _soon_ and a*b')
  assert.deepEqual(runs.map(r => [r.text, r.flags]), [
    ['Fix ', ''], ['**', 'm'], ['login', 'b'], ['**', 'm'], [' in ', ''],
    ['`', 'cm'], ['auth.ts', 'c'], ['`', 'cm'], [', ', ''], ['_', 'm'], ['soon', 'i'], ['_', 'm'], [' and a*b', ''],
  ])
  assert.deepEqual(inlineRuns('**a *b* c**').map(r => r.flags), ['m', 'b', 'bm', 'bi', 'bm', 'b', 'm'])
  assert.deepEqual(inlineRuns('snake_case_name'), [{ text: 'snake_case_name', flags: '' }])
})

test('spec 0012: a heading needs only its space, and a last opening fence is plain text', () => {
  assert.deepEqual(lineKinds(['## ', '#tag', '- ']), ['h2', 'p', 'li'])
  assert.equal(leadLength('h2', '## '), 3)
  // Owner 2026-12-21: '> ' starts a quote; '>' and '>text' stay text, so a line can begin with '>'.
  assert.deepEqual(lineKinds(['>', '>quote', '> ', '> quote', '  > quote']), ['p', 'p', 'quote', 'quote', 'quote'])
  assert.equal(leadLength('quote', '> quote'), 2)
  assert.deepEqual(lineKinds(['Run this:', '```js']), ['p', 'p'])
  assert.deepEqual(lineKinds(['```js', '']), ['fence', 'code'])
  assert.deepEqual(lineKinds(['```js', 'x', '```']), ['fence', 'code', 'fence'])
})

test('spec 0012: fence parts and the draft layout', () => {
  assert.deepEqual(fenceInfo('```js extra'), { fence: '```', lang: 'js' })
  assert.deepEqual(fenceInfo('  ~~~~'), { fence: '  ~~~~', lang: '' })
  assert.equal(fenceInfo('text'), null)
  assert.deepEqual(layoutLines(['- a', '2. b', '```Python', 'x = 1', '```', '```', 'y']), [
    { kind: 'li', lead: 2, bullet: true },
    { kind: 'li', lead: 3, bullet: false },
    { kind: 'fence', lead: 3, fence: 'open', lang: 'python', block: 0 },
    { kind: 'code', lead: 0, lang: 'python', block: 0 },
    { kind: 'fence', lead: 3, fence: 'close', lang: 'python', block: 0 },
    { kind: 'fence', lead: 3, fence: 'open', lang: '', block: 1 },
    { kind: 'code', lead: 0, lang: '', block: 1 },
  ])
})

test('spec 0012: each marker pair carries one group id', () => {
  assert.deepEqual(inlineRuns('**a *b* c**').map(r => r.group), [0, undefined, 1, undefined, 1, undefined, 0])
  assert.deepEqual(inlineRuns('`x` and **y**').filter(r => r.group !== undefined).map(r => [r.text, r.group]), [['`', 0], ['`', 0], ['**', 1], ['**', 1]])
  // Two adjacent closing markers of different pairs stay separate runs.
  assert.deepEqual(inlineRuns('_a **b**_').map(r => [r.text, r.group]), [['_', 0], ['a ', undefined], ['**', 1], ['b', undefined], ['**', 1], ['_', 0]])
})

test('spec 0012 review: only a matching bare fence closes a block; nested lists and a lone fence stay plain', () => {
  assert.deepEqual(lineKinds(['~~~', '```', '~~~']), ['fence', 'code', 'fence'])
  assert.deepEqual(lineKinds(['````md', '```js', '```', '````']), ['fence', 'code', 'code', 'fence'])
  assert.deepEqual(lineKinds(['```', '```js', 'x']), ['fence', 'code', 'code'])
  assert.deepEqual(layoutLines(['  - sub', 'Run:', '```*x*']).map(l => [l.kind, l.lead, l.plain]), [['p', 0, undefined], ['p', 0, undefined], ['p', 0, true]])
})

test('spec 0012 row 15: the marker a continued list line starts with', () => {
  assert.equal(nextListMarker('- item'), '- ')
  assert.equal(nextListMarker('*   item'), '* ')
  assert.equal(nextListMarker('2. step'), '3. ')
  assert.equal(nextListMarker('9) step'), '10) ')
  assert.equal(nextListMarker('  - nested'), null)
  assert.equal(nextListMarker('text'), null)
})
