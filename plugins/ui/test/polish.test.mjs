// Spec 0042: where the window goes when its session is archived (row 2), and that the stylesheet still finds what dsh draws (rows 1, 7, 8).
import { readCss } from '../../../build/css.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { execSync } from 'node:child_process'
import { join } from 'node:path'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')

// CommonJS: what is not in it is undefined, instead of an error.
const STUBS = `module.exports = { Service: class {}, createSnapshotStore: value => ({ getSnapshot: () => value, set: (next) => { value = next } }), defineStore: () => ({}) }`
const out = await build({
  entryPoints: ['plugins/ui/.forks/dsh-client-ui-workspace/src/client/navigation.ts'], bundle: true, format: 'esm', write: false,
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
  const css = readCss('plugins/ui/client/styles.css')
  const dsh = readFileSync(join(dshRoot, 'node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/client.js'), 'utf8')
  const kinds = [...new Set([...css.matchAll(/0 0 28 28"\]\[class\*="_icon"\]\[class\*="_(\w+)"\]/g)].map(([, kind]) => kind))]
  assert.deepEqual(kinds.sort(), ['code', 'excel', 'folder', 'html', 'image', 'markdown', 'other', 'pdf', 'ppt', 'video', 'word'])
  for (const name of [...kinds, 'icon', 'bannerWrap', 'heading', 'diffFence', 'linkIcon', 'fileLink']) assert.match(dsh, new RegExp(`_${name}\\b`), name)
  for (const text of ['0 0 28 28', '0 0 20 20', 'data-code-block-banner', 'data-code-block-content', 'data-code-wrap', 'aria-pressed']) assert.ok(dsh.includes(text), text)
})

// Rows 18 to 20.
test('the stylesheet names dsh\'s main button, its boxes and its corner shape', () => {
  const css = readCss('plugins/ui/client/styles.css')
  const file = path => readFileSync(join(dshRoot, 'node_modules/@deepseek-ai', path), 'utf8')
  const built = file('dsh-client-ui-primitives/lib/client.js')
  for (const [name, end = ''] of [['button'], ['primary', ' '], ['checkbox'], ['keys']]) { assert.ok(css.includes(`[class*="_${name}${end}"]`), name); assert.match(built, new RegExp(`_${name}\\b`), name) }
  assert.match(file('dsh-client-ui-primitives/src/client/Checkbox.tsx'), /<label className=\{clsx\(css\.checkbox/)
  assert.match(file('dsh-client-ui-settings-models/src/client/ModelsSection.module.css'), /^\.primaryButton \{/m)
  assert.match(css, /--dsw-corner-shape: round;/)
  assert.match(file('dsh-client-ui-theme/src/styles/corner-shape.css'), /:root \{\s*--dsw-corner-shape: [^}]+\}\s*\*,\s*\*::before,\s*\*::after \{\s*corner-shape: var\(--dsw-corner-shape\);/)
})

// Rows 21 and 22. A fill of another strength under the pointer is what made some controls darker and others lighter.
const bare = css => css.replace(/\/\*[\s\S]*?\*\//g, '')
const fills = text => [...bare(text).matchAll(/([^{};]*:hover[^{}]*)\{([^{}]*)\}/g)]
  // Not the arrows and marks drawn as pseudo-elements, nor dsh-context's chosen chips.
  .filter(([, selector]) => !/::(?:before|after)\s*$|\.lc-gran-on/.test(selector)).flatMap(([, , body]) => [...body.matchAll(/(?:^|[;\s])(?:background(?:-color|-image)?:\s*([^;]+)|opacity:\s*(0?\.\d+))/g)].map(([, fill, faint]) => fill?.trim() ?? `opacity ${faint}`))
const own = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('under the pointer everything of ours takes the same step', () => {
  const css = readCss('plugins/ui/client/styles.css')
  assert.deepEqual([...css.matchAll(/--hui-step: #(\w\w)\w+ (\d+)%;\s*--hui-hover: rgb\((\d+) \3 \3 \/ (\d+)%\);/g)].map(([, ink, step, tone, hover]) => [parseInt(ink, 16) === +tone, step === hover]), [[true, true], [true, true]])
  const known = /^(?:none|transparent)$|^var\(--(?:hui-hover|dsw-alias-interactive-bg-(?:hover|active))\b|^linear-gradient\(var\(--hui-hover\b|--hui-amber|--dsw-alias-(?:button-info-hover|button-primary-hover|interactive-bg-hover-danger|state-warn-primary)\b/
  // A reply's table shows a faint arrow on a column that is not sorted, and its chosen answer keeps its fill.
  assert.deepEqual([...fills(css), ...fills(own('client/replies/reply.css')).filter(value => value !== 'opacity .5' && value !== 'var(--hui-seg)')].filter(value => !known.test(value)), [])
  // The package copies too; there a floating button, a card and a mention have dsh's names for it, which our tokens set,
  // and the sidebar of dsh's Mac app has the glass of its window.
  const copy = /^var\(--(?:dsw-alias-(?:button-floating-hover|card-fill-hover|turn-trigger-bg-hover|state-business-tertiary|interactive-bg-hover-solid)|dsw-specific-sidebar-glass-(?:collapsed-)?hover|changes-hover|deliverable-hover)\b/
  for (const path of readdirSync('plugins/ui/.forks', { recursive: true }).filter(name => /\/src\/.*\.css$/.test(name))) assert.deepEqual(fills(readFileSync(`plugins/ui/.forks/${path}`, 'utf8')).filter(value => !known.test(value) && !copy.test(value)), [], path)
})

test('a control of dsh with a fill of its own keeps it under the pointer', () => {
  // dsh puts the bare step in place of the fill. Those our stylesheet leaves see-through at rest are right as they are.
  const clear = { 'agent-preset': ['card'], 'permission-presets': ['selector'], 'settings-general': ['selector'], locale: ['selector'], theme: ['themeCube'], shortcuts: ['button'], 'chat-import': ['rowAction'], subagent: ['clickarea'], forge: ['viewed'], 'office-frame-forwarding': ['headerCorner'] }
  const css = readCss('plugins/ui/client/styles.css'), root = join(dshRoot, 'node_modules/@deepseek-ai'), found = []
  for (const name of readdirSync(root).filter(name => !/timeline|stats|liveshare|inspector/.test(name) && existsSync(join(root, name, 'src')))) {
    for (const path of readdirSync(join(root, name, 'src'), { recursive: true }).filter(path => path.endsWith('.module.css'))) {
      const text = bare(readFileSync(join(root, name, 'src', path), 'utf8')), rest = new Set([...text.matchAll(/^\.([\w-]+) \{([^{}]*)\}/gm)].filter(([, , body]) => /(?:^|[;\s])background(?:-color)?:(?!\s*(?:none|transparent)\s*;)/.test(body)).map(([, one]) => one))
      for (const [, one] of text.matchAll(/\.([\w-]+):hover[^{},]*\{[^{}]*background(?:-color)?: var\(--dsw-alias-interactive-bg-hover\);/g)) if (rest.has(one)) found.push([name.replace(/^dsh-(?:experimental-)?(?:client-ui-|client-|deepseek-)?/, ''), one])
    }
  }
  assert.ok(found.length > 8, String(found.length))
  // The settings' own selects are `_select`, which `_selector` also has.
  assert.deepEqual(found.filter(([name, one]) => !clear[name]?.includes(one) && !css.includes(`[class*="_${one.replace(/or$/, '')}"]`) && !existsSync(`plugins/ui/.forks/dsh-client-ui-${name}`)).map(String), [])
  // What else is found by name.
  for (const [name, path] of [['iconButton', 'agent-preset/src/client/AgentPresetSection'], ['helpButton', 'primitives/src/client/settings-form/fields'], ['wizardClose', 'plugin-manager/src/client/PluginManagerPage'], ['pill', 'primitives/src/client/Pill'], ['save', 'primitives/src/client/settings-form/SettingsForm'], ['interactive', 'primitives/src/client/Pill'], ['workspaceButton'], ['rowIconSelected', 'directory-picker-browse/src/client/DirectoryBrowser'], ['arrowLeft', 'attachment/src/AttachmentRail'], ['arrowRight', 'attachment/src/AttachmentRail']]) { assert.ok(css.includes(`_${name}"]`), name); assert.match(readFileSync(join(root, path ? `dsh-client-ui-${path}.module.css` : 'dsh-deepseek-chat-import/src/client/ImportSessions.module.css'), 'utf8'), new RegExp(`^\\.${name} \\{`, 'm'), name) }
  assert.match(readFileSync(join(root, 'dsh-client-ui-sidebar-documentpreview/src/client/TextPreview.tsx'), 'utf8'), /data-textpreview-state="text"/)
})

test('the change requests of the session panel are found by dsh\'s names (rows 26 and 27)', () => {
  const css = readCss('plugins/ui/client/styles.css'), forge = join(dshRoot, 'node_modules/@deepseek-ai/dsh-experimental-client-ui-forge/src/client'), read = name => readFileSync(join(forge, name), 'utf8')
  const styles = read('Forge.module.css'), used = new Set([...css.slice(css.indexOf('[data-session-panel-section="change-requests"]'), css.indexOf('/* ---- Spec 0013')).matchAll(/\[class\*="_(\w+)"\]/g)].map(([, name]) => name))
  assert.ok(used.size > 9, String(used.size))
  for (const name of used) if (name !== 'actions') assert.match(styles, new RegExp(`\\.${name}\\b`), name)
  const source = ['ChangeRequestCard.tsx', 'ChangeRequestsSection.tsx', 'glyphs.tsx', 'SessionRowForge.tsx', 'mount.ts'].map(read).join('\n')
  for (const text of ['data-forge-change=', 'data-forge-panel=', 'data-forge-glyph=', 'data-forge-check=', 'data-forge-row-change=', 'data-forge-row-worktree=', 'data-row-part="icon"', "'change-requests'"]) assert.ok(source.includes(text), text)
  // Our line and menu (client/Request.jsx) stand in the slot dsh has in the card's status, and do what dsh's section does.
  assert.match(read('ChangeRequestCard.tsx'), /className=\{css\.status\}[^]*?css\.number[^]*?renderActions\?\.\(/)
  assert.match(read('ChangeRequestCard.tsx'), /data-forge-opens=\{viewChanges === undefined \? 'link' : 'changes'\}/)
  const face = /const sectionFace = [^]*?\n {2}\}/.exec(read('mount.ts'))[0], words = read('locales.ts')
  for (const name of ['hooks: { panel:', 'openLink,', 'copyText,', 'remove:', 'markReady:', 'merge:', 'autoMerge:']) assert.ok(face.includes(name), name)
  for (const key of ['number', 'actions', 'view', 'viewOn', 'viewChanges', 'copy', 'markReady', 'merge', 'mergeTitle', 'autoMerge', 'autoMergeTitle', 'autoMergeCancel', 'remove', 'review.approved', 'flag.conflicting', 'flag.changesRequested', 'flag.draft', 'ci.none', 'ci.running', 'ci.passed', 'ci.failed', 'ci.failedUnlisted', 'autoMergeOn', 'autoMergeOnTitle', 'autoMergeMethod', 'autoMergeBy',
    ...['conflict', 'changesRequested', 'reviewRequired', 'checksFailed', 'checksPending', 'other'].map(why => `blocked.${why}`), ...['squash', 'merge', 'rebase'].flatMap(way => [`mergeMethod.${way}`, `mergeNote.${way}`])]) assert.ok(words.includes(`'change.${key}'`), key)
})

test('the font is in the built stylesheet, before the system\'s', () => {
  const built = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
  assert.equal(built.match(/url\(\\?"?data:font\/woff2;base64,d09GMg/g)?.length, 1); assert.doesNotMatch(built, /\/fonts\/[\w-]+\.woff2/)
  assert.match(readCss('plugins/ui/client/styles.css'), /--dsh-font-family-text-default: 'Hookah Text', ui-sans-serif/)
})

// Spec 0042 row 34: an inherited property that comes and goes on something that holds the chat restyles all of it.
test('no tap on a phone restyles the whole page', () => {
  const layout = readFileSync(new URL('../forks/dsh-client-ui-layout/lib/client.js', import.meta.url), 'utf8')
  assert.match(layout, /\(hover: none\)"\)\.matches\?\{"aria-hidden":!0,onFocusCapture:/, 'the chat behind the drawer is not inert for a finger')
  const plain = readCss('plugins/ui/client/styles.css').replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = [...plain.matchAll(/([^{}]*\[data-hui-keyboard\][^{}]*)\{([^{}]*)\}/g)]
  assert.ok(rules.length > 0)
  for (const [, selector, body] of rules) assert.doesNotMatch(body, /(^|[;\s])--/, `a variable under the keyboard's mark: ${selector.trim()}`)
})

// Row 30: iOS reads the status bar's colour from an element of its own that is fixed, over 10px high and under the mask.
test('the strip at the top of a phone is what iOS looks for', () => {
  const [, strip] = /\.topEdge \{([^}]*)\}/.exec(readFileSync(new URL('../patches/dsh-client-ui-layout.patch', import.meta.url), 'utf8').replace(/^\+/gm, ''))
  for (const line of ['position: fixed;', 'z-index: 21;', 'height: 12px;', 'pointer-events: none;']) assert.ok(strip.includes(line), line)
})

// Row 36: dsh has New Session above what scrolls, so the other rows went under it.
test('New Session is the first row of what scrolls in the open sidebar', () => {
  const built = readFileSync(new URL('../forks/dsh-client-ui-sidebar/lib/client.js', import.meta.url), 'utf8')
  assert.match(built, /"data-sidebar-scrollport":\w+\?"":void 0,children:\[\w+,/, 'open and as a rail')
  assert.equal(built.match(/newSessionRow,children/g)?.length, 1)
  const css = readCss('plugins/ui/client/styles.css')
  assert.doesNotMatch(css, /\[data-window-drag\] \+ div/, 'below the header stands the scrolling part now')
  for (const sheet of [css, readFileSync(new URL('../.forks/dsh-client-ui-sidebar/src/client/SidebarRoot.module.css', import.meta.url), 'utf8')]) assert.match(sheet, /grid-template-rows: max-content max-content 2px/, 'its track is as high as the row')
  assert.match(css, /not \(container-type: scroll-state\)[\s\S]{0,600}hookah-ui-list-waits/, 'Safari moves the upper rows first too')
})
