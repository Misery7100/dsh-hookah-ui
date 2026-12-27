// Spec 0036 row 13: earlier messages come by themselves until the screen is full, also for a reader who is at the end.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const out = await build({ entryPoints: ['plugins/ui/.forks/dsh-client-ui-chat/src/client/chat/use-chat-navigation.ts'], bundle: true, format: 'esm', write: false, external: ['react'] })
const { ChatNavigation } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text.replace(/import \{[^}]*\} from "react";/, 'const useLayoutEffect = () => {}, useState = () => []')).toString('base64')}`)

/** Pages of 100px on a screen; `run` plays frames until nothing more is asked for. */
const chat = ({ screen, pages, following = true, mode = 'preserve', pending = false }) => {
  let frame, shown = 1, asked = 0
  globalThis.requestAnimationFrame = f => { frame = f; return 1 }
  globalThis.cancelAnimationFrame = () => { frame = undefined }
  const held = []
  const viewport = {
    historyShown: () => shown * 100 < screen, confirmHistoryStart: () => true, historyConsumption: () => mode, beginHistoryPrepend: () => { held.push(shown); return true },
    beginPreserving: () => { held.push(shown) }, stopPreserving() { held.length = 0 }, cancelHistoryPrepend() {}, preserving: true,
  }
  const input = status => ({ firstSeq: 100 - shown, hasMore: shown < pages, loadingOlder: false, historyLoadStatus: status, isOpen: true,
    loadOlder: () => { asked++; put('pendingConsumption') }, consumeOlder: () => { shown++; put('idle'); return true } })
  const navigation = new ChatNavigation(viewport, { followingTail: following, pending, pauseFollowing() {} }, input('idle'), () => {})
  const put = status => { queueMicrotask(() => { navigation.setInput(input(status)); navigation.requestHistoryCheck() }) }
  return { held, run: async () => {
    navigation.requestHistoryCheck()
    for (let i = 0; i < 100; i++) { const f = frame; frame = undefined; f?.(); await null; await null }
    return { shown, asked }
  } }
}

test('at the end pages come until the screen is full, and then no more', async () => {
  for (const mode of ['preserve', 'prepend']) {
    const at = chat({ screen: 450, pages: 20, mode })
    at.held.push('left by a jump')
    assert.deepEqual(await at.run(), { shown: 5, asked: 4 })
    assert.deepEqual(at.held, [], `the reader stays at the end, not where the messages were: ${mode}`)
  }
  assert.deepEqual(await chat({ screen: 450, pages: 20, pending: true }).run(), { shown: 1, asked: 0 }, 'nothing while a scroll away from the end is not measured yet')
  assert.deepEqual(await chat({ screen: 450, pages: 3 }).run(), { shown: 3, asked: 2 }, 'or until there are none')
  assert.deepEqual(await chat({ screen: 90, pages: 20 }).run(), { shown: 1, asked: 0 }, 'a full screen asks for nothing')
})

test('further up they come as before, and what is read stays in its place', async () => {
  const at = chat({ screen: 450, pages: 3, following: false })
  await at.run()
  assert.equal(at.held.length, 2)
})
