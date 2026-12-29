/**
 * What is left of the prepaid credits of an Anthropic organization, as the Claude Console's own Billing page asks for it
 * (0158 P4). Anthropic documents no such request, so an answer of another shape than the known one is an error and never a guess.
 */
import { plainOf } from './qwen.js'

const HOME = 'https://platform.claude.com'
/** The request of the Billing page, also at the Console's older address. */
const REQUEST = /https:\/\/(?:platform\.claude|console\.anthropic)\.com\/api\/organizations\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/prepaid\/credits\b/i
/**
 * The sign-in itself; nothing else of the request is kept. The Console also sends __Host-sessionBinding, by its name what
 * ties a sign-in to one browser. That is left out on purpose: where the Console asks for it, it wants no one else to ask.
 */
const COOKIE = /(?:^|[\s;'":])(sessionKey|__Host-authSessionKey)=([\x21\x23-\x26\x28-\x3a\x3c-\x5b\x5d-\x7e]{1,4096})/g

/** { org, cookies } of a request copied as cURL. Never puts any of the text into an error. */
export function signInOf(text) {
  const plain = plainOf(text), request = REQUEST.exec(plain)
  if (request === null) throw new Error('This is not the request for your credits. Copy the line credits as cURL.')
  // Its own cookies: of several requests copied together the others are not looked at.
  const [own] = plain.slice(request.index).split(/\bcurl\s/, 1)
  const cookies = Object.fromEntries([...own.matchAll(COOKIE)].map(([, name, value]) => [name, value]))
  if (Object.keys(cookies).length === 0) throw new Error('This request has no sign-in. Sign in to the Claude Console first, load the page again, and copy the line credits as cURL.')
  return { org: request[1].toLowerCase(), cookies }
}

const odd = () => new Error('The Claude Console answered in a form this version does not know')

/** { state: 'signed-out' } or { state: 'ready', wallets: [{ currency, paid, bonus, expiresAt, expiring }] }: `expiring` goes at `expiresAt`, the soonest of all. */
export async function creditsLeft({ org, cookies }, fetch) {
  const response = await fetch(`${HOME}/api/organizations/${org}/prepaid/credits`, { redirect: 'manual', signal: AbortSignal.timeout(20_000), headers: {
    accept: 'application/json', referer: `${HOME}/settings/billing`, cookie: Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; '),
  } })
  // Refused for whatever reason, or answered with a page: it is not asked again with this sign-in.
  if ([401, 403].includes(response.status) || (response.status >= 300 && response.status < 400)) return { state: 'signed-out' }
  if (!response.ok) throw new Error(`The Claude Console answered ${response.status}`)
  const body = await response.text()
  if (/^\s*</.test(body)) return { state: 'signed-out' }
  let answer
  try { answer = JSON.parse(body) } catch { throw odd() }
  const { amount, currency, balance } = answer ?? {}, { amount_minor: same, exponent } = balance?.credits ?? balance?.money ?? {}
  if (!Number.isSafeInteger(amount) || same !== amount || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency) || !Number.isInteger(exponent) || exponent < 0 || exponent > 6) throw odd()
  const unit = 10 ** exponent, now = Date.now(), coming = (...dates) => dates.map((date) => Date.parse(date)).find((at) => at > now)
  // The date the Console shows; the credits go some days after it, and once it is over that later one counts.
  const lots = [answer.promo_tranches, answer.tranches].flatMap((some) => Array.isArray(some) ? some : [])
    .map((lot) => ({ left: lot?.remaining_amount_minor_units, of: lot?.currency, at: coming(lot?.shown_expires_at, lot?.expires_at) }))
    .filter(({ left, of, at }) => Number.isSafeInteger(left) && left > 0 && of === currency && at !== undefined)
  // The page says a day, so all that goes on that day is one sum.
  const day = (at) => new Date(at).toISOString().slice(0, 10), expiresAt = Math.min(...lots.map(({ at }) => at))
  const expiring = lots.filter(({ at }) => day(at) === day(expiresAt)).reduce((sum, { left }) => sum + left, 0)
  return { state: 'ready', wallets: [{ currency, paid: amount / unit, bonus: 0, ...expiring > 0 && { expiresAt, expiring: expiring / unit } }] }
}
