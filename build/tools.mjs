// What the build of every plugin uses: the installed dsh, the check mode, and how a file is written.
import { transformSync } from 'esbuild'
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { compile, readCss } from './css.mjs'

/** `--check` writes nothing and names what is out of date. */
export const check = process.argv.includes('--check')
export const stale = []

export const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')

// A third less to send, parse and keep (spec 0036 row 8). The finished bundle, not esbuild's own minify: that would also
// shorten the CSS modules' class names, whose endings styles.css goes by.
export const minify = (code, loader) => transformSync(code, { loader, minify: true, target: loader === 'js' ? 'es2022' : undefined, legalComments: 'inline' }).code

export const fail = message => { console.error(message); process.exit(1) }

/** Write a built file, or with `--check` note that it is out of date. */
export function put(file, text) {
  if (!check) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text) }
  else if (!existsSync(file) || readFileSync(file, 'utf8') !== text) stale.push(file)
}

/** The fonts a stylesheet names, put into it: it is there before the first text is drawn, and so are they. */
const withFonts = (css, dir) => css.replace(/url\("?(\.\/fonts\/[\w-]+\.woff2)"?\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(join(dir, file), 'base64')})`)

/** esbuild: a stylesheet as text, its rules filed (css.mjs) and its fonts inside. */
export const css = {
  name: 'css',
  setup(b) { b.onLoad({ filter: /\.css$/ }, ({ path }) => ({ contents: withFonts(compile(readCss(path)), dirname(path)), loader: 'text' })) },
}

const OPEN = JSON.parse(readFileSync('plugins/ui/client/icons-open.json', 'utf8'))
/**
 * The drawing of an icon by Lucide's name: our own with air between its parts (spec 0001 row 66), else Lucide's.
 * @param {string} name - its name in lucide-static.
 * @returns {string} what stands inside the svg.
 */
export function iconOf(name) {
  const file = `node_modules/lucide-static/icons/${name}.svg`
  if (!existsSync(file)) return fail(`"${name}" is not a Lucide icon (${file})`)
  const svg = readFileSync(file, 'utf8')
  return OPEN[name] ?? svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')).replace(/\n\s*/g, '')
}
for (const name of Object.keys(OPEN)) iconOf(name)
