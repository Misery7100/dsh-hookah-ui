// Spec 0031: an interactive reply, a hookah-ui code block of the agent drawn as one card (row 1).
import { memo, useEffect, useId, useMemo, useState } from 'react'
import {
  IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconCopyOutlineRegular, IconInfoOutlineRegular,
  IconWarningOutlineRegular, SegmentedControl, useClipboardCopy,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Answer, Chat, Choice, Form } from './asks.jsx'
import { Bars, Chart, chartTitle } from './charts.jsx'
import { change, columnType, headed, parse, plain, progress, showAs, sorted, step, tabs, toned } from './parse.js'
import { Cell, Text } from './Text.jsx'

const Numbers = ({ part }) => <div className="hui-r-numbers">{part.rows.filter(row => row[1]).map(([label, value, delta], i) => {
  const { tone, text } = change(delta)
  return <div key={i}><span><Text>{label}</Text></span><div><span><Cell>{value}</Cell></span>{text && <span data-tone={tone}><Text>{text}</Text></span>}</div></div>
})}</div>

const FILTER_FROM = 10

function Table({ part, plain: compare }) {
  const [sort, setSort] = useState() // { column, turned }
  const [filter, setFilter] = useState('')
  const { head, body } = useMemo(() => headed(part.rows), [part])
  const types = useMemo(() => head.map((_, i) => compare ? 'word' : columnType(body.map(row => row[i]))), [head, body, compare])
  const wanted = filter.trim().toLowerCase()
  const rows = useMemo(() => {
    const found = wanted ? body.filter(row => row.some(cell => plain(cell).toLowerCase().includes(wanted))) : body
    return sort ? sorted(found, sort.column, types[sort.column], sort.turned) : found
  }, [body, wanted, sort, types])
  const press = column => setSort(sort?.column !== column ? { column, turned: false } : sort.turned ? undefined : { column, turned: true })
  const upward = column => sort.turned === (types[column] !== 'word')
  const numeric = i => types[i] === 'number' ? '' : undefined
  return <>
    {!compare && body.length >= FILTER_FROM && <input className="hui-r-filter" type="search" placeholder={`Filter ${body.length} rows`} aria-label="Filter rows" value={filter} onChange={event => setFilter(event.target.value)} />}
    <div className="hui-r-table"><table>
      <thead><tr>{head.map((name, i) => <th key={i} scope="col" data-numeric={numeric(i)} aria-sort={sort?.column === i ? upward(i) ? 'ascending' : 'descending' : undefined}>
        {compare || !name ? <Text>{name}</Text> : <button type="button" onClick={() => press(i)}><span><Text>{name}</Text></span><IconChevronDownOutlineRegular size={11} aria-hidden="true" /></button>}
      </th>)}</tr></thead>
      <tbody>{rows.map((row, r) => <tr key={r}>{head.map((_, i) => <td key={i} data-numeric={numeric(i)}><Cell>{row[i]}</Cell></td>)}</tr>)}</tbody>
    </table></div>
    <div role="status">{wanted && <p className="hui-r-none">{rows.length === 0 ? 'Nothing matches' : `${rows.length} of ${body.length} rows`}</p>}</div>
  </>
}

const STEP_ICONS = { done: IconCheckOutlineRegular, bad: IconCloseOutlineRegular }
const Steps = ({ part }) => <ol className="hui-r-steps">{part.rows.map((row, i) => {
  const { state, text, detail } = step(row), Icon = STEP_ICONS[state]
  return <li key={i} data-state={state}><span aria-label={{ done: 'Done', run: 'Running', bad: 'Failed', next: 'Next' }[state]} role="img">{Icon && <Icon size={15} aria-hidden="true" />}</span><div><div><Text>{text}</Text></div>{detail && <div><Text>{detail}</Text></div>}</div></li>
})}</ol>

function Progress({ rows }) {
  const is = progress(rows)
  return is && <span className="hui-r-progress">{is.done} of {is.of}{is.marks.length > 0 && <span aria-hidden="true">{is.marks.map((state, i) => <span key={i} data-state={state} />)}</span>}</span>
}

