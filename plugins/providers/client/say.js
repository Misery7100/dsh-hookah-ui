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

/** ', resets <when>' of a window that has not begun anew since it was read. */
const until = ({ resetsAt }, now = Date.now()) => resetsAt > now ? `, resets ${day(resetsAt, now)}` : ''

/** 'expires 1 Jan', with the sum that does when it is not all there is; empty without a date to come. */
export function expiry({ wallets = [] }, now = Date.now()) {
  const [first] = wallets.filter(({ expiresAt }) => expiresAt > now).sort((a, b) => a.expiresAt - b.expiresAt)
  if (first === undefined) return ''
  const { currency, paid, bonus, expiring, expiresAt } = first
  // A cent off is the console's own rounding.
  return `${wallets.length > 1 || paid + bonus - expiring > .015 ? `${money(expiring, currency)} ` : ''}expires ${day(expiresAt, now)}`
}

/** Of a plan's windows the one with the least left: it is the one that stops the work. */
const tightest = windows => windows.reduce((least, one) => one.left < least.left ? one : least)

/** How a plan's bar and number are coloured when most of it is used (0158 row 15). */
export const low = percent => percent >= 95 ? 'red' : percent >= 85 ? 'amber' : undefined

/** The amount at the right of a line: { text, percent }, or undefined without a number. Money is what is left; a plan fills up, as the context does. */
export function amount({ wallets, windows }) {
  if (windows) { const percent = 100 - tightest(windows).left; return { text: `${percent}% used`, percent } }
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
export function about({ id, connects, left }, now = Date.now()) {
  if (left.error) return left.at ? `Not read again: ${left.error} · ${ago(left.at, now)}` : `Not read: ${left.error}`
  return {
    reading: 'Reading…', unknown: 'Cannot tell what is left', 'not-connected': 'Not connected', 'signed-out': id === 'deepseek-account' ? 'Signed out of dsh\'s DeepSeek account' : 'Signed out',
    ready: [id === 'deepseek-account' ? 'dsh account' : id === 'deepseek-official' ? 'API key' : left.windows ? `Connected${until(tightest(left.windows), now)}` : connects && ['Connected', expiry(left, now)].filter(Boolean).join(', '), ago(left.at, now)].filter(Boolean).join(' · '),
  }[left.state] ?? ''
}

/** The parts of what is left, when there is more than one. */
export const parts = ({ wallets = [], windows = [] }) => [
  ...wallets.flatMap(({ currency, paid, bonus, yuan }) => [...bonus ? [`${money(paid, currency)} paid`, `${money(bonus, currency)} bonus`] : [], ...yuan ? [`${money(yuan, 'CNY')} at the current exchange rate`] : []]),
  ...windows.length > 1 ? windows.map(({ name, left, resetsAt }) => `${name}: ${100 - left}% used${until({ resetsAt })}`) : [],
]

/** USD per million tokens: two or three decimals, and for less than ten cents what is needed to tell it from zero. */
export const dollars = n => n === 0 ? '0' : n >= .1 ? n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 3, useGrouping: false }) : String(Number(n.toPrecision(2)))

const SOLD = { paid: 'average paid in 7 days', offer: 'cheapest offer', lowest: 'usual lowest price in 24 hours', list: 'its price list', yuan: 'its price list in yuan at the current exchange rate' }

export const from = price => price === undefined ? 'no price known' : {
  own: 'your price', market: `${price.source.name}, ${SOLD[price.source.of]}`, provider: `${price.source.name} list`, seller: `${price.source.name} list`, maker: `${price.source.name} list`, median: price.source.count === 1 ? 'price of one seller' : `middle of ${price.source.count} sellers`,
}[price.source.kind] + (price.source.less ? ` less ${price.source.less}%` : '') + (price.source.cached ? ', cached price of others' : '')

/** When a price is another one: '×2 Mon–Fri 01:00–04:00, 06:00–10:00 UTC (LiteLLM)', '60% off 14:00–00:00 UTC (Qwen Cloud)'. */
export const hoursLine = price => price?.hours ? `${price.peakFactor < 1 ? `${Math.round(100 - 100 * price.peakFactor)}% off` : `×${price.peakFactor}`} ${price.hours.replaceAll('-', '–')} UTC${price.hoursFrom ? ` (${price.hoursFrom})` : ''}` : ''

