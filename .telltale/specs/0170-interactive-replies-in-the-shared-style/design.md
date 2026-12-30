# Spec 0170 — Interactive replies in the shared style

- **Status:** Accepted 2026-12-30 — the owner picked A on the canvas "Interactive replies in the new style".
- **Scope:** the parts of an interactive reply that spec 0169 left alone: titles, tables, steps, choices, forms, and the dots of a cell.
- **Related:** 0031 rows 1, 5, 10, 14; 0042 rows 4, 18; 0169 rows 1, 3, 14.

---

## 1. Summary

The card keeps its outline and the lines between its parts. What stands inside gets the sizes, greys and marks the rest of Hookah Harness has.

## 2. Motivation

The owner, 2026-12-30, after figures and charts got one style: "Should we align genui with this style then? if necessary - do canvas now / options to compare". Then, on the canvas: "A".

## 3. Current state (verified 2026-12-30)

- The title of a chart is grey, that of every other part bright.
- A table's heads have 12px, its cells and all other labels 13px.
- A running step turns a clay loader, though work is a grey blinking dot everywhere else; done steps are green, and what a step says beside its name takes a second line of 12px.
- An option's explanation takes a second line of 12px too.
- A form's labels are as bright as its values.

## 4. Goals / Non-goals

**Goals**

- One size of text, one grey for labels, colour only for what needs attention.

**Non-goals**

- The format the agent writes, the kinds of parts, and how an answer is sent.
- The outline: a filled panel (B) and a panel for each part (C) were on the canvas and not picked.
- dsh's own question card.

## 5. Design

Changes in place of `replies/reply.css`, and the drawing of steps in `Reply.jsx`. The strip of a thread's steps in Projects is drawn again here, since the two plugins share no component. The rows are in [decisions.yaml](decisions.yaml).

## 6. Testing

What the strip shows is computed in `parse.js` and tested. The drawing is looked at in both themes and at 390px.

## 7. Phasing

One phase, p1.
