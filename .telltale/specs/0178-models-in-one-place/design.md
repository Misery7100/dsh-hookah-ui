# Spec 0178 — Models in one place

- **Status:** Accepted 2027-01-01 — the owner on the canvas: "1A 2A 3 ok 4 ok", and yes to lanes that try a seller whose speed is not known.
- **Scope:** everything about a model is done on the tab Models: its prices, its hours, adding and removing it. Providers keeps the accounts. A new layout for the page of a model, a model added by a typed name, a speed that can be measured, and lanes that find out how fast a cheap seller is. Touches `plugins/providers` only. Keys, providers and models stay in dsh's settings. New routes `check`; `trial` makes one call instead of three.
- **Related:** 0177 (models, sellers and lanes; its rows hold), 0158 (Providers: prices and what is left). Canvas: "Models in one place", boards 1A, 2A, 3 and 4.

---

## 1. Summary

The page of a model shows what it is, how it scores, who sells it, what it costs at this hour and until when. A menu with three dots at a seller, and at the model, holds what is done rarely: measure, change the price, hide, remove. A model a provider sells but does not list is added by its name, after one small call has shown that the provider has it. The tab Providers has no models any more, only a way to them.

## 2. Motivation

The owner, 2027-01-01: "Should we get rid of this list in Providers to centralize model onboarding and management inside Models tab? Maybe show off-peak hours and discounts per provider on model page or so? [...] right now models masked on provider level. Also we need some manual approach to onboard models, because e.g. qwen token plan doesn't report deepseek v4.1 flash 1214, however it's available in alibaba UI. The same was for anthropic provider - there no opus 5.6, however I can add it by model name manually."

**A cheap seller without a speed was never used.** Lanes left out every seller whose speed nobody knows while one other had a speed. On the owner's dsh both lanes took a seller at $0.80 for 100M tokens beside one at $0.07 and one inside the plan, and would have gone on doing so: a speed comes only from calls.

## 3. Current state (verified 2027-01-01, dsh 0.4.0-rc.2)

- For a provider dsh knows, `discoverModels` of `dsh-llm-pi-ai` answers with the catalog dsh was built with and does not ask the provider. A model that came out later is never in it.
- `resolveRouteModels` there takes a model its catalog lacks, as long as the provider's models share one API protocol or the settings name one. Otherwise it refuses the settings, in words.
- A list `models` in a provider's settings takes the place of the whole catalog. An empty one means all of it. `modelOverrides` beside a list is refused.
- `client/Providers.jsx` has a table of prices per provider and a button Add models; the price and the hours of a model can be changed only there. Hours are shown in UTC.
- The button that hides a seller stands in the cell of its switch, and only while the row is pointed at, so it is not in line with anything.
- `trial` in `host/index.js` makes three calls in one request. Its result counts only while the seller has fewer than 20 of the owner's own steps.

## 4. Goals / Non-goals

**Goals**

- Nothing about a model is set in Providers.
- A model can be added where no list names it.
- Who sells at which price now, and until when, is readable without knowing UTC.
- A seller that is far cheaper is not left out only because nobody has measured it.

**Non-goals**

- Changing the models of DeepSeek's own providers: dsh fixes them. They can be hidden.
- Checking a model at a provider whose API is neither OpenAI's nor Anthropic's style. dsh's own page still adds one there.
- A curve of speed over time.

## 5. Design

### 5.1 Lanes try a seller whose speed is not known

`openChoice` in `host/choice.js`. When a session is to get a seller, and a seller in use without a known step for this kind of work costs at most half of what the lane would take, the session gets that one. A plan costs nothing, so it qualifies beside any seller that is paid by the token. One session at a time and at most one in an hour tries the same seller; small jobs, which have no session, may always. After three steps its speed counts as a guess. The session then stays when the lane would still have that seller among its own, and chooses anew otherwise. A failure is handled as any other.

### 5.2 What a speed is made of

In this order: three or more measured steps of the last hour; twenty or more of the owner's own; what a market says; measured ones of the last seven days; three or more of the owner's own. All but the second are guesses and carry "≈". `trial` makes one call, and the page asks three times, so that it can say how far it is.

### 5.3 Prices at this hour

`modelsOf` adds `turn: { part, at, then }` to a seller whose price has hours: `part` is what is paid now of the full price, `at` when that changes, `then` the part after it. The full price is the dearer of the two. The row shows the prices of this hour and, under them, "Half price until Mon 03:00" or "Full price until 06:00, then half". Another part is said as "40% off". Times are in the time zone of the browser.

### 5.4 Adding by a name

`POST check { provider, model }` asks the address in dsh's settings, or dsh's own default address of that provider, for one word with that model. It tries the style the settings name, or else OpenAI's and then Anthropic's. It answers `{ has: true, offer }`, `offer` as `found` gives it, or `{ why }`: "It has no model with this name", "The key was refused", "It is busy now. Try again later". The key goes to that address alone.

The page then writes the entry into dsh's settings as it does today. A provider without a list of its own gets one with all models it has now, its `modelOverrides` moved into them, and the new one.

### 5.5 Removing

"Remove from X…" takes a model out of the provider's list, "Remove this model…" out of the lists of all that have one. The last model of a provider cannot be removed, because an empty list would mean all: there the page points to removing the provider. Both ask first.

### 5.6 The page

- Title, description and a menu; two cards, About and Scores; then who sells it, as on board 1A.
- Menu of a seller: Measure speed, Change price and hours…, Hide (or Show), Remove from X…. Menu of the model: Measure all in use, Hide the N that are off, Hide this model, Remove this model….
- Hiding a seller also switches it off.
- Models has a search field and a filter by provider. Show in Providers opens it with that filter.
- On a phone each seller is a block: cost and step under its name, then its prices.

## 6. Tests

Server half: who gets a seller without a speed and when the session leaves it; which speed counts; the turn of a price over a weekend and a holiday; `check` with both styles, a refused key and a busy server, and that the key goes nowhere else. Page: the menu's entries by kind of seller, a name added at a provider with and without a list of its own, removal and its limits, the filter. The layout is looked at in a trial dsh, wide, narrow and light.

## 7. Out of scope

- Which providers a lane may use at all: 0177.
- Reading prices from more markets.

## 8. Risks

- A seller nobody has measured may be very slow. Three steps of one session an hour are the most it costs.
- A router may answer for a name it does not have. Then the model is added and does what that router does; its page lets it be removed.
- Writing a list for a provider freezes its models: what a later dsh brings is not in it. The dialog says so before it is done.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — The server half.** 5.1 to 5.4 without the page; rows 1 to 6.
- **P2 — The page.** 5.3 to 5.6; rows 7 to 13.
