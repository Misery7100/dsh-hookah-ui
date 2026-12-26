# Spec 0048 — A mascot and a start screen that says what waits

- **Status:** 🚧 P2, the start screen, P3, Mr. Coal on it, P4, the logo, and P5, sessions, are built and reviewed
  2026-12-26. Next: tongs. Rows 1, 2, 5, 10, 11 and 12 stand where §5.2 differs: the logo is a cut of its own (logo.py), so a change of
  his outline in src/coal/figure.js has to be repeated there.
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

### 5.2.1 The figure as a module

The owner on 2026-12-25: the third drawing is "way better", lit from below (1A) is the baseline, at the end of the field (2A)
is a good place, and drawing him by a program with its sources in the repository is wanted. Whether he also lives in a session
is open; time is mostly spent there, and he may "dilute the routine".

- `shape.js`: the block, a cube cut by planes, with its cracks and ash as lines and patches on the faces. Solved once.
- `draw.js`: a pose (numbers only: turn, pitch, tilt, squash, hop, look, eyes, heat, ash, colour) becomes a list of shapes, and
  that list becomes an SVG text or a picture on a canvas. The logo and the icons come from the same function.
- `life.js`: a state is a pose to go to; springs take him there from wherever he is, so any state can follow any other.

No library: a cube needs none, and a drawing kept in another program would not follow the theme or the status colours.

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

- **P1 — Canvas.** Rows 1 to 4, then the logo, the eyes and the background.
- **P2 — The start screen**, without the mascot.
- **P3 — The figure as a module.** `src/coal/`: one drawing for everything, and a page to try it. Nothing of it shows in the
  plugin yet.
- **P4 — The mascot in the plugin**, with the logo and the background the canvas brings.
- **P5 — Mr. Coal in a session.** Row 11.
- **P6 — Subagents as small coals.** Rows 14 to 17.
