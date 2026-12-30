// Spec 0015 rows 4 and 10, spec 0016 row 2, spec 0017 row 10: counted step-group titles, relative
// footer times, and what a turn line folds.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
// relative-clock.ts's hook needs React only when rendered; the formatters are tested here.
const react = { name: 'react', setup(b) {
  b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'stub' }))
  b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useEffect = () => {}; export const useLayoutEffect = () => {}; export const useState = v => [v, () => {}]; export const useSyncExternalStore = (_, get) => get()', loader: 'js' }))
} }
const load = async (entry) => {
  const out = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, platform: 'node', nodePaths: [join(dshRoot, 'node_modules')], plugins: [react] })
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`)
}
const chat = 'plugins/ui/.forks/dsh-client-ui-chat/src/client'
const { countedTitle, processTitle, stepRunsLive } = await load(`${chat}/chat/step-process.ts`)
const { processActivity } = await load(`${chat}/conversation-nodes/process-activity.ts`)
const { en, zh } = await load(`${chat}/locale.ts`)
const { relativeClock, relativeClocks } = await load(`${chat}/chat/relative-clock.ts`)

const translator = dict => (key, params = {}) => dict[key].replace(/\{(\w+)\}/g, (_, name) => String(params[name]))
const summary = (...counts) => ({ counts: counts.map(([kind, count]) => ({ kind, count })), running: undefined, runningDetail: '' })

test('closed group titles count up to three categories, then the rest', () => {
  const t = translator(en)
  assert.equal(countedTitle(summary(['commands', 2]), t), 'Ran 2 commands')
  assert.equal(countedTitle(summary(['write', 1], ['edit', 1]), t), 'Wrote a file and edited a file')
  assert.equal(countedTitle(summary(['commands', 2], ['search', 1], ['readImage', 1]), t), 'Ran 2 commands, searched a pattern, and read an image')
  assert.equal(countedTitle(summary(['commands', 2], ['search', 1], ['write', 1], ['edit', 1], ['subagents', 1]), t),
    'Ran 2 commands, searched a pattern, wrote a file, and 2 more')
  assert.equal(countedTitle(summary(['context', 3], ['webSearch', 2]), t), 'Injected context and searched the web')
  assert.equal(countedTitle(summary(), t), 'Analysis completed')
})

test('while it waits for its subagents that is their work, and in the closed title a tool\'s', () => {
  const args = { has: () => false, value: () => undefined, closed: () => true }
  const running = (name, time) => ({ callId: name, name, args, time, phase: 'running', subCalls: [] })
  const of = (...tools) => processActivity(tools.map(root => ({ kind: 'tool-call', data: { root } })))
  const waits = of(running('subagent', 1), running('wait_agent', 2))
  assert.equal(waits.running, 'subagents')
  assert.deepEqual(waits.counts.map(({ kind, count }) => [kind, count]), [['subagents', 1], ['tools', 1]])
  assert.equal(of(running('send_message', 1)).running, 'tools')
})

test('other languages keep dsh\'s title', () => {
  const t = translator(zh)
  const s = summary(['commands', 2], ['write', 1], ['edit', 1], ['read', 4])
  assert.equal(countedTitle(s, t), processTitle(s, t))
  assert.doesNotMatch(countedTitle(s, t), /\d/)
})

test('footer times read as relative words, then a date', () => {
  const now = new Date(2026, 11, 21, 12, 0).getTime()
  assert.equal(relativeClock(now - 59_000, now), 'now')
  assert.equal(relativeClock(now + 5_000, now), 'now')
  assert.equal(relativeClock(now - 3 * 60_000, now), '3 min ago')
  assert.equal(relativeClock(now - 59 * 60_000, now), '59 min ago')
  assert.equal(relativeClock(now - 5 * 3_600_000, now), '5 h ago')
  const day = new Date(2026, 11, 19, 8, 0).getTime()
  assert.equal(relativeClock(day, now), 'Dec 19')
  assert.equal(relativeClock(new Date(2025, 11, 19, 8, 0).getTime(), now), 'Dec 19, 2025')
})

test('relative times, under replies and your messages, only in English', () => {
  assert.equal(relativeClocks(translator(en)), true)
  assert.equal(relativeClocks(translator(zh)), false)
})

// Spec 0017 row 10: with every reply kept, a Turn line folds only what comes before its first reply.
const { foldedByTurnLine } = await load(`${chat}/conversation-nodes/turn-process-presentation.ts`)

test('a turn line folds only the work before its first kept reply', () => {
  assert.equal(foldedByTurnLine(40, false, null), true)
  assert.equal(foldedByTurnLine(9, false, 10), true)
  assert.equal(foldedByTurnLine(10, true, 10), true)
  assert.equal(foldedByTurnLine(10, false, 10), false)
  assert.equal(foldedByTurnLine(11, true, 10), false)
  assert.equal(foldedByTurnLine(30, false, 10), false)
})

// Spec 0018 rows 1-5: one footer per exchange.
const { exchangeOf, exchangeText, sumUsage } = await load(`${chat}/chat/exchange.ts`)
const snapshot = (turns) => {
  const nodes = new Map(), keys = new Map(), meta = new Map()
  for (const turn of turns) {
    const own = []
    const add = (key, node) => { nodes.set(key, node); own.push(key) }
    if (turn.user) add(`user-${turn.n}`, { kind: 'user', groupTree: 'exchange', data: {} })
    if (turn.steer) add(`steer-${turn.n}`, { kind: 'steering', groupTree: turn.steer, data: {} })
    if (turn.trigger) add(`trigger-${turn.n}`, { kind: 'turn-trigger', data: turn.trigger })
    if (turn.tail !== false) add(`tail-${turn.n}`, { kind: 'turn-tail', data: {
      turn: turn.n, closing: turn.reply === undefined ? null : { blocks: [{ kind: 'text', text: turn.reply }] }, tokenUsage: turn.usage } })
    keys.set(turn.n, own)
    meta.set(turn.n, { status: turn.status ?? 'closed' })
  }
  return { nodes, locations: { getTurn: n => keys.get(n) ?? [] }, timeline: { turnOrder: turns.map(turn => turn.n), turns: meta } }
}
const notice = { text: 'done' }

test('only the last turn with a reply in an exchange gets the footer, for the whole exchange', () => {
  const s = snapshot([
    { n: 1, user: true, reply: 'a' }, { n: 2, trigger: notice, reply: ' b\n' }, { n: 3, trigger: notice, reply: 'c' },
    { n: 4, user: true, reply: 'd' }, { n: 5, trigger: notice },
  ])
  assert.equal(exchangeOf(s, 1), null)
  assert.equal(exchangeOf(s, 2), null)
  const first = exchangeOf(s, 3)
  assert.equal(first.length, 3)
  assert.equal(first[1].trigger, notice)
  assert.equal(exchangeText(first), 'a\n\nb\n\nc')
  assert.equal(exchangeOf(s, 4).length, 2, 'a later closed turn without a reply stays in the exchange')
  assert.equal(exchangeOf(s, 5), null)
  assert.equal(exchangeOf(s, 9), null)
})

test('no footer while a turn of the exchange runs; a window starting mid-exchange starts it there', () => {
  const running = snapshot([{ n: 1, user: true, reply: 'a' }, { n: 2, trigger: notice, reply: 'b' }, { n: 3, trigger: notice, status: 'open' }])
  assert.equal(exchangeOf(running, 1), null)
  assert.equal(exchangeOf(running, 2), null)
  const window = snapshot([{ n: 7, trigger: notice, reply: 'x' }, { n: 8, trigger: notice, reply: 'y' }, { n: 9, user: true, reply: 'z' }])
  assert.equal(exchangeText(exchangeOf(window, 8)), 'x\n\ny')
  assert.equal(exchangeOf(window, 9).length, 1)
})

test('an idle steer opens an exchange; steering inside a turn does not', () => {
  const s = snapshot([{ n: 1, user: true, reply: 'a' }, { n: 2, trigger: notice, steer: 'input', reply: 'b' }, { n: 3, steer: 'exchange', reply: 'c' }])
  assert.equal(exchangeOf(s, 1), null)
  assert.equal(exchangeText(exchangeOf(s, 2)), 'a\n\nb')
  assert.equal(exchangeOf(s, 3).length, 1)
  assert.equal(exchangeText(exchangeOf(snapshot([{ n: 1, user: true, reply: ' one\n' }]), 1)), ' one\n', 'one reply copies as before')
})

test('exchange usage sums every bucket; optional ones only when every turn has them', () => {
  const route = { provider: 'deepseek', model: 'v4' }
  const sum = sumUsage([
    { uncachedInputTokens: 10, outputTokens: 5, totalTokens: 100, cacheReadTokens: 80, cacheWriteTokens: 5, routes: [route] },
    { uncachedInputTokens: 20, outputTokens: 7, totalTokens: 200, cacheWriteTokens: 9, reasoningTokens: 3, routes: [route, { provider: 'deepseek', model: 'v4-flash' }] },
  ])
  assert.deepEqual(sum, { uncachedInputTokens: 30, outputTokens: 12, totalTokens: 300, cacheWriteTokens: 14,
    routes: [route, { provider: 'deepseek', model: 'v4-flash' }] })
  assert.equal(sumUsage([{ uncachedInputTokens: 1, outputTokens: 1, totalTokens: 2 }, { uncachedInputTokens: 1, outputTokens: 1, totalTokens: 2, routes: [route] }]).routes, undefined)
})

// Spec 0016 row 1: a row opened at the end holds its place; closing it takes bottom follow up again.
test('following resumes when content shrinks to the end, never when it grows', async () => {
  const { ChatReading } = await load(`${chat}/chat/use-chat-reading.ts`)
  const metrics = { top: 100, floor: 100, height: 500 }
  let away
  const landing = () => ({ metrics, position: null, turn: 1 })
  const viewport = { latestTurn: 1, readScroll: () => ({ metrics: { ...metrics }, movedByReader: false }),
    scrollToBottom: () => { metrics.top = metrics.floor; return landing() }, readVisibleTurn: () => 1 }
  const follow = { nearBottom: m => m.floor - m.top <= 24, setFollowing() {} }
  const reading = new ChatReading(viewport, { read: () => null, save() {} },
    { initialized: true, followingTail: true, away: false, activeTurn: 1 }, state => { away = state.away }, follow)
  const resize = (floor) => { metrics.floor = floor; metrics.top = Math.min(metrics.top, floor); reading.onResize() }
  resize(100)
  reading.pauseFollowing()
  resize(100.5)
  assert.equal(reading.followingTail, false, 'the first pixels of an opening row')
  resize(300)
  assert.equal(reading.followingTail, false)
  assert.equal(metrics.top, 100, 'an opened row grows down')
  // Spec 0011 row 7: the button to the end from more than 200px away.
  assert.equal(away, false, '200px from the end')
  resize(301)
  assert.equal(away, true, '201px from the end')
  resize(200)
  assert.equal(reading.followingTail, false, 'shrunk, but more is still below')
  resize(100)
  assert.equal(reading.followingTail, true, 'closed: the view is at the end')
  assert.equal(away, false)
})

test('step groups start open while running on Detailed, always on Verbose, never on Standard', () => {
  assert.equal(stepRunsLive('none', false, false), true)
  assert.equal(stepRunsLive('history', true, false), true)
  assert.equal(stepRunsLive('history', false, true), true, 'the latest turn, waiting for the next input')
  assert.equal(stepRunsLive('history', false, false), false)
  assert.equal(stepRunsLive('collapsed', true, true), false)
})

// Spec 0022 row 3: the turn line a seat shows, for the stylesheet.
const { turnLineOf } = await load(`${chat}/chat/turn-line.ts`)

test('a seat names the turn line its view draws', () => {
  const node = (kind, status = 'closed', data = {}) => ({ kind, data, location: { kind: 'turn', turn: { status } } })
  const folded = { foldable: true, hasContent: true, open: false }
  assert.equal(turnLineOf(node('turn-process'), folded), 'closed')
  assert.equal(turnLineOf(node('turn-process'), { ...folded, open: true }), 'open')
  assert.equal(turnLineOf(node('turn-process'), { ...folded, foldable: false, hasContent: false }), 'closed', 'nothing to open')
  assert.equal(turnLineOf(node('turn-process', 'open'), folded), undefined, 'no line while the turn runs')
  const cut = node('turn-process'); cut.location.turn.end = { time: 9, data: { reason: { kind: 'interrupted' } } }
  assert.equal(turnLineOf(cut, folded), undefined, 'nor above one whose time nobody knows')
  const notice = { source: { kind: 'goal' }, content: [{ type: 'text', text: 'x' }] }
  assert.equal(turnLineOf(node('turn-trigger', 'closed', notice), folded), 'notice')
  assert.equal(turnLineOf(node('turn-trigger', 'closed', notice), undefined), undefined)
  // A Continue or Retry receipt is a line without a duration, so the turn keeps its own 'Completed in'.
  assert.equal(turnLineOf(node('turn-trigger', 'closed', { source: { kind: 'retry' }, content: [] }), folded), 'receipt')
  assert.equal(turnLineOf(node('assistant-step'), folded), undefined)
})

test('the pointer on any Turn of an exchange finds the footer that ends it', async () => {
  const { footerOf } = await load(`${chat}/chat/footer-reveal.ts`)
  // Seats of two exchanges: the first of two Turns (only the last tail has actions), the second still running.
  const seats = ['user', 'turn-process', 'assistant-step', 'turn-tail', 'turn-trigger', 'steering', 'assistant-step', 'turn-tail+', 'user', 'assistant-step', 'turn-tail']
    .map(kind => ({ getAttribute: () => kind.replace('+', ''), querySelector: () => kind.endsWith('+') ? {} : null }))
  seats.forEach((seat, i) => { seat.nextElementSibling = seats[i + 1] ?? null; seat.previousElementSibling = seats[i - 1] ?? null })
  const found = seats.map(seat => seats.indexOf(footerOf(seat)))
  assert.deepEqual(found, [-1, 7, 7, 7, 7, -1, 7, 7, -1, -1, -1])
})

test('without hover a tap on a message shows its buttons and the next tap hides them', async () => {
  const saved = { Element: globalThis.Element, matchMedia: globalThis.matchMedia, getSelection: globalThis.getSelection }
  const media = { matches: false }
  let collapsed = true
  class Node { // a seat, or something inside one
    constructor(kind, seat) { this.kind = kind; this.seat = seat; this.marked = false }
    get parentElement() { return null }
    closest(selector) { return selector === '[data-chat-flow-key]' ? this.seat ?? this : this.kind === 'link' ? this : null }
    getAttribute() { return this.kind }
    querySelector() { return this.kind === 'turn-tail' ? {} : null }
    setAttribute() { this.marked = true }
    removeAttribute() { this.marked = false }
  }
  Object.assign(globalThis, { Element: Node, matchMedia: () => media, getSelection: () => ({ isCollapsed: collapsed }) })
  try {
    const { revealFooters } = await load(`${chat}/chat/footer-reveal.ts`)
    const [mine, reply, tail] = ['user', 'assistant-step', 'turn-tail'].map(kind => new Node(kind))
    Object.assign(mine, { nextElementSibling: reply }); Object.assign(reply, { nextElementSibling: tail }); Object.assign(tail, { nextElementSibling: null })
    const on = {}
    const stop = revealFooters({ addEventListener: (name, run) => { on[name] = run }, removeEventListener() {} })
    const shown = () => [mine, tail].map(seat => seat.marked)
    const tap = target => { on.pointerover({ target }); on.pointerleave({}); on.click({ target }); return shown() }
    assert.deepEqual(tap(reply), [false, true])
    assert.deepEqual(tap(mine), [true, false], 'another message takes over')
    assert.deepEqual(tap(new Node('link', reply)), [true, false], 'a link is not a tap on the message')
    collapsed = false
    assert.deepEqual(tap(reply), [true, false], 'nor is selecting its text')
    collapsed = true
    assert.deepEqual(tap(mine), [false, false])
    media.matches = true
    on.click({ target: reply })
    assert.deepEqual(shown(), [false, false], 'with hover a click changes nothing')
    stop()
  } finally { Object.assign(globalThis, saved) }
})

test('a message is cut past 12 lines, to its first 10', async () => {
  const { cutAt, isBrief } = await load(`${chat}/chat/message-length.ts`)
  assert.deepEqual([11, 12, 13].map(lines => cutAt(lines * 24, 24)), [undefined, undefined, 240])
  assert.deepEqual(['Fix the test', 'a\nb\nc\nd\ne\nf\ng\nh', 'x'.repeat(400)].map(isBrief), [true, false, false])
})

test('a queued text keeps one line of room whatever draws it', () => {
  // Spec 0025 row 2: another plugin's text node may be a block of many lines.
  const css = readFileSync('plugins/ui/.forks/dsh-client-ui-conversation/src/client/queue/QueueDock.module.css', 'utf8')
  const rule = css.slice(css.indexOf('\n.preview {'), css.indexOf('}', css.indexOf('\n.preview {')))
  assert.match(rule, /\n {2}height: 20px;/)
  assert.match(rule, /\n {2}overflow: clip;/)
})

// Spec 0037 row 1: a compaction and a command are lines of their own between groups of steps, not steps in a card.
test('a compaction and a command stand outside step groups', async () => {
  const { compactionDefinition } = await load(`${chat}/conversation-nodes/compaction.ts`)
  const { commandDefinition } = await load(`${chat}/conversation-nodes/command.ts`)
  const location = { kind: 'turn', turn: { turn: 1, status: 'open' } }
  const at = (seq, type, data = {}) => ({ event: { seq, time: seq, type, data }, location })
  const context = (kind, matches, state) => ({ key: kind, id: kind, kind, start: matches[0], matches, state, location })
  const running = compactionDefinition.buildViewNode(context('compaction', [at(4, 'compaction/start', { compactionId: 'c' })], {}))
  assert.equal(running.data.status, 'running')
  const landed = compactionDefinition.buildViewNode(context('compaction', [at(4, 'compaction/start')], { checkpoint: at(6, 'user/message') }))
  assert.equal(landed.data.kind, 'compaction')
  const command = name => commandDefinition.buildViewNode(context('command', [at(5, 'command/run')], { command: { kind: 'command', seq: 5, time: 5, commandId: 'x', name, args: null, outcome: null } }))
  assert.equal(command('compact').kind, 'manual-compaction')
  assert.deepEqual([running, landed, command('compact'), command('goal')].map(node => node.groupTree), Array(4).fill('process'))
})

// Spec 0017 row 17: opening a folded turn's line must not put its work around the answered question.
const { answerMoves, moveAnswers } = await load(`${chat}/chat/answers-last.ts`)

test('an answered question stands under the work its closed turn folds, above the text that stays', () => {
  const text = [{ kind: 'text', text: 'Hi' }]
  const row = {
    user: { kind: 'user', groupTree: 'exchange', anchorSeq: 1 },
    line: { kind: 'turn-process', groupTree: 'turn', anchorSeq: 2 },
    q1: { kind: 'question-reply', groupTree: 'turn', anchorSeq: 5 },
    note: { kind: 'assistant-step', anchorSeq: 6, data: { step: 2, blocks: text } },
    q2: { kind: 'question-reply', groupTree: 'turn', anchorSeq: 8 },
    answer: { kind: 'assistant-step', anchorSeq: 10, data: { step: 4, blocks: text } },
    tail: { kind: 'turn-tail', groupTree: 'turn', anchorSeq: 11 },
  }
  const drawn = (list, { keep = false, defer = false, status = 'closed', reason = 'completed', latest = true, answered = true, firstReply = null } = {}) => {
    const location = { kind: 'turn', turn: { turn: 1, status, end: { data: { reason: { kind: reason } } } } }
    const turn = { turnClosed: status === 'closed', hasInterleavedInput: false, firstReplyAnchorSeq: firstReply,
      spec: { processStartSeq: 3, answerStep: answered ? 4 : null, answerAnchorSeq: answered ? 10 : null } }
    const nodes = {
      get: key => row[key] && { key, location, ...row[key] },
      processSource: () => ({ getSnapshot: () => turn }), bottomSource: () => ({ getSnapshot: () => latest }),
    }
    const entries = list.split(' ').map(name => name.startsWith('work') ? { kind: 'group', key: name }
      : name.startsWith('thought') ? { kind: 'node', key: 'answer', groupPart: 'reasoning', name } : { kind: 'node', key: name })
    return moveAnswers(entries, answerMoves(entries, nodes, keep, defer)).map(entry => entry.name ?? entry.key).join(' ')
  }
  const turn = 'user line work1 q1 work2 answer tail'
  assert.equal(drawn(turn), 'user line work1 work2 q1 answer tail')
  assert.equal(drawn('user line work1 q1 thought answer tail'), 'user line work1 thought q1 answer tail')
  assert.equal(drawn('user line work1 q1 work2 q2 work3 answer tail'), 'user line work1 work2 work3 q1 q2 answer tail')
  assert.equal(drawn('user line work1 q1 work2 tail', { answered: false }), 'user line work1 work2 q1 tail')
  // Another reply folds with the work, or stays with the card above it; what follows a kept reply never folds.
  const two = 'user line work1 q1 work2 note work3 q2 work4 answer tail'
  assert.equal(drawn(two), 'user line work1 work2 note work3 work4 q1 q2 answer tail')
  assert.equal(drawn(two, { keep: true, firstReply: 6 }), 'user line work1 work2 q1 note work3 q2 work4 answer tail')
  // Work that does not fold: a running turn, a stopped one, the latest one until the next message.
  assert.equal(drawn(turn, { status: 'open' }), turn)
  assert.equal(drawn(turn, { reason: 'aborted' }), turn)
  assert.equal(drawn(turn, { defer: true }), turn)
  assert.equal(drawn(turn, { defer: true, latest: false }), 'user line work1 work2 q1 answer tail')
})
