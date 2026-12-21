# Spec 0015 — Turn work: notices, groups, rows and footers like the reference

- **Status:** 🚧 In progress — P1 canvas approved 2026-12-21 (1A card, 2A kind column, 3A one-line notice, 4A time in the footer only, 5A edited card; notice lines without icons; notice text in a card; three text levels). P2-P4 built 2026-12-21 (group card and rows; notice line, counted titles and relative footer times in a dsh-client-ui-chat copy; footer icons, edited card, spacing). Waits on the owner's review
- **Scope:** How a turn's work reads in the transcript on wide screens: the
  notice that woke a turn and the "Completed in" line, step-group headers and
  their opened bodies (Think, tool and context rows), an opened tool row, the
  Edited files card, the turn footer (actions and time) and the vertical
  spacing between them. Modules touched: `src/client/styles.css` (card,
  dividers, kind column, spacing, edited card, footer icon size) and, if the
  canvas choices need it, a fifth package copy, of `dsh-client-ui-chat`
  (counts in group titles, a one-line notice opener, relative time with a
  locale tooltip). Not touched: grouping rules (which rows form a group), the
  Work details modes and their folding rules, tool bodies beyond their frame,
  narrow screens (below 768 px). No contract changes.
- **Related:** spec 0001 (rows on the turn line, step groups, tool rows,
  notices, changed-files card), spec 0005 (working dots), spec 0013 (working
  animation in a running group's icon slot); dsh rules in
  `@deepseek-ai/dsh-client-ui-chat/src/client/conversation-nodes/README.md`;
  canvas page "0015 · P1 Turn work"; owner feedback 2026-12-21 with nine
  screenshots, two reference screenshots ("Ran 6 commands") and the footer
  note.

---

## 1. Summary

A turn's work reads like the reference. Replies are the only bright text.
Turn chrome (notice line, turn line, group headers, Edited files, footer)
is one quiet grey line each; an opened group is one outlined card with a
divider between rows, a grey kind column and the detail; everything inside
a card is a size smaller and grey. A notice and its duration share one line
without an icon, and footers say "3 min ago" with the exact time on hover.

## 2. Motivation

Owner, 2026-12-21, on a long session of turns woken by subagents: "complete
mess, maybe need to group some stuff, maybe align better" (screenshot 1);
the notice's clock and the turn's duration "look different", text sizes
differ, one has an icon and one has not (2); the Edited files title "should
not be bold" (3); "Completed, Ran etc. need better layout" (4); opened groups
and rows (5-9). Reference: "Ran 6 commands" over one outlined card with a
divider between rows; an opened row shows the command, then its output.
Footer note: smaller icons under a reply, "elapsed time instead of exact
time", the exact date and time in the reader's locale on hover.

## 3. Current state

Verified in dsh 0.3.0-rc.2 and live in Greeting (2026-12-21):

- The transcript is one flat flow of seats: a notice
  (`TurnTriggerNodeView`, `[data-turn-trigger]`: icon, title, 12 px clock,
  chevron), the turn line (`TurnProcessNodeView`, `[data-turn-process]`:
  "Completed in 16s", digits in the code font), step groups
  (`ChatGroupSeat`, `button[data-process-activity]`, body
  `[data-step-process-body]`), replies (`[data-chat-group-part=response]`)
  and the turn tail (`[data-turn-tail]`: `[data-changed-files]` card, then
  the actions row with the clock).
- Group titles name up to three kinds of work, without counts
  (`message.stepProcess.done.*`, "etc." beyond three); counts exist in the
  group summary (`summary.counts`).
- Rows are `[data-tool] [data-disclosure-row]` ("Bash · Echo probe"), Think
  rows and Context injection rows, each with its own icon, 4 px apart.
- The plugin today: grey turn line and group header with the chevron after
  the words, grey notice line without a card, mono tool summaries, a hairline
  changed-files card (spec 0001).

## 4. Goals / Non-goals

**Goals**

- One visual hierarchy: replies above chrome above details (row 1).
- Every opened group, notice text and tool row in the same card family (rows 2, 5-7, 9).
- One line per notice turn, one time format (rows 8, 10, 15).

**Non-goals**

- Changing which rows form a group, or the Work details modes: dsh's rules stay.
- Tool bodies beyond their frame (diff views, terminals): they keep dsh's renderers.

## 5. Design

The rows in decisions.yaml carry every value. In short:

- **Levels (row 1).** Replies 14/24 `--dsw-alias-label-primary`; chrome 14/24
  `--dsw-alias-label-secondary`; card contents 13/20 secondary, kind
  tertiary, mono 12/18.
- **Group (rows 2-4).** Header: words, then the chevron; no icon when closed;
  counts in P3. Body: one card, 1px inset hairline
  `color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent)`,
  radius 14, dividers `--dsw-alias-border-l1`.
- **Rows (rows 5-7).** 36 px min height, 0 16px padding, a 72 px kind
  column, the detail, the chevron after the words; no icons; opened bodies
  framed inside the card.
- **Notice (rows 8, 9).** One line "Subagent run completed · 47s ›" (P3);
  the opened text in a card, without dsh's explanation line (P2).
- **Time (rows 10, 11, 15).** Footer: 14 px icons in 24 px buttons,
  "3 min ago", the locale's full date and time on hover; durations in the
  body font with tabular digits.
- **Edited files (row 12), spacing (row 13).**
- **Build (row 14).** CSS in `src/client/styles.css`; a package copy of
  `dsh-client-ui-chat` for rows 4, 8 and 10.

## 6. Tests

Live checks in Greeting only (owner rule), dark and light, with a probe turn
that runs a command, a search, a write and an edit, a background job and a
subagent; drafts cleared after.

## 7. Out of scope

- Folding several notice turns into one line: it would hide their replies.
- Narrow screens: their layout is dsh's.

## 8. Risks

- A package copy of `dsh-client-ui-chat` is the largest yet; each dsh update
  re-applies its patch.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Page "0015 · P1 Turn work": five choices (opened group,
  row text, notice line, time on a notice, edited files), this design in dark
  and light, a map from today, screenshots. Waits on the owner.
- **P2 — Group card and rows** (CSS): rows 1-3, 5-7, 9, 15. About 3 h.
- **P3 — Notice line, counts, relative time** (package copy of
  `dsh-client-ui-chat`): rows 4, 8, 10, 14. About 3 h.
- **P4 — Footer icons, edited files, spacing, light theme, live checks**:
  rows 11-13. About 1.5 h.
