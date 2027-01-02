/**
 * Marketplaces the owner added to dsh as a provider of their own (0158 row 25): sellers bid there, so a model has no list
 * price, and the market itself says what its calls cost lately. Known by the provider's address, whatever its name.
 */

import { page } from './hours.js'

const amount = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0
const digits = (n) => Number(n.toPrecision(6))

async function json(fetch, who, url, init) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30_000), ...init })
  if ([401, 403].includes(response.status)) return undefined
  if (!response.ok) throw new Error(`${who} answered ${response.status}`)
  // An answer to a tool call may come as one event of a stream.
  const body = await response.text(), data = /^data:\s*(\{.*)$/m.exec(body)?.[1] ?? body
  try { return JSON.parse(data) } catch { throw new Error(`${who} answered with something that is no JSON`) }
}

/** Rows [model, { miss, hit, output, of, hours?, peakFactor? }] as a list; `of` is what the numbers stand for. */
function listOf(who, rows) {
  const good = rows.filter(([model, { miss, hit, output }]) => typeof model === 'string' && [miss, hit, output].every(amount))
  if (good.length < 10) throw new Error(`${who} answered with something that is no price list`)
  return Object.fromEntries(good.map(([model, { miss, hit, output, ...more }]) => [model, { miss: digits(miss), hit: digits(hit), output: digits(output), ...more }]))
}
const rowsOf = (who, rows) => { if (!Array.isArray(rows)) throw new Error(`${who} answered with something that is no price list`); return rows }

/** What buyers paid on average in seven days where MartLLM says it, else its cheapest offer. Cached tokens fall as far below input as in the offer. */
async function martPrices(fetch) {
  const answer = await json(fetch, 'MartLLM', 'https://api.martllm.com/v1/models')
  return listOf('MartLLM', rowsOf('MartLLM', answer?.data).map(({ id, pricing: p }) => {
    const paid = amount(p?.paid_input_usd) && amount(p.paid_output_usd), miss = paid ? p.paid_input_usd : p?.input_usd
    return [id, { miss, hit: amount(p?.cache_read_usd) && p.input_usd > 0 ? Math.min(1, p.cache_read_usd / p.input_usd) * miss : miss, output: paid ? p.paid_output_usd : p?.output_usd, of: paid || p?.price_basis === 'paid_7d' ? 'paid' : 'offer' }]
  }))
}

/** AI Exchange's own "lowest price": the median over 24 hours of the cheapest offer, with its fee. */
async function exchangePrices(fetch) {
  const answer = await json(fetch, 'AI Exchange', 'https://router.inference.ai.exchange/v1/exchange/models')
  return listOf('AI Exchange', rowsOf('AI Exchange', answer).map(({ model, lowest_price: p }) => [model, { miss: p?.input_usd_per_mtok, hit: p?.cache_read_usd_per_mtok ?? p?.input_usd_per_mtok, output: p?.output_usd_per_mtok, of: 'lowest' }]))
}

const clock = (hour) => `${String(hour % 24).padStart(2, '0')}:00`
/**
 * Wokey's own list. Some models cost more in some hours of each day: their price is the one outside those.
 * ponytail: one model there costs more past 100K tokens of input; the lower price is taken, as in the other lists.
 */
async function wokeyPrices(fetch) {
  const answer = await json(fetch, 'Wokey', 'https://api.wokey.ai/v1/models/pricing')
  return listOf('Wokey', rowsOf('Wokey', answer?.data).map(({ id, pricing_skus: skus, time_of_day: day }) => {
    const by = Object.fromEntries((Array.isArray(skus) ? skus : []).filter(({ unit, quantity }) => unit === 'token' && quantity === 1e6).map(({ meter, price_usd: usd }) => [meter, Number.parseFloat(usd)]))
    const now = { miss: by.input_tokens, hit: by.cache_read_tokens ?? by.input_tokens, output: by.output_tokens, of: 'list' }
    const [low, high] = [day?.tiers?.off_peak, day?.tiers?.peak].map((tier) => ['input', 'cache_read', 'output'].map((what) => Number.parseFloat(tier?.[`${what}_price_usd`])))
    const spans = (Array.isArray(day?.peak_windows_utc) ? day.peak_windows_utc : []).filter((one) => [one?.start_hour, one?.end_hour].every((hour) => Number.isInteger(hour) && hour >= 0 && hour <= 24))
    if (spans.length === 0 || ![...low, ...high].every(amount) || !(high[0] > low[0] && low[0] > 0)) return [id, now]
    return [id, { miss: low[0], hit: low[1], output: low[2], of: 'list', hours: spans.map(({ start_hour: from, end_hour: to }) => `${clock(from)}-${clock(to)}`).join(', '), peakFactor: digits(high[0] / low[0]) }]
  }))
}