export const priceLine = price => `$${dollars(price.miss)} input, $${dollars(price.hit)} cached, $${dollars(price.output)} output`

/** A text as a CSS string: what is not plain goes as its number, so nothing in it can end the string. */
const quoted = value => `"${[...String(value)].map(c => /[\w .,%$:/-]/.test(c) ? c : `\\${c.codePointAt(0).toString(16)} `).join('')}"`

/** dsh's model menu, and the list of models the command /model opens over the field. */
const MENU = ':is([data-model-menu], [data-composer-overlay])'

/** The style that writes a provider's other name, and what is left beside it, there (0158 rows 3, 21). */
export function menuCss({ menu, providers = [] } = {}) {
  const rules = providers.flatMap(({ id, name, renamed, left }) => {
    const heading = `${MENU} [data-menu-group]:has([data-provider-id=${quoted(id)}]) > [data-menu-group-heading]`, said = menu ? menuText(left) : undefined
    return [...renamed ? [`${heading} { font-size: 0 !important }`, `${heading}::before { content: ${quoted(name)}; font-size: var(--hui-menu-heading, 11px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap }`] : [], ...said === undefined ? [] : [`${heading}::after { content: ${quoted(said)} }`]]
  })
  return rules.length === 0 ? '' : `${MENU} [data-menu-group-heading] { display: flex; justify-content: space-between }
${MENU} [data-menu-group-heading]::after { flex: none; margin-inline-start: auto; padding-inline-start: 12px; font-size: var(--hui-menu-heading, 11px); font-weight: 400; font-variant-numeric: tabular-nums }
${rules.join('\n')}`
}

/** When a window begins anew, after 'Resets': 'at 16:40' within a day, 'Tue 01:00' within a week, then the date. */
export function when(time, now = Date.now()) {
  if (!(time > now)) return ''
  const at = new Date(time), clock = at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return time - now < 86400_000 ? `at ${clock}` : time - now < 7 * 86400_000 ? `${at.toLocaleDateString('en-GB', { weekday: 'short' })} ${clock}` : day(time, now)
}

/** What the sidebar's card says of each provider; one that has nothing to say is left out. The shortest window comes first. */
export const inFoot = (providers = []) => providers.flatMap(({ id, name, connects, left }) => {
  const { state, wallets, windows, error, at } = left, out = state === 'signed-out'
  if (!wallets && !windows && !out && !(error && state !== 'not-connected')) return []
  const bonus = wallets?.filter(({ bonus }) => bonus > 0).map(({ bonus, currency }) => money(bonus, currency)).join(' + ')
  return [{ id, name, at, again: !out, ...out && connects && { signIn: true }, ...windows && { windows: windows.toReversed() }, ...wallets && { sum: amount({ wallets }).text }, ...bonus && { bonus }, ...expiry(left) && { expires: expiry(left) },
    ...(out || error) && { bad: out ? 'Signed out' : `${at ? 'Not read again' : 'Not read'}: ${error}` } }]
})

/** What the ring says: the window with the least left of all plans, a wallet where there are balances only, or neither when one could not be read; undefined with nothing to show. */
export function gauge(shown) {
  if (shown.length === 0) return undefined
  const plans = shown.flatMap(({ name, windows, bad, at }) => windows ? [{ plan: name, old: bad ? `, ${ago(at)}` : '', ...tightest(windows) }] : [])
  if (plans.length > 0) { const { plan, name, left, old } = tightest(plans); return { percent: 100 - left, text: `${plan}, ${name}: ${100 - left}% used${old}` } }
  return shown.every(({ sum }) => sum) ? { wallet: true, text: shown.map(({ name, sum, bad, at }) => `${name}: ${sum}${/\d/.test(sum) ? ' left' : ''}${bad ? `, ${ago(at)}` : ''}`).join('; ') } : { text: shown.filter(({ sum }) => !sum).map(({ name, bad }) => `${name}: ${bad}`).join('; ') }
}
