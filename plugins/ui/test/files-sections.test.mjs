// Spec 0039: the rows of Outputs and Sources, what they say and where a press on them goes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// The components run once, without a browser: hooks give their first value, elements become plain objects.
const stubs = {
  react: `export const useState = v => [globalThis.huiAll && v === false ? true : v, x => { globalThis.huiSet = x }], useRef = current => ({ current }), useCallback = f => f, useEffect = f => { f() }, createElement = (type, props) => typeof type === 'function' ? type(props) : { type, props }`,
  'react/jsx-runtime': `export const Fragment = 'fragment', jsx = (type, props) => typeof type === 'function' ? type(props) : { type, props }, jsxs = jsx`,
  '@deepseek-ai/dsh-client-ui-primitives/client': `module.exports = Object.create(new Proxy({}, { get: (_, name) => typeof name !== 'string' ? undefined : name === 'useHoverMarquee' ? () => ({}) : props => ({ type: name, props }) }))`,
  '@deepseek-ai/dsh-util-workspace-path': `export const sessionFileAddress = (id, path) => 'file:' + id + ':' + path`,
}
const plugin = { name: 'stubs', setup(b) {
  b.onResolve({ filter: /^(react(\/jsx-runtime)?|@deepseek-ai\/.*)$/ }, ({ path }) => ({ path, namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: stubs[path] ?? '' }))
} }
const F = './.forks/dsh-client-ui-session-panel/src/client'
const out = await build({ bundle: true, format: 'esm', write: false, outdir: 'out', jsx: 'automatic', plugins: [plugin], stdin: { resolveDir: 'plugins/ui', loader: 'ts', contents: `
  export { OutputsSection, SourcesSection } from '${F}/FilesSections.tsx'
  export * as words from '${F}/locales.ts'` } })
const { OutputsSection, SourcesSection, words } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles.find(file => file.path.endsWith('.js')).text).toString('base64')}`)

const t = (key, values = {}) => Object.entries(values).reduce((text, [name, value]) => text.replace(`{${name}}`, value), words.en[key])
const walk = node => Array.isArray(node) ? node.flatMap(walk) : node === null || typeof node !== 'object' ? [node] : [node, ...walk(node.props.children)]
const say = node => walk(node).filter(x => typeof x === 'string' || typeof x === 'number').join('')
const went = []
globalThis.document = { dispatchEvent: ({ detail }) => went.push(detail.url ?? `turn at ${detail.seq}`) }
globalThis.CustomEvent = class { constructor(_, { detail }) { this.detail = detail } }

const show = (Section, list, over = {}) => {
  const tree = Section({
    sessionId: 's', t, useProjection: () => ({ outputs: [], files: [], servers: [], pages: [], ...list }), useTabTypes: () => {}, useListedPages: () => new Map([['art_1', { title: '', kind: 'design' }], ['art_2', { title: 'Renamed there', kind: 'somebody/else' }]]), readPages: () => {}, opens: () => true, showsPages: () => true, openPage: (_, page) => went.push(`page ${page.id}`),
    openAddress: address => went.push(address), canShow: path => /\.(md|csv|docx)$/.test(path), imageUrl: async () => 'blob:x', dismissOverlay: () => went.push('closed'),
    useContextMenu: () => ({ getTriggerProps: target => ({ 'data-menu': target?.kind }) }),
    renderFactorySlot: (name, props) => name === 'conversation.session.panel.fold' ? { type: 'fold', props: { ...props, children: props.label } } : { type: 'more', props: {} }, ...over,
  })
  const rows = walk(tree).filter(x => x !== null && typeof x === 'object' && (x.type === 'fold' || (x.type === 'div' && 'data-session-panel-row' in x.props)))
  return { tree, says: rows.map(say), press: async (start) => {
    went.length = 0
    walk(rows.find(row => say(row).startsWith(start))).find(x => x?.type === 'button').props.onClick?.()
    await new Promise(resolve => setImmediate(resolve))
    return [...went]
  }, hint: start => walk(rows.find(row => say(row).startsWith(start))).find(x => x?.type === 'Tooltip').props }
}
const file = (name, over) => ({ id: name, name, bytes: 4_200_000, path: `/store/${name}`, seq: 7, ...over })

test('nothing to list, no section', () => {
  assert.equal(show(OutputsSection, {}).tree, null)
  assert.equal(show(SourcesSection, {}).tree, null)
  assert.equal(show(SourcesSection, {}, { useProjection: () => undefined }).tree, null, 'the server half is not there')
})

test('outputs, the newest first: a file opens on the right, an artifact in its own tab', async () => {
  const list = { outputs: [{ path: '/w/out/matches.csv', description: '231 rows', seq: 3 }, { path: '/w/all.zip', seq: 4 }, { artifact: { id: 'art_1', scope: 'workspace', workspaceId: 'a b' }, title: 'Overview', seq: 5 }] }
  const rows = show(OutputsSection, list)
  assert.deepEqual(rows.says, ['Overview Artifact', 'all.zip', 'matches.csv'], 'Artifact Studio does not say which kind')
  assert.equal(rows.hint('matches').label, '231 rows\n/w/out/matches.csv')
  assert.deepEqual(await rows.press('matches'), ['file:s:/w/out/matches.csv', 'closed'])
  assert.deepEqual(await rows.press('all.zip'), ['turn at 4', 'closed'], 'no viewer: to its message')
  assert.deepEqual(await rows.press('Overview'), ['dsh-resource://artifact/workspace/a%20b/art_1', 'closed'])
  assert.deepEqual(show(OutputsSection, list, { opens: () => false }).says, ['all.zip', 'matches.csv'], 'nobody opens artifacts: no rows for them')
  assert.equal(show(OutputsSection, { outputs: list.outputs.slice(2) }, { opens: () => false }).tree, null)
})

test('an artifact of Open Artifacts is a row while there is a tab for it', async () => {
  const page = (id, title) => ({ page: { id, url: `http://127.0.0.1:4800/a/${id}` }, title, seq: 1 })
  const list = { outputs: [page('art_3', 'Deleted there'), page('art_2', 'As it was made'), page('art_1', 'Coffee landing')] }
  const rows = show(OutputsSection, list)
  assert.deepEqual(rows.says, ['Coffee landing Design', 'Renamed there Artifact'], 'its kind, where it is one of its own')
  assert.deepEqual(await rows.press('Coffee'), ['page art_1', 'closed'])
  assert.equal(show(OutputsSection, list, { useListedPages: () => undefined }).says.length, 3, 'its list says nothing: all that the log has')
  assert.equal(show(OutputsSection, list, { showsPages: () => false }).tree, null)
})

