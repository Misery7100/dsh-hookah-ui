import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { creditsLeft, signInOf as consoleSignIn } from '../host/anthropic.js'
import { apply } from '../host/index.js'
import { accountLeft, keyLeft } from '../host/left.js'
import { DEEPSEEK_URL, QWEN_URL, deepseekHours, holidaysUrl, peakOf, qwenHours, readHolidays } from '../host/hours.js'
import { LIST_URL, SCORES_URL, cut, cutScores } from '../host/list.js'
import { checkOwn, listPrice, priceOf } from '../host/prices.js'
import { dollarsFrom } from '../host/markets.js'
import { quotaLeft, signInOf } from '../host/qwen.js'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const model = (input, output, cached, maker) => ({ cost: { input, output, ...cached !== undefined && { cache_read: cached } }, ...maker && { canonical_model_id: maker } })
/** A list as models.dev has it: ten sellers at least, or it is no list. */
const LIST = {
  deepseek: { name: 'DeepSeek', models: { 'deepseek-flash': model(0.15, 0.6, 0.003, 'deepseek/flash'), 'deepseek-v9': model(5, 6, 1, 'deepseek/v9') } },
  'alibaba-token-plan': { name: 'Alibaba Token Plan', models: { 'qwen4-max': model(0, 0, 0, 'alibaba/qwen4-max'), 'only-cn': model(0, 0), 'deepseek-v9': model(0, 0, 0, 'deepseek/v9') } },
  alibaba: { name: 'Alibaba', models: { 'qwen4-max': model(1.413, 4.24, 0.071, 'alibaba/qwen4-max') } },
  'alibaba-cn': { name: 'Alibaba (China)', models: { 'vanchin/only-cn': model(2, 3), 'qwen4-max': model(9, 9) } },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`s${n}`, { name: `Seller ${n}`, models: { [n % 2 ? 'moon/Kimi-k3' : 'kimi-k3']: n === 6 ? model(0, 0) : model(n, 10 * n, n === 1 ? undefined : n / 10) } }])),
}
const providers = cut(LIST)

test('a price is the owner\'s, the provider\'s, the plan\'s seller, the maker\'s, or the middle of all sellers, in that order (0158 row 4)', () => {
  assert.deepEqual(listPrice(providers, 'deepseek-account', 'deepseek-flash'), { miss: 0.15, hit: 0.003, output: 0.6, source: { kind: 'provider', name: 'DeepSeek' } })
  assert.deepEqual(listPrice(providers, 'qwen-token-plan-individual', 'qwen4-max'), { miss: 1.413, hit: 0.071, output: 4.24, source: { kind: 'seller', name: 'Alibaba' } })
  assert.deepEqual(listPrice(providers, 'qwen-token-plan-individual', 'only-cn'), { miss: 2, hit: 2, output: 3, source: { kind: 'seller', name: 'Alibaba (China)' } }, 'no cached price: cached tokens are input')
  // Alibaba's list is silent about cached tokens: a plan takes the middle of the others, never more than its input.
  const more = cut({ ...LIST, alibaba: { name: 'Alibaba', models: { silent: model(2, 3), cheap: model(0.05, 3), twice: model(2, 3), 'reseller/twice': model(2.2, 3.3, 0.2) } }, a: { name: 'A', models: { silent: model(1, 2, 0.1), cheap: model(1, 2, 0.1) } }, b: { name: 'B', models: { silent: model(1, 2, 0.2) } }, mute: { name: 'Mute', models: { silent: model(4, 5) } } })
  assert.deepEqual(listPrice(more, 'qwen-token-plan-individual', 'silent'), { miss: 2, hit: 0.15, output: 3, source: { kind: 'seller', name: 'Alibaba', cached: 'others' } }, 'and no 0.15000000000000002')
  assert.deepEqual(listPrice(more, 'qwen-token-plan-individual', 'cheap'), { miss: 0.05, hit: 0.05, output: 3, source: { kind: 'seller', name: 'Alibaba' } })
  assert.deepEqual(listPrice(more, 'qwen-token-plan-individual', 'twice'), { miss: 2.2, hit: 0.2, output: 3.3, source: { kind: 'seller', name: 'Alibaba' } }, 'of two rows the one with a cached price')
  assert.deepEqual(listPrice(more, 'mute', 'silent'), { miss: 4, hit: 4, output: 5, source: { kind: 'provider', name: 'Mute' } }, 'who sells it by the token without a cached price charges the input')
  assert.deepEqual(listPrice(providers, 'qwen-token-plan-individual', 'deepseek-v9').source, { kind: 'maker', name: 'DeepSeek' })
  assert.deepEqual(listPrice(providers, 'my-gateway', 'kimi-k3'), { miss: 3, hit: 0.35, output: 30, source: { kind: 'median', count: 5 } }, 'one at 0 is no seller')
  assert.equal(listPrice(providers, 'my-gateway', 'my-own-model'), undefined)
  const own = [checkOwn({ provider: 'my-gateway', model: 'kimi-k3', miss: 0, hit: 0, output: 0 }), checkOwn({ provider: 'deepseek-account', model: 'deepseek-flash', hours: ' Mon-Fri 01:00-04:00, 06:00-10:00 ', peakFactor: 2 })]
  assert.deepEqual(priceOf({ prices: providers }, own, 'my-gateway', 'kimi-k3'), { miss: 0, hit: 0, output: 0, hours: '', peakFactor: 1, source: { kind: 'own' } }, 'an own 0 is a price')
  assert.deepEqual(priceOf({ prices: providers }, own, 'deepseek-account', 'deepseek-flash'), { miss: 0.15, hit: 0.003, output: 0.6, hours: 'Mon-Fri 01:00-04:00, 06:00-10:00', peakFactor: 2, source: { kind: 'provider', name: 'DeepSeek' } }, 'own hours over the list\'s price')
  assert.equal(priceOf({ prices: providers }, [], 'my-gateway', 'my-own-model'), undefined)
})

const YEAR = new Date().getUTCFullYear()
const WEEKDAYS = 'Mon-Fri 01:00-04:00, 06:00-10:00'
/** LiteLLM's form: the prices per token are the peak ones, and what falls outside is named with its windows. */
const LITELLM = { 'deepseek/deepseek-flash': { input_cost_per_token: 3e-7, output_cost_per_token: 1.2e-6, cache_read_input_token_cost: 6e-9,
  off_peak_pricing: { input_cost_per_token: 1.5e-7, output_cost_per_token: 6e-7, cache_read_input_token_cost: 3e-9, windows: [{ hours_utc: ['00:00-01:00', '04:00-06:00', '10:00-00:00'], weekdays: [1, 2, 3, 4, 5] }, { hours_utc: '00:00-00:00', weekdays: [6, 7] }] } },
'deepseek/flat': { input_cost_per_token: 1e-6 }, 'other/x': { input_cost_per_token: 1e-6 } }
/** Qwen Cloud's page, its sentences as they stood on 2026-12-28. */
const NIGHT = '  - **Qwen night discount**. For a limited time, calls to `qwen3.8-max` and `qwen3.8-flash` use 60% fewer Credits from 22:00 to 08:00 the next day (UTC+8).'
const OFF_PEAK = '  - **DeepSeek off-peak discount**. For a limited time, calls to `deepseek-v4-pro-0813`, and `deepseek-v4.1-flash` use 50% fewer Credits during off-peak hours. Peak hours are 9:00–12:00 and 14:00–18:00 Beijing time (UTC+8) on weekdays. All other times are off-peak, including all day on weekends (even designated workdays) and Chinese public holidays.'
const PAGE = `# Token Plan Individual\n\n  - \`qwen4-max-preview\` was retired at 10:00 on November 25, 2026. The preview discount no longer applies.\n${NIGHT}\n${OFF_PEAK}\n`
const PAGES = {
  [SCORES_URL]: () => Response.json({ data: Array.from({ length: 10 }, (_, n) => ({ id: `x/${n}` })) }), [DEEPSEEK_URL]: () => Response.json(LITELLM), [QWEN_URL]: () => new Response(PAGE), [holidaysUrl(YEAR)]: () => Response.json({ days: [{ date: `${YEAR}-01-01`, isOffDay: true }] }), [holidaysUrl(YEAR + 1)]: () => new Response('', { status: 404 }) }

test('hours are read from three public pages, and a page in other words is a failure, not an end (0158 row 16)', async () => {
  assert.deepEqual(deepseekHours(LITELLM), { 'deepseek-flash': { full: 0.3, hours: WEEKDAYS, factor: 2 } })
  assert.deepEqual([{ hours_utc: '14:00-00:00' }, { hours_utc: '00:00-00:00' }, { weekday_timezone: 'Asia/Shanghai', windows: [{ hours_utc: ['10:00-01:00', '04:00-06:00'], weekdays: [1, 2, 3, 4, 5] }, { hours_utc: '00:00-24:00', weekdays: [6, 7] }] }].map(peakOf), ['00:00-14:00', '', WEEKDAYS])
  assert.equal(peakOf({ hours_utc: '02:00-10:00' }), '00:00-02:00, 10:00-00:00')
  for (const odd of [{}, { hours_utc: 'nights' }, { hours_utc: '01:00-02:00', weekday_timezone: 'Mars' }, { windows: [{ hours_utc: '01:00-02:00', weekdays: [2] }] }]) assert.throws(() => peakOf(odd))
  const flash = LITELLM['deepseek/deepseek-flash']
  assert.deepEqual(deepseekHours({ 'deepseek/x': LITELLM['deepseek/flat'], 'other/x': flash }), {}, 'DeepSeek has no peak hours any more')
  for (const [answer, says] of [[{}, /no price list/], [{ 'deepseek/x': LITELLM['deepseek/flat'] }, /in another way/], [{ 'deepseek/x': { ...flash, output_cost_per_token: 9 } }, /do not fall alike/], [{ 'deepseek/x': { ...flash, off_peak_pricing: { ...flash.off_peak_pricing, windows: [{ hours_utc: 'x' }] } } }, /^Error: LiteLLM does not know the hours x/]]) assert.throws(() => deepseekHours(answer), says)

  assert.deepEqual(qwenHours(PAGE), [{ models: ['qwen3.8-max', 'qwen3.8-flash'], hours: '14:00-00:00', factor: 0.4 }, { models: ['deepseek-v4-pro-0813', 'deepseek-v4.1-flash'], hours: WEEKDAYS, factor: 2, full: true, holidays: true }])
  assert.deepEqual(qwenHours('# Token Plan Individual\nNo offers.'), [], 'the discounts have ended')
  assert.deepEqual(qwenHours('# Token Plan Individual\nCache reads of `qwen4-max` cost 10%.\nThe night discount on `qwen3.8-max` has ended.'), [])
  assert.throws(() => qwenHours('<html>Sign in'), /another page/)
  for (const line of [NIGHT.replace('from 22:00', 'after 22:00'), OFF_PEAK.replace('on weekdays', 'daily'), NIGHT.replace('60%', '100%'), NIGHT.replaceAll('`', ''), NIGHT.replace('60% fewer', 'half the'), NIGHT.replace('(UTC+8).', '(UTC+8) on weekends only.'), NIGHT.replace(' use 60%', '\n use 60%'), OFF_PEAK.replace('9:00–12:00', '7:00–9:00'), OFF_PEAK.replace('Chinese public holidays.', 'every second Friday.')]) assert.throws(() => qwenHours(`# Token Plan Individual\n${line}`), /other words/, line)

  const now = Date.UTC(2026, 11, 28), day = (date, isOffDay = true) => ({ date, isOffDay }), years = (next) => async (url) => url === holidaysUrl(2026) ? Response.json({ days: [day('2026-10-01'), day('2026-10-03'), day('2026-10-09', false)] }) : next()
  assert.deepEqual(await readHolidays(years(() => Response.json({ days: [day('2027-01-01')] })), now), ['2026-10-01', '2027-01-01'], 'free weekdays only')
  assert.deepEqual(await readHolidays(years(() => new Response('', { status: 404 })), now), ['2026-10-01'], 'next year is not out yet')
  await assert.rejects(readHolidays(years(() => new Response('', { status: 500 })), now), /answered 500/)
  await assert.rejects(readHolidays(async () => Response.json({ days: [] }), now), /no holidays of 2026/)
})

