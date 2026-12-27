// Spec 0036: what keeps a long session as quick as a short one.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'

const load = async (entry, plugins = []) => {
  const out = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, plugins })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}

globalThis.Element = class {
  marks = new Map(); isConnected = true
  setAttribute(name, value) { this.marks.set(name, value) } removeAttribute(name) { this.marks.delete(name) } hasAttribute(name) { return this.marks.has(name) }
}

/** A transcript of `heights.length` rows, the observers that watch it, and what they are told. */
function transcript(heights) {
  const seen = { watched: new Set() }, observers = [], on = {}
  const flow = {}, far = 'data-hui-far'
  const rows = heights.map(height => {
    const style = new Map()
    return Object.assign(new Element(), { height, parentElement: flow, style: { setProperty: (name, value) => style.set(name, value), get: name => style.get(name) } })
  })
  rows.forEach((row, i) => { row.nextElementSibling = rows[i + 1] ?? null; row.previousElementSibling = rows[i - 1] ?? null })
  flow.children = rows
  const column = { clientWidth: 760, querySelector: () => flow, querySelectorAll: () => rows.filter(row => row.marks.has(far)) }
  const scroller = { scrollTop: 900, clientHeight: 700, addEventListener: (type, f) => { on[type] = f }, removeEventListener() {} }
  const list = { following: true, closest: selector => selector === '[data-conversation-scroll]' ? scroller : list.following ? {} : null }
  Object.assign(globalThis, {
    CSS: { supports: () => true }, document: { documentElement: {}, body: {} },
    getComputedStyle: element => ({ fontSize: '14px', lineHeight: '22px', paddingTop: `${element.pad ?? 0}px`, paddingBottom: '0px' }),
    MutationObserver: class { constructor(tell) { observers.push(tell) } observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class {
      constructor(report) { seen.report = report }
      observe(row) { seen.watched.add(row) } unobserve(row) { seen.watched.delete(row) } disconnect() { seen.watched.clear() }
    },
  })
  return {
    rows, list, column, scroller, watched: seen.watched, scroll: top => { scroller.scrollTop = top; on.scroll() },
    /** The browser says where a row is. */
    tell: (row, isIntersecting) => seen.report([{ target: row, isIntersecting, boundingClientRect: { height: row.height } }]),
    /** Something in a row, or the row itself, changed. */
    change: (row, { own, footer } = {}) => {
      const inner = Object.assign(new Element(), { parentElement: row, closest: selector => selector === `[${far}]` ? row.marks.has(far) ? row : null : footer ? {} : null })
      observers[0]([{ type: 'attributes', attributeName: own ?? 'class', target: own ? row : inner }])
    },
    asleep: () => rows.flatMap((row, i) => row.marks.has(far) ? [i] : []),
  }
}
const sleeping = () => load('plugins/ui/.forks/dsh-client-ui-chat/src/client/chat/sleeping-rows.ts')

test('rows far from the screen sleep at the height they had, and wake when they come near', async () => {
  const { sleepRows } = await sleeping()
  const { rows, list, column, watched, tell, asleep } = transcript(Array.from({ length: 20 }, (_, i) => i === 2 ? 0 : 40 + i))
  rows[6].pad = 10
  const stop = sleepRows(list, column)
  assert.equal(watched.size, 20)
  for (const row of rows) tell(row, false)
  // Not the empty third one, and not the last twelve: those are the ones that change.
  assert.deepEqual(asleep(), [0, 1, 3, 4, 5, 6, 7])
  assert.equal(rows[5].style.get('--hui-far'), '45px')
  assert.equal(rows[6].style.get('--hui-far'), '36px', 'the height of what is in it, without its padding')
  rows[5].height = 99
  tell(rows[5], false)
  assert.equal(rows[5].style.get('--hui-far'), '45px', 'a sleeping row is not measured again')
  tell(rows[5], true)
  assert.deepEqual(asleep(), [0, 1, 3, 4, 6, 7])
  stop()
  assert.deepEqual(asleep(), [])
})

test('a change in a sleeping row wakes it, the age in its footer does not', async () => {
  const { sleepRows } = await sleeping()
  const { rows, list, column, tell, change, asleep } = transcript(Array(14).fill(40))
  const stop = sleepRows(list, column)
  for (const row of rows) tell(row, false)
  assert.deepEqual(asleep(), [0, 1])
  change(rows[0], { footer: true })
  assert.deepEqual(asleep(), [0, 1])
  change(rows[0])
  assert.deepEqual(asleep(), [1])
  stop()
})

test('sleeping rows are watched only while something can bring them near', async (t) => {
  const { sleepRows } = await sleeping()
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { rows, list, column, watched, tell, change, scroll } = transcript(Array(14).fill(40))
  const stop = sleepRows(list, column)
  for (const row of rows) tell(row, false)
  const watching = () => { const on = watched.has(rows[0]); t.mock.timers.tick(1500); return [on, watched.has(rows[0])] }
  assert.deepEqual(watching(), [true, false], 'at first, then no more')
  scroll(950)
  assert.deepEqual(watching(), [false, false], 'a reply pushes the followed transcript on')
  scroll(400)
  assert.deepEqual(watching(), [true, false], 'the reader goes up')
  change(rows[9], { own: 'hidden' })
  assert.deepEqual(watching(), [true, false], 'rows fold')
  list.following = false
  scroll(420)
  assert.deepEqual(watching(), [true, false], 'the reader scrolls down')
  stop()
})

test('a footer that comes after a quiet hour knows the time', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 1e12 })
  const store = { name: 'react', setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'stub' }))
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useSyncExternalStore = (_, get) => get()', loader: 'js' }))
  } }
  const { useRelativeNow } = await load('plugins/ui/.forks/dsh-client-ui-chat/src/client/chat/relative-clock.ts', [store])
  t.mock.timers.setTime(1e12 + 3_600_000)
  assert.equal(useRelativeNow(1e12 + 1_200_000), 1e12 + 3_600_000)
  assert.equal(useRelativeNow(1e12 - 2 * 86_400_000), 1e12 + 3_600_000)
})

test('no rule asks the transcript, or what holds it, what is in it', () => {
  // '.scrollBody:has([mark])' walks every row loaded, for each line a reply gains.
  for (const file of ['conversation/src/client/skeleton/ConversationRoot', 'chat/src/client/chat/ChatView', 'session-panel/src/client/BackgroundLine']) {
    const css = readFileSync(`plugins/ui/.forks/dsh-client-ui-${file}.module.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.deepEqual(css.match(/(?:\.(?:scrollBody|body|viewArea|column|scroll|root)|flow['"]\])[^\s,{>+~]*:has\([^)]*\)/g) ?? [], [], file)
  }
})

test('the bundles are minified and keep the class names the stylesheet goes by', () => {
  for (const pkg of readdirSync('plugins/ui/forks')) {
    const code = readFileSync(`plugins/ui/forks/${pkg}/lib/client.js`, 'utf8')
    assert.ok(code.split('\n').length < code.length / 200, `${pkg} is not minified`)
  }
  const chat = readFileSync('plugins/ui/forks/dsh-client-ui-chat/lib/client.js', 'utf8')
  for (const name of ['ChatView_column', 'ChatView_flowItem', 'MessageItem_userRow']) assert.ok(chat.includes(name), name)
})
