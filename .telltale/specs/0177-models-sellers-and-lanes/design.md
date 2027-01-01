# Spec 0177 — Models, sellers and lanes

- **Status:** Accepted 2027-01-01 — the owner on the canvas and its description: every A, then "all good, we can implement". All four phases are done (phase 4, log).
- **Scope:** one page Models in the place of dsh's own, which also takes in our page Providers; every model once with all its sellers; lanes that pick the seller. Touches `plugins/providers`, a copy of `dsh-client-ui-settings-models`, the model menu, and how Projects reads who served a call. Providers, keys and models stay in dsh's settings.
- **Related:** 0158 (Providers: prices and what is left), 0106 (usage and cost), 0172 (dsh 0.4). Outside: dsh's `dsh-llm`, `dsh-llm-pi-ai`, `dsh-llm-retry`; the manuals of AI Exchange and MartLLM. Canvas: "Models, sellers and lanes", boards 1A to 5A.

---

## 1. Summary

The owner chooses a model. Hookah knows who sells it and picks the seller by a lane: Fast or Cheap. A lane is a provider of its own in dsh, so whatever can take a model (a chat, a preset, a project, a subagent) can take a lane. Each answer stores who really sold it. The page shows each model once, with cost and speed for the kind of work that is chosen.

## 2. Motivation

**The same model is sold at prices a hundred times apart.** For a thread's 100M tokens the sellers the owner can reach ask between $0.07 and $5.80, and the quickest is not the dearest. Choosing by hand means one custom provider with its own key for each set of sellers.

**Which seller is cheapest depends on the work.** Over 45 days and about 1,400 sessions, 98 of 100 tokens of a thread were cached and about 1.5 of 100 were new; a small job has nothing cached. A seller with free cached input at $0.20 beats one at $0.35 for threads and costs four times as much for small jobs.

**dsh's own page asks what it could know.** Somebody who adds a provider types the API style, each model's context and its effort levels. Discovery in dsh returns no effort levels.

The owner, 2027-01-01: "can we invade it instead of making our own one? With better onboarding, automatic effort gathering, canonical model naming and so on? Then based on supplied providers and their terms we can generalize lanes to pick across all providers, not only one".

## 3. Current state (verified 2027-01-01, dsh 0.4.0-rc.2)

- `ctx.llm.registerAdapter(routes, adapter)` lets a plugin own provider routes. An adapter may call `ctx.llm.stream()` again for another route; dsh then prepares that inner call as usual.
- Before an adapter is called, dsh takes the stored replay data off every answer whose provider belongs to another adapter (`LlmRuntime.forAdapter`). One adapter serves all custom providers (`llm-pi-ai`); it drops the thinking of an answer that came from another provider or model than the one called.
- dsh fixes provider and model for a whole step, retries included. `agent.model.select()` counts from the next step on, and adds a line about the change for the model to read.
- `dsh-llm-retry` repeats a failed attempt by the policy of the route that was asked. The adapter of that route is asked each time.
- The hook `llm-pi-ai/request-headers` can add headers to a call. It cannot change the body.
- AI Exchange takes the sellers of a call from the header `x-architect-rules` (`candidates.providers.allow`). `prefer` changes nothing in real calls. Its receipts name the seller. MartLLM does not name its seller and takes its choice only in the body.
- `dsh-client-ui-settings-models` registers the page as the settings section `models`. It offers two seats for other plugins, a card below a provider and a footer, both too small for this. It writes through `ctx.remote.settings` and `ctx.remote.credentials`.
- `plugins/providers/host` has the price of each provider's models and what is left there. `plugins/projects/host/common.js::callOf` reads a call's provider and model from the answer's source.

## 4. Goals and non-goals

**Goals**
- A session on a lane sends its seller the same bytes as one that uses the seller directly, so that thinking and cache survive.
- A model is chosen once, and a seller is never chosen whose price is not known.
- A seller that stops does not stop the session while another one of the lane answers.
- Adding a provider asks for a key, and otherwise only for what nobody can know.

**Non-goals**
- Changing sellers in the middle of a session to save money. What was cached would be paid again.
- Comparing how well sellers answer.
- Buying, topping up, or changing limits at a provider.
- Choosing a seller inside MartLLM, which has no header for it. It counts as one seller.

