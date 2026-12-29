# Spec 0166 — A tray under the input field

- **Status:** Built 2026-12-29 — the owner picked B on the canvas "A calmer input field".
- **Scope:** the input field of every chat and start screen in Chat, Code and Projects, on every width: where the model, the context ring and the row under the field stand. No contract changes; the slots of the look's copy of ui-conversation stay.
- **Related:** 0163 rows 42, 45, 46, 0029 rows 3 and 5, 0028 rows 1, 2, 4, 0161 row 1, 0049 row 4, 0002 row 1.

---

## 1. Summary

The input field is for writing: plus, the text, send. The row under it joins it as a tray, one piece with the field: where you are stands at the left, the model and the context ring at the right.

## 2. Motivation

The owner, 2026-12-29: "do you think it's worth to consider collapsible composer dock concept? Or something that would hide model picker and context bar when it's not fully necessary … I'm trying to find the best UX for this one of the most important (I guess) components in the UI". The model is changed rarely and the ring is looked at when it fills, yet both stand beside every word that is written, while the row under the field is half empty.

## 3. Current state (verified 2026-12-29)

- `InputBar.tsx` of the look's copy of ui-conversation draws `.huiEnd` (model, ring, plugin controls of the right side) in the field before send, and `.huiMeta` under it.
- `.huiCard::before` paints the field's 48px; the row under it has no surface of its own. Chat hides the row (`html[data-hui-plain]`).
- On a phone the row comes and goes with the focus (`data-hui-tools`, an effect of 45 lines).
- The text's width, and so when the draft goes to a row of its own, depends on the model's name.

## 4. Goals / Non-goals

**Goals**

- Nothing in the field but the text and what acts on it.
- Nothing hides, folds or moves; the same on a phone.

**Non-goals**

- Folding. dsh gives the field the focus whenever a session opens, so on a computer a tray that opens with the focus is open nearly always, and one that opens with the pointer moves too often.
- What the ring opens, the menu of models, and the "+" card.

## 5. Design

`.huiEnd` moves from the field into the row, as its last part. The card itself becomes the tray's surface, `::before` stays the field on top of it. The rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- **A, model and ring come with the pointer:** a message is sent without seeing which model answers.
- **C, a tray that folds:** see Non-goals; its room has to be kept, else the chat jumps.
- **D, only the ring stays and its card has the model:** one press more to change the model, and its name is out of sight.

## 7. Tests

The styles and the markup are looked at in a real dsh, dark, light and on a phone; the build checks the patch, and `css.test.mjs` the colours.

## 8. Phasing

- **P1:** all of it.
