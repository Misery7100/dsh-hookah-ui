// Browser half of Providers: the page in the settings, and what is left in the model menu and beside the account.
import kitCss from '../../../kit/kit.css'
import { wear } from '../../../kit/kit.jsx'
import { pageOpener } from '../../../kit/page.js'
import css from './page.css'
import { Left } from './Left.jsx'
import { Settings } from './Settings.jsx'
import { menuCss } from './say.js'
import { Spent } from './Spent.jsx'
import { openSource, spentOf } from './source.js'

const NS = 'hookah-providers', MODULE = 'hookah.settings.module', FOOT = 'sidebar.footer.action', SPENT = 'hookah.panel.spent'

export const inject = ['slots', 'sessions']

export function apply(ctx) {
  ctx.effect(() => wear(NS, `${kitCss}\n${css}`), 'hookah-providers: styles')
  ctx.effect(() => {
    const source = openSource()
    // dsh marks each provider's group in its model menu; a style writes beside the name and touches nothing.
    let take
    const stop = source.watch(state => { const next = menuCss(state); take?.(); take = next === '' ? undefined : wear(`${NS}-menu`, next) })
    const settings = ctx.slots.inject(MODULE, () => ctx.slots.register({ name: MODULE, id: NS, inject: () => ({ source }) }, Settings))
    const foot = ctx.slots.inject(FOOT, () => ctx.slots.register({ name: FOOT, id: NS, order: 100, inject: () => ({ source, opener: () => pageOpener(ctx.slots, NS) }) }, Left))
    /** dsh reads a subagent through the session that started it, which lists it. */
    const read = async id => {
      const [parent] = Object.entries(ctx.sessions.list.getSnapshot().projectionsBySession).find(([, { values }]) => values?.subagentCatalog?.some(entry => entry.id === id)) ?? []
      return parent && spentOf(id, parent)
    }
    const spent = ctx.slots.inject(SPENT, () => ctx.slots.register({ name: SPENT, id: NS, inject: () => ({ read }) }, Spent))
    return () => { settings?.(); foot?.(); spent?.(); stop(); take?.(); source.stop() }
  }, 'hookah-providers: page')
}
