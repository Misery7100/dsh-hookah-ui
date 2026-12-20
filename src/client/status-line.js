// Second line of a sidebar session row (spec 0001 P2, p2#4). English only.

const UNITS = [[60, 'min'], [24, 'h'], [30, 'd'], [12, 'mo'], [Infinity, 'y']]

/** "5min ago", "3h ago", ... in dsh's own units; "now" under a minute; "" without a time. */
export function ago(updatedAt, now) {
  if (!updatedAt) return ''
  let n = Math.floor((now - updatedAt) / 60000)
  if (n < 1) return 'now'
  for (const [size, unit] of UNITS) {
    if (n < size) return `${n}${unit} ago`
    n = Math.floor(n / size)
  }
}

const PENDING = { 'approval': 'Waiting for approval', 'plan-review': 'Plan awaiting review', 'question': 'Waiting for answer' }

/** Status words for one session, from useSessionStatus's entry and the catalog's updatedAt. */
export function statusLine(status, updatedAt, now) {
  const when = ago(updatedAt, now)
  const pending = PENDING[status?.pendingInteraction?.kind]
  if (pending) return pending
  if (status?.running) return ['Running', when].filter(Boolean).join(' · ')
  if (status?.completionUnread) return [status.completionFailed ? 'Run failed' : 'Unread', when].filter(Boolean).join(' · ')
  return when
}
