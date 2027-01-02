/**
 * The hours in which a model costs more or less, from three public pages (0158 row 16). Each reader gives
 * plain data for the kept file, or throws: then the last answer stays in force and the page says so.
 *
 * Hours are Projects' text, 'Mon-Fri 01:00-04:00, 06:00-10:00' in UTC (0106 row 5).
 */

export const DEEPSEEK_URL = 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json'
export const QWEN_URL = 'https://docs.qwencloud.com/token-plan/personal/token-plan-personal-overview.md'
export const holidaysUrl = (year) => `https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/${year}.json`

const MOST_BYTES = 64 * 1024 * 1024
/** One public page; `none` is given back for an address that has nothing yet, where that is no failure. */
export async function page(fetch, url, who, none) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
  if (response.status === 404 && none !== undefined) return none
  if (!response.ok) throw Object.assign(new Error(`${who} answered ${response.status}`), { status: response.status })
  if (Number(response.headers.get('content-length')) > MOST_BYTES) throw new Error(`${who} answered with too much`)
  return response
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], DAY = 1440, WEEK = 7 * DAY
/** Minutes as a time of day; the end of a day is 00:00, as the start of the next. */
const clock = (minutes) => `${String(Math.floor((minutes % DAY) / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
/** 'HH:MM-HH:MM' as [from, to) in minutes. */
const span = (text) => {
  const parts = /^(\d\d?):([0-5]\d)\s*[-–]\s*(\d\d?):([0-5]\d)$/.exec(String(text).trim())?.slice(1).map(Number)
  if (parts === undefined || parts[0] > 23 || parts[2] > 24) throw new Error(`does not know the hours ${String(text).slice(0, 40)}`)
  return [parts[0] * 60 + parts[1], parts[2] * 60 + parts[3]]
}
/** China has one time zone and no summer time. */
const ZONES = { UTC: 0, 'Asia/Shanghai': 480 }

/** LiteLLM's off-peak windows turned round: the hours outside them, or '' when nothing is. */
export function peakOf({ hours_utc: daily, windows = [], weekday_timezone: zone = 'UTC' }) {
  if (!Object.hasOwn(ZONES, zone)) throw new Error(`does not know the time zone ${zone}`)
  const rules = [...daily === undefined ? [] : [{ hours_utc: daily }], ...windows]
    .map(({ hours_utc: hours, weekdays }) => ({ weekdays, spans: [hours].flat().map(span) }))
  if (rules.length === 0) throw new Error('names no off-peak hours')
  const isOff = (minute) => {
    const at = minute % DAY, weekday = Math.floor(((minute + ZONES[zone]) % WEEK) / DAY) + 1
    return rules.some(({ weekdays, spans }) => (weekdays === undefined || weekdays.includes(weekday)) && spans.some(([from, to]) => from < to ? at >= from && at < to : at >= from || at < to))
  }
  const days = DAYS.map((_, day) => {
    const ranges = []
    for (let at = 0, from; at <= DAY; at++) {
      const peak = at < DAY && !isOff(day * DAY + at)
      if (peak) from ??= at
      else if (from !== undefined) { ranges.push(`${clock(from)}-${clock(at)}`); from = undefined }
    }
    return ranges.join(', ')
  })
  const first = days.findIndex(Boolean), last = days.findLastIndex(Boolean)
  if (first < 0) return ''
  // Projects' text has one run of days with the same hours on each.
  if (days.slice(first, last + 1).some((ranges) => ranges !== days[first])) throw new Error('has hours that differ from day to day')
  return `${first === 0 && last === 6 ? '' : first === last ? `${DAYS[first]} ` : `${DAYS[first]}-${DAYS[last]} `}${days[first]}`
}

const near = (a, b) => Math.abs(a / b - 1) < 0.01

/** DeepSeek's own models in LiteLLM's list: { [model]: { full, hours, factor } }, `full` the input price in peak hours. */
export function deepseekHours(answer) {
  const rows = Object.entries(answer ?? {}).filter(([name, row]) => name.startsWith('deepseek/') && row?.input_cost_per_token > 0)
  if (rows.length === 0) throw new Error('LiteLLM answered with something that is no price list')
  // DeepSeek without off-peak prices has none any more; a whole list without any calls them something else.
  if (!Object.values(answer).some((row) => row?.off_peak_pricing)) throw new Error('LiteLLM names off-peak prices in another way')
  return Object.fromEntries(rows.filter(([, row]) => row.off_peak_pricing).map(([name, row]) => {
    const off = row.off_peak_pricing, factor = row.input_cost_per_token / off.input_cost_per_token
    // One number is multiplied by, so input, cached and output have to rise alike.
    if (!(factor > 0 && Number.isFinite(factor)) || ['output_cost_per_token', 'cache_read_input_token_cost'].some((key) => row[key] > 0 && !near(row[key] / (off[key] ?? row[key]), factor))) throw new Error(`LiteLLM has off-peak prices of ${name} that do not fall alike`)
    try { return [name.slice('deepseek/'.length), { full: row.input_cost_per_token * 1e6, hours: peakOf(off), factor: Number(factor.toFixed(3)) }] } catch (error) { throw new Error(`LiteLLM ${error.message}`) }
  }))
}

const CHINA = 'UTC\\+8', TIME = '\\d\\d?:\\d\\d'
const NIGHT = new RegExp(`calls to (.+?) use (\\d+)% fewer Credits from (${TIME}) to (${TIME}) (?:the next day )?\\(${CHINA}\\)\\.?\\s*$`)
const OFF_PEAK = new RegExp(`calls to (.+?) use (\\d+)% fewer Credits during off-peak hours\\. Peak hours are (${TIME}[-–]${TIME})(?: and (${TIME}[-–]${TIME}))? Beijing time \\(${CHINA}\\) on weekdays\\. All other times are off-peak(?:, including all day on weekends(?: \\(even designated workdays\\))?( and Chinese public holidays)?)?\\.\\s*$`)
/** Hours in China as hours in UTC. */
const inUtc = ([from, to]) => `${clock(from - 480 + DAY)}-${clock(to - 480 + DAY)}`

/**
 * The discounts of Qwen Cloud's page about the Token Plan Individual: [{ models, hours, factor, full, holidays }], none
 * when it names none any more. `full` says that the hours are the dear ones and the list has their price. A line about
 * nights or peak hours that reads otherwise is a page we no longer understand, not a discount that has ended.
 */
export function qwenHours(text) {
  if (!/^#.*Token Plan Individual/m.test(text)) throw new Error('Qwen Cloud answered with another page')
  return text.split('\n').filter((line) => /\b(?:over)?nights?\b|\bpeak\b/i.test(line) && !/\b(?:has|have) ended\b|\bno longer\b/i.test(line)).map((line) => {
    if (line.length > 2000) throw new Error('Qwen Cloud answered with another page')
    const night = NIGHT.exec(line), peak = OFF_PEAK.exec(line), [, names, percent] = night ?? peak ?? []
    const models = [...(names ?? '').matchAll(/`([^`]+)`/g)].map(([, name]) => name), pays = (100 - percent) / 100
    const ranges = peak?.slice(3, 5).filter(Boolean).map(span)
    // Before 08:00 it is still the day before in UTC, so weekdays would be other ones.
    if (models.length === 0 || !(pays > 0 && pays < 1) || ranges?.some(([from, to]) => from < 480 || to <= from)) throw new Error('Qwen Cloud describes its discounts in other words')
    if (night) return { models, hours: inUtc([span(`${night[3]}-00:00`)[0], span(`${night[4]}-00:00`)[0]]), factor: pays }
    return { models, hours: `Mon-Fri ${ranges.map(inUtc).join(', ')}`, factor: Number((1 / pays).toFixed(3)), full: true, holidays: peak[5] !== undefined }
  })
}

/** China's public holidays that fall on a weekday, 'YYYY-MM-DD', of this year and, once it is out, the next. */
export async function readHolidays(fetch, now = Date.now()) {
  const year = new Date(now).getUTCFullYear(), who = 'holiday-cn'
  const [these, next] = await Promise.all([page(fetch, holidaysUrl(year), who), page(fetch, holidaysUrl(year + 1), who, null)])
  const days = async (response) => (await response?.json())?.days?.filter((day) => day.isOffDay === true && /^\d{4}-\d\d-\d\d$/.test(day.date) && new Date(day.date).getUTCDay() % 6 !== 0).map((day) => day.date) ?? []
  const dates = await days(these)
  if (dates.length === 0) throw new Error(`holiday-cn has no holidays of ${year}`)
  return [...dates, ...await days(next)].sort()
}
export const readDeepseek = async (fetch) => deepseekHours(await (await page(fetch, DEEPSEEK_URL, 'LiteLLM')).json())
export const readQwen = async (fetch) => qwenHours(await (await page(fetch, QWEN_URL, 'Qwen Cloud')).text())
