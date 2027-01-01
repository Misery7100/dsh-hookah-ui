// What the page says of a model and its sellers, as plain texts: cost and speed in one kind of work, and how each was worked out (0177 rows 5, 6).
import { ago, dollars, when } from './say.js'

export const KINDS = [['chats', 'Chats'], ['coordinator', 'Coordinator'], ['threads', 'Threads'], ['reviews', 'Reviews'], ['small', 'Small jobs']]

/** A sum for 100M tokens. */
export const money = n => n === 0 ? '$0.00' : n < .01 ? '<$0.01' : n < 100 ? `$${n.toFixed(2)}` : `$${Math.round(n)}`
const seconds = ms => `${(ms / 1000).toFixed(1)} s`
const about = (is, text) => is ? `≈ ${text}` : text
/** A price that is the middle one of other sellers, for a seller that names none. */
const borrowed = price => price?.source?.kind === 'median'

export const costText = ({ plan, price, kinds }, kind) => plan ? 'In plan' : kinds[kind].cost === undefined ? '–' : about(borrowed(price), money(kinds[kind].cost))
export const rateText = ({ kinds }, kind) => kinds[kind].rate === undefined ? '–' : about(kinds[kind].guess, `${Math.round(kinds[kind].rate)}`)
export const stepText = ({ kinds }, kind) => kinds[kind].step === undefined ? '–' : about(kinds[kind].guess, seconds(kinds[kind].step))
export const speedText = (seller, kind) => seller.kinds[kind].step === undefined ? 'Speed not known' : `${rateText(seller, kind)} tok/s · ${seconds(seller.kinds[kind].step)}`

/** The sellers a session can have as its only one, the cheapest first. Inside a market only those a lane may take have a name in dsh; a provider of the owner's own is theirs to choose, without a price and a promise too. */
export const soloSellers = ({ sellers }, kind, keeps) => { const cost = one => one.plan ? 0 : one.kinds[kind].cost ?? Number.MAX_VALUE; return sellers.filter(one => one.used && !one.forbidden && (one.seller === undefined || (one.price !== undefined && (!keeps || one.keeps === false)))).toSorted((a, b) => cost(a) - cost(b)) }
/** The seller a lane would take now, or undefined. */
export const picked = ({ sellers, lanes }, kind, lane) => sellers.find(({ key }) => key === lanes[kind][lane])
export const lanesOf = ({ lanes }, kind, key) => [['fast', 'Fast'], ['cheap', 'Cheap']].filter(([lane]) => lanes[kind][lane] === key).map(([, label]) => label)

const each = price => price === 0 ? 'free' : `$${dollars(price)}`
/** What stands under a seller's name: its prices at this hour; `bad` when lanes cannot count with it. */
export function sellerLine({ plan, price, turn }) {
  if (price === undefined) return { text: plan ? '' : 'Prices not known', bad: !plan }
  const factor = turn === undefined ? 1 : turn.part * Math.max(1, price.peakFactor)
  return { text: about(!plan && borrowed(price), [price.miss, price.hit, price.output].map(one => each(factor * one)).join(' · ')) }
}
const partly = part => part === .5 ? 'half' : `${Math.round(100 - 100 * part)}% off`
/** Until when a seller asks what it asks now: `{ text, less }`, `less` while it is the cheaper part of its day; undefined where every hour costs the same (0178 row 9). */
export function turnLine({ turn }, now = Date.now()) {
  if (turn === undefined || (turn.part === 1 && turn.at === undefined)) return undefined
  const { part, at, then } = turn
  // That hour is over: the new prices are being read.
  if (at <= now) return undefined
  const until = at === undefined ? '' : ` until ${when(at, now).replace(/^at /, '')}`
  return part < 1 ? { text: `${part === .5 ? 'Half price' : partly(part)}${until}`, less: true } : { text: `Full price${until}, then ${partly(then)}` }
}
/** What is good to know about a seller, behind its info icon; empty for most. */
export const sellerFacts = (model, { name, market, plan, price, forbidden, efforts }) => [
  forbidden && 'Your key does not allow it.',
  market && `Through ${market}. The prices include its fee.`,
  plan && 'You pay it by the month. The prices are what it would cost elsewhere.',
  !plan && borrowed(price) && `${name} names no price. This is the middle one of the other sellers.`,
  efforts?.length > 0 && lacking(model, efforts),
].filter(Boolean).join(' ')