test('a list price comes with its provider\'s hours, on the price outside them; what is typed wins (0158 rows 4, 16)', () => {
  const lists = { prices: cut({ ...LIST, alibaba: { name: 'Alibaba', models: { 'qwen3.8-max': model(2, 6, 0.2), 'deepseek-v4-pro': model(1.8, 3.6, 0.15), 'qwen4-max': model(1, 2, 0.1) } } }), deepseek: deepseekHours(LITELLM), qwen: qwenHours(PAGE), holidays: ['2026-10-01'] }
  const plan = 'qwen-token-plan-individual', of = (provider, name, own = []) => { const { source, ...price } = priceOf(lists, own, provider, name); return price }
  const peak = { hours: WEEKDAYS, peakFactor: 2, except: ['2026-10-01'] }, flash = { miss: 0.15, hit: 0.003, output: 0.6 }
  assert.deepEqual(of('deepseek-account', 'deepseek-flash'), { ...flash, ...peak, hoursFrom: 'LiteLLM' })
  const dear = { ...lists, prices: cut({ ...LIST, deepseek: { name: 'DeepSeek', models: { 'deepseek-flash': model(0.3, 1.2, 0.006) } } }) }
  assert.deepEqual([priceOf(dear, [], 'deepseek-account', 'deepseek-flash')].map((p) => [p.miss, p.hit, p.output]), [[0.15, 0.003, 0.6]], 'a list with the peak price comes to the same')
  assert.deepEqual(of(plan, 'qwen3.8-max'), { miss: 2, hit: 0.2, output: 6, hours: '14:00-00:00', peakFactor: 0.4, hoursFrom: 'Qwen Cloud' })
  assert.deepEqual(of(plan, 'deepseek-v4-pro'), { miss: 0.9, hit: 0.075, output: 1.8, ...peak, hoursFrom: 'Qwen Cloud' }, 'the page names the dated model it stands for')
  assert.equal(priceOf(lists, [], plan, 'deepseek-v4-pro').source.less, 50)
  // Neither of Alibaba's lists has it: DeepSeek's own price is the one outside the hours already.
  const made = { ...lists, prices: cut({ ...LIST, deepseek: { name: 'DeepSeek', models: { 'deepseek-v4.1-flash': model(0.15, 0.6, 0.003, 'deepseek/v4.1') } }, 'alibaba-token-plan': { name: 'Plan', models: { 'deepseek-v4.1-flash': model(0, 0, 0, 'deepseek/v4.1') } } }) }
  assert.deepEqual([priceOf(made, [], plan, 'deepseek-v4.1-flash')].map((p) => [p.miss, p.peakFactor, p.source]), [[0.15, 2, { kind: 'maker', name: 'DeepSeek' }]])
  assert.deepEqual([of(plan, 'qwen4-max').hours, of('my-gateway', 'qwen3.8-max').hours], ['', ''])
  const own = (rest) => [checkOwn({ provider: plan, model: 'deepseek-v4-pro', ...rest })]
  assert.deepEqual(of(plan, 'deepseek-v4-pro', own({ hours: 'Sat 01:00-02:00', peakFactor: 3 })), { miss: 0.9, hit: 0.075, output: 1.8, hours: 'Sat 01:00-02:00', peakFactor: 3 })
  assert.deepEqual(of(plan, 'deepseek-v4-pro', own({ miss: 5, hit: 5, output: 5 })), { miss: 5, hit: 5, output: 5, hours: '', peakFactor: 1 })
})

test('a typed price is checked field by field (0158 row 6)', () => {
  const good = { provider: 'p', model: 'm', miss: 1, hit: 1, output: 1 }
  for (const [entry, says] of [[{ model: 'm' }, /names a provider and a model/], [{ ...good, miss: null }, /^Error: Input must be a number, 0 or more$/], [{ ...good, output: -1 }, /^Error: Output/],
    [{ provider: 'p', model: 'm', miss: 1 }, /^Error: Cached/], [{ ...good, hours: 'whenever' }, /^Error: Hours look like/], [{ ...good, hours: '25:00-26:00' }, /^Error: Hours/], [{ ...good, hours: 'Sat 01:00-02:00', peakFactor: null }, /^Error: The multiplier/]]) assert.throws(() => checkOwn(entry), says)
  assert.deepEqual(checkOwn({ ...good, hours: 'Sat 22:00-24:00', peakFactor: 0.5, extra: 1 }), { ...good, hours: 'Sat 22:00-24:00', peakFactor: 0.5 })
})

test('an answer that is no price list is refused (0158 row 5)', () => {
  for (const answer of [undefined, {}, { error: 'x' }, { a: { models: { m: { cost: { input: '1', output: 2 } } } } }]) assert.throws(() => cut(answer), /no price list/)
})

test('DeepSeek: the account through dsh, the key only for DeepSeek\'s own address (0158 row 8)', async () => {
  const ctx = (services) => ({ get: (name) => services[name] })
  const account = (answer) => ctx({ deepseekAccount: { getBalance: async () => answer } })
  assert.deepEqual(await accountLeft(account({ status: 'ready', value: [{ currency: 'USD', balance: '12.50' }, { currency: 'CNY', balance: '1' }], bonusWallets: [{ currency: 'USD', balance: '2.32' }] })),
    { state: 'ready', wallets: [{ currency: 'USD', paid: 12.5, bonus: 2.32 }, { currency: 'CNY', paid: 1, bonus: 0 }] })
  assert.deepEqual([await accountLeft(account(null)), await accountLeft(ctx({}))], [{ state: 'signed-out' }, { state: 'signed-out' }])
  await assert.rejects(accountLeft(account({ status: 'failed' })), /did not say/)
  await assert.rejects(accountLeft(account({ status: 'ready', value: [{ currency: 'USD', balance: 'lots' }], bonusWallets: [] })), /amount that is none/)

  const asked = []
  const auth = ctx({ deepseekAuth: { authorize: async (request) => { asked.push(request); return { headers: { authorization: 'Bearer k' } } } } })
  const answer = (status, body) => async (url, init) => { asked.push([url, init.headers, init.redirect]); return Response.json(body, { status }) }
  assert.deepEqual(await keyLeft(auth, answer(200, { is_available: true, balance_infos: [{ currency: 'USD', total_balance: '3', granted_balance: '1', topped_up_balance: '2' }] })),
    { state: 'ready', wallets: [{ currency: 'USD', paid: 2, bonus: 1 }] })
  assert.deepEqual([asked[0].destination.url, asked[0].accepts, asked[1]], ['https://api.deepseek.com/user/balance', ['api-key'], ['https://api.deepseek.com/user/balance', { authorization: 'Bearer k' }, 'error']])
  assert.deepEqual(await keyLeft(auth, answer(401, {})), { state: 'signed-out' })
  assert.deepEqual(await keyLeft(ctx({ deepseekAuth: { authorize: async () => undefined } }), () => assert.fail('not asked')), { state: 'unknown' }, 'the route goes to another server')
})

const SECRET = 'tick%2Bet*~=', COOKIES = `cna=c1; other=private; login_qwencloud_ticket=${SECRET}; isg=i.1_x; login_aliyunid_csrf=t0k; aliyun_lang=en`
const CURL = `curl 'https://cs-data.qwencloud.com/data/api.json?product=sfm_bailian' \\\n  -H 'accept: */*' \\\n  -b '${COOKIES}' \\\n  --data-raw 'sec_token=abc&csrf=no'`

test('of a pasted request only the named cookies are kept, and none of it is ever repeated (0158 p1#2)', () => {
  const kept = { login_qwencloud_ticket: SECRET, login_aliyunid_csrf: 't0k', cna: 'c1', isg: 'i.1_x' }
  assert.deepEqual(signInOf(CURL), kept)
  assert.deepEqual(signInOf(CURL.replace(`-b '${COOKIES}'`, `-H 'Cookie: ${COOKIES}'`)), kept, 'as a header')
  assert.deepEqual(signInOf(`curl ^"https://home.qwencloud.com/x^" ^\n -b ^"${COOKIES.replace('%', '^%')}^"`), kept, 'from Windows')
  for (const [text, says] of [['curl https://example.com -b "login_qwencloud_ticket=s3cret"', /not a request to Qwen Cloud/], [`curl https://home.qwencloud.com -b 'cna=s3cret'`, /no sign-in/]]) {
    assert.throws(() => signInOf(text), (error) => says.test(error.message) && !error.message.includes('s3cret'))
  }
})

/** Qwen Cloud as its console answers; `usage` is what stands inside, or a whole Response. */
const qwen = (usage, seen = []) => async (url, init) => {
  seen.push([String(url), init])
  if (usage instanceof Response) return usage.clone()
  return String(url).includes('/tool/user/info.json') ? Response.json({ data: { secToken: 'st' } }) : Response.json({ data: { DataV2: { data: { data: usage } } } })
}

test('Qwen Cloud: used parts of 1 become what is left; signed out and unknown answers are told apart (0158 p1#2)', async () => {
  const cookies = signInOf(CURL), seen = [], resets = Date.UTC(2027, 0, 12)
  assert.deepEqual(await quotaLeft(cookies, qwen({ per1MonthPercentage: 0.73, per1MonthResetTime: resets, per5HourPercentage: 0 }, seen)),
    { state: 'ready', windows: [{ name: 'Month', left: 27, resetsAt: resets }, { name: '5 hours', left: 100 }] })
  assert.deepEqual(seen.map(([url]) => new URL(url).origin), ['https://home.qwencloud.com', 'https://cs-data.qwencloud.com'])
  assert.ok(seen.every(([, init]) => init.redirect === 'manual' && !init.headers.cookie.includes('private') && init.headers['x-csrf-token'] === 't0k'))
  assert.equal(seen[1][1].body.get('sec_token'), 'st')
  // Shown as used, so rounded towards what is left: 100% used only where nothing is.
  for (const [used, left] of [[0, 100], [0.001, 100], [0.8401, 16], [0.85, 15], [0.991, 1], [1, 0]]) assert.equal((await quotaLeft(cookies, qwen({ per1MonthPercentage: used }))).windows[0].left, left, `${used} used`)
  for (const out of [new Response('<html>login', { status: 200 }), new Response('', { status: 302 }), new Response('', { status: 401 }), Response.json({ code: 'ConsoleNeedLogin' })]) assert.deepEqual(await quotaLeft(cookies, qwen(out)), { state: 'signed-out' })
  for (const odd of [undefined, {}, { per1MonthPercentage: 27 }, { per1MonthPercentage: '0.2' }]) await assert.rejects(quotaLeft(cookies, qwen(odd)), /does not know/)
  await assert.rejects(quotaLeft(cookies, qwen(new Response('', { status: 500 }))), /answered 500/)
  await assert.rejects(quotaLeft(cookies, qwen(Response.json({ surprise: 1 }))), /did not take the sign-in, or/)
})

/** The plugin over stand-ins for dsh; `web` answers fetch by address. */
function bench({ web = {}, root = mkdtempSync(join(tmpdir(), 'hui-')), ...services } = {}) {
  const routes = {}, secrets = {}, warnings = [], disposers = [], asked = [], events = {}
  let service
  const all = {
    webServer: { register: (route) => { routes[route.path] = route; return () => {} } },
    credentials: { resolve: async (key) => secrets[key] && { value: secrets[key] }, set: async (key, value) => { secrets[key] = value }, unset: async (key) => { delete secrets[key] } },
    modelController: { catalog: async () => ({ groups: [
      { id: 'deepseek-account', name: 'DeepSeek', models: [{ id: 'deepseek-flash', name: 'DeepSeek Flash' }] },
      { id: 'qwen-token-plan-individual', name: 'Qwen Token Plan', models: [{ id: 'qwen4-max', name: 'Qwen4 Max' }] },
      { id: 'my-gateway', name: 'My gateway', models: [{ id: 'my-own-model', name: 'Mine' }] }], failures: [] }) },
    ...services,
  }
  const ctx = {
    logger: { warn: (text) => warnings.push(text) }, get: (name) => all[name], effect: (fn) => disposers.push(fn()), on: (name, fn) => { events[name] = fn },
    provide: (name, value) => { assert.equal(name, 'hookahProviders'); service = value }, inject: (names, fn) => { if (names.every((name) => all[name])) fn({ ...ctx, ...all }) },
  }
  const fetch = async (url, init) => { asked.push(String(url)); const answer = Object.entries(web).find(([part]) => String(url).includes(part))?.[1]; if (!answer) throw new Error('offline'); return answer(url, init) }
  apply(ctx, { root, fetch, sessions: join(root, 'sessions') })
  const call = async (path, body, peer = { principal: { kind: 'owner' } }) => {
    const res = { writeHead(status) { this.status = status }, end(text) { this.body = JSON.parse(text) } }
    const req = { url: `/hookah/providers/${path}`, method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)) } }
    await routes[`/hookah/providers/${path.split('?')[0]}`].handler(req, res, peer)
    return [res.status, res.body]
  }
  return { root, routes, secrets, warnings, asked, events, call, service, stop: () => disposers.forEach((dispose) => dispose?.()) }
}
const line = ([, body], id) => body.providers.find((one) => one.id === id)

