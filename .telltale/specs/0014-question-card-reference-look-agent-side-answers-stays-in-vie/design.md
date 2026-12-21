# Spec 0014 — Question card: reference look, agent-side answers, stays in view

- **Status:** ✅ Built 2026-12-21 — P1 canvas approved (1A blue check, 2A Esc only, 3A agent-side card); P2: a waiting card holds the floor above the composer until the reader scrolls away, and the view follows the answers and the reply; P3: the card in the body size with all text in full, no close button (Esc), a blue check on chosen options, answers in an outlined card on the agent's side. Checked live in Greeting
- **Scope:** The question card on wide screens and the answers it leaves in
  the transcript. The card keeps its place in the transcript (spec 0005 row 1)
  but stays fully above the composer while it waits, and the view follows the
  agent after the last answer; the card loses its × and its fold-away copy,
  takes the body size, and marks a chosen option with a blue check; answered
  batches move from the user's bubble to an outlined card on the agent's
  side, without header labels. Modules touched: the package copies
  `.forks/dsh-client-ui-conversation` (takeover follow) and
  `.forks/dsh-client-ui-user-questions` (card, answer view). Narrow screens
  (below 768 px) are unchanged. No contract changes: answers, skips,
  dismissal and drafts stay dsh's.
- **Related:** spec 0003 (the card), spec 0005 rows 1 and 5 (card in the
  transcript, Recommended in blue), spec 0010 and 0011 (takeover padding,
  "Needs your input" on the jump button); canvas page "0014 · P1 Question
  card"; owner feedback 2026-12-21 with 11 screenshots.

---

## 1. Summary

A waiting question reads like the reference: the question in body size, in
full; every description in full; no ×; a chosen row with a blue check at the
right; Skip in text colour. It stays above the composer until the reader
scrolls away. Answers show on the agent's side as question (grey) and answer
(text colour) pairs in a quiet outlined card.

## 2. Motivation

Owner, 2026-12-21: the card "doesn't stay and flows down the input area so
'needs your input' appears" (screenshots 1, 2, 6, 7: after answering question
2 the view moved up about 125 px and the card's footer went under the
composer); "after answer it doesn't scroll down automatically" (3); options
and the question "should be always fully visible, no need for expand /
collapse" (4, 5); the reference uses the body size and has no × (8), marks
the chosen option with a blue check (9); answers should show only question
and answer (10) and not look like a message the user typed (11).

## 3. Current state

- The card renders in the transcript on wide screens: `ConversationContent.tsx`
  puts `<div className={css.huiTakeover} data-hui-takeover>` after the chat
  column inside the scroller. A `ResizeObserver` on it scrolls to the floor
  only when the wrapper grew and the reader was within 48 px of the floor.
- `dsh-client-ui-chat`'s viewport keeps its own follow state
  (`use-scroll-follow.ts::ScrollFollow`) and writes `scrollTop` itself, e.g.
  `use-chat-viewport.ts::keepAboveClosing` when rows close, with a turn
  spacer inside the list, i.e. above the takeover.
- In Greeting at 1600×1000 and 1280×720, with JS clicks, the card stayed at
  the floor through three questions (scroll distance 0, takeover 320 → 444 →
  382 → 0 px). The owner's jump is not yet reproduced.
- `QuestionComposer.tsx` folds a long question (`expandedCopy`,
  `questionTitle`, `titlePreview`, `copyToggle`) and long descriptions behind
  chevrons; the header holds × (`dismissFlow`: `pending.dismiss()`, which
  hides a tool-call card and cancels an unnamed one); a chosen option gets
  `optionSelected`, a solid letter badge.
- `QuestionReplyView.tsx::QuestionReplyBubble` renders answers inside
  `UserMessageBubble`, right-aligned, each item `header`, question, answer
  ("Skipped" when empty), with time and copy below.

## 4. Goals / Non-goals

**Goals**

- The waiting card is never partly under the composer unless the reader
  scrolled it there.
- The card and the answers match the approved canvas in dark and light.

**Non-goals**

- Narrow screens: the card replaces the composer there and touch has no Esc,
  so × and minimize stay.
- Changing what is sent: skips, answers, dismissal and drafts stay dsh's.

## 5. Design

### 5.1 Stay in view (P2)
The conversation copy owns the takeover's scroll while a card waits: it keeps
the card's bottom at the floor until the reader scrolls by hand, and after the
card leaves it lands at the floor so ui-chat follows the reply. P2 begins with
a repro of the owner's jump in Greeting using trusted input (CDP mouse
events), recording the scroll distance at each step; the fix is checked
against that repro.

### 5.2 Card (P3)
Values in rows 3-8. Width stays 480 px.

### 5.3 Answers (P3)
Values in row 9.

## 6. Tests

Unit: none new for the CSS; the follow rule gets a test if it lands as a
pure function. Live, in Greeting only, drafts cleared: the repro before and
after; each card state in dark and light; Esc; an answered batch.

## 7. Out of scope

- The plan-review card: same shell, no options; unchanged.
- Footer wording: dsh's Next and Submit stay (the canvas's "Continue" was a
  stand-in).

## 8. Risks

- Holding the floor fights ui-chat's own writes. Mitigation: the hold yields
  to any reader input and ends when the card leaves.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — canvas.** Approved 2026-12-21: 1A, 2A, 3A.
- **P2 — stay in view.** Repro, then rows 1-2.
- **P3 — card and answers.** Rows 3-9.
