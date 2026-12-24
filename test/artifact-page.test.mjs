// Spec 0040: which pages of the Browser tab are an artifact's, what is said to them and heard from them; where links go.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const load = async (path) => {
  const out = await build({ entryPoints: [path], bundle: true, format: 'esm', write: false, external: ['react'] })
  const text = out.outputFiles[0].text.replace(/import \{([^}]*)\} from "react";/, 'const react = 0;').replaceAll(/\buse(Effect|Ref|State|SyncExternalStore)\(/g, 'react(')
  return import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`)
}
// The page these run in.
globalThis.window = { location: { hostname: 'localhost', protocol: 'http:', port: '3181' } }
const { artifactOf, ownAddress, hostHello, hear, throughDsh } = await load('.forks/dsh-client-ui-sidebar-browser/src/client/view/artifact-page.ts')
const { isArtifact, linksGo } = await load('.forks/dsh-client-ui-chat/src/client/links-go.ts')

test('an artifact is a page of its plugin, on this computer', () => {
  for (const url of ['http://127.0.0.1:4800/a/art_1a', 'http://localhost:4801/a/art_1a?view=x#page-2', 'http://[::1]:4800/a/art_1a/']) assert.equal(artifactOf(url), 'art_1a', url)
  for (const url of [undefined, '', 'http://127.0.0.1:4800/', 'http://127.0.0.1:4800/a/other', 'https://evil.example/a/art_1a', 'http://127.0.0.1.evil.example/a/art_1a', 'https://x.example/?u=http://127.0.0.1:4800/a/art_1a', 'http://127.0.0.1:4800/a/art_1a/copy']) assert.equal(artifactOf(url), undefined, url)
})

test('a ticket that serves once is not kept; other addresses are left alone', () => {
  assert.equal(ownAddress('http://127.0.0.1:4800/a/art_1?oa_view=abc&lang=de#page=2'), 'http://127.0.0.1:4800/a/art_1?lang=de#page=2')
  assert.equal(ownAddress('https://x.example/?oa_view=abc'), 'https://x.example/?oa_view=abc')
  assert.equal(ownAddress(undefined), undefined)
  assert.equal(ownAddress(`http://open-artifacts.${'0a'.repeat(16)}.localhost:3181/a/art_1?x=1#page=2`), 'http://127.0.0.1:4800/a/art_1?x=1#page=2', 'a copied link, with its place')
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

test('a frame loads an artifact through the port dsh is open on, where names below localhost lead there', () => {
  const key = 'k'.repeat(32), url = 'http://127.0.0.1:4800/a/art_1?x=1#page=2', at = (hostname, port = '3181', protocol = 'http:', ways = { name: key }) => throughDsh(url, { protocol, hostname, port }, ways)
  for (const host of ['127.0.0.1', 'localhost', '[::1]', 'dsh.localhost']) assert.equal(at(host), `http://open-artifacts.${key}.localhost:3181/a/art_1?x=1#page=2`, host)
  assert.equal(at('localhost', ''), `http://open-artifacts.${key}.localhost/a/art_1?x=1#page=2`)
  for (const [host, port, protocol] of [['home-pc.example.ts.net', '', 'https:'], ['192.168.0.19'], ['localhost', '', 'https:'], ['127.0.0.1.evil.example']]) assert.equal(at(host, port, protocol), url, host)
  assert.equal(throughDsh(url, { protocol: 'http:', hostname: 'localhost', port: '1' }, undefined), url, 'no key: a dsh without the gateway')
  assert.equal(throughDsh('https://example.com/a/art_1', { protocol: 'http:', hostname: 'localhost', port: '1' }, { name: key }), 'https://example.com/a/art_1')
  const ways = { name: key, port: 8443 }, copied = 'https://pc.example:8443/a/art_1#page=2', PC = { hostname: 'pc.example', port: '' }
  assert.equal(at('pc.example', '', 'https:', ways), 'https://pc.example:8443/a/art_1?x=1#page=2')
  assert.equal(at('localhost', '3181', 'http:', ways), `http://open-artifacts.${key}.localhost:3181/a/art_1?x=1#page=2`, 'at the computer itself nothing changes')
  assert.deepEqual([artifactOf(copied, ways, PC), artifactOf(copied, { name: key }, PC), artifactOf(copied, ways, { hostname: 'other.example', port: '' }), artifactOf('https://pc.example:8444/a/art_1', ways, PC)], ['art_1', undefined, undefined, undefined])
  assert.equal(ownAddress(copied, ways, PC), 'http://127.0.0.1:4800/a/art_1#page=2')
  assert.ok(isArtifact(copied, ways, 'pc.example')); assert.equal(isArtifact(copied, undefined, 'pc.example'), false)
})

test('under a domain with names for artifacts it loads one of them', () => {
  const ways = { name: 'k', port: 8443, host: 'dev-open-artifacts.dsh.example.com' }, url = 'http://127.0.0.1:4800/a/art_1?x=1#page=2'
  const at = (hostname, port = '', protocol = 'https:') => throughDsh(url, { protocol, hostname, port }, ways)
  assert.equal(at('dev.dsh.example.com', '9443'), 'https://dev-open-artifacts.dsh.example.com:9443/a/art_1?x=1#page=2')
  assert.equal(at('dsh.example.com'), 'https://dev-open-artifacts.dsh.example.com/a/art_1?x=1#page=2')
  assert.equal(at('pc.example'), 'https://pc.example:8443/a/art_1?x=1#page=2', 'another name of the computer has the ports')
  assert.equal(at('evildsh.example.com'), 'https://evildsh.example.com:8443/a/art_1?x=1#page=2')
  assert.equal(at('localhost', '3181', 'http:'), 'http://open-artifacts.k.localhost:3181/a/art_1?x=1#page=2')
  // A copied link says whose it is, wherever dsh is open.
  const copied = 'https://dev-open-artifacts.dsh.example.com:9443/a/art_1#page=2', HERE = { hostname: 'localhost', port: '3181' }
  assert.equal(artifactOf(copied, ways, HERE), 'art_1'); assert.equal(ownAddress(copied, ways, HERE), 'http://127.0.0.1:4800/a/art_1#page=2'); assert.ok(isArtifact(copied, ways, 'localhost'))
  for (const other of ['https://open-artifacts.dsh.example.com/a/art_1', 'https://dev-open-artifacts.dsh.example.com.evil.example/a/art_1', 'https://dev-open-artifacts.dsh.example.com:9443/b/art_1']) assert.deepEqual([artifactOf(other, ways, HERE), isArtifact(other, ways, 'localhost')], [undefined, false], other)
})

test('a link to an artifact is known by its address', () => {
  assert.ok(isArtifact('http://127.0.0.1:4800/a/art_1')); assert.ok(isArtifact('http://localhost:4801/a/art_1#x'))
  const copied = `http://open-artifacts.${'0a'.repeat(16)}.localhost:3181/a/art_1`
  assert.ok(isArtifact(copied)); assert.equal(artifactOf(copied), 'art_1')
  assert.equal(throughDsh(copied, { protocol: 'http:', hostname: 'localhost', port: '9' }, { name: 'k' }), 'http://open-artifacts.k.localhost:9/a/art_1', 'and it loads by the name that holds now')
  for (const url of ['http://127.0.0.1:3000/', 'https://example.com/a/art_1', 'http://127.0.0.1:4800/a/art_1/copy']) assert.equal(isArtifact(url), false, url)
})