const tokens = n => `${n.toFixed(n < 10 ? 2 : 1)}M`

/** How a cost was made: lines of [what, how, sum], and what to know about it. */
export function costLines({ market, plan, price, name, kinds }, kind, mix) {
  const { reuse, cost } = kinds[kind], input = mix.fresh + mix.cached, again = reuse === undefined ? mix.cached : input * reuse
  const fresh = Math.min(mix.fresh, input - again), lost = Math.max(0, input - again - mix.fresh)
  const parts = [['New input', fresh, price.miss], ...lost > .05 ? [['Lost from the cache', lost, price.miss]] : [], ['Cached input', again, price.hit], ['Output', mix.out, price.output]]
  const plain = parts.reduce((sum, [, n, one]) => sum + n * one, 0), factor = plain > 0 ? cost / plain : 1
  return {
    lines: [...parts.map(([what, n, one]) => [what, `${tokens(n)} × ${each(one)}`, money(n * one)]), ...Math.abs(factor - 1) > .01 ? [['The price at this hour', `× ${Number(factor.toFixed(2))}`, '']] : [], ['Together', '', money(cost)]],
    notes: [
      plan && 'A plan is paid by the month, so this is what it would cost elsewhere.',
      !plan && borrowed(price) && `${name} names no price. This is the middle one of the model's other sellers.`,
      mix.own ? `The mix of tokens is yours, from ${mix.calls} calls in the last 7 days.` : 'A usual mix of tokens: you have too few calls of this kind in the last 7 days.',
      reuse === undefined ? 'How well it reuses cached input is not known yet, so it counts as well as usual.' : `It reused ${Math.round(100 * reuse)} of 100 input tokens.`,
      market && `Prices include the fee of ${market}.`,
    ].filter(Boolean),
  }
}

/** How the time of one step was made. */
export function speedLines({ kinds }, kind, mix) {
  const { wait, rate, step, guess, measured } = kinds[kind]
  if (step === undefined) return { lines: [], notes: ['Nobody says how fast it is. When it costs at most half of the others, lanes give it one session an hour to find out.'] }
  return {
    lines: [['Until the first token', '', about(guess, seconds(wait))], ['Writing', `${Math.round(mix.step)} tokens at ${Math.round(rate)} a second`, about(guess, seconds(step - wait))], ['Together', '', about(guess, seconds(step))]],
    notes: [measured ? `Measured ${ago(measured)}. After an hour your own steps count again, once there are 20 of them.` : guess ? 'You have too few steps of this kind with it, so this comes from its market or from your other work. After 20 steps yours count.'
      : 'Learned from your own steps with it. The last day counts if it has enough of them, otherwise the last 7 days.'],
  }
}

export const TRIES = 3
/** How long each text may get, as the server asks for it. */
export const tryTokens = step => Math.min(500, Math.max(50, Math.round(step)))
/** What trying a seller costs. */
export const tryText = ({ plan, price }, step) => { const cost = plan ? 0 : price && TRIES * tryTokens(step) * price.output / 1e6; return cost === undefined ? 'at its price' : cost === 0 ? 'free' : cost < .01 ? 'less than a cent' : `about ${money(cost)}` }

