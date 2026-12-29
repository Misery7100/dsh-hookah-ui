/**
 * What is left of a Qwen Cloud token plan, as its own console page asks for it (0158 p1#2). Qwen documents no such
 * request, so an answer of another shape than the known one is an error and never a guess.
 */

/** All that is kept of a sign-in; the first three are the sign-in itself, one of them has to be there. */
const TICKETS = ['login_qwencloud_ticket', 'login_aliyunid_ticket', 'qwen_sso_ticket']
const CSRF = ['login_aliyunid_csrf', 'csrf']
const COOKIES = [...TICKETS, 'login_aliyunid_pk', ...CSRF, 'cna', 'isg']

/** A command as it was before a shell's quoting: Windows' cmd puts ^ before special characters, bash writes some as \u0021. */
export const plainOf = (text) => (text.includes('^"') ? text.replace(/\^(.)/g, '$1') : text).replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

/** The kept cookies of a request copied as cURL, as { name: value }. Never puts any of the text into an error. */
export function signInOf(text) {
  const plain = plainOf(text)
  const cookies = Object.fromEntries(COOKIES.flatMap((name) => {
    const found = new RegExp(`(?:^|[\\s;'":])${name}=([\\x21\\x23-\\x26\\x28-\\x3a\\x3c-\\x5b\\x5d-\\x7e]{1,4096})`).exec(plain)
    return found ? [[name, found[1]]] : []
  }))
  if (!/\bqwencloud\.com\b/.test(plain)) throw new Error('This is not a request to Qwen Cloud. Copy the line api.json as cURL.')
  if (!TICKETS.some((name) => cookies[name])) throw new Error('This request has no sign-in. Sign in to Qwen Cloud first, load the page again, and copy the line api.json as cURL.')
  return cookies
}

const HOME = 'https://home.qwencloud.com'
const API = 'zeldaHttp.apikeyMgr./tokenplan/personal/api/v2/usage'
const DATA = 'https://cs-data.qwencloud.com/data/api.json'
const QUERY = { product: 'sfm_bailian', action: 'IntlBroadScopeAspnGateway' }

/** Ask one address with the sign-in; undefined when Qwen wants a new one. */
async function ask(fetch, cookies, url, init = {}) {
  const csrf = CSRF.map((name) => cookies[name]).find(Boolean)
  const response = await fetch(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(20_000), headers: {
    accept: 'application/json', origin: HOME, referer: `${HOME}/billing/subscription/token-plan-individual`,
    cookie: Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; '),
    ...csrf && { 'x-xsrf-token': csrf, 'x-csrf-token': csrf }, ...init.headers,
  } })
  if ([401, 403].includes(response.status) || (response.status >= 300 && response.status < 400)) return undefined
  if (!response.ok) throw new Error(`Qwen Cloud answered ${response.status}`)
  const body = await response.text()
  if (/ConsoleNeedLogin/.test(body) || /^\s*</.test(body)) return undefined
  try { return JSON.parse(body) } catch { throw new Error('Qwen Cloud answered in a form this version does not know') }
}

/** What the answer names, longest first. */
const WINDOWS = [['Month', 'per1Month'], ['Week', 'per1Week'], ['5 hours', 'per5Hour']]

/** { state: 'signed-out' } or { state: 'ready', windows: [{ name, left, resetsAt }] }, left in whole percent. */
export async function quotaLeft(cookies, fetch) {
  const token = await ask(fetch, cookies, `${HOME}/tool/user/info.json`)
  if (token === undefined) return { state: 'signed-out' }
  const secToken = token.data?.secToken
  if (typeof secToken !== 'string' || !secToken) throw new Error('Qwen Cloud did not take the sign-in, or answered in a form this version does not know')
  const params = { Api: API, V: '1.0', Data: { commodityCode: 'sfm_tokenplansolo_public_intl', cornerstoneParam: {
    domain: 'home.qwencloud.com', consoleSite: 'QWENCLOUD', console: 'ONE_CONSOLE', xsp_lang: 'en-US', protocol: 'V2', productCode: 'p_efm' } } }
  const answer = await ask(fetch, cookies, `${DATA}?${new URLSearchParams({ ...QUERY, api: API })}`, {
    method: 'POST', body: new URLSearchParams({ ...QUERY, sec_token: secToken, region: 'ap-southeast-1', language: 'en-US', params: JSON.stringify(params) }) })
  if (answer === undefined) return { state: 'signed-out' }
  const usage = answer.data?.DataV2?.data?.data
  const windows = WINDOWS.flatMap(([name, key]) => {
    const used = usage?.[`${key}Percentage`], resetsAt = usage?.[`${key}ResetTime`]
    if (used === undefined || used === null) return []
    // A used part of 1; anything else would be a percentage, and 27 must not be read as 0.27.
    if (typeof used !== 'number' || !(used >= 0 && used <= 1)) throw new Error('Qwen Cloud answered in a form this version does not know')
    return [{ name, left: Math.max(0, Math.ceil((1 - used) * 100 - 1e-9)), ...Number.isFinite(resetsAt) && resetsAt > 1e12 && { resetsAt } }]
  })
  if (windows.length === 0) throw new Error('Qwen Cloud answered in a form this version does not know')
  return { state: 'ready', windows }
}