/**
 * What buyers paid on average in seven days: unused.market says per model and day what was paid and what it would have cost at
 * the maker's prices, so each of those counts for that share. Its cheapest offer, which may be gone within the hour, is taken
 * only for a model with fewer than 100K tokens sold.
 */
async function unusedPrices(fetch) {
  const at = 'https://unused.market/api/v1/'
  const [offers, stats] = await Promise.all([json(fetch, 'unused.market', `${at}marketplace`), json(fetch, 'unused.market', `${at}stats`).catch(() => undefined)])
  const now = Date.parse(stats?.generatedAt), since = Number.isNaN(now) ? '' : new Date(now - 6 * 86_400_000).toISOString().slice(0, 10)
  const days = (since && Array.isArray(stats.modelDaily) ? stats.modelDaily : []).filter((day) => day?.date >= since && [day.tokens, day.paid, day.atList].every(amount))
  const sold = Map.groupBy(days, ({ model }) => model), sum = (rows, what) => rows.reduce((all, row) => all + row[what], 0)
  return listOf('unused.market', rowsOf('unused.market', offers).map(({ id, referencePrice: list, bestInputPricePerM: miss, bestCachedInputPricePerM: hit, bestOutputPricePerM: output }) => {
    const mine = sold.get(id) ?? [], full = sum(mine, 'atList')
    if (sum(mine, 'tokens') < 100_000 || !(full > 0) || ![list?.inputPricePerM, list?.outputPricePerM].every(amount)) return [id, { miss, hit: hit ?? miss, output, of: 'offer' }]
    const share = sum(mine, 'paid') / full
    return [id, { miss: list.inputPricePerM * share, hit: (list.cachedInputPricePerM ?? list.inputPricePerM) * share, output: list.outputPricePerM * share, of: 'paid' }]
  }))
}

