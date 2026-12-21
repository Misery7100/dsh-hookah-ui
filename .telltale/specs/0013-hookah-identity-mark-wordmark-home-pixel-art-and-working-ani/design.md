# Spec 0013 — Hookah identity: mark, wordmark, home pixel art and working animation

- **Status:** ✅ Built 2026-12-21 — P1 canvas approved (logo A1; the sparse home hookah, dots and code in turn; working animation by activity in four groups); P2 built and checked live: hookah mark and wordmark in the sidebar, the home dot-matrix hookah, Think/Look/Do/Delegate animations with a 1 s hold and a 0.2 s swap
- **Scope:** Personal branding for the plugin. The sidebar's whale mark and
  "deepseek" wordmark become a hookah mark and a "hookah" wordmark drawn in
  the same letter style, beside the unchanged HARNESS badge; the home screen
  loses its "Preview" badge and its pixel whale becomes a pixel hookah; the
  orange working dots (spec 0005 G) become a small hookah animation. Modules
  touched: the plugin's own client entry (`src/client/index.jsx`, slot
  occupants) and `src/client/styles.css`. No package copy is added and no
  contract changes. Nothing else that says DeepSeek (model names, settings)
  changes.
- **Related:** spec 0005 (working dots G, rows 8-9); spec 0011 (jump button
  shows the dots while a turn runs); spec 0001 row 6 (no 'Claude' name in
  anything shipped); owner request 2026-12-21 with two screenshots.

---

## 1. Summary

The sidebar reads "[hookah mark] hookah HARNESS". The home screen shows
"Into the Unknown" without the Preview badge, over a dot-matrix hookah that
smokes. Wherever the orange dots showed a turn working, a tiny hookah puffs.

## 2. Motivation

Owner, 2026-12-21: "repurpose this: hookah logo instead of whale; 'hookah'
logo label instead of 'deepseek' in the same style, so it will be 'hookah
harness'; remove 'preview' badge; hookah pixelart on 'new session' screen
instead of jumping whale; hookah animations instead of dot ones we have. All
on separate canvas page to personalize the UI a bit and make it joyful."

## 3. Current state

- `@deepseek-ai/dsh-client-ui-brand-official` fills three slots: the
  sidebar's `sidebar.brand.mark` (`FishLogo`) and `sidebar.brand.name`
  (`BrandWordmark includeMark={false}`, the "deepseek" letters and the
  HARNESS badge, viewBox `26 0 156 24`), both `single` slots, only in the
  official build profile; and the `hoc` slot `conversation.hero.frame` (id
  `pixel-whale`), a canvas under the home screen that plays a 137-frame
  breaching whale (atlas `breach-atlas.webp`, 192 × 108 cells per frame) for
  5.7 s on a click on blank home space, at opacity .18, grayscale, in
  `--dsw-alias-label-secondary`.
- A `single` slot renders its lowest-priority occupant (slots
  `index.ts:815`, default priority 0), and a `hoc` occupant with the same id
  and a lower priority shadows another, so the plugin's client entry can
  replace all three without a package copy.
- The "Preview" badge is `<span className={css.previewBadge}>` beside the
  headline in the conversation package's `EmptyHero.tsx`.
- The working dots (spec 0005 G) are a `::before` with four box-shadow dots
  (`@keyframes hookah-ui-dots`, 1.2 s) in three places in `styles.css`: a
  running tool group's icon, the chat's running row, and the jump button
  while a turn runs (spec 0011 row 3).
- The "deepseek" wordmark's letters: each 10.4 units wide on a 12.03 advance,
  x-height 8.03 to 18.62, ascender from 4.63, stems 2.4 wide, round strokes
  about 2.0 across and 2.12 down; bowls meet stems with a notch (the `d`'s
  bowl stops 1.65 short of its stem at the top).

## 4. Goals / Non-goals

Goals: a mark, wordmark, home art and working animation that read as one
small joyful identity, in dark and light themes, quiet enough for daily use.
Non-goals: renaming dsh anywhere else (window title, settings, model names);
changing the HARNESS badge; sound; a theme of its own.

## 5. Design

### 5.1 Mark
A filled, single-colour hookah glyph in the whale's place and size, drawn in
`currentColor`. Options on the canvas.

### 5.2 Wordmark
"hookah" built from the "deepseek" letters' geometry: `k` copied, `a` the
`d` with its stem cut to x-height, `o` a ring of the bowls' size and stroke,
`h` a stem with an arch whose stroke and radii match the bowls. Same
advance, so the HARNESS badge keeps its gap.

### 5.3 Home
The Preview badge is not shown. A dot-matrix hookah is drawn on the whale's
grid and scale, in the whale's ink and opacity, generated from shapes
instead of an atlas; smoke is dots that drift up the same grid.

### 5.4 Working animation
A hookah in the dots' 16 px box, in the accent colour, at the dots' three
places. Options on the canvas.

### 5.5 P1 — canvas
Page "0013 · P1 Hookah identity": the sidebar brand (before, options, light),
the home screen (before, the pixel hookah live), the working animation
options live at 1× and 4× in context.

## 6. Tests
Unit: the wordmark's glyph boxes and advance. Live (dev profile `claude-ui`,
test session only for anything typed): the sidebar brand in dark and light,
the home screen, each working place, reduced motion.

## 7. Out of scope
The favicon and the browser tab title; the hero brand-mark slot beside the
headline.

## 8. Risks
A hookah is tall and thin; at 16 px its detail can turn to a smudge. The
canvas shows every option at its real size.

## 9. Decisions
See `decisions.yaml` (`telltale show 13`).

## 10. Phasing

- **P1 — canvas.** Every piece at real size; settles the open rows.
- **P2 — build.** Slot occupants, CSS, unit tests and live checks.
