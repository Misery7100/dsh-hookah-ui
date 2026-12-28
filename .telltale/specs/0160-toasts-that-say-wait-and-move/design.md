# Spec 0160 — Toasts that say, wait and move

- **Status:** ✅ Implemented — phase 1 built 2026-12-28; tried in a browser with the real component, not yet seen by the owner in their dsh. The owner picked card D on the canvas "Toasts", 2026-12-28: "D is good. Proper animation for toasts as well probably?"
- **Scope:** how toasts look, how long they wait and how they come and go. No new toast, no change to what one does.
- **Related:** 0037 rows 10 and 11 (place and look so far), 0045 row 2 (place beside the input field), 0001 row 8 (package copies).

---

## 1. Summary

A toast of the sidebar is a small card: a title, details under it, its actions below with the seconds left in the first one, and a cross. It waits while the pointer is on it. Every toast comes and goes with a short movement.

## 2. Motivation

The owner, 2026-12-28, with a picture of "Archived; the worktree will be cleaned up": "Something is wrong with toasts. Let's redesign them properly." The buttons stood in the sentence like words, so a long text pushed them into a second line with a stray indent. Three pictures followed "only about layout and mechanics, still need to align with our UI and design".

## 3. Current state (verified 2026-12-28)

- `Toast` in `dsh-client-ui-primitives` draws every toast: an icon and one span with the words and the buttons, removed by a timer in the component (`holdMs`, then 1 s of fading). Nothing outside can stop that timer.
- `WorkspaceToast` in our copy of `dsh-client-ui-workspace` is the one place all toasts of the sidebar go through: archived, undo, fork, copied id, and what the change request plugin says after an archive.
- `plugins/ui/client/styles/overlays.css` places and colours `body > [role='alert']`.

## 4. Goals / Non-goals

**Goals**

- Any length of text keeps the buttons in a row of their own.
- Undo can be reached: the time is seen and stops under the pointer.

**Non-goals**

- Our own copy of `dsh-client-ui-primitives` (1.6 MB) for the toasts of other parts of dsh: they get the layout and the movement, not the pause or the cross.
- Colour washes, a glowing sign, a second "Dismiss" beside the cross.

## 5. Design

`WorkspaceToast` draws the card itself, in `body` with `role="alert"`, so the rules for its place stay as they are. The decision rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- One line with buttons at its end (A), split buttons (B), the top of the chat (C), one row with a line for the time (E): canvas of 2026-12-28.

## 7. Phasing

- **P1:** all of it.