test('sources: files, connectors and web pages, each with its own press', async () => {
  const rows = show(SourcesSection, {
    files: [file('letters.zip'), file('photo.heic'), file('plan.docx'), file('gone.md', { path: undefined }), { id: 'p', bytes: 9, image: {}, seq: 8 }],
    servers: [{ name: 'my_wiki', calls: 1, tools: ['find', 'files_read_ab12cd34ef56'] }, { name: 'github', calls: 12, tools: ['get_file'] }],
    pages: [{ url: 'https://a.example/' }],
  })
  assert.deepEqual(rows.says, ['Picture', 'gone.md', 'plan.docx', 'photo.heic', 'letters.zip', 'GitHub 12 calls', 'My wiki 1 call', '1 web page'])
  assert.deepEqual(await rows.press('letters'), ['turn at 7', 'closed'])
  assert.deepEqual(await rows.press('photo'), ['turn at 7', 'closed'])
  assert.deepEqual(await rows.press('plan'), ['file:s:/store/plan.docx', 'closed'])
  assert.deepEqual(await rows.press('gone'), ['turn at 7', 'closed'], 'not saved here')
  assert.deepEqual(await rows.press('Picture'), [], 'the viewer opens over the panel')
  assert.deepEqual(globalThis.huiSet, { src: 'blob:x', alt: 'Picture' })
  assert.deepEqual(await rows.press('GitHub'), [])
  assert.deepEqual([rows.hint('My wiki').label, rows.hint('My wiki').openOnClick, rows.hint('letters').openOnClick], ['find\nfiles read', true, false], 'a press shows what a connector did')
  assert.equal(rows.hint('letters').label, 'letters.zip\n4.2 MB')
})

test('five rows, then the fold control once it holds back two', () => {
  const files = n => ({ files: Array.from({ length: n }, (_, i) => file(`f${i}.md`)) })
  assert.equal(show(SourcesSection, files(6)).says.length, 6)
  assert.deepEqual(show(SourcesSection, files(9)).says, ['f8.md', 'f7.md', 'f6.md', 'f5.md', 'f4.md', 'Show 4 more'])
  globalThis.huiAll = true
  const all = show(SourcesSection, { ...files(9), pages: [{ url: 'https://www.a.example/x?q=1' }, { url: 'https://b.example/' }] })
  globalThis.huiAll = false
  assert.deepEqual(all.says.slice(8), ['f0.md', 'Show less', '2 web pages', 'b.example', 'a.example /x?q=1'])
})

test('every language has every word', () => {
  for (const lang of ['zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']) assert.deepEqual(Object.keys(words.en).filter(key => !words[lang][key]), [], lang)
})
