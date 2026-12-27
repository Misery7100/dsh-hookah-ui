// Spec 0042 rows 37 to 39: the sidebar's foot and the line above the input field.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { apply } from '../host/index.js'

const { outputFiles } = await build({ entryPoints: ['plugins/ui/client/here.jsx'], bundle: true, format: 'esm', jsx: 'automatic', write: false,
  plugins: [{ name: 'react', setup(b) {
    b.onResolve({ filter: /^react/ }, ({ path }) => ({ path, namespace: 'react' }))
    b.onLoad({ filter: /.*/, namespace: 'react' }, () => ({ contents: 'module.exports = globalThis.__react' }))
  } }] })
let state = 'connected', late = false, effects = [], ref
globalThis.__react = { useEffect: (run) => { effects.push(run) }, useRef: value => ({ current: ref ?? value }), useState: () => [late, (value) => { late = value }], useSyncExternalStore: (_, get) => get(),
  jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: 'fragment' }
const { Here, Offline, quoted, rowSays, texts } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

test('the row takes the computer\'s name where dsh has none for the account', () => {
  const button = (label, signedOut = 'false') => ({ dataset: { signedOut }, querySelector: () => label === undefined ? null : { textContent: label } })
  const says = (...args) => rowSays(button(...args), 'Signed in to DeepSeek')
  assert.equal(says('Signed in to DeepSeek'), 'here')
  assert.equal(says(''), 'here', 'while the account loads')
  assert.equal(says('More', 'true'), 'here', 'signed out')
  assert.equal(says('Alex Example'), 'named')
  assert.equal(rowSays(button(undefined), 'x', 'named'), 'named', 'the rail has the picture alone')
  assert.equal(rowSays(button(undefined), 'x'), 'here')
  assert.equal(rowSays(null, 'x'), 'here')
})

test('a name cannot leave its CSS string', () => {
  assert.equal(quoted('my-pc_2.lan'), '"my-pc_2.lan"')
  assert.equal(quoted('компьютер'), '"компьютер"')
  assert.equal(quoted('a"; } body { display: none } \\22 \n'), '"a  body  display none  22 "')
  assert.equal(quoted(undefined), '""')
})

// A foot with dsh's row in it: what `Here` asks of the page, and nothing else.
test('the words stand on dsh\'s row while the sidebar is there', () => {
  const seat = () => {
    const words = { textContent: 'Signed in to DeepSeek' }, button = { dataset: { signedOut: 'false' }, querySelector: () => words }
    const row = { style: { setProperty(name, value) { this[name] = value }, removeProperty(name) { delete this[name] } }, dataset: {}, badge: null,
      toggleAttribute(name, on) { if (on) this.dataset.huiGone = ''; else delete this.dataset.huiGone }, querySelector: what => what.startsWith('button') ? button : row.badge }
    return { row, words }
  }
  const marks = ({ style, dataset }) => [style['--hui-here'], style['--hui-profile'], style['--hui-again'], dataset.huiHere, 'huiGone' in dataset]
  let one = seat(), present = false, watch
  const foot = { querySelector: () => present ? { parentElement: one.row } : null }
  const own = { closest: what => what === '[data-slot="sidebar.footer.action"]' ? { parentElement: { parentElement: foot } } : null }
  globalThis.MutationObserver = class { constructor(run) { this.run = run } observe(on, what) { watch = this; Object.assign(this, { on, what }) } disconnect() { watch = undefined } }
  try {
    effects = []; ref = own
    Here({ t: key => texts.en[key], signedIn: () => 'Signed in to DeepSeek', where: { host: 'my-pc', profile: 'web' } })
    const stop = effects.at(-1)()
    assert.deepEqual([watch.on, watch.what], [foot, { childList: true, characterData: true, subtree: true }], 'not its own attributes')
    present = true; watch.run()
    assert.deepEqual(marks(one.row), ['"my-pc"', '"web"', '"Try now"', 'here', false], 'a row that comes later')
    one.words.textContent = 'Alex Example'; one.row.badge = {}; watch.run()
    assert.deepEqual(marks(one.row).slice(3), ['named', true])
    const before = one; one = seat(); watch.run()
    assert.deepEqual(marks(before.row), [undefined, undefined, undefined, undefined, false], 'a row that is gone')
    stop()
    assert.deepEqual([marks(one.row), watch], [[undefined, undefined, undefined, undefined, false], undefined])
  } finally { delete globalThis.MutationObserver; ref = undefined }
})

