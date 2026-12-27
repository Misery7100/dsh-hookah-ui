/** Which model, effort and preset a session runs on, and the escalation ladder. */
import { catalogRejects } from './store.js'

// Adds the model-switch notice core sessions carry; a thread works without it when the package does not resolve.
let installModelSelection
try {
  ({ installModelSelection } = await import('@deepseek-ai/dsh-agent'))
} catch {}

export function models(app) {
  const { ctx } = app

  const NO_MODEL = { provider: '', model: '', effort: '' }

  /** The ladder as stored, each rung checked against the catalog; refusals name the rung from 1 (0120 row 4). */
  async function checkLadder(value) {
    const isRung = (r) => typeof r === 'object' && r !== null && typeof r.provider === 'string' && r.provider !== ''
      && typeof r.model === 'string' && r.model !== '' && typeof r.effort === 'string'
    if (!Array.isArray(value) || !value.every(isRung)) throw new Error('ladder must be a list of { provider, model, effort }')
    if (value.length > 6) throw new Error('ladder has at most 6 rungs')
    const rungs = value.map(({ provider, model, effort }) => ({ provider, model, effort }))
    if (rungs.length === 0) return rungs
    const controller = ctx.get('modelController')
    if (controller === undefined) throw new Error('no model catalog is available to check the ladder')
    const catalog = await controller.catalog()
    for (const [i, rung] of rungs.entries()) {
      // An empty effort is the model's declared default, so flash·'' repeats flash·high when high is that default (0120 row 13).
      const first = rungs.findIndex((r) => onRung(catalog, r, { provider: rung.provider, model: rung.model, reasoningEffort: rung.effort }))
      if (first < i) throw new Error(`ladder rung ${i + 1} repeats rung ${first + 1}`)
      const reason = catalogRejects(catalog, { provider: rung.provider, model: rung.model, reasoningEffort: rung.effort })
      if (reason !== undefined) throw new Error(`ladder rung ${i + 1}: ${reason}`)
    }
    return rungs
  }

  /**
   * The model selection `named` makes of `current`, validated as a spawn would use it; an empty model means inherit.
   * @returns {Promise<{ provider: string, model: string, reasoningEffort: string } | undefined>} undefined when nothing is named.
   */
  async function nextSelection(project, current, named) {
    if (Object.keys(named).length === 0) return undefined
    const wanted = { provider: current?.provider ?? '', model: current?.model ?? '', reasoningEffort: current?.reasoningEffort ?? '', ...named }
    if (wanted.model === '') {
      if (named.provider || named.reasoningEffort) throw new Error('provider and effort apply only with a model; name model=<id> too')
      return { provider: '', model: '', reasoningEffort: '' }
    }
    await modelOptions(project, wanted)
    return { provider: wanted.provider, model: wanted.model, reasoningEffort: wanted.reasoningEffort }
  }

  /** Put the stored coordinator model on the running coordinator session; inherit selects today's default. */
  async function selectCoordinatorModel(project, wanted) {
    try {
      const selection = wanted.model === ''
        ? ctx.get('agentDefaultModel')?.currentSelection()
        : { provider: wanted.provider, model: wanted.model, ...(wanted.reasoningEffort ? { reasoningEffort: wanted.reasoningEffort } : {}) }
      if (selection?.model === undefined) return { ok: false, text: 'no default model to select on the coordinator; it keeps its model' }
      const resolved = ctx.agents.get(project.coordinatorSessionId) !== undefined
        ? { agent: ctx.agents.get(project.coordinatorSessionId) }
        : await ctx.get('sessionController')?.resolveAgent(project.coordinatorSessionId)
      if (resolved?.agent === undefined) throw resolved?.error ?? new Error('the session controller is unavailable')
      resolved.agent.model.select(selection)
      return { ok: true, text: `coordinator now runs ${selection.provider}/${selection.model}` }
    } catch (error) {
      return { ok: false, text: `the running coordinator keeps its model: ${error?.message ?? error}` }
    }
  }

  /**
   * AgentOptions for `wanted`: the live default when it names no model, else its validated override.
   * @param {{ id: string }} project @param {{ provider: string, model: string, reasoningEffort: string }} wanted
   * @returns {Promise<object | undefined>}
   */
  async function modelOptions(project, wanted, who = `project ${project.id}`) {
    if (wanted.model === '') {
      const defaults = ctx.get('agentDefaultModel')
      if (defaults === undefined) return undefined
      // Getters, as the session controller uses: a session that records no selection follows default changes.
      return {
        get provider() { return defaults.currentSelection().provider },
        get model() { return defaults.currentSelection().model },
        get reasoningEffort() { return defaults.currentSelection().reasoningEffort },
      }
    }
    if (wanted.provider === '') throw new Error(`${who} sets model "${wanted.model}" without a provider`)
    const controller = ctx.get('modelController')
    if (controller === undefined) throw new Error(`${who} overrides the model, but no model catalog is available to validate it`)
    const selection = { provider: wanted.provider, model: wanted.model, reasoningEffort: wanted.reasoningEffort || undefined }
    const reason = catalogRejects(await controller.catalog(), selection)
    if (reason !== undefined) throw new Error(`${who} model override rejected: ${reason}`)
    return selection
  }

  /**
   * Everything agents.create needs for a session on `wanted`'s model and `presetId` (empty: the configured default).
   * As the session controller composes a session: resolve the preset first, mount it before publication.
   */
  /** `modelBy` and `presetBy` name who chose a routed model or preset (0109); unset, errors read as before. */
  async function compose(project, wanted, presetId, { modelBy, presetBy } = {}) {
    const agentOptions = await modelOptions(project, wanted, modelBy)
    const presets = ctx.get('agentPresets')
    let preset
    try {
      preset = presets === undefined ? undefined : (await presets.resolve(presetId || undefined)).id
    } catch (error) {
      if (presetBy === undefined) throw error
      throw new Error(`${presetBy} preset rejected: ${error?.message ?? error}`)
    }
    if (preset === undefined && presetId) throw new Error(`${presetBy ?? `project ${project.id}`} sets preset "${presetId}", but no preset registry is available`)
    return {
      ...(agentOptions === undefined ? {} : { agentOptions }),
      preset,
      setup: async (agentCtx, agent) => {
        installModelSelection?.(agentCtx)
        // Recorded in the session, where DSH's model picker reads it and a resume finds it; never saved as DSH's default (0110 row 17).
        if (wanted.model !== '') agent.model.select(agentOptions)
        if (preset !== undefined) await presets.mount(agentCtx, preset)
      },
    }
  }

  /** An effort, an empty one standing for the model's declared default when the catalog names one (0120 row 13). */
  const effortOf = (catalog, provider, model, effort) => effort
    || catalog?.groups.find((g) => g.id === provider)?.models.find((m) => m.id === model)?.reasoning?.defaultEffort || ''
  const onRung = (catalog, rung, selection) => rung.provider === selection.provider && rung.model === selection.model
    && effortOf(catalog, rung.provider, rung.model, rung.effort) === effortOf(catalog, selection.provider, selection.model, selection.reasoningEffort)
  const ranOn = (thread) => (thread.selection === undefined ? 'its model'
    : `${thread.selection.provider}/${thread.selection.model} · ${thread.selection.reasoningEffort || 'default'}`)

  /** The rung after the failed thread's, or the first that differs from what it ran on (0120 row 7). */
  function nextRung(catalog, ladder, failed) {
    if (ladder.length === 0) throw new Error('the escalation ladder is empty; name provider and model, or ask the owner to set it in Settings › Hookah Harness › Projects')
    const at = failed.rung !== undefined ? failed.rung + 1
      : ladder.findIndex((r) => failed.selection === undefined || !onRung(catalog, r, failed.selection))
    const rung = ladder[at]
    if (at < 0 || rung === undefined) throw new Error(`no escalation rung after ${ranOn(failed)}; ask the owner`)
    return { provider: rung.provider, model: rung.model, reasoningEffort: rung.effort }
  }

  /** A thread's model at an effort: the project's, or DSH's default read now when the project follows it (0120 row 1). */
  function fixedModel(defaults) {
    if (defaults.model !== '') return defaults
    const current = ctx.get('agentDefaultModel')?.currentSelection()
    if (!current?.model) throw new Error("effort needs a model, and DSH's default model is unavailable; name provider and model too")
    return { provider: current.provider, model: current.model }
  }

  /**
   * The models DSH lets an agent name for a subagent, as 'provider/model' (0131 p0#3): null with its switch off, when an
   * agent may name only its own model; undefined when this DSH has no such setting.
   */
  function subagentModels() {
    const setting = ctx.get('subagentModelSelection')
    if (typeof setting?.allowedRoutes !== 'function') return undefined
    try {
      return setting.allowedRoutes()?.map((route) => `${route.provider}/${route.model}`) ?? null
    } catch {
      // DSH throws on a list it cannot use, and then refuses every named model.
      return []
    }
  }

  /** The project's reviewer model, else the one in Settings; an empty model leaves DSH its default (0131 rows 4, 17). */
  function reviewerModel(project) {
    const own = app.projectOf(project.id).reviewerDefaults
    return own?.model ? { provider: own.provider, model: own.model, effort: own.reasoningEffort } : app.globalDefaults().reviewerModel
  }

  Object.assign(app, {
    NO_MODEL, checkLadder, nextSelection, selectCoordinatorModel, modelOptions, compose, effortOf, onRung, ranOn, nextRung, fixedModel,
    subagentModels, reviewerModel,
  })
}
