# Spec 0045 — Hover cards of the panel, ended change requests, scrollbars, where a toast stands

- **Status:** ✅ Built, reviewed and run live 2026-12-25. The owner picked 1A and 2A on the canvas page '0043 to 0045 ·
  Endings, small signs, cards'
- **Scope:** Four things the owner raised on 2026-12-25: the hover cards over the session panel's rows, merged and closed
  change requests in the panel, scrollbars that look unlike the others, and toasts far from the bottom edge. Looks, and
  what a list shows first. No contract changes.
- **Related:** spec 0037 row 10 (where toasts stand), spec 0042 rows 16, 25, 27 and 28 (what a list holds back, the
  cards of jobs, the change requests), spec 0044 row 3 (no numbers beside titles).

---

## 1. Summary

Every scrollbar is dsh's 5px one. A toast stands in the window's corner where there is room beside the input field, else
right above the field. The cards and the change requests follow with the picks.

## 2. Motivation

The owner, 2026-12-25, with five pictures: "change requests also doesnt need counter and we can hide merged and closed as
we do for subagents and bg jobs?"; "Bad layout for cover cards, need to polish"; "Different scrollbar styles, should we
make it match the main one (which is darker and thinner)?"; "Toast displayed with large padding from bottom edge as if it
should be bigger".

## 3. Current state

- **Scrollbars:** dsh draws them with `::-webkit-scrollbar` (dsh-client-ui-theme, styles/scrollbar.css). Chromium and
  Safari drop those rules for an element with a `scrollbar-width` or `scrollbar-color` of its own. Six of our rules set
  one: a table in an interactive reply (reply.css), a step group's card, the edited files' list and the usage panel's turns (styles.css), an opened queue message
  (QueueDock.module.css), the counters' card in a low window (SessionMeter.module.css); and dsh-context's tiles.
- **Toasts:** 92px above the bottom in an open session, whatever stands there (spec 0037 row 10). Beside the docked panel
  the corner is empty; over a field of several lines 92px is not enough.
- **Cards:** `PanelDetails.tsx`, 244px wide, 12px 16px inside; the text stands at three left edges, and a state with a
  duration and an age breaks.
- **Change requests:** dsh's experimental forge plugin draws the list and the number; it holds back all after the third,
  whatever their state.

## 4. Goals / Non-goals

**Goals**

- One scrollbar, one place for a toast that covers neither the field nor nothing, one form of hover card.

**Non-goals**

- A package copy of the forge plugin: it is large, and experimental.

## 5. Design

### 5.1 Scrollbars (P1)

The `scrollbar-width` and `scrollbar-color` of our own rules go. Firefox gets thin ones from dsh for every element.

### 5.2 Toasts (P1)

The input field (`--hui-field`) and the composer's seat around it (`--hui-seat`, as wide as the page) are anchors, in the
main chat and in a chat in the open right sidebar. Each toast takes the area right of the field, in the corner or above the
one before; where it does not fit there, a position fallback puts it 8px above the seat and the toasts before it. A browser
without `position-area` keeps the 92px.

### 5.3 Cards (P2)

`PanelDetails.tsx` draws every fact with one component, `Line`: a 14px icon and a text. `card.ts` makes a job's reason and
a subagent's name of dsh's own texts; `ActivitySection.tsx::buildHoverDetails` puts them in order. The card's shell takes
the session card's rule in styles.css.

### 5.4 Change requests (P2)

`EndedRequests.tsx` stands after dsh's section in the panel. It reads the state from each row's icon, marks the ended rows
for the stylesheet, counts them and draws `PanelFold`. A React context around dsh's section makes dsh's own `PanelFold`
there open itself and draw nothing.

## 6. Tests

A test that no rule of ours sets `scrollbar-width: thin` or a `scrollbar-color`. The toast's place is checked live, in
windows with and without room, with a field of several lines and a question card. `background.test.mjs`: what a card says
of a job and a subagent. `signs.test.mjs`: which requests are held back, and dsh's fold. dsh's real section was not run: it
needs a repository with requests; a section that registers in the same way stood in for it.

## 7. Out of scope

- Phones: toasts stay at the top below 480px (spec 0037 row 10).

## 8. Risks

- Anchor positioning differs between browsers; the fallback is the place toasts have today.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Scrollbars and toasts.** Rows 1 and 2.
- **P2 — Hover cards and change requests.** As picked on the canvas.
