/** Lanes: providers of our own in dsh, which pass each call on to whoever sells the model (0177). */
import { AsyncLocalStorage } from 'node:async_hooks'
import { rulesFor } from './markets.js'
import { timed } from './work.js'

/** The lanes by their id as a provider of dsh (0177 row 1). */
export const LANES = { 'hookah-fast': 'Fast', 'hookah-cheap': 'Cheap' }
const KIND = 'hookah-lane'

/** What a lane stored with an answer (0177 row 3): `{ kind, provider, model, seller?, replay? }`. */
const noteOf = (source) => source?.replayState?.response?.kind === KIND ? source.replayState.response : undefined

/** Who gave the answer with this source: `{ provider, model, seller? }`, behind a lane too. */
export function servedBy(source) {
  const { provider, model, seller } = noteOf(source) ?? source
  return { provider, model, ...seller !== undefined && { seller } }
}

/** An answer as the adapter of its seller stored it, so that dsh gives it back its replay data (0177 row 2). */
function unwrap(message) {
  const note = message.role === 'assistant' ? noteOf(message.source) : undefined
  if (note === undefined) return message
  const { provider, model, replay } = note, { blocks } = message.source.replayState
  return { ...message, source: { kind: 'model', provider, model, ...replay !== undefined && { replayState: { response: replay, ...blocks !== undefined && { blocks } } } } }
}

/** The replay data of an answer with who sold it. `blocks` stays as it is: dsh takes out an entry together with its block. */
const wrap = ({ provider, model, seller }, state) => ({
  response: { kind: KIND, provider, model, ...seller !== undefined && { seller }, ...state !== undefined && { replay: state.response } },
  ...state?.blocks !== undefined && { blocks: state.blocks },
})

/** What dsh says of a model, with only the levels of thinking this seller of it takes. */
function takes(info, efforts) {
  if (efforts === undefined || info.reasoning === undefined) return info
  const left = info.reasoning.efforts.filter(({ id }) => efforts.includes(id)), { defaultEffort, ...reasoning } = info.reasoning
  return { ...info, reasoning: { ...reasoning, efforts: left, ...efforts.includes(defaultEffort) && { defaultEffort } } }
}

/** What holds for every seller of a model (0177 row 13): what the session may hold and send, whoever is picked. */
export function together(infos) {
  const windows = infos.map(({ context }) => context?.contextWindow), kinds = infos.map(({ inputModalities }) => inputModalities)
  const same = (values) => values.length > 0 && values.every((value) => value !== undefined && value === values[0]) ? values[0] : undefined
  // A level that only some of them have is offered: a lane then leaves out the others (row 8). One that is usual at only some is nobody's choice.
  const efforts = [...new Map(infos.flatMap(({ reasoning }) => reasoning?.efforts ?? []).map((effort) => [effort.id, effort])).values()]
  const defaultEffort = same(infos.map(({ reasoning }) => reasoning?.defaultEffort)), systemPromptUpdate = same(infos.map((info) => info.systemPromptUpdate))
  return {
    ...infos.length > 0 && !windows.includes(undefined) && { context: { contextWindow: Math.min(...windows) } },
    ...infos.length > 0 && !kinds.includes(undefined) && { inputModalities: kinds[0].filter((kind) => kinds.every((others) => others.includes(kind))) },
    ...systemPromptUpdate && { systemPromptUpdate },
    ...efforts.length > 0 && { reasoning: { efforts, ...defaultEffort && { defaultEffort } } },
  }
}

/**
 * Register the lanes with dsh.
 * `models()` gives `[{ id, name, sellers: [{ provider, model, seller?, efforts? }] }]`, only sellers a lane may take; `pick({ lane, model, effort, sessionId,
 * purpose, last })` the seller of one call, at once, `last` being who gave the newest answer of this session. `ready` is
 * over when both can be asked. `record(step, options, seller)` hears of every call of this dsh that went well, through a lane or not.
 * Returns `{ show(on), changed() }`: whether dsh lists the lanes, and that their models are other ones now.
 */
