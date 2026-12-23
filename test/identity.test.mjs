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

test('the mark is one path: every shape turns the same way, so no overlap cuts a hole, and the hose ends at the mouthpiece', async () => {
  // Spec 0030 rows 1-2.
  const { HOSE, TIP, MOUTH, STEM } = await import('../src/client/brand-art.js')
  const turn = path => {
    const points = [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[LAZ]|$)/g)].map(m => [+m[1], +m[2]])
    return points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y }, 0)
  }
  const [right, left] = HOSE.split('Z').filter(Boolean).map(part => part + 'Z')
  assert.ok(STEM.startsWith('M10.15 7.1H11.85V12.9'), 'the stem turns clockwise')
  for (const part of [right, left, TIP]) assert.ok(turn(part) > 0, part.slice(0, 30))
  const top = Math.min(...[...TIP.matchAll(/-?[\d.]+ (-?[\d.]+)(?=[LAZ]|$)/g)].map(m => +m[1]))
  assert.ok(MOUTH[1] < top && MOUTH[1] > top - 1, 'the puff starts just above the mouthpiece')
})