test("a provider's name: a proper one where dsh has only the id, the owner's own above all (0158 row 21)", async () => {
  const groups = [{ id: 'qwen-token-plan-individual', name: 'qwen-token-plan-individual', models: [] }, { id: 'gw', name: 'My gateway', models: [] }, { id: 'odd', name: 'odd', models: [] }]
  const b = bench({ modelController: { catalog: async () => ({ groups, failures: [] }) } })
  const names = ([, { providers }]) => providers.map(({ name, usual, renamed }) => [name, usual, renamed])
  assert.deepEqual(names(await b.call('state')), [['Qwen Token Plan', 'Qwen Token Plan', true], ['My gateway', 'My gateway', false], ['odd', 'odd', false]])
  assert.deepEqual(names(await b.call('name', { provider: 'gw', name: '  Home   box ' }))[1], ['Home box', 'My gateway', true])
  assert.deepEqual(names(await b.call('name', { provider: 'gw', name: ' ' }))[1], ['My gateway', 'My gateway', false])
  assert.deepEqual(names(await b.call('name', { provider: 'gw', name: 'My gateway' }))[1], ['My gateway', 'My gateway', true], 'named like dsh does, and still written over what its menu says')
  await b.call('name', { provider: 'gw', name: '' })
  for (const bad of [{ provider: 'gone', name: 'x' }, { provider: '__proto__', name: 'x' }, { provider: 'gw' }, { provider: 'gw', name: 'x'.repeat(41) }]) assert.equal((await b.call('name', bad))[0], 400)
  b.stop()
})

test('plans stand first, then what has a balance, then the rest, whatever dsh lists first and before any number is read (0158 row 2)', async () => {
  const groups = ['gw', 'deepseek-official', 'anthropic', 'qwen-token-plan-individual', 'odd'].map((id) => ({ id, name: id, models: [] }))
  const b = bench({ modelController: { catalog: async () => ({ groups, failures: [] }) } })
  assert.deepEqual((await b.call('state'))[1].providers.map(({ name }) => name), ['Qwen Token Plan', 'DeepSeek API', 'Anthropic', 'gw', 'odd'])
  b.stop()
})

test('prices: read once a day, own ones win, and who watches is told of a change only (0158 rows 4-7)', async () => {
  const b = bench({ web: { [LIST_URL]: () => Response.json(LIST), ...PAGES } })
  let told = 0
  const stop = b.service.watch(() => { told++ })
  await wait(20)
  assert.deepEqual(b.asked.toSorted(), [LIST_URL, SCORES_URL, DEEPSEEK_URL, QWEN_URL, holidaysUrl(YEAR), holidaysUrl(YEAR + 1)].toSorted(), 'without a page open')
  assert.deepEqual((await b.service.prices()).map((p) => [p.model, p.miss, p.peakFactor]), [['deepseek-flash', 0.15, 2], ['qwen4-max', 1.413, 1], ['my-own-model', undefined, undefined]], 'a model without a price has no numbers')
  const before = told
  await b.call('state')
  await wait(5)
  assert.deepEqual([b.asked.length, told], [6, before])
  assert.equal((await b.call('price', { provider: 'my-gateway', model: 'my-own-model', miss: 1, hit: 0.1, output: 2 }))[0], 200)
  assert.equal(told, before + 1)
  assert.deepEqual(await b.call('price', { provider: 'my-gateway', model: 'my-own-model', miss: 'x' }), [400, { error: 'Input must be a number, 0 or more' }])
  await b.service.adopt([{ provider: 'my-gateway', model: 'my-own-model', miss: 7, hit: 7, output: 7, hours: '', peakFactor: 1 }, { provider: 'gone', model: 'old', miss: 3, hit: 3, output: 3, hours: '', peakFactor: 1 }])
  assert.deepEqual((await b.service.prices()).slice(2).map((p) => [p.model, p.miss]), [['my-own-model', 1], ['old', 3]], 'what is set here stays; a model dsh no longer lists keeps its price')
  // Back to the list: an entry without numbers.
  const [, state] = await b.call('price', { provider: 'my-gateway', model: 'my-own-model' })
  assert.equal(state.providers[2].models[0].price, undefined)
  stop()
  b.stop()
  // Another start reads what was kept and asks for nothing.
  const again = bench({ root: b.root })
  await wait(20)
  assert.deepEqual([again.asked, (await again.service.prices()).find((p) => p.model === 'qwen4-max').miss], [[], 1.413])
  again.stop()
  // Off: nothing is asked. A failure keeps the page alive and is said.
  const failing = bench()
  await wait(20)
  const [, { unread }] = await failing.call('state')
  assert.deepEqual(unread, ['models.dev', 'LiteLLM', 'Qwen Cloud', 'holiday-cn', 'OpenRouter'].map((list) => ({ list, why: 'offline' })), 'and none was ever read')
  assert.equal(failing.asked.filter((url) => url === LIST_URL).length, 1, 'the next try is an hour away')
  failing.stop()
  const root = mkdtempSync(join(tmpdir(), 'hui-'))
  writeFileSync(join(root, 'store.json'), JSON.stringify({ update: false }))
  const off = bench({ root })
  await wait(20)
  assert.deepEqual(off.asked, [])
  off.stop()
})

test('what is left: read when a page asks and it is old, kept with its age after a failure, forgotten with the account (0158 row 9)', async () => {
  let balance = async () => ({ status: 'ready', value: [{ currency: 'USD', balance: '5' }], bonusWallets: [] }), reads = 0
  const b = bench({ deepseekAccount: { getBalance: (client) => { reads++; assert.match(client.version, /^\d/); return balance() } } })
  await wait(20)
  assert.equal(reads, 0, 'no page has asked')
  assert.deepEqual(line(await b.call('state'), 'deepseek-account').left, { state: 'reading' })
  await wait(10)
  const { at, ...left } = line(await b.call('state'), 'deepseek-account').left
  assert.deepEqual([left, reads, Date.now() - at < 5000], [{ state: 'ready', wallets: [{ currency: 'USD', paid: 5, bonus: 0 }] }, 1, true])
  assert.equal(line(await b.call('state'), 'my-gateway').left.state, 'unknown')
  balance = async () => { throw new Error('no line') }
  assert.deepEqual(line(await b.call('refresh', { provider: 'deepseek-account' }), 'deepseek-account').left, { ...left, at, error: 'no line' })
  balance = async () => null
  assert.equal(line(await b.call('refresh', { provider: 'deepseek-account' }), 'deepseek-account').left.state, 'signed-out')
  // An answer on its way for an account that has gone is dropped.
  let answer
  balance = () => new Promise((resolve) => { answer = resolve })
  const pending = b.call('refresh', { provider: 'deepseek-account' })
  await wait(5)
  b.events['deepseek-account/signed-out']()
  answer({ status: 'ready', value: [{ currency: 'USD', balance: '99' }], bonusWallets: [] })
  await pending
  assert.notEqual(line(await b.call('state'), 'deepseek-account').left.wallets?.[0]?.paid, 99)
  b.stop()
})

test('Qwen Cloud: connected by a pasted request, kept in dsh\'s key store only, and gone after Disconnect (0158 p1#2)', async () => {
  let usage = { per1MonthPercentage: 0.5 }
  const b = bench({ web: { qwencloud: (url, init) => qwen(usage)(url, init) } })
  assert.equal(line(await b.call('state'), 'qwen-token-plan-individual').left.state, 'reading')
  await wait(10)
  assert.equal(line(await b.call('state'), 'qwen-token-plan-individual').left.state, 'not-connected')
  const connected = await b.call('connect', { provider: 'qwen-token-plan-individual', request: CURL })
  assert.deepEqual(line(connected, 'qwen-token-plan-individual').left.windows, [{ name: 'Month', left: 50 }])
  assert.deepEqual(Object.keys(b.secrets), ['HOOKAH_QWEN_CLOUD_SIGN_IN'])
  usage = Response.json({ code: 'ConsoleNeedLogin' })
  assert.equal(line(await b.call('refresh', { provider: 'qwen-token-plan-individual' }), 'qwen-token-plan-individual').left.state, 'signed-out')
  const times = b.asked.length
  await b.call('state')
  await wait(10)
  await b.call('refresh', { provider: 'qwen-token-plan-individual' })
  assert.equal(b.asked.length, times, 'signed out: the same sign-in is not sent again')
  b.secrets.HOOKAH_QWEN_CLOUD_SIGN_IN = 's3cret'
  assert.match(line(await b.call('refresh', { provider: 'qwen-token-plan-individual' }), 'qwen-token-plan-individual').left.error, /damaged; connect again$/)
  const refused = await b.call('connect', { provider: 'qwen-token-plan-individual', request: CURL })
  assert.equal(refused[0], 400)
  const broken = await b.call('connect', `{"provider": "qwen-token-plan-individual", "request": "${SECRET}`)
  for (const text of [JSON.stringify([connected, refused, broken]), ...b.warnings, ...readdirSync(b.root, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => readFileSync(join(one.parentPath, one.name), 'utf8'))]) assert.ok(!text.includes('tick%2B'), 'never repeated')
  await b.call('disconnect', { provider: 'qwen-token-plan-individual' })
  assert.deepEqual(b.secrets, {})
  b.stop()
})

const ORG = 'a1b2c3d4-0000-4000-8000-00000000abcd', KEY = 'sk-ant-sid01-S3cret_x-y'
const BILLING = `curl 'https://platform.claude.com/api/organizations/${ORG}/prepaid/credits' -H 'accept: */*' -b 'theme=dark; sessionKeyLC=1; sessionKey=${KEY}; __cf_bm=private; __Host-sessionBinding=private; __Host-authSessionKey=${KEY}2; lastActiveOrg=x'`
/** The Console's answer, as its Billing page got it on 2026-12-29. */
const lot = (left, shown, more) => ({ remaining_amount_minor_units: left, currency: 'USD', expires_at: '2099-01-04T00:00:00Z', ...shown && { shown_expires_at: shown }, ...more })
const credits = (more) => ({ amount: 19985, currency: 'USD', balance: { money: null, credits: { amount_minor: 19985, exponent: 2 } }, tranches: [], promo_tranches: [lot(19984, '2099-01-01T09:46:00Z')], ...more })

test('the Claude Console: of a pasted request the sign-in and the organization are kept, and none of it is repeated (0158 P4)', () => {
  const kept = { org: ORG, cookies: { sessionKey: KEY, '__Host-authSessionKey': `${KEY}2` } }
  assert.deepEqual(consoleSignIn(BILLING), kept)
  assert.deepEqual(consoleSignIn(BILLING.replace('platform.claude', 'console.anthropic').replace("-b '", "-H 'Cookie: ")), kept, 'the older address, as a header')
  assert.deepEqual(consoleSignIn(BILLING.replaceAll("'", '^"')), kept, 'from Windows')
  assert.deepEqual(consoleSignIn(`curl 'https://claude.ai/a' -b 'sessionKey=other' ;\n${BILLING} ;\ncurl 'https://claude.ai/b' -b 'sessionKey=other'`), kept, 'of several requests its own cookies')
  for (const [text, says] of [[`${BILLING.replace('platform.claude.com', 'example.com')} -H 'referer: https://platform.claude.com/settings/billing'`, /not the request for your credits/], [BILLING.replace('/prepaid/credits', '/members'), /not the request for your credits/], [BILLING.replace('sessionKey=', 'other=').replace('authSessionKey', 'other'), /no sign-in/]]) {
    assert.throws(() => consoleSignIn(text), (error) => says.test(error.message) && !error.message.includes('S3cret') && !error.message.includes(ORG))
  }
})

test('the Claude Console: credits in the currency\'s own unit with the soonest date; signed out, refused and unknown answers are told apart (0158 P4)', async () => {
  const signIn = consoleSignIn(BILLING), seen = [], ask = (answer) => creditsLeft(signIn, async (...what) => { seen.push(what); return answer instanceof Response ? answer : Response.json(answer) })
  assert.deepEqual(await ask(credits()), { state: 'ready', wallets: [{ currency: 'USD', paid: 199.85, bonus: 0, expiresAt: Date.UTC(2099, 0, 1, 9, 46), expiring: 199.84 }] })
  assert.equal(seen[0][0], `https://platform.claude.com/api/organizations/${ORG}/prepaid/credits`)
  assert.deepEqual([seen[0][1].redirect, seen[0][1].headers.cookie], ['manual', `sessionKey=${KEY}; __Host-authSessionKey=${KEY}2`])
  const only = async (more) => (await ask(credits(more))).wallets[0]
  assert.deepEqual(await only({ amount: 0, balance: { credits: null, money: { amount_minor: 0, exponent: 2 } }, promo_tranches: [lot(0)] }), { currency: 'USD', paid: 0, bonus: 0 })
  assert.deepEqual(await only({ promo_tranches: [lot(500, '2099-02-01T00:00:00Z'), lot(9, undefined, { expires_at: '2020-01-01T00:00:00Z' }), null, {}], tranches: [lot(300)] }), { currency: 'USD', paid: 199.85, bonus: 0, expiresAt: Date.UTC(2099, 0, 4), expiring: 3 }, 'the soonest to come')
  assert.deepEqual(await only({ promo_tranches: undefined, tranches: 'x' }), { currency: 'USD', paid: 199.85, bonus: 0 })
  assert.equal((await only({ promo_tranches: [lot(500, '2099-02-01T09:00:00Z'), lot(700, '2099-02-01T10:00:00Z'), lot(900, '2099-02-01T10:00:00Z', { currency: 'EUR' })] })).expiring, 12, 'all that goes that day')
  assert.equal((await only({ promo_tranches: [lot(500, '2020-01-01T00:00:00Z')] })).expiresAt, Date.UTC(2099, 0, 4), 'the shown date is over, the credits are not')
  const refusal = (code) => Response.json({ type: 'error', error: { type: 'permission_error', message: 'x', details: { error_code: code } } }, { status: 403 })
  for (const out of [refusal('account_session_invalid'), refusal('other'), new Response('<!DOCTYPE html>', { status: 403 }), new Response('<html>'), new Response('', { status: 401 }), new Response('', { status: 302 })]) assert.deepEqual(await ask(out), { state: 'signed-out' })
  await assert.rejects(ask(new Response('', { status: 500 })), /answered 500/)
  for (const odd of [{}, null, credits({ amount: 199.85 }), credits({ amount: '19985' }), credits({ currency: 'dollars' }), credits({ balance: undefined }), credits({ amount: 5 }), new Response('ok')]) await assert.rejects(ask(odd), /does not know/)
})