/** Yuan for a dollar at the European Central Bank's last rate. */
async function yuanRate(fetch) {
  const yuan = (await json(fetch, 'The exchange rate', 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=CNY', { signal: AbortSignal.timeout(10_000) }))?.rates?.CNY
  if (!(yuan > 1)) throw new Error('The exchange rate came in a form this version does not know')
  return yuan
}

/** Turns what is left in yuan into dollars, added to dollars there are; `yuan` says how much it was. The rate is asked once a day; without one the yuan stay. */
export function dollarsFrom(fetch) {
  let rate, at = 0
  return async (left) => {
    if (!left.wallets?.some(({ currency }) => currency === 'CNY')) return left
    if (Date.now() - at > 86400_000) try { rate = await yuanRate(fetch); at = Date.now() } catch { /* The last rate still counts. */ }
    if (rate === undefined) return left
    const sums = {}
    for (const { currency, paid, bonus, ...more } of left.wallets) {
      const yuan = currency === 'CNY', sum = sums[yuan ? 'USD' : currency] ??= { currency: yuan ? 'USD' : currency, paid: 0, bonus: 0 }
      sum.paid += yuan ? paid / rate : paid
      sum.bonus += yuan ? bonus / rate : bonus
      Object.assign(sum, more, yuan && { yuan: paid + bonus })
    }
    return { ...left, wallets: Object.values(sums) }
  }
}

/**
 * ICE's own list, which is in yuan, in dollars at the European Central Bank's last rate. Only its page for people names every
 * model; the data it is drawn from stands in it. DeepSeek's models cost more in DeepSeek's hours.
 * ponytail: GPT costs more past 500K tokens of input; the lower price is taken, as in the other lists.
 */
async function icePrices(fetch) {
  const [shown, yuan] = await Promise.all([page(fetch, 'https://icodeeasy.ai/en/pricing/', 'ICE').then((answer) => answer.text()), yuanRate(fetch)])
  const data = [...shown.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)].map(([, text]) => JSON.parse(text)).join('')
  // The hours are written out once; other models point there.
  const [, days, spans] = /"peakHours":\["(周一至周五（法定节假日除外） )?(\d\d:\d\d-\d\d:\d\d(?:","\d\d:\d\d-\d\d:\d\d)*)"\],"timezone":"UTC\+8"/.exec(data) ?? []
  // Only hours that start at 08:00 or later there fall on the same day in UTC.
  const ranges = spans?.split('","').map((span) => span.split('-').map((time) => [Number(time.slice(0, 2)) - 8, time.slice(3)]))
  const hours = ranges?.every(([[from], [to]]) => from >= 0 && to > from) ? `${days ? 'Mon-Fri ' : ''}${ranges.map((range) => range.map(([hour, minute]) => `${String(hour).padStart(2, '0')}:${minute}`).join('-')).join(', ')}` : undefined
  return listOf('ICE', [...data.matchAll(/"([\w.-]+)":\{"kind":"text","prices":(\[[^\]]*\])/g)].map(([, id, prices]) => {
    const by = Object.fromEntries(JSON.parse(prices).map(({ label, ...numbers }) => [label, numbers])), { 输入: miss, 缓存读取: hit = miss, 输出: output } = by
    const now = { miss: miss?.amount / yuan, hit: hit?.amount / yuan, output: output?.amount / yuan, of: 'yuan' }
    return [id, hours && miss?.peak > miss?.amount && miss.amount > 0 ? { ...now, hours, peakFactor: digits(miss.peak / miss.amount), ...days && { holidays: true } } : now]
  }))
}

/** Money in one field; an unknown form is an error that names the fields there are and no value. */
function wallet(who, answer, field, currency = 'USD') {
  if (typeof answer?.[field] !== 'number' || !Number.isFinite(answer[field])) throw new Error(`${who} said what is left in a form this version does not know (${Object.keys(answer ?? {}).slice(0, 12).join(', ') || 'nothing'})`)
  return { state: 'ready', wallets: [{ currency, paid: answer[field], bonus: 0 }] }
}

async function martLeft(key, fetch) {
  const answer = await json(fetch, 'MartLLM', 'https://api.martllm.com/v1/balance', { headers: { authorization: `Bearer ${key}` } })
  return answer === undefined ? { state: 'signed-out' } : wallet('MartLLM', answer, 'available_usd')
}

async function wokeyLeft(key, fetch) {
  const answer = await json(fetch, 'Wokey', 'https://api.wokey.ai/v1/dashboard/balance', { headers: { authorization: `Bearer ${key}` } })
  return answer === undefined ? { state: 'signed-out' } : wallet('Wokey', answer, 'availableUsd')
}

/** ponytail: of a monthly plan there only what is left beside it is shown, not its daily allowance. */
const iceLeft = (host) => async (key, fetch) => {
  const answer = await json(fetch, 'ICE', `https://${host}/v1/user/balance`, { headers: { authorization: `Bearer ${key}` } })
  return answer === undefined ? { state: 'signed-out' } : wallet('ICE', answer, 'balance', 'CNY')
}

const EXCHANGE = 'https://router.inference.ai.exchange'
const withKey = (key, body) => ({ method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(body) })
/** AI Exchange tells some things through its tools for agents only; the ones named here read and can buy nothing. Undefined when it does not take the key. */
async function exchangeTool(key, fetch, name, args, what) {
  const answer = await json(fetch, 'AI Exchange', `${EXCHANGE}/mcp`, withKey(key, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }))
  if (answer?.error || answer?.result?.isError) throw new Error(`AI Exchange did not say ${what}`)
  return answer && (answer.result?.structuredContent ?? {})
}
async function exchangeLeft(key, fetch) {
  const answer = await exchangeTool(key, fetch, 'get_balance', {}, 'what is left')
  return answer === undefined ? { state: 'signed-out' } : wallet('AI Exchange', answer, 'available')
}

