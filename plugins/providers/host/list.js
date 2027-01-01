/** Two public lists, cut to what is used: prices and facts from models.dev (0158 row 5), scores from OpenRouter (0177). */

import { page } from './hours.js'

export const LIST_URL = 'https://models.dev/api.json', SCORES_URL = 'https://openrouter.ai/api/v1/models'

/** What a model can be given, in the order a page names it. */
const INPUTS = ['text', 'image', 'pdf', 'audio', 'video']
const amount = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0

/** The levels of thinking a model takes, 'off' for a switch: undefined when the list does not say. A switch alone names no level, and only 'off' is for a model that cannot think. */
function effortsOf(options, reasoning) {
  if (reasoning === false) return ['off']
  const levels = (Array.isArray(options) ? options : []).flatMap((option) => option?.type === 'toggle' ? ['off'] : option?.type === 'effort' && Array.isArray(option.values) ? option.values.map((one) => one === 'none' ? 'off' : one) : [])
  const named = [...new Set(levels.filter((one) => typeof one === 'string'))]
  return named.some((one) => one !== 'off') ? named : undefined
}

/**
 * models.dev's answer as { [provider]: { name, models: { [model]: [input, cached | null, output, maker | null, about?] } } },
 * `about` being { name?, efforts?, context?, output?, takes?, text?, released?, knows?, open? }: what dsh asks of somebody who adds the
 * model (0177 5.6), and what its card says.
 */
export function cut(answer) {
  const providers = {}
  for (const [id, provider] of Object.entries(answer ?? {})) {
    const models = Object.entries(provider?.models ?? {}).filter(([, model]) => amount(model?.cost?.input) && amount(model.cost.output))
      .map(([id, { cost, canonical_model_id: maker, name, reasoning, reasoning_options: options, limit, modalities, description, release_date: released, knowledge: knows, open_weights: open }]) => {
        const efforts = effortsOf(options, reasoning), whole = (n) => Number.isInteger(n) && n > 0, date = (value) => /^\d{4}-\d\d(-\d\d)?$/.test(value)
        const takes = INPUTS.filter((one) => Array.isArray(modalities?.input) && modalities.input.includes(one))
        const about = {
          ...typeof name === 'string' && { name }, ...efforts && { efforts }, ...whole(limit?.context) && { context: limit.context }, ...whole(limit?.output) && { output: limit.output },
          ...takes.length > 0 && { takes }, ...typeof description === 'string' && description.trim() !== '' && { text: description.trim().slice(0, 300) },
          ...date(released) && { released }, ...date(knows) && { knows }, ...typeof open === 'boolean' && { open },
        }
        return [id, [cost.input, amount(cost.cache_read) ? cost.cache_read : null, cost.output, typeof maker === 'string' ? maker : null, ...Object.keys(about).length > 0 ? [about] : []]]
      })
    if (models.length > 0) providers[id] = { name: String(provider.name ?? id), models: Object.fromEntries(models) }
  }
  // A page of something else, or a format of another year, must not take the place of a good list.
  if (Object.keys(providers).length < 10) throw new Error('models.dev answered with something that is no price list')
  return providers
}

export async function readList(fetch) {
  return cut(await (await page(fetch, LIST_URL, 'models.dev')).json())
}

/** How Artificial Analysis calls its scores, by our names; each is out of 100. */
const SCORES = { general: 'intelligence_index', coding: 'coding_agent_index', engineering: 'engineering_index', finance: 'finance_and_accounting_index', legal: 'legal_index' }
/** OpenRouter's list of models as { [model]: { general?, coding?, engineering?, finance?, legal? } }, without the models nobody scored. */
export function cutScores(answer) {
  if (!Array.isArray(answer?.data) || answer.data.length < 10) throw new Error('OpenRouter answered with something that is no list of models')
  return Object.fromEntries(answer.data.flatMap(({ id, benchmarks }) => {
    const given = benchmarks?.artificial_analysis ?? {}, scores = Object.entries(SCORES).filter(([, name]) => amount(given[name]) && given[name] <= 100).map(([key, name]) => [key, given[name]])
    // 'maker/model:batch' is the same model served in another way.
    return typeof id === 'string' && !id.includes(':') && scores.length > 0 ? [[id, Object.fromEntries(scores)]] : []
  }))
}

export async function readScores(fetch) {
  return cutScores(await (await page(fetch, SCORES_URL, 'OpenRouter')).json())
}
