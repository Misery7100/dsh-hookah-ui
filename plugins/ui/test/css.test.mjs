// The stylesheet stays cheap to match (spec 0022 rows 2-3), and css.mjs keeps what its rules match.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { transformSync } from 'esbuild'
import { bucket, compile, file, preludes, readCss, specificity, split, touchable } from '../../../build/css.mjs'

const own = ['plugins/ui/client/styles.css', 'plugins/ui/client/replies/reply.css', 'kit/kit.css', 'plugins/projects/client/page.css']
const selectors = own.flatMap(file => preludes(compile(readCss(file)))).flatMap(([text]) => split(text, ','))

test('the browser can file every rule under a class, attribute or tag', () => {
  // One it cannot file is tested on every element of the page, on every restyle.
  assert.deepEqual(selectors.filter(selector => bucket(selector) === null), [])
})

test(':has() stays rare and never looks at classes', () => {
  // ':has([class*=…])' restyles the page whenever any class anywhere changes: 43ms per mouse move in 0.2.0.
  const has = selectors.filter(selector => selector.includes(':has('))
  assert.deepEqual(has.filter(selector => /:has\([^)]*(\.|\[class)/.test(selector)), [])
  // Two of the 21 look inside an open dialog only (spec 0026 row 7), four inside a change request in a session row or its
  // hover card, whose checks dsh writes on a child (spec 0027 rows 2 and 6), and one on the account page, whose words
  // for a balance that loads have no mark (spec 0036 row 14). Three more ask the same about a request in the session
  // panel and under a folded parent (spec 0042 rows 26 and 27).
  assert.ok(has.length <= 21, `${has.length} selectors use :has(); put the state on an attribute instead`)
})

test('a stylesheet is read with its imports in place, and one written another way stops the build', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hookah-css-'))
  writeFileSync(join(dir, 'b.css'), 'b {}\n')
  writeFileSync(join(dir, 'a.css'), "/* a */\n@import './b.css'; /* b */\na {}\n")
  assert.equal(readCss(join(dir, 'a.css')), '/* a */\nb {}\na {}\n')
  writeFileSync(join(dir, 'a.css'), '@import "./b.css";\n')
  assert.throws(() => readCss(join(dir, 'a.css')), /write an import as/)
  const parts = readFileSync('plugins/ui/client/styles.css', 'utf8').match(/(?<=styles\/)[\w-]+\.css/g)
  assert.deepEqual([...parts].sort(), readdirSync('plugins/ui/client/styles').sort(), 'no file of the look is left out')
})

