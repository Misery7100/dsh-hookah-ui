// What the page and the model menu say about a provider and a price, as plain texts.

/** A day, and within the next one the hour. */
const day = (time, now = Date.now()) => time - now < 86400_000 ? new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export function ago(time, now = Date.now()) {
  const minutes = Math.floor((now - time) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h ago`
  return `${Math.floor(minutes / 1440)} days ago`
}

const money = (amount, currency) => {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(amount) } catch { return `${amount.toFixed(2)} ${currency}` }
}

/** ', until <when>' of a window that has not begun anew since it was read. */
const until = ({ resetsAt }, now = Date.now()) => resetsAt > now ? `, until ${day(resetsAt, now)}` : ''

/** Of a plan's windows the one with the least left: it is the one that stops the work. */
const tightest = windows => windows.reduce((least, one) => one.left < least.left ? one : least)

/** How a plan's bar and number are coloured when little is left (0158 row 15). */
export const low = percent => percent <= 5 ? 'red' : percent <= 15 ? 'amber' : undefined

/** The amount at the right of a line: { text, percent }, or undefined without a number. */
export function amount({ wallets, windows }) {
  if (windows) { const { left } = tightest(windows); return { text: `${left}% left`, percent: left } }
  if (wallets) return { text: wallets.map(({ currency, paid, bonus }) => money(paid + bonus, currency)).join(' + ') || 'Nothing left' }
}

/** The same beside a provider's name in the model menu; a number that could not be read again says its age instead. */
export function menuText(left) {
  const said = amount(left)
  if (said === undefined) return undefined
  const text = left.windows || left.wallets.length === 0 ? said.text : `${said.text} left`
  return text + (left.error ? `, ${ago(left.at)}` : left.windows ? until(tightest(left.windows)) : '')
}

/** The second line under a provider's name. */
export function about({ id, left }, now = Date.now()) {
  if (left.error) return left.at ? `Not read again: ${left.error} · ${ago(left.at, now)}` : `Not read: ${left.error}`
  return {
    reading: 'Reading…', unknown: 'Cannot tell what is left', 'not-connected': 'Not connected', 'signed-out': id === 'deepseek-account' ? 'Signed out of dsh\'s DeepSeek account' : 'Signed out',
    ready: [id === 'deepseek-account' ? 'dsh account' : id === 'deepseek-official' ? 'API key' : left.windows && `Connected${until(tightest(left.windows), now)}`, ago(left.at, now)].filter(Boolean).join(' · '),
  }[left.state] ?? ''
}

/** The parts of what is left, when there is more than one. */
export const parts = ({ wallets = [], windows = [] }) => [
  ...wallets.flatMap(({ currency, paid, bonus }) => bonus ? [`${money(paid, currency)} paid`, `${money(bonus, currency)} bonus`] : []),
  ...windows.length > 1 ? windows.map(({ name, left, resetsAt }) => `${name}: ${left}% left${until({ resetsAt })}`) : [],
]

/** USD per million tokens: two or three decimals, and for less than ten cents what is needed to tell it from zero. */
export const dollars = n => n === 0 ? '0' : n >= .1 ? n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 3, useGrouping: false }) : String(Number(n.toPrecision(2)))

export const from = price => price === undefined ? 'no price known' : {
  own: 'your price', provider: `${price.source.name} list`, seller: `${price.source.name} list`, maker: `${price.source.name} list`, median: price.source.count === 1 ? 'price of one seller' : `middle of ${price.source.count} sellers`,
}[price.source.kind] + (price.source.less ? ` less ${price.source.less}%` : '') + (price.source.cached ? ', cached price of others' : '')

/** When a price is another one: '×2 Mon–Fri 01:00–04:00, 06:00–10:00 UTC (LiteLLM)', '60% off 14:00–00:00 UTC (Qwen Cloud)'. */
export const hoursLine = price => price?.hours ? `${price.peakFactor < 1 ? `${Math.round(100 - 100 * price.peakFactor)}% off` : `×${price.peakFactor}`} ${price.hours.replaceAll('-', '–')} UTC${price.hoursFrom ? ` (${price.hoursFrom})` : ''}` : ''

export const priceLine = price => `$${dollars(price.miss)} input, $${dollars(price.hit)} cached, $${dollars(price.output)} output`

/** A text as a CSS string: what is not plain goes as its number, so nothing in it can end the string. */
const quoted = value => `"${[...String(value)].map(c => /[\w .,%$:/-]/.test(c) ? c : `\\${c.codePointAt(0).toString(16)} `).join('')}"`

/** The style that writes what is left beside each provider's name in dsh's model menu (0158 row 3). */
export function menuCss({ menu, providers } = {}) {
  if (!menu) return ''
  const rules = providers.flatMap(({ id, left }) => {
    const said = menuText(left)
    return said === undefined ? [] : [`[data-model-menu] [data-menu-group]:has([data-provider-id=${quoted(id)}]) > [data-menu-group-heading]::after { content: ${quoted(said)} }`]
  })
  return rules.length === 0 ? '' : `[data-model-menu] [data-menu-group-heading] { display: flex; justify-content: space-between; gap: 12px }
[data-model-menu] [data-menu-group-heading]::after { flex: none; font-weight: 400; font-variant-numeric: tabular-nums }
${rules.join('\n')}`
}
