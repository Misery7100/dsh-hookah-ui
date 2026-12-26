# Spec 0049 — Smoke, water and a breath: the hookah in the interface

- **Status:** ✅ P1 to P6 built; the glass of P1 is gone again (row 4). The owner picked 1A 2A 3A 4A 5A 6A and the round glass on the sketch page "Clouds of smoke"
  (2026-12-26: "Agree with all your picks - let's implement").
- **Scope:** the working signs (`src/client/work.js`, `src/client/smoke.js`, `src/client/styles.css`), the context reading
  under the input field (`SessionMeter` of the dsh-client-ui-conversation copy), and Mr. Coal's answer to a message that is
  sent (`src/client/coal.js`, `src/client/peek.jsx`). No contract changes.
- **Related:** specs 0013 and 0032 (working signs), 0028 (context bar), 0036 (cost), 0048 (Mr. Coal).

---

## 1. Summary

A hookah in parts the interface already has. Sending is a pull: Mr. Coal breathes in and the water bubbles. What the agent
does is smoke beside its words. How full the context is, is water in a small glass.

## 2. Motivation

Everything hookah about the harness was Mr. Coal, and the orange signs beside the working line belonged to no one. The
owner: "we somehow need to make it more than just a coal … seamless things as we did with mascot which feels like part of
interface".

## 3. Current state

`work.js` writes the working group on each conversation and draws it as an animated SVG mask in the accent colour, in
three places: a running tool group's icon, the running row's sign, and the jump button. `SessionMeter` shows the context as
a bar of 28 by 6.

## 4. Goals / Non-goals

**Goals**

- Every effect tells something true, and follows from the one before it.
- Nothing that tires: sending is the main action, so its answer is small.

**Non-goals**

- A bowl, a flask or a hose on the screen.
- Smoke from Mr. Coal: a well heated coal has none.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

### 5.1 Smoke

A small fluid on a grid of the sign's own size: velocity and density, made free of divergence, with the swirls that a coarse
grid loses put back. Each kind of work is another way to breathe out into the same air, so when the work changes the old
smoke drifts off while the new comes. Rings are drawn, not simulated: a flat fluid cannot make them; they leave wisps in it.

One simulation for a conversation, drawn into every place that shows its sign. It runs only while something works and a place
is in view.

Rejected: threads bent from shape to shape (looked like ribbons), threads carried by air (looked like incense), and films
made beforehand (about as large as the whole client, and no smooth change).

### 5.2 Water

The bar becomes a round glass. It is still, unless a tool or a subagent runs, or a message has just been sent.

### 5.3 The breath

Rejected: a light that runs along the field's edge ("looks like a laser beam"), and letters drawn into him.

## 6. Phasing

- **P1** — all of it: one writer, one session.
- **P2** — the smoke as drawn puffs in Mr. Coal's manner (rows 1 and 3 as amended on 2026-12-26): one writer, one session.
- **P3** — the sign for what waits for the user as smoke too (row 6): one writer, one session.
- **P4** — the bar of spec 0028 back in place of the glass (row 4 as amended on 2026-12-26): one writer, one session.
- **P5** — the breath as a glow that climbs his crack (row 5 as amended on 2026-12-26): one writer, one session.
- **P6** — the breath faster and its glow finer (row 5), his shadow with a soft contour, and a failure shown once while another session waits (spec 0048 rows 2 and 29): one writer, one session.
