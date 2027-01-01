/** Every model once with all who sell it, and what each of them costs and how fast it is (0177). No input or output of its own. */
import { priceFactor } from '../../projects/host/store.js'
import { isPlan, listed, priceOf } from './prices.js'

/**
 * The kinds of work, each with the mix that counts until the owner's own is known: of 100 tokens the new, the cached and
 * the written ones, and how many a step writes (0177 row 5). From 45 days of one owner's sessions, but for small jobs.
 */
export const KINDS = {
  chats: { fresh: 2.7, cached: 97, out: 0.3, step: 250 },
  coordinator: { fresh: 1.8, cached: 97.5, out: 0.7, step: 400 },
  threads: { fresh: 1.4, cached: 98.1, out: 0.5, step: 370 },
  reviews: { fresh: 2.2, cached: 96.7, out: 1.1, step: 500 },
  small: { fresh: 90, cached: 0, out: 10, step: 100 },
}

// ---- names (0177 row 11) ----

/** What says that a model was changed by somebody: another model, whatever the list calls it. */
const CHANGED = /abliterated|uncensored|unrestricted|heretic|derestricted/
/** How a seller serves a model, which makes it no other one. Not 'fast' or 'thinking': some makers' models are called so. */
const SERVED = /(?:[-:](?:free|flex|floor|nitro|fp[48]|int[48]))+$/
const plain = (model) => model.slice(model.lastIndexOf('/') + 1).toLowerCase().replace(/[._ ]/g, '-')
const most = (values) => [...Map.groupBy(values, (value) => value)].sort((a, b) => b[1].length - a[1].length)[0]?.[0]

const books = new WeakMap()
/** models.dev read by name: worked out once per list, which has some 10,000 rows. */
function bookOf(list) {
  if (!books.has(list)) {
    const rows = Object.entries(list).flatMap(([seller, { models }]) => Object.entries(models).map(([model, [, , , maker, about = {}]]) => ({ seller, name: plain(model), maker, about }))).filter(({ maker }) => maker !== null)
    const byName = new Map([...Map.groupBy(rows, ({ name }) => name)].map(([name, same]) => [name, most(same.map(({ maker }) => maker))]))
    const facts = new Map([...Map.groupBy(rows, ({ maker }) => maker)].map(([maker, same]) => {
      const own = same.filter(({ name }) => name === plain(maker))
      // What the maker writes of its own model comes before what most sellers write.
      const first = same.filter(({ seller, about }) => about.text && maker.startsWith(`${seller}/`))
      const say = (key) => most((key === 'text' && first.length > 0 ? first : same).map(({ about }) => about[key]).filter((value) => value !== undefined).map((value) => JSON.stringify(value)))
      const name = most((own.length > 0 ? own : same).map(({ about }) => about.name).filter(Boolean))
      return [maker, Object.fromEntries([['name', name], ...['efforts', 'context', 'output', 'takes', 'text', 'released', 'knows', 'open'].map((key) => [key, say(key) && JSON.parse(say(key))])].filter(([, value]) => value !== undefined))]
    }))
    // By the name people read, for a provider whose ids are its own; one that two models share says nothing.
    const titled = Map.groupBy([...facts].filter(([, { name }]) => name), ([, { name }]) => name.toLowerCase())
    books.set(list, { byName, facts, byTitle: new Map([...titled].filter(([, same]) => same.length === 1).map(([title, [[maker]]]) => [title, maker])) })
  }
  return books.get(list)
}

/**
 * Which model this is: `{ id, name, efforts?, context?, output?, takes?, text?, released?, knows?, open?, unclear? }`. `said` are the owner's own answers by provider and model, each
 * the id of a model. One nobody knows is a model of its own.
 */
export function canonical(list, said, provider, model, name) {
  const { byName, facts, byTitle } = bookOf(list), own = list[listed(provider)]?.models[model]?.[3]
  const answer = said[`${provider}/${model}`]
  const word = CHANGED.exec(model.toLowerCase())?.[0], bare = plain(model), without = bare.replace(SERVED, ''), before = word ? without.replace(new RegExp(`-?${word}`), '') : without
  const listedAs = own ?? byName.get(bare) ?? byName.get(without)
  // A model whose maker calls it so itself is no copy of another one.
  const copy = word !== undefined && !listedAs?.toLowerCase().includes(word), id = copy ? byName.get(before) : listedAs ?? byTitle.get(name?.toLowerCase())
  const known = (id) => ({ name: id.slice(id.indexOf('/') + 1), ...facts.get(id) })
  if (answer === `${provider}/${model}`) return { id: answer, name: name || model }
  if (answer !== undefined) return { id: answer, ...known(answer) }
  if (id === undefined) return { id: `${provider}/${model}`, name: name || model, unclear: true }
  if (!copy) return { id, ...known(id) }
  // What is written of the maker's model, and when it came out, is not true of a copy.
  const { text, released, name: whose, ...same } = known(id)
  return { id: `${id}-${word}`, ...same, name: `${whose} ${word}` }
}

