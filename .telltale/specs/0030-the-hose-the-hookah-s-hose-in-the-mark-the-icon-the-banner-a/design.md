# Spec 0030 — The hose: the hookah's hose in the mark, the icon, the banner and the start screen

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A, page "0030 · P1 The hose"); P2 built, reviewed and checked live
- **Scope:** The hose and the mouthpiece in every drawing of the hookah: the
  sidebar's mark, icon.svg (Plugins page, browser tab), both README banners
  and the start screen's dot art with its animation.
- **Related:** spec 0013 rows 3, 5 and 6 (the mark, the dot art and its
  motion); spec 0021 rows 3 to 6 and 8 (icon, banners, art.py).

---

## 1. Summary

The hose becomes an S that passes behind the flask, with the mouthpiece
pointing up at the left (rows 1-5).

## 2. Motivation

Owner, 2026-12-23: the hose looks strange, like a tap; perhaps an S that
outlines the flask from behind, otherwise no hose.

## 3. Current state

- src/client/brand-art.js holds the hose (a 1.3 stroke, HOSE) and the
  mouthpiece (TIP). Everything else draws from it: brand.jsx, pixel-hookah.js
  (which also has the mouthpiece's place, where the puff comes out) and
  art.py beside spec 0021, which writes icon.svg and the banners.

## 4. Goals / Non-goals

**Goals**

- It reads as a hookah at 16, 24 and 36px and as dot art.
- One source for all drawings, as today.

**Non-goals**

- The bowl, tray, stem, flask, the wordmark and the working animations, but for
  the one that shows the mark itself (row 5).

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the pick becomes a row.

## 6. Phasing

- **P1 — Canvas.**
- **P2 — Build** the pick in all places.
