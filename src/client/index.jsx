import { useEffect, useState } from 'react'
import css from './styles.css'
import { statusLine } from './status-line.js'
import { installIcons } from './icons.js'

export const inject = ['slots']

const Icon = ({ children }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

// Brand cells shadow the shipped DeepSeek mark and wordmark (row 6, p2#2).
const BrandMark = () => <Icon><rect x="2" y="3" width="12" height="10" rx="2" /><path d="M2 6h12" /></Icon>
const BrandName = () => <span data-claude-ui-brand="">dsh</span>

// Search nav row under New session; opens the stock Workspaces search (p2#3).
function SearchLayer({ children }) {
  const open = () => document.querySelector('[data-sidebar-workspace-header] button[aria-expanded]')?.click()
  return (
    <>
      {children}
      <button type="button" data-claude-ui-search="" onClick={open}>
        <Icon><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5 14 14" /></Icon>
        <span>Search</span>
      </button>
    </>
  )
}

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
  cell('sidebar.brand.mark', { priority: -1 }, BrandMark)
  cell('sidebar.brand.name', { priority: -1 }, BrandName)
  cell('sidebar.session.action', { id: 'claude-ui-search' }, SearchLayer)
  cell('sidebar.session.row.trailing', { id: 'claude-ui-status', order: -1 }, StatusLine)
}
