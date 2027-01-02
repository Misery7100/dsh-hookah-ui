// dsh's own Models section, which ours stands before: its store and its ways to write settings and keys (0177 rows 4, 10).

/** dsh shows the section with the lowest number of each id; its own has none, which is 0. */
export const BEFORE = -1
/** The adapter that serves every provider that is not one of dsh's own. */
const PI = 'llm-pi-ai'

/** `{ controller, operations, schema }` as dsh gives them to its own page, or undefined where that is another one than this was made for. */
export function dshModels(slots) {
  try {
    const given = slots.entries('settings.section').find(({ options }) => options.id === 'models' && options.priority !== BEFORE)?.inject?.()
    return typeof given?.controller?.store?.getSnapshot === 'function' && typeof given.operations?.writeSettings === 'function' && typeof given.schema?.getPath === 'function' ? given : undefined
  } catch { return undefined }
}

/** The name dsh's own page keeps a provider's key under. */
export const keyRefOf = id => `${id.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}_API_KEY`

/** An id for a provider with this name that no other one has. */
export function idFor(name, taken) {
  const plain = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''), id = /^[a-z]/.test(plain) ? plain : plain ? `p-${plain}` : 'provider'
  for (let n = 1; ; n++) { const next = n === 1 ? id : `${id}-${n}`; if (!taken.includes(next)) return next }
}

/** What stands in a provider's settings. */
const profileOf = ({ schema, controller }, { entry }, layer = 'value') => schema.getPath(controller.store.getSnapshot().namespaces.get(entry.settingsNs)?.[layer], entry.settingsPath)
/** The models a provider is set up with one by one; undefined where it has all that dsh knows of it. */
export function ownModels(dsh, row) {
  const list = profileOf(dsh, row, 'user')?.models ?? profileOf(dsh, row)?.models
  return Array.isArray(list) && list.length > 0 ? list : undefined
}
export const addressOf = (dsh, row) => profileOf(dsh, row)?.baseURL ?? row.entry.defaultBaseURL
/** Whether models can be added to it here. */
export const takesModels = (dsh, row) => row.configured && row.adapterNs === PI && ownModels(dsh, row) !== undefined

/** Whether a model can be added to it by name, and taken out: dsh's settings have the models of such a provider, or can have them. */
export const namesModels = row => row?.configured === true && row.entry.settingsNs === PI

/** Whether its models can be asked how hard they think: at an address of its own, in a style that has levels. */
export const asksLevels = (dsh, row) => { const { baseURL, api } = profileOf(dsh, row) ?? {}; return takesModels(dsh, row) && baseURL !== undefined && ['openai-completions', 'openai-responses'].includes(api) }

/** Whether dsh has this provider and it is not in use: one of dsh's own always stands in the settings, and only lacks its key. */
export const isNew = ({ configured, credential, entry }) => entry.provider !== 'deepseek-account' && (!configured || (entry.settingsPath.length === 0 && entry.settingsNs !== '' && !credential?.configured))
/** Whether a key is all it needs: others want an account's id, an address or a sign-in, which dsh's own page asks for. */
export const keyIsAll = ({ entry: { baseURLEnv = [], nativeAuth } }) => baseURLEnv.length === 0 && (nativeAuth === undefined || nativeAuth.env.some(name => /_API_KEY$|^HF_TOKEN$/.test(name)))

async function write({ controller, operations }, ns, ops, revision = controller.store.getSnapshot().namespaces.get(ns)?.revision) {
  const answer = await operations.writeSettings(ns, ops, revision)
  if (answer.kind === 'conflict') { await controller.load(); throw new Error('The settings were changed somewhere else meanwhile. Try again.') }
  if (answer.kind !== 'written') throw new Error(answer.message)
}
async function keep({ operations }, ref, key) {
  const refused = await operations.storeCredential(ref, key)
  if (refused !== undefined) throw new Error(`The key was not kept: ${refused}`)
}

const STYLES = [['openai-completions', 'OpenAI'], ['anthropic-messages', 'Anthropic'], ['google-generative-ai', 'Gemini']]
/** Asks an address in each style until one answers with its models: `{ api, style, baseURL, models }`, the address as calls need it. */
export async function askAddress({ operations }, baseURL, apiKey) {
  let why
  for (const [api, style] of STYLES) {
    const answer = await operations.discoverModels(PI, { baseURL, api, ...apiKey && { apiKey } })
    if (answer.kind === 'found' && answer.models.length > 0) return { api, style, models: answer.models, baseURL: api === 'anthropic-messages' ? baseURL.replace(/\/v1$/, '') : baseURL } // calls in this style add /v1 themselves
    // The first one is what nearly every address speaks, so its words say most.
    why ??= answer.kind === 'found' ? 'It names no models' : answer.message
  }
  throw new Error(why)
}

/** The models a provider of dsh's settings has to offer. */
export async function askProvider(dsh, row) {
  const { api } = profileOf(dsh, row) ?? {}, baseURL = addressOf(dsh, row)
  const answer = await dsh.operations.discoverModels(PI, { provider: row.entry.provider, ...baseURL && { baseURL }, ...api && { api } })
  if (answer.kind !== 'found') throw new Error(answer.message)
  return answer.models
}

/** A provider with an address of its own. When the key is refused it stands there without one, and the next try writes it anew. */
export async function addAddress(dsh, { id, name, api, baseURL, key, models }) {
  const ref = keyRefOf(id)
  await write(dsh, PI, [{ op: 'set', path: ['providers', id], value: { displayName: name, ...key && { apiKeyEnv: ref }, api, baseURL, models } }])
  if (key) await keep(dsh, ref, key)
  await dsh.controller.load()
}

