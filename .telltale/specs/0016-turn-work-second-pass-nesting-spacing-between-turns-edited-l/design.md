# Spec 0016 — Turn work, second pass: nesting, spacing between turns, edited line, kind column, scroll fades

- **Status:** 🚧 Built 2026-12-21, awaiting the owner's check — P1 canvas approved 2026-12-21 (2B edited line, 4A nested behind a line, 5B hidden footers take no room, 6A kind column fits the card, 7B fades); P2 and P3 built and reviewed.
- **Scope:** Owner feedback of 2026-12-21 on spec 0015's turn work, wide
  screens only: what an opened chevron does to the scroll position, the
  actions row under the owner's own messages, the kind column of an opened
  step group, a hint on boxes that scroll, the Edited files card, how an
  opened turn line shows what it holds, and the spacing between turn parts
  and between agent turns. Modules touched: `src/client/styles.css` and the
  `dsh-client-ui-chat` package copy (`.forks/dsh-client-ui-chat`, built into
  `patches/dsh-client-ui-chat.patch`). Not touched: grouping rules, the Work
  details modes, which footer dsh reveals when, narrow screens (below 768
  px), the review panel the Edited line opens. No new package copy, no
  contract changes.
- **Related:** spec 0015 (rows 2, 4, 10, 11, 12, 13: the card, kind column,
  notice line, footers, Edited card, spacing), spec 0001 rows 2, 3, 6
  (LOCKED); canvas page "0016 · P1 Turn work, second pass"; owner feedback
  2026-12-21 with six screenshots (two of the reference).

---

## 1. Summary

Opening anything in the transcript grows downward. Your messages get the
reply footer's order and sizes. An opened group lines its details up on the
card's widest kind. Boxes that scroll fade their edge while more is hidden
there. The Edited card becomes one grey line. What an opened turn line holds
sits behind a thin line. Agent turns that follow each other sit 12 px apart,
with their hidden footers floating on hover instead of keeping their room.

## 2. Motivation

The owner's review of spec 0015, item by item:

1. Opening four nested levels and closing them again moves the main text.
2. The Edited card is the only card-shaped trace; the reference draws it as
   one line ("Edited 2 files +73 ›").
3. Under the owner's own messages the time is still the clock ("19:23"),
   13 px, before a 16 px copy icon; under replies it is "3 min ago", 12 px,
   after 14 px icons.
4. An opened notice line holds the notice text and the turn's work, yet
   "Called 2 tools" shows at the line's own level, like a sibling.
5. Agent turns woken by notices read "raggedly": in Greeting turns 88 and 89
   the gap from the last reply line to the next notice line is 68 px, while
   paragraphs are 12 px apart.
6. "Create subagent" (115 px) overflows the 72 px kind column, so its detail
   starts right of every other row's.
7. Notice texts and outputs scroll inside their box with nothing showing
   more is below.

## 3. Current state

- **Follow on open (1):** while the reader is at the bottom, dsh follows the
  tail: `use-chat-reading.ts` `ChatReading.onResize` calls `followTail()`,
  and a fold batch lands at the tail when `follow.active`
  (`use-chat-viewport.ts`, `tail = this.tailRequested || (follow.active &&
  !reader.pending())`). Growth from an opened chevron keeps the bottom pinned
  and pushes the text above it up. `ChatReading.pauseFollowing()` releases
  follow for explicit navigation. `ChatViewport.onIntent` already sees every
  `pointerdown` and scroll key in the scrollport.
- **Your message's actions (3):** `MessageIconActions.tsx` renders
  `clock="start"` as the clock (`formatMessageClock`) before the buttons;
  spec 0015 P3 changed only `clock="end"` (relative time, full date on hover,
  English gate `message.stepProcess.done.read`).
- **Kind column (6):** `styles.css` gives the kind `min-width: 72px;
  padding-right: 12px` (spec 0015 row 4). Rows are separate flow seats, so no
  shared grid aligns them.
