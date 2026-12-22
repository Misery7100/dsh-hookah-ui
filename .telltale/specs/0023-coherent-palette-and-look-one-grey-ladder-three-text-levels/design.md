# Spec 0023 — Coherent palette and look: one grey ladder, three text levels, one selected row

- **Status:** ✅ Built 2026-12-22 — P1 canvas approved (1A 2A 3A 4A 5A 6B, page "0023 · P1 Palette and look"); P2 built, reviewed and checked on the dev profile
- **Scope:** An audit of every colour, line, text size and weight the restyled
  client draws, and one set of values in place of the near-duplicates it
  found. Touches the token blocks and a few rules of `src/client/styles.css`
  and the copies' own outline colours. No layout or behaviour changes, no
  contract changes.
- **Related:** spec 0001 row 5 (dark roles sampled from the reference) and row
  3 (LOCKED, scoping); specs 0005 (status colours), 0009 (dsh-context), 0010
  row 4 (no bold), 0017 (trace table); spec 0022 (the comparison method).

---

## 1. Summary

Each theme has four fills, two line greys, three text levels and one red
(rows 1, 6-9, 11). The open session and the open page share a fill (row 2),
trace chevrons and Plugins tags go quiet (rows 3-4), small print is 12px
(rows 5, 10), and dsh-context's pages stand on the page fill (row 12).

## 2. Motivation

Owner, 2026-12-22: check that everything is uniform as it should be, and
whether the look can improve.

## 3. Current state

Computed styles of every visible element in 14 states, 2026-12-22:

- **Fills:** ten greys in dark and nine in light. Seven of the dark ones lie
  between #252525 and #313131. The open page (white at 8%) and the open
  session (#404040) differ.
- **Lines:** four greys in each theme for dividers and outlines.
- **Text:** the second and third level are 16 steps apart in dark (#9b9b9b,
  #8b8b8b). The third level in light, #858585, has a contrast of 3.7 on the
  page, under the 4.5 floor for small text.
- **Status:** two reds in each theme. Dark: #dd9d9a for deleted lines, failed
  commands and Uninstall, #ef5350 for failed sessions and jobs and a context
  over 90% full. Light: #c0392b and #d1242f.
- **Sizes:** code is 11px in diffs, 12px in paths, 12.25px inline; the session
  panel's statistics are 10 and 11px.
- **Edges:** sidebar text starts at 19px (label), 20px (workspaces) and 21px
  (sessions); the session panel's dividers reach 6px past its text.
- **Other:** step chevrons are drawn heavier than the trace lines'; the accent
  colours every "Experimental" tag; Context Insights' figures are 600.

## 4. Goals / Non-goals

**Goals**

- Four fills, two lines, three text levels, one of each status colour per theme.
- One look for whatever is open or selected in the sidebar.

**Non-goals**

- dsh-context's chart colours (spec 0009, checked for colour blindness).
- Spacing and layout.

## 5. Design

Values picked in P1:

| | dark | light |
|---|---|---|
| page | #181818 | #ffffff |
| sidebar, code | #1f1f1f | #f7f7f7 (and the composer) |
| messages, menus, hover | #262626 | #f0f0f0 |
| composer, inline code, open row | #303030 | #e6e6e6 (not the composer) |
| dividers | #2a2a2a | #e8e8e8 |
| outlines | #383838 | #d9d9d9 |
| text | #e8e8e8, #a0a0a0, #868686 | #1f1f1f, #5f5f5f, #737373 |
| red (row 6) | #ee6560 | #c0392b |

The tints behind deleted lines and red rows stay dsh's: a tint mixed from the
new red reads brown. Tags that say failed or deprecated keep their colour
under row 4.

## 6. Tests

- A test that the token blocks use only the ladder's greys.
- The computed-style comparison of spec 0022 §6, reading the differences.

## 7. Out of scope

- The chips under the composer that get cut short (owner: later).

## 8. Risks

- A colour read from a stock dsh token the plugin does not set stays as it is.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Settles rows 1-6.
- **P2 — Build.**
