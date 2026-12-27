# Spec 0158 — Providers: what is left and what it costs

- **Status:** 🚧 Accepted 2026-12-27 (the owner on the sketch: "1A, 2B, 3A; 4 - ok"; before: "Let's build it now, before 0.7.0").
- **Scope:** a third plugin with a switch, `plugins/providers`; the price list moves there from the settings of Projects, whose costs keep working without it. No change to how threads are run.
- **Related:** 0051 (plugins and their settings page), 0106 (usage and cost), 0119 (budgets), 0125 (cheap start).

---

## 1. Summary

A page Providers in Settings, Hookah Harness: one line per provider with what is left there, which opens to its models and their prices. List prices come from models.dev once a day; the owner's own price wins. The model menu of a chat says what is left beside each provider's name. Projects counts with the same prices.

## 2. Motivation

What is left at a provider is only to be seen in that provider's console, and prices are typed by hand, once per model, and go stale. The owner, 2026-12-27: "I do think we need it to see actual balance / quota remain - otherwise it's simpler to go to the alibaba console and check from there"; "We can use average or canonical prices for corresponding models if provider is subscription based".

## 3. Current state (verified 2026-12-27)

- Projects keeps `defaults.prices` in its store and prices whole ledgers at each read (`pricedCost`), so an edited price also changes past costs (0106 row 8). A change of hours reads every log again (0106 row 11).
- dsh's `deepseekAccount.getBalance({ version, locale, timezoneOffsetSeconds })` answers `{ status: 'ready', value, bonusWallets }`, `{ status: 'failed' }` or null when signed out. The API-key route `deepseek-official` takes its key from the credential `DEEPSEEK_API_KEY`; `GET https://api.deepseek.com/user/balance` answers `is_available` and `balance_infos[]`.
- dsh's model menu marks each provider's group (`data-menu-group`, `data-menu-group-heading`) and each model (`data-provider-id`).
- models.dev lists 330 providers with USD prices per million tokens. The token plans of Alibaba are listed at 0. `canonical_model_id` names a model's maker.
- Qwen Cloud documents no way to ask for a token plan's quota. Its own console page asks an internal address with the reader's cookies. Never tried with a real account here.

## 4. Goals / Non-goals

- **Goals:** what is left at DeepSeek and Qwen Cloud; prices that keep themselves up to date; one place for prices; Projects right with Providers on, off or switched in between.
- **Non-goals:** other providers' balances until someone needs one; currency conversion; context tiers, audio and other surcharges of a price; choosing or blocking a model by what is left; holidays in the hours.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

### 5.1 Server half, `plugins/providers/host`

| File | What it does |
|---|---|
| `prices.js` | the price rule and the check of a typed price; no input or output of its own |
| `list.js` | reads models.dev, keeps the part we use in `list.json` |
| `left.js` | what is left at DeepSeek |
| `qwen.js` | takes the sign-in out of a copied request; asks Qwen Cloud |
| `index.js` | the store, the service `hookahProviders`, the timer, the routes |

Routes: `GET /hookah/providers/state`, and by POST `/settings`, `/price`, `/refresh`, `/connect`, `/disconnect`. All are for the owner of dsh only.

### 5.2 The service

`hookahProviders`: `prices()` gives the price in force of every model dsh lists, `{ provider, model, miss, hit, output, hours, peakFactor }`; `watch(listener)` calls back when it changes; `adopt(prices)` takes an earlier list as the owner's own.

### 5.3 Projects

`store.data.prices` is a history: each entry has `from`, the time it began to count, and the first of a model has none. A call is counted under the entry in force at its time: the ledger's period key is `peak` or `offPeak`, followed by `@<from>` when there is one. So old ledgers stay valid, a new price touches no earlier call, and no log is read again.

### 5.4 The Qwen connector

The owner copies one request of the console page as cURL. Only the cookies named in row 11 are kept. A reading is `GET https://home.qwencloud.com/tool/user/info.json` for a token, then one `POST` to `https://cs-data.qwencloud.com/data/api.json`. A sign-in page, 401, 403 or `ConsoleNeedLogin` means signed out: the row says so and nothing is asked again until the owner connects anew. An answer of an unknown shape is an error, never a guess.

## 6. Rejected

- *A number beside the model's name in the input field* (sketch 2A): the owner chose the menu only.
- *A bookmark that sends the quota* (sketch 3B): a click each time.
- *Writing into dsh's label slot for model names*: it holds one plugin's label and would drop dsh's badges. A style rule on the group's heading needs neither.
- *Counting local tokens down from a quota*: Qwen's deductions depend on the request.
- *Costs as a sum at the time of the call*: a model without a price would stay without cost for good.

## 7. Phasing

- **P1** the server half, its tests, and the handover of prices from Projects.
- **P2** the page, the dialogs, the model menu, texts for readers of the package.

The Qwen connector is confirmed only when the owner connects their account.
