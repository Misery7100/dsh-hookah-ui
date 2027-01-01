/** Which levels of thinking a model takes, asked with one tiny call for each, and only when the owner says so (0177 row 12). */

const LEVELS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
/** A level no model has. A server that takes it does not look at the level at all, so its yes to the others says nothing. */
const NO_LEVEL = 'hookah-test'

const ASK = 'Answer with the word yes.'
/** By the style of an API: where a call goes, and what it holds. */
const STYLES = {
  'openai-completions': ['/chat/completions', (model, level) => ({ model, messages: [{ role: 'user', content: ASK }], max_tokens: 16, ...level && { reasoning_effort: level } })],
  'openai-responses': ['/responses', (model, level) => ({ model, input: ASK, max_output_tokens: 16, store: false, ...level && { reasoning: { effort: level } } })],
}

/**
 * @param target `{ baseURL, api, key, model }`.
 * @returns `{ efforts }` in dsh's words, or `{ why }` when the server does not tell. Throws when it cannot be asked at all.
 */
export async function findEfforts({ baseURL, api = 'openai-completions', key, model }, fetch) {
  const url = URL.parse(baseURL)
  if (!['http:', 'https:'].includes(url?.protocol)) throw new Error('An address starts with https://')
  if (!Object.hasOwn(STYLES, api)) return { why: 'Its API has no levels that can be asked for' }
  const [path, body] = STYLES[api]
  const ask = async (level) => {
    const response = await fetch(`${baseURL.replace(/\/+$/, '')}${path}`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60_000),
      headers: { 'content-type': 'application/json', ...key && { authorization: `Bearer ${key}` } }, body: JSON.stringify(body(model, level)),
    })
    await response.body?.cancel()
    return response.status
  }
  const plain = await ask()
  if ([401, 403].includes(plain)) throw new Error('The key was refused')
  if (plain !== 200) throw new Error(`It answered ${plain} to a plain call`)
  // A refused level is a 4xx. Anything else says the server is busy, not what the model takes.
  const takes = async (level) => {
    const status = await ask(level)
    if (status === 200) return true
    if ([400, 422].includes(status)) return false
    throw new Error(`It answered ${status} while asked for the level ${level}`)
  }
  if (await takes(NO_LEVEL)) return { why: 'It takes any level without a word, so it does not tell' }
  const found = []
  // One after another: some servers take one call at a time.
  for (const level of LEVELS) if (await takes(level)) found.push(level === 'none' ? 'off' : level)
  return found.length > 0 ? { efforts: found } : { why: 'It takes no level' }
}
