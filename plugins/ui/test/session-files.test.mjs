// Spec 0039: what a session delivered and worked from, folded from its log.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { build } from 'esbuild'
import { sessionFiles } from '../host/session-files.js'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
const { z } = createRequire(join(dshRoot, 'package.json'))('zod')
const unit = sessionFiles(z, ({ attachmentId, name }) => attachmentId === 'lost' ? undefined : `/store/${attachmentId}/${name}`)

let seq = 0
const event = (type, data) => ({ type, data, seq: ++seq })
const fold = (events, state = unit.init()) => events.reduce(unit.apply, state)
const shown = state => unit.wire.view(state)
const call = (callId, name, args = {}) => event('tool/call', { callId, name, arguments: JSON.stringify(args) })
const result = (callId, meta, isError) => event('tool/result', { message: { toolCallId: callId, isError }, meta })
const file = (id, name = `${id}.pdf`) => ({ type: 'file', attachment: { attachmentId: id, name, bytes: 7 } })
const message = (content, kind = 'user') => event('user/message', { role: 'user', source: { kind }, content })
const art = (id, title, over) => ({ kind: 'artifact', v: 1, id, title, scope: 'workspace', workspaceId: 'w', type: 'page', version: 1, ...over })

test('delivered files are outputs, one row each, the newest last', () => {
  const state = fold([
    event('deliverables/presented', { turn: 1, files: [{ path: '/w/a.md', description: 'The report' }, { path: '/w/b.csv' }] }),
    event('deliverables/presented', { turn: 2, files: [{ path: '/w/a.md' }] }),
  ])
  assert.deepEqual(shown(state).outputs, [{ path: '/w/b.csv', seq: 1 }, { path: '/w/a.md', seq: 2 }])
})

test('attached files and pictures are sources, with the place dsh saved a file at', () => {
  const picture = { attachmentId: 'p', mediaType: 'image/png', bytes: 9, width: 1, height: 1 }
  const state = fold([
    message([{ type: 'text', text: 'hi' }, file('a'), { type: 'image', attachment: picture }]),
    message([file('agent')], 'agent'),
    message([file('lost', 'gone.zip'), file('a')]),
  ])
  const rows = shown(state).files
  assert.deepEqual(rows.map(row => [row.id, row.name, row.path]), [['p', undefined, undefined], ['lost', 'gone.zip', undefined], ['a', 'a.pdf', '/store/a/a.pdf']])
  assert.deepEqual(rows[0].image, picture)
})

test('connectors count their calls, pages and artifacts wait for a result that worked', () => {
  const calls = [
    call('1', 'mcp__github__list_pull_requests'), call('2', 'mcp__github__load_tools'), call('3', 'mcp__my_wiki__find'), call('4', 'mcp__github__get_file'),
    call('5', 'web_fetch', { url: 'https://a.example/x?q=1#part' }), call('6', 'web_fetch', { url: 'https://b.example/' }),
    call('7', 'web_fetch', { url: 'javascript:alert(1)' }), call('11', 'web_fetch', { url: 'https://c.example/gone' }), call('8', 'artifact_create'), call('9', 'artifact_create'), call('10', 'bash', { command: 'ls' }),
  ]
  const waiting = fold(calls)
  assert.deepEqual(shown(waiting).pages, [], 'nothing before the answer')
  const state = fold([result('4', undefined, true), result('5', { url: 'https://a.example/x', statusCode: 200, truncated: false }), result('6', undefined, true), result('11', { statusCode: 404 }), result('7'), result('8', art('x', 'Overview')), result('9', art('y', 'Draft', { v: 2 }))], waiting)
  assert.deepEqual(shown(state).servers, [{ name: 'my_wiki', calls: 1, tools: ['find'] }, { name: 'github', calls: 2, tools: ['list_pull_requests', 'get_file'] }])
  assert.deepEqual(shown(state).pages, [{ url: 'https://a.example/x?q=1' }])
  assert.deepEqual(shown(state).outputs.map(row => [row.artifact, row.title]), [[{ id: 'x', scope: 'workspace', workspaceId: 'w' }, 'Overview']])
  assert.deepEqual(state.waiting, [])
})

test('a new version renames an artifact of this session, a deleted one goes, one from elsewhere stays out', () => {
  const step = (name, meta, args) => [call(`c${seq}`, name, args), result(`c${seq - 1}`, meta)]
  const state = fold([
    ...step('artifact_create', art('x', 'One')), ...step('artifact_create', art('y', 'Two')),
    ...step('artifact_update', art('x', 'One, again')), ...step('artifact_sheet_update', art('z', 'Not ours')),
    // The delete tool has no card: its call names the artifact.
    ...step('artifact_delete', undefined, { id: 'y' }), ...step('artifact_delete', undefined, { id: 'elsewhere' }),
    ...step('artifact_import', art('l', 'Shared', { scope: 'library', workspaceId: null })), ...step('artifact_patch', art('x', 'One, moved up')),
  ])
  assert.deepEqual(shown(state).outputs.map(row => [row.artifact.id, row.title]), [['l', 'Shared'], ['x', 'One, moved up']])
})

// What the tool of dsh-open-artifacts 0.35.0 answers.
const oa = (id, over) => JSON.stringify({ url: `open-artifacts://artifact/art_${id}`, root: `/w/artifacts/${id}`, view_url: `http://127.0.0.1:4800/a/art_${id}`, type_url: 'open-artifacts://type/design', open: 'after_first_write', ...over }, null, 2)
const says = (callId, text, isError) => event('tool/result', { message: { toolCallId: callId, isError, content: [{ type: 'text', text }] } })

