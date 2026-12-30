// Spec 0031 rows 2-3: the hookah-ui format. Parts are separated by an empty line; a part's first line is its kind
// and an optional title, every other line a row of cells split by ' | '. A line that is finished can be drawn while
// the next one is still being written, and a line that cannot be read costs only itself.

export const KINDS = ['numbers', 'line', 'columns', 'bars', 'table', 'compare', 'steps', 'facts', 'tabs', 'note', 'choice', 'choices', 'form', 'answer']
const HEAD = new RegExp(`^(${KINDS.join('|')})(?::?\\s+(.*?)|:)?\\s*$`, 'i')

/** The cells of one row. A bar splits when a space or the line's end stands on both sides of it, so `a|b` and
 *  `x || y` stay whole; '\|' and a bar inside `code` never split; a bar at either end, as in Markdown, opens no cell. */
export function cells(line) {
  const text = line.trim(), out = ['']
  const compact = /^\|.*\|$/.test(text) && !/\s\|\s/.test(text) // |a|b|
  let code = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '`') code = !code && text.includes('`', i + 1)
    if (c === '\\' && text[i + 1] === '|') { out[out.length - 1] += '|'; i++ } else if (c === '|' && !code && (compact || (/^\s?$/.test(text[i - 1] ?? '') && /^\s?$/.test(text[i + 1] ?? '')))) out.push('')
    else out[out.length - 1] += c
  }
  if (out.length > 2 && text.startsWith('|')) out.shift()
  if (out.length > 1 && /(^|[^\\])\|$/.test(text)) out.pop()
  return out.map(cell => cell.trim())
}

const BARRED = new Set(['numbers', 'line', 'columns', 'bars', 'table', 'compare', 'facts', 'form'])
const isRule = line => /^[\s|:-]*-{3,}[\s|:-]*$/.test(line) // the line under a Markdown table's head

/**
 * The parts of a block.
 * @param {string} code - the block's text.
 * @param {boolean} streaming - whether more may follow; the last line then waits, it may be half a line.
 * @returns {{ kind: string | undefined, title: string, source: string, lines: string[], rows: string[][], open: boolean }[]}
 *   `kind` is undefined for a part that names none we know; `source` is the part as written; `open` marks
 *   the part still being written.
 */
export function parse(code, streaming = false) {
  const lines = code.replace(/\r\n?/g, '\n').split('\n')
  if (streaming) lines.pop()
  const parts = []
  let part, gap = 0 // empty lines since the part's last line
  for (const line of lines) {
    if (line.trim() === '') { gap++; continue }
    const head = HEAD.exec(line.trim())
    // An empty line ends a part, but a tab's text may hold some, and lines like 'steps:' below them. Where every row
    // has a bar, a kind alone on its line starts a part without an empty line; an option may well be called 'Table'.
    const starts = part === undefined || (gap > 0 && (part.kind !== 'tabs' || (head && /^\w.*[^:]$/.test(line)))) || (head && head[2] === undefined && BARRED.has(part.kind) && part.lines.length > 0)
    if (starts) {
      part = head ? { kind: head[1].toLowerCase(), title: head[2] ?? '', source: line, lines: [] } : { kind: undefined, title: '', source: line, lines: [line] }
      parts.push(part)
    } else {
      const text = '\n'.repeat(gap) + line
      part.source += '\n' + text
      if (part.kind === 'tabs' || !isRule(line)) part.lines.push(...text.split('\n'))
    }
    gap = 0
  }
  return parts.map((p, i) => ({ ...p, rows: p.lines.map(cells), open: streaming && i === parts.length - 1 }))
}

/** Inline text as pieces: code, bold and links; everything else stays the text it is. */
export function pieces(text) {
  const out = []
  let rest = 0
  for (const m of text.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g)) {
    if (m.index > rest) out.push({ text: text.slice(rest, m.index) })
    out.push(m[1] !== undefined ? { code: m[1] } : m[2] !== undefined ? { bold: m[2] } : { text: m[3], href: m[4] })
    rest = m.index + m[0].length
  }
  if (rest < text.length) out.push({ text: text.slice(rest) })
  return out
}
/** The same text without its marks. */
export const plain = text => pieces(text ?? '').map(p => p.code ?? (p.bold !== undefined ? plain(p.bold) : p.href ? plain(p.text) : p.text)).join('')

