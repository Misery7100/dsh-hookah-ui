/** One provider, several formats (0180): which of its models is asked how and where, and the routes of dsh that do it. */
import { NOT, hasModel, isClaude, takesLevel } from './efforts.js'
import { page } from './hours.js'

/** What the id of a route of ours starts with; the provider in dsh's settings and the place follow. */
export const ROUTE = 'hookah-format:'
const CLAUDE = 'anthropic-messages', OPENAI = 'openai-completions', RESPONSES = 'openai-responses'
/** By the word a gateway uses for a format, what dsh calls it. */
const WORDS = { openai: OPENAI, 'openai-response': RESPONSES, anthropic: CLAUDE }
/** How long a format that is not served is left alone. */
const DOWN_MS = 10 * 60_000, MOST_MODELS = 5000
/** How long an address is waited for while somebody looks at the dialog. */
const PATIENCE_MS = 30_000

const nameOf = (api) => api === CLAUDE ? "Claude's" : "OpenAI's"
const kindOf = (api) => api === CLAUDE ? 'claude' : api?.startsWith?.('openai-') ? 'openai' : undefined
const trimmed = (baseURL) => baseURL.replace(/\/+$/, '')
/** The address as calls in Anthropic's format need it: they add /v1 themselves. */
const plain = (baseURL) => trimmed(baseURL).replace(/\/v1$/, '')

/** The other format a provider could have beside the one of dsh's settings; undefined where there is no address, or a format of a third kind. */
export function otherOf({ baseURL, api } = {}) {
  if (typeof baseURL !== 'string' || URL.parse(baseURL) === null) return undefined
  const kind = kindOf(api)
  return kind === 'openai' ? { api: CLAUDE, baseURL: plain(baseURL) } : kind === 'claude' ? { api: OPENAI, baseURL: `${plain(baseURL)}/v1` } : undefined
}

/** What is kept of a provider's formats, as far as it was said for the address that stands in dsh's settings now (0180 5.1). */
export const recordOf = (kept, profile) => kept?.at === profile?.baseURL ? { own: [], ...kept } : { own: [] }

/**
 * The places a provider's models are asked at, `[{ id, api, baseURL, models, quiet? }]`: the one of dsh's settings first, with the id '',
 * and one that is `quiet` differs from it in the level of thinking alone (0180 5.2, 5.3).
 * @param said the formats of each model as the provider publishes them, or nothing.
 */
export function placesOf(profile, record, said) {
  const { baseURL, api, models = [], compat } = profile, other = otherOf(profile), left = new Set(models.map(({ id }) => id))
  if (other === undefined) return []
  const take = (wanted) => { const got = [...left].filter(wanted); for (const id of got) left.delete(id); return got }
  const places = record.own.map(({ models: named, ...one }) => ({ ...one, models: take((id) => named.includes(id)) }))
  if (record.off !== other.api) {
    const found = record.found?.api === other.api ? record.found : undefined, serves = (id) => Object.hasOwn(said ?? {}, id) ? said[id].includes(other.api) : found !== undefined
    const suits = (id) => isClaude(id) === (other.api === CLAUDE) || (Object.hasOwn(said ?? {}, id) && !said[id].some((one) => kindOf(one) === kindOf(api)))
    const got = take((id) => serves(id) && suits(id))
    if (got.length > 0) places.push({ id: 'other', ...found ?? other, models: got })
  }
  const flags = new Map(models.map(({ id, compat: own }) => [id, own?.forceAdaptiveThinking]))
  const quiet = api === CLAUDE && compat?.forceAdaptiveThinking !== false ? take((id) => isClaude(id) && flags.get(id) === undefined && takesLevel(id) !== (compat?.forceAdaptiveThinking === true)) : []
  return [{ id: '', api, baseURL, models: [...left] }, ...quiet.length > 0 ? [{ id: 'level', api, baseURL, models: quiet, quiet: true }] : [], ...places]
}

