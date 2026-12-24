// Spec 0042: where the window goes when its session is archived (row 2), and that the stylesheet still finds what dsh draws (rows 1, 7, 8).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { execSync } from 'node:child_process'
import { join } from 'node:path'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')

// CommonJS: what is not in it is undefined, instead of an error.
const STUBS = `module.exports = { Service: class {}, createSnapshotStore: value => ({ getSnapshot: () => value, set: (next) => { value = next } }), defineStore: () => ({}) }`
const out = await build({
  entryPoints: ['.forks/dsh-client-ui-workspace/src/client/navigation.ts'], bundle: true, format: 'esm', write: false,
  plugins: [{ name: 'dsh', setup(b) { b.onResolve({ filter: /^@deepseek-ai\// }, () => ({ path: 'dsh', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: STUBS })) } }],
})
const { UiWorkspaceService } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

/** The service with an archived session 'old' open; `create` makes the workspace's blank one. */
const at = ({ workspaces = [{ workspaceId: 'w', sessionIds: ['old', 'x'] }], create = async () => 'blank' } = {}) => {
  const went = [], it = Object.assign(Object.create(UiWorkspaceService.prototype), {
    lifetime: new AbortController(), mainReference: { sessionId: 'old' }, made: 0,
    archived: ['old'],
    workspaces: { list: { getSnapshot: () => ({ items: workspaces, archivedSessionIds: it.archived }) }, archiveSession: async () => {} },
    connectBlank: (id) => { it.made++; return create(id) },
    replaceMain: (id, signal, panel) => { it.mainReference = { sessionId: id }; went.push(`${id}, panel ${panel}`) },
    clearMain: () => { it.mainReference = undefined; went.push('start screen') },
  })
  return { it, went, settle: () => new Promise(done => setTimeout(done, 5)) }
}

test('an archived session leaves the window in its workspace', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const one = at()
  // dsh looks at every change of its lists, and there are several before the new session is there.
  for (let i = 0; i < 3; i++) assert.equal(one.it.clearArchivedCurrent(), true)
  await one.settle(); assert.deepEqual([one.went, one.it.made], [['blank, panel preserve'], 1])
  assert.equal(one.it.clearArchivedCurrent(), false, 'and is done')
  const here = at(); await here.it.archiveSession('old'); await here.settle(); assert.deepEqual(here.went, ['blank, panel preserve'], 'archived in this window')
  const other = at(); await other.it.archiveSession('x'); await other.settle(); assert.deepEqual(other.went, [], 'another one than the open')

  const gone = at({ workspaces: [] }); gone.it.clearArchivedCurrent(); assert.deepEqual([gone.went, gone.it.made], [['start screen'], 0], 'its workspace was deleted')
  const refused = at({ create: async () => { throw new Error('no') } }); refused.it.clearArchivedCurrent(); await refused.settle(); assert.deepEqual(refused.went, ['start screen'])
  // Somebody opened another session while the new one was being made.
  const moved = at(); moved.it.clearArchivedCurrent(); moved.it.mainReference = { sessionId: 'x' }; await moved.settle(); assert.deepEqual([moved.went, moved.it.mainReference.sessionId], [[], 'x'])
  const back = at(); back.it.clearArchivedCurrent(); back.it.archived = []; await back.settle(); assert.deepEqual([back.went, back.it.mainReference.sessionId], [[], 'old'], 'brought back meanwhile')
  const closed = at(); closed.it.clearArchivedCurrent(); closed.it.lifetime.abort(); await closed.settle(); assert.deepEqual(closed.went, [])
})

test('the stylesheet names what dsh draws its files and code with', () => {
  const css = readFileSync(new URL('../src/client/styles.css', import.meta.url), 'utf8')
  const dsh = readFileSync(join(dshRoot, 'node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/client.js'), 'utf8')
  const kinds = [...new Set([...css.matchAll(/0 0 28 28"\]\[class\*="_icon"\]\[class\*="_(\w+)"\]/g)].map(([, kind]) => kind))]
  assert.deepEqual(kinds.sort(), ['code', 'excel', 'folder', 'html', 'image', 'markdown', 'other', 'pdf', 'ppt', 'video', 'word'])
  for (const name of [...kinds, 'icon', 'bannerWrap', 'heading', 'diffFence', 'linkIcon', 'fileLink']) assert.match(dsh, new RegExp(`_${name}\\b`), name)
  for (const text of ['0 0 28 28', '0 0 20 20', 'data-code-block-banner', 'data-code-block-content', 'data-code-wrap', 'aria-pressed']) assert.ok(dsh.includes(text), text)
})

// Rows 18 to 20.
test('the stylesheet names dsh\'s main button, its boxes and its corner shape', () => {
  const css = readFileSync(new URL('../src/client/styles.css', import.meta.url), 'utf8')
  const file = path => readFileSync(join(dshRoot, 'node_modules/@deepseek-ai', path), 'utf8')
  const built = file('dsh-client-ui-primitives/lib/client.js')
  for (const [name, end = ''] of [['button'], ['primary', ' '], ['checkbox']]) { assert.ok(css.includes(`[class*="_${name}${end}"]`), name); assert.match(built, new RegExp(`_${name}\\b`), name) }
  assert.match(file('dsh-client-ui-primitives/src/client/Checkbox.tsx'), /<label className=\{clsx\(css\.checkbox/)
  assert.match(file('dsh-client-ui-settings-models/src/client/ModelsSection.module.css'), /^\.primaryButton \{/m)
  assert.match(css, /--dsw-corner-shape: round;/)
  assert.match(file('dsh-client-ui-theme/src/styles/corner-shape.css'), /:root \{\s*--dsw-corner-shape: [^}]+\}\s*\*,\s*\*::before,\s*\*::after \{\s*corner-shape: var\(--dsw-corner-shape\);/)
})

test('the font is in the built stylesheet, before the system\'s', () => {
  const built = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
  assert.equal(built.match(/url\(\\?"?data:font\/woff2;base64,d09GMg/g)?.length, 1); assert.doesNotMatch(built, /\/fonts\/[\w-]+\.woff2/)
  assert.match(readFileSync(new URL('../src/client/styles.css', import.meta.url), 'utf8'), /--dsh-font-family-text-default: 'Hookah Text', ui-sans-serif/)
})
