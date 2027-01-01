// The lane of a session, for the model menu and the composer: what dsh's menu is told, and how a choice is written in dsh (0177 rows 1, 9).
import { question } from './source.js'

export const USUAL = 'hookah-usual', ONE = 'hookah-seller', WAYS = { 'hookah-fast': 'fast', 'hookah-cheap': 'cheap' }, LABELS = { fast: 'Fast', cheap: 'Cheap' }

/** The selection that keeps a session with one seller: dsh knows a market as one provider, so its sellers are models of ours. */
export const only = ({ provider, model, seller }) => seller === undefined ? { provider, model } : { provider: ONE, model: `${provider}/${model}@${seller}` }
/** The selection of a lane: the usual one where it is the same lane, so that the table on the tab Lanes still counts. */
export const through = (way, usual, model) => ({ provider: way === usual ? USUAL : `hookah-${way}`, model })

/** Which model of the lanes a selection is, or undefined for one no lane has. */
export function modelOf(current, sold = {}) {
  if (!current) return undefined
  if (current.provider === ONE) return sold[current.model.slice(0, current.model.lastIndexOf('@'))]
  return current.provider === USUAL || Object.hasOwn(WAYS, current.provider) ? current.model : sold[`${current.provider}/${current.model}`]
}

const inLane = ({ provider }) => provider === USUAL || Object.hasOwn(WAYS, provider)
/** The lane a session is in, or undefined. What it last did counts only for the choice it was done with. */
export const wayOf = (current, { lane, model, way, usual } = {}) => !inLane(current) ? undefined : lane === current.provider && model === current.model ? way : WAYS[current.provider] ?? usual

/** What stands beside the effort: the lane a session is in now, or the one seller it has. */
export function captionOf(current, { sold, names, lane, model, way, usual } = {}, nameOf = id => id) {
  if (!current) return undefined
  if (current.provider === ONE) return names?.[current.model] ?? current.model.slice(current.model.lastIndexOf('@') + 1)
  if (inLane(current)) return LABELS[wayOf(current, { lane, model, way, usual })]
  return modelOf(current, sold) && nameOf(current.provider)
}

/** The line in a session when another seller goes on. */
export const lineText = ({ from, to, lane, other, slower }) => other
  ? `No seller of ${LABELS[lane === 'fast' ? 'cheap' : 'fast']} answers. This session goes on with ${to} from ${LABELS[lane]}${slower ? `, about ${slower} times slower` : ''}.`
  : `${from} stopped answering. This session goes on with ${to}, also ${LABELS[lane]}.`

/** What is known of each session's lane, asked anew whenever its menu opens or its choice changes. `tell` gets `{ sold, caption, ask }` after each answer. */
export function openLanes(source, tell, ask = question) {
  const sessions = new Map(), listeners = new Set()
  let sold = {}, names = {}
  const nameOf = id => source.get()?.providers?.find(one => one.id === id)?.name ?? id
  const publish = () => { tell({ sold, caption: (id, current) => captionOf(current, { ...sessions.get(id), sold, names }, nameOf), ask: load }); for (const listener of [...listeners]) listener() }
  async function load(id) {
    try { const { sold: now, names: called, ...one } = await ask(`lane?${new URLSearchParams({ session: id })}`); sold = now; names = called; sessions.set(id, one) } catch { return }
    publish()
  }
  publish()
  return { load, publish, of: id => sessions.get(id), sold: () => sold, caption: (id, current) => captionOf(current, { ...sessions.get(id), sold, names }, nameOf), watch(listener) { listeners.add(listener); return () => listeners.delete(listener) } }
}
