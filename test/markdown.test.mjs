// Spec 0001 P10: the live-Markdown parser of the conversation copy's composer.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({
  entryPoints: ['.forks/dsh-client-ui-conversation/src/client/input/editor/markdown-parse.ts'],
  bundle: true, format: 'esm', write: false, platform: 'node',
})
const { lineKinds, leadLength, inlineRuns } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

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
