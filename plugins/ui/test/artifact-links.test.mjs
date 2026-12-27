// Spec 0046 rows 3-4: which links of a reply become cards, and what a bare address reads as.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-chat/src/client/chat/artifact-links.ts'], bundle: true, format: 'esm', write: false })
const { artifactLinks, withArtifacts } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)

const A = 'http://127.0.0.1:4800/a/art_one1', B = 'http://127.0.0.1:4800/a/art_two2'
/** The text with each fence of ours as its links' words. */
const cards = (text, streaming = false) => withArtifacts(text, streaming).replace(/ *````hui-artifact\n([^]*?)\n *````/g, (_, code) => `<${artifactLinks(code).map(({ url, name }) => `${name || '?'}=${url.slice(-4)}`).join('+')}>`)

test('a link alone in its line is a card, and such lines in a row share one block', () => {
  assert.equal(cards(`Ready.\n\n[The *board*](${A})\n\nBye.`), 'Ready.\n\n<The board=one1>\n\nBye.')
  assert.equal(cards(`Ready:\n[The board](${A})\n[Notes](${B})\nBye.`), 'Ready:\n<The board=one1+Notes=two2>\nBye.')
  assert.equal(cards(`[The board](${A})\n\n[Notes](${B})\n\nBye.`), '<The board=one1+Notes=two2>\n\nBye.', 'with an empty line between them too')
  assert.equal(cards(`**[The board](${A})**`), '<The board=one1>')
  assert.equal(cards(`${A}\n<${B}>\n[${A}](${A} "Open")\n${B}.`), '<?=one1+?=two2+?=one1+?=two2>', 'an address has no words of its own, and a full stop is not in it')
  assert.equal(cards(`[a \\[b\\] c](${A})`), '<a [b] c=one1>')
  assert.equal(cards(`- first\n\n  [The board](${A})\n- second`), '- first\n\n<The board=one1>\n- second')
  assert.match(withArtifacts(`- first\n\n  [The board](${A})`, false), /\n {2}````hui-artifact\n {2}\{.*\n {2}````$/, 'it stays in its list item')
  assert.equal(cards(`\`\`\`js\nx\n\`\`\`\n${A}`), '```js\nx\n```\n<?=one1>', 'after code')
  assert.equal(cards(`One.\r\n\r\n[The board](${A})\r\n`), 'One.\r\n\r\n<The board=one1>\n')
})

test('everything else stays as the agent wrote it, above all what dsh may read as code', () => {
  for (const text of [
    `See [the board](${A}) first.`, `Go to ${A}.`, `- [The board](${A})`, `> [The board](${A})`, `| [The board](${A}) |`, `    [The board](${A})`,
    '[The notes](https://example.com/a/art_one1)', `[1]: ${A}`, `[![x](/x.png)](${A})`, `[Plan [draft]](${A})`, '![x](/a/art_one1)', 'No link at all.',
    `\`\`\`md\n[The board](${A})\n${A}\n\`\`\``, `~~~\n\`\`\`\n${A}\n~~~`, `\`\`\`\r\n${A}\r\n\`\`\`\r\n`, `- \`\`\`sh\n${A}\n  \`\`\``, `1. Run:\n\n    \`\`\`\n   ${A}\n    \`\`\``, `> \`\`\`\n${A}\n> \`\`\``,
    `Run \`curl ${A}\` now.`, `A span \`over\nlines \` and \`one\n${A}\nmore\` end`, `<details>\n${A}\n</details>`, `<a\nhref="x">\n[The board](${A})`,
  ]) assert.equal(withArtifacts(text, false), text)
})

test('while a reply grows its last line waits', () => {
  assert.equal(cards(`Ready.\n\n[The board](${A})`, true), `Ready.\n\n[The board](${A})`)
  assert.equal(cards(`Ready.\n\n[The board](${A})\n`, true), 'Ready.\n\n<The board=one1>\n')
})

test('a block that the agent wrote itself holds only real links', () => {
  assert.deepEqual(artifactLinks(`{"url":"https://example.com/a/art_x","name":"x"}\nno json\n{"url":"${A}"}`), [{ url: A, name: '' }])
})