/** The settings of the route for a place: the provider's own, without what only its other format understands. */
export function routeOf({ models, api, baseURL: _, compat, cacheRetention, modelOverrides, ...rest }, place, keeps) {
  // What is set of the cache goes by the format too; only that there is to be none holds in every one, until the owner says otherwise here.
  const same = api === place.api, claude = place.api === CLAUDE, kept = same ? cacheRetention : claude && keeps ? 'long' : cacheRetention === 'none' ? 'none' : undefined
  return JSON.parse(JSON.stringify({
    ...rest, api: place.api, baseURL: place.baseURL, ...same && { compat }, cacheRetention: kept,
    models: models.filter(({ id }) => place.models.includes(id)).map(({ compat: own, ...model }) => {
      const flags = { ...same && own, ...claude && isClaude(model.id) && { forceAdaptiveThinking: own?.forceAdaptiveThinking ?? (same && compat?.forceAdaptiveThinking === false ? false : takesLevel(model.id)) } }
      return { ...model, ...Object.keys(flags).length > 0 && { compat: flags } }
    }),
  }))
}

/** The formats of each model where a provider tells them to everybody, as gateways of the "new-api" kind do; null where it does not. Throws where that is not known now. The key is not sent. */
export async function readPublished(baseURL, fetch) {
  const { protocol, origin, hostname } = new URL(baseURL)
  if (protocol !== 'https:') return null
  let rows
  try {
    const text = await (await page(fetch, `${origin}/api/pricing`, hostname)).text()
    try { rows = JSON.parse(text)?.data } catch {}
  } catch (error) {
    // Such an address is not there, or not for everybody. Anything else says nothing.
    if (error.status >= 400 && error.status < 500 && ![408, 429].includes(error.status)) return null
    throw error
  }
  if (!Array.isArray(rows) || rows.length > MOST_MODELS) return null
  const said = Object.fromEntries(rows.flatMap((row) => typeof row?.model_name === 'string' && Array.isArray(row.supported_endpoint_types) ? [[row.model_name, row.supported_endpoint_types.flatMap((word) => Object.hasOwn(WORDS, word) ? [WORDS[word]] : [])]] : []))
  return Object.keys(said).length > 0 ? said : null
}

/** The models the other format is for: those of its family that no entry of the owner has. */
export const suited = (profile, { own }) => { const other = otherOf(profile); return profile.models.map(({ id }) => id).filter((id) => isClaude(id) === (other.api === CLAUDE) && !own.some(({ models }) => models.includes(id))) }

/** Where a provider publishes that none of the models that would gain by the other format has it: that, in words. */
export function saidNo(profile, record, said) {
  const { api } = otherOf(profile), wanted = suited(profile, record)
  if (wanted.length === 0 || !wanted.every((id) => Object.hasOwn(said ?? {}, id) && !said[id].includes(api))) return undefined
  return `By its own list ${wanted.length === 1 ? `${wanted[0]} is` : 'its models are'} not served in ${nameOf(api)} format`
}

/**
 * Whether a provider has the other format, for the models that would gain by it: by what it publishes, else by one word of one of them.
 * @returns what goes into its record, `{ found }`, `{ tried }` with the models that holds for, or nothing. Throws where that is not known now, such as of a busy server.
 */
export async function lookFor(profile, record, said, key, fetch) {
  const other = otherOf(profile), wanted = suited(profile, record), ask = (at, model) => hasModel({ ...at, key, model, headers: profile.headers, patience: PATIENCE_MS }, fetch)
  if (wanted.length === 0) return {}
  // An address the owner gave this format is asked, whatever is published for the usual one, and stays theirs whatever it answers.
  const typed = record.found?.api === other.api && record.found.baseURL !== other.baseURL ? record.found : undefined
  if (typed !== undefined) {
    const { has, why } = await ask(typed, wanted[0])
    if (!has) throw new Error(`${why}, asked for ${wanted[0]} at ${typed.baseURL}`)
    return { found: typed }
  }
  const unsaid = wanted.find((id) => !Object.hasOwn(said ?? {}, id))
  if (unsaid === undefined) return {}
  const { has, why, unsure } = await ask(other, unsaid)
  if (unsure) throw new Error(why)
  return has ? { found: other } : { tried: { at: Date.now(), why: `${unsaid} is not served in ${nameOf(other.api)} format${why === NOT ? '' : `. ${why}`}`, models: wanted } }
}

const isGpt = (id) => /(^|\/)(gpt-|o\d|codex)/i.test(id)
/**
 * In which format an address the owner typed answers for models, the one of their family first: `{ api, baseURL }`. `api` is the one of dsh's
 * settings. GPT is asked for OpenAI's Responses before chat completions: only there does OpenAI give a summary of the thinking.
 */
