# Spec 0162 — Projects, second round

- **Status:** Accepted 2026-12-28 — the owner picked 1A, 2A, 3, 4A and 5A on the canvas "Projects, second round".
- **Scope:** the Projects pages and a project's settings: what counts as the owner's, colours, layout, the check.
- **Related:** 0128 rows 4 to 18, 23 and 24 (the pages until now), 0051 (kit), 0116 and 0139 (the check), 0120 (models and efforts), 0158 (provider names and what is left).

---

## 1. Summary

"Needs you" holds only what the owner alone can do. A project's page is one column under a strip of four figures. A project's settings take the form of dsh's own settings window and save as you go. The check is one script with a button that tries it.

## 2. Motivation

The owner, 2026-12-28: "Something is wrong with "blocked" - I can't intervene into thread's session that's up to coordinator, isn't it?"; "styling for "working" and other dots is inconsistent with our session dots style"; "When thread row expanded its dot and spend moves up; no spend displays as "-" which is confusing"; "configuring it is some UX hell"; "project settings is inconsistent with our main harness settings".

## 3. Current state (verified 2026-12-28)

- `state.js` puts a thread that is blocked, asks, awaits review or failed its check under Needs you, though `prompts.js` sends each of these to the coordinator, and a rollover, which starts by itself.
- `page.css` draws working dots, bars and meters in dsh's accent, 8px wide; the sidebar's dots are 6px and grey while a session works.
- An opened row aligns its grid to the top, which moves the dot and the cost.
- `.hui-kit-select` reaches 8px out of a box that scrolls, which gives the settings a sideways scrollbar.
- Every slot component of dsh receives `useSessionStatus`, whose entries name the question a session waits on.

## 4. Goals / Non-goals

**Goals**

- The pages stand in either look, and by keyboard, as before.
- The locked rows 1, 2, 3 and 13 of spec 0128 hold.

**Non-goals**

- Answering or writing to the coordinator on the page (1C).
- New server data for the pages, other than the trial run of the check.
- The page of Projects in Settings, Hookah Harness, beyond the shared model menu.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- A slim side column (1B), the coordinator first (1C), threads under their project (2B), settings as a tab (4B), the check taken apart into fields (5B): canvas of 2026-12-28.

## 7. Phasing

- **P1:** the pages: states, marks, colours, the strip, the opened row, pull requests, the overview.
- **P2:** the settings window, the model menu, the check and its trial run.
