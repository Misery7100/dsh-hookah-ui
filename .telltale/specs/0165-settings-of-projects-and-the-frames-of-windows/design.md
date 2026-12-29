# Spec 0165 — Settings of projects, and the frames of windows

- **Status:** Accepted 2026-12-29 — the owner picked 1A, 2A, 3A, 4A, 5A (with stronger inner lines) and 6A on the canvas "Settings of projects".
- **Scope:** the settings window of a project, the page Projects in dsh's settings, the values behind both, the menu of a project in the sidebar, and the lines and fields of every window, dialog, menu and card of the look. Touches `plugins/projects` (host and client), `plugins/core/client/settings.css`, `kit/` and the look's styles. The store gains `own` in a project; the defaults gain five keys.
- **Related:** 0162 rows 20, 21, 10 (the window), 0110 row 1, 0112 rows 3, 4, 0116 row 1, 0119, 0120, 0126, 0127, 0131, 0134, 0135, 0137, 0140, 0148, 0149, 0024 rows 6, 9, 0026 rows 1, 2, 0027 row 5, 0160 row 9.

---

## 1. Summary

A project's settings and those of all projects have the same groups. All projects follow one set of values; a project holds only what it changed, shown in white with an arrow back, and grey is what it follows. Rules are one row each, tools are groups of switches, the memory can be read, and a project has a menu in the sidebar. Windows get the reference's quiet edge and its inner lines.

## 2. Motivation

The owner, 2026-12-29: "We need to refactor and group settings (global settings and project settings)", with eight points, and "Our (1) settings (both general and project) or maybe even all modals has different border styles than reference (2)", then on the sketch "5A, but inner lines should be less fainter, isn't it? check reference I sent please" and "for project settings keep title "Project settings", no need for "Settings for <project name>"".

## 3. Current state (verified 2026-12-29)

- `globalDefaults()` in `host/projects.js` holds eleven values. Models and presets are copied into a project when it is made; the reviewer model is followed unless the project has its own; `runawayUsd` (`spend.js`), `maxStepsPerTurn` (`agents.js`), `rolloverTokens` (`coordinator.js`, `routes.js`), `threadCompactTokens`, `ladder` (`threads.js`) and `coordinatorHiddenTools` (`agents.js`) exist for all projects only. Budgets, `pauseAtBudget`, `maxThreadsPerDay` and `pullRequests` exist per project only.
- `modelsRoute()` sends a model's id and drops its name, so the menu shows ids. The menu shows Effort only once a model is chosen, and nothing says which model is the default.
- `editProject` refuses `coordinatorPreset` once a coordinator runs, though a rollover opens the next one with `project.coordinatorDefaults`.
- The page of all projects has a Save button, a list of 55 tool names to type and a ladder that saves by itself.
- Added rules are joined by a blank line already, so a text of rules splits into rows without a migration.
- Measured in the owner's full-size picture of the reference, on `#1f1f1f`: the window's edge `#2a2a2a`, the line beside the menu `#303030`, a menu's edge `#383838` on `#303030`. In the smaller picture the line under the title is as strong as that beside the menu, and the row lines equal ours (`#282828`). Ours: edge `#3d3d3d`, line under the title about `#3a3a3a`, none beside the menu.

## 4. Goals / Non-goals

**Goals**

- One place for a value, with one way to change it for a project.
- No behaviour of an existing project changes when it is migrated.
- Only the owner's routes write rules, checks and skip globs, as before.

**Non-goals**

- Renaming a project's id or folder: the name shown changes, nothing on disk.
- Editing memory files in the settings: they are read there.
- Settings of dsh's own pages, beyond their lines and fields.

## 5. Design

### 5.1 Values

`project.own` is an object of the keys a project has for itself. `app.valueOf(project, key)` returns `own[key]` when the key is there, else the value of all projects. Every reader of a shared value goes through it. `null` in `own` is a value: "none" for a budget or a cap. A project's route takes `{ id, changes, follow: [key] }`; `follow` removes keys from `own`.

Migration, once, when the store is read: `threadDefaults`, `preset`, `coordinatorDefaults`, `reviewerDefaults`, `budget`, `pauseAtBudget`, `maxThreadsPerDay` and `pullRequests` become entries of `own` where they differ from the value of all projects, and go. A copy that equals the shared value follows it from then on.

### 5.2 Pages

General, Coordinator, Threads, Checks and review, Rules, Memory. The page Projects in dsh's settings has the same groups without what only a project has.

### 5.3 Frames

Two tokens, `--hui-win-edge` and `--hui-win-line`, for windows and dialogs; `--hui-ring` for what floats gets the reference's value.

## 6. Tests

Host: `valueOf`, the migration (twice, and with every old field), `follow`, each reader under an own value. Client: what is grey and white, the arrow back, a rule added, changed and removed, the tools' groups. Styles: the tokens' values. Photographs in dark and light on the trial dsh.

## 7. Out of scope

- A setting per folder of a project, beyond checks: nobody asked.

## 8. Risks

- A changed shared value now reaches projects that only held a copy of the old one. That is the point of 2A; the page says which projects have their own.
- An older version reading a migrated store finds no `threadDefaults`. The store is copied beside itself before the migration.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Frames, lines and the page of Hookah Harness.** Rows 1 to 4. Styles only, and the window's title.
- **P2 — Values.** Rows 5 to 7. Host, store, migration, routes; the pages keep their form.
- **P3 — Pages.** Rows 8 to 13. Both settings in the new groups.
- **P4 — The project's menu.** Row 14.
