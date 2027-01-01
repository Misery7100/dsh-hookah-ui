// What the page says of a model and its sellers, as plain texts: cost and speed in one kind of work, and how each was worked out (0177 rows 5, 6).
import { dollars } from './say.js'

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

/** The seller a lane would take now, or undefined. */
export const picked = ({ sellers, lanes }, kind, lane) => sellers.find(({ key }) => key === lanes[kind][lane])
export const lanesOf = ({ lanes }, kind, key) => [['fast', 'Fast'], ['cheap', 'Cheap']].filter(([lane]) => lanes[kind][lane] === key).map(([, label]) => label)

const each = price => price === 0 ? 'free' : `$${dollars(price)}`
/** What stands under a seller's name; `bad` when lanes cannot count with it. */
export function sellerLine({ market, plan, price, forbidden }) {
  if (forbidden) return { text: 'Your key does not allow it', bad: true }
  if (price === undefined && !plan) return { text: 'Prices not known', bad: true }
  const numbers = price && [price.miss, price.hit, price.output].map(each).join(' · ')
  return { text: [market, plan && 'A plan', !plan && borrowed(price) ? `Others ask ${numbers}` : numbers].filter(Boolean).join(' · ') }
}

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
  const { wait, rate, step, guess } = kinds[kind]
  return {
    lines: [['Until the first token', '', about(guess, seconds(wait))], ['Writing', `${Math.round(mix.step)} tokens at ${Math.round(rate)} a second`, about(guess, seconds(step - wait))], ['Together', '', about(guess, seconds(step))]],
    notes: [guess ? 'You have too few steps of this kind with it, so this comes from its market or from your other work. After 20 steps yours count.'
      : 'Learned from your own steps with it. The last day counts if it has enough of them, otherwise the last 7 days.'],
  }
}

const LEVELS = { off: 'Off', minimal: 'Minimal', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high', max: 'Max' }
export const levelNames = ids => Object.keys(LEVELS).filter(id => ids.includes(id)).map(id => LEVELS[id]).join(', ')
/** The levels of a model, and who in use has not all of them. */
export function levelsOf({ efforts, sellers }) {
  const known = efforts ?? [...new Set(sellers.flatMap(one => one.efforts ?? []))].filter(id => id in LEVELS)
  if (known.length === 0) return undefined
  const lack = sellers.flatMap(({ name, used, efforts: has }) => { const no = used && has?.length > 0 ? known.filter(id => !has.includes(id)) : []; return no.length > 0 ? [`${name} has no ${levelNames(no)}.`] : [] })
  return { text: levelNames(known), lack: lack.length > 2 ? `${lack.length} sellers do not have all of them.` : lack.join(' ') }
}

export const contextText = n => n === undefined ? undefined : `${n >= 1e6 ? `${Number((n / 1e6).toFixed(1))}M` : `${Math.round(n / 1000)}K`} tokens of context`
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
