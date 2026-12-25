# Spec 0048 — A mascot and a start screen that says what waits

- **Status:** ⏸ Postponed by the owner 2026-12-25, before any pick. The first canvas ("0048 · P1 Mascot and start screen")
  brought a direction for the figure, see 5.1.
- **Scope:** a character of the plugin's own, where it stands, and what the start screen shows under or above its field. The
  modules follow with the picks.
- **Related:** specs 0013 (hookah identity), 0032 (working signs), 0033 (waiting for you); the plugin dsh-claude-style, which
  the owner named as an example. None of its code or art is used.

---

## 1. Summary

Written with the build.

## 2. Motivation

The owner on 2026-12-25: "create our own mascot", "coherent with the rest of interface", "completely redesign main screen to
make it more useful".

## 3. Current state

The start screen has a headline, the field with its row, and behind them a large, faint hookah of dots that smokes and
answers a click (`src/client/pixel-hookah.js`). It says nothing about the sessions.

What the page knows without opening a session, checked live after a reload: a waiting question with its options and the way
to answer it (`PendingQuestion`), an approval's tool and reason but not its command (`PendingApproval`), whether a session
runs, ended unread or ended with an error (`useSessionStatus`), the state of its change requests, and the automation tasks.
It does not know which files a closed session made, or any totals over all sessions.

## 4. Goals / Non-goals

**Goals**

- One figure for the logo, the working sign and the mascot.
- A start screen that shows what the sidebar does not: what each session wants.

**Non-goals**

- Character packs, sounds, a choice of figures. One figure is enough until somebody asks.
- Anthropic's crab or DeepSeek's whale; spec 0001 row 6.

## 5. Design

### 5.1 The figure, after the first canvas

The caterpillar was the best of the three, but the owner wants a more interesting figure. The smoke spirit is out. The hookah
reads as a part of the human body and comes back only if it is plainly a hookah. Ideas for the next canvas:

- A caterpillar that changes: a cocoon during long work, a butterfly when it is done.
- An octopus with a hookah, one arm and hose for each subagent at work.
- A small dragon that smokes by itself: smoke while it works, a puff when something fails, asleep on the field.
- The hookah redrawn: tall glass of clear blue, a coiled hose, no face, no round body, no feet.

### 5.2 Where it stands, and the start screen

Rows 2 to 4 were not answered.

## 6. Tests

Follow with the design.

## 7. Out of scope

- Usage numbers over all sessions, unless 3C is picked: dsh keeps none, so the plugin would have to read every session's log.

## 8. Risks

- Something that moves all the time distracts. It rests when nothing happens and stands still under Reduce Motion.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Rows 1 to 4.
- **P2 — The mascot.**
- **P3 — The start screen.**
