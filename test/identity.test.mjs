// What dsh's Plugins page reads (spec 0021 rows 1-3): dsh-app-boot's readPluginMeta resolves both files
// through the package's exports, and takes an icon of at most 256 KiB inside the package.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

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
  assert.match(readFileSync(icon, 'utf8'), /prefers-color-scheme:dark/)
})
