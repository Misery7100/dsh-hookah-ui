# Spec 0028 — The row under the input field when counters and plugin chips do not fit

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A 2A, then a tooltip and a click by the owner, page "0028 · P1 Row under the input field"); P2 built and reviewed
- **Scope:** What the row under the docked input field shows at rest on screens
  768px and wider, where its counters and plugin chips go, and how the context
  reads. Touches the ui-conversation copy (`InputBar`, `ContextMeter`), the
  ui-chat copy (`StatsPills`) and `src/client/styles.css`.
- **Related:** spec 0001 rows 16 and 42 (context bar, counters shrink first);
  spec 0018 (usage popovers); spec 0024 (lines, menus).

---

## 1. Summary

The row keeps what one acts on (row 1). Counters and plugin chips move to a
card that the context reading opens (rows 2, 3). Rows 4 and 5 cover tight
places and sessions without a reading.

## 2. Motivation

Owner, 2026-12-22: the row under the input field can hold many items that do
not fit; last piece before the 0.3.0 release; canvas and creativity.

## 3. Current state

- **Width:** the row is as wide as the transcript, 693px on the owner's screen,
  less beside a docked session panel. It does not grow with the window.
- **Fixed parts:** workspace, permission (and plan mode), model, context meter:
  about 390px.
- **Counters:** ui-chat's `activity` and `usage` entries in the slot
  `conversation.composer.dock`, each with its own popover. Whole they want
  about 330px; spec 0001 row 42 lets them shrink to an ellipsis.
- **Plugin chips:** any plugin can add entries to the same slot. The owner's
  profile has Tersio's mode switch, a balance chip and a Qwen quota chip.
- **Start screen:** no counters and no meter.

## 4. Goals / Non-goals

**Goals**

- Workspace, permission, model and context can always be read.
- No reading is cut; what does not fit has one place where it is whole.
- Chips of unknown plugins work without the plugin knowing of this row.

**Non-goals**

- The narrow layout below 768px (dsh's own).
- Changing what a plugin chip does.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the picks became rows.

- **Card:** a new `SessionMeter` in the ui-conversation copy, in the place of
  `ContextMeter` on wide screens; `ContextMeter` goes back to dsh's own form
  for narrow ones. It renders the slot `conversation.composer.dock` inside the
  card, with an extra property `huiCard` that only our ui-chat copy knows: its
  two entries then draw a section instead of a pill.
- **Other plugins:** their entries get the same slot and are mounted only while
  the card is open.

## 6. Phasing

- **P1 — Canvas:** where counters and chips go, how the context reads.
- **P2 — Build:** the picks, in dark and light, wide and beside the panel.
