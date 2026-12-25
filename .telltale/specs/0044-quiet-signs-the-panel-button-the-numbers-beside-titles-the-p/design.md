# Spec 0044 — Quiet signs: the panel button, the numbers beside titles, the pin

- **Status:** ✅ P1 built, reviewed and run live 2026-12-25. Canvas page '0043, 0044 · How a turn ended; small signs': the owner picked 1A, 2A, 3A, 4B on
  2026-12-25
- **Scope:** Three signs that change their shape or place, or can be misread: the session panel's button in the header,
  the numbers beside the panel's section titles, and the pin in the sidebar's session rows. The package copies of
  dsh-client-ui-session-panel, dsh-client-ui-workspace and, for the way from another page to the chat,
  dsh-client-ui-conversation; src/client/styles.css. No contract changes.
- **Related:** spec 0010 row 2 (the button's light), spec 0020 rows 5 and 9 (what counts as background work), spec 0027
  row 1 (the request icon and the corner), spec 0042 rows 16 and 28 (what a list folds, and the words for it).

---

## 1. Summary

A sign keeps one shape and one place, and a number says what it counts.

## 2. Motivation

The owner, 2026-12-25, with seven pictures: "better and more consistent indicator when session panel is not opened?
Session panel icon indicator still has the effect when not on "chat" page"; "A bit confusing that counter near title
shows total alongside with "show 13 finished" - it feels like total is 19 + 13"; "Really strange behaviour for pin icon".

## 3. Current state

- `SessionPanelToggle.tsx` (copy of dsh-client-ui-session-panel): while work runs and the panel is not open, the list
  icon gives way to one icon and number per kind of work, inside a border with a light going round. The light asks
  `hasRunning && !open`, not whether the button works: on a page other than Chat it circles a button that is out of use.
- `SessionPanel.tsx`: the number beside a section's title is `items.length`, running and ended. The line under the list
  counts the ended ones again ('Show 13 finished').
- `styles.css`, session rows: the pin stands before the request icon when the row has a dot (`[data-hui-dot]`), else in
  the dot's corner after it, and gives way to the ··· button under the pointer and in the open session's row.

## 4. Goals / Non-goals

**Goals**

- One shape and one place per sign, in every state of its row or button.

**Non-goals**

- What counts as running work (spec 0020) and which sessions lead a list: unchanged.

## 5. Design

### 5.1 The button

`SessionPanelToggle.tsx` keeps dsh's list icon and draws the dot over its corner; the icon is masked around the dot, so
no background colour has to match. `background.ts::backgroundWork` and `backgroundWords` give the work and the words, as
for the line at the end of the chat. dsh's glow, its collapsing parts and their styles go; its file `glow.ts` stays in
the copy unused, so that the patch does not carry it.

The header (`ConversationSession.tsx`) hands its utilities `huiShowChat`, which selects the view `chat`. A press on
another page calls it, then `visibility.ts::SessionPanelState.reveal`: once a Chat View shows the session and its probe
is measured (two frames), the panel opens if it does not show by then. It waits 5 seconds at most, and a press of the
reader in between ends it.

### 5.2 The numbers

`SessionPanel.tsx` draws no badge. Beside a folded section's title stand the words of `fold.ts::insideWords`.

### 5.3 The pin

`Rows.tsx` puts dsh's pin first into the row's second line; the stylesheet's rules for its two places go, with the
grid's area for it.

## 6. Tests

`test/signs.test.mjs`: the button's sign per state, a press on another page, when the panel opens, and what a folded
section says. The pin's place is order and CSS, checked live at rest, under the pointer and in the open row.

## 7. Out of scope

- The line at the end of the chat that names the running work (spec 0020): it stays as it is.

## 8. Risks

- Without numbers in the header, how much runs is one step further away: in the tooltip, or in the line in the chat.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — The three signs.** As picked on the canvas.
