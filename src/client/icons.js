// Lucide drawings in dsh's icon sprite (spec 0001 P9). ui-theme renders every
// product icon as <symbol id="dsw-icon-<glyph>-<weight>"> in
// svg[data-dsh-icon-sprite] and replaces the element when a theme brings its own
// drawing, so a glyph the active theme draws is left alone and a re-created
// stock symbol is swapped again. Disposal puts dsh's drawings back.
import LUCIDE from 'virtual:lucide'

const STROKE = { regular: 1.75, medium: 2 }
const ROOT = { viewBox: '0 0 24 24', stroke: 'currentColor', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }

export function installIcons(ctx) {
  ctx.effect(() => {
    const saved = new Map() // swapped symbol -> [its dsh attributes, its dsh children]
    const sync = () => {
      const sprite = document.querySelector('svg[data-dsh-icon-sprite]')
      if (sprite !== spriteSeen) watch(sprite)
      if (!sprite) return
      const themed = ctx.theme.getTheme().active.icons ?? {}
      const byId = new Map([...sprite.children].map(el => [el.id, el]))
      for (const symbol of saved.keys()) if (!symbol.isConnected) saved.delete(symbol)
      for (const [glyph, { body, fill }] of Object.entries(LUCIDE)) {
        for (const [weight, stroke] of Object.entries(STROKE)) {
          const id = `dsw-icon-${glyph}-${weight}`
          const symbol = byId.get(id)
          if (!symbol || saved.has(symbol) || id in themed) continue
          saved.set(symbol, [[...symbol.attributes].map(a => [a.name, a.value]), symbol.innerHTML])
          for (const { name } of [...symbol.attributes]) if (name !== 'id') symbol.removeAttribute(name)
          for (const [k, v] of Object.entries({ ...ROOT, fill: fill ? 'currentColor' : 'none', 'stroke-width': stroke })) symbol.setAttribute(k, v)
          symbol.innerHTML = body
        }
      }
    }
    // The body watch finds a re-mounted sprite; the sprite watch finds re-created symbols.
    let spriteSeen = null
    const spriteWatch = new MutationObserver(sync)
    const watch = sprite => {
      spriteSeen = sprite
      spriteWatch.disconnect()
      if (sprite) spriteWatch.observe(sprite, { childList: true })
    }
    const bodyWatch = new MutationObserver(() => { if (document.querySelector('svg[data-dsh-icon-sprite]') !== spriteSeen) sync() })
    bodyWatch.observe(document.body, { childList: true })
    sync()
    return () => {
      bodyWatch.disconnect()
      spriteWatch.disconnect()
      for (const [symbol, [attributes, children]] of saved) {
        if (!symbol.isConnected) continue
        for (const { name } of [...symbol.attributes]) symbol.removeAttribute(name)
        for (const [k, v] of attributes) symbol.setAttribute(k, v)
        symbol.innerHTML = children
      }
    }
  }, 'claude-ui: Lucide icons')
}
