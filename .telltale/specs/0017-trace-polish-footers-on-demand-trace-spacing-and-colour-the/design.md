# Spec 0017 — Trace polish: footers on demand, trace spacing and colour, the trace table, work where it happened

- **Status:** 🚧 Built 2026-12-21, awaiting the owner's check — P1 canvas approved (1D footers unfold from a ···, 2A 16 px around trace lines, 3A counts always in colour, 4A work stays where it happened, T1 B lines only around an opened step, T2 A content at the detail column, T3 A blocks filled with no outline, T4 A long output as today); P2 and P3 built and reviewed.
- **Scope:** Owner feedback of 2026-12-21 on spec 0016, wide screens
  (768 px and wider) unless a row says otherwise: how an earlier turn's
  footer appears, the room around trace lines, the colour of edit counts and
  file paths in traces, how the step card (the trace table) separates and
  lays out its steps and what they open, and which work a folded turn's line
  folds when the turn kept a reply in the middle. Modules touched:
  `src/client/styles.css` and the `dsh-client-ui-chat` package copy
  (`.forks/dsh-client-ui-chat`, built into
  `patches/dsh-client-ui-chat.patch`). Not touched: what each tool renders
  inside its block, the review panel, the Work details modes, dsh's
  "Replies After Collapse" setting itself, touch screens' footers. No new
  package copy, no contract changes.
- **Related:** spec 0015 (row 5 dividers, row 10 footers), spec 0016 (row 6
  nesting, row 7 floating footers, row 8 rhythm, row 3 kind column, row 4
  fades), spec 0001 rows 2, 3, 6 (LOCKED); canvas page "0017 · P1 Trace
  polish" (rounds 1 and 2, the nine-situation table boards); owner feedback
  2026-12-21 with four screenshots.

---

## 1. Summary

An earlier turn's footer no longer pops over its reply on every hover: a
quiet ··· waits in the margin beside the reply's last line, and pointing at
it unfolds the usual bar (buttons, usage, elapsed time). Trace lines get
16 px of room on both sides. Edit counts are green and red wherever they
show, and paths lose their dotted underline until hovered. The step card
draws a line only around an opened step, starts what a step opens at the
detail column, and fills its blocks without outlines. A turn that kept a
reply in the middle shows the later work where it happened, as its own
group line.

## 2. Motivation

- Spec 0016 row 7's floating bar shows on any hover of the last reply and
  covers the end of its text (owner screenshot 1).
- Trace lines and paragraphs share 12 px, so turns run together (screenshot
  2).
- Inside a card, "+2 −0" is grey until the row is hovered, while the Edited
  line keeps its colour: dsh colours counts only on an expanded or hovered
  row (`dsh-client-ui-tool` `ToolRow.module.css` `.row[aria-expanded='true'] .diffAdded`,
  `.row:hover .diffAdded`), and spec 0015 greys the detail (screenshot 3).