/** What the buyer pays on top of a seller's price. */
const FEE = 1.05
/** A seller's name here: 'marin', or 'asari-ai flex' for what it sells in another class than the usual one. */
const sellerOf = (slug, tier) => tier === 'standard' ? slug : `${slug} ${tier}`
/** The rules that let one seller alone take a call (0177 5.2). */
export function rulesFor(seller) {
  const [slug, tier = 'standard'] = seller.split(' ')
  return { candidates: { providers: { allow: [slug] }, service_tier: tier } }
}

/**
 * Who sells these models on AI Exchange now: { [model]: [{ seller, name?, price, keeps, forbidden?, efforts?, guess? }] }, the
 * cheapest first. `keeps`: false for one that promises to keep no prompts. `forbidden`: the key's own limits leave it out.
 * `guess`: how fast all buyers found it. `before` is its last answer. Undefined when the key is not taken.
 */
async function exchangeSellers(key, fetch, models, before = {}) {
  const wanted = new Set(models)
  const [book, speeds] = await Promise.all([exchangeTool(key, fetch, 'get_book', { kind: 'text', limit: 5000 }, 'who sells'), json(fetch, 'AI Exchange', `${EXCHANGE}/v1/exchange/throughput`).catch(() => undefined)])
  if (book === undefined) return undefined
  if (!Array.isArray(book.items)) throw new Error('AI Exchange answered with something that is no list of offers')
  // Without an answer about speed the last one counts.
  const found = new Map((Array.isArray(speeds) ? speeds : []).filter((one) => one?.samples >= 20 && one.median_tokens_per_sec > 0 && one.median_first_event_ms > 0).map((one) => [`${one.slug} ${one.served_model}`, { wait: one.median_first_event_ms, rate: one.median_tokens_per_sec }]))
  const offers = book.items.flatMap(({ served_model: model, provider_slug: slug, display_name: called, service_tier: tier, billing_schema: rates, attribution, reasoning_efforts: efforts, synthetic, unverified }) => {
    const { rate_uncached_input: miss, rate_cache_read: hit, rate_generation: output, fixed_fee: fixed } = rates ?? {}
    if (!wanted.has(model) || synthetic || unverified || ![miss, output].every(amount) || fixed > 0 || !/^[\w.-]+$/.test(slug) || !['standard', 'flex'].includes(tier)) return []
    // Its speed is not told by class, and the other class is the slower one.
    const guess = tier !== 'standard' ? undefined : found.size > 0 ? found.get(`${slug} ${model}`) : before[model]?.find(({ seller }) => seller === slug)?.guess
    return [{ model, seller: sellerOf(slug, tier), ...typeof called === 'string' && called.trim() !== '' && { name: sellerOf(called.trim().slice(0, 40), tier) }, price: { miss: digits(miss * FEE), hit: digits((amount(hit) ? hit : miss) * FEE), output: digits(output * FEE) }, keeps: !attribution?.some(({ claim }) => claim === 'zero_retention'), ...Array.isArray(efforts) && { efforts }, ...guess && { guess } }]
  })
  // Of several offers of one seller the exchange takes the one that costs least; most of what agents send is cached.
  const weight = ({ price }) => 2 * price.miss + 97 * price.hit + price.output
  const byModel = Object.fromEntries([...Map.groupBy(offers.toSorted((a, b) => weight(a) - weight(b)), ({ model }) => model)].map(([model, rows]) => [model, rows.filter((row, i) => rows.findIndex(({ seller }) => seller === row.seller) === i).map(({ model: _, ...row }) => row)]))
  // A dry run buys nothing; it names the sellers the key's own rules leave out, for all models alike: so only as many as it takes to hear of every seller.
  const heard = new Set(), not = new Set(), slugOf = ({ seller }) => seller.split(' ')[0], slugs = (rows) => rows.map(slugOf)
  for (const [model, rows] of Object.entries(byModel)) {
    if (slugs(rows).every((slug) => heard.has(slug))) continue
    const { excluded } = await json(fetch, 'AI Exchange', `${EXCHANGE}/v1/exchange/dry-run`, withKey(key, { model, max_tokens: 16, messages: [{ role: 'user', content: 'Hello' }] })).catch(() => undefined) ?? {}
    if (!Array.isArray(excluded)) continue
    for (const slug of slugs(rows)) heard.add(slug)
    for (const { reason, provider } of excluded) if (reason === 'provider_not_allowed') not.add(provider)
  }
  // Of whom no dry run told, what was known before still counts.
  for (const row of Object.values(before).flat()) if (row.forbidden && !heard.has(slugOf(row))) not.add(slugOf(row))
  for (const row of Object.values(byModel).flat()) if (not.has(slugOf(row))) row.forbidden = true
  return byModel
}

