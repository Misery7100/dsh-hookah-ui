// Spec 0040: which pages of the Browser tab are an artifact's, what is said to them and heard from them; where links go.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const load = async (path) => {
  const out = await build({ entryPoints: [path], bundle: true, format: 'esm', write: false, external: ['react'] })
  const text = out.outputFiles[0].text.replace(/import \{([^}]*)\} from "react";/, 'const $1 = 0;'.replace('$1', 'react')).replaceAll(/\buse(Effect|Ref|State|SyncExternalStore)\(/g, 'react(')
  return import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`)
}
const { artifactOf, withoutTicket, hostHello, hear } = await load('.forks/dsh-client-ui-sidebar-browser/src/client/view/artifact-page.ts')
const { linksGo } = await load('.forks/dsh-client-ui-chat/src/client/links-go.ts')

test('an artifact is a page of its plugin, on this computer', () => {
  for (const url of ['http://127.0.0.1:4800/a/art_1a', 'http://localhost:4801/a/art_1a?view=x#page-2', 'http://[::1]:4800/a/art_1a/']) assert.equal(artifactOf(url), 'art_1a', url)
  for (const url of [undefined, '', 'http://127.0.0.1:4800/', 'http://127.0.0.1:4800/a/other', 'https://evil.example/a/art_1a', 'http://127.0.0.1.evil.example/a/art_1a', 'https://x.example/?u=http://127.0.0.1:4800/a/art_1a', 'http://127.0.0.1:4800/a/art_1a/copy']) assert.equal(artifactOf(url), undefined, url)
})

test('a ticket that serves once is not kept; other addresses are left alone', () => {
  assert.equal(withoutTicket('http://127.0.0.1:4800/a/art_1?oa_view=abc&lang=de#page=2'), 'http://127.0.0.1:4800/a/art_1?lang=de#page=2')
  assert.equal(withoutTicket('https://x.example/?oa_view=abc'), 'https://x.example/?oa_view=abc')
  assert.equal(withoutTicket(undefined), undefined)
})

test('the answer to its greeting is the one its contract names', () => {
  assert.deepEqual(hostHello(true), { openArtifacts: 'host_hello', protocol: 1, caps: { toolbar: true, switcher: true }, theme: { scheme: 'dark' } })
  assert.equal(hostHello(false).theme.scheme, 'light')
})

test('what the page says: a name, another artifact, or that it is done', () => {
  const at = 'http://127.0.0.1:4800', says = said => hear(said, 'art_1', at)
  assert.deepEqual(says({ openArtifacts: 'shell_hello', id: 'art_1', title: 'Coffee' }), { does: 'greet', title: 'Coffee' })
  assert.deepEqual(says({ openArtifacts: 'shell_hello', title: '' }), { does: 'greet', title: undefined })
  assert.deepEqual(says({ openArtifacts: 'shell_hello', id: 'art_2', title: 'Tea' }), { does: 'load', url: `${at}/a/art_2` })
  assert.deepEqual(says({ openArtifacts: 'shell_hello', id: '../../evil' }), { does: 'greet', title: undefined })
  assert.deepEqual(says({ openArtifacts: 'close' }), { does: 'close' })
  for (const other of [null, 'shell_hello', 7, {}, { openArtifacts: 'place', hash: '#x' }]) assert.equal(says(other), undefined)
})

test('links go to the sidebar only where that was chosen, or where the tab is dsh\'s own', () => {
  const value = { linkOpening: 'sidebar' }
  assert.equal(linksGo({ value, user: undefined }, true), 'new-tab')
  assert.equal(linksGo({ value, user: { transcriptView: 'standard' } }, true), 'new-tab')
  assert.equal(linksGo({ value, user: { linkOpening: 'sidebar' } }, true), 'sidebar', 'chosen, though it is the default')
  assert.equal(linksGo({ value, user: null }, false), 'sidebar')
  assert.equal(linksGo({ value: undefined, user: undefined }, false), undefined)
})
