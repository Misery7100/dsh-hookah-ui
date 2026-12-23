# Spec 0035 — The row under the input field, second pass, and the session card

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A, 2A; page "0035 · P1 Row and session card"); P2 built, reviewed and run live
- **Scope:** What stands under the input field at rest, where plugins' buttons
  and the access choice go, and what the card behind the context bar shows.
- **Related:** spec 0028 (the row and the card, first pass), spec 0029 rows 5 and
  6 (phones), spec 0001 row 8 (package copies).

---

## 1. Summary

The row holds the folder, the model and the context bar; the access choice returns to
it whenever it is not dsh's default (rows 1, 8). Everything plugins add is a named row
of the session card (rows 2 to 4, 11). The card shows shares of the context window, the
free space and a button to compact (rows 5, 6, 10, 12), and dsh's counters as rows in
both modes (row 7).

## 2. Motivation

Owner, 2026-12-23, with screenshots: another plugin's button (dsh-artifact-studio)
does not fold under the context bar; the access choice is changed once and then
forgotten; with "Performance and usage" on Compact the card shows badges among
rows; and the reference's card tells more about the context.

## 3. Current state

- **Two places for plugins:** readings register in conversation.composer.dock,
  which spec 0028 moved into the card; buttons register in
  conversation.input.left, which stays in the row (dsh-artifact-studio, dsh's own
  agent preset).
- **Access:** conversation.input.permission, first of the row's controls. Presets:
  read only, workspace write, full access.
- **Compact:** ui-chat's entries draw two plain readings with icons
  (StatsPills.tsx, huiPlain) instead of sections.
- **What dsh reports:** contextBreakdown has three estimates (system prompt, tool
  definitions, messages), contextPressure the used tokens and the window,
  sessionStats and tokenUsage the rest. A page can run /compact through
  remote.commands.execute. The limit at which dsh compacts by itself (80% by
  default) is host configuration and does not reach the page.

## 4. Goals / Non-goals

**Goals**

- A row that stays quiet whatever plugins are installed.
- A card that helps to decide whether to compact.

**Non-goals**

- Lists of skills, agents and MCP tools: dsh-context's page has them.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the picks are rows 1 to 7.

## 6. Phasing

- **P1 — Canvas.**
- **P2 — Build.**