export function registerLanes(ctx, { models, pick, ready = Promise.resolve(), record = () => {} }) {
  /** The seller whose call is being made, for the headers of that call alone. */
  const calling = new AsyncLocalStorage()
  let starting = true
  const started = () => { starting = false }
  ready.then(started, started)
  ctx.on('llm-pi-ai/request-headers', (request, headers, next) => {
    const { provider, seller } = calling.getStore() ?? {}
    if (seller !== undefined && provider === request.provider) headers.set('x-architect-rules', JSON.stringify(rulesFor(seller)))
    return next()
  })

  const modelOf = (id) => {
    const model = models().find((one) => one.id === id)
    if (model === undefined || model.sellers.length === 0) throw new Error(`Nobody in use sells ${id}. Choose another model, or switch a seller on in Settings, Models`)
    return model
  }

  async function* viaLane(options) {
    let seller
    try {
      const { signal } = options
      // Right after the start of dsh it is not known yet who sells what.
      if (starting) await new Promise((go) => { ready.then(go, go); signal?.addEventListener('abort', go, { once: true }) })
      if (signal?.aborted) { yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'stopped', code: 'ABORTED' } } }; return }
      // An answer the owner stopped names nobody, so the newest one that does counts.
      const last = options.messages.findLast(({ source }) => noteOf(source) !== undefined)?.source
      seller = pick({ lane: options.provider, model: modelOf(options.model), effort: options.reasoningEffort, sessionId: options.sessionId, purpose: options.purpose, ...last && { last: servedBy(last) } })
    } catch (error) {
      yield { type: 'finish', reason: { kind: 'error', failure: { message: error.message, code: 'NO_SELLER' } } }
      return
    }
    const chunks = calling.run(seller, () => ctx.llm.stream(direct(options, seller))[Symbol.asyncIterator]())
    try {
      while (true) {
        const { done, value } = await calling.run(seller, () => chunks.next())
        if (done) return
        yield value.type !== 'finish' || value.reason.kind === 'error' || value.reason.kind === 'aborted' ? value : { ...value, replayState: wrap(seller, value.replayState) }
      }
    } finally {
      await chunks.return?.()
    }
  }
  /** The call as one to the seller itself. Its signal is a new one: dsh's timeline knows the session's own call by it, and would count this as another. */
  const direct = (options, { provider, model }) => ({ ...options, provider, model, messages: options.messages.map(unwrap), ...options.signal && { signal: AbortSignal.any([options.signal]) } })

  // Here, and not in the adapter: before an adapter is called dsh cuts the call to what that provider takes, and takes
  // the replay data off the answers of all others. For a lane both are to happen once, for the seller.
  ctx.on('llm/stream', (options, next) => {
    if (Object.hasOwn(LANES, options.provider)) return viaLane(options)
    // A session that left its lane for the seller itself keeps its thinking too.
    return options.messages.some(({ source }) => noteOf(source) !== undefined) ? ctx.llm.stream(direct(options, options)) : timed(next(), (step) => record(step, options, calling.getStore()))
  }, { global: true })

  const resolveModel = async (provider, id, signal) => {
    const { name, sellers } = modelOf(id)
    // One that dsh cannot describe says nothing here: dsh's menu would lose the whole lane by an error. Its call says what is wrong.
    const infos = (await Promise.all(sellers.map((seller) => ctx.llm.resolveModelInfo(seller.provider, seller.model, signal).then((info) => takes(info, seller.efforts), () => [])))).flat()
    return { ...together(infos), provider, id, name }
  }
  const stream = () => { throw new Error('a lane passes its calls on before they come here') }

  const adapter = {
    providerInfo: (id) => ({ id, name: LANES[id] }),
    // dsh's usual one.
    providerRetryPolicy: () => undefined,
    listModels: async (provider) => models().filter(({ sellers }) => sellers.length > 0).map(({ id, name }) => ({ provider, id, name })),
    resolveModel,
    prepareCall: async (provider, id, signal) => ({ model: await resolveModel(provider, id, signal), stream }),
    imageRequestPricing: (provider, id) => { const seller = models().find((one) => one.id === id)?.sellers[0]; return seller && ctx.llm.imageRequestPricing(seller.provider, seller.model) },
    imageRequestTarget: (provider, id, image) => { const [seller] = modelOf(id).sellers; return ctx.llm.imageRequestTarget(seller.provider, seller.model, image) },
    stream,
  }
  let shown
  return {
    show(on) {
      if (on && shown === undefined) shown = ctx.llm.registerAdapter(Object.keys(LANES), adapter)
      else if (!on) { shown?.(); shown = undefined }
    },
    changed: () => shown?.replace(Object.keys(LANES)),
  }
}