const scored = new WeakMap()
/** The scores of a model. Two lists may write its maker in two ways, so its bare name counts where only one model has it. */
function scoresOf(list, id) {
  if (list === undefined) return undefined
  if (!scored.has(list)) scored.set(list, Map.groupBy(Object.keys(list), plain))
  const same = scored.get(list).get(plain(id)) ?? []
  return list[id] ?? (same.length === 1 ? list[same[0]] : undefined)
}

// ---- cost and speed (0177 rows 5, 6) ----

const HOUR = 3600_000, DAY = 24 * HOUR
const median = (numbers) => {
  const sorted = numbers.toSorted((a, b) => a - b), half = sorted.length >> 1
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}
const sum = (rows, key) => rows.reduce((all, row) => all + row[key], 0)
/** The least steps a number is made of, and the least calls of a mix. */
export const STEPS = 20
const CALLS = 200
/** The calls of one measurement of a seller, and the least own ones that say anything; the first say how fast it is and nothing of the work. */
export const TRIES = 3

/** Who sold a step, and who is a seller of a model: `seller` only inside a market. */
export const keyOf = ({ provider, model, seller }) => JSON.stringify([provider, model, seller ?? null])

/**
 * What the calls of the last seven days say: the mix of each kind of work, and how each seller did in it.
 * @param steps `[{ at, kind, provider, model, seller?, wait, write, fresh, cached, out }]`, times in milliseconds.
 */
export function learn(steps, now = Date.now()) {
  const week = steps.filter(({ at }) => at > now - 7 * DAY), byKind = Map.groupBy(week, ({ kind }) => kind), bySeller = Map.groupBy(week, keyOf)
  const mixes = Object.fromEntries(Object.entries(KINDS).map(([kind, usual]) => {
    const rows = byKind.get(kind) ?? [], all = sum(rows, 'fresh') + sum(rows, 'cached') + sum(rows, 'out')
    return [kind, rows.length < CALLS || all === 0 ? { ...usual, calls: rows.length } : { ...Object.fromEntries(['fresh', 'cached', 'out'].map((key) => [key, 100 * sum(rows, key) / all])), step: median(rows.map(({ out }) => out)), calls: rows.length, own: true }]
  }))
  const enough = (rows) => { const today = rows.filter(({ at }) => at > now - DAY); return today.length >= STEPS ? today : rows }
  /** How long these steps waited and how fast they wrote, when enough of them say both; an answer too short to time says nothing about the writing. */
  const pace = (steps, least, more) => {
    const said = steps.filter(({ out }) => out >= 20), rows = enough(steps), long = enough(said.filter(({ write }) => write >= 50)), whole = enough(said)
    // Who sends an answer in one piece has no first token to wait for: all its time is writing.
    if (long.length < least) return whole.length < least ? undefined : { wait: 0, rate: 1000 * median(whole.map(({ out, wait, write }) => out / Math.max(1, wait + write))), ...more }
    return { wait: median(rows.map(({ wait }) => wait)), rate: 1000 * median(long.map(({ out, write }) => out / write)), ...more }
  }
  return {
    mixes,
    /** `{ steps, reuse?, wait?, rate?, guess?, measured? }` of a seller in one kind of work: how fast it is by the best there is (0178 row 3), `market` being what its market says. */
    of(seller, kind, market) {
      const calls = bySeller.get(keyOf(seller)) ?? [], tried = calls.filter((step) => step.kind === 'trial'), all = calls.filter((step) => step.kind !== 'trial'), same = all.filter((step) => step.kind === kind)
      const input = sum(same, 'fresh') + sum(same, 'cached'), just = tried.filter(({ at }) => at > now - HOUR), measured = (rows) => ({ measured: Math.max(...rows.map(({ at }) => at)) })
      // In another kind of work it waits and writes much the same; what it reuses is a matter of the work.
      const ways = [() => pace(just, TRIES, { guess: true, ...measured(just) }), () => pace(same, STEPS) ?? pace(all, STEPS, { guess: true }), () => market?.rate > 0 && market.wait !== undefined ? { ...market, guess: true } : undefined,
        () => pace(tried, TRIES, { guess: true, ...measured(tried) }), () => pace(all, TRIES, { guess: true })]
      let speed
      for (const way of ways) if ((speed = way()) !== undefined) break
      return {
        steps: same.length, ...speed,
        // ponytail: many short sessions look like a seller that reuses little; compare by length of session if that misleads.
        ...same.length >= STEPS && input > 0 && { reuse: sum(same, 'cached') / input },
      }
    },
  }
}

