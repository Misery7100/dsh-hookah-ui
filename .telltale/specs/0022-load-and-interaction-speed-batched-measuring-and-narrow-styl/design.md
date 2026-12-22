# Spec 0022 — Load and interaction speed: batched measuring and narrow style invalidation

- **Status:** ✅ Built 2026-12-22 — P1 built, reviewed and compared with 0.2.0 state by state; heavy sessions await the owner's check
- **Scope:** Why a session opens several times slower with the plugin than on
  stock dsh, and the fixes: the plugin's stylesheet, how the build compiles it,
  the layout reads of the chat copy, the exchange lookup of spec 0018, and
  hooks in the workspace, chat, conversation and session-panel copies. No
  change to what anything looks like. No contract changes.
- **Related:** spec 0016 row 3 (kind column), spec 0017 rows 16 and 19 (Think
  rows), spec 0018 (exchanges), spec 0020 row 1, spec 0001 row 3 (LOCKED).

---

## 1. Summary

Opening the test session took 1259 ms with the plugin and 137 ms without; it
now takes about 200 ms. Moving the mouse cost 44 ms of restyling per move, now 8
(stock 8). In a run of 200 turns woken by notices, every streaming update spent
29 ms finding footers, now 0.26.

## 2. Motivation

Owner, 2026-12-22: heavy sessions (coordinators) take long to load, and load
very fast with the plugin off.

## 3. Current state

Measured on the test session (138 transcript seats, 4700 elements), Chromium
158, medians of 3 to 7 runs; "style" is the browser matching rules to elements.

| | stock dsh | 0.2.0 | this spec |
|---|---|---|---|
| open the session, settled | 137 ms | 1259 ms | 204 ms |
| of it, style | 79 ms | 1202 ms | 134 ms |
| style per mouse move | 8 ms | 44 ms | 8 ms |
| style per opened turn | 28 ms | 74 ms | 30 ms |
| style per opened step group | 31 ms | 115 ms | 46 ms |

- **One layout per row.** Each step card measured its kind column and each
  Think row its line in its own layout effect: read, write, read, write. Every
  read after a write restyled the page: about 20 full passes per load.
- **Rules the browser cannot file.** It files a rule under a class, attribute
  or tag of the selector's last part and tests the rest on every element. 76
  of our selectors ended in `:is(a, b)`, `:nth-child()` or `*`.
- **`:has()` on classes.** Two rules looked for a class inside `:has()`; any
  class change anywhere then restyled the page.
- **`:has()` next to an open-ended rule.** A rule like `.x:has(.y) :not(button)`
  makes every `:has()` on the page restyle a whole subtree. dsh has one of its
  own in its settings package, which we do not copy.
- **Exchanges.** Each footer walked its whole exchange on every Chat update:
  the square of the number of turns one message sets off.

## 4. Goals / Non-goals

**Goals**

- Loading and everyday actions close to stock dsh.
- A test that fails when a costly selector comes back.

**Non-goals**

- Changing any look: a comparison of computed styles is the check (§6).
- dsh's own costs in packages the plugin does not copy.

## 5. Design

### 5.1 Measuring

`measureSoon(read)` in the chat copy (`chat/measure-batch.ts`) queues a layout
read; at the end of the task, before paint, all queued reads run, then all
their writes, React state in one `flushSync`. The kind column and the Think
rows use it. A Think row inside a folded group is not read: reading would lay
out what the browser skips; its size observer reads it when the group opens.

### 5.2 Compiling the stylesheet

`css.mjs` rewrites `x :is(a, b)` at the end of a selector as `x :is(a), x
:is(b)`, padding the weaker option so the cascade stays the same, and minifies.

### 5.3 State on attributes

What the stylesheet looked up with `:has()` is written where it is known:

- `html[data-hui-side]` while the sidebar is open (the brand name's mount,
  which dsh draws only then).
- On each conversation, by the watcher of spec 0013: `[data-hui-running]`
  (`group` or `turn`) and `[data-hui-card]` (`question`, `plan`, or `answer`
  for an answered card reopened). Two conversations can stand side by side.
- `[data-hui-part]` on the parts of sidebar rows, `[data-hui-dot]`,
  `[data-hui-wait]`, `[data-hui-menu]` on session rows, `[data-hui-open]` on
  the section header, `[data-hui-browser]` on the session list.
- `[data-hui-live]` on a running group, `[data-hui-line-state]` on the seat of
  a turn line, `[data-hui-chat-scroll]` on the transcript's scroller.
- `[data-hui-dock]` on the conversation while the session panel docks, in
  place of dsh's own `:has()`; a class on the composer's row on the home
  screen.

On a dsh the copies were not built for, sidebar rows and turn work show stock
dsh, as the README says; the page-level attributes still work.

### 5.4 Exchanges

`exchangeOf` reads all exchanges in one pass per Chat snapshot and keeps them
for that snapshot only.

## 6. Tests

- `test/css.test.mjs`: every selector can be filed; no class inside `:has()`,
  at most 12 `:has()` selectors; `css.mjs` keeps specificity.
- Exchange results: the existing cases in `test/turn-work.test.mjs`.
- By hand, 2026-12-22: 95 computed properties of every element and its
  pseudo-elements in 14 states (home, chat, opened turns and groups, scrolled,
  row hover, row menu, usage panel, light, rail, settings, Insights, Plugins,
  700 px), 0.2.0 plus the edited-files fix against this build: no difference in
  visible elements. A live turn with a question for the page-level attributes.

## 7. Out of scope

- The 65 ms or so that remain over stock dsh on load: more matched rules, spread
  over the page.

## 8. Risks

- A `:has()` in another plugin can still widen restyles.
- The benchmark is one session; longer ones were calculated, not opened.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — All of it.** Rows 1-6.
