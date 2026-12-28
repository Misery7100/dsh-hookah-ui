// The strip of figures on top of both pages, and its small charts. The same numbers stand in the label for a screen reader.
import { dayLabel, money } from './state.js'

const height = (value, max) => ({ height: `${max > 0 && value > 0 ? Math.max(4, 100 * value / max) : 2}%` })
const told = days => days.map(day => `${dayLabel(day.day)} ${money(day.cost)}`).join(', ')

/** Seven bars in a line of text, today's in blue. */
export function Week({ days, label }) {
  const max = Math.max(0, ...days.map(day => day.cost))
  return <span className="hui-pj-week" role="img" aria-label={`${label}: ${told(days)}`}>
    {days.map(day => <i key={day.day} title={`${dayLabel(day.day)}: ${money(day.cost)}`} style={height(day.cost, max)} />)}
  </span>
}

/** How much of a limit is used: amber from 80%, red at it. */
export const levelOf = (value, limit) => !(limit > 0) ? undefined : value >= limit ? 'cap' : value >= 0.8 * limit ? 'soft' : undefined

/** A share of a limit as a ring; the numbers stand beside it. */
export const Ring = ({ value, limit }) => <svg className="hui-pj-ring" data-level={levelOf(value, limit)} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
  <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="9" pathLength="100" strokeDasharray={`${Math.min(100, 100 * value / limit)} 100`} transform="rotate(-90 12 12)" /></svg>

/** One figure: its name, the number with a few words, and a small chart or a button at the end. */
export const Cell = ({ name, value, words, level, about, children }) => <div className="hui-pj-cell" title={about}>
  <div className="hui-pj-what">{name}</div>
  <div className="hui-pj-said"><b data-level={level}>{value}</b>{words && <> <span>{words}</span></>}</div>
  {children}
</div>

export const Strip = ({ label, children }) => <div className="hui-pj-strip" role="group" aria-label={label}>{children}</div>
