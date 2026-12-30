// The figures of Projects and their small charts (0169). The same numbers stand in the label for a screen reader.
import { dayLabel, money, weekday } from './state.js'

const told = days => days.map(day => `${dayLabel(day.day)} ${money(day.cost)}`).join(', ')

/** Seven capsules, each filled by what its day cost, today's in blue. */
export function Week({ days, label }) {
  const max = Math.max(0, ...days.map(day => day.cost))
  return <span className="hui-pj-week" role="img" aria-label={`${label}: ${told(days)}`}>
    {days.map(day => <i key={day.day} title={`${dayLabel(day.day)}: ${money(day.cost)}`}>{day.cost > 0 && <b style={{ height: `${100 * day.cost / max}%` }} />}</i>)}
  </span>
}

/** How much of a limit is used: amber from 80%, red at it. */
export const levelOf = (value, limit) => !(limit > 0) ? undefined : value >= limit ? 'cap' : value >= 0.8 * limit ? 'soft' : undefined

/** A share of a limit as a line; the numbers stand over it. */
export const Meter = ({ value, limit }) => <span className="hui-pj-bar hui-pj-meter" data-level={levelOf(value, limit)} aria-hidden="true">{value > 0 && <i style={{ width: `${Math.min(100, 100 * value / limit)}%` }} />}</span>

/** How far something is that ends, such as a clone. */
export const Progress = ({ label, percent }) => <span className="hui-pj-bar hui-pj-meter" role="progressbar" aria-label={label} aria-valuenow={percent}><i style={{ width: `${percent}%` }} /></span>

/** The names under a week's bars, which its label tells already. */
export const Weekdays = ({ days }) => <span className="hui-pj-weekdays" aria-hidden="true">{days.map(({ day }) => <span key={day}>{weekday(day, 'short')}</span>)}</span>

/** One figure: its name, and the number with a few words. */
export const Cell = ({ name, value, words }) => <div className="hui-pj-cell">
  <div className="hui-pj-what">{name}</div>
  <div className="hui-pj-figure"><b>{value}</b>{words && <> <span>{words}</span></>}</div>
</div>

export const Strip = ({ label, children }) => <div className="hui-pj-strip" role="group" aria-label={label}>{children}</div>
