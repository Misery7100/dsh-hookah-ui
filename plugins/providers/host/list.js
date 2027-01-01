/** The public price list of models.dev, cut to what prices.js needs (0158 row 5). */

import { page } from './hours.js'

export const LIST_URL = 'https://models.dev/api.json'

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
 * `about` being { name?, efforts?, context?, output?, images? }: what dsh asks of somebody who adds the model (0177 5.6).
 */
export function cut(answer) {
  const providers = {}
  for (const [id, provider] of Object.entries(answer ?? {})) {
    const models = Object.entries(provider?.models ?? {}).filter(([, model]) => amount(model?.cost?.input) && amount(model.cost.output))
      .map(([id, { cost, canonical_model_id: maker, name, reasoning, reasoning_options: options, limit, modalities }]) => {
        const efforts = effortsOf(options, reasoning), whole = (n) => Number.isInteger(n) && n > 0
        const about = {
          ...typeof name === 'string' && { name }, ...efforts && { efforts }, ...whole(limit?.context) && { context: limit.context }, ...whole(limit?.output) && { output: limit.output },
          ...Array.isArray(modalities?.input) && modalities.input.includes('image') && { images: true },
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
