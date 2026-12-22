// The stylesheet stays cheap to match (spec 0022 rows 2-3), and css.mjs keeps what its rules match.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bucket, compile, file, preludes, specificity, split } from '../css.mjs'

const selectors = preludes(compile(readFileSync('src/client/styles.css', 'utf8'))).flatMap(([text]) => split(text, ','))

test('the browser can file every rule under a class, attribute or tag', () => {
  // One it cannot file is tested on every element of the page, on every restyle.
  assert.deepEqual(selectors.filter(selector => bucket(selector) === null), [])
})

test(':has() stays rare and never looks at classes', () => {
  // ':has([class*=…])' restyles the page whenever any class anywhere changes: 43ms per mouse move in 0.2.0.
  const has = selectors.filter(selector => selector.includes(':has('))
  assert.deepEqual(has.filter(selector => /:has\([^)]*(\.|\[class)/.test(selector)), [])
  assert.ok(has.length <= 12, `${has.length} selectors use :has(); put the state on an attribute instead`)
})

test('a list at the end of a selector becomes one rule per option, with the list\'s specificity', () => {
  assert.deepEqual(file('a :is(.b, .c)'), ['a :is(.b)', 'a :is(.c)'])
  assert.deepEqual(file('a :where(.b, .c d)'), ['a :where(.b)', 'a :where(.c d)'])
  assert.deepEqual(file('a [b]:is(.c, .d)'), ['a [b]:is(.c, .d)'], 'already filed under the attribute')
  assert.deepEqual(file('a > :nth-child(2)'), ['a > :nth-child(2)'], 'nothing to split')
  const padded = file('a :is(.b, .c .d):hover::after')
  assert.deepEqual(padded, ['a :is(.b):hover:not(._)::after', 'a :is(.c .d):hover::after'])
  assert.equal(specificity(padded[0]), specificity(padded[1]))
})

test('specificity counts ids, classes and tags, and lists by their strongest option', () => {
  assert.equal(specificity('html[a] #b .c:hover::before'), 1e6 + 3e3 + 2)
  assert.equal(specificity('a:not(.b, #c) :where(.d)'), 1e6 + 1)
  assert.equal(specificity(':nth-child(2):has(> [x] y)'), 2e3 + 1)
})