const TONES = { ok: 'ok', good: 'ok', warn: 'warn', bad: 'bad', error: 'bad', run: 'run', running: 'run', off: 'off' }
/** '(warn) Flaky' as { tone: 'warn', text: 'Flaky' }; a cell without a mark has no tone. */
export function toned(cell) {
  const mark = /^\((\w+)\)\s*(.*)$/.exec(cell ?? '')
  const tone = mark && Object.hasOwn(TONES, mark[1].toLowerCase()) && TONES[mark[1].toLowerCase()]
  return tone ? { tone, text: mark[2] } : { tone: undefined, text: cell ?? '' }
}
/** '+0.2 good' as { tone: 'ok', text: '+0.2' }: whether a change is welcome is said, not guessed from its sign. */
export function change(cell) {
  const word = /^(.*?)\s*\b(good|bad)$/i.exec(cell ?? '')
  return word ? { tone: word[2].toLowerCase() === 'good' ? 'ok' : 'bad', text: word[1] } : toned(cell)
}
/** What a cell says, without its marks: to compare by, and to answer with. */
export const bare = cell => plain(toned(cell).text).replace(/\s+/g, ' ').trim()

// Seconds and bytes. 'm' is minutes and 'M' million; a 'B' that stands alone after a space is bytes.
const UNITS = {
  ms: 1e-3, s: 1, sec: 1, second: 1, m: 60, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, d: 86400, day: 86400, w: 604800, week: 604800,
  k: 1e3, K: 1e3, M: 1e6, B: 1e9, bn: 1e9, T: 1e12, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4,
}
const TIMES = new Set(['ms', 's', 'sec', 'second', 'm', 'min', 'minute', 'h', 'hr', 'hour', 'd', 'day', 'w', 'week'])
const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec'
const month = word => word?.length >= 3 && MONTHS.indexOf(word.slice(0, 3).toLowerCase()) % 3 === 0 ? MONTHS.indexOf(word.slice(0, 3).toLowerCase()) / 3 + 1 : 0
const unitOf = (word, spaced) => {
  if (spaced && word === 'B') return 1
  const one = word.replace(/(?<=\w\w)s$/, '')
  return UNITS[word] ?? UNITS[one] ?? UNITS[word.toLowerCase()] ?? UNITS[one.toLowerCase()]
}

/** A cell as a number with its unit: { value, raw, factor, before, after, time }; undefined when it is none.
 *  Reads 1,234.5 · −8 · 99.9% · $3.4M · 6m 12s · 0.4 ms · 2 GB · 5 files. */
export function measure(cell) {
  const text = bare(cell).replace(/[−–]/g, '-')
  const parts = /^(-?)(?:(\d+) ?d(?:ays?)? ?)?(?:(\d+) ?h(?:ours?|rs?)? ?)?(?:(\d+) ?m(?:in(?:ute)?s?)? ?)?(?:(\d+(?:\.\d+)?) ?s(?:ec(?:ond)?s?)?)?$/i.exec(text)
  if (parts && parts.slice(2).filter(v => v !== undefined).length > 1) {
    const [d, h, m, s] = parts.slice(2).map(v => Number(v ?? 0)), value = (parts[1] ? -1 : 1) * (d * 86400 + h * 3600 + m * 60 + s)
    return { value, raw: value, factor: 1, before: '', after: 's', time: true, mixed: true }
  }
  const one = /^([-+]?)([$€£¥₽]?) ?([-+]?)(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d*\.?\d+)(?:e([-+]?\d+))?( ?)(%|[a-zµ]+)?(\/[a-z]+)?$/i.exec(text)
  if (!one || (one[7] && month(one[7]))) return undefined
  const factor = one[7] === undefined || one[7] === '%' ? 1 : unitOf(one[7], one[6] !== '') ?? 1
  const raw = (one[1] === '-' || one[3] === '-' ? -1 : 1) * Number(one[4].replace(/,/g, '')) * 10 ** Number(one[5] ?? 0)
  if (!(Math.abs(raw * factor) < 1e300)) return undefined // beyond that a scale cannot be computed
  return { value: raw * factor, raw, factor, before: one[2], after: one[7] === undefined ? '' : one[6] + one[7] + (one[8] ?? ''), time: TIMES.has(one[7]?.toLowerCase().replace(/(?<=\w\w)s$/, '')) && one[7] !== 'M' }
}
/** The number a cell stands for, NaN when it is none. */
export const amount = cell => measure(cell)?.value ?? NaN

