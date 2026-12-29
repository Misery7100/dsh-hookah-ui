// What dsh's Plugins page reads (spec 0021 rows 1-3): dsh-app-boot's readPluginMeta resolves both files
// through the package's exports, and takes an icon of at most 256 KiB inside the package.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { COAL, COAL_SMALL } from '../plugins/ui/client/brand-art.js'

const json = specifier => JSON.parse(readFileSync(fileURLToPath(import.meta.resolve(specifier)), 'utf8'))
const manifest = json('hookah-harness/package.json')

test('the exports give dsh a name and a description', () => {
  const { meta } = json('hookah-harness/locale/en.json')
  assert.equal(meta.title, 'Hookah Harness')
  assert.equal(meta.description, manifest.description)
  assert.ok(manifest.files.includes('locale/'))
})

test('the icon is a packaged SVG that follows the theme', () => {
  const icon = new URL('../icon.svg', import.meta.url)
  assert.equal(manifest.icon, './icon.svg')
  assert.ok(manifest.files.includes('icon.svg'))
  assert.ok(statSync(icon).size < 256 * 1024)
  const drawn = readFileSync(icon, 'utf8')
  assert.match(drawn, /prefers-color-scheme:dark/)
  // Spec 0048 row 10: the tab and the sidebar show the same logo.
  for (const part of [COAL, COAL_SMALL]) assert.ok(drawn.includes(part))
})

// Spec 0021 rows 4 to 6: an image on GitHub runs no script and loads nothing, and a reader may ask for no motion.
test('the README has a banner for each theme that stands on its own', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  for (const theme of ['dark', 'light']) {
    assert.ok(readme.includes(`/main/.github/assets/banner-${theme}.svg`))
    const drawn = readFileSync(new URL(`../.github/assets/banner-${theme}.svg`, import.meta.url), 'utf8')
    assert.match(drawn, /viewBox="0 0 1280 320"/)
    assert.match(drawn, /@media \(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/)
    assert.doesNotMatch(drawn, /<text|<script|<image|<foreignObject|href=|src=|\son\w+=|@import|url\((?!#)/)
    // Whole: a file cut short, or with a group left open, shows as a broken image.
    assert.ok(drawn.trimEnd().endsWith('</svg>'))
    for (const tag of ['g', 'defs', 'mask', 'linearGradient', 'radialGradient']) assert.equal(drawn.match(new RegExp(`<${tag}[ >]`, 'g'))?.length, drawn.match(new RegExp(`</${tag}>`, 'g'))?.length, tag)
    // Every gradient, mask and clip it uses is in it, once.
    const ids = [...drawn.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
    assert.equal(new Set(ids).size, ids.length)
    for (const [, id] of drawn.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id)
  }
})

// Spec 0042 row 29: what a phone or a desktop browser puts on its home screen.
test('the page as an app has the plugin\'s icon and name, whoever asks', async () => {
  const { homeScreen } = await import('../plugins/ui/host/index.js')
  const routes = homeScreen(new URL('../plugins/ui/home/', import.meta.url))
  // As a page asks: by the path alone, whatever comes after it.
  const ask = async (path) => {
    const { kind, auth, resource } = routes.find(route => route.path === path.split('?')[0]), got = resource(new Request(`http://dsh.test${path}`))
    assert.deepEqual([kind, auth], ['exact', 'anonymous'])
    return { type: got.headers.get('content-type'), body: Buffer.from(await got.arrayBuffer()) }
  }
  assert.ok(manifest.files.includes('plugins/ui/home/'))
  const app = JSON.parse((await ask('/manifest.webmanifest')).body)
  assert.deepEqual([app.name, app.short_name], ['Hookah Harness', 'Hookah'])
  const size = png => [png.readUInt32BE(16), png.readUInt32BE(20)].join('x')
  for (const { src, sizes } of [...app.icons, { src: 'apple-touch-icon.png', sizes: '180x180' }]) {
    const { type, body } = await ask(`/${src}`)
    assert.deepEqual([type, size(body)], ['image/png', sizes])
  }
  const [plain, light, dark] = await Promise.all(['', '?light', '?dark'].map(async kind => (await ask(`/apple-touch-icon.png${kind}`)).body))
  assert.ok(plain.equals(light) && !plain.equals(dark) && size(dark) === '180x180', 'a phone in the dark gets the dark one')
  assert.deepEqual(homeScreen(new URL('../nowhere/', import.meta.url)), [], 'without the files dsh keeps its own')
})
