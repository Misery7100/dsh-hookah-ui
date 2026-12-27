/** What is left at DeepSeek (0158 row 8): asked through dsh, which holds the sign-in and the key. */

const DECIMAL = /^-?\d+(\.\d+)?$/
const amount = (text) => {
  if (!DECIMAL.test(String(text))) throw new Error('DeepSeek answered with an amount that is none')
  return Number(text)
}

/** Wallets of one kind added up by currency into { [currency]: { paid, bonus } }. */
function add(sums, kind, wallets) {
  if (!Array.isArray(wallets)) throw new Error('DeepSeek answered with no wallets')
  for (const { currency, balance } of wallets) {
    if (typeof currency !== 'string' || !currency) throw new Error('DeepSeek answered with a wallet without a currency')
    ;(sums[currency] ??= { paid: 0, bonus: 0 })[kind] += amount(balance)
  }
  return sums
}
const wallets = (sums) => Object.entries(sums).map(([currency, sum]) => ({ currency, ...sum }))

/** With dsh's DeepSeek account. */
export async function accountLeft(ctx, client) {
  const account = ctx.get('deepseekAccount')
  if (account === undefined) return { state: 'signed-out' }
  const answer = await account.getBalance(client)
  if (answer === null) return { state: 'signed-out' }
  if (answer?.status !== 'ready') throw new Error('DeepSeek did not say what is left')
  return { state: 'ready', wallets: wallets(add(add({}, 'paid', answer.value), 'bonus', answer.bonusWallets)) }
}

const BALANCE_URL = 'https://api.deepseek.com/user/balance'

/** With an API key: dsh gives it out for DeepSeek's own address only, so a route to another server has no answer. */
export async function keyLeft(ctx, fetch) {
  const auth = await ctx.get('deepseekAuth')?.authorize({ consumer: 'hookah-providers', accepts: ['api-key'], route: 'deepseek-official', destination: { url: BALANCE_URL } })
  if (auth === undefined) return { state: 'unknown' }
  const response = await fetch(BALANCE_URL, { headers: auth.headers, redirect: 'error', signal: AbortSignal.timeout(20_000) })
  if (response.status === 401) return { state: 'signed-out' }
  if (!response.ok) throw new Error(`DeepSeek answered ${response.status}`)
  const { balance_infos: infos } = await response.json()
  if (!Array.isArray(infos)) throw new Error('DeepSeek answered with no wallets')
  const of = (field) => infos.map((info) => ({ currency: info?.currency, balance: info?.[field] }))
  return { state: 'ready', wallets: wallets(add(add({}, 'paid', of('topped_up_balance')), 'bonus', of('granted_balance'))) }
}
