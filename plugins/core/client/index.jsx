import kitCss from '../../../kit/kit.css'
import css from './settings.css'
import icon from '../../../icon.svg'
import { pluginSource } from './plugins.js'
import { Settings } from './settings.jsx'

export const inject = ['slots']

/* global PLUGINS -- written by build.mjs */
export function apply(ctx) {
  ctx.effect(() => {
    const style = document.createElement('style')
    style.dataset.plugin = 'hookah-harness'
    style.textContent = kitCss + css
    document.head.appendChild(style)
    return () => style.remove()
  }, 'hookah-harness styles')
  const source = pluginSource(PLUGINS)
  // The look keeps the settings of the sidebar's modes, which are more than one plugin's (0163 row 13).
  let look
  const told = new Set(), tell = () => { for (const listener of told) listener() }
  const modes = { getSnapshot: () => look?.getSnapshot(), subscribe: listener => { told.add(listener); return () => { told.delete(listener) } } }
  ctx.inject(['configForms'], c => c.effect(() => {
    look = c.configForms.get('hookah-ui')
    const stop = look.subscribe(tell)
    tell()
    return () => { stop(); look = undefined; tell() }
  }, 'hookah-harness: settings of the modes'))
  // For who may manage plugins: another reader could neither switch nor change anything on this page.
  ctx.inject(['remote', 'remote:pluginManager', 'remoteAccess'], c => {
    c.remoteAccess.whenAccess('pluginManager/setPluginEnabled', () => {
      const stops = [
        source.open(c.remote.pluginManager, listener => {
          const offs = [c.remote.$on('plugin-manager/changed', listener), c.on('connection/reset', listener)]
          return () => { for (const off of offs) off() }
        }),
        c.slots.inject('settings.section', () => c.slots.register({
          // After dsh's own pages (account -10 to remote connection 25).
          name: 'settings.section', id: 'hookah-harness', order: 50, label: () => 'Hookah Harness',
          children: { 'hookah.settings.module': { kind: 'list', scope: 'root' } },
          inject: () => ({ hooks: { plugins: source.face, modes }, plugins: PLUGINS, set: source.set, setMode: (field, value) => look.set(field, value) }),
        }, Settings)),
        c.slots.inject('settings.section.icon', () => c.slots.register({ name: 'settings.section.icon', id: 'hookah-harness' },
          ({ size = 16 }) => <img src={icon} width={size} height={size} alt="" />)),
      ]
      return () => { for (const stop of stops) stop() }
    })
  })
}
