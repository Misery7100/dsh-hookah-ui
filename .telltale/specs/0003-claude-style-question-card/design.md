# Spec 0003 — Claude-style question card

- **Status:** ✅ Built — P1 built 2026-12-20 (canvas approved the same day); waiting for owner feedback
- **Scope:** The card dsh shows when the agent asks the user a question
  (`ask_user_question`, package `@deepseek-ai/dsh-client-ui-user-questions`),
  and the plan-review card the same package renders. Today the card takes the
  composer's place; this spec moves it into the transcript column above a
  composer that stays usable, and restyles it after Claude Code's question
  card. Code: the conversation copy (patches/dsh-client-ui-conversation.patch)
  for where the card sits, and a new package copy of
  dsh-client-ui-user-questions (forks/, build.mjs FORKS, cordis.patch.yml) for
  the card itself. No contract changes: the card keeps dsh's carrier, drafts,
  answer format and locale keys. Below 768 px everything stays stock.
- **Related:** spec 0001 (rows 2, 3, 6: package copies, toggle, naming), spec
  0002, canvas https://claude.ai/artifact/K2onByzgkczCh3t5s7oVef page
  "0003 · Question card", the owner's two screenshots of 2026-12-20 (dsh's card
  and Claude Code's).

---

## 1. Summary

The question card becomes a bordered card in the transcript column, with the
composer still visible and sendable below it and a "Needs your input" chip
between them. Options get letter badges, a description line under the label,
a tinted Recommended tag and a last "Something else" row for free text. The
footer is a pager and a plain Skip; picking a single-select option answers it.

## 2. Motivation

The owner asked for it (2026-12-20): dsh's card replaces the composer, so
nothing else can be typed while a question waits, and it looks unlike the rest
of the reskin (numbered squares, orange Recommended text, Skip and Next
buttons).

## 3. Current state

- `dsh-client-ui-user-questions/src/client/index.ts` registers
  `QuestionComposer` as an entry of the `conversation.composer` chain, selected
  when the session's `pendingInteraction` is a `PendingQuestion`.
- The conversation copy's `skeleton/ConversationContent.tsx` renders that chain
  with `{ fallback: composerBar, overlay: true }`: an elected entry hides the
  composer (wrapped, `display: none`) but keeps it mounted, so its draft
  survives.
- While the question waits the turn is still running, so the composer's send
  is "queue" (or "steer"); a queued message reaches the agent after the answer.
- `QuestionComposer.tsx` (870 lines) renders: header (eyebrow from
  `question.header`, countdown with Take time, held/continued/review status,
  minimize, close), the question with a long-copy toggle, optional Markdown
  detail, options (radio with a number, or checkbox for multi-select; label,
  Recommended badge parsed from a "(Recommended)" suffix, description with an
  expand toggle), the free-text row (pencil) or a block field for optionless
  questions, and a footer (pager "1 / 2", error line, Skip, Next/Submit).
  Choosing a single-select option on a question before the last moves on;
  answers go out together on Submit.

## 4. Goals / Non-goals

**Goals**

- The composer stays visible and sends (queues) while a question waits.
- The card matches the canvas page "0003 · Question card".
- Every stock behaviour stays reachable: countdown, Take time, minimize,
  close, long-copy toggles, multi-select, free text, pager, review mode, plan
  review.

**Non-goals**

- Changing what is sent to the agent or when: answers still go out together.
- Keyboard shortcuts dsh does not have (letters to pick an option).

## 5. Design

The canvas page "0003 · P1 Question card" (boards S3P1Session, S3P1Parts,
S3P1Map) is the visual contract; rows 1–9 state its values.

### 5.1 Placement (row 2)

`ConversationContent.tsx` in the conversation copy keeps rendering the
`conversation.composer` chain with `overlay: true` below 768 px. On wide
screens it renders the chain without a fallback (an elected entry or nothing)
followed by the composer bar, so the card sits above a visible composer. The
width test is the copy's existing wide media query, read in JS with
`matchMedia('(min-width: 768px)')`.

### 5.2 The card copy (rows 1, 3–9)

`QuestionComposer.tsx` and `PlanReviewPanel.tsx` keep their logic. Markup
changes: option badges carry letters, the free-text row gets the next letter
and the "Something else" placeholder on wide screens, the footer hides the
primary button where row 7 says, a single-select choice on the last question
submits, the review card marks the chosen option with a check. Everything
else is CSS in the copy's modules under `@media (min-width: 768px)`. The chip
(row 3) renders after the card inside the same entry.

## 6. Tests

Live checks need a pending question, which needs a model turn: the owner
triggers one; the build is checked against it and against the review card of
an answered question. `npm test` covers the fork list.

## 7. Out of scope

- The question tool's server side and its timeout policy.

## 8. Risks

- A fourth package copy: one more patch to rebase on each dsh update.
- Showing the composer under the card: a message typed by mistake while a
  question waits is queued, not lost.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Question card.** Canvas first; then the card copy and the composer
  change, after the owner approves.