test('each console has its own sign-in: one that is refused or taken away leaves the other alone (0158 P4)', async () => {
  let out = false
  const models = [{ id: 'm', name: 'M' }], groups = ['qwen-token-plan-individual', 'anthropic', 'my-gateway'].map((id) => ({ id, name: id, models }))
  const b = bench({ web: { qwencloud: (...what) => qwen({ per1MonthPercentage: 0.5 })(...what), 'platform.claude': async () => out ? new Response('', { status: 401 }) : Response.json(credits()) }, modelController: { catalog: async () => ({ groups, failures: [] }) } })
  const of = (answer, id = 'anthropic') => line(answer, id).left
  await b.call('connect', { provider: 'qwen-token-plan-individual', request: CURL })
  const connected = await b.call('connect', { provider: 'anthropic', request: BILLING })
  assert.deepEqual([of(connected).wallets[0].paid, line(connected, 'anthropic').connects, line(connected, 'my-gateway').connects], [199.85, true, false])
  assert.deepEqual(Object.keys(b.secrets).sort(), ['HOOKAH_CLAUDE_CONSOLE_SIGN_IN', 'HOOKAH_QWEN_CLOUD_SIGN_IN'])
  out = true
  assert.equal(of(await b.call('refresh', { provider: 'anthropic' })).state, 'signed-out')
  const times = b.asked.length
  await b.call('refresh', { provider: 'anthropic' })
  assert.equal(b.asked.length, times, 'the same sign-in is not sent again')
  out = false
  await b.call('connect', { provider: 'anthropic', request: BILLING })
  assert.equal(of(await b.call('refresh', { provider: 'anthropic' })).state, 'ready', 'the same one, taken again, is used again')
  b.secrets.HOOKAH_CLAUDE_CONSOLE_SIGN_IN = JSON.stringify({ org: ORG, cookies: { sessionKey: `${KEY}\n` } })
  assert.match(of(await b.call('refresh', { provider: 'anthropic' })).error, /damaged; connect again$/)
  out = true
  const refused = await b.call('connect', { provider: 'anthropic', request: BILLING })
  assert.deepEqual([refused[0], /copy the line credits anew/.test(refused[1].error)], [400, true])
  for (const text of [JSON.stringify([connected, refused]), ...b.warnings, ...readdirSync(b.root, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => readFileSync(join(one.parentPath, one.name), 'utf8'))]) assert.ok(!text.includes('S3cret') && !text.includes(ORG), 'never repeated')
  const gone = await b.call('disconnect', { provider: 'anthropic' })
  assert.deepEqual([Object.keys(b.secrets), of(gone, 'qwen-token-plan-individual').state], [['HOOKAH_QWEN_CLOUD_SIGN_IN'], 'ready'])
  for (const provider of ['my-gateway', 'constructor', undefined]) assert.match((await b.call('connect', { provider, request: BILLING }))[1].error, /nothing to connect/)
  b.stop()
})

test('what a subagent cost: its own calls, read through its parent, in the hours of each; no number without a price (0045 row 3)', async () => {
  const addresses = [], said = (seq, model, time) => ({ event: { seq, time, type: 'assistant/message', data: { message: { source: { provider: 'deepseek-account', model } }, usage: { inputTokens: 1e6, cacheReadTokens: 1e6, outputTokens: 1e6 } } } })
  // The log comes in pages, the newest first; the second call falls in the hours that cost twice.
  const pages = [{ hasMore: true, records: [said(5, 'deepseek-flash', Date.UTC(2026, 11, 28, 2)), { event: { seq: 6, type: 'turn/end' } }] }, { hasMore: false, records: [said(2, 'deepseek-flash', Date.UTC(2026, 11, 28, 5))] }]
  let records = pages
  const b = bench({ sessionController: { events: async ({ address, beforeSeq }) => { addresses.push(address); return records[beforeSeq === undefined ? 0 : 1] } } })
  await b.call('price', { provider: 'deepseek-account', model: 'deepseek-flash', miss: 1, hit: 0.1, output: 2, hours: 'Mon-Fri 01:00-04:00', peakFactor: 2 })
  const [status, { cost }] = await b.call('spent?session=child&parent=root')
  assert.deepEqual([status, Math.round(cost * 100)], [200, 930])
  assert.deepEqual(addresses[0], { kind: 'subagent', parentSessionId: 'root', childSessionId: 'child', mode: 'unknown' })
  records = [{ hasMore: false, records: [said(1, 'deepseek-flash', 0), said(2, 'nobody-knows', 0)] }]
  assert.deepEqual(await b.call('spent?session=child&parent=root'), [200, {}])
  assert.equal((await b.call('spent?session=child'))[0], 400)
  assert.equal((await b.call('spent?session=child&parent=root', undefined, { principal: { kind: 'guest' } }))[0], 403)
  b.stop()
})

test('routes: for the owner of dsh only, and the files for this user only (0158 row 10)', async () => {
  const b = bench()
  for (const [path, route] of Object.entries(b.routes)) {
    assert.equal(route.auth, 'required')
    assert.equal((await b.call(path.split('/').at(-1), path.endsWith('state') ? undefined : {}, { principal: { kind: 'guest' } }))[0], 403, path)
  }
  await b.call('settings', { menu: false })
  assert.equal((await b.call('state'))[1].menu, false)
  assert.equal((await b.call('settings', { menu: 'no' }))[0], 400)
  assert.equal(statSync(join(b.root, 'store.json')).mode & 0o077, 0)
  b.stop()
})

const FILL = [...Array(9)].map((_, n) => `fill-${n}`)
/** What MartLLM and AI Exchange answered on 2026-12-31, cut to what is read. */
const MART = { data: [
  { id: 'deepseek/flash', pricing: { input_usd: 0.01, output_usd: 0.04, cache_read_usd: 0.0002, paid_input_usd: 0.03, paid_output_usd: 0.1, price_basis: 'offers_now' } },
  { id: 'deepseek/pro', pricing: { input_usd: 0.1, output_usd: 0.3, price_basis: 'offers_now' } }, { id: 'picture', pricing: null },
  ...FILL.map((id) => ({ id, pricing: { input_usd: 1, output_usd: 1, price_basis: 'paid_7d' } }))] }
const EXCHANGE = [{ model: 'flash', lowest_price: { input_usd_per_mtok: 0.02, cache_read_usd_per_mtok: 0, output_usd_per_mtok: 0.05 }, reference_price: { input_usd_per_mtok: 9 } }, { model: 'video' },
  ...FILL.map((model) => ({ model, lowest_price: { input_usd_per_mtok: 1, output_usd_per_mtok: 1 } }))]

const sku = (meter, price_usd) => ({ meter, unit: 'token', quantity: 1000000, price_usd })
const tier = (input, cached, output) => ({ input_price_usd: input, cache_read_price_usd: cached, output_price_usd: output })
/** What Wokey answered on 2027-01-01, cut the same way. */
const WOKEY = { data: [{ id: 'astra', pricing_skus: [sku('input_tokens', '0.220000'), sku('output_tokens', '1.100000'), sku('cache_read_tokens', '0.011000')] },
  { id: 'flash', pricing_skus: [sku('input_tokens', '0.150000'), sku('output_tokens', '0.600000'), sku('cache_read_tokens', '0.003000')],
    time_of_day: { current_tier: 'peak', peak_windows_utc: [{ start_hour: 1, end_hour: 4 }, { start_hour: 6, end_hour: 10 }], tiers: { peak: tier('0.150000', '0.003000', '0.600000'), off_peak: tier('0.075000', '0.001500', '0.300000') } } },
  { id: 'picture', pricing_skus: [{ meter: 'image', unit: 'image', quantity: 1, price_usd: '0.05' }] }, ...FILL.map((id) => ({ id, pricing_skus: [sku('input_tokens', '1'), sku('output_tokens', '1')] }))] }

test('Wokey: its list without a key, dear hours with the price outside them, and the balance (0158 row 25)', async () => {
  const sent = [], b = bench({
    web: { 'wokey.ai/v1/models/pricing': async (url, init) => { sent.push(init.headers?.authorization); return Response.json(WOKEY) },
      'wokey.ai/v1/dashboard/balance': async (url, init) => { sent.push(init.headers.authorization); return Response.json({ userId: '1', availableUsd: 12.345678, reservedUsd: 0.1 }) } },
    llm: { listConfigurableProviders: () => [{ provider: 'w', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'w'] }] },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: { w: { baseURL: 'https://api.wokey.ai/v1', apiKeyEnv: 'WOK' } } } }] },
    modelController: { catalog: async () => ({ groups: [{ id: 'w', name: 'W', models: ['astra', 'flash', 'picture'].map((id) => ({ id, name: id })) }], failures: [] }) },
  })
  b.secrets.WOK = 'k-wok'
  await b.call('state')
  await wait(20)
  const mine = line(await b.call('state'), 'w'), price = (id) => { const { miss, hit, output, hours, peakFactor, source } = mine.models.find((one) => one.id === id).price ?? {}; return [miss, hit, output, hours, peakFactor, source?.of] }
  assert.deepEqual(price('astra'), [0.22, 0.011, 1.1, '', 1, 'list'])
  assert.deepEqual(price('flash'), [0.075, 0.0015, 0.3, '01:00-04:00, 06:00-10:00', 2, 'list'])
  assert.equal(price('picture')[0], undefined)
  assert.deepEqual(mine.left.wallets, [{ currency: 'USD', paid: 12.345678, bonus: 0 }])
  assert.deepEqual(sent.sort(), ['Bearer k-wok', undefined])
  await b.call('price', { provider: 'w', model: 'flash', hours: 'Sat 01:00-02:00', peakFactor: 3 })
  const own = (await b.service.prices()).find((one) => one.provider === 'w' && one.model === 'flash')
  assert.deepEqual([own.miss, own.hours, own.peakFactor], [0.075, 'Sat 01:00-02:00', 3], 'typed hours win')
  b.stop()
})

test('ICE: its list in yuan from its page, in dollars, dear hours of DeepSeek, and the balance in dollars from the address in use (0158 rows 28, 29)', async () => {
  const row = (id, miss, output, hit, peak, more = '') => `"${id}":{"kind":"text","prices":[{"label":"输入","amount":${miss},"peak":${peak ? 2 * miss : null}},{"label":"输出","amount":${output},"peak":${peak ? 2 * output : null}}${hit === undefined ? '' : `,{"label":"缓存读取","amount":${hit},"peak":${peak ? 2 * hit : null}}`}]${more},"peakHours":${peak ?? '[]'},"timezone":${peak ? '"UTC+8"' : null}}`
  const data = `{${[row('astra', 2.4, 12, 0.15, null, ',"longInputPrices":[{"label":"输入","amount":4.8}]'), row('flash', 0.6, 2.4, 0.015, '["周一至周五（法定节假日除外） 09:00-12:00","14:00-18:00"]'), row('pro', 3, 9, 0.09, '"$c:props:flash:peakHours"'), row('plain', 1, 2), '"picture":{"kind":"image","prices":[{"label":"输入","amount":1}]}', ...FILL.map((id) => row(id, 1, 1))].join(',')}}`
  // The page hands its data over in pieces, cut anywhere.
  const shown = [data.slice(0, 120), data.slice(120)].map((part) => `<script>self.__next_f.push([1,${JSON.stringify(part)}])</script>`).join('')
  const sent = [], read = async (rate) => {
    const b = bench({
      web: { 'https://icodeeasy.ai/en/pricing/': async (url, init) => { sent.push([url, init.headers?.authorization]); return new Response(shown) },
        'frankfurter.dev': async () => Response.json({ rates: { CNY: rate } }),
        '/v1/user/balance': async (url, init) => { sent.push([url, init.headers.authorization]); return Response.json({ is_active: true, balance: 80.28, unit: 'CNY', plan_type: 'paygo' }) } },
      llm: { listConfigurableProviders: () => [{ provider: 'i', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'i'] }] },
      settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: { i: { baseURL: 'https://us.icodeeasy.ai', apiKeyEnv: 'ICE' } } } }] },
      modelController: { catalog: async () => ({ groups: [{ id: 'i', name: 'I', models: ['astra', 'flash', 'pro', 'plain', 'picture'].map((id) => ({ id, name: id })) }], failures: [] }) },
    })
    b.secrets.ICE = 'k-ice'
    await b.call('state')
    await wait(20)
    const mine = line(await b.call('state'), 'i')
    b.stop()
    return [mine.left.wallets, ...mine.models.map(({ price }) => price?.source?.kind === 'market' && [price.miss, price.hit, price.output, price.hours, price.peakFactor])]
  }
  const hours = 'Mon-Fri 01:00-04:00, 06:00-10:00'
  assert.deepEqual(await read(6), [[{ currency: 'USD', paid: 80.28 / 6, bonus: 0, yuan: 80.28 }], [0.4, 0.025, 2, '', 1], [0.1, 0.0025, 0.4, hours, 2], [0.5, 0.015, 1.5, hours, 2], [0.166667, 0.166667, 0.333333, '', 1], false])
  assert.deepEqual([...new Set(sent.map(String))].sort(), ['https://icodeeasy.ai/en/pricing/,', 'https://us.icodeeasy.ai/v1/user/balance,Bearer k-ice'], 'the key goes to its own address only')
  assert.deepEqual(await read(undefined), [[{ currency: 'CNY', paid: 80.28, bonus: 0 }], false, false, false, false, false], 'without a rate there is no price, and the balance stays in yuan')
})

