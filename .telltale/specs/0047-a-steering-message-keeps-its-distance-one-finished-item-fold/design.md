# Spec 0047 — A steering message keeps its distance, one finished item folds too, a command and its output

- **Status:** ✅ Built, reviewed and run live 2026-12-25. The owner picked 1A on the canvas page "0043 to 0047 · Endings,
  signs, cards, commands".
- **Scope:** the gap above a message sent while the agent works (dsh-client-ui-chat, `src/client/styles.css`), the fold rule
  of the session panel's lists (dsh-client-ui-session-panel), and the block that shows a command and its output. No contract
  changes.
- **Related:** specs 0032 (working line), 0042 rows 16 and 28 (fold), 0045 row 4 (change requests fold from the first on).

---

## 1. Summary

A message sent while the agent works no longer touches the line above it, and it does not move when the agent takes it in.
One finished job or subagent folds away like several do.

## 2. Motivation

The owner's pictures of 2026-12-25: a steering message glued to the working line, one finished job that stays in the list,
and a command squeezed into a narrow column beside its folder's name with the exit code shown three times.

## 3. Current state

dsh puts a waiting steering message directly under its status row (gap 0) and gives a taken-in one 44px, the row's height,
so that nothing moves between the two. The plugin hides that row, or does not render it, while a tool group says what works.
Then nothing stands between the group and the message.

`fold.ts::foldItems` held back ended items only from two on.

`TerminalBlock` of dsh-client-ui-primitives draws a command; that package is not copied.

## 4. Goals / Non-goals

**Goals**

- One distance above a steering message in every state.
- The same fold rule for all lists of the session panel.
- A command that is easy to read, with its result said once.

**Non-goals**

- Where dsh places queued messages; that is its own list above the field.

## 5. Design

### 5.1 The gap (P1)

52px, the distance a message has from a reply (spec 0020 row 8). The status row takes 44px of it, so 8px remain under a
visible one. `styles.css` repeats the number twice: for the row it hides, and for a taken-in message after a trace line or an
answered question, where its own fixed gaps would win.

### 5.2 The fold (P1)

`foldItems` folds as soon as anything is held back. Active rows of a long panel still fold only from two on.

### 5.3 A command and its output (P2)

dsh-client-ui-tool draws the row and dsh-client-ui-primitives the block; neither is copied. `styles.css` rearranges the
block. Two things it cannot know come from the chat copy: `command-marks.ts::commandMarks` writes `data-hui-command` on the
call's seat, 'elsewhere' for another folder than the session's and 'silent' for a command that printed nothing.

dsh shows a finished copy by changing the button's word. The word is hidden, so `src/client/copied.js` watches it after a
press and marks the button for as long as it differs.

## 6. Tests

`test/command-block.test.mjs` covers the marks and the copy's check, `test/background.test.mjs` the fold. The gaps are measured live, before and after the agent takes the message in.

## 7. Out of scope

- Other tool results (search, diff, read) keep their blocks.
- Copying the command itself; dsh's Copy takes the output.

## 8. Risks

- The number 52 stands in two files. Accepted: the hidden row and the fixed gaps are the plugin's own rules, not the copy's.
- A subagent of another program folds away as finished while it may still run: dsh does not know its state. Accepted.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Gap and fold.** Rows 1 and 2.
- **P2 — A command and its output.** Row 3, after the pick.
