# Spec 0019 — Status icons in the session panel: a loader for running, bare marks for finished

- **Status:** 🚧 Built 2026-12-22, awaiting the owner's check — P1 canvas approved 2026-12-22 (1 A, 2 A, 3 A); P2 built and reviewed.
- **Scope:** The status icon of each row in the session panel's activity lists (Subagents, Background jobs and
  other plugins' activities) on screens 768px and wider: running becomes a dot in a turning ring, completed,
  failed, stopped and idle lose their ring. Not covered: the left sidebar's dots, the chat's working animation,
  the change-requests card, screens under 768px (dsh's icons). No contract changes.
- **Related:** spec 0001 row 53 (the icons this replaces), spec 0005 rows 6 and 7 (amber means "needs you",
  the sidebar's dots); `.forks/dsh-client-ui-session-panel/src/client/ActivityStatusIcon.tsx`.

---

## 1. Summary

A ring means something is still going on, a bare mark means it is at rest. Running is a dot in a ring whose
arc turns once a second, in the accent colour. Completed is a bare green tick, failed a bare red cross,
stopped the same cross in grey, idle a grey dash. Needs you and waiting keep dsh's icons.

## 2. Motivation

The owner, 2026-12-22, on a list of 48 subagents: the running indicator does not go with the other icons.
Completed was a tick in a 14px ring, running an 8px dot pulsing between 35% and 100% opacity, so the one item
at work was the faintest icon in the list. 47 ringed ticks are also more ink than a finished item needs.
On 2026-12-20 the owner had asked for the glyphs in a circle; the bare ones then were dsh's small inner
glyphs, the tick in grey. These are drawn at the ring's size.

## 3. Current state

`ActivityStatusIcon.tsx` draws one 16-unit svg per status: a ring (`r` 6.333, stroke 1.333) with a small glyph
inside; `attention` is a filled circle; `running` is dsh's `StateDot` loader in a wrapper of ours. The copy's
`ActivityStatusIcon.module.css` sets 16px from 768px up and replaces the loader with a pulsing dot (spec 0001
row 53). dsh's jobs map killed to `canceled`; subagents use running, done and inactive only.

## 4. Goals / Non-goals

**Goals**

- The running item is the easiest icon to find in a long list.
- One rule for the whole column: ring = going on, bare = at rest.

**Non-goals**

- Changing states, labels, order or times: the row's accessible name still carries the state.
- The left sidebar: a dot there marks a whole session and sits alone at the row's end.

## 5. Design

`ActivityStatusIcon.tsx` renders both drawings and the module's CSS picks one by width, so dsh's icons stay
below 768px:

- done, failed, canceled, inactive: dsh's ring and glyph in one group, then the bare mark's path (row 2).
- running: dsh's loader, then our svg (row 1). Everything in it but the arc is round, so the whole svg element
  turns, which the compositor animates without repainting.

## 6. Tests

No unit test: the change is drawing only. Checked live in the Greeting session with background jobs that run,
fail, are stopped and complete, in both themes and with reduced motion.

## 7. Out of scope

- Amber for the loader, as on GitHub: amber means "needs you" here (spec 0005 row 6).

## 8. Risks

- Stopped and failed share a shape and differ by colour (grey, red). Accepted: the row's hover card and
  accessible name say which.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Approved 2026-12-22 (1 A, 2 A, 3 A).
- **P2 — Build.** Rows 1-4: the icon component and its CSS in the session panel copy.
