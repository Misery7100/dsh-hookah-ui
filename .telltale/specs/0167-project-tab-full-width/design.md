# Spec 0167 — Project tab, full width

- **Status:** Accepted 2026-12-29 — the owner picked A on the canvas "Project tab, full width".
- **Scope:** the view Project of a coordinator's session, and the page of a project no session shows.
- **Related:** 0164 (the layout before), 0163 rows 5, 6, 0162 rows 3, 6, 9, 0128 rows 2, 12, 13, 17, 0130 rows 7, 8, 0105 row 16.

---

## 1. Summary

The view takes the whole pane and hides the input field. At the left stand the threads, each with a bar of four stages; at the right the state of the project, or the thread that was clicked.

## 2. Motivation

The owner, 2026-12-29, over a picture of the view: "We need better layout for "Project" tab. We can hide input completely (as that's done for e.g. Context or Fleet from dsh-context plugin) and we can use full width for a proper composition. Need canvas". Then, on the canvas: "A".

## 3. Current state (verified 2026-12-29)

- `Project.jsx` draws a column of at most 896px in a pane that is often twice as wide, and the input field covers its last rows.
- A thread's pull request stands twice: on the thread's row and in the section Pull requests.
- Done shows every thread ever closed, each with the word Archived.
- The figures are one line of text; the week and what passed at the first try have no picture there.

## 4. Goals / Non-goals

**Goals**

- What a project does and what it costs are read at once, without scrolling.
- How far a thread is can be seen without reading its state.
- A question of the coordinator is seen although the input field is hidden.

**Non-goals**

- The start screen of Projects and the list of all projects, whose rows name their project: they keep the two-line rows and the strip.
- Answering the coordinator from this view.
- Branch and model of a thread, which the canvas showed among its facts: 0128 row 13 is locked against them.

## 5. Design

`Inside` in `Project.jsx` splits into the work and an aside; `Project`, the page outside a session, puts its header over the same. The width is measured once in JavaScript, because it also decides where an opened thread is drawn. The rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- **B, a board of stages:** Done grows without end while the other columns stay empty.
- **C, one wide table under figures:** the densest, and an opened thread pushes the table apart.

## 7. Phasing

- **P1:** all of it.
