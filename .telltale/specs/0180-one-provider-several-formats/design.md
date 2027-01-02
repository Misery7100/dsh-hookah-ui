# Spec 0180 — One provider, several formats

- **Status:** Complete 2027-01-02 (accepted the same day on the canvas: "1A, but also can we add padding for expanded content?")
- **Scope:** a provider that is set up once asks each of its models in the format that suits the model: Claude models in Anthropic's, the others in OpenAI's. Found out by itself where that is free, by a tiny call where it is not. A second address for a provider that has one per format. Touches `plugins/providers` only. dsh's settings keep the provider, its key and its models as they are.
- **Related:** 0178 (models in one place; this takes the place of its row 28's switch for the thinking level and of the button "Use Claude's format"), 0177 (lanes; its rows hold). Canvas: "One provider, several formats", boards 1A, 2, 3, 4 and the menu.

---

## 1. Summary

Many gateways serve Claude, GPT and DeepSeek with one key. dsh has one format per provider, so either Claude lost its thinking and its cache, or GPT was asked in Claude's format. Hookah now keeps the formats of a provider beside dsh's settings, registers a route of its own for every further format, and hands each call to the route of its model. The owner sees one provider.

## 2. Motivation

The owner, 2027-01-02: "base case is that some providers might serve GPT and Astra (and other models such as deepseek), but we need to match corresponding format for various kinds and don't setup multiple entries per Provider - is it possible? Kinda capture automatically or so (or add ability to input multiple hosts if provider supports it)".

On the owner's dsh one gateway was switched to Claude's format for its Claude model. Its GPT model was then asked in Claude's format too, and the count of its input tokens was 0.

## 3. Current state (verified 2027-01-02, dsh 0.4.0-rc.2)

- `api` and `baseURL` of `dsh-llm-pi-ai` are per provider. A model in `models` has neither.
- `ctx.piAiProviders.register(provider, profile)` adds a route beside those of the settings, served by the same adapter. dsh gives an answer its replay data back only when the same adapter serves the route it came from; the adapter itself compares the provider and the model.
- A trial on a dsh of its own: an `llm/stream` hook that passes a call for a Claude model on to such a route sent it in Claude's format, and the next call carried the signed thinking back. Cached tokens were counted.
- A registered route is in `ctx.llm.listProviders()` and `listConfigurableProviders()`, which every list of models and providers in dsh reads.
- Gateways of the "new-api" kind tell the formats of each model at `/api/pricing`, without a key: `data[].model_name` and `data[].supported_endpoint_types`, with words such as `openai`, `openai-response` and `anthropic`. Of the owner's providers two do.
- `claudeStyle` in `host/efforts.js` asks a Claude model and one other, because the whole provider was switched.

## 4. Goals / Non-goals

**Goals**

- One entry, one key, one balance, one name, whatever format a call goes out in.
- A model added later is asked in the right format without a word from the owner.
- The format of a model can be set by hand, at another address too.

**Non-goals**

- OpenAI's Responses format for GPT at a provider set up with chat completions.
- Gemini's format as a second one.
- A second key for a second address. That is another provider.
- Proof that a seller serves the model it names.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

### 5.1 What is kept

`store.json` gains `formats: { [provider]: { at, found?, off?, keeps?, tried?, own: [{ id, api, baseURL, models }] } }`. `at` is the address in dsh's settings the rest was said for: with another address there the record does not count, so a key never goes to an address that was given for another provider. `found` is the other format a tiny call has shown, `{ api, baseURL }`; `off` says the owner removed it; `tried` is `{ at, why }` of a look that found none. `formats.json` holds what providers publish: `{ [provider]: { at, from, said } }`, `said` being `{ [model]: [api] }` or null.

### 5.2 Which format a model gets

`host/formats.js`, `placesOf(profile, record, said)` gives the places of a provider in this order: entries of the owner, each for the models it names; the other format, for the family it suits and only for models it is not said to lack; the address in dsh's settings, for the rest. The family: a name with "claude" goes to `anthropic-messages`, every other to an OpenAI format. The other format exists only for a provider with an address of its own whose format is one of these two kinds.

Addresses: Anthropic's format is asked at the address without a closing `/v1`, OpenAI's with it.

### 5.3 The thinking level

Claude 4.6 and later take a level, older ones a number of tokens. A route of ours says so for each model. Where the settings themselves are in Anthropic's format and say nothing, or say the level for a model that takes none, these models get a route too, at the same address and not shown as a format. `compat.forceAdaptiveThinking` of a model, or `false` of the provider, is somebody's own word and stays.

### 5.4 The routes

`hookah-format:<provider>:<place>`. Each has the provider's key reference, headers and time limits, and those of its models that it asks. `compat` is taken over only within the same kind of format. They are registered when the settings, the record or what is published changes, and only when a route differs.

`ctx.llm.listProviders` and `listConfigurableProviders` leave them out, by a wrapper that is taken off with the plugin.

The hook in `host/lanes.js` passes a call on once: provider and source of its answers become the route's, the answer comes back as it is. Time and tokens are written down under the provider. A rule for a seller inside a market goes along.

### 5.5 When a format stops

An answer 404 or 405 before anything else came says the address does not serve this. The same call then goes to the address in the settings, and for ten minutes the calls after it too. The page says so at the format. Anything else is for dsh's own retries: a busy server is not a missing format.

### 5.6 Finding out

- Published: read once a day with the other lists, without the key, for every provider with an https address of its own, and only while "Update prices once a day" is on.
- Asked: on adding a provider and on "Look for others" or "Check again". One Claude model in Anthropic's format, or one other in OpenAI's, whichever the settings are not.
- Another address: typed by the owner with its models. One of them is asked for one word there, in the format of its family first. It is kept only if it answers.

### 5.7 The page

Board 1A. What opens under a provider is set in by 16 px on both sides. After Key comes "Formats" with "Check again", a row per format with its models and its address, "Add an address", and the switch for the cache of an hour where a Claude model is asked in Claude's format. The switch for the thinking level and the button "Use Claude's format" go. The menu of a row: change, check, remove.

## 6. Alternatives rejected

- **A second provider in dsh's settings for each format:** shows twice in every menu, and its balance, prices and name would have to be joined everywhere.
- **Writing the format into dsh's settings by family:** dsh has one per provider.
- **Our own adapter:** the routes of dsh's own do the same and keep its thinking, images and limits.

## 7. Phasing

1. **P1, the host:** formats, routes, finding out, the fallback, and the questions and actions of the page.
2. **P2, the page:** board 1A with its dialogs and menu, adding a provider, README and CHANGELOG.

## 8. Risks

- A wrapper on two methods of `ctx.llm` depends on dsh reading its lists through them. A test with dsh's own code holds it.
- Without this plugin all models of a provider are asked in the format of dsh's settings, as before.
