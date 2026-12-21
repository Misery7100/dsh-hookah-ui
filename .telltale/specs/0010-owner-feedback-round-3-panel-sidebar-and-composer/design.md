# Spec 0010 — Owner feedback round 3: panel, sidebar and composer

- **Status:** ✅ Built 2026-12-21 — P1 fixes, P2 canvas (owner picked gap B, divider B, placement B), P3 gap and unread divider; owner checked the placement live 2026-12-21
- **Scope:** The owner's third live review (2026-12-20, eight items with
  screenshots of dsh and of the reference). P1 fixes six items whose target the
  owner named, with no canvas: the docked session panel's end inset, the
  panel toggle's glow, the 'N sessions' toggle while a nested session is open,
  bold text in the changed-files card and the panel's context figure, the
  composer's width, and the composer's +, send and stop buttons. P2 is a canvas
  for the two items the owner wants options for: the space between the
  transcript's end and the composer, and a 'New' divider above unread
  messages. P3 builds what P2 settles. Code stays where earlier specs put it:
  src/client/styles.css for the plugin, patches/dsh-client-ui-conversation.patch,
  patches/dsh-client-ui-session-panel.patch and
  patches/dsh-client-ui-workspace.patch for the package copies. No contract
  changes. Rows of specs 0001–0009 still govern everything this spec does not
  change.
- **Related:** spec 0001 rows 14, 40, 52; spec 0006 row 8; spec 0009 row 9;
  canvas https://claude.ai/artifact/K2onByzgkczCh3t5s7oVef; the owner's
  screenshots in the session of 2026-12-20.

---

## 1. Summary

P1: the docked panel's content sits as far from the window's edge as from the
panel's left hairline; the panel toggle stops its running glow while the panel
it would summarise is open; pressing 'N sessions' while one of those sessions
is open goes to the parent and folds the family; the changed-files card title
and the panel's context percentage lose their bold; the composer card overhangs
the transcript column by 16px a side again; send is a quiet grey arrow with
nothing to send, + is larger and white, stop is a white square with no accent
fill, and a second press on + closes the menu the first opened. P2 puts
options for the transcript-to-composer gap and for an unread divider on the
canvas.

## 2. Motivation

The owner's items, their numbering:

1. The session panel's left padding is smaller than its right one; make the
   right match the left.
2. The panel toggle repeats its running animation while the panel is open.
3. Pressing 'N sessions' while a nested session is open should switch to the
   parent session and fold.
4. Unread messages: something like the reference's 'New' divider, not a copy.
5. No bold (the changed-files card's 'Edited …' title).
6. The composer should be a little wider than the chat; stop is white without
   the accent, as in the reference.
7. More space between the composer and the end of the chat, a little less than
   the reference: options on the canvas.
8. Send is muted with no fill while the draft is empty; + is larger and white;
   a second press on + closes the menu the first press opened.

## 3. Current state

- Panel inset (spec 0001 row 52): the docked panel has padding
  `4px calc(18px - 2px - var(--dsh-scrollbar-width)) 18px 16px` with a 2px
  transparent end border and a stable scrollbar gutter, and sits at the end of
  `[data-conversation-scroll]`, whose own 5px scrollbar and dsh's 2px end
  margin on ConversationRoot's `.scrollBody` lie beyond it. Measured at
  1600×1000: section titles start 23px right of the hairline; the fold chevrons
  end 31px from the window's edge.
- Toggle glow: SessionPanelToggle.tsx calls
  `glowController.setActive(hasRunning && !reducedMotion, …)` whether or not
  the panel is open.
- Families (spec 0006 row 8): tree.ts `huiNest` renders a family open while it
  holds the open session, so the toggle there only flips the stored fold,
  with nothing to see.
- Bold: dsh's ChangedFiles.module.css `.title` is 13px/500; dsh-context writes
  `font-weight: 600` inline on `.lc-psec-pct`.
- Composer width (spec 0001 row 40): the conversation copy sets
  `--dsh-composer-card-max-width: var(--dsh-chat-content-width)` on wide
  screens; stock is content width + 32px.
- Buttons (spec 0001 row 14): `.huiSkin .primary` is the accent square, at
  45 % opacity while disabled; `.huiSkin .add` is label-secondary with a 14px
  glyph; both stop buttons use `.primary`.
- + menu: apply.ts `toggleCommandMenu` calls `shell.dismissPopup()` before
  `inputTriggers.toggleSource('command', …)`; the dismiss closes the open
  menu, so toggleSource finds it closed and opens it again.
- Unread: dsh keeps no read position. A session's `completed` flag (the
  sidebar's blue dot) is set when a turn ends unseen and clears on open.

## 4. Goals / Non-goals

**Goals**

- P1's six items, each checked live on the dev profile.
- A canvas with options for items 4 and 7.

**Non-goals**

- Markdown `**strong**` in messages keeps its weight: it is the author's
  emphasis, not chrome.
- No server change for unread tracking: P2 designs within what the browser
  can record.

## 5. Design

### 5.1 P1 — fixes (no canvas)

The decision rows are in [decisions.yaml](decisions.yaml). Rows 1–9 state
each value. The panel's end padding subtracts, from 16px, the
2px end border, the panel's own scrollbar gutter, the scroll body's gutter
and its 2px end margin, never going under 0. The family toggle's fold logic
moves into families.ts as a pure function, tested in test/families.test.mjs.

### 5.2 P2 — canvas

Options for the gap under the transcript's last message (item 7, row 10) and
for the unread divider (item 4, row 11): what it looks like, and where it goes
given that dsh records no read position.

## 6. Phasing

- **P1** — build rows 1–9; live check at 1600×1000 in dark and light.
- **P2** — canvas page '0010 · P2 Gap & unread', owner approval.
- **P3** — build what P2 settles.

## 7. Open questions

Rows 10 and 11 (OPEN) wait for P2.