test('every scrollbar is dsh\'s: a rule for a thin or coloured one would bring the browser\'s own back', () => {
  // Chromium and Safari drop ::-webkit-scrollbar for an element that has either property (spec 0045 row 1).
  const copies = readdirSync('plugins/ui/.forks', { recursive: true, encoding: 'utf8' }).filter(path => /\/src\/.*\.css$/.test(path)).map(path => `plugins/ui/.forks/${path}`)
  assert.ok(copies.length > 20)
  for (const path of [...own, ...copies]) assert.doesNotMatch(readCss(path).replace(/\/\*[^]*?\*\//g, ''), /scrollbar-width:\s*thin|scrollbar-color:/, path)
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

test('every kind of surface, line and text has the value measured from the reference', () => {
  // Spec 0024 rows 1 and 5. A grey that is not listed here has no role: give it one, or use a listed role.
  const css = readCss('plugins/ui/client/styles.css')
  const block = selector => { const start = css.indexOf(`${selector} {`); return Object.fromEntries([...css.slice(start, css.indexOf('\n}', start)).matchAll(/^ {2}(--[\w-]+): ([^;]+);/gm)].map(([, name, value]) => [name, value])) }
  const light = block('html[data-hookah-ui] body'), dark = { ...light, ...block('html[data-hookah-ui] body[data-ds-dark-theme]') }
  const roles = {
    '--dsw-alias-bg-base': ['#ffffff', '#191919'], '--dsw-specific-sidebar-fill': ['#fafafa', '#1f1f1f'], '--dsw-specific-bubble': ['#f4f4f4', '#252525'],
    '--hui-hover': ['rgb(0 0 0 / 6%)', 'rgb(255 255 255 / 8%)'], '--hui-step': ['#000000 6%', '#ffffff 8%'], '--dsw-alias-button-primary-fill': ['#2b2b2b', '#e6e6e6'], '--dsw-alias-button-primary-hover': ['#000000', '#ffffff'], '--dsw-specific-input-major': ['#ffffff', '#303030'], '--hui-selected': ['#e2e2e2', '#404040'],
    '--hui-line-card': ['rgb(0 0 0 / 7%)', 'rgb(255 255 255 / 4.5%)'], '--dsw-alias-border-l1': ['rgb(0 0 0 / 7%)', 'rgb(255 255 255 / 5%)'],
    '--hui-line-bar': ['rgb(0 0 0 / 7%)', 'rgb(255 255 255 / 12%)'], '--hui-edge': ['#ebebeb', '#303030'], '--hui-ring': ['#e2e2e2', '#383838'],
    '--hui-field-ring': ['#dadada', '#404040'], '--hui-field-shade': ['rgb(0 0 0 / 5%)', 'transparent'],
    // Spec 0165 rows 1 to 3.
    '--hui-win-edge': ['#e2e2e2', '#2a2a2a'], '--hui-win-line': ['#e8e8e8', '#303030'], '--hui-win-nav': ['#fafafa', '#191919'], '--hui-fill': ['#f1f1f1', '#2d2d2d'], '--hui-win-lift': ['0 12px 32px rgb(0 0 0 / 14%)', '0 16px 48px rgb(0 0 0 / 32%)'],
    '--hui-rail': ['rgb(0 0 0 / 9%)', 'rgb(255 255 255 / 9%)'], '--hui-menu-line': ['rgb(0 0 0 / 12%)', 'rgb(255 255 255 / 14%)'],
    '--dsw-alias-markdown-code-block': ['#f7f7f7', '#1f1f1f'], '--dsw-menu-surface-fill': ['#ffffff', '#303030'], '--dsw-alias-toast-bg': ['#ffffff', '#303030'],
    '--hui-icode': ['rgb(0 0 0 / 6%)', 'rgb(255 255 255 / 7.5%)'], '--hui-selected-meta': ['#555555', '#adadad'], '--hui-tray': ['#e2e2e2', '#2b2b2b'], '--hui-tray-on': ['#ffffff', '#454545'],
    '--dsw-alias-label-primary': ['#141414', '#efefef'], '--dsw-alias-label-secondary': ['#5f5f5f', '#9c9c9c'], '--dsw-alias-label-tertiary': ['#737373', '#8e8e8e'],
  }
  for (const [name, values] of Object.entries(roles)) assert.deepEqual([light[name], dark[name]], values, name)
  const grey = value => /^#(..)\1\1$/.test(value)
  const own = block('html[data-hookah-ui] body[data-ds-dark-theme]')
  for (const [tokens, theme] of [[light, 0], [own, 1]]) {
    const known = Object.values(roles).map(pair => pair[theme])
    assert.deepEqual(Object.entries(tokens).filter(([name, value]) => grey(value) && !/^--dsw-static|tooltip-bg/.test(name) && !known.includes(value)), [])
  }
  // dsh's ramp feeds the roles it keeps: its fill steps are the same surfaces, and #363636 is a control on the composer.
  const step = n => light[`--dsw-static-neutral-bluish-${n}`]
  assert.deepEqual([50, 100, 150, 200, 800, 850, 875, 900, 950].map(step), ['#fafafa', '#f4f4f4', '#e6e6e6', '#e6e6e6', '#363636', '#2a2a2a', '#252525', '#1f1f1f', '#191919'])
  // Inline code shows on the page, in messages and in the composer: a solid grey for it once equalled the composer's (spec 0024 §3).
  for (const [theme, tokens] of [light, dark].entries()) {
    const [, ink, strength] = tokens['--hui-icode'].match(/^rgb\((\d+) .+ \/ ([\d.]+)%\)$/).map(Number)
    for (const under of ['--dsw-alias-bg-base', '--dsw-specific-bubble', '--dsw-specific-input-major']) {
      const fill = parseInt(roles[under][theme].slice(1, 3), 16)
      assert.ok(Math.abs(ink - fill) * strength / 100 >= 12, `inline code on ${under}`)
    }
  }
})

test('one layout for every width: only named parts wait for a wider window', () => {
  // Spec 0029 row 1. 768px: the settings window. 480px: the editor's live
  // Markdown (three places) and the question card's place in the transcript. A phone's own rules use (width < 480px).
  const own = readCss('plugins/ui/client/styles.css')
  const added = readdirSync('plugins/ui/patches').flatMap(name => readFileSync(`plugins/ui/patches/${name}`, 'utf8').split('\n').filter(line => line.startsWith('+'))).join('\n')
  const count = (text, width) => text.match(new RegExp(`\\(min-width: ${width}px\\)`, 'g'))?.length ?? 0
  assert.deepEqual([count(own, 768), count(added, 768)], [1, 0])
  assert.deepEqual([count(own, 480), count(added, 480)], [1, 4])
})

// Spec 0042 row 35: iOS leaves :hover on what was tapped until the next tap somewhere else.
test('nothing stays lit after a tap', () => {
  const two = touchable('a:hover, b { color: red } @media (hover: hover) { c:hover { color: blue } }')
  assert.match(two, /@media \(hover: hover\) \{ a:hover, b +\{ color: red \} \}\s*@media \(hover: none\) \{ a:active, b +\{ color: red \} \}/)
  assert.equal(two.match(/@media/g).length, 3, 'a rule that already asks is left as it is')
  const copies = readdirSync('plugins/ui/.forks').filter(pkg => pkg.startsWith('dsh-')).flatMap(pkg => readdirSync(`plugins/ui/.forks/${pkg}/src/client`, { recursive: true })
    .filter(file => file.endsWith('.css')).map(file => `plugins/ui/.forks/${pkg}/src/client/${file}`))
  assert.ok(copies.length > 20)
  const plain = file => transformSync(readFileSync(file, 'utf8'), { loader: 'css', legalComments: 'none' }).code
  const styles = [...own.map(file => [file, compile(readFileSync(file, 'utf8'))]), ...copies.map(file => [file, plain(file)])]
  // The same look with and without the pointer: nothing to see.
  const same = /huiHeroMeta/
  for (const [file, css] of styles) for (const [text, , , outer] of preludes(css))
    if (text.includes(':hover') && !same.test(text)) assert.ok(outer.some(rule => /hover: ?hover/.test(rule)), `${file}: ${text}`)
})

test('a sheet that opens turns each of its shadows into the same one', () => {
  const css = readCss('plugins/ui/client/styles.css').replace(/\/\*[\s\S]*?\*\//g, '')
  const kinds = list => split(list, ',').map(shadow => shadow.replace(/ \S+$/, ''))
  const [, still] = /box-shadow: (0 -1px 0 0 var\(--hui-ring\), 0 0 0 100vmax var\([^;]+);/.exec(css)
  const moving = [...css.matchAll(/@keyframes hookah-ui-sheet(?:-out)? \{[^}]*box-shadow: ([^}]+?) \}/g)]
  assert.equal(moving.length, 2)
  for (const [, list] of moving) assert.deepEqual(kinds(list), kinds(still))
})

// dsh takes the role off a right click's menu while it fades out: a rule that asks for it lets go too early.
test('a menu keeps its form until it is gone', () => {
  const rules = readCss('plugins/ui/client/styles.css').match(/[^{}]*\[data-menu-material\][^{}]*\[role='menu'\][^{}]*(?=\{)/g)
  assert.ok(rules.length > 0)
  for (const rule of rules) assert.match(rule, /:is\(\[role='menu'\], \[data-context-menu\]\)/)
})

test('a rule cut in the wrong place stops the build', () => {
  assert.throws(() => compile('a:hover::before { content: "}" } b { color: red }'), /css\.mjs/)
})

test('a phone keeps its account row, its hint and its presses', () => {
  const css = readCss('plugins/ui/client/styles.css'), touch = css.slice(css.lastIndexOf('@media (hover: none)'))
  assert.match(touch, /-webkit-tap-highlight-color: transparent/)
  assert.match(touch, /:is\(button, a\):active:not\(:disabled\) \{\s*opacity: 0\.6/)
  assert.match(css, /> div > div:last-child \{\s*padding-block: 8px var\(--hui-foot, 8px\)/)
  const field = readFileSync('plugins/ui/.forks/dsh-client-ui-conversation/src/client/skeleton/InputBar.module.css', 'utf8')
  assert.match(field, /\.huiCard \.placeholder \{\s*display: block;\s*inset: 2px 4px auto;\s*white-space: nowrap;/, 'Safari draws the ellipsis in a block only')
})

test('a script writes no name that is a token: Mr. Coal got a shadow for a height by it (0163)', () => {
  const tokens = new Set(readFileSync('plugins/ui/client/styles/tokens.css', 'utf8').match(/--hui-[\w-]+(?=:)/g))
  const written = readdirSync('plugins/ui/client').filter(name => /\.jsx?$/.test(name))
    .flatMap(name => [...readFileSync(`plugins/ui/client/${name}`, 'utf8').matchAll(/setProperty\('(--hui-[\w-]+)'/g)].map(([, own]) => `${name} ${own}`))
  assert.ok(written.length > 0)
  assert.deepEqual(written.filter(line => tokens.has(line.split(' ')[1])), [])
})
