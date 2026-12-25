# Spec 0048 — A mascot and a start screen that says what waits

- **Status:** 🚧 P2, the start screen, is built, reviewed and run live 2026-12-25. The mascot is on its third canvas (P1), waiting
  for the owner's picks.
- **Scope:** a character of the plugin's own, where it stands, and what the start screen shows under or above its field. The
  modules follow with the picks.
- **Related:** specs 0013 (hookah identity), 0032 (working signs), 0033 (waiting for you); the plugin dsh-claude-style, which
  the owner named as an example. None of its code or art is used.

---

## 1. Summary

The start screen lists what waits for the user, what ended since, and what comes next, and takes the answer to a simple
question. The mascot, a block of coal, follows.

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

### 5.2 Mr. Coal, the second canvas

The owner on 2026-12-25, over the first sketches of the second round: coal is "the most logical choice if we master it to the
perfection, kinda Mr. Coal", and "no mustache please". So the figure is a cube of coal, a corner towards you, one corner
chipped, drawn flat like the logo. The ember in its seams takes the status colour the plugin's dots already use: grey at rest,
the accent at work, amber while it waits for you, red after a failure, blue when finished. It has eyes and nothing else.
Subagents are small ones beside it, and a context that is almost used up burns it down to ash.

Why not the others: a coal in a cup read as a cupcake, a flat tile as a screen or toast, round eyes on a cube as dice. No
gloves, cane or mouth on a dark figure, because together they recall racist cartoons of the 1930s.

The numbers on that canvas: 1 body and 2 hat (row 1), 3 where it lives (row 2), 4 start screen (row 3), 5 answering (row 4).
A caterpillar, a chameleon, a goldfish, an octopus and a Cheshire cat are drawn there too.

### 5.3 The start screen

Under the field, in the field's column: what waits for you, what ended since you were here, what comes next. A part without
content is not there, and without any the screen is as before. While a part is there the field stands near the top at a fixed
distance, so that nothing that comes or goes in the lists moves it; it stays there until the screen is left. A phone keeps
its field at the bottom (spec 0029 rows 5 and 9), with the lists between the headline and it.

Everything comes from what the page has already: `useSessionStatus` (questions, approvals, unread and failed sessions),
`useSessions`, `useWorkspaces`, the change request states the sidebar's own icons use, and the automation catalog, which is
read when the screen opens and when dsh says it changed. The conversation copy gets one slot, `conversation.hero.desk`.

## 6. Tests

What is listed, in which order and with which buttons is one pure function over those snapshots, tested by itself. The
copy's slot and the layout rules are tested on the built files. Live on the private bench: a question answered from the start
screen, an approval, a failed and a finished session.

## 7. Out of scope

- Usage numbers over all sessions, unless 3C is picked: dsh keeps none, so the plugin would have to read every session's log.

## 8. Risks

- Something that moves all the time distracts. It rests when nothing happens and stands still under Reduce Motion.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Rows 1 to 4. Rows 3 and 4 are settled (4A and 5A on the second canvas); rows 1 and 2 go on.
- **P2 — The start screen**, without the mascot.
- **P3 — The mascot.** On the field of the start screen, by what the owner said on the second canvas: the cube with a corner
  towards you, better drawn; no hat; not on the bowl of the hookah of dots; the five working signs stay as they are.
