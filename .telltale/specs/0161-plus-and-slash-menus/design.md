# Spec 0161 — Plus and slash menus

- **Status:** Built 2026-12-28 — the owner picked 1A and 2A on the canvas "Plus and slash menus", 2026-12-28.
- **Scope:** the menus that "+" and a typed "/" open over the input field, and what moves out of the session card into them.
- **Related:** 0035 rows 2, 4 and 11 (plugins' rows, until now in the session card), 0028 rows 2 and 5, 0042 row 15 (the card's button before a model has reported), 0048 (Mr. Coal behind a menu), 0010 row 9 (a second press on "+"), 0001 row 8 (package copies).

---

## 1. Summary

"+" and "/" open a narrow card at the field's left end instead of a list as wide as the field. "+" holds what is added to a message, the access choice and plugins' controls; "/" a short list of skills and commands, with the full lists beside it. The session card keeps the context and dsh's counters. Mr. Coal stays in sight.

## 2. Motivation

The owner, 2026-12-28: "maybe it's better to redesign this menu according to the reference and move plugin controls there instead of folding them into context bar card? So then we can also stop hiding Mr. Coal when it's opened (probably)."

## 3. Current state (verified 2026-12-28)

- `dsh-client-ui-input-trigger` draws one menu for "+", "/" and "@": `MenuView.tsx`, as wide as the field, a description at the end of each row. Its controller owns the highlight and the keys, which come from the editor: the focus never leaves the field.
- "+" calls `toggleSource('command', …)`: the commands only, no skills.
- `InputBar.tsx` hands the access choice and plugins' entries to `SessionMeter` as rows of the session card.
- `coal.js` hides Mr. Coal while any menu is open over the field.

## 4. Goals / Non-goals

**Goals**

- Everything stays reachable by keyboard from the field: arrows, Enter, Tab, Escape.
- Without the look (`restyled` false) dsh's own menu, unchanged.

**Non-goals**

- The "@" menu: paths need the width. It stays as it is.
- A copy of `dsh-client-ui-commands`: the lists of models and access levels that a command opens are only made narrow by our stylesheet.

## 5. Design

A copy of `dsh-client-ui-input-trigger` gets a second view, `HuiMenu`, used for "/" and "+" when the input field passes it `huiMenu` through the overlay slot. The view asks the page which rows are seen, in their order, so a plugin that draws nothing is no stop for the arrows. The decision rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- Plugins one step further, behind a row "Plugins" (1B), and one long narrow list for "/" (2B): canvas of 2026-12-28.

## 7. Phasing

- **P1:** all of it.
