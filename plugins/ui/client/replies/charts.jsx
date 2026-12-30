// Spec 0031 row 4: line, columns and bars, drawn without measuring the page. The lines are an SVG stretched over the plot
// with strokes that keep their width; labels, dots and the value box are HTML placed in percent of it.
import { useState } from 'react'
import { axis, every, plain, series } from './parse.js'

const PLOT = 118 // px, the plot's height in reply.css
const has = v => v !== undefined && !Number.isNaN(v)
const longest = texts => texts.reduce((a, b) => a.length > b.length ? a : b)
const legend = (names, dashed) => <div className="hui-r-legend" data-dashed={dashed ? '' : undefined}>{names.map((name, s) => <span key={s} data-series={s}>{name}</span>)}</div>

/** What to call a chart that has no title: its only series. */
export const chartTitle = part => part.title || (({ names }) => names.length === 1 ? names[0] : '')(series(part.rows))

/** A line chart, or upright bars over the same axis and names. */
export function Chart({ part }) {
  const columns = part.kind === 'columns'
  const [at, setAt] = useState()
  const { names, points } = series(part.rows)
  const { values: scale, labels: marks } = axis(points.flatMap(point => point.texts.slice(0, names.length)), columns)
  const low = scale[0], high = scale.at(-1)
  // ponytail: points stand at equal distances; dates with gaps between them would need a time scale.
  const x = i => columns ? (i + 0.5) / points.length * 100 : points.length > 1 ? i / (points.length - 1) * 100 : 50
  const y = v => (high - v) / (high - low) * 100
  const path = s => points.map(({ values: v }, i) => has(v[s]) ? `${has(points[i - 1]?.values[s]) ? 'L' : 'M'}${x(i)} ${y(v[s])}` : '').join('')
  const last = names.map((_, s) => points.findLastIndex(point => has(point.values[s])))
  const heights = last.filter(i => i >= 0).map((i, s) => y(points[i].values[s]) / 100 * PLOT).sort((a, b) => a - b)
  // Names stand beside the lines' ends when those lie apart, otherwise in a legend.
  const several = names.length > 1, apart = several && !columns && heights.length === names.length && heights.every((h, i) => i === 0 || h - heights[i - 1] >= 16)
  const labels = points.map(point => point.x), wide = every(labels, 480), narrow = every(labels, 230)
  // A single series carries its values on top of the columns where all of them fit.
  const tops = columns && !several ? points.map(point => point.texts[0] ?? '') : [], topped = tops.length > 0 && every(tops, 480) === 1
  const near = event => {
    const box = event.currentTarget.getBoundingClientRect()
    const across = (event.clientX - box.left) / box.width
    setAt(Math.min(points.length - 1, Math.max(0, columns ? Math.floor(across * points.length) : Math.round(across * (points.length - 1)))))
  }
  const step = event => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (by) { event.preventDefault(); setAt(Math.min(points.length - 1, Math.max(0, (at ?? (by > 0 ? -1 : points.length)) + by))) }
  }
  const shown = points[at]
  const title = [plain(part.title), ...names].filter(Boolean).join(', ')
  return <>
    {several && !apart && legend(names, !columns)}
    <div className="hui-r-line" data-topped={topped ? '' : undefined}>
      <div className="hui-r-scale" aria-hidden="true">{scale.map((v, i) => <span key={v} style={{ top: `${y(v)}%` }}>{marks[i]}</span>)}<i>{longest(marks)}</i></div>
      <div className="hui-r-plot" role="group" tabIndex={0} aria-label={`${title && title + '. '}${points.map(point => `${point.x}: ${point.texts.join(', ')}`).join('; ')}`}
        onPointerMove={near} onPointerDown={near} onPointerLeave={event => { if (event.pointerType === 'mouse') setAt(undefined) }} onKeyDown={step} onBlur={() => setAt(undefined)}>
        {(columns ? scale.filter(v => v === 0 && low < 0) : scale).map(v => <span key={v} className="hui-r-grid" style={{ top: `${y(v)}%` }} />)}
        {shown && !columns && <span className="hui-r-at" style={{ left: `${x(at)}%` }} />}
        {columns ? <div className="hui-r-columns" aria-hidden="true">{points.map((point, i) => <div key={i} data-off={shown && i !== at ? '' : undefined}>
          {names.map((_, s) => { const v = point.values[s]
            return <span key={s} style={{ width: `min(8px, ${72 / names.length}%)` }}>{has(v) && v !== 0 && <span data-series={s} style={{ [v < 0 ? 'top' : 'bottom']: `${v < 0 ? y(0) : 100 - y(0)}%`, height: `${Math.abs(v) / (high - low) * 100}%` }} />}</span> })}
          {topped && has(point.values[0]) && <b data-few={every(tops, 230) === 1 ? '' : undefined}>{tops[i]}</b>}
        </div>)}</div> : <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {names.map((_, s) => <path key={s} data-series={s} d={path(s)} vectorEffect="non-scaling-stroke" />).reverse()}
        </svg>}
        {!columns && names.map((_, s) => { const i = shown ? at : last[s], v = points[i]?.values[s]
          return has(v) && (s !== 1 || shown) && <span key={s} className="hui-r-dot" data-series={s} style={{ left: `${x(i)}%`, top: `${y(v)}%` }} /> })}
        <div role="status">{shown && <div className="hui-r-value" data-side={x(at) > 50 ? 'left' : 'right'} style={{ left: `${columns ? (at + (x(at) > 50 ? 0 : 1)) / points.length * 100 : x(at)}%` }}>
          <span>{shown.x}</span>
          {names.map((name, s) => shown.texts[s] && <span key={s} data-series={several ? s : undefined}>{several && <span>{name}</span>}<b>{shown.texts[s]}</b></span>)}
        </div>}</div>
      </div>
      {apart && <div className="hui-r-ends">{names.map((name, s) => <span key={s} style={{ top: `${y(points[last[s]].values[s])}%` }}>{name}</span>)}<i>{longest(names)}</i></div>}
      <div className="hui-r-below" aria-hidden="true">{labels.map((label, i) => i % wide === 0 && <span key={i} data-few={i % narrow === 0 ? '' : undefined} data-edge={columns || points.length < 2 ? undefined : i === 0 ? 'start' : i === points.length - 1 && !apart ? 'end' : undefined} style={{ left: `${x(i)}%` }}>{label}</span>)}</div>
    </div>
  </>
}

export function Bars({ part }) {
  const { names, points } = series(part.rows)
  const values = points.flatMap(point => point.values.slice(0, names.length)).filter(has)
  const low = Math.min(0, ...values), range = Math.max(0, ...values) - low || 1
  return <>
    {names.length > 1 && legend(names)}
    <div className="hui-r-bars">{points.map((point, i) => <div key={i} role="group" aria-label={point.x}>
      <span title={point.x} style={{ gridRow: `span ${names.length}` }}>{point.x}</span>
      {names.map((_, s) => { const v = point.values[s]
        return <div key={s}><span>{has(v) && v !== 0 && <span data-series={s} style={{ marginLeft: `min(${(Math.min(v, 0) - low) / range * 100}%, 100% - 4px)`, width: `${Math.abs(v) / range * 100}%` }} />}</span><span>{point.texts[s]}</span></div> })}
    </div>)}</div>
  </>
}
