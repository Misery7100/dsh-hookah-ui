# Spec 0004 — Hardening pass for the Claude Code look

- **Status:** ✅ Built — P1–P4 done 2026-12-20; renamed to dsh-hookah-ui. Waits on the owner renaming the GitHub repository (p4#4), then origin and the local folder follow
- **Scope:** Checks and fixes the look that specs 0001–0003 built, without
  adding screens: the light theme on every restyled screen, the live checks
  nobody has run yet (plan review card, question review card, hover states),
  a warning and a rehearsed procedure for a dsh update, and the rename the
  owner planned once the look is done. Touches `src/client/styles.css`, the
  three package copies through their patches, `index.js`, `build.mjs` (only
  if the rehearsal finds a gap), `README.md` and the package manifest. No
  contract changes; dsh itself is never modified.
- **Related:** specs 0001 (look, rows 3, 8 and 36), 0002 (owner round 2),
  0003 (question card); `build.mjs`; `cordis.patch.yml`; `README.md` § Package
  copies.

---

## 1. Summary

Four phases. P1 puts every restyled screen through the light theme and fixes
what only dark was tuned for. P2 runs the checks the earlier phases left
"not checked live" and fixes what they find. P3 makes a dsh update visible
(a startup warning when the package copies no longer match the installed
dsh) and rehearses the existing rebuild path against a simulated newer dsh.
P4 renames the repository and package to a name the owner picks, and marks
spec 0001 done.

## 2. Motivation

- **Light theme:** every screen since spec 0001 P1 was tuned and measured on
  dark only. Spec 0003 P1 and the 2026-12-20 fixes list "light theme" under
  "not checked live". Several rules carry literal tints that are white on
  dark (for example `rgb(255 255 255 / 9%)` for `--cui-qline`); any such
  literal outside a theme block would draw a light line on a light page.
- **Unchecked live:** the plan review card needs plan mode; the question
  review card could not be opened (no review button on answered questions in
  this dsh); hover was not emulated by the one-session test runner
  (`cdp-steps.mjs`), so the question card's option rows and other hovers
  were never measured.
- **dsh updates:** `cordis.patch.yml` runs each copy only while
  `forks/<pkg>/upstream.json` names the installed dsh version, and otherwise
  keeps the stock package. A dsh update therefore turns the composer, session
  panel and question card back to stock with no message anywhere. The
  rebuild path (`npm run build`: new work tree, `git apply --reject`, stop on
  a `.rej`) is documented in `README.md` but has never been run against a
  version other than 0.3.0-rc.2.
- **Rename:** the owner chose to keep "claude" in the name while building
  (spec 0001 row 6, option A) and to rename once the look is done.

## 3. Current state

- Theme: dsh's `ui-theme` resolves `light`, `dark` or `system`
  (`prefers-color-scheme`) and marks dark with `body[data-ds-dark-theme]`.
  The plugin's token blocks are `html[data-claude-ui] body` (light) and
  `html[data-claude-ui] body[data-ds-dark-theme]` (dark) in
  `src/client/styles.css`. The owner's profile is set to dark.
- Copies: `build.mjs` FORKS (dsh-client-ui-conversation,
  dsh-client-ui-session-panel, dsh-client-ui-user-questions); work trees in `.forks/<pkg>`,
  patches in `patches/<pkg>.patch`, outputs in `forks/<pkg>` with
  `upstream.json` `{ manifest, version }`. `DSH_ROOT` overrides where the
  build finds dsh. `npm test` runs `build.mjs --check`, which fails when a
  copy, a patch or `lib/client.js` is stale.
- Server face: `index.js` exports an empty `apply()`.
- Test tooling (session scratchpad, not in the repo): `cdp.mjs` (one page,
  `HOVER` emulation), `cdp-steps.mjs` (one browser session over several
  steps, no hover).

## 4. Goals / Non-goals

**Goals**

- Every screen in §5.1 reads correctly in light: no dark-only tint, text
  contrast at least what dsh's own light theme gives the same role.
- Each P2 check is run live, and each finding is fixed or logged.
- After a dsh update the owner sees, at dsh startup, that the copies are off
  and what to run.
- The rebuild path is shown to work on a clean update and to stop with a
  usable message on a conflicting one.
- The repo and package carry the owner's chosen name.

**Non-goals**

- New screens or restyles beyond fixing what P1–P2 find: a screen audit is
  the owner's option 2, a later spec.
- A Claude light-theme reference: none was captured; light follows the
  approved P1 canvas tokens and dsh's own light roles.
- Automatic patch merging beyond what `git apply` gives.

## 5. Design

### 5.1 Light theme (P1)

Screens, at 1600×1000 in the test browser: home (new session), a session
with replies, the owner's bubbles, code blocks, quotes and tool groups,
the composer and its meta row, the model, permission and preset menus, the
sidebar (rows, menus, status dots), the docked session panel (status icons),
the question card, the settings dialog. Light is shown in the test page only
(row 2), never by changing the profile's theme setting, which the owner's
open dsh shares. Each finding is fixed in a theme block or by turning a
literal into a token with a light value (row 3). Dark is re-measured on the
same elements afterwards and must not change.

### 5.2 Live checks (P2)

Plan review card: a plan-mode run in the test-3 "Greeting" session, which
the owner allows for test runs. Question review card: find what opens it in
this dsh; if nothing does, log it as not reachable. Hover, measured with the
one-page runner's hover emulation on: sidebar session and nav rows, composer
chips and meta row items, menu items, question option rows, session panel
rows, header buttons. Each hover is checked against the owner's rule from
2026-12-20 where it applies (background fill only, text colour unchanged).

### 5.3 dsh updates (P3)

`index.js` `apply()` reads each `forks/<pkg>/upstream.json` and the version
in its `manifest`; on any mismatch, or a missing copy, it warns once at
startup with the message in row 6. Rehearsal: a scratch clone of the repo,
`DSH_ROOT` pointing at a fake dsh root whose `node_modules` links every real
package except the copied ones, which are real copies with a bumped
version; case A changes nothing else, case B changes a line one patch hunk
touches. Expected: A rebuilds and `upstream.json` names the new version;
B stops naming the `.rej` and leaves the patch unchanged. Anything else is
fixed in `build.mjs` and logged. `README.md` gets the procedure as tested.

### 5.4 Rename (P4)

The new name comes from the owner (row 8). What it covers follows row 9.
Spec 0001's Status line is set to built.

## 6. Tests

- `npm test` after each phase; the bundle test keeps every rule under
  `html[data-claude-ui]`.
- P1: computed colours on the listed elements in light, and the same
  elements in dark before and after.
- P2: the live runs named in §5.2.
- P3: the startup warning is checked by running `apply()` against a copy
  whose `upstream.json` names another version; the rehearsal cases A and B.
- Not tested: a real dsh update (none is out); the GitHub rename beyond
  `git remote -v` and one fetch.

## 7. Out of scope

- The screen audit, Search, Electron and narrow screens: the owner's options
  2–4 of 2026-12-20, each a later spec.

## 8. Risks

- Flipping the theme attribute in the test page may not repaint everything
  dsh's theme service would; where a screen disagrees with a real switch,
  the owner's check in their own dsh decides.
- A plan-mode run may not produce a plan review card on the first prompt;
  the run is repeated with a more explicit prompt, at most three times.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Light theme.** Rows 1–3. No dependencies.
- **P2 — Live checks.** Rows 4–5. No dependencies.
- **P3 — dsh updates.** Rows 6–7. No dependencies.
- **P4 — Rename and close-out.** Rows 8–9. Waits on the owner's name.
