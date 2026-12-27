# Spec 0156 — Reports keep the thread's words, not the task's

- **Status:** 🚧 In progress — phase 1 built 2026-12-27: a report names its task by title and carries up to 6,000 characters of the thread's text, and a pull request's message names the thread that took over after an escalation. Next: a live check on forze after a DSH restart.
- **Scope:** what a thread's report to its coordinator holds, and which thread a
  followed pull request's message names after an escalation. It changes
  `reportText` in `store.js`, and the config default, the report's call and
  `threadOfBranch` in `index.js`, and tests. No contract changes. Not covered:
  what a thread writes, reviews in the report (0147), the other parts of a
  pull request's message (0142, 0150, 0154).
- **Related:** 0102 rows 3 and 11 (the report and its bound); 0115 row 13 (the
  Status block stays whole); 0142 row 5 and 0154 row 1 (naming the thread);
  0145 row 1 (short titles).

---

## 1. Summary

A report names its task by title instead of repeating up to 2,000 characters of
it, and carries up to 6,000 characters of the thread's own text instead of 2,000.
A followed pull request whose thread was escalated names the thread that took
the work over.

## 2. Motivation

forze, 20 to 26 December 2026:

- 113 of 264 reports were cut, 3 of the last 4 `blocked` ones among them. After
  at least 8, the coordinator's next message to the thread asked for the
  missing part.
- 171 of 264 reports repeated 2,000 characters of the task, 342,000 characters
  in all. The coordinator wrote that text itself.
- Of 263 thread turns, the last text is longer than 2,000 characters in 44%,
  than 4,000 in 7%, than 6,000 in 2%. A bound of 6,000 would have added 137,000
  characters, less than half of what the tasks took.
- forze-73 took over forze-72's work and its pull request #1284. Messages about
  #1284 named no thread, since forze-72 was archived and forze-73 has a branch
  of its own.

## 3. Current state

- `store.js::reportText(report, summary, max)` writes `Task: ` with the task cut
  at `max`, then the summary cut by `cutSummary` at the same `max`.
- `index.js` passes `cfg.wakeSummaryChars`, 2000 by default.
- `index.js::threadOfBranch` finds the project's thread whose `branch` is the
  pull request's head branch and which is neither removed nor archived.
- An escalated thread holds its successor's session id in `escalatedTo`.

## 4. Goals / Non-goals

**Goals**

- A blocked thread's findings reach the coordinator whole.
- A pull request's message names the thread that now works on it.

**Non-goals**

- A file with the whole report: at 6,000 characters 2% are still cut, and the
  coordinator can ask.
- Asking threads to write less: their protocol already does.

## 5. Design

`reportText` puts `prTitle(report.task)` on the Task line. The call passes the
thread's title, or its task when it has none. The bound applies to the summary
only.

`threadOfBranch` starts at the thread with the head branch, live or not, and
follows `escalatedTo`. It names the last thread of that chain that is neither
removed nor archived, with that thread's own branch and id.

**Rejected**

- *Drop the Task line:* after a handover the new coordinator knows threads by
  their titles.
- *Match the pull request by its commits:* needs git calls for each message; the
  store already knows who took over.

## 6. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 7. Phasing

One phase: both changes, with tests.
