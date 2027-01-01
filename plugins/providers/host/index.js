/** Server half of Providers: what is left at each provider, the price of every model, and the service Projects asks. */
import { chmodSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { creditsLeft, signInOf as anthropicSignIn } from './anthropic.js'
import { accountLeft, keyLeft } from './left.js'
import { readDeepseek, readHolidays, readQwen } from './hours.js'
import { readList } from './list.js'
import { callOf, eventsAfter, subagentAddress } from '../../projects/host/common.js'
import { foldUsage, usageCost } from '../../projects/host/store.js'
import { LANES, registerLanes } from './lanes.js'
import { MARKETS, marketsOf, profileOf } from './markets.js'
import { findEfforts } from './efforts.js'
import { KINDS, choose, effortEntry, foundOf, keyOf, learn, modelsOf, paidOf } from './models.js'
import { checkOwn, isPlan, listed, priceOf } from './prices.js'
import { quotaLeft, signInOf as qwenSignIn } from './qwen.js'
import { openWork } from './work.js'

export const name = 'hookah-providers'

/** The public pages prices and hours come from, and what they are called on the page (0158 rows 5, 16). */
const LISTS = { prices: ['models.dev', readList], deepseek: ['LiteLLM', readDeepseek], qwen: ['Qwen Cloud', readQwen], holidays: ['holiday-cn', readHolidays],
  // A market's list is read only while dsh has a provider there (0158 row 25).
  ...Object.fromEntries(Object.entries(MARKETS).map(([host, { name, prices }]) => [host, [name, prices]])) }

const HOUR = 3600_000, DAY = 24 * HOUR
/** A reading older than this is taken again when a page asks (0158 row 9). */
const FRESH_MS = 10 * 60_000
/** Counts up when more is kept of a list: one kept in an earlier form is read again at once. */
const FORM = 3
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
  // takes, `hidden` the models left out of the page and the lanes, `lanes` whether dsh lists the lanes: not before the
  // page can choose them (0177, phase 4).
  const store = file(join(root, 'store.json'), { update: true, menu: true, own: [], names: {}, same: {}, off: [], hidden: [], lanes: false })
  /** What was last read of each of LISTS: { at, value }. */
  const list = file(join(root, 'lists.json'), {})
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
    if (answer === undefined) return [...groups.values()]
    const failed = new Set(answer.failures?.map(({ id }) => id))
    const next = new Map([...groups].filter(([id]) => failed.has(id)))
    for (const group of answer.groups) if (!Object.hasOwn(LANES, group.id)) next.set(group.id, { id: group.id, name: group.name, models: group.models.map(({ id, name }) => ({ id, name })) })
    groups = next
    return [...groups.values()]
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
  /** The models with the sellers a lane may take (0177 row 8). */
  const forLanes = () => models.filter(({ hidden }) => !hidden).map((model) => ({ ...model, sellers: model.sellers.filter(({ used, forbidden, price }) => used && !forbidden && price !== undefined) })).filter(({ sellers }) => sellers.length > 0)
  /** What dsh says of a provider's model: the levels of thinking it takes there. */
  const effortsOf = async (provider, model) => (await ctx.get('llm')?.resolveModelInfo?.(provider, model).catch(() => undefined))?.reasoning?.efforts.map(({ id }) => id)
  async function survey() {
    const all = await catalog()
    const groups = await Promise.all(all.map(async (group) => ({ ...group, name: nameOf(group), models: await Promise.all(group.models.map(async (model) => { const efforts = await effortsOf(group.id, model.id); return { ...model, ...efforts && { efforts } } })) })))
    // Read only now: what the owner changed while dsh was asked counts.
    const { own, same, off, hidden } = store.read(), known = () => JSON.stringify(forLanes().map(({ id, name, sellers }) => [id, name, sellers.map(({ key, efforts }) => [key, efforts])])), before = known()
    models = modelsOf({ groups, lists: lists(), offers: list.read().offers?.value, kept: { own, same, off }, learned: learn(work.steps()) }).map((model) => ({ ...model, ...hidden.includes(model.id) && { hidden: true }, lanes: Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, choose(model, kind)])) }))
    if (known() !== before) lanes?.changed()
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
  async function found({ provider, baseURL, models: given }) {
    if (typeof provider !== 'string' || !Array.isArray(given) || given.length > 5000 || given.some((one) => typeof one?.id !== 'string' || (one.name !== undefined && typeof one.name !== 'string'))) throw new Error('Say which models')
    const host = URL.parse(baseURL ?? '')?.hostname, known = lists()
    // A market that is new here: its prices are read now, not when the list is due.
    if (Object.hasOwn(MARKETS, host ?? '') && known.markets[provider] === undefined && store.read().update) known.markets[provider] = { name: MARKETS[host].name, models: known[host] ?? await LISTS[host][1](fetch).catch(() => undefined) }
    await survey()
    return { models: foundOf({ provider, given, lists: known, kept: store.read(), all: models, learned: learn(work.steps()) }) }
  }
  /** Which levels of thinking a model takes. A provider is asked at the address in dsh's settings alone: its key goes nowhere else. */
  async function efforts({ provider, model }) {
    if (typeof model !== 'string' || model === '') throw new Error('Say which model')
    const { baseURL, api, apiKeyEnv } = profileOf(ctx, provider) ?? {}
    if (typeof baseURL !== 'string') throw new Error('This provider has no address of its own to ask')
    const key = (apiKeyEnv && (await credentials()?.resolve(apiKeyEnv))?.value?.trim()) || undefined
    if (key !== undefined && !sound(key)) throw new Error('The key has characters that cannot be sent')
    const { efforts: levels, why } = await findEfforts({ baseURL, api, key, model }, fetch)
    return levels ? { efforts: levels, entry: effortEntry(levels) } : { why }
  }
  /** Who takes a call. Until the limits of the lanes count (phase 4): the seller the session has, else the first one that may. */
  function pick({ model, effort, last }) {
    const may = model.sellers.filter(({ efforts }) => effort === undefined || efforts?.includes(effort))
    const seller = may.find((one) => last !== undefined && keyOf(one) === keyOf(last)) ?? may[0]
    if (seller === undefined) throw new Error(`No seller of ${model.name} in use has the level ${effort}. Choose another level, or switch a seller on in Settings, Models`)
    return seller
  }
  /** A summary takes the whole session once more, so it is that session's kind of work; titles and the like are small jobs. */
  const kindOf = ({ sessionId, purpose = 'assistant' }) => !['assistant', 'compaction'].includes(purpose) ? 'small' : sessionId !== undefined && ctx.get('hookahProjects')?.kindOf(sessionId) || 'chats'
  let lanes
  ctx.inject(['llm', 'modelController'], (ctx) => {
    if (typeof ctx.llm.registerAdapter !== 'function') return
    let known
    const heard = sold()
    lanes = registerLanes(ctx, {
      models: forLanes, pick, ready: new Promise((go) => { known = go }),
      record: (step, options, seller) => {
        const { provider, model } = options, who = seller?.provider === provider ? seller.seller : undefined, name = `${provider}/${model}@${who}`
        try { work.add({ ...step, kind: kindOf(options), provider, model, ...who !== undefined && { seller: who } }) } catch (error) { warn('a call not written down', error) }
        if (who === undefined || heard.has(name)) return
        heard.add(name)
        tell().catch((error) => warn('prices not told', error))
      },
    })
    lanes.show(store.read().lanes)
    survey().catch((error) => warn('models not read', error)).finally(known)
    // A provider that does not answer dsh holds up no call for longer.
    const late = setTimeout(known, 15_000)
    late.unref?.()
    // A provider or a model was added, or taken away. The lanes' own change comes here too and finds nothing new.
    ctx.on('llm/adapters-updated', () => { survey().then(readOffers).catch((error) => warn('models not read', error)) })
    ctx.effect(() => () => { clearTimeout(late); lanes = undefined }, 'hookah-providers: lanes')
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
  /** Read what is a day old; after a failure not before an hour has passed (0158 row 5). */
  function update() {
    if (updating !== undefined || !store.read().update) return updating
    const now = Date.now(), kept = list.read()
    const due = Object.keys(LISTS).filter((key) => used(key) && (now - (kept[key]?.at ?? 0) >= DAY || kept[key].form !== FORM) && now - (tried[key] ?? 0) >= HOUR - 60_000)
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
  const readerOf = (provider) => READERS[provider] ?? (Object.hasOwn(markets, provider) ? () => marketLeft(markets[provider]) : undefined)

  /** By provider: { state, wallets | windows, at, error }; `at` is when the number was read, `asked` when it was last tried. */
  const readings = new Map(), reading = new Map()
  function read(provider, now = false) {
    const last = readings.get(provider), reader = readerOf(provider)
    if (reader === undefined || reading.has(provider)) return reading.get(provider)
    if (!now && last !== undefined && Date.now() - last.asked < FRESH_MS) return undefined
    const mark = {}
    const job = reader().then((left) => ({ ...left, at: Date.now() }), (error) => ({ ...(last ?? { state: 'failed' }), error: String(error?.message ?? error) }))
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
    const all = await catalog(), { update: updates, menu, own, names } = store.read(), known = lists()
    update()
    for (const { id } of all) read(id)
    tell().catch((error) => warn('prices not told', error))
    return {
      update: updates, menu, listAt: list.read().prices?.at, unread: Object.keys(LISTS).filter((key) => failed[key] && used(key)).map((key) => ({ list: LISTS[key][0], why: failed[key], at: list.read()[key]?.at })), busy: updating !== undefined || reading.size > 0,
      // Plans first, then what has a balance, then the rest; by id, so that no line moves when a number comes.
      providers: all.toSorted((one, other) => rank(one) - rank(other)).map(({ id, name, models }) => {
        const { asked, ...left } = readings.get(id) ?? { state: readerOf(id) === undefined ? 'unknown' : 'reading' }
        const usual = usualName({ id, name }), shown = nameOf({ id, name })
        // `renamed`: dsh's own menu may say another name; dsh's account it calls by a translated one.
        return { id, name: shown, usual, renamed: Object.hasOwn(names, id) || shown !== name, plan: isPlan(id), connects: Object.hasOwn(CONSOLES, id), left, models: models.map((model) => ({ ...model, price: priceOf(known, own, id, model.id), list: priceOf(known, [], id, model.id) })) }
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
    /** Whether lanes may take a seller. */
    async seller({ key, used }) {
      if (typeof used !== 'boolean' || !models.some(({ sellers }) => sellers.some((one) => one.key === key))) throw new Error('This seller is not known now')
      const others = store.read().off.filter((one) => one !== key)
      change({ off: used ? others : [...others, key] })
      await survey()
      await tell()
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
      return { models, names, mixes: learn(work.steps()).mixes, paid: paidOf(work.steps(), models, await prices()), more, reading: asking !== undefined || updating !== undefined }
    })
    // Two questions of the page that change nothing; the key somebody types stays out of every answer and error.
    const answer = (path, act) => ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: `/hookah/providers/${path}`, auth: 'required', handler: route('POST', act, 1_000_000, (given) => given) }), `hookah-providers: ${path} route`)
    answer('found', found)
    answer('efforts', efforts)
    for (const [path, act] of Object.entries(ACTIONS)) serve(path, 'POST', act)
  })

  // The list ages also while no page is open: Projects prices calls without one.
  const hourly = async () => { try { await survey(); update(); readOffers(); await tell() } catch (error) { warn('prices not told', error) } }
  const timer = setInterval(hourly, HOUR)
  timer.unref?.()
  ctx.effect(() => () => { clearInterval(timer); listeners.clear() }, 'hookah-providers: timer')
  ctx.inject(['modelController'], hourly)
}