/** 23 Dec, Dec 23, 2026-12-23 as a number that grows with time, NaN for anything else. */
function day(cell) {
  const m = /^(?:(\d{4})-(\d\d)-(\d\d)|(\d{1,2}) ([a-z]{3,9})\.?(?:,? (\d{4}))?|([a-z]{3,9})\.? (\d{1,2})(?:,? (\d{4}))?)(?=$|[ ,T])/i.exec(bare(cell))
  if (!m) return NaN
  const mon = m[2] ? Number(m[2]) : month(m[5] ?? m[7])
  return mon ? Number(m[1] ?? m[6] ?? m[9] ?? 0) * 400 + mon * 32 + Number(m[3] ?? m[4] ?? m[8]) : NaN
}

const blank = cell => /^[-–—]?$/.test(bare(cell))
/** What a column holds, by its cells that are not blank: 'number', 'date' or 'word'. */
export function columnType(column) {
  const filled = column.filter(cell => !blank(cell))
  return filled.length === 0 ? 'word' : filled.every(cell => !Number.isNaN(amount(cell))) ? 'number' : filled.every(cell => !Number.isNaN(day(cell))) ? 'date' : 'word'
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
/** Rows by a column: numbers largest first, dates latest first, words from A; `turned` the other way. Blank cells stay last. */
export function sorted(rows, column, type, turned) {
  const value = type === 'number' ? amount : day
  const compare = type === 'word' ? (a, b) => collator.compare(bare(a), bare(b)) : (a, b) => value(b) - value(a) || collator.compare(bare(a), bare(b))
  return rows.toSorted(({ [column]: a }, { [column]: b }) => blank(a) - blank(b) || (blank(a) ? 0 : compare(a, b) * (turned ? -1 : 1)))
}

/** Rows whose first names the columns. A head written without its empty first cell ('| Redis | Postgres') gets it back;
 *  what a row has beyond the head stays in its last cell. */
export function headed([head = [], ...body]) {
  if (body.filter(row => row.length === head.length + 1).length > body.length / 2) head = ['', ...head]
  return { head, body: body.map(row => row.length > head.length ? [...row.slice(0, head.length - 1), row.slice(head.length - 1).join(' | ')] : row) }
}

const STATES = { x: 'done', '✓': 'done', '✔': 'done', done: 'done', '~': 'run', '>': 'run', running: 'run', '!': 'bad', '✗': 'bad', '✕': 'bad', failed: 'bad', '': 'next', next: 'next' }
/** '[~] Run the suite | 31 of 50' as a step. */
export function step(row) {
  const mark = /^(?:(?:[-*]|\d+[.)]) )?\[([^\]]{0,8})\]\s*(.*)$/.exec(row[0]), name = mark?.[1].trim().toLowerCase()
  const known = mark && Object.hasOwn(STATES, name)
  return { state: known ? STATES[name] : 'next', text: known ? mark[2] : row[0], detail: row.slice(1).filter(Boolean).join(' · ') }
}

/** What stands beside the title of steps: how many are done, and every step's state while there are 2 to 8 (spec 0170 row 3). */
export function progress(rows) {
  const states = rows.map(row => step(row).state)
  return states.length < 2 ? undefined : { done: states.filter(s => s === 'done').length, of: states.length, marks: states.length > 8 ? [] : states }
}

/** Rows as tabs: '== npm' opens one and the lines under it are its text; or 'npm | npm install x' on one line. */
export function tabs(part) {
  const out = []
  for (const line of part.lines) {
    const name = /^==\s*(.+?)\s*=*$/.exec(line), inline = /^(.+?) \| (.+)$/.exec(line)
    if (name) out.push({ name: name[1], lines: [] })
    else if (out.length > 0 && !(out.at(-1).inline && inline)) out.at(-1).lines.push(line)
    else if (inline) out.push({ name: inline[1].trim(), lines: [inline[2]], inline: true })
  }
  return out.map(({ name, lines }) => ({ name, text: lines.join('\n') }))
}

/** A chart's data: names of the series and points { x, texts, values }. With two series or more the first row names
 *  them, whatever it holds; with one it does when its value is no number. */