/** Dollars for 100M tokens in this mix; what a seller does not reuse counts as new input. */
export function costOf(price, { fresh, cached, out }, reuse) {
  const input = fresh + cached, again = reuse === undefined ? cached : input * reuse
  return (input - again) * price.miss + again * price.hit + out * price.output
}

/**
 * What part of its full price a seller asks now, when that changes, and the part after it: `{ part, at?, then? }`, or undefined when
 * every hour costs the same (0178 row 5). The full price is the dearer of the two.
 */
export function turnOf(price, now) {
  if (!price?.hours || price.peakFactor === 1) return undefined
  const full = Math.max(1, price.peakFactor), partAt = (time) => priceFactor(price, time) / full, part = partAt(now), midnight = Math.floor(now / DAY) * DAY
  // It changes only at a UTC midnight or where its hours start or end. China's longest holidays are over in two weeks.
  const edges = [0, ...[...price.hours.matchAll(/(\d\d):(\d\d)/g)].map(([, hours, minutes]) => (hours * 60 + Number(minutes)) * 60_000)]
  const at = Array.from({ length: 16 }, (_, day) => edges.map((edge) => midnight + day * DAY + edge)).flat().filter((time) => time > now).sort((a, b) => a - b).find((time) => partAt(time) !== part)
  return { part, ...at !== undefined && { at, then: partAt(at) } }
}

/** The time of one step in milliseconds. */
const stepOf = (wait, rate, tokens) => wait + 1000 * tokens / rate

/**
 * Every model with its sellers.
 * @param groups dsh's providers `[{ id, name, models: [{ id, name, efforts? }] }]`, without the lanes.
 * @param lists as priceOf takes them. `offers` by provider and model: who sells it in a market.
 * @param kept what the owner set: `{ own, same, off, unseen }`.
 */
