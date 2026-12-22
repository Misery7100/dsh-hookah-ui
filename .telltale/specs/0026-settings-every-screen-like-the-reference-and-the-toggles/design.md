# Spec 0026 — Settings: every screen like the reference, and the toggles

- **Status:** ✅ Built 2026-12-22 — P1 canvas approved (1A, 2A, 4A, page "0026 · P1 Settings and toggles"); P2 built, reviewed and checked in dark and light
- **Scope:** How the settings window, its five pages and the screens they open
  look, and the colours of dsh's switch everywhere. Styling only: no setting is
  added, moved to another page or removed. Expected in `src/client/styles.css`.
- **Related:** spec 0001 row 3 (LOCKED, scoping), row 6 (LOCKED, names) and
  row 59 (the settings window's first restyle); spec 0024 (lines and fills).

---

## 1. Summary

The settings window grows and gets a quiet menu (row 1). Every page is a list
of rows on the page, without cards (rows 2, 4), with controls that show their
value and little else (row 3). The screens that open from settings follow the
same rules (row 5). Switches are blue with a white knob everywhere (row 6).

## 2. Motivation

Owner, 2026-12-22: redesign all settings screens, canvas first; the reference's
toggles differ from ours, whose knob is dark on the accent in the dark theme.

## 3. Current state

- **Window:** `dsh-client-ui-settings-general` `SettingsRoot`, 824px wide, a
  grid of title, nav, header and page. Groups are cards, dropdowns are
  outlined, the theme is three tiles.
- **Pages:** Account, General, Models, Agent presets, Remote connection, each
  from its own dsh package. Plugins can add pages.
- **Screens inside:** provider editor, provider form, font settings, preset
  guide, preset configuration, keyboard shortcuts.
- **Switch:** `dsh-client-ui-primitives` `Switch`: the track is
  `--dsw-alias-brand-primary` when on, the knob
  `--dsw-alias-label-primary-foreground`, which is near black in the dark theme.

## 4. Goals / Non-goals

**Goals**

- One set of rules for every settings page and the screens it opens.
- A switch that reads as on or off at a glance in both themes.

**Non-goals**

- A search field: there are five pages.
- New settings or a new order of the existing ones.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

Styling only, in `src/client/styles.css`. Hooks are dsh's slots, plugin names,
roles and data attributes; where a part has none, the readable end of its class
name (`[class*="_rowCardOpen"]`), as the transcript's rules already do. Below
768px the window keeps dsh's full-screen layout; only switches change there.

Passed over on the canvas: the same rows in quiet cards (1B), preset cards in
two columns (2B), switches in the accent (4B) or in white (4C).

## 6. Phasing

- **P1 — Canvas:** window and rows, every page, the screens inside, toggles.
- **P2 — Build:** the picks, in dark and light, checked on every page.
