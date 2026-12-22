# Spec 0024 — Material lines and one bar height: quiet edges, a compact account bar, less grid

- **Status:** ✅ Built 2026-12-22 — P1 canvas approved (all A, page "0024 · P1 Quiet lines"); P2 built, reviewed and compared with the canvas on the dev profile
- **Scope:** The strength and width of every line, the account bar at the foot
  of the sidebar, the height of the header and the composer, the room around
  the owner's messages, and the main text grey of the dark theme. Touches the
  token blocks and rules of `src/client/styles.css` and the outlines in the
  package copies. No behaviour changes unless row 2 takes option B.
- **Related:** spec 0023 rows 1, 2, 7, 9 and 11 (four fills, one outline grey,
  the soft open row: reopened here by the owner) and row 6 (red, kept); spec 0001 row 3 (LOCKED, scoping) and row 64 (window
  edges); spec 0017 row 4 (gaps between seats).

---

## 1. Summary

Fills are the reference's seven (row 1), lines are white or black at a
strength that says what they are (rows 1, 6, 8, 9), the account bar, the
header and the composer are 44px (rows 2, 3, 10), and the hover controls use
the room around the owner's messages (row 4).

## 2. Motivation

Owner, 2026-12-22: the reference's borders are thinner or closer to the fills
and read as material; since spec 0023 ours read as a grid. The account bar is
much bigger than the reference's and its border is almost invisible. Later the
same day: use more colours if that works better; the richer palette before the
unification may not have been bad.

## 3. Current state

Pixels of the owner's screenshots (Claude at 2 px per point, dsh at 1.8):

| line | Claude | 0.2.0 | today |
|---|---|---|---|
| sidebar edge | #302f2f, ½ px | #333333, ½ px | #383838, ½ px |
| under the header | #353535, ½ px | #333333, 1 px | #383838, 1 px |
| session panel edge | #303030, ½ px | #333333, 1 px | #383838, 1 px |
| above the account | #3a3a3a, ½ px, edge to edge | #262626, inset | #2a2a2a, inset |
| card on the page | #222222 | #313131 | #383838 |
| divider in the panel | #252525 | #262626 | #2a2a2a |
| composer | #414141 to #3d3d3d | #454545 | #383838 |

- **Fills:** Claude has seven: #191919 page, #1f1f1f sidebar, #252525 the
  user's messages, #2a2a2a hover, pressed buttons and code in text, #303030
  input, #404040 open session. 0.2.0 was within one step of each; spec 0023
  merged them. Its #303030 for inline code also equals the composer's fill, so
  code typed in the composer lost its background.
- **Capture:** the first round's pictures drew half-pixel lines at two device
  pixels, because an emulated pixel ratio rounds borders to whole points.
  Captures use `--force-device-scale-factor` since.
- **Bars:** Claude's header, composer and account bar are 78 to 79 device
  pixels, about 44 px at the owner's zoom. Ours are 48, 48 and 65 px.
- **Gaps:** the hidden hover controls add their own height to the 24 px before
  and after the owner's messages.
- **Text:** Claude's main text is #efefef, ours #e8e8e8.

## 4. Goals / Non-goals

**Goals**

- A line's strength says what it is: a card or divider, an edge between two
  areas, or a control.
- The account bar has the height of the other two bars.

**Non-goals**

- Fills, secondary text and red (spec 0023).
- The chips cut short under the composer (owner: later).

## 5. Design

Waits for P1. Proposed:

Fills are Claude's, listed in §3. Lines are white (light theme: black) at a
strength, so each takes the tone of the fill under it:

| line | dark | light | width |
|---|---|---|---|
| card outline, divider | 4.5 to 5% | 7% | 1 px |
| rail of nested work | 9% | 9% | 1 px |
| sidebar and panel edge | #303030 | #e6e6e6 | ½ px |
| under the header, above the account | 12% | 9% | ½ px |
| buttons, menus, dialogs | 12 to 16% | 10 to 12% | dsh's |
| composer | #3d3d3d | #dedede | 1 px |

Text: #efefef, #9c9c9c, #8e8e8e in dark; light keeps spec 0023's.

## 6. Tests

- The grey test of spec 0023 is replaced: each role has the value of §5.
- Inline code differs from the fill under it on the page, in messages and in
  the composer.
- Real screens against the canvas, in both themes, at 1.8 and 2 px per point.

## 7. Out of scope

- A light reference: there is no light Claude screenshot to measure.

## 8. Risks

- Card outlines this quiet can vanish on a poor display. The fill of what is in
  them and their padding still group the rows.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Settles rows 1-5.
- **P2 — Build.**
