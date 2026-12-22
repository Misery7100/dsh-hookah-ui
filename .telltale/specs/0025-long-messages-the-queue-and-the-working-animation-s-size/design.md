# Spec 0025 — Long messages, the queue and the working animation's size

- **Status:** ✅ Built 2026-12-22 — P1 canvas approved (all A, page "0025 · P1 Queue and long messages"); P2 built, reviewed and checked in the test session
- **Scope:** How long messages of the owner show in the transcript, how queued
  messages show above the composer, and how large the working animation is.
  Touches the ui-conversation copy (`QueueDock`, `UserText`) or the ui-chat
  copy (`MessageItem`), `src/client/work.js` and `src/client/styles.css`.
- **Related:** spec 0001 P4 (the queue as its own card) and row 3 (LOCKED,
  scoping); spec 0013 rows 7-10 (the working animation); spec 0024 (lines).

---

## 1. Summary

Long messages are cut with a button in the bubble (rows 1, 5), queued
messages take one line each and open on a click (rows 2, 4, 6), and the
working animation is as large beside its text as the reference's (rows 3, 7).

## 2. Motivation

Owner, 2026-12-22: "Show more" and "Show less" for messages over a limit; a
very long queued message fills the dock, with its buttons in the middle; the
working animation looks smaller next to its text than the reference's.

## 3. Current state

- **Messages:** a message of any length shows whole.
- **Queue:** dsh draws each queued message on one line with an ellipsis, in a
  list of at most 180px. The owner's own plugin `@local/user-markdown`
  registers the `text` node of `conversation.user.text.node` and draws it as
  Markdown everywhere, the queue included, so there a row grows to the
  message's full height and centres its buttons in it. Its other purpose,
  Markdown in message bubbles, this plugin has since spec 0001 P10.
- **Animation:** a 20px box for all four groups. Measured over a cycle, a
  typical frame is 8.5px high for Think, 7.9 for Look, 12.6 for Do and 15 for
  Delegate, and Think fades to 20% once per cycle. The reference's dots are
  always 16px high. Text size is the same on the owner's screen.

## 4. Goals / Non-goals

**Goals**

- A queued message never takes more than its row until it is opened, whatever
  draws its text.
- The four animations look equally large, and none disappears.

**Non-goals**

- Changing the owner's local plugin.

## 5. Design

Rows 1 to 7. `MessageClamp` (ui-chat copy) wraps the bubble's content and
measures it through `measure-batch.ts`; `QueueText` (ui-conversation copy)
holds one queued text; `work.js` gives each group its box as
`--hui-work-size`.

## 6. Tests

- A queued row with a block element in its text keeps its height.
- The clamp's threshold.

## 7. Out of scope

- The chips cut short under the composer (owner: later).

## 8. Risks

- A message's height changes when an image or a wide table in it loads: the
  clamp measures again.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Settles rows 1-3.
- **P2 — Build.**
