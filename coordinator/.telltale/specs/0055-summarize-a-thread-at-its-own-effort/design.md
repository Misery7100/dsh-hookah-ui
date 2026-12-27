# Spec 0055 — Summarize a thread at its own effort

- **Status:** 🚧 In progress — phase 1 built 2026-12-26: a thread's summary request runs at the effort of the thread's last request. Next: a live check on forze after a DSH restart, that the next summary of a thread on effort low is read from the cache.
- **Scope:** the effort of the request that summarizes a thread. It adds one
  listener in `index.js` on DSH's model requests, and tests. No contract
  changes. Not covered: when a thread is summarized (0035), what the summary
  says, sessions that are not threads.
- **Related:** 0035 (compact a thread between rounds); 0010 row 17 (the model a
  session was started on).

---

## 1. Summary

DSH summarizes a thread without saying at which reasoning effort, so the request
runs on the model's default. sensencajo fills in the effort of the thread's own
last request, so that the summary request starts like that request and can read
the history from the provider's cache.

## 2. Motivation

forze, 21 to 26 December 2026: 34 summaries cost $1.63 at day prices and saved
$3.24 of rereading. 21 of them read almost nothing from the cache; all ran on
threads with effort `low` or `max`. The 13 on effort `high` were read from the
cache. Had all been, the 34 would have cost about $0.15.

The link to the effort is likely, not proven: the 13 come from two threads only,
and no session changed its effort between two requests, which would show it alone.

## 3. Current state

- `summarizeWithLlm` in DSH's `dsh-compaction-basic` (0.3.0-rc.2) replays the
  thread's system prompt, tools and messages so that the cache is reused. It
  passes provider, model and `purpose: 'compaction'`, and no `reasoningEffort`.
- DSH's DeepSeek adapter then takes the connection's default, else `high`.
- `ctx.llm.stream(options)` runs the `llm/stream` waterfall before the adapter
  reads `options`. A listener may change that object; the summary request's is
  not frozen.
- `agent.session.requestHeader()` holds the config of the session's last request.

## 4. Goals / Non-goals

**Goals**

- A thread's summary request carries the effort of the thread's last request.

**Non-goals**

- Coordinators: they are rolled over, not summarized.
- Other sessions in DSH: they are not sensencajo's to change.
- A patch to DSH: the hook is enough.

## 5. Design

A listener on `llm/stream`, registered for the whole of DSH and before others,
as DSH's session title plugin does. For a request with `purpose` `compaction`,
no `reasoningEffort` and the session of a thread in the store, it sets
`options.reasoningEffort` from `requestHeader().config`, if provider and model
are the same. It always goes on with `next()`. If anything is missing or throws,
the request goes out as DSH made it.

It covers every summary of a thread: the ones sensencajo starts, DSH's own when
a context is nearly full, and the owner's `/compact`.

## 6. Tests

- The effort is filled in for a thread; not for another purpose, another
  session, another model, an effort already set or a frozen request.
- A session that throws leaves the request alone and the request still goes out.
- Against DSH's own `dsh-llm`, by hand: the adapter receives the changed effort.

Not tested here: that the provider then reads the cache. The next summary of a
forze thread on effort `low` shows it: `cacheReadTokens` in its
`compaction/summary` event should be close to the whole context.

## 7. Out of scope

- Summarizing earlier or later than 150,000 tokens. Reading above 100,000 cost at
  most $1.14 of $8.77 since 25 December.

## 8. Risks

- **A summary written at `low` leaves out more than one written at `high`.**
  Accepted for now: the thread is told to read files again before editing. If
  threads forget more afterwards, drop the listener.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Pass the effort.** Rows 1 to 3.
