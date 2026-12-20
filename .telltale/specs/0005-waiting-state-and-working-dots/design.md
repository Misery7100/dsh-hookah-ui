# Spec 0005 — Waiting state and working dots

- **Status:** ✅ Built — P1 done 2026-12-20 (canvas approved with dots G); rows amended from p1
- **Scope:** How dsh web shows that it waits for the user, and the dots that
  show it working. On wide screens (768 px and wider): the question card (and
  any other `conversation.composer` takeover, such as the plan review card)
  moves out of the pinned composer area into the scrolling conversation; the
  card loses its preselection, eyebrow and minimize, and narrows to 480 px;
  "Needs your input" stays pinned above the composer and scrolls to the card;
  the waiting process row and the sidebar row take the amber ring; sidebar
  dots for running, unread and failed change colour; the Recommended tag turns
  blue; the working dots become the rolling wave (G). Code: the conversation
  copy (where the takeover sits, the chip), the user-questions copy (card
  shape, starting state, tag), `src/client/styles.css` (dots, sidebar, waiting
  row, tokens), `src/client/index.jsx` (status-line attribute). No contract
  changes: dsh's drafts, answers, carrier and locale keys stay. Below 768 px
  everything stays stock.
- **Related:** specs 0001 (rows 23, 76, 77: tokens, dots, clock row), 0003
  (rows 2–4, 7: placement, chip, shell, footer), 0004; canvas
  https://claude.ai/artifact/K2onByzgkczCh3t5s7oVef page "0005 · P1 Waiting &
  dots"; the owner's screenshots of 2026-12-20 (today's card at the bottom and
  scrolled up) and Claude Code's card (spec 0003's reference).

---

## 1. Summary

A question now reads like Claude Code's: a 480 px card in the conversation,
after the row that says the agent waits, with nothing preselected and only
Skip in the footer. It scrolls away like any message; the "Needs your input"
chip stays above the composer and brings it back. Everywhere dsh waits for the
user, an amber ring says so: on the process row, on the plan review strip and
on the sidebar row, whose status line turns amber. The working dots become a
smooth rolling wave.

## 2. Motivation

The owner, 2026-12-20, on spec 0003's build: "Indication not explicit enough
and dialogue doesn't fit the reference", and "dialogue is sticky so when I'm
scrolling it stays there which is a bit inconsistent". Measured against the
reference: the card spans the whole column, preselects the Recommended option
(white A badge) so Submit shows at once, keeps an eyebrow and a minimize
button, and stays pinned while the conversation scrolls. The sidebar row read
"Running · now" while a question waited (a bug in `status-line.js`, fixed in
spec 0001 p0 before this spec). The dots "quite simple": the owner picked G,
the rolling wave, from a canvas of nine variants.

## 3. Current state

- `.forks/dsh-client-ui-conversation/src/client/skeleton/ConversationContent.tsx`:
  inside `[data-conversation-scroll]`, `<Views />` (the transcript) is followed
  by `composerSeat` (`.composerSeat`, sticky at the bottom), which on wide
  screens holds the `conversation.composer` chain output and then the
  composer bar (spec 0003 row 2). Anything in the seat stays pinned.