- **Scrolling boxes (7):** the group body (`ChatGroupSeat.module.css .body`,
  `max-height: min(400px, 50vh)`) had dsh's edge fades, removed by spec 0015
  P2 (p2#2) because they faded the card outline. The notice text
  (`TurnTriggerNodeView.module.css .content`, 240 px), command output
  (`CommandStatusRow.module.css .body`, 260 px) and context text
  (`ContextInjectionRow.module.css .body`, 141 px) scroll with no hint.
- **Edited card (2):** `dsh-client-ui-deliverables` `ChangedFiles.tsx`: a
  header button (tile, title, counts, a "Preview" hint) that opens the turn's
  review in the right sidebar, then for several files a list of the first
  three and a "Show N more" toggle. Spec 0015 row 12 styles it as a card.
- **Opened turn line (4):** spec 0015 P3 makes the notice line's chevron open
  the notice text and the turn's work seats; both render at the line's left
  edge. "Completed in" lines on the owner's turns open the same way.
- **Between turns (5):** dsh shows only the latest turn's and the latest
  message's actions; older ones reveal on hover (`opacity: 0`) and keep their
  28 px row. Spec 0015 row 13 adds 24 px before the first seat after a turn
  tail.

## 4. Goals / Non-goals

**Goals**

- The text above an opened chevron stays where it was, and closing it gives
  back the same view.
- One footer form under replies and under the owner's messages.
- Details in an opened group start at one edge.
- A box that scrolls shows that more is hidden.
- Trace lines (notice, "Completed in", group header, Edited) are spaced like
  paragraphs; agent turns that follow each other read as one flow.

**Non-goals**

- Folding several agent turns into one: their replies stay separate, each
  copyable (canvas 5B keeps every footer, on hover).
- Changing which footer dsh reveals when.
- An inline file list for the Edited line: the review panel lists the files.

## 5. Design

### 5.1 Opening grows downward (row 1)

`ChatViewport.onIntent` reports a `pointerdown` on, or Enter or Space on a
focused, `[aria-expanded]` control inside the transcript (outside
`[data-composer-seat]`) as a disclosure intent; `use-chat-scroll.ts` answers
it with `reading.pauseFollowing()`. Growth then keeps the scroll offset, so
the opened part grows downward; closing it restores the same height. While a
turn runs, opening something stops following new text until the reader
returns to the bottom (the ↓ button, or scrolling down).

### 5.2 Your message's footer (row 2)

With the English gate, `clock="start"` renders like `"end"`: the buttons,
then `relativeClock` in a `<time>` with `fullClock` on hover (tooltip below),
12 px tertiary, 8 px after the last button; buttons 24 px with 14 px icons
(spec 0015 row 11). Other languages keep dsh's clock first.

### 5.3 Kind column (row 3)

`ChatGroupSeat.tsx` measures, after each render of an opened card, the
widest kind label among its rows and writes it as `--hui-kind-width` on the
content element; the kind is `width: var(--hui-kind-width, auto)`,
`min-width: 72px`, `padding-right: 12px`, no wrapping.

### 5.4 Fades on boxes that scroll (row 4)

The group body, the notice text, command output and context text fade their
top 24 px once scrolled down and their bottom 32 px while more is below,
driven by the box's own scroll position (`animation-timeline: scroll(self)`,
the keyframes `hookah-ui-scroll-fade` spec 0009 already defines). The mask
keeps the box's border unfaded (a border-box ring added to a padding-box
fade); the group body's outline becomes a 1 px border for that. Browsers
without scroll timelines show no fade.

### 5.5 Edited line (row 5, replaces spec 0015 row 12)

The card loses its fill, outline, padding, tile, file list and toggle: one
line, "Edited {name}" or "Edited N files", 14 px regular in
`--dsw-alias-label-secondary` (primary on hover), the counts 12 px code font,
a 12 px chevron after them. A click opens the review, as the header does;
hovering a single file's line previews its diff.

### 5.6 Nested behind a line (row 6)

What an opened notice line or "Completed in" line reveals (the notice text,
the work's seats) sits 16 px in: `margin-left: 5px; padding-left: 15px;
border-left: 1px solid` the card hairline. The reply that follows stays at
the line's level.

### 5.7 Between agent turns (row 7)

A turn tail whose actions dsh hides until hover, followed by another agent
turn (the next seat is neither `user` nor `steering`), takes no room: its
actions row floats, absolutely positioned at the right end of the turn's
last line, on the conversation background with the card hairline, radius
10 px and a soft shadow. It shows while the turn's last seat or the bar is
hovered, and lets clicks through while hidden. The next turn's first line
sits 12 px below the reply.

### 5.8 Paragraph rhythm (row 8, replaces spec 0015 row 13's values)

Notice lines, "Completed in" lines, group headers and the Edited line sit
12 px from the seat before and after them, the gap between two paragraphs.
A group header keeps 8 px to its own card. Before the owner's next message,
24 px.

## 6. Tests

- `test/turn-work.test.mjs` gains the user clock's English gate.
- Live, in Greeting only: open a group at the bottom and back (offset
  unchanged); user footer order and sizes; a card with "Create subagent";
  each fade at top, middle and end; the Edited line; an opened notice line's
  rail; turns 88 and 89 spacing and the floating footer on hover; dark and
  light.
- Not tested automatically: scroll behaviour and spacing are measured live,
  as in spec 0015.

## 7. Out of scope

- Turns that run: their rows stay dsh's flat rows (spec 0015 §4).
- The review panel the Edited line opens.

## 8. Risks

- Releasing follow on any chevron stops following a running turn; accepted
  (the owner's item 1), the ↓ button returns.
- The floating footer can cover the end of the reply's last line while
  shown; accepted, as with any hover toolbar.
- The fade's ring mask needs `mask-composite` (Chrome 120, Safari 15.4);
  older engines show the box unmasked.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Page "0016 · P1 Turn work, second pass". Approved
  2026-12-21: 2B 4A 5B 6A 7B.
- **P2 — Opening, your footer, kind column, fades.** Rows 1-4. About 3 h.
- **P3 — Edited line, nesting, between turns, rhythm, light theme, live
  checks.** Rows 5-8. About 3 h.
