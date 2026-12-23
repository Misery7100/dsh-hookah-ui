# Spec 0032 — Working animations: a calmer set, one alignment, and words for every wait

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A, 2A, 3B, 4A, 5A; page "0032 · P1 Working animations"); P2 built, reviewed and run live
- **Scope:** Every sign that something runs: the animations before a running
  tool group, in the running row and on the jump button, the background line's
  sign, where their words start, and what the running row says.
- **Related:** spec 0013 rows 7 to 10 (the four animations, their groups and
  how they change), spec 0019 row 1 (the loader), spec 0020 rows 1 to 8 (the
  background line), spec 0025 row 3 (their sizes), spec 0015 row 18 (work
  details).

---

## 1. Summary

Five small animations of one size say what the agent does, one of them new, for
writing (rows 1-2). Signs and words line up in every running line (row 3). The
background line has the sidebar's blinking dot (row 4), the running row says what
it waits for (row 5), and one amber sign says that the user is waited for (row 6).

## 2. Motivation

Owner, 2026-12-23, with screenshots: the swirl is big and annoying; its words
and those of the background line do not start at the same place; perhaps the
background line needs no loader; an animation shows without words for some
time, with a border above it; and no kind of work should be missing.

## 3. Current state

- **Kinds.** dsh reports 13 activities (process-activity.ts). All are mapped in
  work.js: thinking and plan to Think; read, readImage, search, webSearch and
  webFetch to Look; subagents to Delegate; questions to none (the amber dot);
  write, edit, commands, code, tools and anything new to Do. None is missing.
- **Think stands for five things:** thinking, planning, waiting for the model,
  writing the reply, and closing the turn.
- **Sizes.** The boxes are 32, 30, 25 and 21px; the ink reaches about 21, 22,
  22 and 17px beside 14px text. The words start 32px in; those of the
  background line 24px in (16px loader and 8px).
- **The animation without words** is dsh's own row for a running turn
  (RunningStatus, "Deep diving for 9s"), whose words the plugin hides. It shows
  while the turn runs and no tool group does: after a message until the model
  answers, while the reply is written, and after it until the turn closes. dsh
  waits there for agent/turn-stopping: the hooks of dsh-hooks-claude-code
  (Stop) and dsh-workspace-changes, which compares the edited files.
- **The border** was dsh's divider in that row, drawn below output only; hidden
  since spec 0013 p0#4.
- **Work details.** Standard and Detailed differ only while a turn runs
  (Detailed shows its groups open); a finished turn looks the same in both.

## 4. Goals / Non-goals

**Goals**

- One moving sign at a time says what the agent does.
- Every line's words start at the same place.
- The running row says what it waits for.

**Non-goals**

- The start screen's animation, the hover animations and the session panel's
  icons (spec 0019).

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options passed over
on the canvas: a wisp or a smaller swirl for thinking, writing with the bubbles,
the loader or no gradient in the background line, a clock or no words in the
running row, a still or glowing amber ember.

## 6. Phasing

- **P1 — Canvas.**
- **P2 — The set, its sizes, the background line and the words.**
