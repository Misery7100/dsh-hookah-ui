# Spec 0009 — Restyle the dsh-context dashboards and the change-requests card

- **Status:** ✅ Built — P1 canvas approved 2026-12-20 (flat, heatmap A, session tiles B); P2 built; P3 canvas approved (Context and Fleet flat, option A); P4 built 2026-12-20 (rows 16-19)
- **Scope:** CSS restyle of two pieces dsh draws with someone else's styles.
  - **dsh-context**, a third-party plugin: its Insights page (`.lc-ov-page`), its Context and Fleet views (`.lc-root`), its palette, text weights, cards, donuts, ranked lists, session grid and heatmap.
  - **The change-requests card** in the session panel, from dsh's experimental forge package.
  - All rules go in `src/client/styles.css` under `html[data-hookah-ui]`.
  - No package copy and no copy of dsh-context, so its markup and behaviour stay its own.
  - No contract changes.
- **Related:**
  - Spec 0001 row 3: scoping, `hookah-ui-` keyframes, `--hui-*` tokens.
  - Specs 0002 and 0006: the session panel.
  - Canvas https://claude.ai/artifact/K2onByzgkczCh3t5s7oVef, page "0009 · P1 Dashboards & change requests".
  - dsh-context, github.com/bowenliang123/dsh-context, v0.97.0 in the dev profile.
  - `@deepseek-ai/dsh-experimental-client-ui-forge`: `Forge.module.css` and `ChangeRequestOverview.module.css`.

---

## 1. Summary

dsh-context's dashboards take the plugin's look:
- A toned-down, colour-blind-checked palette.
- No bold text.
- Flat sections on the page, with a hairline under each title.
- Larger, thinner donuts with one-line legends.
- Stat figures laid out like a snapshot card.
- Session cards as soft tiles without the last-message line.
- A clay heatmap.
- Ranked lists whose edges fade while there is more to scroll.

The change-requests card loses its bluish fill and its clay and red text. Colour stays only on its status icons and its diff counts.

## 2. Motivation

The owner, 2026-12-20, on the Insights page:
- It does not match the rest of the plugin.
- After the first pass: "isn't it too pale?", and the cards, the breakdown donuts and the session cards bother most.
- On the forge card: "this background is ugly", and "why do we need background fill or hair at all, why not transparent?"
- After pass 2: "too much accent color".

Measured on the stock pages:
- dsh-context uses Tailwind 500s at chroma 0.19–0.27, applied to `:root`.
- 74 of its styles are bold (600–700).
- Its donuts are 96 px, with a three-column legend of two-line rows.
- Its page has 10 px margins.
- The forge card fills with `--dsw-alias-bg-module-platform`, a bluish grey the plugin never set.

## 3. Current state

**dsh-context**
- Its CSS is injected as `<style data-plugin="dsh-context">`. Every class is prefixed `lc-`.
- The Insights page is `.lc-ov-page > .lc-ov-pagescroll > .lc-ov-pagecontent`, which contains:
  - KPI tiles: `.lc-ov-kpis > .lc-stat.lc-ov-kpi`.
  - Breakdown cards: `.lc-ov-stats > .lc-card.lc-col-donut`.
  - Ranked lists: `.lc-ov-tile-body > .lc-ov-tallies > .lc-ov-tally`. The `.lc-ov-tile-body` scrolls.
  - The session grid: `.lc-ov-grid > button.lc-ov-session`.
- Donut sizes are inline styles (96 and 64 px), and so are the donut centre font sizes.
- Series colours are `var(--color-<hue>-500)`.
- Fleet agent hues are computed in JavaScript and set as `--lc-member-hue: hsl(...)`.
- Row stripes come from `body { --lc-list-stripe }`.

**Forge card**
- `li[data-forge-change]` with CSS-module classes `<hash>_change`, `_tinted[data-tone]`, `_rowValue[data-tone]`, `_action` and `_issue`.
- `--forge-card-surface` also draws the ring around overlapping reviewer avatars.

**The plugin**
- `src/client/styles.css` has no rule for either piece.

## 4. Goals / Non-goals

**Goals**

- dsh-context reads as part of the plugin, in both themes.
- Hierarchy comes from size and grey, not weight.
- The forge card sits flat on the panel, and only state carries colour.

**Non-goals**

- No change to dsh-context's markup, data or wording. A layout change goes through CSS grid on its own elements; a component swap would need a copy that tracks its almost daily releases.
- No new colours for Fleet's agents. They are computed in JavaScript, so CSS can only blend them.
- No change to the forge card's behaviour or wording.

## 5. Design

**Values.** Rows 2–13 carry every value. The prototype that rendered the approved canvas is the source of the rules.

**Order.** The rules form one section at the end of `styles.css`, in this order:
1. Palette.
2. Chrome.
3. Insights layout.
4. Session grid.
5. Ranked lists.
6. Text pass.
7. Fleet.
8. Forge card.

**Specificity.**
- A rule that has to beat dsh-context's inline sizes uses `!important`: donut boxes and donut centre text.
- The text pass uses `:where()`, so the targeted rules after it win.

**Failure.** If dsh-context renames a class, the rule stops matching and that part falls back to its stock look. Nothing breaks.

## 6. Tests

- `test/client.test.mjs` already asserts that every rule is scoped under `html[data-hookah-ui]` and that every keyframe is prefixed `hookah-ui-`. The new section passes through that test.
- A new test asserts that the section parses into balanced blocks. A broken `:is()` list once swallowed every later rule.
- Live check on profile `claude-ui`, port 3181:
  - Insights, Context and Fleet, in dark and light, screenshot-compared with the canvas.
  - The forge card on a session with a change request, if one is reachable.

## 7. Out of scope

- dsh-context's `/context` modal and its session-panel card get the same palette and text rules for free. They were not drawn on the canvas.
- Any plugin other than dsh-context.

## 8. Risks

- dsh-context releases almost daily, so class renames will stop rules matching. Accepted: the fallback is its stock look.
- The forge package is experimental, and its classes may change.
  - Mitigation: match the stable `data-forge-change` attribute.
  - Accepted: the class-suffix parts revert to stock.
- `animation-timeline: scroll()` is Chromium-only today.
  - Mitigation: the fade is inside `@supports`, so other browsers show no fade rather than a wrong one.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Approved 2026-12-20: flat, heatmap A, session grid B.
- **P2 — Build.** The rules section in `styles.css`, the parse test, and the live check. Rows 1–13.
- **P3 — Canvas: Context and Fleet flat.** The owner, 2026-12-20, after P2: "Context and Fleet tabs - should be flat". The two views drawn with row 4's flat treatment; what stays a tile (things you click) is the open question. Supersedes row 13's filled cards once approved.
- **P4 — Build P3.** The approved P3 rules in the spec 0009 section of `styles.css`, live check.
