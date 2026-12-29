// Spec 0036 row 11: the page's first frame, from the server half's rows to where its parts stand.
import { readCss } from '../../../build/css.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { place } from '../splash/place.js'
import { tokenOf } from '../../../build/splash.mjs'
import { apply } from '../host/index.js'

// Measured in dsh: the start screen and a session with its docked panel at 1440x900, and what stood there in other windows.
const saved = { w: 1440, h: 900, side: 280, mark: [16, 10], input: [536.5, 450, 640, 44], round: 14 }
const session = { ...saved, input: [310.5, 816, 792, 44] }
const near = (is, was, by = 9) => assert.ok(is.every((n, i) => Math.abs(n - was[i]) <= by), `${is.map(Math.round)} is not ${was}`)

test('the frame stands where it was left while the window and its sidebar are the same', () => {
  assert.deepEqual(place(saved, null, 1440, 900), { sure: true, side: 280, mark: [16, 10], name: true, round: 14, input: saved.input })
  assert.equal(place({ ...saved, side: 300 }, { sidebar: 300 }, 1440, 900).sure, true)
  // dsh starts with the sidebar open, also when it was closed by hand.
  const closed = place({ ...saved, side: 56 }, { sidebar: 0 }, 1440, 900)
  assert.deepEqual([closed.sure, closed.side, closed.name], [false, 280, true])
})

test('in a window of another size it stands about where dsh will put it', () => {
  near(place(saved, null, 1100, 700).input, [349, 350, 640, 44], 21)
  near(place(saved, null, 1680, 950).input, [657, 475, 640, 44])
  near(place(session, null, 1680, 950).input, [430, 866, 792, 44])
  const rail = place(session, null, 900, 700)
  assert.deepEqual([rail.sure, rail.side, rail.name], [false, 56, false], 'below 1024px dsh starts with the rail')
  near(rail.input, [80, 616, 512, 44], 12)
  assert.equal(place(session, null, 1440, 700).input[1], 616, 'in a session it stays at the end of the window')
  assert.equal(place({ ...session, side: 56, w: 900 }, { sidebar: 320 }, 1440, 900).side, 320, 'and the other way round, at the width dsh keeps')
})

test('without a frame, or with one that does not fit, dsh\'s own measures', () => {
  for (const nothing of [null, undefined, 'x', {}, { ...saved, input: [1, 2, 3] }, { ...saved, side: 'wide' }, { ...saved, input: [1, 2, 3, null] }]) {
    assert.deepEqual(place(nothing, undefined, 1440, 900), { sure: false, side: 280, mark: [16, 10], name: true, round: 14, input: [540, 450, 640, 44] })
  }
  near(place(null, 'x', 900, 700).input, [158, 350, 640, 44])
  const phone = place(saved, null, 390, 844)
  assert.deepEqual(phone, { sure: false, side: 0, name: false, round: 24, input: [16, 664, 358, 48] }, 'a wide window\'s frame says nothing about a phone')
  for (const [w, h] of [[768, 400], [1024, 600], [320, 480], [3840, 2160]]) for (const from of [null, saved, session]) {
    const { side, input: [x, , wide] } = place(from, null, w, h)
    assert.ok(x >= side && x + wide <= w && wide > 0, `${w}x${h}: ${x} ${wide}`)
  }
})

test('the server half puts it first into dsh\'s page, in the interface\'s colours', () => {
  const on = {}, table = [{ kind: 'script', placement: 'body', text: 'dsh' }]
  apply({ inject() {}, get() {}, on: (name, f) => { on[name] = f } })
  on['webserver/index-inject'](table)
  assert.deepEqual(table.map(row => row.kind), ['style', 'html', 'script', 'script'], 'before dsh\'s scripts, which hold the page back')
  const [style, html, script] = table, styles = readCss('plugins/ui/client/styles.css')
  assert.ok(!style.text.includes('</style') && !script.text.includes('</script'))
  for (const name of ['--dsw-alias-bg-base', '--dsw-specific-sidebar-fill', '--dsw-specific-input-major', '--hui-field-ring', '--hui-field-shade']) {
    const { light, dark } = tokenOf(styles, name)
    assert.ok(style.text.includes(`light-dark(${light},${dark})`), name)
  }
  assert.ok(html.html.startsWith('<div id="hookah-ui-splash"') && html.html.includes('Loading plugins…'))
})
