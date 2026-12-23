# Spec 0037 — Notice lines and toasts: compaction, commands, retries, failures, and where short messages stand

- **Status:** 🚧 Built and reviewed 2026-12-23, awaiting the owner's check. P1 was the owner's direct request; P2 is
  canvas page '0037 · P2 Failures and toasts', approved 2026-12-23 (1A a line with a button, 2A bottom right, 3A like our
  menus).
- **Scope:** Lines in the transcript that speak about the conversation itself, not about the work: a compaction, a slash
  command, a repeated model request, a failed or cut-off turn; and dsh's toasts. Touches the chat copy and
  `src/client/styles.css`. No contract changes: the buttons use dsh's own message and retry calls.
- **Related:** spec 0015 (turn work), spec 0017 (trace lines, their colour and room), spec 0032 (working animations).

---

## 1. Summary

A line about the conversation looks like 'Completed in 41s': the same grey words in the same size, no icon, a chevron
only where there is more to see, 24 px before and after it. While it works it carries the working animation.

## 2. Motivation

The owner, 2026-12-23, with a picture of a `/compact` line: "compact style inconsistent. Would need to check for other
potentially inconsistent trace messages (e.g. "Compacting.." and so on) and align them with our style". Later the same
day: "If necessary (e.g. "turn failed", "output limit reached" etc) do canvas with options. Also check for toasts
(usually they appear on top center, but maybe we should do canonical ones in right bottom?)"

## 3. Current state

Found in a session made for it, dsh 0.3.0-rc.2 with our copies:

- `chat/CompactionItem.tsx`: icon, 'compact', a dot, 'Compacted 1131 history items (~149811 tokens)' in 13 px. dsh's own
  compaction says 'Context compacted' in the same place.
- `chat/CommandStatusRow.tsx`: icon, the bare command name, a dot, its answer in 13 px. A failure's text is cut at the
  line's end and cannot be opened.
- `MessageItem.tsx::ModelRetryItem`: a Wi-Fi icon, and under it the running row, so two lines say that the turn works.
- `MessageItem.tsx::TurnErrorItem`, `TurnMaxTokensItem`: a dot, a bold coloured title, 13 px.
- `TurnTriggerNodeView.tsx`: the receipt of Continue or Retry with an icon in 13 px.
- 'Completed in' has a 14 px chevron 4 px after its words; every other line has 12 px and 8 px.
- dsh's toast (`dsh-client-ui-primitives` `Toast.tsx`) stands at the top in the middle, 40 px down, over the header.

## 4. Goals / Non-goals

**Goals**

- One component draws every such line.
- Words that say what happened, without the command's name where the command is dsh's own business.

**Non-goals**

- The workflow run panel (`dsh-client-ui-workflow-run`): a panel with phases, not a line.
- Toasts that stay while the pointer is on them: their timer is in dsh's primitives, which every package shares.

## 5. Design

### 5.1 The line

`chat/NoticeLine.tsx`: `title`, optional `detail` after ' · ', `tone` (`error`, `warning`) for the title's colour, `live`,
`code`, `children` (opened below, in the card of an opened notice) or `open` (opens elsewhere). A line whose rest opens
below stays one line; every other wraps.

### 5.2 What works now

`running-phase.ts::runningPhase` answers `elsewhere` while the turn's last record is a retry that waits or runs, or a
compaction that runs; `ChatFlow` then draws no running row, and the line itself has `data-chat-running` with the sign.

### 5.3 Room

`styles.css` gives the six kinds of seats (`command`, `compaction`, `manual-compaction`, `model-retry`, `turn-error`,
`turn-max-tokens`) and the seat after them 24 px, except inside a group's card.

### 5.4 What a failed or cut-off turn offers (P2)

`NoticeLine` takes an `action` (`label`, `run`): a small button 10 px under the words, disabled from the press until the
message is on its way, and again usable when sending failed.

- A cut-off turn says 'Output token limit reached · The reply was cut off.' and has 'Continue', which sends the word
  'Continue' as the owner's message. It shows only under the last turn of a session that is open and not running.
- A failed turn has 'Try again' only where dsh itself would try again: when the projection `conversationContinuation`
  names this turn's end. It sends dsh's own retry, an empty message, as the send button does while the field is empty.
- Not in a subagent's conversation. A draft in the field stays as it is.

### 5.5 Toasts (P2)

CSS alone, on `body > [role='alert']`, where dsh's `Toast` stands. From 480 px up: 16 px from the right and the bottom, at
most 360 px wide; a second one stands above the first. Below 480 px: 12 px from both sides, under the header. The look is
the menus': their fill and ring, 13 px type, 12 px corners, the sign 16 px, an action as a small button at the end. It
comes up 8 px and fades as before; its time stays dsh's.

## 6. Tests

`test/running-phase.test.mjs` covers `elsewhere`. `test/notice-line.test.mjs` renders the line in its states. The look is
checked in a browser on a session with every kind, made by a scripted model.

## 7. Out of scope

- The wording of dsh's failures and toasts.

## 8. Risks

- A package that is not copied can draw a line of its own through `conversation.chat.commandview`. Today that is dsh's
  row for old `/team` commands, which gets the type and colour by CSS.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — The grey lines.** Rows 1 to 4.
- **P2 — Failures and toasts.** Rows 9 to 11.
