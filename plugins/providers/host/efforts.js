/** What a provider is asked with a tiny call, and only when the owner says so: which levels of thinking a model takes (0177 row 12), and whether it has a model it does not list (0178 row 6). */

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

const bearer = (key) => key && { authorization: `Bearer ${key}` }
/** By the style of an API: where a call for one word goes, how the key is sent, what it holds, and whether the first thing that comes back is an answer. Streams, as dsh's own calls are: some models answer in no other way. */
const ASKS = {
  'openai-completions': ['/chat/completions', bearer, (model) => ({ model, stream: true, messages: [{ role: 'user', content: ASK }] }), ({ choices }) => Array.isArray(choices)],
  'openai-responses': ['/responses', bearer, (model) => ({ model, stream: true, input: ASK, store: false }), ({ type, output }) => String(type).startsWith('response.') || Array.isArray(output)],
  'anthropic-messages': ['/v1/messages', (key) => ({ 'anthropic-version': '2023-06-01', ...key && { 'x-api-key': key } }), (model) => ({ model, stream: true, max_tokens: 16, messages: [{ role: 'user', content: ASK }] }), ({ type, content }) => type === 'message_start' || Array.isArray(content)],
}
export const NOT = 'It has no model with this name'
/** The style of a provider whose settings name none: dsh knows it by itself and does not tell. */
const styleAt = (host) => /(^|\.)anthropic\.com$/.test(host) ? 'anthropic-messages' : /(^|\.)googleapis\.com$/.test(host) ? 'google-generative-ai' : 'openai-completions'

export const isClaude = (id) => /claude/i.test(id)
/** Claude 4.6 and later, with the family before the number as Anthropic writes it, or after it as some gateways do. */
export const takesLevel = (id) => { const [, major, minor = 0] = /claude-(?:[a-z]+-)?(\d{1,2})(?:[-.](\d{1,2}))?(?!\d)/i.exec(id) ?? []; return major > 4 || (+major === 4 && minor >= 6) }

/** What an answer that is no yes means; `answer` is its body where that could be read. */
function whyNot(status, answer, key) {
  if (status === 401) return key === undefined ? 'It wants a key, and dsh has none for it that can be used here' : 'The key was refused'
  if (status === 402) return 'Nothing is left there to pay with'
  if (status === 408 || status === 429 || status >= 500) return 'It is busy now. Try again later'
  const { error, message, msg } = answer ?? {}, said = [error?.message, error, message, msg].find((one) => typeof one === 'string' && one.trim() !== '')
  if (status === 404 || said === undefined) return status === 403 ? 'Your key may not use it' : NOT
  const plain = (key === undefined ? said : said.replaceAll(key, '…')).replace(/\s+/g, ' ').trim()
  return `It said: ${plain.length > 140 ? `${plain.slice(0, 140)}…` : plain}`
}

/**
 * Whether a provider answers for a model.
 * @param target `{ baseURL, api, key, model, headers }`; without `api` the style of its host is tried, then Anthropic's, which some gateways have.
 * @returns `{ has: true, api }`, the style it answered in, or `{ why }`, the reason of the first style; with `unsure` where that says nothing of the model: 'busy', also for a server that is silent, or 'refused' for the key.
 */
export async function hasModel({ baseURL, api, key, model, headers, patience = 60_000 }, fetch) {
  const url = URL.parse(baseURL ?? '')
  if (!['http:', 'https:'].includes(url?.protocol)) return { why: 'It has no address that can be asked' }
  const own = api ?? styleAt(url.hostname)
  if (!Object.hasOwn(ASKS, own)) return { why: 'Its API cannot be asked from here' }
  let why, unsure
  for (const style of new Set([own, ...api === undefined ? ['anthropic-messages'] : []])) {
    const [path, auth, body, isAnswer] = ASKS[style]
    let status, answer
    try {
      const response = await fetch(`${baseURL.replace(/\/+$/, '')}${path}`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(patience), headers: { ...headers, 'content-type': 'application/json', ...auth(key) }, body: JSON.stringify(body(model)) })
      status = response.status
      const text = await response.text()
      try { answer = JSON.parse(/^data:\s*(\{.*)$/m.exec(text)?.[1] ?? text) } catch {}
    } catch { if (why === undefined) { why = 'It did not answer'; unsure = 'busy' }; continue }
    // Some say what is wrong in an answer that went well.
    if (status === 200 && answer !== null && typeof answer === 'object' && !answer.error && isAnswer(answer)) return { has: true, api: style }
    if (why === undefined) { why = whyNot(status, answer, key); unsure = [401, 402, 403].includes(status) ? 'refused' : [408, 429].includes(status) || status >= 500 ? 'busy' : undefined }
  }
  return { why, ...unsure && { unsure } }
}
