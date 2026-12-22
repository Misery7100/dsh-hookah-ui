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

test('the token blocks use four fills, two lines and three text levels per theme, and no other grey', () => {
  // Spec 0023 row 1. Light first: the blocks up to the dark one also hold dsh's ramp, whose 300 to 750 and 1000 steps colour text and controls.
  const css = readFileSync('src/client/styles.css', 'utf8')
  const start = css.indexOf('html[data-hookah-ui] body {'), dark = css.indexOf('html[data-hookah-ui] body[data-ds-dark-theme] {')
  const greys = block => [...new Set([...block.matchAll(/^ {2}(--[\w-]+): (#([0-9a-f]{2})\3\3);/gm)]
    .filter(([, name]) => !/bluish-([3-7]\d\d|1000)$|tooltip/.test(name)).map(([, , value]) => value))].sort()
  const ladder = {
    light: ['#1f1f1f', '#5f5f5f', '#737373', '#d9d9d9', '#e6e6e6', '#e8e8e8', '#f0f0f0', '#f7f7f7', '#ffffff'],
    dark: ['#181818', '#1f1f1f', '#262626', '#2a2a2a', '#303030', '#383838', '#868686', '#a0a0a0', '#e8e8e8'],
  }
  const light = greys(css.slice(start, dark).replace(/^ {2}--dsw-static[^;]+;/gm, ''))
  assert.deepEqual(light, ladder.light)
  assert.deepEqual(greys(css.slice(dark, css.indexOf('}', dark))).filter(value => !ladder.dark.includes(value)), ['#f7f7f7'], 'only the ramp step dsh uses as a light fill')
  const ramp = greys(css.slice(start, dark)).filter(value => ![...ladder.light, ...ladder.dark].includes(value))
  assert.deepEqual(ramp, [])
})
