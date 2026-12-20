import { useEffect, useState } from 'react'
import css from './styles.css'
import { statusLine } from './status-line.js'
import { installIcons } from './icons.js'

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
  return <span data-claude-ui-status="">{statusLine(status, updatedAt, useMinute())}</span>
}

export function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement
    const style = document.createElement('style')
    style.dataset.plugin = 'claude-ui'
    style.textContent = css
    root.dataset.claudeUi = ''
    document.head.appendChild(style)
    return () => {
      style.remove()
      delete root.dataset.claudeUi
    }
  }, 'claude-ui scope')
  ctx.inject(['theme'], installIcons)

  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component))
  cell('sidebar.session.row.trailing', { id: 'claude-ui-status', order: -1 }, StatusLine)
}