export function series(rows) {
  const { head, body } = headed(rows)
  const named = head.length > 2 || (head.length === 2 && (head[0] === '' || measure(head[1]) === undefined))
  const read = cells => cells.map(([x, ...rest]) => ({ x: plain(x), texts: rest.map(bare), values: rest.map(amount) })).filter(point => point.values.some(v => !Number.isNaN(v)))
  const points = read(named ? body : rows)
  const count = Math.min(4, Math.max(0, ...points.map(point => point.values.length)))
  return { names: Array.from({ length: count }, (_, i) => named ? plain(head[i + 1] ?? '') : ''), points }
}

/** Round values for an axis that covers low..high in about `count` steps. A range far from zero does not reach to it. */
export function ticks(low, high, count = 4) {
  if (low === high || (low > 0 && low <= high * 0.5)) low = Math.min(0, low)
  if (low === high || (high < 0 && high >= low * 0.5)) high = Math.max(0, high)
  if (low === high) return [0, 1]
  const raw = (high - low) / count, power = 10 ** Math.floor(Math.log10(raw))
  const unit = [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= raw - 1e-12 * power)
  const out = []
  for (let i = Math.floor(low / unit + 1e-9); out.length === 0 || out.at(-1) < high - unit * 1e-9; i++) out.push(Number((i * unit).toPrecision(12)))
  return out
}

/** An axis for some cells, in the unit of the largest one: { values, labels }; times written as 6m 12s count in s, m or h.
 *  `zero` keeps zero on it, for bars: their length is the value. */
export function axis(cells, zero = false) {
  const all = cells.map(measure).filter(Boolean), most = all.reduce((a, b) => Math.abs(b.value) > Math.abs(a.value) ? b : a)
  const size = Math.abs(most.value)
  const { factor, before, after } = most.time && most.raw === most.value && all.some(m => m.time) && size >= 120
    ? size >= 7200 ? { factor: 3600, before: '', after: 'h' } : { factor: 60, before: '', after: 'm' } : most
  const values = all.map(m => m.value).concat(zero ? 0 : [])
  const scale = ticks(Math.min(...values) / factor, Math.max(...values) / factor)
  const write = options => scale.map(v => (v < 0 ? '-' : '') + before + new Intl.NumberFormat('en', options).format(Math.abs(v)) + after)
  const short = write({ notation: 'compact', maximumFractionDigits: 2 })
  return { values: scale.map(v => v * factor), labels: new Set(short).size === short.length ? short : write({ maximumFractionDigits: 12 }) }
}

/** Every how many labels one is shown under a plot `px` wide, so that none touch; the first starts at the edge, the rest are centred. */
export function every(labels, px) {
  const width = i => labels[i].length * 6.2, slot = px / Math.max(1, labels.length - 1)
  for (let k = 1; ; k++) {
    let fits = true
    for (let i = 0; fits && i + k < labels.length; i += k) fits = width(i) / (i === 0 ? 1 : 2) + width(i + k) / 2 + 6 <= slot * k
    if (fits) return k
  }
}

// 'Branch | pick | main | *New branch', 'Runs | number | 10 | 100 | 50 | 10', 'Tell me | switch | on',
// 'Name | text | hint', 'Day | date | 2026-12-24' as controls: first value, how it is written, how it is read back.
const MAGNITUDES = new Set(['k', 'm', 'b', 'bn', 't'])
const FIELDS = {
  pick(cells) {
    const filled = cells.filter(Boolean), starred = filled.find(cell => /^\*(?!\*)/.test(cell)), option = cell => bare(cell.replace(/^\*(?!\*)/, ''))
    const options = [...new Set(filled.map(option))]
    return options.length > 0 && { options, first: option(starred ?? filled[0]) }
  },
  number(cells) {
    const [min, max, first, by] = cells.map(measure)
    if (!min || !max) return undefined
    // Counted in the smallest unit the cells name (512 MB | 2 GB in MB); 10k is ten thousand; a bare number takes the unit.
    const units = [min, max, first, by].filter(m => m?.after && !MAGNITUDES.has(m.after.trim().toLowerCase()) || m?.after === 'm')
    const unit = units.filter(m => !m.mixed).reduce((a, b) => b.factor < a.factor ? b : a, units.find(m => !m.mixed) ?? units[0] ?? { factor: 1, after: '' })
    const count = m => m && (units.includes(m) ? Number((m.value / unit.factor).toPrecision(12)) : units.length > 0 ? m.raw : m.value)
    const low = count(min), high = count(max), step = count(by)
    if (low >= high) return undefined
    return { min: low, max: high, step: step > 0 ? step : Number.isInteger(low) && Number.isInteger(high) ? 1 : (high - low) / 100, first: Math.min(high, Math.max(low, count(first) ?? low)),
      write: v => `${max.before}${v}${unit.after}`, read: text => count(measure(text)) }
  },
  switch: ([first]) => ({ first: /^(on|yes|true)$/i.test(first ?? ''), write: v => v ? 'Yes' : 'No', read: text => text === 'Yes' }),
  text: ([hint]) => ({ hint: bare(hint), first: '', write: v => v.trim() || NONE, read: text => text === NONE ? '' : text }),
  date: ([first]) => ({ first: /^\d{4}-\d\d-\d\d$/.test(first ?? '') ? first : '', write: v => v || NONE, read: text => text === NONE ? '' : text }),
}
FIELDS.slider = FIELDS.number
const same = value => value
/** In an answer: no question above it, or nothing filled in. */
export const NONE = '—'

