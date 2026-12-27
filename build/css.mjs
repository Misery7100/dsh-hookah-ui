// Rewrites a stylesheet so the browser can file its rules (spec 0022 row 2). It files a rule under a class,
// attribute or tag of the selector's last part, and tests a rule it cannot file on every element it restyles.
// ':is(a, b)' there cannot be filed, ':is(a)' can, so 'x :is(a, b)' becomes 'x :is(a), x :is(b)'.
import { transformSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

/** A stylesheet with the files it imports, each `@import './file.css';` on a line of its own, in their place. */
export function readCss(path) {
  const css = readFileSync(path, 'utf8').replace(/^@import '(\.\/[^']+)';.*\n/gm, (_, file) => readCss(join(dirname(path), file)))
  if (/^\s*@import/m.test(css)) throw new Error(`${path}: write an import as @import './file.css'; on a line of its own`)
  return css
}

/** Split at `sep` outside brackets, parentheses and strings. */
export function split(text, sep) {
  const parts = []
  let depth = 0, quote = '', part = ''
  for (const c of text) {
    if (quote) { if (c === quote) quote = '' }
    else if (c === '"' || c === "'") quote = c
    else if (c === '(' || c === '[') depth++
    else if (c === ')' || c === ']') depth--
    else if (depth === 0 && c === sep) { parts.push(part.trim()); part = ''; continue }
    part += c
  }
  return [...parts, part.trim()]
}

/** Where the last compound of a complex selector starts. */
function lastCompound(selector) {
  let depth = 0, quote = ''
  for (let i = selector.length - 1; i >= 0; i--) {
    const c = selector[i]
    if (quote) { if (c === quote) quote = '' }
    else if (c === '"' || c === "'") quote = c
    else if (c === ')' || c === ']') depth++
    else if (c === '(' || c === '[') depth--
    else if (depth === 0 && /[\s>+~]/.test(c)) return i + 1
  }
  return 0
}

/** The functional pseudo-classes of a compound: name, argument, and where they stand. */
function functions(compound) {
  const found = []
  for (const m of compound.matchAll(/:(is|where|not|has|nth-[\w-]+)\(/g)) {
    if (found.length && m.index < found.at(-1).end) continue
    let depth = 1, end = m.index + m[0].length
    while (depth) { if (compound[end] === '(') depth++; else if (compound[end] === ')') depth--; end++ }
    found.push({ name: m[1], arg: compound.slice(m.index + m[0].length, end - 1), start: m.index, end })
  }
  return found
}

/** Specificity as [ids, classes, tags] in one comparable number. */
export function specificity(selector) {
  let rest = selector, total = 0
  for (const f of functions(selector).reverse()) {
    rest = rest.slice(0, f.start) + rest.slice(f.end)
    if (f.name.startsWith('nth')) total += 1e3
    else if (f.name !== 'where') total += Math.max(...split(f.arg, ',').map(specificity))
  }
  const count = (re, weight) => { rest = rest.replace(re, () => { total += weight; return ' ' }) }
  count(/\[[^\]]*\]/g, 1e3)
  count(/::[\w-]+/g, 1)
  count(/#[\w-]+/g, 1e6)
  count(/[.:][\w-]+/g, 1e3)
  count(/(?<![\w-])[a-z][\w-]*/gi, 1)
  return total
}

/** What the browser files a selector under: 'class', 'attribute', 'tag', or null when it cannot. */
export function bucket(selector) {
  const compound = selector.slice(lastCompound(selector))
  let own = compound
  const inside = functions(compound)
  for (const f of [...inside].reverse()) own = own.slice(0, f.start) + own.slice(f.end)
  if (/[.#]/.test(own.replace(/\[[^\]]*\]/g, ''))) return 'class'
  if (own.includes('[')) return 'attribute'
  if (/^[a-z]/i.test(own)) return 'tag'
  const single = inside.find(f => (f.name === 'is' || f.name === 'where') && split(f.arg, ',').length === 1)
  return single === undefined ? null : bucket(single.arg)
}

/** One selector as the selectors that match the same elements with the same specificity, each one filed. */
export function file(selector) {
  if (bucket(selector) !== null) return [selector]
  const at = lastCompound(selector), compound = selector.slice(at)
  const list = functions(compound).find(f => (f.name === 'is' || f.name === 'where') && split(f.arg, ',').length > 1)
  if (list === undefined) return [selector]
  const options = split(list.arg, ',')
  const most = list.name === 'where' ? 0 : Math.max(...options.map(specificity))
  return options.flatMap(option => {
    const one = selector.slice(0, at) + compound.slice(0, list.start) + `:${list.name}(${option})` + compound.slice(list.end)
    // ':is(a, b)' counts as its most specific option; an equal ':not()' that never applies makes up the rest.
    const missing = list.name === 'where' ? 0 : most - specificity(option)
    if (missing === 0) return file(one)
    const pad = ':not(' + '#_'.repeat(Math.floor(missing / 1e6)) + '._'.repeat(Math.floor(missing % 1e6 / 1e3)) + ')'
    if (missing % 1e3 > 0 || missing >= 1e6 || missing < 0) return [selector]
    const pseudo = one.search(/::[\w-]+$/)
    return file(pseudo === -1 ? one + pad : one.slice(0, pseudo) + pad + one.slice(pseudo))
  })
}

/** The selectors of a stylesheet, as [selector list text, start, end, the at-rules around it], comments already gone. */
export function preludes(css) {
  const found = []
  let start = 0, quote = '', at = []
  for (let i = 0; i < css.length; i++) {
    const c = css[i]
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = '' }
    else if (c === '"' || c === "'") quote = c
    else if (c === '{') {
      const text = css.slice(start, i).trim()
      if (!text.startsWith('@') && !at.at(-1)?.startsWith('@keyframes')) found.push([text, start, i, at.filter(outer => outer.startsWith('@'))])
      at.push(text)
      start = i + 1
    } else if (c === '}') { at.pop(); start = i + 1 }
    else if (c === ';') start = i + 1
  }
  return found
}

/**
 * What answers a pointer, for a finger too (spec 0042 row 35). Where nothing hovers, iOS leaves :hover on what was tapped
 * until the next tap somewhere else. So a rule with :hover that is not already in a (hover: hover) block counts there
 * only, and where nothing hovers it answers the press itself, as :active.
 */
export function touchable(css) {
  let out = '', from = 0
  for (const [text, start, end, outer] of preludes(css)) {
    if (!text.includes(':hover') || outer.some(rule => rule.includes('hover:'))) continue
    const stop = css.indexOf('}', end) + 1, body = css.slice(end, stop)
    out += `${css.slice(from, start)}\n@media (hover: hover) { ${text} ${body} }\n@media (hover: none) { ${text.replaceAll(':hover', ':active')} ${body} }`
    from = stop
  }
  return out + css.slice(from)
}

/** The stylesheet with every rule filed where it can be, and minified. */
export function compile(source) {
  const css = touchable(transformSync(source, { loader: 'css', legalComments: 'none' }).code)
  let out = '', from = 0
  for (const [text, start, end] of preludes(css)) {
    out += css.slice(from, start) + '\n' + split(text, ',').flatMap(file).join(',\n') + ' '
    from = end
  }
  const { code, warnings } = transformSync(out + css.slice(from), { loader: 'css', minify: true, legalComments: 'none' })
  // A rule cut in the wrong place, such as one with a brace in a string, would take the rules after it along.
  if (warnings.length) throw new Error(`css.mjs: ${warnings.map(({ text, location }) => `${text} (${location?.lineText?.trim().slice(0, 120)})`).join('; ')}`)
  return code
}