/** By the host of a provider's address. `at` is the address to add it by. */
export const MARKETS = {
  'api.martllm.com': { name: 'MartLLM', at: 'https://api.martllm.com/v1', prices: martPrices, left: martLeft, off: 'none' },
  'api.wokey.ai': { name: 'Wokey', at: 'https://api.wokey.ai/v1', prices: wokeyPrices, left: wokeyLeft },
  // What is left there is told to apps its owners have registered, not to a key.
  'unused.market': { name: 'unused.market', at: 'https://unused.market', prices: unusedPrices },
  'router.inference.ai.exchange': { name: 'AI Exchange', at: 'https://router.inference.ai.exchange/v1', prices: exchangePrices, left: exchangeLeft, sellers: exchangeSellers },
  // The same service at five addresses.
  ...Object.fromEntries(['api', 'us', 'jp', 'sg', 'hk'].map((place) => `${place}.icodeeasy.ai`).map((host) => [host, { name: 'ICE', at: 'https://api.icodeeasy.ai/v1', prices: icePrices, left: iceLeft(host) }])),
}

/** The word that switches thinking off at an address; undefined where none is known. A model there thinks when it is told nothing. */
export const offAt = (baseURL) => { const host = URL.parse(baseURL ?? '')?.hostname ?? ''; return Object.hasOwn(MARKETS, host) ? MARKETS[host].off : undefined }

/** What dsh's settings say of a provider, without secrets; undefined for one they do not have. */
export function profileOf(ctx, provider) {
  const entry = (ctx.get('llm')?.listConfigurableProviders?.() ?? []).find((one) => one.provider === provider)
  const form = (ctx.get('settings')?.describe?.({ redactSecrets: true }) ?? []).find(({ ns }) => ns === entry?.settingsNs)
  return entry && entry.settingsPath.reduce((value, step) => value?.[step], form?.value)
}

/**
 * dsh's providers that are such a market: { [provider]: { host, keyRef } }. dsh's settings say where a provider goes and
 * under which name its key is kept; the key itself is not among them.
 */
export function marketsOf(ctx) {
  const entries = ctx.get('llm')?.listConfigurableProviders?.() ?? [], forms = new Map((ctx.get('settings')?.describe?.({ redactSecrets: true }) ?? []).map(({ ns, value }) => [ns, value]))
  return Object.fromEntries(entries.flatMap(({ provider, settingsNs, settingsPath }) => {
    const profile = settingsPath.reduce((value, step) => value?.[step], forms.get(settingsNs)), url = URL.parse(profile?.baseURL ?? '')
    return url?.protocol === 'https:' && url.port === '' && Object.hasOwn(MARKETS, url.hostname) ? [[provider, { host: url.hostname, keyRef: profile.apiKeyEnv }]] : []
  }))
}
