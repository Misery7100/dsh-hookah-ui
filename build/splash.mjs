// Builds the page's first frame (spec 0036 row 11) into rows for dsh's index page: a style, the parts, and the script
// that places them. The server half (host/index.js) hands them over.
import { buildSync, transformSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import { readCss } from './css.mjs'
import { BADGE_LETTERS, BADGE_RECT, BADGE_SHIFT, COAL, COAL_BOX, LETTERS } from '../plugins/ui/client/brand-art.js'

/** A token's light and dark value in styles.css; dark falls back to light, as in the stylesheet. */
export function tokenOf(styles, name) {
  const block = head => { const at = styles.indexOf(`\n${head} {`); return styles.slice(at, styles.indexOf('\n}', at)) }
  const value = text => new RegExp(`\\n\\s*${name}:\\s*([^;]+);`).exec(text)?.[1]
  const light = value(block('html[data-hookah-ui] body')), dark = value(block('html[data-hookah-ui] body[data-ds-dark-theme]')) ?? light
  if (light === undefined || /var\(/.test(light + dark)) throw new Error(`splash.mjs: ${name} needs a plain light and dark value in plugins/ui/client/styles/tokens.css`)
  return { light, dark }
}

const at = ({ x, y, width, height, rx }) => `x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}"`
const HTML = `<div id="hookah-ui-splash" aria-hidden="true"><i data-part="side"></i><i data-part="input"></i>`
  + `<i data-part="mark"><svg width="24" height="24" viewBox="${COAL_BOX}" fill="currentColor"><path d="${COAL}"/></svg>`
  + `<svg data-part="name" width="132" height="24" viewBox="26 0 132 24" fill="currentColor"><path d="${LETTERS}"/><g transform="translate(${BADGE_SHIFT} 0)"><rect ${at(BADGE_RECT)}/><path data-letters d="${BADGE_LETTERS.join('')}"/></g></svg></i>`
  + `<p data-part="words">Loading plugins…</p></div>`

export function splashRows() {
  const styles = readCss('plugins/ui/client/styles.css')
  const css = readFileSync('plugins/ui/splash/page.css', 'utf8').replace(/light-dark\((--[\w-]+)\)/g, (_, name) => { const { light, dark } = tokenOf(styles, name); return `light-dark(${light}, ${dark})` })
  const js = buildSync({ entryPoints: ['plugins/ui/splash/page.js'], bundle: true, format: 'iife', minify: true, target: 'es2022', write: false }).outputFiles[0].text.trim()
  return [
    { kind: 'style', text: transformSync(css, { loader: 'css', minify: true }).code.trim() },
    { kind: 'html', placement: 'body', html: HTML },
    { kind: 'script', placement: 'body', text: js },
  ]
}