test('Open Artifacts: what the session made, by name, until it is deleted', () => {
  const link = id => `open-artifacts://artifact/art_${id}`
  const step = (id, args, text, isError) => [call(id, 'Artifact', args), says(id, text, isError)]
  const pages = events => shown(fold(events)).outputs.map(row => [row.page.id, row.title, row.page.url])
  const made = [
    ...step('1', { action: 'publish', type_url: 'open-artifacts://type/design', title: 'Coffee landing' }, oa('a')),
    // Without an action it publishes; a long answer may be cut anywhere after its start.
    ...step('2', { type_url: 'open-artifacts://type/docs', title: 'Hiring plan' }, `${oa('b').slice(0, 260)}\n… cut`),
    ...step('3', { action: 'quickstart', intent: 'design' }, '{"type": "design"}'), ...step('4', { action: 'open', url: link('z') }, oa('z')), ...step('5', { action: 'list' }, oa('z')),
    ...step('6', { action: 'publish', type_url: 'x', title: 'Refused' }, 'Error: no such type', true),
    ...['open-artifacts://artifact/art_z', 'open-artifact://artifact/art_z', 'art_z', 'http://127.0.0.1:4800/a/art_z'].flatMap((url, i) => step(`7${i}`, { action: 'publish', url, files: {} }, oa('z'))),
  ]
  assert.deepEqual(pages(made), [['art_a', 'Coffee landing', 'http://127.0.0.1:4800/a/art_a'], ['art_b', 'Hiring plan', 'http://127.0.0.1:4800/a/art_b']], 'not one from elsewhere')
  const later = [...made, ...step('8', { action: 'publish', url: link('a'), files: { 'x.html': '' }, title: 'Coffee, second round' }, '{"url": "' + link('a') + '"}'),
    ...step('9', { action: 'import', source: 'https://x.example/a/1/copy' }, oa('c', { title: 'The "big" deck' })), ...step('10', { action: 'adopt', url: link('d') }, oa('d')), ...step('11', { action: 'delete', url: link('b') }, `{"deleted": "${link('b')}"}`)]
  assert.deepEqual(pages(later).map(([id, title]) => [id, title]), [['art_a', 'Coffee landing'], ['art_c', 'The "big" deck'], ['art_d', 'Open Artifacts']])
  assert.deepEqual(pages(step('1', { title: 'Far' }, oa('e', { view_url: 'https://elsewhere.example/a/art_e' }))), [], 'only a page of this computer')
  const state = fold([...later, call('w', 'Artifact', { title: 'Waiting' })])
  const json = value => JSON.parse(JSON.stringify(value))
  assert.deepEqual(unit.stateSchema.parse(json(state)), json(state))
  assert.deepEqual(unit.wire.viewSchema.parse(json(shown(state))), json(shown(state)))
})

test('a call from inside a program counts too', () => {
  const nested = (name, args, over) => event('tool/ptc-dispatch', { name, arguments: args, isError: false, content: [], ...over })
  const state = fold([nested('mcp__github__get_file', {}), nested('web_fetch', { url: 'https://a.example/' }), nested('web_fetch', { url: 'https://b.example/' }, { isError: true })])
  assert.deepEqual([shown(state).servers[0].calls, shown(state).pages.length], [1, 1])
})

test('an event that says nothing here changes nothing, and each list has its limit', () => {
  const state = fold([message([file('a')])])
  for (const other of [event('turn/end', {}), event('step/start', {}), message([{ type: 'text', text: 'x' }]), message('plain'), call('b', 'bash'), result('b')]) {
    assert.equal(unit.apply(state, other), state, other.type)
  }
  const waiting = fold([call('w', 'web_fetch', { url: 'https://a.example/' })], state)
  assert.equal(shown(waiting), shown(state), 'a call that only waits sends nothing')
  assert.deepEqual(unit.apply(waiting, event('turn/end', {})).waiting, [])
  const read = fold([call('p', 'web_fetch', { url: 'https://a.example/' }), result('p')])
  assert.equal(shown(fold([call('q', 'web_fetch', { url: 'https://a.example/#again' }), result('q')], read)), shown(read), 'the same page again sends nothing')
  const many = fold(Array.from({ length: 130 }, (_, i) => message([file(`f${i}`)])))
  assert.deepEqual([many.shown.files.length, many.shown.files.at(-1).id], [100, 'f129'])
})

test('the state and the view pass their schemas, as dsh reads them back', () => {
  const state = fold([
    message([file('a'), { type: 'image', attachment: { attachmentId: 'p', mediaType: 'image/png', bytes: 9, width: 1, height: 1, name: 'x.png' } }]),
    event('deliverables/presented', { files: [{ path: '/w/a.md', description: 'D' }] }),
    call('1', 'mcp__github__get_file'), call('2', 'artifact_create'), result('2', art('x', 'One')), call('3', 'web_fetch', { url: 'https://a.example/' }),
  ])
  const json = value => JSON.parse(JSON.stringify(value))
  assert.deepEqual(unit.stateSchema.parse(json(state)), json(state))
  assert.deepEqual(unit.wire.viewSchema.parse(json(shown(state))), json(shown(state)))
  assert.deepEqual(unit.wire.viewSchema.parse(shown(unit.init())), { outputs: [], files: [], servers: [], pages: [] })
})

test('a row\'s icon goes by the name\'s ending', async () => {
  const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-session-panel/src/client/file-icons.tsx'], bundle: true, format: 'esm', write: false, jsx: 'automatic', external: ['react/jsx-runtime'] })
  const { fileIcon } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text.replace(/import .*jsx-runtime";/, 'const jsx = () => {};')).toString('base64')}`)
  assert.deepEqual(['a.zip', 'a.CSV', 'a.png', 'Report.md', 'a.test.mjs', 'Makefile'].map(fileIcon), ['archive', 'table', 'image', 'text', 'code', 'file'])
})