/** A form's rows: { fields: [{ label, type, first, write, read, … }], button }. A row of another type is no field. */
export function fields(rows) {
  const out = []
  let button = 'Send'
  for (const [label, type = '', ...rest] of rows) {
    const field = label && Object.hasOwn(FIELDS, type.toLowerCase()) && FIELDS[type.toLowerCase()](rest)
    if (field) out.push({ write: same, read: same, ...field, label, type: type.toLowerCase() === 'slider' ? 'number' : type.toLowerCase() })
    else if (/^(send|button|submit)$/i.test(label) && type) button = bare(type)
  }
  return { fields: out, button }
}

const cellText = text => String(text).replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|') || NONE
/** Where a part that asks stands: turn, step and its place among the step's questions. The chat's own key of a step
 *  ends in 'turn:step'; undefined for any other. */
export const askId = (key, place) => { const at = /(\d+):(\d+)$/.exec(key ?? ''); return at && place >= 0 ? `#${at[1]}.${at[2]}.${place + 1}` : undefined }
/** Row 5: the message that carries the answer to `id`, a row 'question | answer' or 'question | one | two' each. */
export const answerBlock = (id, rows) => `\`\`\`hookah-ui\nanswer${id ? ' ' + id : ''}\n${rows.map(row => row.map(cellText).join(' | ')).join('\n')}\n\`\`\``
/** The rows of a message that answers `id` and holds nothing else, or undefined. */
export function answerRows(text, id) {
  const code = /^```hookah-ui\n(answer[^\n]*\n[\s\S]*?)\n```\s*$/.exec(text)?.[1]
  if (code === undefined || !id) return undefined
  const [part] = parse(code)
  return part.title === id ? part.rows : undefined
}
const textOf = content => (content ?? []).map(block => block.text ?? '').join('')
/** The message that answers `id`: in the chat below the step `key`, or still waiting in the inbox. */
export function findAnswer({ order, nodes }, key, id) {
  if (!id) return undefined
  // From the end: what is asked last is answered last, and a question passed over is rarely far up.
  for (let i = order.length - 1; i >= 0 && order[i] !== key; i--) {
    const node = nodes.get(order[i])
    if (node?.kind !== 'user' && node?.kind !== 'steering') continue
    const text = textOf(node.data.content)
    if (answerRows(text, id)) return text
  }
  return undefined
}
export const waitingAnswer = (inbox, id) => id && [...inbox?.['next-turn'] ?? [], ...inbox?.['next-step'] ?? []].map(message => textOf(message.content)).find(text => answerRows(text, id))

/** Row 3: 'draw' a part, show its lines as 'text', or a grey 'shape' while nothing of it can be drawn yet. */
export function showAs(part) {
  const { kind, rows, open } = part
  const ready = kind === 'numbers' || kind === 'facts' ? rows.some(row => row[1])
    : kind === 'line' || kind === 'columns' || kind === 'bars' ? series(rows).points.length > 0
      : kind === 'table' || kind === 'compare' ? rows.length > (open ? 0 : 1)
        : kind === 'steps' ? rows.length > 0
          : kind === 'tabs' ? tabs(part).length > 0
            : kind === 'choice' || kind === 'choices' ? rows.some(row => row[0])
              : kind === 'form' ? fields(rows).fields.length > 0
                : kind === 'answer' ? rows.length > 0
                  : kind === 'note' && (part.title !== '' || rows.length > 0)
  return ready ? 'draw' : open && kind !== undefined && rows.length < 2 ? 'shape' : 'text'
}
