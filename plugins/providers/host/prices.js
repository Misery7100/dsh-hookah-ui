/** Which price a model has, and the check of one the owner typed (0158 rows 4, 6). No input or output of its own. */

/** dsh's providers that models.dev lists under another name. */
const LISTED = {
  'deepseek-account': 'deepseek', 'deepseek-official': 'deepseek',
  'qwen-token-plan': 'alibaba-token-plan', 'qwen-token-plan-cn': 'alibaba-token-plan-cn',
  'qwen-token-plan-individual': 'alibaba-token-plan', 'qwen-token-plan-individual-cn': 'alibaba-token-plan-cn',
}
/** A provider's id at models.dev. */
export const listed = (provider) => LISTED[provider] ?? provider
/** A plan is paid by the month: its tokens have no price of their own. */
export const isPlan = (provider) => /token-plan|coding/.test(listed(provider))

/** A model's name without who sells it: 'moonshotai/kimi-k3' is 'kimi-k3'. */
const bare = (model) => model.slice(model.lastIndexOf('/') + 1).toLowerCase()
const indexes = new WeakMap()
/** Everyone who lists a model, by its bare name: worked out once per list, which has some 10,000 rows. */
function sellersOf(providers) {
  if (!indexes.has(providers)) {
    const rows = Object.entries(providers).flatMap(([id, { models }]) => Object.entries(models).map(([name, row]) => ({ id, name: bare(name), row })))
    indexes.set(providers, Map.groupBy(rows, ({ name }) => name))
  }
  return indexes.get(providers)
}
const costs = (row) => row !== undefined && row[0] + row[2] > 0
/** Six digits are enough of a price; a sum of the list's own has up to seventeen. */
const digits = (n) => Number(n.toPrecision(6))
/** A list's row as a price; a source that names no cached price counts cached tokens as input. */
const priced = ([miss, hit, output], source) => ({ miss: digits(miss), hit: digits(hit ?? miss), output: digits(output), source })
const median = (numbers) => {
  const sorted = numbers.toSorted((a, b) => a - b), half = sorted.length >> 1
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}

/**
 * The list price of a model, or undefined when no one sells it by the token.
 * @param providers - { [id]: { name, models: { [id]: [input, cached | null, output, maker | null] } } }, from list.js.
 * @returns {{ miss, hit, output, source: { kind: 'provider' | 'seller' | 'maker', name, cached? } | { kind: 'median', count } }}
 *   `cached` is set when the source names no cached price and it is the median of the others'.
 */
export function listPrice(providers, provider, model) {
  const own = providers[listed(provider)]?.models[model]
  if (costs(own)) return priced(own, { kind: 'provider', name: providers[listed(provider)].name })
  const same = sellersOf(providers).get(bare(model)) ?? []
  // The maker's own name for the model is the one most sellers give it.
  const makers = Map.groupBy(same.map(({ row }) => row[3]).filter(Boolean), (maker) => maker)
  const maker = own?.[3] ?? [...makers].sort((a, b) => b[1].length - a[1].length)[0]?.[0]
  const sellers = same.map(({ row }) => row).filter((row) => costs(row) && (!maker || !row[3] || row[3] === maker))
  const cached = sellers.map((row) => row[1]).filter((n) => n !== null)
  /** Someone else's price, for a plan. It has caching even where that list is silent, and agents read mostly from it. */
  const instead = (row, source) => row[1] === null && cached.length && median(cached) < row[0] ? priced([row[0], median(cached), row[2]], { ...source, cached: 'others' }) : priced(row, source)
  if (isPlan(provider)) {
    if (listed(provider).startsWith('alibaba')) {
      for (const id of ['alibaba', 'alibaba-cn']) {
        // A list can have a model twice, under its own name and a reseller's: the row that names a cached price says more.
        const rows = same.filter((one) => one.id === id && costs(one.row)), found = rows.find(({ row }) => row[1] !== null) ?? rows[0]
        if (found) return instead(found.row, { kind: 'seller', name: providers[id].name })
      }
    }
    const [id] = maker?.split('/') ?? [], found = Object.values(providers[id]?.models ?? {}).find((row) => row[3] === maker && costs(row))
    if (found) return instead(found, { kind: 'maker', name: providers[id].name })
  }
  if (sellers.length === 0) return undefined
  return priced([median(sellers.map((row) => row[0])), cached.length ? median(cached) : null, median(sellers.map((row) => row[2]))], { kind: 'median', count: sellers.length })
}

const TIME = '(?:[01]\\d|2[0-3]):[0-5]\\d', RANGE = `${TIME}-(?:${TIME}|24:00)`, DAY = '(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)'
/** The hours Projects reads: 'Mon-Fri 01:00-04:00, 06:00-10:00', in UTC. */
const HOURS = new RegExp(`^(?:${DAY}(?:-${DAY})?\\s+)?${RANGE}(?:\\s*,\\s*${RANGE})*$`)

