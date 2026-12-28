/** The public price list of models.dev, cut to what prices.js needs (0158 row 5). */

import { page } from './hours.js'

export const LIST_URL = 'https://models.dev/api.json'

const amount = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0

/** models.dev's answer as { [provider]: { name, models: { [model]: [input, cached | null, output, maker | null] } } }. */
export function cut(answer) {
  const providers = {}
  for (const [id, provider] of Object.entries(answer ?? {})) {
    const models = Object.entries(provider?.models ?? {}).filter(([, model]) => amount(model?.cost?.input) && amount(model.cost.output))
      .map(([name, { cost, canonical_model_id: maker }]) => [name, [cost.input, amount(cost.cache_read) ? cost.cache_read : null, cost.output, typeof maker === 'string' ? maker : null]])
    if (models.length > 0) providers[id] = { name: String(provider.name ?? id), models: Object.fromEntries(models) }
  }
  // A page of something else, or a format of another year, must not take the place of a good list.
  if (Object.keys(providers).length < 10) throw new Error('models.dev answered with something that is no price list')
  return providers
}

export async function readList(fetch) {
  return cut(await (await page(fetch, LIST_URL, 'models.dev')).json())
}