test('the line above the field comes late, says what dsh says, and tries again', () => {
  const real = [globalThis.setTimeout, globalThis.clearTimeout], timers = []
  globalThis.setTimeout = (run, after) => timers.push({ run, after }); globalThis.clearTimeout = (id) => { timers[id - 1] = undefined }
  let tries = 0
  const connection = { state: { subscribe() {}, getSnapshot: () => state }, reconnect: () => { tries++ } }
  const draw = () => { effects = []; const [said, line] = Offline({ connection, t: key => texts.en[key], say: key => key }).props.children; return { said: said.props.children, role: said.props.role, line } }
  try {
    assert.deepEqual(draw(), { said: '', role: 'status', line: false }, 'the region is there before its words')
    state = 'connecting'
    assert.equal(draw().line, false)
    const stop = effects[0]()
    assert.equal(timers[0].after, 2000, 'a phone that wakes up')
    stop(); assert.equal(timers[0], undefined)
    draw(); effects[0](); timers[1].run()
    const { said, line } = draw()
    assert.deepEqual([said, line.props['data-hui-offline'], line.props.children[0].props.children], ['connection.connecting…', 'connecting', 'connection.connecting…'])
    line.props.children[1].props.onClick()
    assert.equal(tries, 1)
    state = 'connected'
    assert.equal(draw().line, false)
    effects[0]()
    assert.equal(late, false, 'and late again the next time')
  } finally { [globalThis.setTimeout, globalThis.clearTimeout] = real }
})

test('only who is signed in is told the computer\'s name', () => {
  const on = []
  apply({ inject() {}, get: name => name === 'profileContext' ? { name: 'web', dir: '/nowhere', home: '/nowhere' } : undefined, on: (name, run) => { if (name === 'webserver/index-inject') on.push(run) } })
  const told = peer => { const table = []; for (const run of on) run(table, peer); return table.find(row => row.name === '__HOOKAH_UI_HERE__')?.value }
  assert.equal(told({ principal: { kind: 'guest' } }), undefined)
  assert.equal(told(undefined), undefined)
  const { host, profile } = told({ principal: { kind: 'owner' } })
  assert.ok(host.length > 0 && !host.includes('.'))
  assert.equal(profile, 'web')
})

test('the stylesheet finds dsh\'s row and badge by names dsh has', () => {
  const root = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
  const read = path => readFileSync(join(root, 'node_modules/@deepseek-ai', path), 'utf8')
  const badge = read('dsh-client-ui-primitives/src/client/ConnectionIndicator.tsx'), row = read('dsh-client-ui-settings-account/src/client/AccountMenu.tsx')
  assert.match(read('dsh-client-ui-primitives/lib/client.js'), /_indicator\b/)
  for (const text of ['data-phase={rendered}', "'disconnected'", "'connecting'", 'role="status"']) assert.ok(badge.includes(text), text)
  for (const text of ['data-signed-out={!signedIn}', 'aria-haspopup="menu"', '{wide && <span className={css.label}>']) assert.ok(row.includes(text), text)
  const shell = read('dsh-client-ui-settings-general/src/client/SettingsRoot.tsx')
  assert.match(shell, /renderSlot\('settings\.launcher'[\s\S]*<ConnectionIndicator[\s\S]*<\/div>/, 'the badge stands beside the row, after it')
  const words = read('dsh-client-ui-settings-general/src/client/locales.ts')
  for (const key of ['connection.connecting', 'connection.error']) assert.ok(words.includes(`'${key}'`), key)
  assert.match(read('dsh-client-ui-settings-account/src/client/locales.ts'), /signedIn: 'Signed in to DeepSeek'/)
})