export function modelsOf({ groups, lists, offers = {}, kept: { own = [], same = {}, off = [], unseen = [] } = {}, learned = learn([]), now = Date.now() }) {
  const rows = groups.flatMap((group) => group.models.flatMap((model) => {
    const of = canonical(lists.prices ?? {}, same, group.id, model.id, model.name), sold = offers[group.id]?.[model.id]
    const base = { provider: group.id, model: model.id, name: group.name, ...model.efforts && { efforts: model.efforts }, ...same[`${group.id}/${model.id}`] !== undefined && { said: true } }
    const levels = (given) => given === undefined ? model.efforts : (model.efforts ?? []).filter((id) => given.includes(id === 'off' ? 'none' : id) || given.includes(id))
    const sellers = sold?.length > 0
      ? sold.map(({ seller, name = seller, price, efforts, ...rest }) => ({ ...base, ...rest, seller, name, market: group.name, price: { ...price, hours: '', peakFactor: 1 }, ...levels(efforts) && { efforts: levels(efforts) } }))
      : [{ ...base, price: priceOf(lists, own, group.id, model.id), ...isPlan(group.id) && { plan: true } }]
    return sellers.map((seller) => ({ of, seller }))
  }))
  return [...Map.groupBy(rows, ({ of }) => of.id)].map(([id, same]) => {
    const [{ of }] = same, maker = makerPrice(lists, id, now), scores = scoresOf(lists.scores, id)
    const sellers = same.map(({ seller: { guess, ...seller } }) => {
      const factor = seller.price === undefined ? 1 : priceFactor(seller.price, now)
      const kinds = Object.fromEntries(Object.entries(learned.mixes).map(([kind, mix]) => {
        const { reuse, rate, ...seen } = learned.of(seller, kind, guess)
        return [kind, { ...seen, ...seller.price && { cost: factor * costOf(seller.price, mix, reuse) }, ...reuse !== undefined && { reuse }, ...rate > 0 && { rate, step: stepOf(seen.wait, rate, mix.step) } }]
      }))
      // A market whose sellers are not known now would pass the call on to one of them that is switched off.
      const hides = offers[seller.provider] !== undefined && seller.seller === undefined && off.some((key) => { const [provider, model, inside] = JSON.parse(key); return provider === seller.provider && model === seller.model && inside !== null })
      const key = keyOf(seller), used = !hides && !off.includes(key), turn = turnOf(seller.price, now)
      // One that is in use again is shown again.
      return { ...seller, key, used, ...unseen.includes(key) && (!used || seller.forbidden) && { unseen: true }, ...turn && { turn }, kinds }
    })
    return { ...of, ...scores && { scores }, sellers, ...maker && { maker: Object.fromEntries(Object.entries(learned.mixes).map(([kind, mix]) => [kind, costOf(maker, mix)])) } }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Dollars for the calls of the last seven days by provider, each at today's price of its seller: `{ [provider]: sum }`. A plan and a seller without a price count nothing.
 * @param plain prices by provider and model alone, for a call to a market that did not say who sold it.
 */
export function paidOf(steps, models, plain = [], now = Date.now()) {
  const prices = new Map([...plain.filter(({ provider, miss }) => miss !== undefined && !isPlan(provider)).map((price) => [keyOf({ provider: price.provider, model: price.model }), price]),
    ...models.flatMap(({ sellers }) => sellers).filter(({ plan, price }) => price && !plan).map(({ key, price }) => [key, price])]), paid = {}
  for (const step of steps) {
    const price = step.at > now - 7 * DAY ? prices.get(keyOf(step)) : undefined
    if (price) paid[step.provider] = (paid[step.provider] ?? 0) + priceFactor(price, step.at) * (step.fresh * price.miss + step.cached * price.hit + step.out * price.output) / 1e6
  }
  return paid
}

/** What the owner can change of the lanes, as it is until then: Fast in percent of the maker's price, Cheap in times the quickest, sessions at once on one plan. */
export const LIMITS = { fast: 50, cheap: 3, sessions: 3, keeps: false, night: { on: false, from: 23, to: 8 }, work: { chats: 'fast', coordinator: 'fast', threads: 'fast', reviews: 'fast', small: 'cheap' } }

/**
 * Whom each lane would take for one kind of work (0177 rows 7, 27), the best first: `{ fast, cheap, ceiling }`, the lanes as
 * `[{ key, plan, cost, step }]`, `ceiling` what Fast may cost.
 * @param model one of modelsOf; `all` are its sellers where `sellers` are only some of them.
 * @param may whether a seller comes into question now.
 */
export function ranked({ sellers, all = sellers, maker }, kind, limits = LIMITS, may = () => true) {
  const by = (rows, field) => rows.toSorted((a, b) => a[field] - b[field])
  // Without a price of the maker the middle one of all sellers is the limit itself.
  const costs = all.flatMap(({ kinds }) => kinds[kind].cost ?? []), ceiling = maker !== undefined ? maker[kind] * limits.fast / 100 : costs.length > 0 ? median(costs) : 0
  // What is paid by the month costs nothing more.
  const rows = sellers.filter((seller) => seller.used && !seller.forbidden && seller.kinds[kind].cost !== undefined && may(seller)).map(({ key, plan, kinds }) => ({ key, plan, cost: plan ? 0 : kinds[kind].cost, step: kinds[kind].step }))
  const timed = by(rows.filter(({ step }) => step !== undefined), 'step')
  // Nobody has a speed: then only the cost is left to go by.
  if (timed.length === 0) return { fast: by(rows, 'cost'), cheap: by(rows, 'cost'), ceiling }
  const within = timed.filter(({ cost }) => cost <= ceiling), quick = timed.filter(({ step }) => step <= limits.cheap * timed[0].step)
  const fast = within.length > 0 ? within : by(timed, 'cost').slice(0, 1), cheap = [...quick.filter(({ plan }) => plan), ...by(quick.filter(({ plan }) => !plan), 'cost')]
  // Where only slow ones are within the limit of Fast, Cheap would be the dearer lane.
  return { fast, cheap: cheap[0].cost > fast[0].cost ? fast : cheap, ceiling }
}

const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']

/**
 * Models a provider says it has, for the one who adds it: what each is, what it costs, who else sells it, and its entry
 * for dsh's settings, as full as the provider and the list make it.
 * @param given `[{ id, name?, contextWindow?, maxTokens?, inputModalities? }]`, as dsh's own discovery gives them.
 * @param all the models there are now, from modelsOf.
 * @param off the word for no thinking at its address, where one is known.
 */
export function foundOf({ provider, given, lists, kept: { own = [], same = {} } = {}, all, learned = learn([]), now = Date.now(), off }) {
  return given.map((model) => {
    const of = canonical(lists.prices ?? {}, same, provider, model.id, model.name), price = priceOf(lists, own, provider, model.id)
    const others = all.find(({ id }) => id === of.id)?.sellers.filter((one) => one.provider !== provider) ?? []
    const factor = price === undefined ? 1 : priceFactor(price, now), by = (cost) => Object.fromEntries(Object.entries(learned.mixes).flatMap(([kind, mix]) => { const n = cost(kind, mix); return n === undefined ? [] : [[kind, n]] }))
    // dsh sends a model's output limit with every call, so only the provider's own is taken, never what other sellers allow.
    const levels = of.efforts && LEVELS.filter((level) => of.efforts.includes(level)), input = model.inputModalities ?? (of.takes?.includes('image') ? ['text', 'image'] : undefined)
    const contextWindow = model.contextWindow ?? of.context, { maxTokens } = model
    return {
      id: model.id, of: of.id, name: of.unclear ? model.name || model.id : of.name, ...of.unclear && { unclear: true }, ...levels?.length > 0 && { efforts: levels },
      ...price && { cost: by((kind, mix) => factor * costOf(price, mix)), ...price.source.kind === 'median' && { guess: true } }, ...isPlan(provider) && { plan: true },
      ...others.length > 0 && { others: others.length, from: by((kind) => { const costs = others.flatMap(({ kinds }) => kinds[kind].cost ?? []); return costs.length > 0 ? Math.min(...costs) : undefined }), ...others.some(({ plan }) => plan) && { inPlan: true } },
      entry: {
        id: model.id, name: of.unclear ? model.name || model.id : of.name, ...contextWindow && { contextWindow }, ...maxTokens && { maxTokens }, ...input && { input },
        ...levels?.length > 0 && { reasoningEfforts: effortEntry(levels, off) },
      },
    }
  })
}

/**
 * Every model the owner's providers have and dsh does not list yet, once, with the providers that have it: the newest first.
 * @param stock `[{ provider, name, given, have, baseURL, off }]`: what a provider says it has, as foundOf takes it, the ids dsh lists already, and its address.
 */
export function indexOf({ stock, lists, kept = {}, all, learned = learn([]), now = Date.now() }) {
  const rows = stock.flatMap(({ provider, name, given, have, baseURL, off }) => foundOf({ provider, off, given: given.filter(({ id }) => !have.includes(id)), lists, kept, all, learned, now }).map((one) => ({ ...one, provider, seller: name, at: baseURL })))
  return [...Map.groupBy(rows, ({ of }) => of)].map(([id, sellers]) => {
    const [{ name, unclear }] = sellers, { context, takes, released } = bookOf(lists.prices ?? {}).facts.get(id) ?? {}, maker = makerPrice(lists, id, now)
    const by = unclear ? undefined : lists.prices?.[id.slice(0, id.indexOf('/'))]?.name
    return {
      id, name, ...unclear && { unclear }, ...by && { by }, ...context && { context }, ...takes && { takes }, ...released && { released },
      ...maker && { maker: Object.fromEntries(Object.entries(learned.mixes).map(([kind, mix]) => [kind, costOf(maker, mix)])) },
      have: new Set(all.find((one) => one.id === id)?.sellers.map((one) => one.provider)).size,
      sellers: sellers.map(({ provider, seller, at, id, cost, guess, plan, efforts, entry }) => ({ provider, name: seller, at, model: id, ...cost && { cost }, ...guess && { guess }, ...plan && { plan }, ...efforts && { efforts }, entry })),
    }
  }).sort((a, b) => (b.released ?? '').localeCompare(a.released ?? '') || a.name.localeCompare(b.name))
}

/** Levels of thinking as dsh's settings have them: each with the word that is sent; for Off none, or the one that is known to work there. A model that cannot think has no levels there at all. */
export const effortEntry = (levels, off = null) => levels.every((level) => level === 'off') ? false : Object.fromEntries(levels.map((level) => [level, level === 'off' ? off : level]))

/** What the maker of a model asks for it now, when the list has the maker as a seller: a changed copy has none. */
function makerPrice(lists, id, now) {
  const maker = id.slice(0, id.indexOf('/')), row = Object.entries(lists.prices?.[maker]?.models ?? {}).find(([, [input, , output, of]]) => of === id && input + output > 0)
  const price = row && priceOf({ ...lists, markets: {} }, [], maker, row[0])
  if (!price) return undefined
  const factor = priceFactor(price, now)
  return { miss: factor * price.miss, hit: factor * price.hit, output: factor * price.output }
}