/**
 * What the owner says about a model's price: { provider, model, hours, peakFactor }, with { miss, hit, output } in USD per
 * million tokens when they are their own and without them when the list's count. Throws with what is wrong.
 */
export function checkOwn(entry) {
  const { provider, model } = entry ?? {}
  if (typeof provider !== 'string' || !provider || typeof model !== 'string' || !model) throw new Error('a price names a provider and a model')
  const hours = String(entry.hours ?? '').trim()
  if (hours !== '' && !HOURS.test(hours)) throw new Error('Hours look like Mon-Fri 01:00-04:00, 06:00-10:00')
  const number = (field, what) => {
    if (typeof entry[field] !== 'number' || !Number.isFinite(entry[field]) || entry[field] < 0) throw new Error(`${what} must be a number, 0 or more`)
    return entry[field]
  }
  const price = { provider, model, hours, peakFactor: hours === '' ? 1 : number('peakFactor', 'The multiplier') }
  return ['miss', 'hit', 'output'].every((field) => entry[field] === undefined) ? price
    : { ...price, miss: number('miss', 'Input'), hit: number('hit', 'Cached'), output: number('output', 'Output') }
}

/** A model by its own name, or by the dated one it stands for: 'deepseek-v4-pro' is 'deepseek-v4-pro-0813'. */
const names = (models, model) => models.includes(model) || models.some((name) => name.startsWith(`${model}-`) && /^\d{4}$/.test(name.slice(model.length + 1)))

/**
 * A list price with the hours its provider names (0158 row 16). A price is what counts outside the hours, so where they
 * are the dear ones and the list has the dear price, it is brought down to the other.
 */
function withHours(price, { deepseek = {}, qwen = [], holidays = [] }, provider, model) {
  const own = listed(provider) === 'deepseek' ? deepseek[model] : undefined
  const plan = provider === 'qwen-token-plan-individual' ? qwen.find((one) => names(one.models, model)) : undefined
  const { hours, factor } = own ?? plan ?? {}
  if (!hours) return { ...price, hours: '', peakFactor: 1 }
  // models.dev has DeepSeek's own price outside the hours today; LiteLLM's tells which of the two a list means.
  const isDear = ({ full, factor }) => factor > 1 && Math.abs(price.miss - full) < Math.abs(price.miss - full / factor)
  const maker = price.source.kind === 'maker' ? deepseek[model] ?? { factor: 1 } : undefined
  const dear = own ? isDear(own) : plan.full === true && (maker === undefined || isDear(maker))
  const [miss, hit, output] = [price.miss, price.hit, price.output].map((n) => dear ? digits(n / factor) : n)
  const except = own || plan.holidays ? holidays : []
  return { ...price, ...dear && { source: { ...price.source, less: Math.round(100 - 100 / factor) } }, miss, hit, output, hours, peakFactor: factor, ...except.length > 0 && { except }, hoursFrom: own ? 'LiteLLM' : 'Qwen Cloud' }
}

/**
 * The price in force: { miss, hit, output, hours, peakFactor, except, source, hoursFrom }, or undefined when none is
 * known. What the owner typed wins: an own price has their hours or none, a list price theirs or else its provider's.
 * @param lists - { prices, deepseek, qwen, holidays, markets } as last read; markets by provider: { name, models } (0158 row 25).
 */
export function priceOf(lists, own, provider, model) {
  const said = own.find((one) => one.provider === provider && one.model === model)
  if (said?.miss !== undefined) return { miss: said.miss, hit: said.hit, output: said.output, hours: said.hours, peakFactor: said.peakFactor, source: { kind: 'own' } }
  const { name, models } = lists.markets?.[provider] ?? {}, { of, holidays, ...sold } = models && Object.hasOwn(models, model) ? models[model] : {}
  if (of) return { ...sold, hours: said?.hours || sold.hours || '', peakFactor: said?.hours ? said.peakFactor : sold.peakFactor ?? 1, source: { kind: 'market', name, of }, ...sold.hours && !said?.hours && { hoursFrom: name, ...holidays && lists.holidays?.length > 0 && { except: lists.holidays } } }
  const list = listPrice(lists.prices ?? {}, provider, model)
  if (list === undefined) return undefined
  const { except, hoursFrom, ...price } = withHours(list, lists, provider, model)
  // Typed hours stand on the price the page shows, the one outside the provider's own.
  return said?.hours ? { ...price, hours: said.hours, peakFactor: said.peakFactor } : { ...price, ...except && { except }, ...hoursFrom && { hoursFrom } }
}