test('yuan become dollars and join those there are; the rate is asked once and only for yuan (0158 row 29)', async (t) => {
  let asked = 0, rate = 5
  const turn = dollarsFrom(async () => { asked++; return rate ? Response.json({ rates: { CNY: rate } }) : new Response('', { status: 500 }) })
  const plan = { state: 'ready', windows: [] }, usd = { state: 'ready', wallets: [{ currency: 'USD', paid: 2, bonus: 1, expiresAt: 9, expiring: 1 }] }
  assert.deepEqual([await turn(plan), await turn(usd), asked], [plan, usd, 0])
  const both = { state: 'ready', wallets: [{ currency: 'USD', paid: 2, bonus: 1 }, { currency: 'CNY', paid: 10, bonus: 5 }] }, sum = [{ currency: 'USD', paid: 4, bonus: 2, yuan: 15 }]
  assert.deepEqual([(await turn(both)).wallets, (await turn(both)).wallets, asked], [sum, sum, 1])
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 2 * 86400_000 })
  rate = undefined
  assert.deepEqual([(await turn(both)).wallets, asked], [sum, 2], 'the last rate counts while there is no new one')
})

test('unused.market: what was paid there in seven days, without a key; its balance is not asked with one (0158 row 27)', async () => {
  const sent = [], offer = (id, more) => ({ id, bestInputPricePerM: 1, bestCachedInputPricePerM: 0.1, bestOutputPricePerM: 5, referencePrice: { inputPricePerM: 4, cachedInputPricePerM: 0.2, outputPricePerM: 20 }, ...more })
  const day = (date, model, tokens, paid, atList) => ({ date, model, requests: 1, tokens, paid, atList })
  const answers = {
    '/api/v1/marketplace': [offer('opus'), offer('rare', { bestCachedInputPricePerM: null }), offer('out', { bestInputPricePerM: null }), ...FILL.map((id) => offer(id))],
    '/api/v1/stats': { generatedAt: '2027-01-02T05:00:00.000Z', modelDaily: [day('2026-12-26', 'opus', 9e6, 9, 9), day('2026-12-27', 'opus', 9e4, 1, 4), day('2027-01-02', 'opus', 9e4, 1, 16), day('2027-01-02', 'rare', 99, 1, 2)] },
  }
  const prices = async () => {
    const b = bench({
      web: { 'unused.market/': async (url, init) => { const { pathname } = new URL(url); sent.push(init.headers?.authorization); return answers[pathname] ? Response.json(answers[pathname]) : new Response('', { status: 500 }) } },
      llm: { listConfigurableProviders: () => [{ provider: 'u', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'u'] }] },
      settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: { u: { baseURL: 'https://unused.market', apiKeyEnv: 'UNU' } } } }] },
      modelController: { catalog: async () => ({ groups: [{ id: 'u', name: 'U', models: ['opus', 'rare', 'out'].map((id) => ({ id, name: id })) }], failures: [] }) },
    })
    b.secrets.UNU = 'k-unu'
    await b.call('state')
    await wait(20)
    const mine = line(await b.call('state'), 'u')
    b.stop()
    assert.equal(mine.left.state, 'unknown')
    return mine.models.map(({ price }) => price?.source?.kind === 'market' && [price.miss, price.hit, price.output, price.source.of])
  }
  assert.deepEqual(await prices(), [[0.4, 0.02, 2, 'paid'], [1, 1, 5, 'offer'], false], 'a tenth of the list, the day before those seven left out')
  delete answers['/api/v1/stats']
  assert.deepEqual(await prices(), [[1, 0.1, 5, 'offer'], [1, 1, 5, 'offer'], false], 'without the statistics the offers count')
  assert.deepEqual([...new Set(sent)], [undefined])
})

