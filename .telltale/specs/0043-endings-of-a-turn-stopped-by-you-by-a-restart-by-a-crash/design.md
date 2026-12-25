# Spec 0043 — Endings of a turn: stopped by you, by a restart, by a crash

- **Status:** ✅ P1 built, reviewed and run live 2026-12-25. Canvas page '0043 · P1 How a turn ended': the owner picked 1A, 2A, 3A
- **Scope:** What the chat shows where a turn was cut off: the badge under the last words, the line above the turn, and
  the red line after a crash. Only the package copy of dsh-client-ui-chat changes. No contract changes.
- **Related:** spec 0037 rows 1 and 9 (notice lines, the button 'Continue'), spec 0015 row 8 (how a woken turn ended).

---

## 1. Summary

A turn that was cut off says so once, where it ended, in the look of the other notice lines, and names the reason when
dsh itself was the cause.

## 2. Motivation

The owner, 2026-12-25, with a picture of the badge "Stopped": "Should we fix (redesign) this badge? Appears if execution
was interrupted by e. g. dsh restart".

## 3. Current state

In `.forks/dsh-client-ui-chat/src/client`:

- `chat/AssistantMarkdown.tsx` draws the badge (`css.stopped`) under a reply whose message has `interrupted`.
- `chat/TurnProcessNodeView.tsx` says 'Stopped' above the turn for the ends `aborted` and `interrupted`, in place of
  the duration.
- `conversation-nodes/turn-error.ts` makes a red line of `interrupted` (dsh was killed or crashed) and of a sign-out;
  every other `aborted` end has no line.

dsh records the cause of an `aborted` end: `user` (dsh-api-session-controller/src/commands.ts), `parent`
(dsh-subagent/src/manager.ts), `disposed` (dsh-agent-loop/src/index.ts, when dsh shuts down). The page shows none of it.

## 4. Goals / Non-goals

**Goals**

- One look for the end of a turn that was cut off, and the reason where the reader did not cause it.

**Non-goals**

- Going on by itself after a restart: the owner decides what runs.

## 5. Design

The end dsh records on `turn/end` decides the line. `conversation-nodes/turn-error.ts` gives every cut-off turn a
`turn-error` row with a display code; `chat/MessageItem.tsx::TurnStoppedItem` words it.

| Recorded end | Line | Button |
|---|---|---|
| `aborted`, cause `user`, `parent`, `legacy` or another plugin's | Stopped | none |
| `aborted`, cause `disposed` | Stopped · dsh was restarted (a subagent's session: Stopped) | Continue |
| `interrupted` | Stopped · dsh closed unexpectedly, amber, opens dsh's explanation | Continue |
| `aborted` by a sign-out | as before, red | none |

The line above the turn (`TurnProcessNodeView.tsx`, `TurnTriggerNodeView.tsx`) says how long it worked, where that is known (`chat/turn-line.ts::workedMs`). The badge in
`AssistantMarkdown.tsx` goes, with the `interrupted` prop and the seat it kept visible for a reply without content.

## 6. Tests

Which line and which button each recorded end gets, in the package copy's tests.

## 7. Out of scope

- dsh's own retry of a failed request (spec 0037 row 9): it does not cover turns that were cut off.

## 8. Risks

- A `disposed` end has another cause for a subagent: its parent ends it. Its session says 'Stopped' alone. It is also
  recorded when dsh's agent loop alone is reloaded, or a program that ran a session through dsh's SDK closes; accepted,
  since dsh keeps no difference.
- dsh may be too slow in shutting down to record the end; the turn then reads as closed unexpectedly after a plain
  restart. Its explanation names that case. Seen in none of four stops on a private dsh.
- dsh's optional package dsh-session-auto-resume goes on by itself after a restart. Its message opens a new turn, so the
  button is gone by then.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — The end of a cut-off turn.** The line, its reason and its button, as picked on the canvas.
