// Browser half of Providers: the page in the settings, and what is left in the model menu.
import kitCss from '../../../kit/kit.css'
import { wear } from '../../../kit/kit.jsx'
import css from './page.css'
import { Settings } from './Settings.jsx'
import { menuCss } from './say.js'
import { openSource } from './source.js'

const NS = 'hookah-providers', MODULE = 'hookah.settings.module'

export const inject = ['slots']

export function apply(ctx) {
  ctx.effect(() => wear(NS, `${kitCss}\n${css}`), 'hookah-providers: styles')
  ctx.effect(() => {
    const source = openSource()
    // dsh marks each provider's group in its model menu; a style writes beside the name and touches nothing.
    let take
    const stop = source.watch(state => { const next = menuCss(state); take?.(); take = next === '' ? undefined : wear(`${NS}-menu`, next) })
    const settings = ctx.slots.inject(MODULE, () => ctx.slots.register({ name: MODULE, id: NS, inject: () => ({ source }) }, Settings))
    return () => { settings?.(); stop(); take?.(); source.stop() }
  }, 'hookah-providers: page')
}