const Facts = ({ part }) => <dl className="hui-r-facts">{part.rows.filter(row => row[1]).map(([name, ...value], i) => <div key={i}><dt><Text>{name}</Text></dt><dd><Cell>{value.join(' · ')}</Cell></dd></div>)}</dl>

function Tabs({ part }) {
  const id = useId(), all = tabs(part), [name, setName] = useState()
  const { copied, copy } = useClipboardCopy()
  const at = Math.max(0, all.findIndex(tab => tab.name === name))
  return <>
    {all.length > 1 && <div className="hui-r-tabs"><SegmentedControl id={id} label={part.title || 'Versions'} value={String(at)} options={all.map((tab, i) => ({ value: String(i), label: tab.name }))} onChange={value => setName(all[value].name)} /></div>}
    <div className="hui-r-panel" id={`${id}-${at}-panel`} {...all.length > 1 && { role: 'tabpanel', 'aria-labelledby': `${id}-${at}` }}>
      <pre>{all[at].text}</pre>
      <button type="button" aria-label={copied ? 'Copied' : 'Copy'} onClick={() => copy(all[at].text)}>{copied ? <IconCheckOutlineRegular size={14} /> : <IconCopyOutlineRegular size={14} />}</button>
    </div>
  </>
}

const NOTE_ICONS = { warn: IconWarningOutlineRegular, bad: IconWarningOutlineRegular, ok: IconCheckOutlineRegular }
function Note({ part }) {
  const { tone, text } = toned(part.title), Icon = NOTE_ICONS[tone] ?? IconInfoOutlineRegular
  return <div className="hui-r-note" data-tone={tone}><Icon size={16} aria-hidden="true" /><div>{text && <p><Text>{text}</Text></p>}{part.lines.map((line, i) => <p key={i}><Text>{line}</Text></p>)}</div></div>
}

const VIEWS = { numbers: Numbers, line: Chart, columns: Chart, bars: Bars, table: Table, compare: props => <Table {...props} plain />, steps: Steps, facts: Facts, tabs: Tabs, note: Note, choice: Choice, choices: Choice, form: Form, answer: Answer }
// What stands above a part: its title, a chart's only series, nothing where the view shows the title itself or it is an answer's address.
const TITLES = { line: chartTitle, columns: chartTitle, bars: chartTitle, note: () => '', answer: () => '' }

const Shape = () => <div className="hui-r-shape" role="status" aria-label="Being written"><span /><span /></div>

// The parser makes new objects for every piece that streams in; a part whose text is the same is not drawn again.
const Part = memo(function Part({ part }) {
  const as = showAs(part), View = VIEWS[part.kind]
  if (as !== 'draw') return <section>{as === 'shape' ? <Shape /> : <pre className="hui-r-text">{part.source}</pre>}</section>
  const title = (TITLES[part.kind] ?? (p => p.title))(part)
  return <section data-kind={part.kind}>{title && <h4><span><Text>{title}</Text></span>{part.kind === 'steps' && <Progress rows={part.rows} />}</h4>}<View part={part} /></section>
}, (a, b) => a.part.source === b.part.source && a.part.open === b.part.open)

const STILL = 600 // ms

/** The layer of dsh's code block slot for the language hookah-ui; `children` is the plain code block, `send` puts a message into a session. */
export function Reply({ code, streaming, children, sessionId, useChat, useProjection, send }) {
  // `streaming` lasts until the whole reply ends, and nothing says when this block did: a block that has not
  // grown for a moment counts as finished, so its last line shows while the agent writes on below it.
  const [still, setStill] = useState()
  useEffect(() => {
    if (!streaming) return
    const timer = setTimeout(() => setStill(code), STILL)
    return () => clearTimeout(timer)
  }, [code, streaming])
  const open = streaming && still !== code
  const parts = useMemo(() => parse(code, open), [code, open])
  const chat = useMemo(() => ({ sessionId, useChat, useProjection, send, streaming }), [sessionId, useChat, useProjection, send, streaming])
  if (parts.length === 0 && !open) return children
  return <Chat.Provider value={chat}><div data-hui-reply={parts[0]?.kind === 'answer' ? 'answer' : ''} data-live={streaming ? '' : undefined}>{parts.map((part, i) => <Part key={i} part={part} />)}{parts.length === 0 && <section><Shape /></section>}</div></Chat.Provider>
}