test('a marketplace is known by its address: its own prices, and what is left with the key dsh has (0158 row 25)', async (t) => {
  const profiles = { cheap: { baseURL: 'https://api.martllm.com/v1', apiKeyEnv: 'CHEAP' }, swap: { baseURL: 'https://router.inference.ai.exchange/v1', apiKeyEnv: 'SWAP' },
    plain: { baseURL: 'http://api.martllm.com/v1', apiKeyEnv: 'CHEAP' }, near: { baseURL: 'https://api.martllm.com.example.org/v1', apiKeyEnv: 'CHEAP' }, bare: {} }
  const models = ['deepseek/flash', 'deepseek/pro', 'flash'].map((id) => ({ id, name: id })), sent = []
  let mart = MART
  let balance = { object: 'balance', balance_usd: 12.4, held_usd: 0.4, available_usd: 12 }, tool = { structuredContent: { available: 4.2, credited: 2, deposited: 10, held: 0, spent: 7.8, withdrawn: 0 } }
  const b = bench({
    web: {
      'martllm.com/v1/models': async () => Response.json(mart), 'v1/exchange/models': async () => Response.json(EXCHANGE),
      'martllm.com/v1/balance': async (url, init) => { sent.push([url, init.headers.authorization, init.redirect]); return balance === 401 ? new Response('', { status: 401 }) : Response.json(balance) },
      '/mcp': async (url, init) => { sent.push([url, init.headers.authorization, JSON.parse(init.body).params.name]); return new Response(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: 1, result: tool })}\n\n`) },
    },
    llm: { listConfigurableProviders: () => Object.keys(profiles).map((provider) => ({ provider, settingsNs: 'llm-pi-ai', settingsPath: ['providers', provider] })) },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: profiles } }] },
    modelController: { catalog: async () => ({ groups: Object.keys(profiles).map((id) => ({ id, name: id, models })), failures: [] }) },
  })
  b.secrets.CHEAP = 'k-mart'
  b.secrets.SWAP = 'k-swap'
  await b.call('state')
  await wait(20)
  const state = await b.call('state'), price = (id, model) => { const { miss, hit, output, source } = line(state, id).models.find((one) => one.id === model).price ?? {}; return [miss, hit, output, source?.of] }
  assert.deepEqual(price('cheap', 'deepseek/flash'), [0.03, 0.0006, 0.1, 'paid'], 'what was paid, cached as far below as in the offer')
  assert.deepEqual(price('cheap', 'deepseek/pro'), [0.1, 0.1, 0.3, 'offer'])
  assert.deepEqual(price('swap', 'flash'), [0.02, 0, 0.05, 'lowest'])
  assert.deepEqual(price('near', 'deepseek/flash'), [undefined, undefined, undefined, undefined])
  assert.deepEqual(['cheap', 'swap'].map((id) => line(state, id).left.wallets), [[{ currency: 'USD', paid: 12, bonus: 0 }], [{ currency: 'USD', paid: 4.2, bonus: 0 }]])
  assert.deepEqual(['plain', 'near', 'bare'].map((id) => line(state, id).left.state), ['unknown', 'unknown', 'unknown'])
  assert.deepEqual(sent.sort(), [['https://api.martllm.com/v1/balance', 'Bearer k-mart', 'error'], ['https://router.inference.ai.exchange/mcp', 'Bearer k-swap', 'get_balance'], ['https://router.inference.ai.exchange/mcp', 'Bearer k-swap', 'get_book']], 'each key to its own market only')
  // An own price wins, own hours stand on the market's.
  await b.call('price', { provider: 'cheap', model: 'deepseek/pro', hours: 'Sat 01:00-02:00', peakFactor: 3 })
  await b.call('price', { provider: 'swap', model: 'flash', miss: 1, hit: 1, output: 1 })
  const priced = await b.service.prices(), of = (provider, model) => priced.find((one) => one.provider === provider && one.model === model)
  assert.deepEqual([of('cheap', 'deepseek/pro').miss, of('cheap', 'deepseek/pro').peakFactor, of('swap', 'flash').miss], [0.1, 3, 1])
  tool = { structuredContent: { funds: 's3cret-number' } }
  assert.match(line(await b.call('refresh', { provider: 'swap' }), 'swap').left.error, /does not know \(funds\)$/, 'the field, not its value')
  tool = { isError: true }
  assert.match(line(await b.call('refresh', { provider: 'swap' }), 'swap').left.error, /did not say/)
  balance = 401
  assert.equal(line(await b.call('refresh', { provider: 'cheap' }), 'cheap').left.state, 'signed-out')
  // Some of them change their prices within the day, so these are read again after an hour and the lists after a day.
  const path = join(b.root, 'lists.json'), aged = (ms) => writeFileSync(path, JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(readFileSync(path, 'utf8'))).map(([key, one]) => [key, { ...one, at: Date.now() - ms }]))))
  const later = async (ms) => { aged(ms); await b.call('state'); await wait(20); return (await b.service.prices()).find((one) => one.provider === 'cheap' && one.model === 'deepseek/flash').miss }
  mart = { data: MART.data.map((one) => ({ ...one, pricing: { ...one.pricing, paid_input_usd: 0.06 } })) }
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 2 * 3600_000 })
  assert.deepEqual([await later(50 * 60_000), await later(60 * 60_000)], [0.03, 0.06])
  t.mock.timers.reset()
  b.stop()
  // Without such a provider nobody is asked, and nothing is said of their lists.
  const none = bench()
  await none.call('state')
  await wait(20)
  assert.ok(!none.asked.some((url) => /martllm|ai\.exchange/.test(url)))
  await none.call('models')
  await wait(20)
  assert.equal((await none.call('models'))[1].reading, false, 'the page does not ask without end')
  none.stop()
})

test('what the providers have beside dsh\'s models: asked at most once a day, and one that is silent counts with its last answer (0177)', async () => {
  const profiles = { gate: { baseURL: 'https://gate.example/v1', api: 'openai-completions', models: [{ id: 'mine' }] }, shop: { models: [{ id: 'deepseek-v9' }] }, whole: {} }, asks = []
  let shop = [{ id: 'deepseek-v9' }, { id: 'flash', name: 'Flash' }]
  const b = bench({
    web: { [LIST_URL]: () => Response.json(LIST), ...PAGES },
    llm: {
      listConfigurableProviders: () => Object.keys(profiles).map((provider) => ({ provider, settingsNs: 'llm-pi-ai', settingsPath: ['providers', provider], ...provider === 'shop' && { defaultBaseURL: 'https://shop.example' } })),
      discoverModels: async (ns, request) => { asks.push([ns, request]); if (request.provider === 'gate') return [{ id: 'mine' }, { id: 'x/deepseek-v9' }, { id: 'odd' }]; if (shop) return shop; throw new Error('down') },
    },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: profiles } }] },
    modelController: { catalog: async () => ({ groups: Object.entries(profiles).map(([id, { models = [] }]) => ({ id, name: id, models })), failures: [] }) },
  })
  await wait(20)
  const ask = async () => { const [, { models, silent }] = await b.call('index', {}); return [models.map(({ id, have, sellers }) => [id, have, sellers.map(({ provider, model }) => `${provider}: ${model}`).join()]), silent] }
  const all = [['gate/odd', 0, 'gate: odd'], ['deepseek/v9', 1, 'gate: x/deepseek-v9'], ['shop/flash', 0, 'shop: flash']].toSorted()
  const first = await ask()
  assert.deepEqual([first[0].toSorted(), first[1]], [all, []])
  assert.deepEqual(asks, [['llm-pi-ai', { provider: 'gate', baseURL: 'https://gate.example/v1', api: 'openai-completions' }], ['llm-pi-ai', { provider: 'shop', baseURL: 'https://shop.example' }]], 'not the one that brings all its models')
  await ask()
  assert.equal(asks.length, 2)
  // A day later one is down.
  const path = join(b.root, 'stock.json'), kept = JSON.parse(readFileSync(path, 'utf8'))
  for (const one of Object.values(kept)) one.at -= 25 * 3600_000
  writeFileSync(path, JSON.stringify(kept))
  shop = undefined
  const later = await ask()
  assert.deepEqual([later[0].toSorted(), later[1], asks.length], [all, ['shop'], 4])
  await ask()
  assert.equal(asks.length, 5, 'only the silent one is asked again')
  b.stop()
})

test('the limits of the lanes: what is set counts at once, for the page and for a call (0177 rows 7, 8)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hui-')), own = (provider, miss) => ({ provider, model: 'm', miss, hit: 0, output: miss }), served = []
  writeFileSync(join(root, 'store.json'), JSON.stringify({ own: [own('one', 1), own('two', 2)], same: { 'one/m': 'maker/m', 'two/m': 'maker/m' } }))
  const saved = [], start = { currentSelection: () => ({ provider: 'hookah-usual', model: 'maker/m' }), saveSelection: async (next) => { saved.push(next) } }, before = start.saveSelection
  const b = bench({
    agentDefaultModel: start, root, modelController: { catalog: async () => ({ groups: ['one', 'two'].map((id) => ({ id, name: id, models: [{ id: 'm', name: 'M' }] })), failures: [] }) },
    llm: { registerAdapter: () => Object.assign(() => {}, { replace() {} }), resolveModelInfo: async () => ({}), async *stream(options) { served.push(options); yield { type: 'text-delta', text: 'x' }; yield { type: 'usage', usage: { inputTokens: 5, outputTokens: 300 } }; yield { type: 'finish', reason: { kind: 'stop' } } } },
  })
  await wait(20)
  const read = async () => { const [, { limits, prompts, models: [{ lanes }] }] = await b.call('models'); return [limits, prompts, lanes.threads.fast && JSON.parse(lanes.threads.fast)[0]] }
  const [usual, prompts, first] = await read()
  assert.deepEqual([usual.fast, usual.cheap, usual.sessions, usual.keeps, usual.night, usual.work.small], [50, 3, 3, false, { on: false, from: 23, to: 8 }, 'cheap'])
  assert.deepEqual([prompts, first], [{ of: 2, out: 2 }, 'one'])
  await b.call('limits', { cheap: 2.5, night: { on: true }, work: { threads: 'cheap' } })
  await b.call('limits', { fast: 60, night: { from: 22 } })
  const [set] = await read()
  assert.deepEqual([set.fast, set.cheap, set.sessions, set.night, set.work.threads, set.work.chats], [60, 2.5, 3, { on: true, from: 22, to: 8 }, 'cheap', 'fast'])
  for (const wrong of [{ fast: 0 }, { fast: 1.5 }, { cheap: 'x' }, { sessions: 0 }, { keeps: 1 }, { night: { to: 24 } }, { work: { chats: 'slow' } }, { work: { toString: 'fast' } }]) assert.equal((await b.call('limits', wrong))[0], 400, JSON.stringify(wrong))
  await start.saveSelection({ provider: 'hookah-cheap', model: 'maker/m' }); await start.saveSelection({ provider: 'two', model: 'm' })
  assert.deepEqual(saved, [start.currentSelection(), start.currentSelection()])
  assert.deepEqual((await b.call('lane?session=s1'))[1], { kind: 'chats', usual: 'fast', sold: { 'one/m': 'maker/m', 'two/m': 'maker/m' }, names: {} })
  assert.equal((await b.call('lane'))[0], 400)

  // One call to that one seller, for text as long as a step; it is kept as a trial.
  assert.equal((await b.call('trial', { key: JSON.stringify(['two', 'm', null]), kind: 'threads' }))[0], 200)
  assert.deepEqual(served.map(({ provider, maxTokens }) => [provider, maxTokens <= 500]), [['two', true]])
  for (const wrong of [{ key: 'x', kind: 'threads' }, { key: JSON.stringify(['two', 'm', null]), kind: 'trial' }]) assert.equal((await b.call('trial', wrong))[0], 400)
  await b.call('limits', { keeps: true })
  assert.equal((await read())[2], undefined, 'neither of them promises it')
  b.stop()
  assert.equal(start.saveSelection, before)
})

test('scores: only numbers out of 100, not of another way to serve a model, and nothing but a list of models', () => {
  const row = (id, scores) => ({ id, benchmarks: { artificial_analysis: scores } }), fill = Array.from({ length: 10 }, (_, n) => ({ id: `x/${n}` }))
  assert.deepEqual(cutScores({ data: [...fill, row('a/b', { intelligence_index: 40, coding_agent_index: null, engineering_index: 400, openness_index: 3 }), row('a/b:free', { intelligence_index: 1 }), row('a/c', { openness_index: 3 })] }), { 'a/b': { general: 40 } })
  for (const answer of [undefined, {}, { data: [] }]) assert.throws(() => cutScores(answer), /no list of models/)
})

test('sellers inside a market: on the route of the page, with their own price for Projects once one of them sold something (0177)', async () => {
  const offer = (slug, miss) => ({ served_model: 'flash', provider_slug: slug, service_tier: 'standard', billing_schema: { rate_uncached_input: miss, rate_cache_read: 0, rate_generation: 2, fixed_fee: 0 } })
  const own = (id) => ({ id, name: id, models: [{ id: 'flash', name: 'Flash' }] }), registered = [], changed = []
  const b = bench({
    web: {
      'v1/exchange/models': async () => Response.json(EXCHANGE), '/throughput': async () => Response.json([]), '/dry-run': async () => Response.json({ excluded: [{ provider: 'shut', reason: 'provider_not_allowed' }] }),
      '/mcp': async (url, init) => new Response(`data: ${JSON.stringify({ result: { structuredContent: JSON.parse(init.body).params.name === 'get_book' ? { items: [offer('marin', 1), offer('shut', 0.5), offer('kelp', 3)] } : { available: 4, held: 0 } } })}\n\n`),
    },
    llm: {
      listConfigurableProviders: () => [{ provider: 'swap', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'swap'] }],
      resolveModelInfo: async () => ({ reasoning: { efforts: [{ id: 'off' }, { id: 'high' }] } }),
      registerAdapter: (ids) => { registered.push(ids); return Object.assign(() => { registered.push('gone') }, { replace: (ids) => changed.push(ids) }) },
    },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: { swap: { baseURL: 'https://router.inference.ai.exchange/v1', apiKeyEnv: 'SWAP' } } } }] },
    modelController: { catalog: async () => ({ groups: [own('swap'), own('hookah-fast')], failures: [] }) },
    hookahProjects: { kindOf: (id) => id === 'thread' ? 'threads' : undefined },
  })
  b.secrets.SWAP = 'k-swap'
  let told = 0
  b.service.watch(() => { told += 1 })
  await b.call('models')
  await wait(30)
  const [, { models, mixes }] = await b.call('models')
  assert.deepEqual(models.map(({ name, unclear, sellers }) => [name, unclear, sellers.map(({ seller, market, used, forbidden, efforts, price }) => [seller, market, used, forbidden, efforts, price.miss])]),
    [['Flash', true, [['shut', 'swap', true, true, ['off', 'high'], 0.525], ['marin', 'swap', true, undefined, ['off', 'high'], 1.05], ['kelp', 'swap', true, undefined, ['off', 'high'], 3.15]]]], 'a lane is no provider of its own models')
  assert.equal(mixes.threads.calls, 0)
  assert.deepEqual(registered, [['hookah-usual', 'hookah-fast', 'hookah-cheap', 'hookah-seller']])

  // Named by the owner, one seller switched off, and back.
  await b.call('same', { provider: 'swap', model: 'flash', id: 'deepseek/flash' })
  await b.call('seller', { key: models[0].sellers[2].key, used: false })
  assert.equal((await b.call('seller', { key: 'nobody', used: false }))[0], 400)
  const [, { models: [named] }] = await b.call('models')
  assert.deepEqual([named.id, named.unclear, named.sellers.map(({ used }) => used)], ['deepseek/flash', undefined, [true, true, false]])
  await b.call('same', { provider: 'swap', model: 'flash', id: '' })
  assert.equal((await b.call('models'))[1].models[0].unclear, true)

  // A seller nobody uses can leave the page, by itself until it is used again.
  const seen = async () => (await b.call('models'))[1].models[0].sellers.map(({ unseen }) => unseen), [shut, , kelp] = models[0].sellers.map(({ key }) => key)
  await b.call('unseen', { keys: [shut, kelp], unseen: true })
  assert.deepEqual(await seen(), [true, undefined, true])
  await b.call('seller', { key: kelp, used: true })
  await b.call('unseen', { keys: [kelp], unseen: true })
  assert.deepEqual((await b.call('models'))[1].models[0].sellers.map(({ used }) => used), [false, true, false], 'whom the page leaves out no lane takes (0178 row 10)')
  await b.call('seller', { key: kelp, used: true })
  assert.deepEqual(await seen(), [true, undefined, undefined])
  await b.call('unseen', { keys: [shut, kelp], unseen: false })
  assert.equal((await b.call('unseen', { keys: ['nobody'], unseen: true }))[0], 400)
  await b.call('seller', { key: kelp, used: false })
  assert.deepEqual(await seen(), [undefined, undefined, undefined])

  // Hidden from the page and the lanes, and back.
  await b.call('hide', { id: 'swap/flash', hidden: true })
  assert.equal((await b.call('models'))[1].models[0].hidden, true)
  await b.call('hide', { id: 'swap/flash', hidden: false })
  assert.equal((await b.call('models'))[1].models[0].hidden, undefined)
  assert.deepEqual((await b.call('found', { provider: 'new', baseURL: 'https://router.inference.ai.exchange/v1', models: [{ id: 'flash' }] }))[1].models.map(({ name, cost, guess }) => [name, typeof cost.threads, guess]), [['flash', 'number', undefined]])
  // The key dsh keeps goes to its own address, whatever address the question names.
  const probe = await b.call('efforts', { provider: 'swap', baseURL: 'https://evil.example', model: 'flash' })
  assert.equal(b.asked.at(-1), 'https://router.inference.ai.exchange/v1/chat/completions', JSON.stringify(probe))
  assert.ok(!b.asked.some((url) => url.includes('evil')))
  // A name somebody typed: asked at that address too, and what the model is comes with a yes.
  const typed = await b.call('check', { provider: 'swap', baseURL: 'https://evil.example', model: ' flash-2 ' })
  assert.deepEqual(b.asked.slice(-2), ['https://router.inference.ai.exchange/v1/chat/completions', 'https://router.inference.ai.exchange/v1/v1/messages'], JSON.stringify(typed))
  for (const wrong of [{ provider: 'swap', model: 'a b' }, { provider: 'swap', model: '' }, { provider: 'nobody', model: 'x' }]) assert.equal((await b.call('check', wrong))[0], 400, JSON.stringify(wrong))
  assert.ok(!b.asked.some((url) => url.includes('evil')))
  assert.match((await b.call('efforts', { provider: 'nobody', baseURL: 'https://evil.example', model: 'flash' }))[1].error, /no address of its own/)

  // A direct call is written down; no seller is known, so no price of one is told.
  async function* answer() { yield { type: 'text-delta', text: 'x' }; yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 2 } }; yield { type: 'finish', reason: { kind: 'stop' } } }
  for await (const _ of b.events['llm/stream']({ provider: 'swap', model: 'flash', sessionId: 'thread', messages: [] }, answer));
  assert.equal((await b.call('models'))[1].models[0].sellers[0].kinds.threads.steps, 0)
  assert.deepEqual((await b.service.prices()).map(({ model }) => model), ['flash'])
  const line = readFileSync(join(b.root, 'calls', readdirSync(join(b.root, 'calls'))[0]), 'utf8')
  assert.deepEqual(Object.keys(JSON.parse(line)), ['at', 'wait', 'write', 'fresh', 'cached', 'out', 'kind', 'provider', 'model'])
  assert.equal(JSON.parse(line).kind, 'threads')
  // A summary is the session's own work, a title is a small job.
  for (const purpose of ['compaction', 'session-title']) for await (const _ of b.events['llm/stream']({ provider: 'swap', model: 'flash', sessionId: 'thread', purpose, messages: [] }, answer));
  assert.deepEqual(readFileSync(join(b.root, 'calls', readdirSync(join(b.root, 'calls'))[0]), 'utf8').trim().split('\n').map((one) => JSON.parse(one).kind), ['threads', 'threads', 'small'])
  b.stop()

  // Another dsh over the same folder knows who sold something, and tells that price alone.
  writeFileSync(join(b.root, 'calls', `${new Date().toISOString().slice(0, 10)}.jsonl`), `${JSON.stringify({ ...JSON.parse(line), seller: 'marin' })}\n`)
  const again = bench({ root: b.root, modelController: { catalog: async () => ({ groups: [own('swap')], failures: [] }) }, llm: { registerAdapter: () => () => {} } })
  await again.call('models')
  assert.deepEqual((await again.service.prices()).map(({ model, miss, hit, output }) => [model, miss, hit, output]), [['flash', undefined, undefined, undefined], ['flash@marin', 1.05, 0, 2.1]])
  again.stop()

  // The first long enough answer of a seller nobody has timed has the models read again at once, so its speed counts (0178 row 2).
  let reads = 0
  const late = bench({ modelController: { catalog: async () => { reads += 1; return { groups: [own('gw')], failures: [] } } }, llm: { registerAdapter: () => () => {} } })
  await late.call('models')
  await wait(30)
  const before = reads, now = Date.now
  Date.now = () => now() + 30_000
  try {
    const long = (out) => async function* () { yield { type: 'text-delta', text: 'x' }; yield { type: 'usage', usage: { inputTokens: 1, outputTokens: out } }; yield { type: 'finish', reason: { kind: 'stop' } } }
    for await (const _ of late.events['llm/stream']({ provider: 'gw', model: 'flash', sessionId: 's', messages: [] }, long(5)));
    await wait(30)
    assert.equal(reads, before, 'too short to say anything')
    for await (const _ of late.events['llm/stream']({ provider: 'gw', model: 'flash', sessionId: 's', messages: [] }, long(50)));
    await wait(30)
    assert.ok(reads > before, 'read again')
  } finally { Date.now = now }
  late.stop()
})

test('sellers are asked for once dsh names the models, and a list kept in an earlier form is read again (0177)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hui-')), asked = []
  writeFileSync(join(root, 'lists.json'), JSON.stringify({ prices: { at: Date.now(), value: { old: { name: 'Old', models: {} } } } }))
  let models = []
  const b = bench({
    root,
    web: {
      [LIST_URL]: () => Response.json(LIST), ...PAGES,
      'v1/exchange/models': async () => Response.json(EXCHANGE), '/throughput': async () => Response.json([]), '/dry-run': async () => Response.json({ excluded: [] }),
      '/mcp': async (url, init) => { const { name } = JSON.parse(init.body).params; asked.push(name); return new Response(`data: ${JSON.stringify({ result: { structuredContent: name === 'get_book' ? { items: ['flash', 'pro'].map((served_model) => ({ served_model, provider_slug: 'marin', service_tier: 'standard', billing_schema: { rate_uncached_input: 1, rate_cache_read: 0, rate_generation: 2, fixed_fee: 0 } })) } : { available: 1 } } })}\n\n`) },
    },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: { swap: { baseURL: 'https://router.inference.ai.exchange/v1', apiKeyEnv: 'SWAP' } } } }] },
    llm: { listConfigurableProviders: () => [{ provider: 'swap', settingsNs: 'llm-pi-ai', settingsPath: ['providers', 'swap'] }], registerAdapter: () => Object.assign(() => {}, { replace() {} }) },
    modelController: { catalog: async () => ({ groups: [{ id: 'swap', name: 'swap', models }], failures: [] }) },
  })
  b.secrets.SWAP = 'k-swap'
  const books = () => asked.filter((name) => name === 'get_book').length, look = async () => { await b.call('models'); await wait(20); return (await b.call('models'))[1] }
  await look()
  assert.equal(books(), 0, 'no model yet: nobody is asked, and no empty answer is kept')
  assert.equal(JSON.parse(readFileSync(join(root, 'lists.json'), 'utf8')).prices.value.old, undefined, 'the earlier form was read again')
  for (const [id, count] of [['flash', 1], ['pro', 2]]) {
    models = [...models, { id, name: id }]
    assert.equal((await look()).models.find((one) => one.sellers[0].model === id).sellers[0].seller, 'marin')
    assert.equal(books(), count, 'asked once for a new model, not again within ten minutes')
  }
  b.stop()
})

test('a lane takes only a seller in use, with a known price and the chosen level, and keeps the one of its session (0177 rows 8, 18)', async () => {
  const efforts = { one: ['off'], two: ['off', 'high'], three: ['high'] }, served = [], root = mkdtempSync(join(tmpdir(), 'hui-'))
  writeFileSync(join(root, 'store.json'), JSON.stringify({ own: [{ provider: 'one', model: 'm', miss: 1, hit: 0, output: 1 }, { provider: 'two', model: 'm', miss: 1, hit: 0, output: 1 }], same: { 'one/m': 'maker/m', 'two/m': 'maker/m', 'three/m': 'maker/m' } }))
  let adapter, changed = 0, slow
  const b = bench({
    root, modelController: { catalog: async () => { await slow; return { groups: Object.keys(efforts).map((id) => ({ id, name: id, models: [{ id: 'm', name: 'M' }] })), failures: [] } } },
    llm: {
      registerAdapter: (_, given) => { adapter = given; return Object.assign(() => {}, { replace: () => { changed += 1 } }) },
      resolveModelInfo: async (provider) => ({ reasoning: { efforts: efforts[provider].map((id) => ({ id })) } }),
      async *stream({ provider }) { served.push(provider); yield { type: 'finish', reason: { kind: 'stop' } } },
    },
  })
  await wait(10)
  const ask = async (effort, last) => {
    served.length = 0
    let end
    const messages = last ? [{ role: 'assistant', content: [], source: { provider: 'hookah-fast', model: 'maker/m', replayState: { response: { kind: 'hookah-lane', provider: last, model: 'm', lane: 'hookah-fast' } } } }] : []
    for await (const chunk of b.events['llm/stream']({ provider: 'hookah-fast', model: 'maker/m', reasoningEffort: effort, messages })) end = chunk
    return served[0] ?? end.reason.failure.message
  }
  const key = (provider) => JSON.stringify([provider, 'm', null]), levels = async () => (await adapter.resolveModel('hookah-fast', 'maker/m')).reasoning.efforts.map(({ id }) => id)
  assert.deepEqual([await ask('off'), await ask('high'), await ask('off', 'two')], ['one', 'two', 'two'])
  assert.match(await ask('max'), /No seller of .* has the level max/)
  await b.call('seller', { key: key('two'), used: false })
  assert.equal(changed, 2, 'dsh hears that the lanes have models, and that one seller went')
  assert.match(await ask('high'), /has the level high/, 'switched off, and the third has no price')
  assert.equal(await ask('off', 'two'), 'one', 'its seller is switched off')
  assert.deepEqual(await levels(), ['off'], 'only what somebody in use takes')
  await b.call('price', { provider: 'three', model: 'm', miss: 1, hit: 0, output: 1 })
  assert.equal(await ask('high'), 'three', 'once the owner types its price')

  // A slow look at dsh that began before does not bring back what was switched off meanwhile.
  let go
  slow = new Promise((done) => { go = done })
  const earlier = b.call('models')
  await wait(5)
  slow = undefined
  await b.call('seller', { key: key('one'), used: false })
  go()
  await earlier
  assert.match(await ask('off'), /has the level off/)
  await b.call('seller', { key: key('three'), used: false })
  assert.deepEqual(await adapter.listModels('hookah-fast'), [], 'a model nobody in use sells is not listed')
  assert.match(await ask('off'), /Nobody in use sells maker\/m/)
  b.stop()
})

test('at the start of dsh a provider without its key yet names no models: it is asked again, and a call waits for it (0177 row 1)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hui-'))
  writeFileSync(join(root, 'store.json'), JSON.stringify({ own: [{ provider: 'one', model: 'm', miss: 1, hit: 0, output: 1 }], same: { 'one/m': 'maker/m' } }))
  const born = Date.now()
  const b = bench({
    root, modelController: { catalog: async () => ({ groups: Date.now() - born < 200 ? [] : [{ id: 'one', name: 'one', models: [{ id: 'm', name: 'M' }] }], failures: [] }) },
    llm: { listProviders: () => [{ id: 'one' }, { id: 'hookah-usual' }], registerAdapter: () => Object.assign(() => {}, { replace() {} }), resolveModelInfo: async () => ({}), async *stream() { yield { type: 'finish', reason: { kind: 'stop' } } } }
  })
  const chunks = []
  for await (const chunk of b.events['llm/stream']({ provider: 'hookah-usual', model: 'maker/m', messages: [], sessionId: 's' })) chunks.push(chunk)
  assert.equal(chunks.at(-1).reason.kind, 'stop')
  b.stop()
})

test('a title and a summary go to the next seller when one fails; a limit that leaves sellers out is told to dsh at once (0177 rows 7, 9)', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hui-')), own = (provider, miss) => ({ provider, model: 'm', miss, hit: 0, output: miss }), called = []
  writeFileSync(join(root, 'store.json'), JSON.stringify({ own: [own('one', 1), own('two', 1)], same: { 'one/m': 'maker/m', 'two/m': 'maker/m' } }))
  let broken = ['one'], told = 0
  const b = bench({
    root, modelController: { catalog: async () => ({ groups: ['one', 'two'].map((id) => ({ id, name: id, models: [{ id: 'm', name: 'M' }] })), failures: [] }) },
    llm: {
      listProviders: () => [], registerAdapter: () => Object.assign(() => {}, { replace() { told++ } }), resolveModelInfo: async () => ({}),
      async *stream({ provider }) {
        called.push(provider)
        if (broken.includes(provider)) { if (provider === 'two') throw Object.assign(new Error('gone'), { code: 'TRANSPORT' }); yield { type: 'finish', reason: { kind: 'error', failure: { code: 'SERVER', message: 'busy' } } }; return }
        yield { type: 'text-delta', text: provider }; yield { type: 'finish', reason: { kind: 'stop' } }
      },
    },
  })
  await wait(20)
  const run = async (purpose) => { called.length = 0; const chunks = []; for await (const chunk of b.events['llm/stream']({ provider: 'hookah-usual', model: 'maker/m', messages: [], sessionId: 's', ...purpose && { purpose } })) chunks.push(chunk); return [called.join(), chunks.length, chunks.at(-1).reason.failure?.code ?? chunks[0].text] }
  assert.deepEqual(await run('session-title'), ['one,two', 2, 'two'])
  assert.deepEqual(await run('session-title'), ['two', 2, 'two'], 'the one that failed rests')
  broken = ['one', 'two']
  assert.deepEqual(await run('compaction'), ['two,one', 1, 'SERVER'], 'nobody is left: what the last one said')
  broken = ['two']
  assert.equal((await run())[1], 1 + Number(called[0] === 'one'), 'a call of the session itself is left to dsh and the hook')
  const before = told
  await b.call('limits', { keeps: true })
  assert.ok(told > before, 'nobody promises, so dsh lists the models anew')
  b.stop()
})

test('formats: published ones at once, others when asked, an address by hand; the key goes to these alone (0180)', async () => {
  const OPUS = 'claude-opus-5-6', models = [{ id: OPUS, name: 'Opus' }, { id: 'gpt-6' }, { id: 'glm' }], routes = new Map(), sent = []
  const profiles = { tells: { baseURL: 'https://tells.example', api: 'anthropic-messages', apiKeyEnv: 'TELLS', models }, mute: { baseURL: 'https://mute.example/v1', api: 'openai-completions', apiKeyEnv: 'MUTE', models }, known: { baseURL: 'https://known.example/v1', api: 'openai-completions', models } }
  let claude = false
  let published = 200, during
  const ask = (host) => async (url, init = {}) => {
    if (init.method !== 'POST') { sent.push([url, init.headers]); return host === 'tells' ? published !== 200 ? new Response('', { status: published }) : Response.json({ data: models.map(({ id }) => ({ model_name: id, supported_endpoint_types: ['openai', 'anthropic'] })) }) : new Response('', { status: 404 }) }
    sent.push([url, init.headers['x-api-key'] ?? init.headers.authorization, JSON.parse(init.body).model])
    await during?.()
    if (claude === 'busy') return new Response('{}', { status: 529 })
    return url.endsWith('/messages') ? claude ? new Response('data: {"type":"message_start"}\n\n') : new Response('{}', { status: 404 }) : new Response('data: {"choices":[]}\n\n')
  }
  const b = bench({
    web: { 'tells.example': ask('tells'), 'mute.example': ask('mute'), 'two.example': ask('two') },
    llm: { listConfigurableProviders: () => Object.keys(profiles).map((provider) => ({ provider, settingsNs: 'llm-pi-ai', settingsPath: ['providers', provider], declared: provider !== 'known' })), listProviders: () => [] },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: profiles } }] },
    piAiProviders: { register: (id, profile) => { routes.set(id, profile); return Object.assign(() => routes.delete(id), { replace: (next) => routes.set(id, next) }) } },
    modelController: { catalog: async () => ({ groups: Object.keys(profiles).map((id) => ({ id, name: id, models })), failures: [] }) },
  })
  b.secrets.TELLS = 'k-tells'
  b.secrets.MUTE = 'k-mute'
  const places = (answer, id) => line(answer, id).formats?.places.map(({ id, api, baseURL, models }) => [id, api.split('-')[0], baseURL, models.map((one) => one.name).join()])
  await b.call('state')
  await wait(20)
  const state = await b.call('state')
  assert.deepEqual(places(state, 'tells'), [['', 'anthropic', 'https://tells.example', 'Opus'], ['other', 'openai', 'https://tells.example/v1', 'gpt-6,glm']])
  assert.deepEqual(places(state, 'mute'), [['', 'openai', 'https://mute.example/v1', 'Opus,gpt-6,glm']])
  assert.equal(line(state, 'known').formats, undefined, 'one dsh knows by itself')
  assert.deepEqual([...routes].map(([id, { api, models }]) => [id, api, models.length]), [['hookah-format:tells:level', 'anthropic-messages', 1], ['hookah-format:tells:other', 'openai-completions', 2]])
  assert.deepEqual(sent.sort(), [['https://mute.example/api/pricing', undefined], ['https://tells.example/api/pricing', undefined]], 'once a day, without a key')

  // The one that tells nothing is asked: first it has no other format, then it has.
  sent.length = 0
  assert.match(line(await b.call('look', { provider: 'mute' }), 'mute').formats.tried.why, /not served in Claude's format/)
  claude = true
  const found = await b.call('look', { provider: 'mute' })
  assert.deepEqual([places(found, 'mute')[1], line(found, 'mute').formats.tried], [['other', 'anthropic', 'https://mute.example', 'Opus'], undefined])
  assert.deepEqual(sent.filter(([, , model]) => model), Array(2).fill(['https://mute.example/v1/messages', 'k-mute', OPUS]))
  assert.equal((await b.call('keeps', { provider: 'mute', on: true }))[1].providers.length, 3)
  assert.equal(routes.get('hookah-format:mute:other').cacheRetention, 'long')
  assert.deepEqual(await b.call('ping', { provider: 'mute', place: 'other' }), [200, {}])
  // A busy server does not take away what was found, and what is done while it is asked counts.
  claude = 'busy'
  assert.match((await b.call('look', { provider: 'mute' }))[1].error, /busy/)
  claude = true
  assert.equal(places(await b.call('state'), 'mute').length, 2)
  during = async () => { during = undefined; await b.call('keeps', { provider: 'mute', on: false }) }
  assert.equal(line(await b.call('look', { provider: 'mute' }), 'mute').formats.keeps, false)
  // The key that comes with another address does not go to the one before.
  const before = profiles.mute
  during = async () => { during = undefined; profiles.mute = { ...before, baseURL: 'https://else.example/v1' } }
  assert.match((await b.call('look', { provider: 'mute' }))[1].error, /changed meanwhile/)
  profiles.mute = before
  assert.match((await b.call('keeps', { provider: 'tells', on: true }))[1].error, /own settings/)
  // What is published counts on while the provider is silent.
  published = 503
  assert.equal(places(await b.call('look', { provider: 'tells' }), 'tells').length, 2)
  // The same models at another address: one that is added later goes there too.
  const there = await b.call('address', { provider: 'mute', place: 'other', baseURL: 'https://two.example/v1', models: [OPUS] })
  assert.deepEqual(places(there, 'mute')[1], ['other', 'anthropic', 'https://two.example', 'Opus'])
  profiles.mute = { ...before, models: [...models, { id: 'claude-new', name: 'New' }] }
  assert.deepEqual(places(await b.call('state'), 'mute')[1][3], 'Opus,New')
  profiles.mute = before
  await b.call('address', { provider: 'mute', place: 'other', baseURL: 'https://mute.example', models: [OPUS] })

  // An address by hand takes its models over, and gives them back.
  sent.length = 0
  const typed = await b.call('address', { provider: 'mute', baseURL: ' https://two.example/ ', models: ['glm', 'gone'] })
  assert.deepEqual(places(typed, 'mute').slice(1), [['a1', 'openai', 'https://two.example', 'glm'], ['other', 'anthropic', 'https://mute.example', 'Opus']])
  assert.deepEqual(sent, [['https://two.example/chat/completions', 'Bearer k-mute', 'glm']])
  const moved = await b.call('address', { provider: 'mute', place: 'other', baseURL: 'https://two.example', models: [OPUS, 'glm'] })
  assert.deepEqual(places(moved, 'mute'), [['', 'openai', 'https://mute.example/v1', 'gpt-6'], ['a2', 'anthropic', 'https://two.example', 'Opus,glm']])
  for (const [body, says] of [[{ baseURL: 'two.example', models: ['glm'] }, /starts with https/], [{ baseURL: 'https://u:p@two.example', models: ['glm'] }, /starts with https/], [{ baseURL: 'http://two.example', models: ['glm'] }, /starts with https/], [{ baseURL: 'https://two.example', models: ['gone'] }, /at least one/], [{ baseURL: 'https://offline.example', models: ['glm'] }, /did not answer/], [{ provider: 'known' }, /no address of its own/]]) assert.match((await b.call('address', { provider: 'mute', ...body }))[1].error, says)
  assert.deepEqual(places(await b.call('unplace', { provider: 'mute', place: 'a2' }), 'mute'), [['', 'openai', 'https://mute.example/v1', 'Opus,gpt-6,glm']], 'what the owner removed does not come back by itself')
  assert.equal(places(await b.call('look', { provider: 'mute' }), 'mute').length, 2, 'but when it is asked for')

  // Another address in dsh's settings: nothing that was said for the old one counts.
  await b.call('address', { provider: 'mute', baseURL: 'https://two.example', models: ['glm'] })
  profiles.mute = { ...profiles.mute, baseURL: 'https://else.example/v1' }
  b.events['settings/document-updated']('llm-pi-ai')
  assert.deepEqual([...routes.keys()].filter((id) => id.includes('mute')), [])
  // Removed and added anew: nothing is left of it either.
  const again = { ...before }
  profiles.mute = before
  await b.call('address', { provider: 'mute', baseURL: 'https://two.example', models: ['glm'] })
  delete profiles.mute
  b.events['settings/document-updated']('llm-pi-ai')
  profiles.mute = again
  assert.equal(places(await b.call('state'), 'mute').length, 1)
  assert.ok(!JSON.stringify([await b.call('state'), b.warnings]).includes('k-mute'))
  b.stop()
})

test('formats: what the owner said stands, whatever is asked or silent meanwhile (0180, second review)', async () => {
  const OPUS = 'claude-opus-5-6', gw = (host, ids, more) => ({ baseURL: `https://${host}.example/v1`, api: 'openai-completions', apiKeyEnv: 'K', models: ids.map((id) => ({ id })), ...more })
  const profiles = { g: gw('g', [OPUS, 'gpt-6']), own: gw('own', [OPUS, 'gpt-6']), c: gw('c', [OPUS], { baseURL: 'https://c.example', api: 'anthropic-messages' }), known: gw('known', [OPUS]) }, routes = new Map(), sent = []
  const both = (formats) => Response.json({ data: [OPUS, 'gpt-6'].map((model_name) => ({ model_name, supported_endpoint_types: formats })) })
  let during, prices = () => new Response('', { status: 404 })
  const web = async (url, init = {}) => {
    if (init.method !== 'POST') return url.includes('own.example') ? both(['openai']) : prices(url)
    sent.push([url, init.headers['x-api-key'] ?? init.headers.authorization])
    await during?.()
    return new Response(url.endsWith('/messages') ? 'data: {"type":"message_start"}\n\n' : 'data: {"choices":[]}\n\n')
  }
  const b = bench({
    web: { '.example': web },
    llm: { listConfigurableProviders: () => Object.keys(profiles).map((provider) => ({ provider, settingsNs: 'llm-pi-ai', settingsPath: ['providers', provider], declared: provider !== 'known' })), listProviders: () => [] },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: profiles } }] },
    piAiProviders: { register: (id, profile) => { routes.set(id, profile); return Object.assign(() => routes.delete(id), { replace: (next) => routes.set(id, next) }) } },
    modelController: { catalog: async () => ({ groups: Object.entries(profiles).map(([id, { models }]) => ({ id, name: id, models: models.map(({ id }) => ({ id, name: id })) })), failures: [] }) },
  })
  b.secrets.K = 'k-one'
  await b.call('state'); await wait(20)
  const of = async (id, answer = b.call('state')) => line(await answer, id).formats, at = ({ places }) => places.map(({ id, baseURL }) => [id, baseURL])
  // What dsh knows of the models of its own providers goes by their id, which a route of ours has not.
  assert.equal(await of('known'), undefined)
  assert.deepEqual([...routes.keys()].filter((id) => id.includes('known')), [])
  // Its models differ in the level alone, so they stand in the one row, and that is what a check asks.
  assert.deepEqual([(await of('c')).places.length, await b.call('ping', { provider: 'c', place: '' })], [1, [200, {}]])
  // A provider that says it has one format is not one that says nothing.
  assert.match((await of('own')).tried.why, /By its own list .* not served in Claude's format/)
  // Removed: that is what the page says then, and not that nobody asked.
  await b.call('look', { provider: 'g' })
  const gone = await of('g', b.call('unplace', { provider: 'g', place: 'other' }))
  assert.deepEqual([gone.places.length, gone.looks, gone.off, gone.tried], [1, true, true, undefined])
  await b.call('look', { provider: 'g' })
  // An address that is typed, or a removal, while it is asked again counts more than the answer.
  const typed = { provider: 'g', place: 'other', baseURL: 'https://two.example', models: [OPUS] }
  during = async () => { during = undefined; await b.call('address', typed) }
  assert.deepEqual(at(await of('g', b.call('look', { provider: 'g' }))), [['', 'https://g.example/v1'], ['other', 'https://two.example']])
  during = async () => { during = undefined; await b.call('unplace', { provider: 'g', place: 'other' }) }
  assert.equal((await of('g', b.call('look', { provider: 'g' }))).off, true)
  // The address the owner gave the format stays, also where the provider publishes its formats for the usual one.
  await b.call('address', { ...typed, place: undefined }); await b.call('unplace', { provider: 'g', place: 'a1' })
  await b.call('look', { provider: 'g' }); await b.call('address', typed)
  prices = () => both(['openai', 'anthropic'])
  assert.deepEqual(at(await of('g', b.call('look', { provider: 'g' })))[1], ['other', 'https://two.example'])
  // A Claude model that comes after "no model would gain" is not said to be refused.
  prices = () => new Response('', { status: 404 })
  profiles.late = gw('late', ['gpt-6'])
  b.events['settings/document-updated']('llm-pi-ai')
  await b.call('state'); await b.call('look', { provider: 'late' })
  profiles.late = gw('late', ['gpt-6', OPUS])
  const late = await of('late')
  assert.deepEqual([late.looks, late.tried], [true, undefined])
  // A price page that is out of order does not keep a provider from being added.
  prices = () => new Response('', { status: 500 })
  assert.equal((await b.call('found', { provider: 'n', baseURL: 'https://n.example/v1', api: 'openai-completions', models: [{ id: OPUS }] }))[0], 200)
  // The key of one address never goes to the next one, in a check of a model too.
  sent.length = 0
  Object.defineProperty(b.secrets, 'K', { get() { profiles.g = gw('moved', [OPUS, 'gpt-6']); return 'k-one' } })
  assert.match(JSON.stringify((await b.call('check', { provider: 'g', model: 'gpt-7' }))[1]), /changed meanwhile/)
  assert.deepEqual(sent, [])
  b.stop()
})

