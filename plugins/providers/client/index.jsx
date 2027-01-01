// Browser half of Providers: the page Models in dsh's settings, and what is left in the model menu and beside the account.
import kitCss from '../../../kit/kit.css'
import { wear } from '../../../kit/kit.jsx'
import { sectionOpener } from '../../../kit/page.js'
import css from './page.css'
import { Left } from './Left.jsx'
import { BEFORE, dshModels } from './dsh.js'
import { Back, Icon, Moved, Page } from './Page.jsx'
import { menuCss } from './say.js'
import { Spent } from './Spent.jsx'
import { openSource, spentOf } from './source.js'

const NS = 'hookah-providers', MODULE = 'hookah.settings.module', SECTION = 'settings.section', FOOTER = 'settings.models.footer', ICON = 'settings.section.icon', FOOT = 'sidebar.footer.action', SPENT = 'hookah.panel.spent'

export const inject = ['slots', 'sessions']

export function apply(ctx) {
  ctx.effect(() => wear(NS, `${kitCss}\n${css}`), 'hookah-providers: styles')
  ctx.effect(() => {
    const source = openSource()
    // dsh marks each provider's group in its model menu; a style writes beside the name and touches nothing.
    let take
    const stop = source.watch(state => { const next = menuCss(state); take?.(); take = next === '' ? undefined : wear(`${NS}-menu`, next) })
    // The same id as dsh's own section with a lower number: dsh shows this one, and its own again once this one is gone (0177 row 10).
    let tab, ours, leaving
    const show = () => { ours ??= ctx.slots.inject(SECTION, () => ctx.slots.register({ name: SECTION, id: 'models', order: 10, priority: BEFORE, label: () => 'Models', inject: () => ({ source, dsh: dshModels(ctx.slots), advanced, asked: () => { const was = tab; tab = undefined; return was } }) }, Page)) }
    const hide = () => { ours?.(); ours = undefined }
    // dsh's page has the way back only once it has read its settings; where it cannot, ours comes back by itself.
    const advanced = () => { const known = dshModels(ctx.slots) !== undefined; hide(); clearTimeout(leaving); if (known) leaving = setTimeout(show, 5000) }
    const back = { now: show, stay: () => clearTimeout(leaving), leave: () => { clearTimeout(leaving); leaving = setTimeout(show, 300) } }
    show()
    const footer = ctx.slots.inject(FOOTER, () => ctx.slots.register({ name: FOOTER, id: NS, inject: () => ({ back }) }, Back))
    const icon = ctx.slots.inject(ICON, () => ctx.slots.register({ name: ICON, id: 'models' }, Icon))
    const moved = ctx.slots.inject(MODULE, () => ctx.slots.register({ name: MODULE, id: NS, inject: () => ({ opener: () => sectionOpener(ctx.slots, 'models') }) }, Moved))
    const foot = ctx.slots.inject(FOOT, () => ctx.slots.register({ name: FOOT, id: NS, order: 100, inject: () => ({ source, opener: () => sectionOpener(ctx.slots, 'models', () => { tab = 'providers' }) }) }, Left))
    /** dsh reads a subagent through the session that started it, which lists it. */
    const read = async id => {
      const [parent] = Object.entries(ctx.sessions.list.getSnapshot().projectionsBySession).find(([, { values }]) => values?.subagentCatalog?.some(entry => entry.id === id)) ?? []
      return parent && spentOf(id, parent)
    }
    const spent = ctx.slots.inject(SPENT, () => ctx.slots.register({ name: SPENT, id: NS, inject: () => ({ read }) }, Spent))
    return () => { clearTimeout(leaving); hide(); footer?.(); icon?.(); moved?.(); foot?.(); spent?.(); stop(); take?.(); source.stop() }
  }, 'hookah-providers: page')
}