const LEVELS = { off: 'Off', minimal: 'Minimal', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high', max: 'Max' }
export const levelNames = ids => Object.keys(LEVELS).filter(id => ids.includes(id)).map(id => LEVELS[id]).join(', ')
/** The levels of a model, and who in use has not all of them. */
export function levelsOf({ efforts, sellers }) {
  const known = efforts ?? [...new Set(sellers.flatMap(one => one.efforts ?? []))].filter(id => id in LEVELS)
  if (known.length === 0) return undefined
  return { ids: known, text: levelNames(known) }
}
/** The levels of a model that one seller of it does not take. */
function lacking(model, has) {
  const no = levelsOf(model)?.ids.filter(id => !has.includes(id)) ?? []
  return no.length > 0 && `It has no ${levelNames(no)}.`
}
/** How many of a model's sellers a lane may take. */
export function sellersText({ sellers }) {
  const on = sellers.filter(({ used, forbidden }) => used && !forbidden).length
  return on === sellers.length ? count(on, 'seller') : `${on} of ${count(sellers.length, 'seller')}`
}

// ---- the card of a model ----

const size = n => n >= 1e6 ? `${Number((n / 1e6).toFixed(1))}M` : `${Math.round(n / 1000)}K`
const INPUTS = { text: 'text', image: 'images', pdf: 'PDFs', audio: 'audio', video: 'video' }
const inputs = takes => { const text = takes.map(one => INPUTS[one]).join(', '); return text[0].toUpperCase() + text.slice(1) }
/** '2026-12-14' as '14 Dec 2026', '2025-05' as 'May 2025'. */
const dated = text => new Date(text).toLocaleDateString('en-GB', { timeZone: 'UTC', ...text.length > 7 && { day: 'numeric' }, month: 'short', year: 'numeric' })
/** What is known of a model itself, as [what, how much]; empty for one no list knows. */
export function factsOf(model) {
  const { context, output, takes, released, knows, open } = model, levels = levelsOf(model)
  return [
    context && ['Context', `${size(context)} tokens`], output && ['Output', `up to ${size(output)} tokens`], takes && ['Input', inputs(takes)], levels && ['Thinking', levels.text],
    released && ['Released', dated(released)], knows && ['Knowledge', `until ${dated(knows)}`], open !== undefined && ['Weights', open ? 'Open' : 'Closed'],
  ].filter(Boolean)
}
const SCORES = [['general', 'General'], ['coding', 'Coding agents'], ['engineering', 'Engineering'], ['finance', 'Finance'], ['legal', 'Legal']]
/** All scores as [{ id, label, score?, best? }], `best` among the models that are shown, and whose those are; a model nobody scored has only the note. */
export function scoresOf(model, models) {
  if (model.scores === undefined) return { rows: [], note: 'Artificial Analysis has no scores for this model in its present tests.' }
  const rivals = [model, ...models.filter(one => one.scores && !one.hidden)], whose = new Set()
  const rows = SCORES.map(([id, label]) => {
    if (model.scores[id] === undefined) return { id, label }
    const first = rivals.reduce((best, one) => (one.scores[id] ?? -1) > best.scores[id] ? one : best, model)
    whose.add(first.name)
    return { id, label, score: Math.round(model.scores[id]), best: Math.round(first.scores[id]) }
  })
  const [name] = whose
  return { rows, note: whose.size > 1 ? 'The marks are the best of your models.' : name === model.name ? 'None of your models scores higher.' : `The mark is your best model, ${name}.` }
}

// ---- a model to add ----

const FRESH_MS = 30 * 86400_000
/** What a model of the index says under its name. */
export function offerLine({ by, context, takes, released, unclear, have }, now = Date.now()) {
  if (unclear) return 'No list knows this name'
  return [by, context && `${size(context)} context`, takes?.length > 1 && takes.filter(one => one !== 'text').map(one => INPUTS[one]).join(', '), released && now - Date.parse(released) < FRESH_MS && `new, ${dated(released).slice(0, -5)}`, have > 0 && `you have it from ${count(have, 'provider')}`].filter(Boolean).join(' · ')
}
const costAt = ({ plan, cost }, kind) => plan ? 0 : cost?.[kind] ?? Infinity
/** Its providers, the cheapest first and those without a price last. */
export const offerSellers = ({ sellers }, kind) => sellers.toSorted((a, b) => costAt(a, kind) - costAt(b, kind))
export const offerCost = ({ plan, cost, guess }, kind) => plan ? 'In plan' : cost?.[kind] === undefined ? '–' : about(guess, money(cost[kind]))
/** The least a model costs; 'from' where another provider takes more. */
export function offerText(offer, kind) {
  const [least, ...others] = offerSellers(offer, kind), text = offerCost(least, kind)
  return !least.plan && text !== '–' && others.some(one => offerCost(one, kind) !== text) ? `from ${text}` : text
}
/** Where a model is added until the owner says otherwise: at everybody but those dearer than its maker, at least at the cheapest one. Of two accounts at one address the first is enough. */
export function usualSellers(offer, kind) {
  const limit = offer.maker?.[kind] ?? Number.MAX_VALUE, all = offerSellers(offer, kind), may = all.filter(one => Number.isFinite(costAt(one, kind)) && costAt(one, kind) / 1.001 <= limit)
  return may.length > 0 ? may.filter(({ at }, i) => at === undefined || may.findIndex(one => one.at === at) === i) : all.slice(0, 1)
}

export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
