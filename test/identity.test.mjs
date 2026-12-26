// What dsh's Plugins page reads (spec 0021 rows 1-3): dsh-app-boot's readPluginMeta resolves both files
// through the package's exports, and takes an icon of at most 256 KiB inside the package.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { COAL, COAL_SMALL } from '../src/client/brand-art.js'

const json = specifier => JSON.parse(readFileSync(fileURLToPath(import.meta.resolve(specifier)), 'utf8'))
const manifest = json('dsh-hookah-ui/package.json')

test('the exports give dsh a name and a description', () => {
  const { meta } = json('dsh-hookah-ui/locale/en.json')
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

// Spec 0042 row 29: what a phone or a desktop browser puts on its home screen.
test('the page as an app has the plugin\'s icon and name, whoever asks', async () => {
  const { homeScreen } = await import('../index.js')
  const routes = homeScreen(new URL('../home/', import.meta.url))
  // As a page asks: by the path alone, whatever comes after it.
  const ask = async (path) => {
    const { kind, auth, resource } = routes.find(route => route.path === path), got = resource()
    assert.deepEqual([kind, auth], ['exact', 'anonymous'])
    return { type: got.headers.get('content-type'), body: Buffer.from(await got.arrayBuffer()) }
  }
  assert.ok(manifest.files.includes('home/'))
  const app = JSON.parse((await ask('/manifest.webmanifest')).body)
  assert.deepEqual([app.name, app.short_name], ['Hookah Harness', 'Hookah'])
  const size = png => [png.readUInt32BE(16), png.readUInt32BE(20)].join('x')
  for (const { src, sizes } of [...app.icons, { src: 'apple-touch-icon.png', sizes: '180x180' }]) {
    const { type, body } = await ask(`/${src}`)
    assert.deepEqual([type, size(body)], ['image/png', sizes])
  }
  assert.deepEqual(homeScreen(new URL('../nowhere/', import.meta.url)), [], 'without the files dsh keeps its own')
})
