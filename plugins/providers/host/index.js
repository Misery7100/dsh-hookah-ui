/** Server half of Providers: what is left at each provider, the price of every model, and the service Projects asks. */
import { chmodSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { creditsLeft, signInOf as anthropicSignIn } from './anthropic.js'
import { openChoice } from './choice.js'
import { accountLeft, keyLeft } from './left.js'
import { readDeepseek, readHolidays, readQwen } from './hours.js'
import { readList, readScores } from './list.js'
import { callOf, eventsAfter, subagentAddress } from '../../projects/host/common.js'
import { foldUsage, usageCost } from '../../projects/host/store.js'
import { LANES, USUAL, registerLanes, startOf } from './lanes.js'
import { MARKETS, dollarsFrom, marketsOf, profileOf, offAt } from './markets.js'
import { findEfforts, hasModel } from './efforts.js'
import { askTyped, lookFor, openFormats, otherOf, placesOf, readPublished, recordOf, saidNo, suited } from './formats.js'
import { KINDS, LIMITS, effortEntry, foundOf, indexOf, keyOf, learn, modelsOf, paidOf } from './models.js'
import { checkOwn, isPlan, listed, priceOf } from './prices.js'
import { quotaLeft, signInOf as qwenSignIn } from './qwen.js'
import { openWork } from './work.js'

export const name = 'hookah-providers'

/** The public pages prices and hours come from, and what they are called on the page (0158 rows 5, 16). */
const LISTS = { prices: ['models.dev', readList], deepseek: ['LiteLLM', readDeepseek], qwen: ['Qwen Cloud', readQwen], holidays: ['holiday-cn', readHolidays], scores: ['OpenRouter', readScores],
  // A market's list is read only while dsh has a provider there (0158 row 25).
  ...Object.fromEntries(Object.entries(MARKETS).map(([host, { name, prices }]) => [host, [name, prices]])) }

const HOUR = 3600_000, DAY = 24 * HOUR
/** A reading older than this is taken again when a page asks (0158 row 9). */
const FRESH_MS = 10 * 60_000
/** How soon a call of a seller without a known speed is looked at after the last look. */
const SOON_MS = 20_000
/** Counts up when more is kept of a list: one kept in an earlier form is read again at once. */
const FORM = 4
/** What the line about another seller is in a session (0177 row 9): a dsh without this plugin passes over it. */
const LINE = 'plugin:hookah-harness/lane'
const { dshImport } = createRequire(import.meta.url)('../../ui/host/copies.cjs')
/** dsh's settings of every provider whose models are chosen one by one. */
const CHOSEN = 'llm-pi-ai'
/** Providers that say what is left to their own console page only, by dsh's id: where dsh keeps that sign-in, beside its other keys, and how it is read and used (0158 rows 11, 23). */
const CONSOLES = {
  'qwen-token-plan-individual': { key: 'HOOKAH_QWEN_CLOUD_SIGN_IN', signInOf: qwenSignIn, left: quotaLeft, again: 'Qwen Cloud does not take this sign-in. Load its page again and copy the line api.json anew.' },
  anthropic: { key: 'HOOKAH_CLAUDE_CONSOLE_SIGN_IN', signInOf: anthropicSignIn, left: creditsLeft, again: 'The Claude Console does not take this sign-in. Load its page again and copy the line credits anew. If that changes nothing, it takes the sign-in from your browser only.' },
}
const BODY_LIMIT = 256 * 1024
/** What a provider is called when dsh has nothing but its id for a name (0158 row 21). */
const NAMES = { 'qwen-token-plan-individual': 'Qwen Token Plan', 'qwen-token-plan-individual-cn': 'Qwen Token Plan (China)', 'qwen-token-plan': 'Qwen Token Plan for teams', 'qwen-token-plan-cn': 'Qwen Token Plan for teams (China)', 'deepseek-official': 'DeepSeek API', 'deepseek-account': 'DeepSeek', anthropic: 'Anthropic' }

/** The version of dsh this package is built for, which DeepSeek is told. */
const version = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')).config.dsh

/** One JSON file, read again only when it changed: two dsh may share the folder, and neither keeps an old copy. */
function file(path, empty) {
  let seen, value
  return {
    read() {
      try {
        const { mtimeMs, size } = statSync(path), stamp = `${mtimeMs} ${size}`
        if (stamp !== seen) { value = { ...empty, ...JSON.parse(readFileSync(path, 'utf8')) }; seen = stamp }
        return value
      } catch (error) {
        if (error?.code === 'ENOENT') return empty
        throw error
      }
    },
    write(next) {
      const beside = `${path}.${process.pid}.tmp`
      writeFileSync(beside, JSON.stringify(next))
      chmodSync(beside, 0o600)
      renameSync(beside, path)
      seen = undefined
    },
  }
}

export function apply(ctx, config = {}) {
  const root = config.root ?? join(homedir(), '.dsh', 'hookah-harness', 'providers'), fetch = config.fetch ?? globalThis.fetch
  mkdirSync(root, { recursive: true })
  // `own` is what the owner says about models' prices, `update` and `menu` are the switches of the page,
  // `names` what the owner calls a provider, by its id, `same` which model an unclear name is, `off` the sellers no lane
  // takes, `unseen` those of them the page leaves out, `hidden` the models left out of the page and the lanes, `limits` what the owner changed of LIMITS,
  // `formats` in which other formats a provider's models are asked, by its id (0180 5.1).
  const store = file(join(root, 'store.json'), { update: true, menu: true, own: [], names: {}, same: {}, off: [], unseen: [], hidden: [], limits: {}, formats: {} })
  /** What was last read of each of LISTS: { at, value }. */
  const list = file(join(root, 'lists.json'), {})
  /** What each provider last said it has: { [provider]: { at, from, given } }, `from` the address it was asked at. */
  const stock = file(join(root, 'stock.json'), {})
  /** Which formats each provider publishes for its models: { [provider]: { at, from, said } }, `said` null where it publishes none. */
  const published = file(join(root, 'formats.json'), {})
  const lists = () => {
    const known = Object.fromEntries(Object.entries(list.read()).map(([key, { value }]) => [key, value]))
    return { ...known, markets: Object.fromEntries(Object.entries(markets).map(([provider, { host }]) => [provider, { name: MARKETS[host].name, models: known[host] }])) }
  }
  const warn = (what, error) => ctx.logger?.warn?.(`hookah-providers: ${what}: ${error?.message ?? error}`)

  /** dsh's providers and models. One that did not answer this time keeps the models it had. */
  let groups = new Map()
  /** Which of them are markets: { [provider]: { host, keyRef } }. */
  let markets = {}
  async function catalog() {
    const answer = await ctx.get('modelController')?.catalog()
    try { markets = marketsOf(ctx) } catch (error) { warn('markets not found', error) }
    formats.sync()
    if (answer === undefined) return [...groups.values()]
    const failed = new Set(answer.failures?.map(({ id }) => id))
    const next = new Map([...groups].filter(([id]) => failed.has(id)))
    for (const group of answer.groups) if (!Object.hasOwn(LANES, group.id)) next.set(group.id, { id: group.id, name: group.name, models: group.models.map(({ id, name }) => ({ id, name })) })
    groups = next
    return [...groups.values()]
  }

  // ---- formats (0180) ----

  /** The providers somebody set up with an address and models of their own, `[[provider, profile]]`. One that dsh knows by itself is left as it is: what dsh knows of its models goes by its id, and a route of ours has another. */
  function addressed() {
    const form = (ctx.get('settings')?.describe?.({ redactSecrets: true }) ?? []).find(({ ns }) => ns === CHOSEN)
    return (ctx.get('llm')?.listConfigurableProviders?.() ?? []).filter(({ settingsNs, declared }) => settingsNs === CHOSEN && declared)
      .map(({ provider, settingsPath }) => [provider, settingsPath.reduce((value, step) => value?.[step], form?.value)])
      .filter(([, profile]) => otherOf(profile) !== undefined && profile.models?.length > 0)
  }
  /** What is known of a provider's formats now, as `placesOf` wants it. */
  function formatsNow(provider, profile) {
    const kept = published.read()[provider]
    return [profile, recordOf(store.read().formats[provider], profile), kept?.from === profile.baseURL ? kept.said : undefined]
  }
  const formats = openFormats({ warn, read: () => addressed().map(([provider, profile]) => [provider, ...formatsNow(provider, profile)]) })
  const addressOf = (provider) => {
    const profile = addressed().find(([id]) => id === provider)?.[1]
    if (profile === undefined) throw new Error('This provider has no address of its own with a format Hookah knows')
    return profile
  }
  /** A provider's settings with its key. Both are of the same moment: a key that is put in with a new address never goes to the one before. */
  async function keyed(provider) {
    const profile = addressOf(provider), key = await secretOf(profile)
    unmoved(provider, profile)
    return { profile, key }
  }
  const unmoved = (provider, before) => {
    const now = profileOf(ctx, provider)
    if (['baseURL', 'apiKeyEnv', 'api'].some((part) => now?.[part] !== before?.[part])) throw new Error('The settings of this provider were changed meanwhile. Try again')
  }
  /** Where a model of a provider is asked and how, one it does not have yet too; undefined where dsh's settings alone say it. */
  function placeOf(provider, model) {
    const found = addressed().find(([id]) => id === provider)
    if (found === undefined) return undefined
    const [profile, ...rest] = formatsNow(...found), models = profile.models.some(({ id }) => id === model) ? profile.models : [...profile.models, { id: model }]
    return placesOf({ ...profile, models }, ...rest).find((place) => place.models.includes(model))
  }
  /** What providers publish of their formats, once a day, or now for the one that is named. */
  async function readFormats(only) {
    const kept = published.read(), due = addressed().filter(([id, { baseURL }]) => only === undefined ? kept[id]?.from !== baseURL || Date.now() - kept[id].at >= DAY : id === only)
    if (due.length === 0) return
    const news = await Promise.all(due.map(async ([id, { baseURL }]) => {
      try { return [id, { at: Date.now(), from: baseURL, said: await readPublished(baseURL, fetch) }] } catch {
        // One that is silent counts with what it said before, and is asked again in an hour.
        return [id, { said: null, ...kept[id]?.from === baseURL && kept[id], from: baseURL, at: Date.now() - DAY + 60 * 60_000 }]
      }
    }))
    published.write({ ...published.read(), ...Object.fromEntries(news) })
    formats.sync()
  }
  let publishing
  const readFormatsDaily = () => { publishing ??= readFormats().catch((error) => warn('formats not read', error)).finally(() => { publishing = undefined }) }
  const keepFormats = (provider, { baseURL }, record) => { change({ formats: { ...store.read().formats, [provider]: { ...record, at: baseURL } } }); formats.sync() }
  /** What the page says of a provider's formats; undefined for one that has none beside dsh's settings. */
  function formatsOf(provider, all) {
    const found = all.find(([id]) => id === provider)
    if (found === undefined) return undefined
    const [profile, record, said] = formatsNow(...found), named = (id) => ({ id, name: models.find(({ sellers }) => sellers.some((one) => one.provider === provider && one.model === id))?.name ?? profile.models.find((one) => one.id === id).name ?? id })
    const [first, ...rest] = placesOf(profile, record, said), quiet = rest.find((one) => one.quiet)?.models ?? []
    const places = [{ ...first, models: [...first.models, ...quiet] }, ...rest.filter((one) => !one.quiet)].map(({ models, ...one }) => ({ ...one, models: models.map(named), ...one.id !== '' && { down: formats.downAt(provider, one.id) } }))
    // Whether models are left that would gain by a format nobody has found yet.
    const wanted = suited(profile, record), looks = !rest.some(({ id }) => id === 'other') && wanted.some((id) => first.models.includes(id)), no = saidNo(profile, record, said)
    // What a look found out holds for the models there were then; one that came later is not known.
    const tried = no !== undefined ? { at: published.read()[provider].at, why: no } : wanted.every((id) => record.tried?.models?.includes(id)) ? record.tried : undefined
    return { places: places.filter(({ models }) => models.length > 0), looks, keeps: record.keeps === true, ...looks && (record.off ? { off: true } : tried && { tried }) }
  }

  // ---- prices ----

  /**
   * The price in force of every model dsh lists, and of those the owner has priced themselves; a listed one without a
   * price has no numbers. One of a provider that did not answer is left out: nothing is known of it now.
   */
  async function prices() {
    const all = await catalog(), { own } = store.read(), known = lists()
    const pairs = [...all.flatMap((group) => group.models.map((model) => [group.id, model.id])), ...own.map((one) => [one.provider, one.model])]
    return [...new Map(pairs.map((pair) => [JSON.stringify(pair), pair])).values()].flatMap(([provider, model]) => {
      const price = priceOf(known, own, provider, model)
      const { source, hoursFrom, ...numbers } = price ?? {}
      return [{ provider, model, ...numbers }]
    })
  }
  /** What the sellers inside the markets ask, each as a model of its own, '<model>@<seller>' (0177 row 3). */
  const sellerPrices = () => models.flatMap(({ sellers }) => sellers).filter(({ seller }) => seller !== undefined)
    .map(({ provider, model, seller, price: { source, hoursFrom, ...numbers } }) => ({ provider, model: `${model}@${seller}`, ...numbers }))

  // ---- models and their sellers (0177) ----

  // dsh calls many providers by their id; the list has the names people know.
  const listName = (id) => lists().prices?.[listed(id)]?.name
  const usualName = ({ id, name }) => name !== id ? name : Object.hasOwn(NAMES, id) ? NAMES[id] : listName(id) ?? name
  const nameOf = (group) => { const { names } = store.read(); return Object.hasOwn(names, group.id) ? names[group.id] : usualName(group) }

  const work = openWork(root)
  /** The sellers inside a market that sold something in the last seven days. Projects keeps every price it is told, so it hears of these alone. */
  const sold = () => new Set(work.steps().filter(({ seller }) => seller !== undefined).map(({ provider, model, seller }) => `${provider}/${model}@${seller}`))
  const toldPrices = async () => { const all = await prices(), names = sold(); return [...all, ...sellerPrices().filter(({ provider, model }) => names.has(`${provider}/${model}`))] }
  /** Every model with its sellers, as last worked out. */
  let models = []
  const limits = () => { const { limits: { night, work, ...numbers } } = store.read(); return { ...LIMITS, ...numbers, night: { ...LIMITS.night, ...night }, work: { ...LIMITS.work, ...work } } }
  /** Whether a seller says it keeps no prompts, where the owner asks for that. Only sellers inside a market say it. */
  const silent = ({ keeps }) => !limits().keeps || keeps === false
  /** The models with the sellers a lane may take (0177 row 8). */
  const forLanes = () => models.filter(({ hidden }) => !hidden).map((model) => ({ ...model, all: model.sellers, sellers: model.sellers.filter((seller) => seller.used && !seller.forbidden && seller.price !== undefined && silent(seller)) })).filter(({ sellers }) => sellers.length > 0)
  /** Every provider's model that is one of the lanes', as `provider/model`: the menu has it once. */
  const ofLanes = () => Object.fromEntries(forLanes().flatMap(({ id, all }) => all.map(({ provider, model }) => [`${provider}/${model}`, id])))
  /** What dsh says of a provider's model: the levels of thinking it takes there. */
  const effortsOf = async (provider, model) => (await ctx.get('llm')?.resolveModelInfo?.(provider, model).catch(() => undefined))?.reasoning?.efforts.map(({ id }) => id)
  let surveyed = 0, plansRead = 0, offered = '[]'
  function readPlans() { plansRead = Date.now(); for (const id of groups.keys()) if (isPlan(id)) read(id) }
  async function survey() {
    surveyed = Date.now()
    const all = await catalog()
    const groups = await Promise.all(all.map(async (group) => ({ ...group, name: nameOf(group), models: await Promise.all(group.models.map(async (model) => { const efforts = await effortsOf(group.id, model.id); return { ...model, ...efforts && { efforts } } })) })))
    // Read only now: what the owner changed while dsh was asked counts.
    const { own, same, off, unseen, hidden } = store.read(), known = () => JSON.stringify(forLanes().map(({ id, name, sellers }) => [id, name, sellers.map(({ key, efforts }) => [key, efforts])]))
    models = modelsOf({ groups, lists: lists(), offers: list.read().offers?.value, kept: { own, same, off, unseen }, learned: learn(work.steps()) }).map((model) => ({ ...model, ...hidden.includes(model.id) && { hidden: true }, lanes: Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, choice.first({ ...model, all: model.sellers, sellers: model.sellers.filter(silent) }, kind)])) }))
    // Against what dsh was told last: a limit that leaves sellers out counts before this runs.
    const now = known()
    if (now !== offered) { offered = now; lanes?.changed() }
    return models
  }
  /** Who sells inside the markets, read again when it is ten minutes old: offers there come and go. */
  let asking
  function readOffers() {
    const kept = list.read().offers, idsOf = (provider) => groups.get(provider)?.models.map(({ id }) => id) ?? []
    // While dsh starts it names no models yet: that is no answer to keep.
    const named = Object.entries(markets).filter(([provider, { host }]) => MARKETS[host].sellers && idsOf(provider).length > 0)
    const news = named.some(([provider]) => idsOf(provider).some((id) => !kept?.of?.[provider]?.includes(id)))
    if (asking !== undefined || named.length === 0 || !store.read().update || (!news && Date.now() - kept.at < FRESH_MS)) return asking
    const of = Object.fromEntries(named.map(([provider]) => [provider, idsOf(provider)]))
    asking = Promise.all(named.map(async ([provider, { host, keyRef }]) => {
      const key = keyRef && (await credentials()?.resolve(keyRef))?.value?.trim(), wanted = of[provider]
      try { return [provider, (key && sound(key) ? await MARKETS[host].sellers(key, fetch, wanted, kept?.value?.[provider]) : undefined) ?? {}] } catch (error) {
        warn(`sellers at ${MARKETS[host].name} not read`, error)
        return [provider, kept?.value?.[provider] ?? {}]
      }
    })).then((read) => { list.write({ ...list.read(), offers: { at: Date.now(), of, value: Object.fromEntries(read) } }) }).then(survey).then(tell)
      .catch((error) => warn('sellers not read', error)).finally(() => { asking = undefined })
    return asking
  }
  /** What models a provider has to offer, for the one who adds it or some of its models. */
  async function found({ provider, baseURL, api, models: given }) {
    if (typeof provider !== 'string' || !Array.isArray(given) || given.length > 5000 || given.some((one) => typeof one?.id !== 'string' || (one.name !== undefined && typeof one.name !== 'string'))) throw new Error('Say which models')
    const host = URL.parse(baseURL ?? '')?.hostname, known = lists()
    // A market that is new here: its prices are read now, not when the list is due.
    if (Object.hasOwn(MARKETS, host ?? '') && known.markets[provider] === undefined && store.read().update) known.markets[provider] = { name: MARKETS[host].name, models: known[host] ?? await LISTS[host][1](fetch).catch(() => undefined) }
    await survey()
    const offers = foundOf({ provider, off: offAt(baseURL), given, lists: known, kept: store.read(), all: models, learned: learn(work.steps()) })
    // For one that is being added: in which format each will be asked, where the provider publishes it.
    const profile = { baseURL, api, models: given }, said = api !== undefined && otherOf(profile) !== undefined && store.read().update ? await readPublished(baseURL, fetch).catch(() => null) : null
    const other = said === null ? [] : placesOf(profile, recordOf(undefined, profile), said).filter(({ id }) => id === 'other')
    return { models: offers, formats: Object.fromEntries(other.flatMap(({ api, models }) => models.map((id) => [id, api]))) }
  }
  /**
   * What the owner's providers have beside the models dsh lists: each provider is asked when the page wants to know, at most
   * once a day, by dsh itself, which has the keys. One that does not answer counts with what it said last; `silent` names it.
   */
  async function index() {
    await survey()
    const llm = ctx.get('llm'), entries = llm?.listConfigurableProviders?.() ?? [], kept = stock.read()
    const mine = [...groups.values()].flatMap((group) => {
      const entry = entries.find(({ provider }) => provider === group.id), { baseURL = entry?.defaultBaseURL, api, models: chosen } = profileOf(ctx, group.id) ?? {}
      return entry?.settingsNs === CHOSEN && chosen?.length > 0 ? [{ provider: group.id, name: nameOf(group), have: group.models.map(({ id }) => id), baseURL, api }] : []
    })
    const said = await Promise.all(mine.map(async ({ provider, baseURL, api }) => {
      const last = kept[provider]?.from === baseURL ? kept[provider] : undefined
      if (last !== undefined && Date.now() - last.at < DAY) return { ...last, ok: true }
      try { return { at: Date.now(), from: baseURL, given: await llm.discoverModels(CHOSEN, { provider, ...baseURL && { baseURL }, ...api && { api } }, AbortSignal.timeout(15_000)), ok: true } } catch (error) {
        warn(`models of ${provider} not read`, error)
        return { at: 0, from: baseURL, given: [], ...last }
      }
    }))
    stock.write(Object.fromEntries(mine.map(({ provider }, i) => { const { ok, ...one } = said[i]; return [provider, one] })))
    return {
      models: indexOf({ stock: mine.map((one, i) => ({ ...one, off: offAt(one.baseURL), given: said[i].given })), lists: lists(), kept: store.read(), all: models, learned: learn(work.steps()) }),
      silent: mine.filter((_, i) => !said[i].ok).map(({ name }) => name),
    }
  }
  /** The key of a provider's settings, to be sent to its address alone. */
  async function secretOf({ apiKeyEnv } = {}) {
    const key = (apiKeyEnv && (await credentials()?.resolve(apiKeyEnv))?.value?.trim()) || undefined
    if (key !== undefined && !sound(key)) throw new Error('The key has characters that cannot be sent')
    return key
  }
  /** Which levels of thinking a model takes. A provider is asked at the address in dsh's settings alone: its key goes nowhere else. */
  async function efforts({ provider, model }) {
    if (typeof model !== 'string' || model === '') throw new Error('Say which model')
    const profile = profileOf(ctx, provider), { baseURL, api } = profile ?? {}
    if (typeof baseURL !== 'string') throw new Error('This provider has no address of its own to ask')
    const key = await secretOf(profile)
    unmoved(provider, profile)
    const { efforts: levels, why } = await findEfforts({ baseURL, api, ...placeOf(provider, model), key, model }, fetch)
    return levels ? { efforts: levels, entry: effortEntry(levels, 'none') } : { why }
  }
  /** Whether a place of a provider answers now, in one word of its first model. */
  async function ping({ provider, place }) {
    // The models that differ in the level alone stand in the row of the settings' format.
    const { profile, key } = await keyed(provider), one = placesOf(...formatsNow(provider, profile)).find(({ id, quiet, models }) => (id === place || (quiet && place === '')) && models.length > 0)
    if (one === undefined) throw new Error('No model is asked there')
    const { has, why } = await hasModel({ api: one.api, baseURL: one.baseURL, key, model: one.models[0], headers: profile.headers }, fetch)
    if (has) formats.again(provider, place)
    return has ? {} : { why }
  }
  /** Whether a provider has a model it may not list, and what that model is, costs and needs (0178 row 6). Its key goes to its address in dsh's settings, or the one dsh has for it, alone. */
  async function check({ provider, model: typed }) {
    const model = typeof typed === 'string' ? typed.trim() : ''
    if (!/^[\x21-\x7e]{1,200}$/.test(model)) throw new Error('Type the name as the provider writes it, without spaces')
    const entry = ctx.get('llm')?.listConfigurableProviders?.().find((one) => one.provider === provider)
    if (entry?.settingsNs !== CHOSEN) throw new Error('dsh itself says which models this provider has')
    const profile = profileOf(ctx, provider), { baseURL = entry.defaultBaseURL, api, headers } = profile ?? {}, key = await secretOf(profile)
    unmoved(provider, profile)
    const { has, why } = await hasModel({ baseURL, api, ...placeOf(provider, model), key, model, headers }, fetch)
    return has ? { has, offer: (await found({ provider, baseURL, models: [{ id: model }] })).models[0] } : { why }
  }
  /** A summary takes the whole session once more, so it is that session's kind of work; titles and the like are small jobs. */
  const kindOf = ({ sessionId, purpose = 'assistant' }) => !['assistant', 'compaction'].includes(purpose) ? 'small' : sessionId !== undefined && ctx.get('hookahProjects')?.kindOf(sessionId) || 'chats'
  /** Whether nothing is left of a plan until one of its windows begins anew. */
  const empty = (provider) => readings.get(provider)?.windows?.some(({ left, resetsAt }) => left <= 0 && !(resetsAt <= Date.now())) === true
  const choice = openChoice({ limits, empty, kindOf })
  /** Whether another hour began, with another price. */
  const turned = () => models.some(({ sellers }) => sellers.some(({ turn }) => turn?.at <= Date.now()))
  /** Who takes a call. Offers, hours and plans change also while no page is open. */
  function pick(call) {
    if (Date.now() - plansRead > FRESH_MS) readPlans()
    if (Date.now() - surveyed > FRESH_MS || turned()) survey().then(readOffers).catch((error) => warn('models not read', error))
    return choice.pick(call)
  }
  /** Ask a seller once for a made-up text as long as a step of this work, to see how fast it is (0177 row 6); TRIES of them say it (0178 row 4). */
  async function trial({ key, kind }) {
    const seller = models.flatMap(({ sellers }) => sellers).find((one) => one.key === key)
    if (seller === undefined || seller.forbidden || !Object.hasOwn(KINDS, kind) || lanes === undefined) throw new Error('This seller cannot be tried now')
    const maxTokens = Math.min(500, Math.max(50, Math.round(learn(work.steps()).mixes[kind].step))), signal = AbortSignal.timeout(90_000)
    // Another text each time: one that was asked before could come out of a cache.
    const message = { id: randomUUID(), role: 'user', content: [{ type: 'text', text: `Write a long plain story about the number ${Math.floor(Math.random() * 1e6)}, without a title.` }], source: { kind: 'user' } }
    try { await lanes.ask({ ...seller, trial: true }, { messages: [message], maxTokens, signal, ...seller.efforts?.includes('off') && { reasoningEffort: 'off' } }) } catch (error) { throw new Error(signal.aborted ? 'It took more than 90 seconds' : error.message) }
    await survey()
  }
  let lanes
  // A line that cannot be written is no reason to lose the turn.
  async function note(session, line) { try { (await import(dshImport('@deepseek-ai/dsh-session-store'))).appendPluginRecord(session, LINE, line) } catch (error) { warn('a line about another seller not written', error) } }
  ctx.inject(['llm', 'modelController'], (ctx) => {
    if (typeof ctx.llm.registerAdapter !== 'function') return
    let late, stopped = false
    const heard = sold()
    // A provider names no model until dsh has read its key, and nothing tells when that is. One that has no key is asked these few times for nothing.
    async function start() {
      for (const wait of [0, 500, 1000, 2000, 4000, 8000]) {
        await new Promise((go) => { setTimeout(go, wait).unref?.() })
        if (stopped) return
        try { await survey(); readPlans() } catch (error) { warn('models not read', error) }
        if ((ctx.llm.listProviders?.() ?? []).every(({ id }) => Object.hasOwn(LANES, id) || groups.get(id)?.models.length > 0)) return
      }
    }
    lanes = registerLanes(ctx, {
      formats,
      models: forLanes, pick, next: choice.next, failed: choice.failed, note, ready: Promise.race([start(), new Promise((go) => { late = setTimeout(go, 20_000); late.unref?.() })]),
      record: (step, options, seller) => {
        const { provider, model } = options, who = seller?.provider === provider ? seller.seller : undefined, name = `${provider}/${model}@${who}`
        if (!seller?.trial) choice.served(options, seller ?? { provider, plan: isPlan(provider) })
        try { work.add({ ...step, kind: seller?.trial ? 'trial' : kindOf(options), provider, model, ...who !== undefined && { seller: who } }) } catch (error) { warn('a call not written down', error) }
        // Of a seller nobody has timed a few calls say how fast it is, and its session waits for that (0178 row 2).
        if (!seller?.trial && step.out >= 20 && Date.now() - surveyed > SOON_MS && models.some(({ sellers }) => sellers.some((one) => one.key === keyOf({ provider, model, seller: who }) && one.kinds[kindOf(options)].step === undefined))) survey().catch((error) => warn('models not read', error))
        if (who === undefined || heard.has(name)) return
        heard.add(name)
        tell().catch((error) => warn('prices not told', error))
      },
    })
    lanes.show(true)
    // Nothing waits for it, and by then Projects can say which session does which work.
    const reading = setTimeout(() => { work.past(config.sessions ?? join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'sessions'), (sessionId) => kindOf({ sessionId })).then(survey).catch((error) => warn('earlier calls not read', error)) }, 5000)
    reading.unref?.()
    // A provider or a model was added, or taken away. The lanes' own change comes here too and finds nothing new.
    ctx.on('llm/adapters-updated', () => { survey().then(readOffers).catch((error) => warn('models not read', error)) })
    ctx.effect(() => () => { stopped = true; clearTimeout(late); clearTimeout(reading); lanes = undefined }, 'hookah-providers: lanes')
  })

  ctx.inject(['llm', 'piAiProviders', 'settings'], (ctx) => {
    formats.open(ctx)
    const there = () => { const set = ctx.settings.describe({ redactSecrets: true }).find(({ ns }) => ns === CHOSEN)?.value?.providers; return set && new Set(Object.keys(set)) }
    let here = there() ?? new Set()
    ctx.on('settings/document-updated', (ns) => {
      if (ns !== CHOSEN) return
      // One that is removed takes along what was said of its formats: added anew, its key goes nowhere it was not given for. One that was
      // never here may be another dsh's, which keeps its own in the same file.
      const now = there(), { formats: kept } = store.read(), gone = now === undefined ? [] : [...here].filter((id) => !now.has(id) && Object.hasOwn(kept, id))
      if (gone.length > 0) change({ formats: Object.fromEntries(Object.entries(kept).filter(([id]) => !gone.includes(id))) })
      here = now ?? here
      formats.sync()
    })
  })

  ctx.inject(['agentDefaultModel'], ({ agentDefaultModel: start }) => {
    const own = start.saveSelection
    start.saveSelection = function (next) { return own.call(this, startOf(next, this.currentSelection(), ofLanes())) }
    ctx.effect(() => () => { start.saveSelection = own }, 'hookah-providers: what new sessions start with')
  })

  const listeners = new Set()
  let told
  /** Tell those who watch, when a price is another one than they were told last. */
  async function tell() {
    if (listeners.size === 0) return
    const now = JSON.stringify(await toldPrices())
    if (now === told) return
    told = now
    for (const listener of listeners) listener()
  }

  const change = (part) => store.write({ ...store.read(), ...part })
  const setOwn = (entry) => change({ own: [...store.read().own.filter((one) => one.provider !== entry.provider || one.model !== entry.model), entry] })

  ctx.provide('hookahProviders', {
    prices: toldPrices,
    /** `listener` is called, without anything, whenever a price has changed; returns what ends that. */
    watch(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /** Take prices typed elsewhere before as the owner's own, for models that have none here (0158 row 7). */
    adopt(earlier) {
      const { own } = store.read(), has = (entry) => own.some((one) => one.provider === entry.provider && one.model === entry.model)
      const taken = earlier.map(checkOwn).filter((entry) => !has(entry))
      if (taken.length > 0) change({ own: [...own, ...taken] })
      return survey().then(tell)
    },
  })

  // ---- the lists ----

  /** By list: when it was last asked for, and why it did not answer. */
  const tried = {}, failed = {}
  const used = (key) => !Object.hasOwn(MARKETS, key) || Object.values(markets).some(({ host }) => host === key)
  let updating
  /** Read what is a day old, and a market's prices at the next hour: some change theirs within the day. After a failure not before an hour has passed (0158 rows 5, 25). */
  function update() {
    if (updating !== undefined || !store.read().update) return updating
    readFormatsDaily()
    const now = Date.now(), kept = list.read()
    const due = Object.keys(LISTS).filter((key) => used(key) && (now - (kept[key]?.at ?? 0) >= (Object.hasOwn(MARKETS, key) ? HOUR - 60_000 : DAY) || kept[key].form !== FORM) && now - (tried[key] ?? 0) >= HOUR - 60_000)
    if (due.length === 0) return undefined
    // All at once and told once, so that a model's first price comes with its hours when both can be read.
    updating = Promise.all(due.map(async (key) => {
      const [who, read] = LISTS[key]
      tried[key] = now
      try {
        const value = await read(fetch)
        delete failed[key]
        return [[key, { at: Date.now(), form: FORM, value }]]
      } catch (error) {
        failed[key] = String(error?.message ?? error)
        warn(`${who} not read`, error)
        return []
      }
    })).then((read) => { if (read.flat().length > 0) list.write({ ...list.read(), ...Object.fromEntries(read.flat()) }) }).then(survey).then(tell)
      .catch((error) => warn('prices not told', error)).finally(() => { updating = undefined })
    return updating
  }

  // ---- what is left ----

  const credentials = () => ctx.get('credentials')
  /** By provider the sign-in its console refused last: it is not sent again, and another one is as soon as there is one. */
  const refused = new Map()
  async function consoleLeft(provider) {
    const { key, left: ask } = CONSOLES[provider], kept = await credentials()?.resolve(key)
    if (kept === undefined) return { state: 'not-connected' }
    if (kept.value === refused.get(provider)) return { state: 'signed-out' }
    let signIn
    // The parser's own words would repeat a part of it, and so would fetch's of a character no header takes.
    try { signIn = JSON.parse(kept.value) } catch {}
    if (!sound(signIn)) throw new Error('the sign-in kept by dsh is damaged; connect again')
    const left = await ask(signIn, fetch)
    if (left.state === 'signed-out') refused.set(provider, kept.value)
    else refused.delete(provider)
    return left
  }
  /** Whether what is kept holds only texts that can be sent. */
  const sound = (value) => typeof value === 'string' ? /^[\x21-\x7e]*$/.test(value) : value !== null && typeof value === 'object' && Object.values(value).every(sound)
  const consoleOf = (provider) => {
    if (!Object.hasOwn(CONSOLES, provider)) throw new Error('There is nothing to connect for this provider')
    return CONSOLES[provider]
  }
  /** How to learn what is left, by dsh's provider. */
  const READERS = {
    'deepseek-account': () => accountLeft(ctx, { version, locale: 'en', timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60 }),
    'deepseek-official': () => keyLeft(ctx, fetch),
    ...Object.fromEntries(Object.keys(CONSOLES).map((provider) => [provider, () => consoleLeft(provider)])),
  }

  /** With the key dsh has for a market, sent to that market's own address only. */
  async function marketLeft({ host, keyRef }) {
    const key = keyRef && (await credentials()?.resolve(keyRef))?.value?.trim()
    if (!key) return { state: 'unknown' }
    if (!sound(key)) throw new Error('the key kept by dsh cannot be sent')
    return MARKETS[host].left(key, fetch)
  }
  const readerOf = (provider) => READERS[provider] ?? (MARKETS[markets[provider]?.host]?.left ? () => marketLeft(markets[provider]) : undefined)

  /** By provider: { state, wallets | windows, at, error }; `at` is when the number was read, `asked` when it was last tried. */
  const readings = new Map(), reading = new Map(), inDollars = dollarsFrom(fetch)
  function read(provider, now = false) {
    const last = readings.get(provider), reader = readerOf(provider)
    if (reader === undefined || reading.has(provider)) return reading.get(provider)
    if (!now && last !== undefined && Date.now() - last.asked < FRESH_MS) return undefined
    const mark = {}
    const job = reader().then(inDollars).then((left) => ({ ...left, at: Date.now() }), (error) => ({ ...(last ?? { state: 'failed' }), error: String(error?.message ?? error) }))
      .then((left) => { if (reading.get(provider)?.mark === mark) readings.set(provider, { ...left, asked: Date.now() }) })
      .finally(() => { if (reading.get(provider)?.mark === mark) reading.delete(provider) })
    reading.set(provider, Object.assign(job, { mark }))
    return job
  }
  /** Another account, or none: neither the number nor an answer on its way is of use. */
  const forget = (provider) => { readings.delete(provider); reading.delete(provider) }
  ctx.on('deepseek-account/signed-out', () => forget('deepseek-account'))
  ctx.on('deepseek-account/session-expired', () => forget('deepseek-account'))

  // ---- routes ----

  const rank = ({ id }) => isPlan(id) ? 0 : readerOf(id) ? 1 : 2
  async function state() {
    const all = await catalog(), set = addressed(), { update: updates, menu, own, names } = store.read(), known = lists()
    update()
    for (const { id } of all) read(id)
    tell().catch((error) => warn('prices not told', error))
    return {
      update: updates, menu, listAt: list.read().prices?.at, unread: Object.keys(LISTS).filter((key) => failed[key] && used(key)).map((key) => ({ list: LISTS[key][0], why: failed[key], at: list.read()[key]?.at })), busy: updating !== undefined || publishing !== undefined || reading.size > 0,
      // Plans first, then what has a balance, then the rest; by id, so that no line moves when a number comes.
      providers: all.toSorted((one, other) => rank(one) - rank(other)).map(({ id, name, models }) => {
        const { asked, ...left } = readings.get(id) ?? { state: readerOf(id) === undefined ? 'unknown' : 'reading' }
        const usual = usualName({ id, name }), shown = nameOf({ id, name })
        // `renamed`: dsh's own menu may say another name; dsh's account it calls by a translated one.
        return { id, name: shown, usual, renamed: Object.hasOwn(names, id) || shown !== name, plan: isPlan(id), connects: Object.hasOwn(CONSOLES, id), left, formats: formatsOf(id, set), models: models.map((model) => ({ ...model, price: priceOf(known, own, id, model.id), list: priceOf(known, [], id, model.id) })) }
      }),
    }
  }

  /**
   * What a subagent's calls cost so far (0045 row 3): each under today's price, in the hours of its own time. Without
   * a number while one of its models has no price.
   */
  async function spent(query) {
    const session = query.get('session'), parent = query.get('parent')
    if (!session || !parent) throw new Error('Say which subagent')
    const controller = ctx.get('sessionController')
    if (typeof controller?.events !== 'function') throw new Error('dsh does not show sessions here')
    const now = [...await prices(), ...sellerPrices()], ledger = {}, seen = {}
    for (const event of await eventsAfter(controller, subagentAddress(session, parent))) {
      const call = callOf(now, event, seen)
      if (call !== undefined) foldUsage(ledger, call.model, call.period, call.usage)
    }
    return { cost: usageCost(now, ledger).cost }
  }

  const ACTIONS = {
    async settings(body) {
      for (const key of ['update', 'menu']) if (body[key] !== undefined && typeof body[key] !== 'boolean') throw new Error(`${key} is on or off`)
      change({ ...typeof body.update === 'boolean' && { update: body.update }, ...typeof body.menu === 'boolean' && { menu: body.menu } })
    },
    /** An empty name gives the usual one back. */
    async name({ provider, name }) {
      if (typeof name !== 'string') throw new Error('Type a name')
      if (!(await catalog()).some(({ id }) => id === provider)) throw new Error('dsh does not list this provider now')
      const said = name.trim().replace(/\s+/g, ' ')
      if (said.length > 40) throw new Error('Use at most 40 characters')
      const { [provider]: _, ...others } = store.read().names
      change({ names: said === '' ? others : { ...others, [provider]: said } })
    },
    async price(body) {
      setOwn(checkOwn(body))
      await survey()
      await tell()
    },
    /** Which model an unclear name is; an empty one takes the answer back. */
    async same({ provider, model, id }) {
      if (![provider, model, id].every((one) => typeof one === 'string') || id.length > 200) throw new Error('Say which model it is')
      const { [`${provider}/${model}`]: _, ...others } = store.read().same
      change({ same: id === '' ? others : { ...others, [`${provider}/${model}`]: id } })
      await survey()
    },
    /** Whether the page and the lanes leave a model out. */
    async hide({ id, hidden }) {
      if (typeof hidden !== 'boolean' || !models.some((one) => one.id === id)) throw new Error('This model is not known now')
      change({ hidden: [...store.read().hidden.filter((one) => one !== id), ...hidden ? [id] : []] })
      await survey()
    },
    /** What the owner sets for the lanes, any part of it. */
    async limits({ fast, cheap, sessions, keeps, night = {}, work = {} }) {
      const number = (value, from, to, what, whole = true) => { if (value !== undefined && !(typeof value === 'number' && value >= from && value <= to && (!whole || Number.isInteger(value)))) throw new Error(`${what} is a number from ${from} to ${to}`) }
      number(fast, 1, 200, 'The part of the price'); number(cheap, 1, 20, 'How much slower', false); number(sessions, 1, 100, 'Sessions at once'); number(night.from, 0, 23, 'An hour'); number(night.to, 0, 23, 'An hour')
      for (const value of [keeps, night.on]) if (value !== undefined && typeof value !== 'boolean') throw new Error('This is on or off')
      for (const [kind, way] of Object.entries(work)) if (!Object.hasOwn(KINDS, kind) || !['fast', 'cheap'].includes(way)) throw new Error('A kind of work takes Fast or Cheap')
      const old = store.read().limits, given = Object.fromEntries(Object.entries({ fast, cheap, sessions, keeps }).filter(([, value]) => value !== undefined))
      const { on = old.night?.on, from = old.night?.from, to = old.night?.to } = night
      change({ limits: { ...old, ...given, night: { ...on !== undefined && { on }, ...from !== undefined && { from }, ...to !== undefined && { to } }, work: { ...old.work, ...work } } })
      await survey()
    },
    trial,
    /** A session takes its lane anew. */
    async again({ session }) { if (typeof session !== 'string' || session === '') throw new Error('Say which session'); choice.again(session) },
    /** Whether lanes may take a seller. */
    async seller({ key, used }) {
      if (typeof used !== 'boolean' || !models.some(({ sellers }) => sellers.some((one) => one.key === key))) throw new Error('This seller is not known now')
      const others = store.read().off.filter((one) => one !== key)
      change({ off: used ? others : [...others, key] })
      await survey()
      await tell()
    },
    /** Sellers the page leaves out or shows again; no lane takes one that is left out, and one that is shown again stays off (0178 row 10). */
    async unseen({ keys, unseen }) {
      const known = new Set(models.flatMap(({ sellers }) => sellers.map(({ key }) => key)))
      if (typeof unseen !== 'boolean' || !Array.isArray(keys) || keys.length === 0 || !keys.every((key) => known.has(key))) throw new Error('This seller is not known now')
      const { unseen: before, off } = store.read()
      change({ unseen: [...before.filter((key) => !keys.includes(key)), ...unseen ? keys : []], ...unseen && { off: [...new Set([...off, ...keys])] } })
      await survey()
      await tell()
    },
    /** Find out in which formats a provider answers: what it publishes, or else one word of one model (0180 5.6). */
    async look({ provider }) {
      addressOf(provider)
      if (store.read().update) await readFormats(provider)
      const { profile, key } = await keyed(provider), now = () => recordOf(store.read().formats[provider], profile), before = now(), news = await lookFor(...formatsNow(provider, profile), key, fetch)
      unmoved(provider, profile)
      // Read only now: what the owner said of this format while it was asked counts more than the answer.
      const { own, keeps, found: had, off } = now()
      if (off === before.off && had?.baseURL === before.found?.baseURL) keepFormats(provider, profile, { own, ...keeps && { keeps }, ...news })
      formats.again(provider, 'other')
      await survey()
    },
    /** Ask some of a provider's models at an address the owner typed, once it has answered for one of them; `place` is the one this takes the place of. */
    async address({ provider, place, baseURL, models: wanted }) {
      const { profile, key } = await keyed(provider), typed = typeof baseURL === 'string' ? baseURL.trim() : '', { protocol, username } = URL.parse(typed) ?? {}
      // The key goes there, so without https only for a provider that is asked so already.
      if (!['https:', URL.parse(profile.baseURL).protocol].includes(protocol) || username) throw new Error('An address starts with https://')
      const ids = Array.isArray(wanted) ? profile.models.map(({ id }) => id).filter((id) => wanted.includes(id)) : []
      if (ids.length === 0) throw new Error('Choose at least one model')
      const way = await askTyped(typed, { api: profile.api, key, model: ids[0], headers: profile.headers }, fetch)
      unmoved(provider, profile)
      // Read only now: what was changed while the address was asked counts.
      const { own, ...record } = recordOf(store.read().formats[provider], profile), others = own.filter(({ id }) => id !== place)
      let n = 1
      while (own.some(({ id }) => id === `a${n}`)) n++
      const left = others.map((one) => ({ ...one, models: one.models.filter((id) => !ids.includes(id)) })).filter(({ models }) => models.length > 0)
      // The same models at another address: it stays the format for all of their family, those that are added later too.
      const before = placesOf(...formatsNow(provider, profile)).find(({ id }) => id === 'other')?.models ?? []
      if (place === 'other' && way.api === otherOf(profile).api && before.length === ids.length && before.every((id) => ids.includes(id))) keepFormats(provider, profile, { ...record, found: way, own })
      else keepFormats(provider, profile, { ...record, ...place === 'other' && { off: otherOf(profile).api }, own: [...left, { id: own.some(({ id }) => id === place) ? place : `a${n}`, ...way, models: ids }] })
      await survey()
    },
    /** Its models are asked as the rest of the rules say again. */
    async unplace({ provider, place }) {
      const profile = addressOf(provider), { own, ...record } = recordOf(store.read().formats[provider], profile)
      if (place !== 'other' && !own.some(({ id }) => id === place)) throw new Error('This format is not there any more')
      keepFormats(provider, profile, { ...record, ...place === 'other' && { off: otherOf(profile).api }, own: own.filter(({ id }) => id !== place) })
      await survey()
    },
    /** Whether Claude models that are asked in a format beside dsh's settings keep their cache for an hour. */
    async keeps({ provider, on }) {
      if (typeof on !== 'boolean') throw new Error('This is on or off')
      const profile = addressOf(provider)
      if (profile.api === 'anthropic-messages') throw new Error("dsh's own settings have this for a provider in Claude's format")
      keepFormats(provider, profile, { ...recordOf(store.read().formats[provider], profile), keeps: on })
    },
    async refresh({ provider }) {
      if (readerOf(provider) === undefined) throw new Error('What is left there is not known')
      await read(provider, true)
    },
    async connect({ provider, request }) {
      const { key, signInOf, left: ask, again } = consoleOf(provider)
      if (typeof request !== 'string') throw new Error('Paste the copied request')
      const signIn = signInOf(request), left = await ask(signIn, fetch)
      if (left.state === 'signed-out') throw new Error(again)
      if (credentials() === undefined) throw new Error('dsh has no key store here')
      await credentials().set(key, JSON.stringify(signIn))
      forget(provider)
      refused.delete(provider)
      readings.set(provider, { ...left, at: Date.now(), asked: Date.now() })
    },
    async disconnect({ provider }) {
      await credentials()?.unset(consoleOf(provider).key)
      forget(provider)
    },
  }

  /** One route, for the owner of dsh only (0158 row 10). `said` is what answers once `act` is done, given what it gave. dsh has refused requests of other sites already. */
  const route = (method, act, limit = BODY_LIMIT, said = state) => async (req, res, peer) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify(body))
    }
    if (peer?.principal?.kind !== 'owner') return send(403, { error: 'owner access required' })
    if (req.method !== method) return send(405, { error: `${method} only` })
    try {
      if (method === 'GET') return send(200, await act(new URL(req.url ?? '/', 'http://dsh').searchParams))
      if (!/^application\/json\b/i.test(String(req.headers['content-type']))) return send(415, { error: 'content-type must be application/json' })
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > limit) return send(413, { error: 'That is too long' })
        chunks.push(chunk)
      }
      let body
      // The parser's own words would repeat a part of what was sent, which may be a sign-in.
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { return send(400, { error: 'body must be JSON' }) }
      return send(200, await said(await act(body ?? {})))
    } catch (error) {
      return send(400, { error: error?.message ?? String(error) })
    }
  }
  ctx.inject(['webServer'], (ctx) => {
    const serve = (path, method, act) => ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: `/hookah/providers/${path}`, auth: 'required', handler: route(method, act) }), `hookah-providers: ${path} route`)
    serve('state', 'GET', state)
    serve('spent', 'GET', spent)
    serve('models', 'GET', async () => {
      await survey()
      update()
      readOffers()
      // What the providers sell beside the models that are set up, as far as a list names it.
      const known = lists(), sells = (id) => Object.keys(known.markets[id]?.models ?? known.prices?.[listed(id)]?.models ?? {})
      const more = [...groups.values()].reduce((sum, { id, models }) => sum + sells(id).filter((model) => !models.some((one) => one.id === model)).length, 0)
      const names = Object.fromEntries((ctx.get('llm')?.listConfigurableProviders?.() ?? []).map(({ provider: id, displayName }) => [id, usualName({ id, name: displayName ?? id })]))
      // How many of the sellers in use the switch about prompts leaves out, each counted once whatever it sells.
      const inUse = new Map(models.filter(({ hidden }) => !hidden).flatMap(({ sellers }) => sellers.filter(({ used, forbidden }) => used && !forbidden).map(({ provider, seller, keeps }) => [JSON.stringify([provider, seller]), keeps === false])))
      return { limits: limits(), markets: Object.entries(MARKETS).map(([host, { name, at }]) => ({ host, name, at })), prompts: { of: inUse.size, out: [...inUse.values()].filter((promises) => !promises).length }, models, names, mixes: learn(work.steps()).mixes, paid: paidOf(work.steps(), models, await prices()), more, reading: asking !== undefined || updating !== undefined }
    })
    /** The lane of a session, for the menu of its model: its kind of work, what the usual lane is for it, and whom it has now. */
    serve('lane', 'GET', (query) => {
      const sessionId = query.get('session')
      if (!sessionId) throw new Error('Say which session')
      const kind = kindOf({ sessionId })
      return { kind, usual: choice.wayOf(USUAL, kind), ...choice.of(sessionId), sold: ofLanes(), names: Object.fromEntries(forLanes().flatMap(({ sellers }) => sellers.filter(({ seller }) => seller !== undefined).map(({ provider, model, seller, name }) => [`${provider}/${model}@${seller}`, name]))) }
    })
    // Questions of the page that change nothing; the key somebody types stays out of every answer and error.
    const answer = (path, act) => ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: `/hookah/providers/${path}`, auth: 'required', handler: route('POST', act, 1_000_000, (given) => given) }), `hookah-providers: ${path} route`)
    answer('found', found)
    answer('index', index)
    answer('efforts', efforts)
    answer('ping', ping)
    answer('check', check)
    for (const [path, act] of Object.entries(ACTIONS)) serve(path, 'POST', act)
  })

  // The list ages also while no page is open: Projects prices calls without one.
  const hourly = async () => { try { await survey(); update(); readOffers(); await tell() } catch (error) { warn('prices not told', error) } }
  const timer = setInterval(hourly, HOUR)
  timer.unref?.()
  ctx.effect(() => () => { clearInterval(timer); listeners.clear() }, 'hookah-providers: timer')
  ctx.inject(['modelController'], hourly)
}
