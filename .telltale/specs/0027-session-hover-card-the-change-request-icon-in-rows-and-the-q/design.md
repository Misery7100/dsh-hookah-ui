# Spec 0027 — Session hover card, the change request icon in rows, and the queue at rest

- **Status:** ✅ Built 2026-12-22 — P1 canvas approved (1D, 2A, 3A, page "0027 · P1 Session card, request icon, queue"); P2 and P3 built and reviewed; dsh's forge and schedule plugins staged, not seen with real data
- **Scope:** How the card on hovering a session or workspace looks, where a
  session row shows its change request and with which icon, and how bright
  queued messages are at rest. Touches the ui-workspace copy (`Rows.tsx`),
  `src/client/styles.css` and the ui-conversation copy's queue styles.
- **Related:** spec 0001 row 24 and spec 0002 (session rows); spec 0005 row 7
  (status dots); spec 0024 (palette, menus); spec 0025 rows 2 and 6 (queue).

---

## 1. Summary

A session row names its change request with one icon beside the title (rows 1,
2). Queued messages rest in grey (row 3). The card on hover is short, says the
state first and looks like a menu (rows 5-7).

## 2. Motivation

Owner, 2026-12-22: a better layout for the card on hover; the change request
icon in another place and from another set, as in the reference, which also
shows a red mark in its place when checks fail; queued messages dimmed and
bright on hover while collapsed, so they draw less attention but keep some.

## 3. Current state

- **Card:** `SessionHoverContent` in the ui-workspace copy, 244px: title, path
  (broken anywhere), age, then the slot `sidebar.session.row.hover` (scheduled
  tasks, change requests), then one line per status. Dark in both themes.
- **Row icon:** `SessionRowForge` of dsh's experimental forge client, in the
  slot `sidebar.session.row.trailing`, on the row's second line. A 14px glyph
  in grey; its state is a cross and a dot on the branch end coloured by checks.
  States: open, blocked (failed checks, changes requested or a conflict),
  draft, merged, closed, unknown.
- **Queue:** a collapsed message is label-primary, an opened one
  label-secondary.

## 4. Goals / Non-goals

**Goals**

- The state of a session is the first thing the card says.
- A row's icon says whose turn it is, in one place for every row.

**Non-goals**

- The repository name on the row's second line, as in the reference: rows are
  grouped by workspace here.
- The change request cards in the session panel (spec 0009).

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the picks become rows.

- **Row icon:** the ui-workspace copy renders the forge entry of
  `sidebar.session.row.trailing` once more on the title line and marks rows
  that have a request (`data-hui-request`, from the session list's
  `forgeChangeRequests`). The stylesheet hides the copy on the second line and
  draws the Octicons as masks over dsh's glyph. dsh's own glyph stays on its
  review pages, where its dot carries the checks.
- **Card:** `SessionHoverContent` and `WorkspaceHoverContent` in the
  ui-workspace copy; the shell, the forge section and the task section are
  dsh's and are styled from the stylesheet.
- **Queue:** the ui-conversation copy's `QueueDock.module.css`.

## 6. Phasing

- **P1 — Canvas:** card, row icon, queue.
- **P2 — Build the row icon and the queue** (rows 1-3), in dark and light.
- **P3 — Build the card** (rows 5-7), in dark and light.
