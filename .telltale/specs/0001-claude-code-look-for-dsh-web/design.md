# Spec 0001 — Claude Code look for dsh web

- **Status:** 🚧 In progress — P1–P10 built 2026-12-19; owner live review of P8–P10 pending. P10 is the last phase of this spec: further work gets new specs
- **Scope:** One installable dsh bundle package, `dsh-claude-ui`, that reskins the
  dsh 0.3.0-rc.2 Web client (`dsh web`) to look and behave as close as possible to the
  Claude Code desktop/web app (dark reference: the owner's screenshot of 2026-12-18).
  Covers the token palette, typography, the app shell (left sidebar, conversation
  header, transcript column, composer, right session panel), the blank-session home,
  and the shared menus and dialogs. Each screen is designed on a canvas and approved
  by the owner before any code for it is written. Does not monkey-patch dsh at
  runtime or change installed dsh files; where dsh's layout fights the canvas it ships
  its own copy of the dsh client package that renders it (built from the installed
  dsh's MIT source plus a patch, swapped in by the bundle patch, kept under the stock
  package name; owner decision 2026-12-19, rows 2 and 8). Does not change Host
  behaviour, Session data, tools, or the agent loop, does not ship Anthropic brand
  assets or fonts, and does not target the Electron Desktop build, the TUI, or dsh
  releases other than 0.3.x. No contract changes: the plugin consumes public seams
  (`--dsw-*` tokens, Slots, `ctx.theme`, Loader rows), and a copy keeps every slot,
  service, store and event contract of the package it copies.
- **Related:** dsh install at `~/.npm-global/lib/node_modules/@deepseek-ai/dsh`
  (docs: `docs/subsystems/web-client.md`, `docs/subsystems/slots.md`,
  `docs/subsystems/client-modules.md`, `docs/user/develop/basic/publish.md`);
  slot contract `node_modules/@deepseek-ai/dsh-cordis-client-runner/src/client/slot-catalog.ts`;
  token sheets `node_modules/@deepseek-ai/dsh-client-ui-theme/src/styles/design-platform.css`;
  prior art for an out-of-tree client bundle: `~/Documents/deepseek-harness/default-workspace/dream-skin-fixes/`
  and `~/.dsh/profiles/web/node_modules/dsh-dream-skin/`.

---

## 1. Summary

`dsh-claude-ui` is a dsh bundle whose browser half sets `data-claude-ui` on `<html>`,
installs one scoped stylesheet that rebinds the `--dsw-*` alias tokens to a Claude
Code palette and restyles the shell, registers a few Slot cells (brand, search row,
session status line), and, where the Claude Code layout cannot be reached that way,
runs its own patched copy of the dsh client package that renders the screen (first:
`dsh-client-ui-conversation`, for the one-row header). Disabling the plugin restores
stock dsh without a reload. Work proceeds screen by screen; each phase opens with a canvas.

## 2. Motivation

The owner works daily in Claude Code and wants dsh web to feel the same: same
density, same neutral dark palette, same information placement. Stock dsh 0.3.0-rc.2
differs on every axis (screenshot of a clean profile, 1600×1000, 2026-12-18): a black
`#0d0d0d`-ish canvas, a DeepSeek wordmark and a full-width "New Session" button at the
top of the sidebar, a "Workspaces" header with folder rows and one-line session rows,
a composer with a blue round send button, and a Preview Notice modal on first boot.

## 3. Current state

**Plugin packaging (verified).** A Web plugin is an npm package whose `package.json`
declares `dsh.bundle.patch` (a Loader patch inserting one row) and `dsh.client`
(`platform: "web"`, `inject`, optional `immediately`), and exports a prebuilt
browser bundle at `exports["./client"]`. The Host serves that file verbatim under
`/plugins/??<pkg>/client.js&rev=…`; there is no Host-side compilation
(`dsh-client-modules/README.md#build-requirements`). The bundle registers itself:

```js
window.__ModuleLoader__.load({
  id: 'dsh-claude-ui',
  factory: require => { /* CJS body */ return module.exports },   // { inject, apply }
  meta: () => ({ stylesheets: { 'x.css': { text: context => `…` } } }), // optional
})
```

`require` answers the shared baseline: `react`, `react/jsx-runtime`, and the
`/client` faces of `ui-slots`, `ui-primitives`, `ui-dockkit`; anything else must be
listed in `dsh.client.external`. Installation is `dsh plugin --profile <p> add <path>`,
which appends the package to `dsh.profile.bundles`. Engine gating reads
`engines.dsh`.

**Theme.** `dsh-client-ui-theme` owns the palette as `--dsw-*` custom properties
resolved on `body` (`--dsw-alias-bg-base`, `-bg-layer-1..3`, `-label-primary`,
`-label-secondary`, `-label-tertiary`, `-border-l1..l4`, `-brand-primary`,
`-button-primary-fill`, `-button-info-fill`, …), plus font tokens
`--dsh-font-family-text`/`-code` and `--dsh-content-font-size` (default 14 px).
Light/dark is `body[data-ds-dark-theme]`. `ctx.theme.register()` accepts a
third-party theme id with alias overrides and icon replacements.

**Shell slots (from the slot catalog, 151 keys).** Left column `sidebar` (single) with
`sidebar.brand.mark|name`, `sidebar.session.action` (hoc, New-session row),
`sidebar.panellist` (list: Plugins, Automation tasks, More), `sidebar.workspaces`
(single: header, search, grouped session list), `sidebar.session.row.leading|trailing`
(list), `sidebar.settings`, `sidebar.footer.action`. Centre `main[key=conversation]` →
`conversation.header` → `conversation.session.header` (+ `.actions`, `.utilities`,
`.corner`). Transcript `conversation.chat.flow` → `conversation.chat.node` keyed by
`user | steering | assistant-step | tool-call | command-input | command | turn-tail`.
Composer `conversation.composer.bar` with `conversation.input.left|right|model|
permission|plan|placeholder`, `conversation.composer.dock` (list, below the card),
`conversation.input.dock` (list, above). Right column `rightbar` /
`conversation.chat.aside` (SessionPanel with `conversation.session.panel.section`
list; shipped section `environment`). Home: `conversation.hero.*`.

**Target (reference screenshot, 2000×1371, sampled).** Neutral dark, no warm tint:

| Role | Value |
|---|---|
| main canvas, right panel | `#181818` |
| sidebar | `#1f1f1f` |
| selected sidebar row | `#404040` |
| user bubble, secondary buttons | `#252525` |
| composer fill | `#303030` |
| hairlines | `#262626` |
| primary text | `#e8e8e8` |
| secondary text (activity lines, section headers, idle subtitles) | `#9b9b9b` |
| placeholder | `#8b8b8b` |
| accent (spinner, live dots) | `#d17b5f` |
| diff added / removed text | `#6ab472` / `#dd9d9a` |
| usage meter | `#f7b316` |

## 4. Goals / Non-goals

**Goals**

- Side-by-side with the reference at 1600×1000, a reader identifies the same layout
  regions in the same places with the same palette.
- Every dsh feature that exists today stays reachable (no hidden controls without a
  replacement entry point).
- Disable → stock dsh, live, no reload.
- Works installed next to the owner's other non-skin plugins.

**Non-goals**

- Features Claude Code has and dsh lacks (Remote Control, Create PR, Outputs count)
  are not invented; their positions show the nearest dsh feature or stay empty.
- Pixel identity with Anthropic's app: fonts and brand glyphs differ by design (row 6).

## 5. Design

### 5.1 Package

```
dsh-claude-ui/
  package.json        dsh.bundle + dsh.client, engines.dsh ">=0.3.0-rc.2 <0.4.0"
  cordis.patch.yml    - insert: [{ id: claude-ui, name: dsh-claude-ui }], plus per copy:
                      the stock row disabled and '<row>-copy' inserted, both guarded (row 37)
  index.js            Host face: export function apply() {}
  src/client/…        JSX components + styles.css
  build.mjs           esbuild → CJS → ModuleLoader wrapper → lib/client.js; then the copies
  lib/client.js       built, committed (installs without a build step)
  patches/<pkg>.patch the plugin's changes to a copied dsh package, committed
  forks/<pkg>/        built copy (package.json, lib/, locale, LICENSE, upstream.json), not committed
  .forks/<pkg>/       work tree: git repo of the installed package + uncommitted edits, not committed
  test/               node --test: bundle scope, status line, copies
```

### 5.2 Layering

1. **Scope.** `apply` sets `document.documentElement.dataset.claudeUi = ''` in a
   `ctx.effect` and removes it on dispose. Every rule in `styles.css` is under
   `html[data-claude-ui]`.
2. **Tokens.** `html[data-claude-ui] body[data-ds-dark-theme]` rebinds the alias
   tokens to §3's table; a light block mirrors Claude Code light.
3. **Structure CSS.** Spacing, radii, widths, hidden chrome; selectors use `data-slot`
   / `data-slot-item` / `data-plugin` attributes, which dsh documents as stable
   (`slots.md#slot-style-ownership`), and never hashed class names.
4. **Slot cells.** Small additions (brand, search row, status line); each one logged
   in its phase.
5. **Package copies.** Where dsh's markup fights the canvas, a patched copy of the
   dsh client package that renders it (rows 8, 32–39). The copy's changes are markup,
   CSS modules and copy text only; below 768 px it renders dsh's stock markup.

### 5.3 Screens (one phase each, canvas first)

| Screen | Claude Code element | dsh seat |
|---|---|---|
| Sidebar | title row + nav list (New, Search, Plugins, More); folder groups with chevron; two-line session rows (title + status, subtitle + repo); account footer | `sidebar.*`, `sidebar.workspaces`, row slots |
| Conversation | header `title ···` + right icons; 760 px column; right-aligned user bubble; grey activity lines; "Ran N commands ›" groups; edited-files card with +/− | `conversation.session.header.*`, `conversation.chat.node` |
| Composer | rounded `#303030` card, `+` left, mic + send/stop right; meta row below: folder · branch left, model + meter right | `conversation.composer.bar`, `.input.*`, `.composer.dock` |
| Right panel | Environment / Outputs / Changes sections | `conversation.chat.aside`, `conversation.session.panel.section` |
| Home & overlays | blank session, menus, dialogs, settings | `conversation.hero.*`, theme menu tokens |

## 6. Tests

- `node --test` on the build wrapper: the built `lib/client.js` evaluates in a stub
  `window.__ModuleLoader__` and yields `{ inject, apply }`.
- Pure logic (tool-call grouping) gets one unit test in its phase.
- Visual: each phase ends with a headless-Chromium screenshot of profile `claude-ui`
  at 1600×1000 placed next to the phase canvas; the owner accepts it.

## 7. Out of scope

- Electron Desktop: its profile is managed by the Desktop app; revisit after Web is done.
- Mobile layout below 768 px: kept stock-functional, not restyled; revisit on request.
- Coexistence with `dsh-dream-skin`: two skins rebinding the same tokens fight; see row 7.

## 8. Risks

- **Undocumented DOM.** Structure CSS that reaches below `data-slot` attributes breaks on
  dsh upgrades. Mitigation: `engines.dsh` caps at <0.4.0; screenshot check per phase.
- **Slot replacements shadow shipped UI** and may hide features dsh adds later.
  Mitigation: prefer additive list ids; each replacement listed in its phase log.
- **Fidelity vs. brand.** "As close as possible" stops at Anthropic's logo and fonts.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Foundation.** Canvas: palette + type sheet and the full shell at a glance.
  Code: package scaffold, build, install into profile `claude-ui`, token layer for
  dark and light. Settles rows 4, 5, 10; decides row 7.
- **P2 — Sidebar.** Canvas, then sidebar structure and session rows.
- **P3 — Conversation.** Canvas, then header, transcript column, tool groups.
- **P7 — Package copies (runs after P3, before P4).** No canvas: the build that copies a dsh client package from the installed dsh, applies `patches/<package>.patch`, and swaps it in through the bundle patch (row 8); first copy `dsh-client-ui-conversation`, with the P3 header rebuilt as one row in the copy and its CSS workaround removed.
- **P4 — Composer.** Canvas, then composer card and meta row.
- **P5 — Right panel.** Canvas, then session panel sections.
- **P6 — Home & overlays.** Canvas, then hero, menus, dialogs, settings.
- **P8 — Owner feedback, round 1.** No canvas: fixes the owner specified on live review (2026-12-19) against the approved canvases and Claude Code screenshots. Home meta row chips shrink instead of overlapping the model; a hairline under the conversation header and Claude's edge grey on the sidebar; session rows show only `···` on hover and no scrolling title; menus with grey icons and 32px rows as the P6 canvas drew; the send square takes the accent; the session panel reserves its column only while it docks.
- **P9 — Icons.** Canvas, then an icon set closer to Claude Code through ui-theme's icon replacements.
- **P10 — Markdown and composer layout.** Canvas (approved 2026-12-19), then: the docked composer stays one row while the draft fits one line and switches to two rows (the draft at full width, + and send under it) once it wraps; live Markdown in the composer, built into the conversation copy (not the third-party dsh-composer-live), with the typed text sent unchanged; rendered Markdown in the owner's own messages. The last phase of this spec: later work gets new specs.
