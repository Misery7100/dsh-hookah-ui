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
    const rows = Object.values(list).flatMap(({ models }) => Object.entries(models).map(([model, [, , , maker, name, efforts]]) => ({ name: plain(model), maker, said: name, efforts }))).filter(({ maker }) => maker !== null)
    const byName = new Map([...Map.groupBy(rows, ({ name }) => name)].map(([name, same]) => [name, most(same.map(({ maker }) => maker))]))
    const facts = new Map([...Map.groupBy(rows, ({ maker }) => maker)].map(([maker, same]) => {
      const own = same.filter(({ name }) => name === plain(maker))
      return [maker, { name: most((own.length > 0 ? own : same).map(({ said }) => said).filter(Boolean)), efforts: most(same.map(({ efforts }) => efforts).filter(Boolean).map((levels) => levels.join())) }]
    }))
    // By the name people read, for a provider whose ids are its own; one that two models share says nothing.
    const titled = Map.groupBy([...facts].filter(([, { name }]) => name), ([, { name }]) => name.toLowerCase())
    books.set(list, { byName, facts, byTitle: new Map([...titled].filter(([, same]) => same.length === 1).map(([title, [[maker]]]) => [title, maker])) })
  }
  return books.get(list)
}

/**
 * Which model this is: `{ id, name, efforts?, unclear? }`. `said` are the owner's own answers by provider and model, each
 * the id of a model. One nobody knows is a model of its own.
 */
export function canonical(list, said, provider, model, name) {
  const { byName, facts, byTitle } = bookOf(list), own = list[listed(provider)]?.models[model]?.[3]
  const answer = said[`${provider}/${model}`]
  const word = CHANGED.exec(model.toLowerCase())?.[0], bare = plain(model), without = bare.replace(SERVED, ''), before = word ? without.replace(new RegExp(`-?${word}`), '') : without
  const listedAs = own ?? byName.get(bare) ?? byName.get(without)
  // A model whose maker calls it so itself is no copy of another one.
  const copy = word !== undefined && !listedAs?.toLowerCase().includes(word), id = copy ? byName.get(before) : listedAs ?? byTitle.get(name?.toLowerCase())
  const known = (id) => ({ name: facts.get(id)?.name ?? id.slice(id.indexOf('/') + 1), ...facts.get(id)?.efforts && { efforts: facts.get(id).efforts.split(',') } })
  if (answer !== undefined) return { id: answer, ...known(answer), ...!facts.has(answer) && { name: answer.slice(answer.indexOf('/') + 1) } }
  if (id === undefined) return { id: `${provider}/${model}`, name: name || model, unclear: true }
  return copy ? { id: `${id}-${word}`, ...known(id), name: `${known(id).name} ${word}` } : { id, ...known(id) }
}

// ---- cost and speed (0177 rows 5, 6) ----

const DAY = 86400_000
const median = (numbers) => {
  const sorted = numbers.toSorted((a, b) => a - b), half = sorted.length >> 1
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}
const sum = (rows, key) => rows.reduce((all, row) => all + row[key], 0)
/** The least steps a number is made of, and the least calls of a mix. */
export const STEPS = 20
const CALLS = 200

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
  return {
    mixes,
    /** `{ wait, rate, reuse }` of a seller in one kind of work, each only when enough steps say it. */
    of(seller, kind) {
      const all = bySeller.get(keyOf(seller)) ?? [], same = all.filter((step) => step.kind === kind)
      // In another kind of work it waits and writes much the same; what it reuses is a matter of the work.
      const near = same.length >= STEPS ? same : all, rows = enough(near), long = enough(near.filter(({ out, write }) => out >= 20 && write >= 50))
      const input = sum(same, 'fresh') + sum(same, 'cached')
      return {
        steps: same.length,
        ...rows.length >= STEPS && { wait: median(rows.map(({ wait }) => wait)) },
        ...long.length >= STEPS && { rate: 1000 * median(long.map(({ out, write }) => out / write)) },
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

/** The time of one step in milliseconds. */
const stepOf = (wait, rate, tokens) => wait + 1000 * tokens / rate

/**
 * Every model with its sellers.
 * @param groups dsh's providers `[{ id, name, models: [{ id, name, efforts? }] }]`, without the lanes.
 * @param lists as priceOf takes them. `offers` by provider and model: who sells it in a market.
 * @param kept what the owner set: `{ own, same, off }`.
 */
export function modelsOf({ groups, lists, offers = {}, kept: { own = [], same = {}, off = [] } = {}, learned = learn([]), now = Date.now() }) {
  const rows = groups.flatMap((group) => group.models.flatMap((model) => {
    const of = canonical(lists.prices ?? {}, same, group.id, model.id, model.name), sold = offers[group.id]?.[model.id]
    const base = { provider: group.id, model: model.id, name: group.name, ...model.efforts && { efforts: model.efforts } }
    const levels = (given) => given === undefined ? model.efforts : (model.efforts ?? []).filter((id) => given.includes(id === 'off' ? 'none' : id) || given.includes(id))
    const sellers = sold?.length > 0
      ? sold.map(({ seller, price, efforts, ...rest }) => ({ ...base, ...rest, seller, name: seller, market: group.name, price: { ...price, hours: '', peakFactor: 1 }, ...levels(efforts) && { efforts: levels(efforts) } }))
      : [{ ...base, price: priceOf(lists, own, group.id, model.id), ...isPlan(group.id) && { plan: true } }]
    return sellers.map((seller) => ({ of, seller }))
  }))
  return [...Map.groupBy(rows, ({ of }) => of.id)].map(([id, same]) => {
    const [{ of }] = same, maker = makerPrice(lists, id, now)
    const sellers = same.map(({ seller: { guess, ...seller } }) => {
      const factor = seller.price === undefined ? 1 : priceFactor(seller.price, now)
      const kinds = Object.fromEntries(Object.entries(learned.mixes).map(([kind, mix]) => {
        const { steps, wait = guess?.wait, rate = guess?.rate, reuse } = learned.of(seller, kind), seen = learned.of(seller, kind)
        return [kind, {
          steps, ...seller.price && { cost: factor * costOf(seller.price, mix, reuse) }, ...reuse !== undefined && { reuse },
          ...wait !== undefined && rate > 0 && { rate, wait, step: stepOf(wait, rate, mix.step), ...(steps < STEPS || seen.wait === undefined || seen.rate === undefined) && { guess: true } },
        }]
      }))
      // A market whose sellers are not known now would pass the call on to one of them that is switched off.
      const hides = offers[seller.provider] !== undefined && seller.seller === undefined && off.some((key) => { const [provider, model, inside] = JSON.parse(key); return provider === seller.provider && model === seller.model && inside !== null })
      return { ...seller, key: keyOf(seller), used: !hides && !off.includes(keyOf(seller)), kinds }
    })
    return { ...of, sellers, ...maker && { maker: Object.fromEntries(Object.entries(learned.mixes).map(([kind, mix]) => [kind, costOf(maker, mix)])) } }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

/** What the maker of a model asks for it now, when the list has the maker as a seller: a changed copy has none. */
function makerPrice(lists, id, now) {
  const maker = id.slice(0, id.indexOf('/')), row = Object.entries(lists.prices?.[maker]?.models ?? {}).find(([, [input, , output, of]]) => of === id && input + output > 0)
  const price = row && priceOf({ ...lists, markets: {} }, [], maker, row[0])
  if (!price) return undefined
  const factor = priceFactor(price, now)
  return { miss: factor * price.miss, hit: factor * price.hit, output: factor * price.output }
}