/** A provider dsh knows: its key, and only some of its models where not all are wanted. */
export async function addKnown(dsh, row, key, ids) {
  const { entry } = row, ref = row.apiKeyEnv ?? keyRefOf(entry.provider), { settingsPath: path } = entry
  // A provider of dsh's own stands in the settings already; of it only the key is missing.
  if (path.length > 0) await write(dsh, entry.settingsNs, [{ op: 'set', path: [...path], value: { apiKeyEnv: ref, ...ids && { models: ids.map(id => ({ id })) } } }])
  await keep(dsh, ref, key)
  await dsh.controller.load()
}

export async function replaceKey(dsh, row, key) {
  const { entry } = row, ref = row.apiKeyEnv ?? keyRefOf(entry.provider)
  await keep(dsh, ref, key)
  if (row.apiKeyEnv === undefined && profileOf(dsh, row) !== undefined) await write(dsh, entry.settingsNs, [{ op: 'set', path: [...entry.settingsPath, 'apiKeyEnv'], value: ref }])
  await dsh.controller.load()
}

/** Takes a provider out of the settings, with the key dsh's page would have kept for it; a key under another name may serve others. */
export async function removeProvider(dsh, row) {
  const { entry, apiKeyEnv, credential } = row
  await write(dsh, entry.settingsNs, [{ op: 'unset', path: [...entry.settingsPath] }])
  const refused = apiKeyEnv === keyRefOf(entry.provider) && credential?.configured && credential.writable ? await dsh.operations.removeCredential(apiKeyEnv) : undefined
  await dsh.controller.load()
  if (refused !== undefined) throw new Error(`It is removed, but its key was not: ${refused}`)
}

/**
 * Changes the list of models of a provider: `edit` makes the new one of the one it has, or answers undefined where nothing changes.
 * One that has all dsh knows has them written out (0178 row 11); what the settings say of single models goes into the list, because dsh refuses it beside one.
 */
async function change(dsh, row, edit) {
  const { settingsNs: ns, settingsPath: path } = row.entry, { revision } = dsh.controller.store.getSnapshot().namespaces.get(ns) ?? {}, profile = profileOf(dsh, row)
  if (profile === undefined) throw new Error('This provider is no longer in the settings')
  let have = ownModels(dsh, row)
  if (have === undefined) {
    const { modelOverrides: said = {} } = profile, known = (await askProvider(dsh, row)).map(({ id }) => id)
    have = [...new Set([...known, ...Object.keys(said)])].map(id => ({ id, ...said[id] }))
  }
  const models = edit(have)
  // Of the settings as they were before anybody was asked: what changed since is not written over.
  if (models) await write(dsh, ns, [{ op: 'set', path: [...path, 'models'], value: models }, ...profileOf(dsh, row, 'user')?.modelOverrides ? [{ op: 'unset', path: [...path, 'modelOverrides'] }] : []], revision)
  await dsh.controller.load()
}
export const addModels = (dsh, row, entries) => change(dsh, row, have => [...have, ...entries.filter(({ id }) => !have.some(one => one.id === id))])
/** Takes models out of a provider. Without any it would have all that dsh knows, so the last one stays. */
export const removeModels = (dsh, row, ids) => change(dsh, row, have => {
  const left = have.filter(({ id }) => !ids.includes(id))
  if (left.length === 0) throw new Error('It is the only model there. Remove the provider instead')
  return left.length < have.length ? left : undefined
})
/** The levels of thinking of one model, as dsh's settings have them. */
export const setLevels = (dsh, row, model, reasoningEfforts) => change(dsh, row, have => have.map(one => one.id === model ? { ...one, reasoningEfforts } : one))

/** What calls in Claude's style can have besides; undefined for a provider that is not asked in it at an address of its own. */
export function claudeWays(dsh, row) {
  const { baseURL, api, compat, cacheRetention } = profileOf(dsh, row) ?? {}
  return row.entry.settingsNs === PI && baseURL !== undefined && api === 'anthropic-messages' ? { thinks: compat?.forceAdaptiveThinking === true, keeps: cacheRetention === 'long' } : undefined
}
/** Whether it has Claude models and is asked in an OpenAI style, in which their thinking and their cache do not show. */
export function hidesClaude(dsh, row) {
  const { baseURL, api } = profileOf(dsh, row) ?? {}
  return takesModels(dsh, row) && baseURL !== undefined && api?.startsWith('openai-') === true && ownModels(dsh, row).some(({ id }) => /claude/i.test(id))
}
/** From now on its models are asked in Claude's style; `at` is what the server half found out. */
export async function useClaude(dsh, row, { baseURL, adaptive }) {
  const path = row.entry.settingsPath
  await write(dsh, PI, [{ op: 'set', path: [...path, 'api'], value: 'anthropic-messages' }, { op: 'set', path: [...path, 'baseURL'], value: baseURL }, ...adaptive ? [{ op: 'set', path: [...path, ...WAYS.thinks[0]], value: true }] : []])
  await dsh.controller.load()
}
const WAYS = { thinks: [['compat', 'forceAdaptiveThinking'], true], keeps: [['cacheRetention'], 'long'] }
export async function setWay(dsh, row, way, on) {
  const [at, value] = WAYS[way], path = [...row.entry.settingsPath, ...at]
  await write(dsh, PI, [on ? { op: 'set', path, value } : { op: 'unset', path }])
  await dsh.controller.load()
}