- `.forks/dsh-client-ui-user-questions/src/client/cui.tsx::NeedsInput` draws
  the chip under the card (spec 0003 row 3); `QuestionComposer.tsx` draws the
  header with eyebrow, countdown, minimize and close; `initialSelection` starts
  a live card with the Recommended options selected (dsh's behaviour).
- `src/client/styles.css`: `@keyframes claude-ui-dots` chases one lit dot
  clockwise on `[data-step-process-icon]::before` and
  `[data-chat-running] > span:last-child::before` (spec 0001 rows 76, 77);
  sidebar `[data-state]` dots: ongoing in brand orange, warning amber, done
  label-primary, error dsh's state-error (pale pink in dark).
- `src/client/index.jsx::StatusLine` renders the sidebar row's second line.

## 4. Goals / Non-goals

**Goals**

- The card scrolls with the conversation; the chip stays reachable.
- Nothing preselected; the card looks like the reference.
- One amber ring marks "waiting for you" in the conversation and the sidebar.
- Dots G everywhere the working dots show.

**Non-goals**

- Messages typed while a question waits stay in dsh's queue above the
  composer, not as bubbles after the card as in the reference: the queue is
  dsh's, and moving it is a separate change.
- No new keyboard shortcuts for options (letters stay labels, spec 0003).

## 5. Design

### 5.1 Where the card sits

On wide screens the conversation copy renders the `conversation.composer`
chain's elected entry in a wrapper `[data-cui-takeover]` between `<Views />`
and the composer seat, inside the scroll body, aligned to the transcript
column; the seat keeps only the composer bar (and the chip, 5.2). The wrapper
holds every takeover the chain elects: question cards, the plan review card,
and any other package's entry. Narrow screens keep dsh's overlay.

### 5.2 The chip

The conversation copy draws "Needs your input" in the composer seat, above the
composer, whenever the takeover wrapper has content (CSS `:has()` on the
scroll body), as a button: a click scrolls the wrapper into view
(`scrollIntoView({ block: 'center', behavior: 'smooth' })`). The
user-questions copy stops drawing its own chip. Look as spec 0003 row 3.

### 5.3 The card

Max-width 480 px, left-aligned in the column. The question text leads
(15/24, weight 400, label-primary, padding 14px 10px 8px 20px) with a 24 px
close (×) at top right; no eyebrow and no minimize on wide screens (the
eyebrow stays in the answer bubble). A live card starts with nothing selected;
keyboard focus starts on the first option row. Footer as spec 0003 row 7; a
timed question's countdown and Take time move into the footer, before Skip.
The Recommended tag is blue (5.5). The plan review card keeps its content and
takes the same width; its strip's dot becomes the ring.

### 5.4 Waiting marks

The ring: 12 px, 1.5 px `--cui-amber` border, 5 px `--cui-amber` centre.
It replaces the dots on the process row while its group waits for the user,
and the dot on a sidebar row whose state is warning (question, approval, plan
review); that row's status line turns `--cui-amber`.

### 5.5 Colours

`--cui-blue`: `#78a9ee` dark, `#2563eb` light; tag tint
`rgba(120,169,238,.14)` dark, `rgba(37,99,235,.10)` light. Sidebar: running
dot `--dsw-alias-label-secondary`, still pulsing; unread `--cui-blue`; failed
`--cui-red` (`#ef5350` dark, `#d1242f` light).

### 5.6 Dots G

Four 4 px dots on a 7 px grid; each swells from scale .55 to 1.35 and opacity
.35 to 1 and back over 1.2 s (peak at 45 %, ease-in-out), a quarter cycle
(0.3 s) after the previous one, clockwise from top-left. Drawn as before on
one pseudo-element: four box-shadows (spread −0.9 px to +0.7 px, colour alpha
.35 to 1) sampled every twelfth of the cycle, linear between samples. Reduce
Motion: four full dots, still.

## 6. Tests

`npm test` (bundle scoping and keyframe checks in `test/client.test.mjs`,
status line in `test/status-line.test.mjs`). Live, in the test-3 Greeting
session: a question at the bottom and scrolled up, the chip's scroll, no
preselection, a plan review, the sidebar row while waiting, dots on a tool row
and the clock row, light and dark.

## 7. Out of scope

- Session panel dots (subagents, jobs) keep their colours: the owner asked for
  sidebar rows only.
- Narrow screens (below 768 px): stock, as spec 0001 row 36.

## 8. Risks

- A takeover in the flow sits below the fold when the user is not at the
  bottom: the chip is the way back, and the transcript's follow mode keeps a
  pinned reader at the bottom when the card appears.
- Another package's takeover (an approval card) moves into the flow too:
  accepted, as Claude Code shows approvals in the conversation.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Build the approved canvas.** Rows 1–9. The canvas is approved; the
  dots are G.
