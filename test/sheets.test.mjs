// Spec 0029 row 6: what closes a phone's sheet.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watchSheets } from '../src/client/sheets.js'

test('a tap beside a sheet and a drag down from its grip close it, and nothing else does', () => {
  const saved = { matchMedia: globalThis.matchMedia, PointerEvent: globalThis.PointerEvent, setTimeout: globalThis.setTimeout, visualViewport: globalThis.visualViewport }
  const phone = { matches: true }, later = []
  const view = { on: {}, addEventListener(name, run) { this.on[name] = run }, removeEventListener(name) { delete this.on[name] } }
  Object.assign(globalThis, { matchMedia: () => phone, PointerEvent: class {}, setTimeout: (run, _, ...args) => { later.push(() => run(...args)) }, visualViewport: view, innerHeight: 760 })
  const layer = (name, overlay = false) => {
    const self = { name, style: {}, closest: selector => selector === '[data-composer-overlay]' ? (overlay ? {} : null) : self, getBoundingClientRect: () => ({ top: 400 }), dispatchEvent: () => { pressed.push(name) } }
    self.style = { setProperty: (key, value) => { self.style[key] = value }, removeProperty: key => { delete self.style[key] } }
    return self
  }
  const meta = { content: 'width=device-width, initial-scale=1', getAttribute() { return this.content }, setAttribute(_, value) { this.content = value } }
  const pressed = [], on = {}, sheets = [], root = layer('html')
  const doc = { body: layer('page'), documentElement: root, querySelectorAll: () => sheets, querySelector: () => meta, addEventListener: (name, run) => { on[name] = run }, removeEventListener: name => { delete on[name] } }
  const stop = watchSheets(doc)
  try {
    assert.equal(meta.content, 'width=device-width, initial-scale=1, interactive-widget=resizes-content')
    const menu = layer('menu'), row = { closest: () => menu }
    const closes = () => pressed.splice(0).join()
    const click = (target, clientY) => { on.click({ target, clientY, stopPropagation() {} }); return closes() }
    assert.equal(click(menu, 200), 'page')
    assert.equal(click(menu, 500), '', 'the sheet\'s own padding')
    assert.equal(click(row, 200), '')

    let prevented
    const drag = (target, from, to, last = 'touchend') => {
      prevented = false
      on.touchstart({ target, touches: [{ clientY: from }] })
      if (to !== from) on.touchmove({ touches: [{ clientY: to }] })
      const moved = menu.style.translate
      on[last]({ type: last, touches: [], cancelable: true, preventDefault: () => { prevented = true } })
      return [moved, closes(), menu.style.translate]
    }
    assert.deepEqual(drag(menu, 200, 200), [undefined, 'page', undefined], 'a finger beside it: iOS sends no click')
    assert.equal(prevented, true, 'and the page under it gets none')
    assert.deepEqual(drag(menu, 200, 300), [undefined, '', undefined], 'a swipe beside it is no tap')
    assert.deepEqual(drag(menu, 410, 500), ['0 90px', 'page', '0 90px'], 'it leaves from under the finger')
    later.splice(0).forEach(run => run())
    assert.equal(menu.style.translate, undefined, 'one that stays goes back')
    assert.deepEqual(drag(menu, 410, 440), ['0 30px', '', undefined], 'a short pull lets it back')
    assert.deepEqual(drag(menu, 410, 500, 'touchcancel'), ['0 90px', '', undefined])
    assert.deepEqual(drag(row, 450, 600), [undefined, '', undefined], 'below the grip its rows scroll')
    on.touchstart({ target: menu, touches: [{ clientY: 410 }] })
    on.touchmove({ touches: [{ clientY: 450 }] })
    on.touchstart({ target: menu, touches: [{ clientY: 410 }, { clientY: 500 }] })
    assert.equal(menu.style.translate, undefined, 'a second finger ends the drag')

    const panel = layer('panel')
    sheets.push(panel)
    assert.equal(click(menu, 200), 'panel', 'a menu over the panel closes alone')
    assert.equal(click(panel, 200), 'page')
    const list = layer('suggestions', true)
    assert.equal(click(list, 200), '', 'what the field suggests is no sheet')
    assert.deepEqual(drag(list, 410, 600), [undefined, '', undefined])

    Object.assign(view, { scale: 1, height: 460, offsetTop: 0 }); view.on.resize()
    assert.equal(root.style['--hui-keyboard'], '300px')
    Object.assign(view, { scale: 2, height: 230 }); view.on.resize()
    assert.equal(root.style['--hui-keyboard'], '0px', 'zooming in is no keyboard')

    phone.matches = false
    assert.equal(click(menu, 200), '', 'wider windows keep dsh\'s menus')
    assert.deepEqual(drag(menu, 410, 500), [undefined, '', undefined])
    stop()
    assert.deepEqual([...Object.keys(on), ...Object.keys(view.on)], [])
    assert.equal(meta.content, 'width=device-width, initial-scale=1')
  } finally { Object.assign(globalThis, saved) }
})
