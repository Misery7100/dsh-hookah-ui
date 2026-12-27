// The small charts: seven days of spend as bars, and a share as a meter. The same numbers stand in the label for a screen reader.
import { dayLabel, money, weekday } from './state.js'

const height = (value, max) => ({ height: `${max > 0 && value > 0 ? Math.max(4, 100 * value / max) : 2}%` })
const told = (days, part) => days.map(day => `${dayLabel(day.day)} ${money(day.cost)}${part?.(day) ?? ''}`).join(', ')

/** Seven bars in a line of text, today's in the accent. */
export function Week({ days, label }) {
  const max = Math.max(0, ...days.map(day => day.cost))
  return <span className="hui-pj-week" role="img" aria-label={`${label}: ${told(days)}`} title={told(days.slice(-1))}>
    {days.map(day => <i key={day.day} style={height(day.cost, max)} />)}
  </span>
}

/** Seven days, each the threads' spend on top of the coordinator's; pointing at a day shows its numbers. */
export function Days({ days, label, parts }) {
  const max = Math.max(0, ...days.map(day => day.cost)), split = day => ` (${parts.map(part => part.name(part.of(day))).join(' · ')})`
  return <div className="hui-pj-days" role="img" aria-label={`${label}: ${told(days, split)}`}>
    {days.map(day => <div key={day.day} title={`${dayLabel(day.day)}: ${money(day.cost)}\n${parts.map(part => part.name(part.of(day))).join('\n')}`}>
      <div className="hui-pj-bar">{parts.map((part, k) => part.of(day) > 0 && <i key={k} data-part={k} style={height(part.of(day), max)} />)}</div>
      <span>{weekday(day.day, 'narrow')}</span>
    </div>)}
  </div>
}

/** How much of a limit is used: amber from `soft`, red at `cap`. */
export const Meter = ({ value, limit, level }) => <div className="hui-pj-meter" data-level={level}><i style={{ width: `${Math.min(100, 100 * value / limit)}%` }} /></div>
export const levelOf = (value, limit) => limit === undefined ? undefined : value >= limit ? 'cap' : value >= 0.8 * limit ? 'soft' : undefined

/** One figure with its words. */
export const Figure = ({ value, level, children }) => <p className="hui-pj-figure"><b data-level={level}>{value}</b> <span>{children}</span></p>
