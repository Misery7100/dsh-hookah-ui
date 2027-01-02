/** Lanes: providers of our own in dsh, which pass each call on to whoever sells the model (0177). */
import { AsyncLocalStorage } from 'node:async_hooks'
import { rulesFor } from './markets.js'
import { keyOf } from './models.js'
import { timed } from './work.js'

/** The lane that is the one of the kind of work, and the provider whose models are each sold by one seller inside a market. */
export const USUAL = 'hookah-usual', ONE = 'hookah-seller'
export const WAYS = { 'hookah-fast': 'fast', 'hookah-cheap': 'cheap' }
/** The lanes by their id as a provider of dsh (0177 row 1). */
export const LANES = { [USUAL]: 'Usual lane', 'hookah-fast': 'Fast', 'hookah-cheap': 'Cheap', [ONE]: 'One seller' }
const KIND = 'hookah-lane'

/** What a lane stored with an answer (0177 row 3): `{ kind, provider, model, seller?, lane, way?, trying?, replay? }`, `lane` what was asked, `way` the lane the seller came from, `trying` whether only to find out its speed. */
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
const wrap = ({ provider, model, seller, way, trying }, lane, state) => ({
  response: { kind: KIND, provider, model, ...seller !== undefined && { seller }, lane, ...way !== undefined && { way }, ...trying && { trying }, ...state !== undefined && { replay: state.response } },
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
 * `models()` gives `[{ id, name, sellers: [{ key, name, provider, model, seller?, efforts? }] }]`, only sellers a lane may take; `pick({ lane, model, effort, sessionId,
 * purpose, last })` the seller of one call, at once, `last` being who gave the newest answer of this session. `ready` is
 * over when both can be asked. `next({ lane, model, effort, sessionId, failure })` is asked once dsh gave up on a seller: the line for
 * `note(session, line)`, or undefined when the turn is to fail. `record(step, options, seller)` hears of every call of this dsh that went well, through a lane or not.
 * Returns `{ show(on), changed(), ask(seller, options) }`: whether dsh lists the lanes, that their models are other ones now, and one call outside a session.
 */
/**
 * What new sessions start with after a choice in one session. dsh makes every choice the one for new sessions too; a lane or a
 * seller that was chosen for one session would then take the place of the tab Lanes for all of them. `sold` is the lanes' model of each `provider/model`.
 */
export function startOf(next, now, sold) {
  const usual = (model) => model === undefined ? next : { ...next, provider: USUAL, model }
  if (Object.hasOwn(WAYS, next.provider)) return usual(next.model)
  if (next.provider === ONE) return usual(sold[next.model.slice(0, next.model.lastIndexOf('@'))])
  // Who starts new sessions with a provider of their own, and not with a lane, keeps doing so.
  return Object.hasOwn(LANES, now.provider) ? usual(sold[`${next.provider}/${next.model}`]) : next
}

/**
 * How a call begins: `{ head, failure }`, `head` what came until it is known whether it failed at once. dsh tells what was used, which is
 * nothing, before it tells of a failure. What is thrown counts as one too.
 */
async function begin(chunks, signal) {
  const head = []
  try {
    while (true) {
      const { done, value } = await chunks.next()
      if (done) return { head }
      head.push(value)
      if (value.type !== 'usage') return { head, ...value.type === 'finish' && value.reason.kind === 'error' && { failure: value.reason.failure } }
    }
  } catch (error) {
    if (signal?.aborted) throw error
    return { head, thrown: error, failure: { message: error.message, code: error.code, status: error.status } }
  }
}

/** Without formats beside those of dsh's settings. */
const ONE_FORMAT = { isRoute: () => false, home: (provider) => provider, at: () => undefined }

export function registerLanes(ctx, { models, pick, next: another = () => undefined, failed = () => false, note = () => {}, ready = Promise.resolve(), record = () => {}, formats = ONE_FORMAT }) {
  /** The seller whose call is being made, for the headers of that call alone. */
  const calling = new AsyncLocalStorage()
  let starting = true
  const started = () => { starting = false }
  ready.then(started, started)
  ctx.on('llm-pi-ai/request-headers', (request, headers, next) => {
    const { provider, seller } = calling.getStore() ?? {}
    if (seller !== undefined && provider === formats.home(request.provider)) headers.set('x-architect-rules', JSON.stringify(rulesFor(seller)))
    return next()
  })

  const modelsIn = (lane) => lane !== ONE ? models() : models().flatMap(({ name, sellers }) => sellers.filter(({ seller }) => seller !== undefined).map((one) => ({ id: `${one.provider}/${one.model}@${one.seller}`, name: `${name} · ${one.name}`, sellers: [one] })))
  const modelOf = (lane, id) => {
    const model = modelsIn(lane).find((one) => one.id === id)
    if (model === undefined || model.sellers.length === 0) throw new Error(`Nobody in use sells ${id}. Choose another model, or switch a seller on in Settings, Models`)
    return model
  }

  /** Right after the start of dsh it is not known yet who sells what; `key` is the seller a session had before. */
  async function knows(lane, model, signal, key) {
    while (starting && !signal?.aborted && !modelsIn(lane).some(({ id, sellers }) => id === model && (key === undefined ? sellers.length > 0 : sellers.some((one) => one.key === key)))) await Promise.race([ready.catch(() => {}), new Promise((go) => { setTimeout(go, 100) })])
  }

  /** The chunks of a call to this seller. */
  async function* from(seller, options) {
    const chunks = calling.run(seller, () => ctx.llm.stream(options)[Symbol.asyncIterator]())
    try {
      while (true) {
        const { done, value } = await calling.run(seller, () => chunks.next())
        if (done) return
        yield value
      }
    } finally {
      await chunks.return?.()
    }
  }
  async function* viaLane(options) {
    const { signal, provider: lane, purpose = 'assistant' } = options, tried = new Set()
    // An answer the owner stopped names nobody, so the newest one that does counts.
    const source = options.messages.findLast(({ source }) => noteOf(source) !== undefined)?.source, last = source && { ...servedBy(source), key: keyOf(servedBy(source)), lane: noteOf(source).lane, way: noteOf(source).way, ...noteOf(source).trying && { trying: true } }
    let seller, chunks, head = [], failure, thrown
    do {
      try {
        await knows(lane, options.model, signal, last?.lane === lane && source.model === options.model ? last.key : undefined)
        if (signal?.aborted) { yield { type: 'finish', reason: { kind: 'aborted', failure: { message: 'stopped', code: 'ABORTED' } } }; return }
        seller = pick({ lane, model: modelOf(lane, options.model), effort: options.reasoningEffort, sessionId: options.sessionId, purpose, tried, ...last && { last } })
        if (tried.has(seller.key)) throw new Error('nobody else')
      } catch (error) {
        yield { type: 'finish', reason: { kind: 'error', failure: failure ?? { message: error.message, code: 'NO_SELLER' } } }
        return
      }
      chunks = from(seller, direct(options, seller))
      // The session's own calls are tried again by dsh, and by the hook below; of the others nobody would see to it.
      if (purpose === 'assistant' || lane === ONE) break
      ;({ head, failure, thrown } = await begin(chunks, signal))
    } while (failure !== undefined && failed({ model: modelOf(lane, options.model), seller, failure, tried }))
    if (thrown !== undefined) { yield { type: 'finish', reason: { kind: 'error', failure } }; return }
    for await (const chunk of (async function* () { try { yield* head; yield* chunks } finally { await chunks.return() } })()) yield chunk.type !== 'finish' || chunk.reason.kind === 'error' || chunk.reason.kind === 'aborted' ? chunk : { ...chunk, replayState: wrap(seller, options.provider, chunk.replayState) }
  }
  /** The call as one to the seller itself. Its signal is a new one: dsh's timeline knows the session's own call by it, and would count this as another. */
  const direct = (options, { provider, model }) => ({ ...options, provider, model, messages: options.messages.map(unwrap), ...options.signal && { signal: AbortSignal.any([options.signal]) } })

  /** An answer under the route it came through, so that dsh gives it back its replay data: the session has it under the provider. */
  const routed = (message) => { const { source } = message, { provider } = source?.replayState?.response ?? {}; return typeof provider === 'string' && formats.isRoute(provider) && formats.home(provider) === source.provider ? { ...message, source: { ...source, provider } } : message }
  /** A call in the format of its model (0180 5.4); `asSet` makes it as dsh's settings say, for an address that turns out not to serve that format. */
  async function* inFormat(options, route, asSet, time) {
    const { signal } = options, chunks = time(ctx.llm.stream({ ...options, provider: route.id, messages: options.messages.map(routed), ...signal && { signal: AbortSignal.any([signal]) } }))
    let over = false
    try {
      const { head, failure, thrown } = await begin(chunks, signal)
      // A quiet one is at the address and in the format of the settings: the same again would say the same.
      if (!route.quiet && [404, 405].includes(failure?.status)) { formats.fails(route, failure.message); over = true } else {
        if (thrown !== undefined) throw thrown
        yield* head
        yield* chunks
      }
    } finally { await chunks.return() }
    if (over) yield* time(asSet())
  }

  // Here, and not in the adapter: before an adapter is called dsh cuts the call to what that provider takes, and takes
  // the replay data off the answers of all others. For a lane both are to happen once, for the seller.
  ctx.on('llm/stream', (options, next) => {
    if (Object.hasOwn(LANES, options.provider)) return viaLane(options)
    // A session that left its lane for the seller itself keeps its thinking too.
    if (options.messages.some(({ source }) => noteOf(source) !== undefined)) return ctx.llm.stream(direct(options, options))
    // The call was passed on below, and is written down there.
    if (formats.isRoute(options.provider)) return next()
    const route = formats.at(options.provider, options.model), from = calling.getStore(), time = (chunks) => timed(chunks, (step) => record(step, options, from), from?.trial ? 50 : undefined)
    return route === undefined ? time(next()) : inFormat(options, route, next, time)
  }, { global: true })

  // dsh tries a seller again by itself first; what it then says, or that it will not, is known before this looks (row 9).
  ctx.on('agent/request-finish', async ({ agent, config, reason, signal }, next) => {
    const said = await next()
    if (said !== undefined || reason.kind !== 'error' || signal.aborted || !Object.hasOwn(LANES, config.provider) || config.provider === ONE) return said
    const model = models().find(({ id }) => id === config.model), line = model && another({ lane: config.provider, model, effort: config.reasoningEffort, sessionId: agent.session.id, failure: reason.failure })
    if (line === undefined) return said
    await note(agent.session, line)
    return { kind: 'retry' }
  })

  const resolveModel = async (provider, id, signal) => {
    await knows(provider, id, signal)
    const { name, sellers } = modelOf(provider, id)
    // One that dsh cannot describe says nothing here: dsh's menu would lose the whole lane by an error. Its call says what is wrong.
    const infos = (await Promise.all(sellers.map((seller) => ctx.llm.resolveModelInfo(seller.provider, seller.model, signal).then((info) => takes(info, seller.efforts), () => [])))).flat()
    return { ...together(infos), provider, id, name }
  }
  const stream = () => { throw new Error('a lane passes its calls on before they come here') }

  const adapter = {
    providerInfo: (id) => ({ id, name: LANES[id] }),
    // dsh's usual one.
    providerRetryPolicy: () => undefined,
    listModels: async (provider) => modelsIn(provider).filter(({ sellers }) => sellers.length > 0).map(({ id, name }) => ({ provider, id, name })),
    resolveModel,
    prepareCall: async (provider, id, signal) => ({ model: await resolveModel(provider, id, signal), stream }),
    imageRequestPricing: (provider, id) => { const seller = modelsIn(provider).find((one) => one.id === id)?.sellers[0]; return seller && ctx.llm.imageRequestPricing(seller.provider, seller.model) },
    imageRequestTarget: (provider, id, image) => { const [seller] = modelOf(provider, id).sellers; return ctx.llm.imageRequestTarget(seller.provider, seller.model, image) },
    stream,
  }
  let shown
  return {
    show(on) {
      if (on && shown === undefined) shown = ctx.llm.registerAdapter(Object.keys(LANES), adapter)
      else if (!on) { shown?.(); shown = undefined }
    },
    changed: () => shown?.replace(Object.keys(LANES)),
    async ask(seller, options) { for await (const chunk of from(seller, { ...options, provider: seller.provider, model: seller.model })) if (chunk.type === 'finish' && ['error', 'aborted'].includes(chunk.reason.kind)) throw new Error(chunk.reason.failure.message) },
  }
}