- With "Replies After Collapse" on All replies (dsh's default), a reply in
  the middle of a turn stays out when the turn folds, but the work after it
  folds under the turn's top line, so opening the line opens things below
  that reply (screenshots 3 and 4).
- The card draws a divider above every step and outlines every block inside
  an opened step, so lines and boxes stack up (owner: "where we need
  horizontal lines as separators, where we don't").

## 3. Current state

- Floating footer: `src/client/styles.css`, block "Spec 0016 row 7", inside
  `@media (min-width: 768px) and (hover: hover)`; the bar is the tail's
  `[data-clock]` row, positioned over the reply's last line.
- Rhythm: the block "Spec 0016 rows 6-8 and 10" gives 12 px after a turn
  line, 24 px around the owner's messages, 12 px between agent turns.
- Card rows: spec 0015 block "Row 5" gives each member seat
  (`[data-step-process-content] > [data-chat-flow-kind]:has([data-disclosure-row])`)
  `padding: 6px 16px; border-top: 1px solid var(--dsw-alias-border-l1)`.
- What a step opens is the next sibling of its `[data-disclosure-header]`:
  `[class*="_bodyWrap"]` for tools, `ReasoningRow_thinkBody` for Think,
  `[data-context-injection-body]` for context. Blocks inside:
  `[data-terminal]`, `[data-search]`, `[data-diff]`, `[data-inspect]` and
  the context body, each `background: rgb(31,31,31)` (dark),
  `border: 1px`, radius 10 px (measured live, turn 88 of Greeting).
- The chat frame (`ChatView.module.css .frame`) is an inline-size
  container, so `100cqw` inside a seat is the frame's width.
- Fold membership: `ChatNodeSeat.tsx` `processMember` (a seat anchored from
  `processSpec.processStartSeq` to the answer, minus kept replies
  `replyRow`); `ChatGroupSeat.tsx` `outerHidden`.

## 4. Goals / Non-goals

**Goals**

- Footers of earlier turns never cover text unless reached for.
- Trace lines read as separators between paragraphs; turns read as blocks.
- One rule for count colour and for path links across the card and the
  Edited line.
- The card's lines mark only where an opened step begins and ends.
- A folded turn's line folds only what comes before its first kept reply.

**Non-goals**

- Changing what a tool renders inside its block (terminal header, search
  list, diff): only the block's outline and where it starts.
- "Show all" for long output (T4 C): it needs another package copy.
- Changing dsh's "Replies After Collapse" setting or its default.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

### 5.1 Footers of earlier turns (rows 1–3)

Where spec 0016 row 7 floats a footer, the bar no longer shows on hover of
the reply. Hovering the reply (or the tail, or focus inside it) shows a ···
(24 px button, 14 px icon, secondary colour) in the margin, 12 px outside
the text column, bottom-aligned with the reply's last line. Pointing at the
··· unfolds the bar to its left: the same buttons, usage and elapsed time
as the latest turn's footer, in that order, on the conversation background
with a hairline, radius 10 px and a soft shadow; the ··· stays at the bar's
right end under the pointer. Leaving the bar folds it. The ··· is drawn by
CSS on the tail seat (no package code); the bar is the tail's own
`[data-clock]` row. Where the margin is narrower than 40 px, the ··· sits
at the right end of the last line inside the column instead (a step
computed from `100cqw` of the chat frame against the seat's width).

### 5.2 Room around trace lines (row 4)

Turn lines ("Completed in"), notice lines, top-level group headers and the
Edited line sit 16 px from what comes before and after them (spec 0016
row 8 had 12 px). Paragraphs stay 12 px apart; a group header keeps 8 px to
its own card; the owner's messages keep 24 px around them.

### 5.3 Colour in traces (row 5)

Edit counts are green (`--dsw-alias-state-success-primary`) and red
(`--dsw-alias-state-error-primary`) everywhere they show: closed card rows,
opened rows, the Edited line. Paths in rows (`[class*="_fileLink"]`,
`[class*="_fileTargetLink"]`) show no underline until hovered, then a solid
1 px underline. Hovering a row tints its detail primary, as today.

### 5.4 The trace table (rows 6–9)

- **Lines (T1 B):** no line between two closed steps; a 1 px line
  (`--dsw-alias-border-l1`) above an opened step and above the step after
  it. Closed steps keep 6 px 16 px padding.
- **Where opened content starts (T2 A):** what a step opens starts at the
  detail column: its left padding equals the card's kind column
  (`--hui-kind-width`, at least 72 px), so the kind column stays an empty
  gutter. 12 px under the opened content before the next step's line.
- **Blocks (T3 A):** terminal, search, diff, inspect and context blocks
  inside a card keep their fill and radius and lose their outline.
- **Long output (T4 A):** unchanged: dsh's caps with spec 0016's fades.

### 5.5 Work where it happened (row 10)

With "Replies After Collapse" on All replies, a folded turn's line (the
"Completed in" or notice line) folds only the process seats anchored before
the turn's first kept reply. Seats after that reply are not folded by the
turn line: a step group there shows as its own closed group line in place,
between the replies. With Final answer only, nothing changes. Opening the
turn line opens only what it folds, nested behind spec 0016's rail.

## 6. Tests

- `test/turn-work.test.mjs`: a pure helper for row 10's rule (which seats a
  turn line folds, given the first kept reply's anchor) gets a test.
- Live, in Greeting only, dark and light: the ··· and the unfolded bar
  (positions, order, no cover while only the reply is hovered); spacing
  around trace lines; counts in colour in closed and opened rows; lines
  only around opened steps; opened content at the detail column; blocks
  without outlines; a turn with a middle reply, closed and opened.

## 7. Out of scope

- Touch screens and narrow screens: dsh's footers and layout.
- The review panel and what each tool draws inside its block.

## 8. Risks

- The ··· sits in the margin, which the session panel or a wide dragged
  column can shrink; the fallback puts it inside the column's last line.
- Row 10 changes what a turn line folds in every mode with All replies;
  a turn with many middle replies shows more group lines when folded.

## 9. Alternatives considered

- Actions on the turn's own line (round 1 A): a turn need not have a line.
- A menu behind the ··· (C): every action takes two clicks, and the footer
  differs from the latest turn's.
- A column of icons in the margin (E): needs 40 px and differs from the
  latest footer.
- Lines between every step (T1 A): lines and filled blocks stack up.
- "Final answer only" as hookah's default (4B): hides middle replies.

## 10. Phasing

- **P1 — Canvas** (done, approved 2026-12-21).
- **P2 — Footers, spacing, colour, the trace table**: rows 1–9. About 3 h.
- **P3 — Work where it happened**: row 10, chat copy code and its test,
  live checks with a middle reply. About 2 h.
