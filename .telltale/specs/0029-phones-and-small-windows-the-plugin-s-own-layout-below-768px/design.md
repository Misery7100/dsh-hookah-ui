# Spec 0029 — Phones and small windows: the plugin's own layout below 768px

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (all A, pages "0029 · P1 Phone" and "0029 · P1 Small window"); P2 to P5 built, each reviewed; checked in a test browser with touch at 360 to 430px, at 480 to 767px and at 1440px, not on a real phone
- **Scope:** How the plugin looks and works under 768px: phones, and narrow
  browser windows or tablets held upright (480 to 767px). Title bar, messages
  and their buttons, input field, menus and cards, session list, session
  panel, questions, work details, start screen, settings.
- **Related:** spec 0001 row 36 (copies render dsh's stock markup below
  768px) and rows 25, 28; specs 0025 to 0028 (queue, settings, session card,
  the row under the input field).

---

## 1. Summary

Under 768px the plugin gets its own layout: the desktop without its sidebar
column in small windows (rows 1-3), and a phone layout with one title bar, a
bare input field, sheets and a session drawer (rows 4-9).

## 2. Motivation

Owner, 2026-12-23: a UI for small screens and mobile; below 768px the
interface falls back to the native one.

## 3. Current state

- **Below 768px:** dsh's own mobile layout with the plugin's colours, icons and
  brand. Two header rows, an input block of about 130px with counters under
  it, and, on touch screens, a row of buttons under every message. The sidebar
  is a drawer with one-line rows: title cut, age, no state.
- **Why:** spec 0001 row 36. The copies switch on (min-width: 768px), and nine
  blocks of the stylesheet start there.
- **768 to 1100px:** the wide layout already adapts: dsh turns the sidebar into
  a rail at 800px, and the session panel floats over the chat. Not touched.

## 4. Goals / Non-goals

**Goals**

- The conversation gets the screen; controls appear when they are needed.
- Touch targets of at least 44px on phones.
- Everything the desktop offers stays reachable.

**Non-goals**

- An app of its own, gestures beyond tapping and scrolling, offline use.
- The layout from 768px up.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the picks become rows.

## 6. Phasing

- **P1 — Canvas:** phone and small window.
- **P2 — Small window** (rows 1, 2, 10-14): the thresholds move from 768 to 480px. Built.
- **P3 — Phone, main screen** (rows 4, 5) and the buttons under messages on
  touch screens (rows 3, 7, 15). Built.
- **P4 — Phone, sheets** (rows 6, 16, 17): menus, session card, session panel.
  Built.
- **P5 — Phone, sessions, questions, work details, start screen, settings**
  (rows 8, 9, 18-20). Built.
