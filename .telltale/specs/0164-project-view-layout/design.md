# Spec 0164 — Project view layout

- **Status:** Built 2026-12-29 — the owner picked 1A and 2A on the canvas "Project view of a coordinator".
- **Scope:** the view Project of a coordinator's session, every other place a project's own threads are listed, and a way to the project's settings in the session's header.
- **Related:** 0163 rows 5, 6 (the view), 0162 rows 1, 3, 6, 9, 12, 0128 rows 2, 9, 11, 13, 29, 0130 rows 7, 8, 0105 row 16.

---

## 1. Summary

The view Project becomes one table: a line of figures, then the sections Needs you, In progress, Pull requests and Done, which fold like those of the session panel. A row is one line whose last column is always the cost. A gear in the session's header opens the project's settings from any view of the coordinator's session.

## 2. Motivation

The owner, 2026-12-29, over a picture of the view: "Bad layout, again. Need to master it. Also worth having short path to project's settings as gear icon in top panel - need canvas".

## 3. Current state (verified 2026-12-29)

- `Project.jsx` draws a line with a summary and buttons, a filled strip of four figures, three tabs and rows of two lines.
- Quiet buttons have a hidden padding, so the view has three right edges; a row's cost stands on its title's line and its button between the two lines.
- "Archive resolved" takes a line of its own, and "Nothing at work" another.
- The settings are only in the view, and the archive dialogs (`jobs.jsx`) are drawn only by the view and the Projects page, not over Chat.

## 4. Goals / Non-goals

**Goals**

- One left and one right edge, the same columns in every section, no boxes.
- Nothing a row said before is lost: what no longer fits its line stands in the opened row.
- The settings, and what they lead to, work over Chat.

**Non-goals**

- The overview of all projects and the start screen, whose rows name their project: they keep their two-line rows and the strip.
- Remembering which sections are folded.

## 5. Design

`Threads` in `Project.jsx` draws the sections for the coordinator's view, for the page of an archived project and for a project without a coordinator, so there is one layout for a project's threads. `Item` gets a one-line form, with a subgrid shared by all sections. The page outside a session keeps the strip, whose first figure starts a coordinator or opens an archived one. The rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- **1B, tabs kept, figures over a line:** a quiet project still opens on an empty tab.
- **1C, figures as a column at the right:** titles lose a quarter of the width.
- **2B, Pause in the header as well:** a rare action beside three that are used often.
- **2C, a menu behind the gear:** settings take two presses.

## 7. Phasing

- **P1:** all of it.
