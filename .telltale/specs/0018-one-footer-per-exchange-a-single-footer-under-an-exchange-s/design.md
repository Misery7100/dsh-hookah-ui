# Spec 0018 — One footer per exchange: a single footer under an exchange's last turn

- **Status:** 🚧 Built 2026-12-22, awaiting the owner's check — P1 canvas approved 2026-12-21 (X1 A, X2 A); P2 built and reviewed.
- **Scope:** The footer under the agent's turns (dsh's turn tail: Copy, the actions slot, Branch, Usage, the
  time) in the chat package copy and `src/client/styles.css`. An exchange is the owner's message and every
  turn that follows it until the owner's next message; only its last turn shows a footer, and that footer acts
  on the whole exchange (Copy, Usage) or on its last turn (the actions slot, Branch). Not covered: the owner's
  own message footer, Edited lines (trace lines, spec 0017 row 4), touch and narrow layouts beyond dropping the
  hover footer. Replaces spec 0017 rows 1–3 and 12 (the ··· in the margin). No contract changes outside the
  copy.
- **Related:** spec 0016 (footer order, relative time), spec 0017 rows 1–3 and 12;
  `.forks/dsh-client-ui-chat/src/client/chat/TurnTailNodeView.tsx`, `MessageIconActions.tsx`,
  `TurnUsagePanel.tsx`.

---

## 1. Summary

One footer per exchange. An exchange is the owner's message and every turn the agent runs before the
owner's next message (turns woken by notices included). Only the exchange's last turn with a reply shows a
footer, always visible: Copy takes every reply of the exchange, Usage adds the turns up and lists them, the
time and every other action belong to the last turn. Earlier turns show no footer and nothing on hover.

## 2. Motivation

Spec 0017 hid earlier turns' footers behind a ··· in the margin that unfolds the bar. The owner, 2026-12-21:
"I still don't like this dots appearing then scrolling through the dialogue". In a long exchange (a forze
session: one message, then a dozen turns woken by subagents and background commands) every reply carried its
own hidden footer; the ··· flickered in as the pointer crossed replies.

## 3. Current state

- `chat/TurnTailNodeView.tsx` renders each turn's tail: the `conversation.chat.turnTail` slot (the Edited
  line), then `MessageIconActions` with Copy (`assistantText(closing.blocks)`), the
  `conversation.chat.assistant-actions` slot (Good, Bad, Context), Branch (`forkAt(data.seq)`), Usage
  (`TurnUsagePanel`, detailed mode only) and the time. `data-actions-reveal` is 'always' only for the
  session's last turn when it ends with a reply, else 'hover'.
- `src/client/styles.css` (spec 0017 rows 1-3, 12) floats every 'hover' footer: no room, a ··· in the margin.
- Turns: `snapshot.timeline.turnOrder`, `snapshot.locations.getTurn(n)`; a turn opened by the owner holds a
  `user` node, one woken by a notice a `turn-trigger` node (`conversation-nodes/message.ts`).

## 4. Goals / Non-goals

**Goals**

- No footer UI on earlier turns of an exchange, on hover or otherwise.
- Nothing the old per-turn footers offered is lost except branching from a middle turn (owner X2 A).

**Non-goals**

- The owner's message footer: unchanged.
- Touch and narrow layouts: the same footer; nothing hover-only remains.

## 5. Design

### 5.1 The exchange (`chat/exchange.ts`, new)

`exchangeOf(snapshot, turn)` returns `null` unless `turn` is its exchange's footer turn (rows 1-3), else the
exchange's turn tails in order, each with its notice when one woke the turn. Bounds: back from `turn` to the
nearest turn holding a `user` node; forward to the turn before the next one holding a `user` node. Any open
turn in the bounds: `null` (row 3). Footer turn: the last turn in the bounds whose tail has a closing reply.
`exchangeText(tails)` and `sumUsage(usages)` are pure helpers for rows 4 and 5.

### 5.2 The footer (`chat/TurnTailNodeView.tsx`, `chat/TurnUsagePanel.tsx`)

The tail selects `exchangeOf` through `useChat` with an element-wise identity comparison. `null`: render the
tail slot alone (or nothing). Otherwise `MessageIconActions` as today with the exchange's text, the summed
usage panel (title, then the per-turn list), and `data-actions-reveal='always'`. Locale keys
`message.exchangeUsage.title`, `.turns`, `.turn` in all eight languages.

### 5.3 CSS (`src/client/styles.css`)

Spec 0017's floating-footer block goes (row 7). A tail seat with no content takes no room.

## 6. Tests

`test/turn-work.test.mjs`: `exchangeOf` on a fabricated snapshot (bounds, the footer turn, an open turn,
a closing-less last turn), `exchangeText`, `sumUsage`. Live in the Greeting session.

## 7. Out of scope

- Branching from a middle turn (owner X2 A).

## 8. Risks

- A long session runs `exchangeOf` per turn tail on every snapshot change: each call walks only its own
  exchange's turns plus one `turnOrder.indexOf`. Accepted.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Approved 2026-12-21 (X1 A, X2 A).
- **P2 — Build.** Rows 1-7: `exchange.ts`, the tail, the usage panel, locales, CSS, tests. About 3 h.