export async function askTyped(typed, { api: set, key, models, headers }, fetch) {
  const [model] = models, styles = [...new Set([...models.every(isGpt) ? [RESPONSES] : [], kindOf(set) === 'openai' ? set : OPENAI, OPENAI])]
  const ways = [[CLAUDE, plain(typed)], ...styles.flatMap((api) => [...new Set([trimmed(typed), `${plain(typed)}/v1`])].map((at) => [api, at]))]
  let first
  for (const [api, baseURL] of isClaude(model) ? ways : [...ways.slice(1), ways[0]]) {
    const { has, why, unsure } = await hasModel({ baseURL, api, key, model, headers, patience: PATIENCE_MS }, fetch)
    if (has) return { api, baseURL }
    // A busy or silent server says nothing of its formats, and the next one would be taken for good.
    if (unsure === 'busy') throw new Error(`${why}, asked for ${model}`)
    first ??= why
  }
  throw new Error(`${first}, asked for ${model}`)
}

/**
 * The routes for the formats of all providers.
 * @param read `() => [[provider, profile, record, said]]`, as they stand now.
 */
export function openFormats({ read, warn }) {
  let registry, syncing = false
  /**
   * By its id a route, `{ id, text, handle, quiet, down }`, and by `provider/model` the one it goes through. With other settings it is another
   * one, so that what a call learned of an address holds for that address alone; `down` is `{ until, at, why }` while it is left alone.
   */
  const held = new Map(), resting = (route) => route?.down?.until > Date.now()
  let at = new Map()
  const pair = (provider, model) => JSON.stringify([provider, model])
  function sync() {
    // dsh tells of each new route at once, and who hears it may come back here.
    if (registry === undefined || syncing) return
    syncing = true
    try {
      const next = new Map(), wanted = new Set()
      for (const [provider, profile, record, said] of read()) {
        for (const place of placesOf(profile, record, said)) {
          if (place.id === '' || place.models.length === 0) continue
          const id = `${ROUTE}${provider}:${place.id}`, route = routeOf(profile, place, record.keeps), text = JSON.stringify(route), before = held.get(id)
          try {
            if (before === undefined) held.set(id, { id, text, quiet: place.quiet, handle: registry.register(id, route) })
            else if (before.text !== text) { before.handle.replace(route); held.set(id, { ...before, text, down: undefined }) }
          } catch (error) { warn(`a format of ${provider} not used`, error); continue }
          wanted.add(id)
          for (const model of place.models) next.set(pair(provider, model), held.get(id))
        }
      }
      // Calls stop going to a route before it is taken away.
      at = next
      for (const [id, { handle }] of [...held]) if (!wanted.has(id)) { held.delete(id); handle() }
    } finally { syncing = false }
  }
  return {
    sync,
    /** Whether a provider of dsh is one of these routes. */
    isRoute: (provider) => provider.startsWith(ROUTE),
    /** The provider of dsh's settings a route belongs to; any other one is its own. */
    home: (provider) => provider.startsWith(ROUTE) ? provider.slice(ROUTE.length, provider.lastIndexOf(':')) : provider,
    /** The route a call for a model goes through, `{ id, quiet }`; undefined when it goes as dsh's settings say. */
    at: (provider, model) => { const route = at.get(pair(provider, model)); return resting(route) ? undefined : route },
    /** The address does not serve this format now (0180 row 4). */
    fails: (route, why) => { route.down = { until: Date.now() + DOWN_MS, at: Date.now(), why } },
    /** Since when, and why, a place is left alone. */
    downAt: (provider, place) => { const route = held.get(`${ROUTE}${provider}:${place}`); return resting(route) ? { at: route.down.at, why: route.down.why } : undefined },
    /** Use a place of a provider again at once. */
    again: (provider, place) => { const route = held.get(`${ROUTE}${provider}:${place}`); if (route !== undefined) route.down = undefined },
    /** Begin, with a context that has dsh's registry of routes; all of it ends with that context. */
    open(ctx) {
      registry = ctx.piAiProviders
      const { llm } = ctx
      // Every list of dsh is read through these two. The owner has one provider, so its routes are in none.
      for (const name of ['listProviders', 'listConfigurableProviders']) {
        const own = llm[name]
        llm[name] = function (...given) { return own.apply(this, given).filter(({ id, provider }) => !(id ?? provider).startsWith(ROUTE)) }
        ctx.effect(() => () => { llm[name] = own }, `hookah-providers: ${name} without formats`)
      }
      ctx.effect(() => () => { registry = undefined; at = new Map(); held.clear() }, 'hookah-providers: formats')
      sync()
    },
  }
}
