import { useEffect, useState } from 'react'
import css from './styles.css'
import icon from '../../icon.svg'
import { statusLine } from './status-line.js'
import { installIcons } from './icons.js'
import { HookahMark, HookahName, PixelHookah } from './brand.jsx'
import { brandTab } from './tab.js'
import { watchWork, workCss } from './work.js'
import { watchSheets } from './sheets.js'

export const inject = ['slots']

// One clock for every row's relative time; it runs only while a row is mounted.
const listeners = new Set()
let timer
function useMinute() {
  const [t, set] = useState(Date.now)
  useEffect(() => {
    listeners.add(set)
    timer ??= setInterval(() => { const n = Date.now(); listeners.forEach(f => f(n)) }, 60000)
    return () => {
      listeners.delete(set)
      if (!listeners.size) { clearInterval(timer); timer = undefined }
    }
  }, [])
  return t
}

// Line 2 of a session row (p2#4).
function StatusLine({ sessionId, useSessionStatus, useSessions }) {
  const status = useSessionStatus(map => map.get(sessionId))
  const updatedAt = useSessions(list => list.byId[sessionId]?.updatedAt)
  return <span data-hookah-ui-status="">{statusLine(status, updatedAt, useMinute())}</span>
}

export function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement
    const style = document.createElement('style')
    style.dataset.plugin = 'hookah-ui'
    style.textContent = css + workCss
    root.dataset.hookahUi = ''
    document.head.appendChild(style)
    return () => {
      style.remove()
      delete root.dataset.hookahUi
    }
  }, 'hookah-ui scope')
  ctx.inject(['theme'], installIcons)
  ctx.effect(() => watchWork(), 'hookah-ui working group')
  ctx.effect(() => watchSheets(), 'hookah-ui sheets')
  ctx.effect(() => brandTab(icon), 'hookah-ui browser tab')

  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component))
  cell('sidebar.session.row.trailing', { id: 'hookah-ui-status', order: -1 }, StatusLine)
  // Spec 0013 row 1: the hookah shadows dsh-client-ui-brand-official's whale (priority 0) in every
  // build profile. The frame reads useTheme, which ui-theme publishes before it provides `theme`.
  cell('sidebar.brand.mark', { priority: -1 }, HookahMark)
  cell('sidebar.brand.name', { priority: -1 }, HookahName)
  ctx.inject(['theme'], c => c.slots.inject('conversation.hero.frame', () =>
    c.slots.register({ name: 'conversation.hero.frame', id: 'pixel-whale', priority: -1 }, PixelHookah)))
}