test('formats: two dsh with one store; one that never had a provider does not take its formats away (0180)', async () => {
  const both = { web: { '.example': async (url, init = {}) => init.method === 'POST' ? new Response('data: {"choices":[]}\n\n') : new Response('', { status: 404 }) } }
  const dsh = (profiles, root) => bench({ ...both, ...root && { root },
    llm: { listConfigurableProviders: () => Object.keys(profiles).map((provider) => ({ provider, settingsNs: 'llm-pi-ai', settingsPath: ['providers', provider], declared: true })), listProviders: () => [] },
    settings: { describe: () => [{ ns: 'llm-pi-ai', value: { providers: profiles } }] }, piAiProviders: { register: () => Object.assign(() => {}, { replace() {} }) },
    modelController: { catalog: async () => ({ groups: Object.keys(profiles).map((id) => ({ id, name: id, models: profiles[id].models })), failures: [] }) } })
  const mine = { g: { baseURL: 'https://g.example/v1', api: 'openai-completions', apiKeyEnv: 'K', models: [{ id: 'glm' }] } }, one = dsh(mine)
  one.secrets.K = 'k'
  const kept = () => Object.keys(JSON.parse(readFileSync(join(one.root, 'store.json'), 'utf8')).formats)
  await one.call('address', { provider: 'g', baseURL: 'https://two.example', models: ['glm'] })
  assert.deepEqual(kept(), ['g'])
  const two = dsh({ h: mine.g }, one.root)
  two.events['settings/document-updated']('llm-pi-ai')
  assert.deepEqual(kept(), ['g'])
  delete mine.g
  one.events['settings/document-updated']('llm-pi-ai')
  assert.deepEqual(kept(), [], 'its own dsh does, when the owner removes it')
  one.stop(); two.stop()
})