## 5. Design

### 5.1 A lane is a provider

Two routes, `hookah-fast` and `hookah-cheap`, list the models that have at least one seller in use. The id of a model there is its canonical name. A call to one of them:

1. looks up the session's seller, or picks one (5.5);
2. puts the history back into the form the seller's own adapter stored it in: each answer that came through a lane carries its seller's provider, model and replay data, and gets them back;
3. calls `ctx.llm.stream()` for the seller's provider and model;
4. wraps the replay data of the answer with who sold it.

The stored envelope is `{ response: { kind: 'hookah-lane', provider, model, seller?, replay }, blocks }`. `blocks` stays the seller's adapter's own, so dsh can drop an entry together with its block. The session's seller is read from its newest answer and needs no store of its own.

Who served a call is then known from the answer alone: costs, budgets and the page read it there.

### 5.2 Sellers and names

A seller is a provider of dsh, or one seller inside AI Exchange (`provider` and `seller`). For the latter the call carries `x-architect-rules` with that one in `allow`.

Models are joined by `canonical_model_id` of models.dev, then by the id and name the provider gives. Another version, a changed copy or a smaller one is another model. What is unclear stays alone until the owner says which model it is; that answer is stored.

### 5.3 Cost

For 100M tokens in the mix of one kind of work: chats, coordinator, threads, reviews, small jobs. The mix is learned from the owner's sessions of the last 7 days. Below 200 calls of a kind the built-in one counts (new, cached, output, of 100):

| Chats | Coordinator | Threads | Reviews | Small jobs |
|---|---|---|---|---|
| 2.7, 97, 0.3 | 1.8, 97.5, 0.7 | 1.4, 98.1, 0.5 | 2.2, 96.7, 1.1 | 90, 0, 10 |

A seller that reuses less than the others is charged for it: the cached part is multiplied by its own share of reuse, and the rest counts at its full input price.

### 5.4 Speed

The time of a typical step of that kind: the wait for the first token plus the writing of the median answer. Learned from the owner's calls: the last day when it has 20 steps, else the last 7 days. Below 20 steps the market's numbers count, marked ≈; without those the seller has no speed. Nothing is measured by itself. "Try it now" makes one call.

### 5.5 Lanes

- **Fast:** the quickest seller that costs at most 50% of the maker's own price. Where that is not known, the middle one of the known prices counts.
- **Cheap:** the cheapest seller that is at most 3 times slower than the quickest. A plan costs nothing more, so it comes first, while something is left and fewer than 3 sessions use it.

All three numbers can be changed. Left out always: a seller that is switched off, has no known price, lacks the chosen effort, or, with the switch on, does not promise to keep no prompts.

A session picks at its first call and keeps its seller. When dsh's retries at that seller are used up, the next one of the lane takes the same step, then the other lane's, never one above the limit of Fast. The session says so in one line. It does not go back by itself.

### 5.6 The page

As on the canvas: tabs Models, Providers and Lanes; a page per model; one dialog to add a provider. The page replaces dsh's section `models`, and dsh's own comes back with the plugin switched off. Our page Providers goes.

The decision rows are in [decisions.yaml](decisions.yaml).

## 6. Rejected

- **Setting dsh's own model at the start of a session** (`agent.model.select()`). Nothing is passed on, but a seller that stops ends the turn, a preset or a project cannot name a lane, and the choice has to be made before the first call, in every place that starts a session.
- **Rewriting calls in dsh's hook `llm/stream`.** dsh stores the provider it asked, not the one that answered, and then refuses the replay data as not matching.
- **A page of our own beside dsh's.** Two places for keys and models.
- **One number for cost and speed.** Who is cheapest changes with the work (2).

## 7. Phasing

1. **Passing calls on.** The lane adapter with a fixed seller, and the proof: for two turns with thinking and a tool call, the body that reaches the provider is the same with and without the lane, for each of dsh's three ways to call a provider. Then a few real calls with made-up text. If it fails: section 6, first entry.
2. **Sellers.** Names, sellers inside AI Exchange, effort, cost and speed by kind of work, and who served a call, all in the host.
3. **The page.** Models, Providers and the page of a model, and adding a provider.
4. **Lanes.** The choice, the limits, the next seller, the menu and its line in the session, and Projects.
