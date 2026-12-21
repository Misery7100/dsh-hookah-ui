# Spec 0011 — Jump-to-latest button: centred, with running and waiting states

- **Status:** ✅ Built 2026-12-21 — P1 canvas (owner picked running A, waiting B), P2 jump button on wide screens and chip removed
- **Scope:** The round button dsh's chat view shows when you scroll up
  (dsh-client-ui-chat `ChatView.tsx`, `.toBottomSlot` / `.toBottom`): where it
  sits, its icon, and how it shows that a turn is running or that a question
  waits for you. The "Needs your input" chip that spec 0005 put above the
  composer goes, if the button takes over its job. Modules touched:
  `src/client/styles.css` for the button (dsh-client-ui-chat has no package
  copy), and the conversation copy only to drop the chip. No contract changes.
- **Related:** spec 0005 rows 1–2 (the takeover and its chip) and row 8 (the
  working dots); spec 0010 row 7 (the send arrow); owner review 2026-12-21.

---

## 1. Summary

The jump button moves to the middle of the transcript column, away from the
send button under it, and draws the send button's arrow pointing down. While a
turn runs, and while a question card waits below, the button says so; with a
question waiting it replaces the "Needs your input" chip, since both scroll to
the same place.

## 2. Motivation

Owner, 2026-12-21, with four screenshots: the button sits at the column's right
edge, 16px above the send button, so a click aimed at one can land on the
other. Its chevron does not match the composer's arrows. When a question waits
and you have scrolled up, the chip and the button both show and both take you
to the end of the conversation.

## 3. Current state

- dsh-client-ui-chat `ChatView.tsx:317-328` renders the button while the reader
  is not following the end (`!scroll.followingTail`); its click is
  `scroll.returnToBottom`. `ChatView.module.css:446-498`: the slot is sticky,
  16px above the composer seat, `justify-content: flex-end` with a right
  padding that puts the 34px circle at the column's right edge; the icon is
  `IconChevronDownOutlineRegular` at 16px. Live at 1600×1000: x 1133-1167 over
  a column whose middle is x 787.
- The conversation copy's `ConversationContent.tsx` renders the chip
  (`.huiNeedsRow` / `.huiNeeds`, amber) while the takeover holds a card that is
  out of view; its click scrolls the takeover into view.
- The send arrow: `InputBar.tsx` primary button, a 16×16 path (spec 0010 row 7).
- The working dots: `styles.css` `hookah-ui-dots`, a pseudo-element with four
  box-shadow dots (spec 0005 row 8).
- A session waiting on a question is still running: the composer shows stop.

## 4. Goals / Non-goals

**Goals**

- No click meant for send lands on the jump button.
- One control, not two, says "there is something below for you".

**Non-goals**

- Changing when dsh shows the button or where its click goes.
- The narrow-screen layout (under 768px), where the takeover is dsh's overlay.

## 5. Design

### 5.1 Every state

Centred on the transcript column (the slot's `justify-content: center`, no end
padding); the 16px send path, turned 180°, drawn by `::before` as a mask in
`currentColor`; dsh's chevron hidden. Size, fill, elevation and sticky offset
stay dsh's.

### 5.2 P1 — canvas

Page '0011 · P1 Jump button' on the design canvas, live dsh with prototype CSS:
today; every state with the new position and arrow; running options A-C;
waiting options A-C; the picks in the light theme. The owner picks rows 3-4.

## 6. Tests

Live checks at 1600×1000, dark and light: the button's middle on the column's
middle (panel closed and docked), each state rendered. No unit test: CSS only.

## 7. Out of scope

- dsh's own button timing (`followingTail`): unchanged.

## 8. Risks

- `[class*="_toBottomSlot"]` matches a CSS-module class name: a dsh release
  that renames it leaves dsh's button as it is, nothing breaks.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — canvas.** Settles rows 3-4 with the owner.
- **P2 — build.** Rows 1-5, live checks.
