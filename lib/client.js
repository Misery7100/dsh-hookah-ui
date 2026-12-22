window.__ModuleLoader__.load({
  id: 'dsh-hookah-ui',
  factory: require => {
    var module = { exports: {} }, exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react2 = require("react");

// src/client/styles.css
var styles_default = `/* dsh-hookah-ui token layer (spec 0001, P1). Every rule is scoped under
   html[data-hookah-ui] (row 3), so removing the attribute restores stock dsh. */

/* Fonts: the -default stacks, so a font chosen in Settings still wins (p1#4). */
html[data-hookah-ui] {
  --dsh-font-family-text-default: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  /* No bare monospace tail: Windows CJK would fall back to SimSun (p1#17). */
  --dsh-font-family-code-default: ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, Consolas, 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei';
}

/* Untinted ramp: dsh's greys carry a blue cast; same lightness, no tint (p1#2). */
html[data-hookah-ui] body {
  --dsw-static-neutral-bluish-00: #ffffff;
  --dsw-static-neutral-bluish-50: #fafafa;
  --dsw-static-neutral-bluish-55: #f7f7f7;
  --dsw-static-neutral-bluish-60: #f6f6f6;
  --dsw-static-neutral-bluish-75: #f3f3f3;
  --dsw-static-neutral-bluish-90: #f0f0f0;
  --dsw-static-neutral-bluish-100: #eeeeee;
  --dsw-static-neutral-bluish-150: #ececec;
  --dsw-static-neutral-bluish-200: #e5e5e5;
  --dsw-static-neutral-bluish-300: #d2d2d2;
  --dsw-static-neutral-bluish-310: #d1d1d1;
  --dsw-static-neutral-bluish-400: #b1b1b1;
  --dsw-static-neutral-bluish-500: #9c9c9c;
  --dsw-static-neutral-bluish-600: #858585;
  --dsw-static-neutral-bluish-700: #656565;
  --dsw-static-neutral-bluish-750: #454545;
  --dsw-static-neutral-bluish-800: #363636;
  --dsw-static-neutral-bluish-850: #2c2c2c;
  --dsw-static-neutral-bluish-875: #232323;
  --dsw-static-neutral-bluish-900: #1b1b1b;
  --dsw-static-neutral-bluish-950: #151515;
  --dsw-static-neutral-bluish-1000: #111111;

  /* Light roles (P1 canvas, proposed set). */
  --dsw-alias-bg-base: #ffffff;
  --dsw-specific-sidebar-fill: #f7f7f7;
  --dsw-alias-bg-layer-2: #f0f0f0;
  --dsw-specific-bubble: #f0f0f0;
  --dsw-specific-input-major: #f4f4f4;
  --dsw-specific-sidebar-nav-item-active: #e6e6e6;
  --dsw-specific-sidebar-nav-item-active-accent: #e6e6e6;
  --dsw-alias-border-l1: #ebebeb;
  --dsw-alias-label-primary: #1f1f1f;
  --dsw-alias-label-secondary: #6b6b6b;
  --dsw-alias-label-caption: #6b6b6b;
  --dsw-alias-brand-primary: #c4633f;
  --dsw-alias-button-primary-fill: #1f1f1f;
  --dsw-alias-button-info-fill: #c4633f;
  --dsw-alias-button-info-hover: #b05634;
  --dsw-alias-file-diff-added-marker: #2b7d36;
  --dsw-alias-file-diff-deleted-marker: #c0392b;
  --dsw-alias-state-success-primary: #2b7d36;
  --dsw-alias-state-error-primary: #c0392b;
  /* Plugin-own roles (P2 canvas). */
  --hui-hover: #ededed;
  --hui-selected: #e6e6e6;
  --hui-selected-meta: #4f4f4f;
  --hui-amber: #a16207;
  --hui-red: #d1242f;
  /* Spec 0005 row 5: unread dots and the Recommended tag. */
  --hui-blue: #2563eb;
  --hui-blue-tint: rgba(37, 99, 235, 0.10);
  --hui-rail: #e0e0e0;
  /* P6 overlays: one accent instead of DeepSeek blue, solid menus and toasts. */
  --dsw-alias-link: var(--dsw-alias-brand-primary);
  --dsw-alias-state-business-primary: var(--dsw-alias-brand-primary);
  --dsw-alias-toast-action: var(--dsw-alias-brand-primary);
  --dsw-menu-surface-fill: #ffffff;
  --dsw-menu-backdrop-filter: none;
  --dsw-alias-menu-group-header-fill: #ffffff;
  --dsw-alias-tooltip-bg: #1f1f1f;
  --dsw-alias-tooltip-label: #ffffff;
  --dsw-alias-toast-bg: #ffffff;
  --dsw-alias-toast-label: #1f1f1f;
  --hui-menu-line: #e6e6e6;
  --hui-dialog: #ffffff;
  --hui-mark: #a3a3a3;
  --hui-icode: #e8e8e8;
  --hui-fence: #e6e6e6;
  --hui-qline: rgb(0 0 0 / 10%);
  --dsw-alias-state-business-tertiary: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, #ffffff);
}

/* Dark roles, sampled from the reference screenshot (row 5). */
html[data-hookah-ui] body[data-ds-dark-theme] {
  --dsw-static-neutral-bluish-60: #fafafa;
  --dsw-alias-bg-base: #181818;
  --dsw-specific-sidebar-fill: #1f1f1f;
  --dsw-alias-bg-layer-2: #252525;
  --dsw-specific-bubble: #252525;
  --dsw-specific-input-major: #303030;
  --dsw-specific-sidebar-nav-item-active: #404040;
  --dsw-specific-sidebar-nav-item-active-accent: #404040;
  --dsw-alias-border-l1: #262626;
  --dsw-alias-label-primary: #e8e8e8;
  --dsw-alias-label-secondary: #9b9b9b;
  --dsw-alias-label-tertiary: #8b8b8b;
  --dsw-alias-label-caption: #9b9b9b;
  --dsw-alias-brand-primary: #d17b5f;
  --dsw-alias-button-primary-fill: #e8e8e8;
  --dsw-alias-button-info-fill: #d17b5f;
  --dsw-alias-button-info-hover: #bf6c51;
  --dsw-alias-file-diff-added-marker: #6ab472;
  --dsw-alias-file-diff-deleted-marker: #dd9d9a;
  --dsw-alias-state-success-primary: #6ab472;
  --dsw-alias-state-error-primary: #dd9d9a;
  --hui-hover: #2a2a2a;
  --hui-selected: #404040;
  --hui-selected-meta: #b0b0b0;
  --hui-amber: #d99f38;
  --hui-red: #ef5350;
  --hui-blue: #78a9ee;
  --hui-blue-tint: rgba(120, 169, 238, 0.14);
  --hui-rail: #333333;
  --dsw-menu-surface-fill: #262626;
  --dsw-alias-menu-group-header-fill: #262626;
  --dsw-alias-tooltip-bg: #000000;
  --dsw-alias-tooltip-label: #e8e8e8;
  --dsw-alias-toast-bg: #262626;
  --dsw-alias-toast-label: #e8e8e8;
  --hui-menu-line: #333333;
  --hui-dialog: #1f1f1f;
  --hui-mark: #7a7a7a;
  --hui-icode: #383838;
  --hui-fence: #1f1f1f;
  --hui-qline: rgb(255 255 255 / 9%);
  --dsw-alias-state-business-tertiary: color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, #181818);
}

/* ---- P2 sidebar. Wide sidebar only: the 56 px rail keeps its stock layout.
   Hooks are data and aria attributes and child positions, never hashed
   classes (row 8, p2#5). ---- */

@keyframes hookah-ui-pulse { from { opacity: .35 } to { opacity: 1 } }

/* Below 768 px dsh shows its mobile drawer, kept stock (\xA77). */
@media (min-width: 768px) {

/* New session: a plain nav row like Plugins, Automation tasks and More
   (spec 0002 row 5: no Search row). */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) div:has(> [data-slot="sidebar.session.action"]) {
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
  margin-bottom: 2px;
}
/* Spec 0002 row 7: the sidebar's top row is the header's 48 px row, brand
   and collapse button centred on it. */
/* Web layout only: dsh desktop's macOS top strip (two drag rows) and Windows
   titlebar keep their own top rows. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])):not(:has([data-window-drag] + [data-window-drag])) [data-window-drag]:not([data-windows-titlebar] *) {
  box-sizing: border-box;
  height: 48px;
  min-height: 48px;
  margin-top: -6px;
  /* Owner, 2026-12-20: breathing room between the brand and the nav rows. */
  margin-bottom: 12px;
  padding-block: 0;
  align-items: center;
}
/* Collapsed rail: the same 48 px top row, its toggle level with the header. */
html[data-hookah-ui] [data-slot="sidebar"]:has([data-collapsed="true"]):not(:has([data-window-drag] + [data-window-drag])) [data-window-drag]:not([data-windows-titlebar] *) {
  box-sizing: border-box;
  height: 48px;
  min-height: 48px;
  margin-top: -18px;
  align-items: center;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  height: auto;
  min-height: 32px;
  /* Same box as the nav rows below (they sit 4 px further out). */
  margin-inline: -4px;
  padding: 6px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-weight: 400;
  line-height: 20px;
  cursor: pointer;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button svg {
  width: 16px;
  height: 16px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button span {
  justify-content: flex-start;
  gap: 10px;
  width: auto;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button:hover,
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > *:hover {
  background: var(--hui-hover);
}

/* Plugins, Automation tasks, More: same 2 px rhythm as the rows above. */
/* The scrollport clips its content, so the nav must start inside it: move
   the scrollport up instead of pulling the nav above its top edge, or the
   first row's hover box loses its top 4 px. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-scrollport] {
  margin-top: -4px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-scrollport] > nav {
  margin-top: -8px;
}
/* The session list fills the sidebar below the nav instead of hugging its
   rows. Hugging, the list box shrinks the moment a workspace or family
   collapses, so rows still gliding up from below are clipped at its new edge
   and the list turns scrollable for the glide: "Ungrouped" blinks out and back
   (owner 2026-12-20). Past one viewport the section is still capped at 100cqh
   and the nav scrolls away first, as stock. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-scrollport] {
  grid-template-rows: 8px max-content 2px minmax(max-content, 1fr);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.workspaces"] > :has(> [data-sidebar-list-area]) {
  flex-grow: 1;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > * {
  border-radius: 8px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > * > button:first-child {
  /* The button fills its 32 px row, so the label centres in the hover box
     (spec 0002 p1#14, owner: shorter rows). */
  min-height: 32px;
  padding-block: 5px;
  gap: 10px;
  border-radius: 8px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > * > button:first-child:hover {
  background: transparent;
}

/* Workspaces label; its icons show on hover, keyboard focus or open search. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header] {
  margin-top: 16px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header] > span:first-child {
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header] > :not(:first-child) {
  opacity: 0;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header]:is(:hover, :focus-within, :has([aria-expanded="true"])) > * {
  opacity: 1;
}

/* Workspace rows: grey group label, chevron after the name, no folder. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) {
  height: auto;
  min-height: 34px;
  padding-top: 12px;
  padding-bottom: 4px;
  gap: 4px;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(1) {
  display: none;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(2) {
  display: inline-flex;
  order: 2;
  width: 12px;
  color: inherit;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(2) svg {
  display: none;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(2)::before {
  content: '';
  width: 5px;
  height: 5px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: translateX(-1px) rotate(-45deg);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"])[aria-expanded="true"] > :nth-child(2)::before {
  transform: translateY(-2px) rotate(45deg);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(3) {
  order: 1;
  flex: 0 1 auto;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(3),
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(3) * {
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
  color: inherit;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="workspace:"], [data-hui-row="workspace"]) > :nth-child(4) {
  order: 3;
  margin-left: auto;
}

/* Session rows: two lines (title + dot, status line); actions replace the dot. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  grid-template-areas: "title pin act" "meta meta meta";
  align-items: center;
  column-gap: 8px;
  height: auto;
  min-height: 34px;
  padding: 7px 10px;
  border-radius: 8px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]):hover {
  background: var(--hui-hover);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"])[aria-selected="true"] {
  background: var(--hui-selected);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(1) {
  /* The dot and the \xB7\xB7\xB7 button share the corner cell and swap in place
     (owner 2026-12-20): the cell is the button's 24 px and, like the
     button, reaches 4 px into the row's end padding. */
  grid-area: act;
  display: flex;
  align-items: center;
  width: 24px;
  margin-right: -4px;
  justify-content: center;
  justify-self: end;
}
/* The pin takes the corner (owner 2026-12-20), or sits just before the dot
   when the row has one; an empty status cell gives the corner up. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > [data-hui-pin] {
  grid-area: act;
  display: flex;
  justify-content: center;
  width: 24px;
  margin-right: -4px;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]):has(> :nth-child(1) [data-state]) > [data-hui-pin] {
  grid-area: pin;
  width: auto;
  margin-right: 0;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(1):not(:has([data-state])) {
  display: none;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(2) {
  grid-area: title;
  margin: 0;
  /* 14/12px (owner 2026-12-20): rows keep 20/18 lines. */
  font-size: 14px;
  line-height: 20px;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(3) {
  grid-area: meta;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"])[aria-selected="true"] > :nth-child(3) {
  color: var(--hui-selected-meta);
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(3) > :first-child {
  display: none;
}
html[data-hookah-ui] [data-hookah-ui-status] {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(4) {
  grid-area: act;
  justify-self: end;
}
/* P8 (owner): hover shows only the \xB7\xB7\xB7 menu, which holds Pin/Unpin and
   Archive; dsh's own archive and pin hover buttons stay hidden, other
   plugins' row actions still show. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) [data-slot="sidebar.workspaces.session.row.action"] > [data-plugin="@deepseek-ai/dsh-client-ui-workspace"] > * {
  display: none;
}
/* P8 (owner): titles keep their ellipsis; dsh's hover marquee would slide
   the start of the title out of view. */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(2)[data-marquee] {
  text-overflow: ellipsis;
  mask-image: none;
  animation: none;
}
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]) > :nth-child(2)[data-marquee] > * {
  display: inline;
  animation: none;
  transform: none;
}
@media (hover: hover) {
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]):is(:hover, [aria-selected="true"], :has([aria-expanded="true"]:not([data-hui-family]))) > :is(:nth-child(1), [data-hui-pin]),
html[data-hookah-ui][data-input-modality="keyboard"] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"]):focus-within > :is(:nth-child(1), [data-hui-pin]) {
  display: none;
}
/* The open session's row always shows its \xB7\xB7\xB7 button (owner 2026-12-20). */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) :is([data-row-key^="session:"], [data-hui-row="session"])[aria-selected="true"] > :nth-child(4) {
  display: inline-flex;
}
}

/* Status dots (spec 0005 row 7): running pulses grey, unread blue, failed
   red, waiting for the user amber (solid, like the others), and the row's
   status line turns amber with it. */
/* One solid 7px dot for every state (owner 2026-12-20: 8px felt big), in
   the rows and in their hover cards. */
html[data-hookah-ui] [data-hui-hover] [data-state],
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state] {
  width: 7px !important;
  height: 7px !important;
  margin: 0 1.5px;
  border-radius: 50%;
  corner-shape: round;
}
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state] {
  margin: 0;
}
html[data-hookah-ui] [data-hui-hover] [data-state]::after,
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state]::after {
  inset: 0;
}
html[data-hookah-ui] [data-hui-hover] [data-state="ongoing"],
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state="ongoing"] {
  background: var(--dsw-alias-label-secondary);
  animation: hookah-ui-pulse 1s ease-in-out infinite alternate;
}
html[data-hookah-ui] [data-hui-hover] [data-state="ongoing"] > *,
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state="ongoing"] > * {
  display: none;
}
html[data-hookah-ui] [data-hui-hover] [data-state="warning"],
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state="warning"] {
  color: var(--hui-amber);
}
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]):has([data-state="warning"]) [data-hookah-ui-status] {
  color: var(--hui-amber);
}
html[data-hookah-ui] [data-hui-hover] [data-state="done"],
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state="done"] {
  color: var(--hui-blue);
}
html[data-hookah-ui] [data-hui-hover] [data-state="error"],
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state="error"] {
  color: var(--hui-red);
}
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] [data-hui-hover] [data-state="ongoing"],
html[data-hookah-ui] :is([data-row-key^="session:"], [data-hui-row="session"]) [data-state="ongoing"] {
    animation: none;
  }
}

/* Footer: round avatar, top hairline (p2#9: no extra gear). */
html[data-hookah-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) div:has(> div > [data-slot="sidebar.settings"]) {
  border-top: 1px solid var(--dsw-alias-border-l1);
  padding-top: 6px;
}
html[data-hookah-ui] [data-slot="settings.launcher"] button[aria-haspopup] {
  border-radius: 8px;
}
html[data-hookah-ui] [data-slot="settings.launcher"] button[aria-haspopup] > span:first-child {
  background: var(--hui-selected);
  color: var(--dsw-alias-label-primary);
}
}

/* ---- P3 conversation (approved P3 canvas). Same hooks as P2: data and aria
   attributes, element types and child positions under data-slot anchors
   (row 8). Below 768 px the conversation stays stock (\xA77). ---- */

/* Code fills are tokens (row 8). */
html[data-hookah-ui] body {
  --dsw-alias-markdown-code-block: #f7f7f7;
  --dsw-alias-markdown-code-block-banner: #f7f7f7;
}
html[data-hookah-ui] body[data-ds-dark-theme] {
  --dsw-alias-markdown-code-block: #1f1f1f;
  --dsw-alias-markdown-code-block-banner: #1f1f1f;
}
/* The running line is grey with a white shimmer (row 18; links and the
   business blue take the accent app-wide since P6, in the token blocks). */
html[data-hookah-ui] [data-conversation-content] {
  --dsw-alias-label-deep-diving: var(--dsw-alias-label-secondary);
  --dsw-alias-label-deep-diving-shimmer: var(--dsw-alias-label-primary);
}

@media (min-width: 768px) {

/* 760 px column by default, never wider than dsh's column - 176 px limit; a
   width the user drags is written inline as --dsh-chat-user-width and wins (p3#3).
   While the session panel docks (it sets --dsh-chat-end-reserve here), the
   column narrows to what the reserve leaves, never below 480 px (spec 0002 row 11). */
html[data-hookah-ui] [data-conversation-content][data-conversation-variant="main"] {
  --dsh-chat-content-width-resolved: min(
    var(--dsh-chat-user-width, min(760px, max(320px, calc(var(--dsh-conversation-column-width) - 176px)))),
    max(480px, calc(var(--dsh-conversation-viewport-width) - var(--dsh-chat-end-reserve, 0px) - var(--dsh-composer-side-clearance, 16px) - 16px))
  );
}

/* Header: built as one row in the package copy (forks/dsh-client-ui-conversation,
   patches/dsh-client-ui-conversation.patch). */

/* Turn line: grey words, chevron right when closed, down when open, no rule.
   Spec 0017 p0#1: every trace line is one 24px box (no dsh padding), so the
   room around it measures like a paragraph line's. */
html[data-hookah-ui] [data-turn-process] {
  width: auto;
  height: 24px;
  padding: 0;
  border-bottom: 0;
  line-height: 24px;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-turn-trigger] > button {
  min-height: 24px;
  line-height: 24px;
}
html[data-hookah-ui] [data-turn-process]:hover {
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] [data-turn-process] > svg {
  transform: rotate(-90deg);
}
html[data-hookah-ui] [data-turn-process][aria-expanded="true"] > svg {
  transform: rotate(0deg);
}

/* Step groups: icon, words, then the chevron (right closed, down open). */
html[data-hookah-ui] button[data-process-activity] {
  gap: 8px;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] button[data-process-activity]:hover {
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] button[data-process-activity] > span:first-child {
  display: contents;
}
html[data-hookah-ui] button[data-process-activity] [data-step-process-icon] {
  position: static;
  order: 1;
  display: inline-flex;
  opacity: 1 !important;
}
html[data-hookah-ui] button[data-process-activity] > span:last-child {
  order: 2;
}
html[data-hookah-ui] button[data-process-activity] [data-step-process-chevron] {
  position: static;
  order: 3;
  opacity: 1 !important;
  transform: rotate(-90deg);
}
html[data-hookah-ui] button[data-process-activity] [data-step-process-chevron] svg {
  width: 12px;
  height: 12px;
}
html[data-hookah-ui] button[data-process-activity][aria-expanded="true"] [data-step-process-chevron] {
  transform: rotate(180deg);
}
/* Spec 0013 rows 7-10: a running group shows the working animation in place of
   its icon, in the group of what the turn is doing (html[data-hui-work], set by
   work.js, which also defines the masks and the swap keyframes). The animation
   is a 20px mask over the 16px slot; ::after holds the group before it, which
   shrinks out while the new one grows in. Both share one grid cell. */
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon] > svg {
  display: none;
}
/* ui-chat's turn clock row shows the same animation in place of its whale and
   'Deep diving for 9s' text (owner 2026-12-20); its screen-reader status
   stays. */
html[data-hookah-ui] [data-chat-running] > span:last-child > * {
  display: none;
}
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon],
html[data-hookah-ui] [data-chat-running] > span:last-child {
  display: inline-grid;
}
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::before,
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::after,
html[data-hookah-ui] [data-chat-running] > span:last-child::before,
html[data-hookah-ui] [data-chat-running] > span:last-child::after {
  content: "";
  grid-area: 1 / 1;
  width: 20px;
  height: 20px;
  margin: -2px;
  background: var(--dsw-alias-brand-primary);
  mask: var(--hui-work-mask) center / 20px 20px no-repeat;
  animation: var(--hui-work-in) 0.2s ease-out;
}
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::after,
html[data-hookah-ui] [data-chat-running] > span:last-child::after {
  opacity: 0;
  mask-image: var(--hui-was-mask, none);
  animation: var(--hui-work-out, none) 0.2s ease-in;
}

/* Spec 0011: dsh's jump-to-latest button (dsh-client-ui-chat ChatView), found
   by its CSS-module class. Row 1: centred on the transcript column, away from
   send. Row 2: the send button's arrow, turned down, in place of the chevron. */
html[data-hookah-ui] [class*="_toBottomSlot"] {
  justify-content: center;
  padding-right: 0;
}
html[data-hookah-ui] [class*="_toBottomSlot"] > button > svg {
  display: none;
}
html[data-hookah-ui] [class*="_toBottomSlot"] > button::before {
  content: "";
  width: 16px;
  height: 16px;
  background: currentColor;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath transform='rotate(180 8 8)' d='M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z'/%3E%3C/svg%3E") center / 16px no-repeat;
}
/* Row 3: while a turn runs, an accent ring and the working animation (spec
   0013 rows 8 and 10); hover brings the arrow back. Not while a takeover waits
   (row 4 wins); dsh's holding status (data-holding) is not running. Wide
   screens only, like this whole block, which is where the takeover lives
   (p2#4). Still under reduced motion (p2#6). */
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent), var(--dsw-elevation-panel);
}
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover) {
  display: grid;
  place-items: center;
}
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::before,
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::after {
  content: "";
  grid-area: 1 / 1;
  width: 20px;
  height: 20px;
  background: var(--dsw-alias-brand-primary);
  mask: var(--hui-work-mask) center / 20px 20px no-repeat;
  animation: var(--hui-work-in) 0.2s ease-out;
}
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::after {
  opacity: 0;
  mask-image: var(--hui-was-mask, none);
  animation: var(--hui-work-out, none) 0.2s ease-in;
}
/* Row 4: while a question or plan review waits, the button is the pill that
   replaced the 'Needs your input' chip (row 5). */
html[data-hookah-ui] [data-conversation-scroll]:has(> [data-hui-takeover] > * > *):not(:has(> [data-hui-takeover] [data-hui-review])) [class*="_toBottomSlot"] > button {
  width: auto;
  gap: 8px;
  padding: 0 14px 0 12px;
  font-size: 13px;
  line-height: 18px;
  color: var(--hui-amber);
  background: color-mix(in srgb, var(--hui-amber) 14%, var(--dsw-alias-button-floating-fill));
}
html[data-hookah-ui] [data-conversation-scroll]:has(> [data-hui-takeover] > * > *):not(:has(> [data-hui-takeover] [data-hui-review])) [class*="_toBottomSlot"] > button:hover {
  background: color-mix(in srgb, var(--hui-amber) 20%, var(--dsw-alias-button-floating-fill));
}
html[data-hookah-ui] [data-conversation-scroll]:has(> [data-hui-takeover] > * > *):not(:has(> [data-hui-takeover] [data-hui-review])) [class*="_toBottomSlot"] > button::after {
  content: "Needs your input";
}
/* Spec 0005 row 6 (owner 2026-12-20: solid, like the unread dot): a live
   group that waits for the user (a question, or any live group while a plan
   review card waits) shows one amber dot instead of the working dots. */
html[data-hookah-ui] button[data-process-activity="questions"]:has([data-shimmer]) [data-step-process-icon]::before,
html[data-hookah-ui] [data-conversation-scroll]:has([data-hui-takeover] [data-plan-review-key]) button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::before {
  width: 8px;
  height: 8px;
  margin: 4px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--hui-amber);
  mask: none;
  animation: none;
}
html[data-hookah-ui] button[data-process-activity="questions"]:has([data-shimmer]) [data-step-process-icon]::after,
html[data-hookah-ui] [data-conversation-scroll]:has([data-hui-takeover] [data-plan-review-key]) button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::after {
  content: none;
}
/* The dots already show the turn working, so ui-chat's turn clock row
   ('Deep diving for 9s') hides while a group runs (owner 2026-12-20). */
html[data-hookah-ui] [data-chat-flow]:has(button[data-process-activity] [data-shimmer]) [data-chat-running] {
  display: none;
}

/* Quotes (owner 2026-12-20): a soft 4px bar and grey
   text, in replies and the owner's bubbles alike; the composer's live
   preview matches in the conversation copy. */
html[data-hookah-ui] [data-chat-flow] blockquote {
  border-left: 4px solid var(--hui-qline);
  padding-left: 16px;
  color: var(--dsw-alias-label-secondary);
}

/* Tool rows outside a step group's card (spec 0001): grey, the summary
   (file, command) in mono. Inside the card spec 0015's rows below take over. */
html[data-hookah-ui] [data-tool] [data-disclosure-row] {
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-tool] [data-disclosure-row] [data-shimmer-decoration] ~ span {
  font-family: var(--ds-font-family-code);
  color: var(--dsw-alias-label-primary);
}

/* Spec 0015 (owner 2026-12-21, after the reference): a turn's work in three
   text levels (row 1). Replies stay 14px in the text colour; inside an opened
   step group everything is 13px grey, the kind lighter, code 12px.
   Only grouped bodies: the Work details mode that renders rows flat keeps dsh's
   look (\xA74). Row 2: the body is one outlined card; dsh's cap and scrolling
   stay, its edge fades go (p2#2). dsh's expanded header already leaves 8px. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) > [data-step-process-body] {
  border-radius: 14px;
  /* Spec 0016 row 4: a real border, so the edge fade's ring mask keeps it whole. */
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
  mask-image: none;
  scrollbar-width: thin;
}
/* dsh closes the body with hidden="until-found", which keeps it in layout:
   its border would draw as a 2px line under the header. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) > [data-step-process-body][hidden] {
  border: 0;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] {
  --dsw-font-markdown-code-block-small: 12px / 18px var(--ds-font-family-code);
  margin-top: -1px;
}
/* Row 5: one row per member, a divider above each; dsh's 4px between members
   goes (its collapse motion reads the computed margin, so 0 animates nothing). */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] > [data-chat-flow-key] {
  margin-top: 0 !important;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] > [data-chat-flow-kind]:has([data-disclosure-row]) {
  padding: 6px 16px;
  border-top: 1px solid transparent;
}
/* Spec 0017 row 19: on Compact ([data-hui-omit]) thoughts are left out of a
   card that holds anything else. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]:has([data-disclosure-row]:not([data-hui-omit] *)) [data-hui-omit],
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]:has([data-disclosure-row]:not([data-hui-omit] *)) > [data-chat-flow-key]:has([data-hui-omit]):not(:has([data-disclosure-row]:not([data-hui-omit] *))) {
  display: none;
}
/* Spec 0015 row 21: in a running group's card a new row grows in, so the
   conversation above moves up evenly instead of by a row at a time. */
@media (prefers-reduced-motion: no-preference) {
  html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]):has(> * > button[data-process-activity] [data-shimmer]) [data-step-process-content] > [data-chat-flow-key] {
    interpolate-size: allow-keywords;
    animation: hookah-ui-row-in 160ms cubic-bezier(0.4, 0, 0.2, 1);
  }
}
@keyframes hookah-ui-row-in {
  from { height: 0; padding-block: 0; opacity: 0; overflow: clip }
  to { height: auto; overflow: clip }
}
/* Spec 0017 row 6 (owner 2026-12-21): no line between steps, opened or
   not; the transparent border above keeps every row's height. */
/* Spec 0017 row 7: what a step opens starts at the detail column; the kind
   column stays an empty gutter. A margin, not padding: the context body is
   itself the filled block. 6px under it, plus the seat's 6px. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header] + * *) + * {
  margin-left: max(72px, var(--hui-kind-width, 72px));
  margin-bottom: 6px;
}
/* Spec 0017 p2#3: dsh's Inspect pill (hidden until the step is hovered)
   floats over the block's bottom-right corner instead of keeping 28px of
   room under every opened tool. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [class*="_bodyWrap"]:has(> button[class$="_button"]) {
  position: relative;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [class*="_bodyWrap"] > button[class$="_button"] {
  position: absolute;
  right: 8px;
  bottom: 10px;
  z-index: 1;
  margin: 0;
}
/* Spec 0017 row 8: blocks inside a step keep their fill and lose their
   outline; the card is the only outline. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-terminal], [data-search], [data-diff], [data-inspect], [data-context-injection-body]) {
  border-color: transparent;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] {
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:first-child {
  display: none;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child,
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child [aria-hidden="true"] [class*="_highlight"] {
  justify-content: flex-start;
}
/* The kind: a column in the lighter grey as wide as the card's widest kind
   (spec 0016 row 3; the chat copy measures it into --hui-kind-width), at
   least 72px. Both copies of the words, so a running row's shimmer stays
   over them. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child > :first-child,
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child [aria-hidden="true"] [class*="_highlight"] > :first-child {
  flex: none;
  width: var(--hui-kind-width, auto);
  min-width: 72px;
  padding-right: 12px;
  box-sizing: border-box;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child > [class*="_sep"],
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child [aria-hidden="true"] [class*="_highlight"] > [class*="_sep"],
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child > [data-shimmer-decoration],
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child [aria-hidden="true"] [class*="_highlight"] > [data-shimmer-decoration] {
  display: none;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child > :nth-child(n+3),
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child [aria-hidden="true"] [class*="_highlight"] > :nth-child(n+3) {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 13px;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child > [data-context-summary],
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child [aria-hidden="true"] [class*="_highlight"] > [data-context-summary] {
  margin-left: 8px;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row][aria-expanded]:hover > span:last-child > span:first-child > :nth-child(n+3) {
  color: var(--dsw-alias-label-primary);
}
/* Spec 0017 row 5: edit counts in colour on every card row, opened or not;
   paths without dsh's dotted underline until hovered. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] [class*="_diffAdded"] {
  color: var(--dsw-alias-state-success-primary);
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] [class*="_diffRemoved"] {
  color: var(--dsw-alias-state-error-primary);
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] :is([class*="_fileLink"], [class*="_fileTargetLink"]) {
  text-decoration: none;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] :is([class*="_fileLink"], [class*="_fileTargetLink"]):hover {
  text-decoration: underline solid 1px;
  text-underline-offset: 3px;
}
/* The chevron right after the words, turned down when open. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] > span:last-child > span:first-child::after {
  content: "";
  flex: none;
  width: 12px;
  height: 12px;
  margin-left: 6px;
  background: currentColor;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 4 4 4-4 4'/%3E%3C/svg%3E") center / 12px no-repeat;
  transition: transform 100ms ease;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]:not([aria-expanded]) > span:last-child > span:first-child::after {
  display: none;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row][aria-expanded="true"] > span:last-child > span:first-child::after {
  transform: rotate(90deg);
}
/* Row 6: paths and patterns in the code font, 12px, grey (not the text colour). */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-tool="read"], [data-tool="read_image"], [data-tool="write"], [data-tool="edit"], [data-tool="apply_patch"], [data-tool="grep"], [data-tool="glob"]) [data-disclosure-row] > span:last-child :is(span:first-child, [class*="_highlight"]) > :nth-child(n+3) {
  font-family: var(--ds-font-family-code);
  font-size: 12px;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] [class*="_diffStat"] {
  font-size: 12px;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] button {
  color: inherit;
}
/* Row 7: an opened row's body inside the card at the row's 16px indent, every
   block (terminal, IN/OUT, code, diff, read, search, web) with a 10px radius,
   a 1px border and 12px/18px code text in grey (spec 0017 row 8: the border
   stays for geometry but is transparent, so only the fill shows). dsh's 22px
   indent under the row's title goes with the title's icon. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-terminal], [class*="_ioCard"], [class*="_codeBody"], [class*="_diffBody"], [class*="_readBody"], [class*="_imageBody"], [class*="_searchBody"], [class*="_webBody"]) {
  margin: 4px 0 2px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [class*="_thinkBody"] {
  padding-left: 0;
  font-size: 13px;
  line-height: 20px;
}
/* Spec 0017 row 16: an opened thought whose line was cut starts on that line.
   The cut words keep their room, so the chevron stays; the text covers them
   and stops short of the chevron. */
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [class*="_summaryText"] {
  visibility: hidden;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [data-disclosure-header] {
  background: none;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [class*="_thinkBody"] {
  position: relative;
  z-index: 2;
  margin-top: -26px;
  margin-right: 18px;
}
html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-chat-flow-kind="context"] [class*="_body"]:not([data-disclosure-header] *) {
  width: auto;
  border: 1px solid transparent;
  border-radius: 10px;
  font: 12px / 18px var(--ds-font-family-code);
}
/* Row 3: a closed group's header has no icon: words, then the chevron. */
html[data-hookah-ui] button[data-process-activity]:not(:has([data-shimmer])) [data-step-process-icon] {
  display: none;
}
/* Row 9: an opened notice's text in a card; dsh's explanation line goes.
   8px under its line, like a group's card under its header (spec 0017
   row 4). */
html[data-hookah-ui] [data-turn-trigger] > button + div {
  margin-top: 8px;
  padding: 8px 16px;
  border-radius: 14px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
}
html[data-hookah-ui] [data-turn-trigger] > button + div > p {
  display: none;
}
html[data-hookah-ui] [data-turn-trigger] > button + div > div,
html[data-hookah-ui] [data-turn-trigger] > button + div pre {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
}
/* Row 15: durations in the body font, digits of even width. */
html[data-hookah-ui] [data-turn-process] [class*="durationNumber"] {
  font-family: inherit;
  font-variant-numeric: tabular-nums;
}

/* Code blocks: hairline, 10 px radius; fills come from the tokens above.
   P10: also in the owner's own message bubbles (md-code-block is dsh's global
   class on the code block card). */
html[data-hookah-ui] [data-slot="conversation.chat.markdown.fence"] > div,
html[data-hookah-ui] [data-message-bubble] .md-code-block {
  --dsl-code-block-border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
}

/* User message: at most 4/5 of the column (spec 0001 row 29). */
html[data-hookah-ui] [class*="_userStack"] {
  max-width: 80%;
}
html[data-hookah-ui] [data-message-bubble] {
  padding: 12px 16px;
  border-radius: 14px;
}

/* Turn trigger: a grey line, not a card. */
html[data-hookah-ui] [data-turn-trigger] {
  border: 0;
  background: none;
}
html[data-hookah-ui] [data-turn-trigger] > button {
  justify-content: flex-start;
  gap: 8px;
  width: auto;
  padding: 0;
  background: none;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-turn-trigger] > button:hover {
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] [data-turn-trigger] > button > time {
  margin: 0;
}
html[data-hookah-ui] [data-turn-trigger] > button > svg:last-child {
  transform: rotate(-90deg);
}
html[data-hookah-ui] [data-turn-trigger] > button[aria-expanded="true"] > svg:last-child {
  transform: rotate(0deg);
}
/* Spec 0015 row 8: a notice line that carries its Turn's duration (the chat
   copy marks it) replaces that Turn's own 'Completed in' line. Only the
   button goes: the seat keeps dsh's role=status announcement. */
html[data-hookah-ui] [data-chat-flow-key]:has([data-hui-turn-line]) + [data-chat-flow-key] [data-turn-process] {
  display: none;
}
html[data-hookah-ui] [data-chat-flow-key]:has([data-hui-turn-line]) + [data-chat-flow-key]:has([data-turn-process]) {
  margin-top: 0 !important;
}
html[data-hookah-ui] [data-hui-turn-duration] {
  font-variant-numeric: tabular-nums;
}

/* Spec 0016 row 5 (replaces spec 0015 row 12): Edited files as one grey line
   in the group headers' style, no card: 'Edited {name}' or 'Edited N files',
   the counts in the code font, a chevron after them. One file: a click opens
   its comparison, and the header sits in a hover-card span. Several: the
   header is the first button, and the deliverables copy opens the list of
   files under it (aria-expanded); stock dsh opens the review, so its list and
   toggle stay hidden. Wide screens only. */
@media (min-width: 768px) {
html[data-hookah-ui] [data-changed-files] {
  margin-top: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  background: none;
  overflow: visible;
}
html[data-hookah-ui] [data-changed-files] > button:first-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button {
  display: inline-flex;
  align-self: flex-start;
  width: auto;
  max-width: 100%;
  gap: 0;
  height: 24px;
  padding: 0;
  background: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 14px;
  line-height: 24px;
}
html[data-hookah-ui] [data-changed-files] > button:first-child::after,
html[data-hookah-ui] [data-changed-files] > span:first-child > button::after {
  content: "";
  flex: none;
  width: 12px;
  height: 12px;
  margin-left: 6px;
  background: currentColor;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 4 4 4-4 4'/%3E%3C/svg%3E") center / 12px no-repeat;
}
html[data-hookah-ui] [data-changed-files] > button[aria-expanded="true"]::after {
  transform: rotate(90deg);
}
html[data-hookah-ui] [data-changed-files] > button:first-child > span:last-child > span:first-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button > span:last-child > span:first-child {
  color: inherit;
  font-size: 14px;
  line-height: 24px;
}
html[data-hookah-ui] [data-changed-files] > button:first-child:hover,
html[data-hookah-ui] [data-changed-files] > span:first-child > button:hover {
  background: none;
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] [data-changed-files] :is([class*="_statCounts"], [class*="_counts"]) {
  font-family: var(--ds-font-family-code);
  font-size: 12px;
  line-height: 24px;
}
/* dsh swaps the counts for a preview hint on hover and focus; the counts
   stay, the hint goes. */
html[data-hookah-ui] [data-changed-files] button:is(:hover, :focus-visible) [class*="_statCounts"] {
  display: inline-flex !important;
}
html[data-hookah-ui] [data-changed-files] [class*="_stat"] {
  font-size: 12px;
  line-height: 24px;
}
html[data-hookah-ui] [data-changed-files] > button:first-child > span:first-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button > span:first-child,
html[data-hookah-ui] [data-changed-files] [class*="_previewHint"],
html[data-hookah-ui] [data-changed-files] > button:first-child:not([aria-expanded="true"]) ~ ul,
html[data-hookah-ui] [data-changed-files] > button:not(:first-child) {
  display: none !important;
}
/* The opened list: a step group's card (8px under its line, 14px radius, 32px
   rows, dsh's height cap); path and counts side by side. */
html[data-hookah-ui] [data-changed-files] > ul {
  max-height: min(400px, 50vh);
  margin-top: 8px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
  border-radius: 14px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
html[data-hookah-ui] [data-changed-files] > ul button {
  justify-content: flex-start;
  gap: 8px;
  min-height: 32px;
  padding: 4px 16px;
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-changed-files] > ul button:hover {
  background: none;
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] [data-changed-files] > ul button > span:first-child {
  font: 12px / 24px var(--ds-font-family-code);
}
html[data-hookah-ui] [data-changed-files] > button:first-child > span:last-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button > span:last-child {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}
/* Spec 0010 row 4: no bold. */
html[data-hookah-ui] [data-changed-files] span {
  font-weight: 400;
}
}

/* Spec 0015 row 11: message actions (user and turn footers, with the slot
   buttons of other plugins): 14px icons in 24px buttons, 2px apart; the turn
   footer's time 12px tertiary, 8px after the last button. */
html[data-hookah-ui] [data-clock] {
  gap: 2px;
}
html[data-hookah-ui] [data-turn-tail] [data-clock="end"] {
  margin-left: -5px;
}
html[data-hookah-ui] :is([data-clock] > button, [data-clock] > [data-slot] button) {
  width: calc(24px + var(--dsh-content-font-delta, 0px));
  height: calc(24px + var(--dsh-content-font-delta, 0px));
  padding: 5px;
  color: var(--dsw-alias-label-tertiary);
}
html[data-hookah-ui] :is([data-clock] > button, [data-clock] > [data-slot] button) svg {
  width: calc(14px + var(--dsh-content-font-delta, 0px));
  height: calc(14px + var(--dsh-content-font-delta, 0px));
}
html[data-hookah-ui] :is([data-clock] > button, [data-clock] > [data-slot] button):hover {
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] [data-clock="end"] > span:last-child {
  margin-left: 6px;
}
/* Spec 0018 row 5: the Usage button matches the icon buttons beside it. */
html[data-hookah-ui] [data-clock="end"] > span:last-child button[aria-haspopup="dialog"] {
  height: calc(24px + var(--dsh-content-font-delta, 0px));
  padding: 0 6px;
}
html[data-hookah-ui] [data-clock="end"] > span:last-child button[aria-haspopup="dialog"] svg {
  width: calc(14px + var(--dsh-content-font-delta, 0px));
  height: calc(14px + var(--dsh-content-font-delta, 0px));
}
html[data-hookah-ui] [data-clock="end"] > span:last-child button[aria-haspopup="dialog"]:is(:hover, [aria-expanded="true"]) {
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] [data-clock="end"] > span:last-child time {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

/* Spec 0016 rows 6-8 and 10, wide screens only (narrow screens keep dsh's
   layout, \xA71). */
@media (min-width: 768px) {

/* Row 8, with spec 0017 row 4's values as the owner reset them on
   2026-12-21 (p0#2): trace lines (a 'Completed in' or notice line, a group
   header outside a card, an Edited line) sit 24px from what is before and
   after them; text keeps dsh's 16px between paragraphs, also between two
   replies and around an answered question card. 24px from a 'Completed in'
   line (or a notice line, whose hidden turn line still holds a seat) to the
   next seat that shows, from your message to its turn's first seat, and from
   a turn tail to your next message; from a tail to the next agent turn 16px,
   or 24px when either side is a trace line. */
html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([hidden], [data-step-process-content] *),
html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([hidden]) + [data-chat-flow-key]:not([hidden]),
/* The first seat that shows after a line through folded seats (hidden
   seats keep their own formatting context, so margins do not collapse
   through them): folded seats only follow a turn line, so the first shown
   seat after a folded member or group is the first after the line, a
   footer included (spec 0018). */
html[data-hookah-ui] [data-chat-flow-kind="turn-process"]:has([data-turn-process]) + [data-chat-flow-key]:not([hidden]),
html[data-hookah-ui] :is([data-turn-process-member], [data-step-process])[hidden] + [data-chat-flow-key]:not([hidden]) {
  margin-top: 24px !important;
}
html[data-hookah-ui] :is([data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]) + [data-chat-flow-key]:not([hidden], :empty, [data-hui-new], [data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]) {
  margin-top: 24px !important;
}
html[data-hookah-ui] [data-chat-flow-kind="turn-tail"] + :is([data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]):not([data-hui-new]) {
  margin-top: 24px !important;
}
html[data-hookah-ui] [data-chat-flow-kind="turn-tail"] + [data-chat-flow-key]:not([data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]):not([data-hui-new]) {
  margin-top: 16px !important;
}
/* Text 16px apart: dsh gives a reply and the seat after it a 12px flow gap
   (ChatView.module.css), its paragraphs 16px. Running status and steering
   rows keep their own gaps. */
html[data-hookah-ui] [data-chat-flow-key][data-chat-group-part="response"],
html[data-hookah-ui] [data-chat-group-part="response"]:not([hidden], :empty) + [data-chat-flow-key]:not([hidden], [class*="running"], :has([data-chat-steering-batch])) {
  --dsh-chat-flow-gap: 16px;
}
html[data-hookah-ui] [data-chat-flow-kind="turn-tail"] + :is([data-chat-flow-kind="turn-trigger"], [data-chat-flow-kind="turn-process"]:has([data-turn-process]), [data-step-process]):not([data-hui-new]),
html[data-hookah-ui] [data-chat-flow-kind="turn-tail"]:has([data-changed-files]) + [data-chat-flow-key]:not([data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]):not([data-hui-new]),
html[data-hookah-ui] [data-chat-flow-kind="turn-tail"]:has([data-changed-files]),
html[data-hookah-ui] [data-step-process][data-chat-flow-key] + [data-chat-flow-kind="turn-tail"],
html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([hidden]) + [data-chat-flow-kind="turn-tail"] + [data-chat-flow-key]:not([data-chat-flow-kind="user"], [data-chat-flow-kind="steering"], [data-hui-new]) {
  margin-top: 24px !important;
}
/* An Edited line 12px above the footer under it (8px gap plus the
   footer's 4px); dsh's 16px stays for other tail content. */
html[data-hookah-ui] [data-turn-tail]:has([data-changed-files]) {
  gap: 8px;
}

/* Row 6: what an open turn line shows (its notice text, the seats the chat
   copy marks data-hui-nested, outside any group card) sits 21px in behind a
   hairline at 5px. The line is drawn from 24px above each box (spec 0017
   row 4's gap), through the gap to the line or to the previous nested box,
   so it runs unbroken. */
html[data-hookah-ui] [data-hui-nested]:not([data-step-process] *) {
  position: relative;
  padding-left: 21px;
}
html[data-hookah-ui] [data-hui-turn-line] > button + div {
  position: relative;
  margin-left: 21px;
}
html[data-hookah-ui] [data-hui-nested]:not([data-step-process] *)::before,
html[data-hookah-ui] [data-hui-turn-line] > button + div::before {
  content: "";
  position: absolute;
  left: 5px;
  top: -24px;
  bottom: 0;
  width: 1px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);
  pointer-events: none;
}
html[data-hookah-ui] [data-hui-turn-line] > button + div::before {
  left: -16px;
  top: -8px;
}
/* Spec 0017 row 4: what an opened 'Completed in' line shows starts 8px
   under it, the rail with it. Under a notice line the hidden turn line sits
   between, and the first nested seat follows the notice's own card: 24px. */
html[data-hookah-ui] [data-chat-flow-kind="turn-process"]:has([data-turn-process][aria-expanded="true"]) + [data-hui-nested] {
  margin-top: 8px !important;
}
html[data-hookah-ui] [data-chat-flow-kind="turn-process"]:has([data-turn-process][aria-expanded="true"]) + [data-hui-nested]:not([data-step-process] *)::before {
  top: -8px;
}
html[data-hookah-ui] [data-chat-flow-key]:has([data-hui-turn-line]) + [data-chat-flow-kind="turn-process"] + [data-hui-nested] {
  margin-top: 24px !important;
}
html[data-hookah-ui] [data-chat-flow-key]:has([data-hui-turn-line]) + [data-chat-flow-kind="turn-process"] + [data-hui-nested]:not([data-step-process] *)::before {
  top: -24px;
}

/* Row 10: an answered question card reads as part of the agent's turn: no
   time, no copy button, 16px from the text around it, like a paragraph (a
   group after it keeps spec 0017 row 4's 24px). */
html[data-hookah-ui] [data-question-reply] > [class*="_actions"] {
  display: none;
}
html[data-hookah-ui] [data-chat-flow-kind="question-reply"],
html[data-hookah-ui] [data-chat-flow-kind="question-reply"] + [data-chat-flow-key]:not([hidden], [data-step-process]),
html[data-hookah-ui] [data-chat-flow-kind="question-reply"] + [hidden] + [data-chat-flow-key]:not([hidden], [data-step-process]) {
  margin-top: 16px !important;
}

}

/* Spec 0018 rows 2 and 7: one footer per exchange. A turn tail that shows
   nothing (not its exchange's footer, no Edited line) takes no room; the
   seat after it keeps the gap it has after a tail. The tail slot renders
   empty plugin wrappers (display: contents), so 'nothing' is a tail holding
   no element but those. Spec 0017's \xB7\xB7\xB7 in the margin and its unfolding bar
   are gone. */
html[data-hookah-ui] [data-chat-flow-kind="turn-tail"]:not(:has([data-turn-tail] :not([data-slot], [data-slot-item]))) {
  display: none;
}

/* Spec 0018 row 5: the exchange's usage panel lists its turns under a heading
   like the panel's own; about 8 rows show, more scroll (its edges fade with
   the scroll-fade rules below). A notice title after the turn number is
   tertiary. */
html[data-hookah-ui] [data-hui-usage-turns] {
  margin-top: 16px;
}
/* Owner 2026-12-22: no rules under the headings, here and in the statistics
   panels below the composer; a heading stands 10px above its rows. */
html[data-hookah-ui] [role="dialog"] [class*="_titleRule"] {
  display: none;
}
html[data-hookah-ui] [role="dialog"] :has(+ [class*="_titleRule"]) {
  margin-bottom: 10px;
}
html[data-hookah-ui] [data-hui-usage-turn-list] {
  max-height: 200px;
  margin-right: -8px;
  padding-right: 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
html[data-hookah-ui] [data-hui-usage-trigger] {
  color: var(--dsw-alias-label-tertiary);
}

/* Spec 0016 row 4: boxes that scroll (a step group's card body, the notice
   text, terminal and command output, context text) fade their top once
   scrolled and their bottom while more is below, on their own scroll
   timeline (hookah-ui-scroll-fade, defined with the dsh-context lists). The
   fade covers the padding box; a border-box ring added to it keeps the
   box's border whole. */
@supports (animation-timeline: scroll()) {
  html[data-hookah-ui] [data-chat-flow-key] :is([data-step-process]:not([data-group-expanded-mode]) > [data-step-process-body], [data-changed-files] > ul, [data-turn-trigger] [class*="_content"], [data-terminal-output], [data-variant="others"][data-state] pre, [data-context-injection-body]) {
    mask:
      linear-gradient(to bottom, transparent, #000 var(--hui-fade-top), #000 calc(100% - var(--hui-fade-end)), transparent) padding-box,
      linear-gradient(#000 0 0) padding-box,
      linear-gradient(#000 0 0) border-box;
    mask-composite: add, exclude;
    animation: hookah-ui-scroll-fade linear both;
    animation-timeline: scroll(self);
  }
}

/* Spec 0010 row 10: 48px between the transcript's end and the composer
   (dsh: 16px), on the chat's own scroll element, found by its flow slot. */
@media (min-width: 768px) {
  html[data-hookah-ui] [data-conversation-scroll] :has(> * > [data-slot="conversation.chat.flow"]) {
    padding-bottom: 48px;
  }
  /* A question card or plan review below the transcript takes the 48px
     (spec 0010 p0#2): the transcript ends 16px above it, as in dsh. */
  html[data-hookah-ui] [data-conversation-scroll]:has([data-hui-takeover] > * > *) :has(> * > [data-slot="conversation.chat.flow"]) {
    padding-bottom: 16px;
  }
}

/* Spec 0010 row 11: the 'New' divider above the first unread transcript item,
   which the conversation copy marks (row 12): a blue wave with the word in a
   gap at its middle, 20px of space on each side. */
html[data-hookah-ui] [data-hui-new] {
  position: relative;
  padding-top: 58px;
}
html[data-hookah-ui] [data-hui-new]::before {
  content: "";
  position: absolute;
  top: 20px;
  left: 0;
  right: 0;
  height: 18px;
  background: var(--hui-blue);
  opacity: 0.7;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='6' viewBox='0 0 12 6'%3E%3Cpath d='M0 3 Q3 0.5 6 3 T12 3' fill='none' stroke='black' stroke-width='1.3'/%3E%3C/svg%3E") left center / 12px 6px repeat-x,
    linear-gradient(to right, #000 calc(50% - 26px), transparent calc(50% - 26px), transparent calc(50% + 26px), #000 calc(50% + 26px));
  mask-composite: intersect;
  pointer-events: none;
}
html[data-hookah-ui] [data-hui-new]::after {
  content: "New";
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: var(--hui-blue);
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
  pointer-events: none;
}

/* Turn outline at the left: quieter dashes. */
html[data-hookah-ui] [data-conversation-scroll] nav button[data-index]::before {
  background: var(--hui-selected);
}
html[data-hookah-ui] [data-conversation-scroll] nav button[data-index]:is(:hover, [aria-current], [data-selected])::before {
  background: var(--dsw-alias-label-secondary);
}

@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::before,
  html[data-hookah-ui] [data-chat-running] > span:last-child::before,
  html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::before {
    animation: none;
  }
  html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::after,
  html[data-hookah-ui] [data-chat-running] > span:last-child::after,
  html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::after {
    content: none;
  }
}
}

/* ---- P6 home and overlays (approved P6 canvas). Colours are in the token
   blocks at every width; shapes below are wide screens only (row 36). Hooks
   are roles, data attributes, slots and child positions, never hashed
   classes. ---- */
@media (min-width: 768px) {
  /* Menu cards (dsh's menu surface marks them data-menu-material): 12px
     corners, a hairline, rows with 8px corners. Row heights stay dsh's. */
  html[data-hookah-ui] [data-menu-material] {
    border-radius: 12px;
    box-shadow: 0 0 0 1px var(--hui-menu-line), 0 8px 24px rgba(0, 0, 0, 0.24);
  }
  /* Rows: 8px corners, at most 32px (dsh's 34px standard row shrinks; dense
     30px and compact 24px rows keep theirs). Icons read grey through opacity,
     so destructive rows keep their hue. */
  html[data-hookah-ui] [data-menu-material] :is([role^='menuitem'], [role='option']) {
    border-radius: 8px;
    min-height: min(32px, var(--dsh-menu-row-height, 32px));
  }

  html[data-hookah-ui] [data-menu-material] :is([role^='menuitem'], [role='option']) svg {
    opacity: 0.62;
  }

  html[data-hookah-ui] [role='tooltip'] {
    border-radius: 6px;
  }

  /* Toasts are portalled to body; inline role=alert errors are not touched. */
  html[data-hookah-ui] body > [role='alert'] {
    border-radius: 12px;
    box-shadow: 0 0 0 1px var(--hui-menu-line), 0 8px 24px rgba(0, 0, 0, 0.24);
  }

  /* Modal dialogs (dsh's Modal puts them in a role=presentation root; the
     image lightbox is not one): 16px corners, the dialog fill, a hairline. */
  html[data-hookah-ui] [role='presentation'] > [role='dialog'][aria-modal='true'] {
    border-radius: 16px;
    background: var(--hui-dialog);
    box-shadow: 0 0 0 1px var(--hui-menu-line), 0 16px 48px rgba(0, 0, 0, 0.32);
  }

  /* Settings: a header line across the dialog, the nav column ruled off,
     32px nav rows, groups as hairline cards without a fill. The panel is a
     grid of title, nav, header and pages; hooks are its slots and the nav tag. */
  html[data-hookah-ui] [data-shortcut-modal='settings'] {
    --dsw-alias-settings-card-fill: transparent;
    --dsw-alias-settings-card-stroke: var(--hui-menu-line);
    --dsw-radius-xl: 12px;
  }
  html[data-hookah-ui] [data-shortcut-modal='settings'] > :is(:has(> [data-slot='settings.header']), :has([data-slot='settings.close'])) {
    border-bottom: 1px solid var(--hui-menu-line);
  }
  html[data-hookah-ui] [data-shortcut-modal='settings'] > nav {
    border-right: 1px solid var(--hui-menu-line);
  }
  html[data-hookah-ui] [data-shortcut-modal='settings'] > nav button {
    height: 32px;
    padding-top: 0;
    padding-bottom: 0;
    border-radius: 8px;
  }
  /* Dropdowns and the theme tiles (a row of three pressed-state buttons)
     read as outlines; the hover keeps a fill. */
  html[data-hookah-ui] [data-shortcut-modal='settings'] :is(button[aria-haspopup='menu'], :has(> button[aria-pressed] ~ button[aria-pressed] ~ button[aria-pressed]) > button[aria-pressed]) {
    border-radius: 8px;
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--hui-menu-line);
  }
  html[data-hookah-ui] [data-shortcut-modal='settings'] :has(> button[aria-pressed] ~ button[aria-pressed] ~ button[aria-pressed]) > button[aria-pressed='true'] {
    border-color: transparent;
    box-shadow: inset 0 0 0 1px var(--dsw-alias-label-primary);
  }
}
@media (min-width: 768px) and (hover: hover) {
  html[data-hookah-ui] [data-shortcut-modal='settings'] :is(button[aria-haspopup='menu'], :has(> button[aria-pressed] ~ button[aria-pressed] ~ button[aria-pressed]) > button[aria-pressed]):hover {
    background: var(--hui-hover);
  }
}

/* P8 (owner): the sidebar's edge in a line grey (dsh draws it in
   rgba(255, 255, 255, 0.16), #434343 on the fill). */
@media (min-width: 768px) {
  html[data-hookah-ui] :has(> [data-slot="sidebar"]) {
    border-right-color: var(--hui-menu-line);
  }
}

/* Model names (spec 0001, owner 2026-12-20): no provider badge chip, such as
   DeepSeek's release tag, beside the name in the model menu or the
   composer's model button. */
html[data-hookah-ui] [data-model-id] [data-tone] {
  display: none;
}

/* Trajectory view (owner 2026-12-20): on the page's own background, like the
   header and the chat, so it no longer reads as a raised layer. */
html[data-hookah-ui] [data-slot="conversation.view"] > [data-plugin$="/dsh-client-ui-trajectory"] {
  --dsw-alias-bg-layer-1: var(--dsw-alias-bg-base);
  --dsw-alias-bg-layer-2: var(--dsw-alias-bg-base);
  --dsw-specific-sidebar-fill: var(--dsw-alias-bg-base);
}

/* ---- Spec 0009: dsh-context's dashboards and dsh's change-requests card
   (approved 0009 P1 canvas: flat, heatmap A, session tiles B). CSS only, on
   their own class names (row 1): a renamed class falls back to its stock look. */

/* Palette (row 2): dsh-context's Tailwind 500s, toned down and colour-blind
   checked in its three colour orders, set on its own elements so dsh's stay.
   Heatmap A (row 3): the theme's clay. */
html[data-hookah-ui] body[data-ds-dark-theme] :is([class^="lc-"], [class*=" lc-"]) {
  --color-indigo-500: #4e61d2; --color-amber-500: #b17000; --color-green-500: #43b966; --color-purple-500: #9d4bb5;
  --color-orange-500: #d75a07; --color-blue-500: #1174b4; --color-teal-500: #15b898; --color-pink-500: #be3c7a;
  --color-violet-500: #aa83fd; --color-red-500: #ef5350;
  --hui-heat: var(--dsw-alias-brand-primary);
}
html[data-hookah-ui] body:not([data-ds-dark-theme]) :is([class^="lc-"], [class*=" lc-"]) {
  --color-indigo-500: #586dd4; --color-amber-500: #cd8301; --color-green-500: #0d7435; --color-purple-500: #782f8d;
  --color-orange-500: #c05008; --color-blue-500: #005ba9; --color-teal-500: #0ba694; --color-pink-500: #a7336b;
  --color-violet-500: #9f7deb; --color-red-500: #d1242f;
  --hui-heat: var(--dsw-alias-brand-primary);
}
html[data-hookah-ui] body {
  --lc-shadow-card: none; --lc-shadow-tile: none; --lc-shadow-hover: none;
  --lc-control-track: var(--dsw-alias-bg-layer-2);
}
html[data-hookah-ui] .lc-heat-cell { border-radius: 5px }
html[data-hookah-ui] .lc-heat-0 { background: color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent) }
html[data-hookah-ui] .lc-heat-1 { background: color-mix(in srgb, var(--hui-heat) 30%, transparent) }
html[data-hookah-ui] .lc-heat-2 { background: color-mix(in srgb, var(--hui-heat) 52%, transparent) }
html[data-hookah-ui] .lc-heat-3 { background: color-mix(in srgb, var(--hui-heat) 76%, transparent) }
html[data-hookah-ui] .lc-heat-4 { background: var(--hui-heat) }

/* Chrome (row 10): quiet segmented controls and chips, hairline grid, quiet
   axes, rounded bar ends, thinner rings. */
html[data-hookah-ui] :is(.lc-gran, .lc-kinds) { border: 0; border-radius: 8px; padding: 2px; background: var(--dsw-alias-bg-layer-2) }
html[data-hookah-ui] .lc-gran-btn { border-radius: 6px }
html[data-hookah-ui] :is(.lc-gran-on, .lc-gran-on:hover, .lc-kinds .lc-kind-all.lc-gran-on, .lc-kinds .lc-kind-all.lc-gran-on:hover),
html[data-hookah-ui] body:not([data-ds-dark-theme]) :is(.lc-ov-chip-on, .lc-ov-chip-on:hover) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 13%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
}
html[data-hookah-ui] .lc-grid { border-top: 1px solid color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent) }
html[data-hookah-ui] :is(.lc-axis, .lc-ov-usage-tick, .lc-tstrip-axis) { color: var(--dsw-alias-label-tertiary) }
html[data-hookah-ui] .lc-ov-usage-bar { border-radius: 3px 3px 0 0; max-width: 8px }
html[data-hookah-ui] .lc-ov-usage-tokens { background: var(--color-blue-500) }
html[data-hookah-ui] .lc-ov-usage-cost { background: var(--color-teal-500) }
html[data-hookah-ui] .lc-ov-usage-swatch { border-radius: 2px }
html[data-hookah-ui] .lc-donut-seg { stroke-width: 3 }
html[data-hookah-ui] :is(.lc-sl-dot, .lc-ov-tally-dot) { border-radius: 50% }

/* Cards and stat tiles: base shape; outside .lc-root (the /context modal)
   stat tiles keep an outline (row 13). Context and Fleet are flat (row 16). */
html[data-hookah-ui] .lc-card { border-radius: 12px; padding: 16px 18px; box-shadow: none }
html[data-hookah-ui] .lc-card-title { font-size: 14px; font-weight: 500; margin-bottom: 12px }
html[data-hookah-ui] .lc-stat { background: transparent; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 10px 12px; gap: 2px; box-shadow: none }
html[data-hookah-ui] .lc-stat-label { font-size: 12px; font-weight: 500 }
html[data-hookah-ui] .lc-stat-sub { font-size: 12px }
html[data-hookah-ui] .lc-stat-value { text-align: left }
html[data-hookah-ui] .lc-core-kv { border-radius: 10px }
html[data-hookah-ui] .lc-duration { opacity: .6 }

/* Insights (row 4), Context and Fleet (row 16): flat sections 32px apart,
   each anchored by a hairline under its title; 32px side gutters. */
html[data-hookah-ui] .lc-ov-pagecontent { padding: 0 32px 32px }
html[data-hookah-ui] :is(.lc-ov-page .lc-card, .lc-ov-kpi, .lc-root :is(.lc-card, .lc-stat, .lc-core-kv)) { background: transparent; border-color: transparent; box-shadow: none; padding-left: 0; padding-right: 0 }
/* Page rhythm only where Context and Fleet are a conversation view, not in
   dsh-context's narrow right-pane tab; light-theme cards keep dark's 16px. */
html[data-hookah-ui] [data-slot="conversation.view"] .lc-root { padding: 24px 32px 32px }
html[data-hookah-ui] [data-slot="conversation.view"] .lc-root .lc-cols { gap: 32px; margin-bottom: 32px }
html[data-hookah-ui] [data-slot="conversation.view"] .lc-root .lc-card { padding-top: 16px; padding-bottom: 16px }
html[data-hookah-ui] .lc-pulse { gap: 32px }
html[data-hookah-ui] :is(.lc-ov-page, .lc-root) .lc-card-title { padding-bottom: 10px; margin-bottom: 10px; border-bottom: 1px solid var(--dsw-alias-border-l2) }
html[data-hookah-ui] :is(.lc-ov-first, .lc-ov-stats, .lc-ov-body) { gap: 32px }
html[data-hookah-ui] :is(.lc-ov-first, .lc-ov-stats) { margin-bottom: 32px }

/* Stat tiles (row 5): grey label, large figure, the note pinned to the bottom. */
html[data-hookah-ui] .lc-ov-kpis { gap: 16px }
html[data-hookah-ui] .lc-ov-kpi { align-items: flex-start; justify-content: flex-start; gap: 6px; padding-top: 14px; padding-bottom: 14px }
html[data-hookah-ui] .lc-ov-kpi .lc-stat-label { font-size: 13px; line-height: 18px; font-weight: 400; color: var(--dsw-alias-label-secondary) }
html[data-hookah-ui] .lc-ov-kpi .lc-stat-value { font-size: 26px; line-height: 32px; font-weight: 600; letter-spacing: -0.01em; font-variant-numeric: tabular-nums }
html[data-hookah-ui] .lc-ov-kpi .lc-stat-sub { margin-top: auto; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-tertiary); white-space: normal }

/* Breakdown cards (row 6): a 176px thin donut and a one-line legend: dot,
   name, amount, share. The sizes beat dsh-context's inline styles. */
html[data-hookah-ui] .lc-col-donut .lc-donut-row { gap: 32px; align-items: center }
html[data-hookah-ui] .lc-col-donut .lc-donut { width: 176px !important; height: 176px !important }
html[data-hookah-ui] .lc-col-donut .lc-donut-center b { font-size: 20px !important }
html[data-hookah-ui] .lc-col-donut .lc-donut-center span { font-size: 12px !important }
html[data-hookah-ui] .lc-donut svg { width: 100%; height: 100% }
html[data-hookah-ui] .lc-donut-center b { font-weight: 500; font-variant-numeric: tabular-nums }
html[data-hookah-ui] .lc-donut-center span { color: var(--dsw-alias-label-tertiary) }
html[data-hookah-ui] .lc-sl { grid-template-columns: minmax(0, 1fr); gap: 0; max-width: 460px }
html[data-hookah-ui] .lc-sl-row {
  display: grid; grid-template-columns: 8px minmax(0, 1fr) auto 48px; align-items: center; column-gap: 10px;
  margin: 0 -8px; padding: 0 8px; min-height: 28px; font-size: 13px; border-radius: 6px;
}
html[data-hookah-ui] .lc-sl-main { display: contents }
html[data-hookah-ui] .lc-sl-label { font-weight: 400; color: var(--dsw-alias-label-primary) }
html[data-hookah-ui] .lc-sl-sub { order: 2; margin: 0; font-size: 12px; color: var(--dsw-alias-label-tertiary); text-align: right }
html[data-hookah-ui] .lc-sl-pct { order: 3; font-weight: 500; color: var(--dsw-alias-label-secondary); min-width: 0 }

/* Session grid B (row 7): soft tiles, the thing you click; no last-message
   line or creation date; the figures sit level along a row's bottom. */
html[data-hookah-ui] .lc-ov-grid { gap: 16px }
html[data-hookah-ui] .lc-ov-session {
  min-height: 0; border-radius: 12px; border-color: transparent; padding: 14px 16px; gap: 10px;
  background: var(--dsw-alias-bg-layer-1); box-shadow: none;
}
html[data-hookah-ui] .lc-ov-session:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: transparent }
html[data-hookah-ui] .lc-ov-session.lc-ov-session-current { border-color: color-mix(in srgb, var(--color-blue-500) 65%, transparent) }
html[data-hookah-ui] .lc-ov-session-head { align-items: baseline; gap: 12px }
html[data-hookah-ui] .lc-ov-session-title { font-size: 14px; line-height: 20px; font-weight: 500 }
html[data-hookah-ui] .lc-ov-session-times { flex-direction: row }
html[data-hookah-ui] .lc-ov-session-time { font-size: 12px; color: var(--dsw-alias-label-tertiary) }
html[data-hookah-ui] :is(.lc-ov-session-created, .lc-ov-session-preview) { display: none }
html[data-hookah-ui] .lc-ov-session-crumb { margin-top: -6px; font-size: 12px }
html[data-hookah-ui] .lc-ov-crumb-project { font-family: inherit; font-size: 12px; line-height: 16px; padding: 0; background: none; border-radius: 0; color: var(--dsw-alias-label-secondary) }
html[data-hookah-ui] .lc-ov-session-body { margin-top: auto; gap: 20px }
html[data-hookah-ui] .lc-ov-session-body .lc-donut { width: 84px !important; height: 84px !important }
html[data-hookah-ui] .lc-ov-session-body .lc-donut-center b { font-size: 13px !important }
html[data-hookah-ui] .lc-ov-session-body .lc-donut-center span { font-size: 10px !important }
html[data-hookah-ui] .lc-ov-mini-stats { gap: 5px }
html[data-hookah-ui] .lc-ov-mini-stat { font-size: 12px }
html[data-hookah-ui] .lc-ov-mini-label { color: var(--dsw-alias-label-tertiary) }
html[data-hookah-ui] .lc-ov-mini-value { font-weight: 400; color: var(--dsw-alias-label-primary) }

/* Ranked lists (row 8): no stripes, a neutral underline; while a list has
   more to scroll its edge fades, driven by the scroll position. */
html[data-hookah-ui] .lc-ov-page { --lc-list-stripe: transparent }
html[data-hookah-ui] .lc-ov-tally { border-radius: 6px }
html[data-hookah-ui] .lc-ov-tally-bar { background: var(--dsw-alias-label-tertiary) !important; opacity: .35 }
html[data-hookah-ui] .lc-ov-tally-name { font-size: 12px; color: var(--dsw-alias-label-primary) }
html[data-hookah-ui] .lc-ov-tile-body { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 45%, transparent) transparent }
@property --hui-fade-top { syntax: "<length>"; inherits: false; initial-value: 0px }
@property --hui-fade-end { syntax: "<length>"; inherits: false; initial-value: 0px }
@keyframes hookah-ui-scroll-fade {
  0% { --hui-fade-top: 0px; --hui-fade-end: 32px }
  10%, 90% { --hui-fade-top: 24px; --hui-fade-end: 32px }
  100% { --hui-fade-top: 24px; --hui-fade-end: 0px }
}
@supports (animation-timeline: scroll()) {
  html[data-hookah-ui] :is(.lc-ov-tile-body, [data-hui-usage-turn-list]) {
    mask-image: linear-gradient(to bottom, transparent, #000 var(--hui-fade-top), #000 calc(100% - var(--hui-fade-end)), transparent);
    animation: hookah-ui-scroll-fade linear both;
    animation-timeline: scroll(self);
  }
}

/* Text (row 9): dsh-context's bold styles drop to medium; :where keeps this
   rule weaker than the targeted rules above, so order comes from size and grey. */
html[data-hookah-ui] body :where(.lc-card-title, .lc-stat-label, .lc-stat-value, .lc-stat-q, .lc-stat-tip-head, .lc-sl-label, .lc-sl-pct, .lc-pi-label, .lc-pi-value, .lc-ledger-label, .lc-ledger-total, .lc-ledger-chip b, .lc-ledger-chip-label, .lc-core-kv b, .lc-core-kv-events-list, .lc-ledger-team-count, .lc-strip-pair b, .lc-settings-group-title, .lc-bar-tip-head, .lc-bar-tip-delta-head .lc-bar-tip-fig, .lc-bar-tip-stat-fig, .lc-bar-tip-brief-tag, .lc-chip-label, .lc-chip-on, .lc-timeline-flag-label, .lc-turn, .lc-ms-count, .lc-detail-metric, .lc-kind, .lc-event-tokens, .lc-fa-n, .lc-fa-lang, .lc-fa-badge, .lc-fa-delta, .lc-fa-read, .lc-cmd-rail-h, .lc-cmd-kpi b, .lc-cmd-attn-k, .lc-cmd-attn-n, .lc-cmd-tool, .lc-cmd-dur-3, .lc-modal-title, .lc-gate-version-value, .lc-map-cat-label, .lc-br-cat-label, .lc-br-delta, .lc-br-tdelta, .lc-ts-card-head, .lc-ts-call-state, .lc-ts-param-name, .lc-ts-param-req, .lc-ts-desc-md div :is(h1,h2,h3,h4,h5,h6), .lc-att-ext, .lc-agent-pct, .lc-inspector-caption, .lc-comms-avatar, .lc-pulse-work-id, .lc-pulse-work-kind-badge, .lc-bal-option-head, .lc-ov-balance-value, .lc-ov-update-version, .lc-skilld-name, .lc-ov-list-title, .lc-ov-session-title, .lc-ov-mini-value, .lc-psec-figure b, .lc-psec-stat-tip-head, .lc-psec-stat-tip-head b, .lc-psec-rank-meta>b, .lc-psec-stat b, .lc-dp-today, .lc-recom-fallback, .lc-recom-brand, .lc-recom-promo, .lc-agent-label, .lc-comms-party-name, .lc-comms-outcome, .lc-comms-detail-caption, .lc-comms-person-direction, .lc-pulse-eyebrow, .lc-pulse-stat dd, .lc-pulse-task-lane-label, .lc-pulse-task-chip, .lc-pulse-lane-name, .lc-pulse-lane-linked, .lc-pulse-event-dot, .lc-pulse-delegation-label, .lc-pulse-work-group-owner, .lc-pulse-work-group-name, .lc-pulse-work-owner > span:not(.lc-comms-avatar), .lc-pulse-work-owner-name, .lc-pulse-work-subject, .lc-pulse-work-kind) { font-weight: 500 }
html[data-hookah-ui] :is(.lc-ov-page, .lc-root) :is(b, strong) { font-weight: 500 }
/* Spec 0010 row 4: the session panel's context percentage, bold by an inline style. */
html[data-hookah-ui] .lc-psec-pct { font-weight: 500 !important }
/* Bold styles that out-rank the pass above: named one by one. */
html[data-hookah-ui] :is(.lc-bar-tip-delta-head .lc-bar-tip-fig, .lc-ts-desc-md div :is(h1, h2, h3, h4, h5, h6), .lc-comms-party-to::before) { font-weight: 500 }
html[data-hookah-ui] :is(.lc-card-sub, .lc-card-rate) { color: var(--dsw-alias-label-tertiary) }
html[data-hookah-ui] :is(.lc-ov-tally-count, .lc-ov-tally-note) { color: var(--dsw-alias-label-secondary) }
html[data-hookah-ui] .lc-ov-tally-more { color: var(--dsw-alias-label-tertiary) }

/* Fleet (rows 11, 16, 17): a bare header over a hairline, no glow or
   gradients; agent cards and work items are soft tiles (things you click);
   its JavaScript agent hues blended toward the surface where drawn. */
html[data-hookah-ui] .lc-pulse-header { background: transparent; border-color: transparent; border-bottom-color: var(--dsw-alias-border-l2); box-shadow: none; border-radius: 0; padding-top: 0; padding-left: 0; padding-right: 0 }
html[data-hookah-ui] .lc-pulse-header::after { display: none }
html[data-hookah-ui] .lc-pulse-eyebrow { color: var(--dsw-alias-label-secondary); letter-spacing: .08em; font-weight: 500 }
html[data-hookah-ui] .lc-pulse-stat { border-color: transparent; background: transparent; padding-left: 0; padding-right: 0 }
html[data-hookah-ui] .lc-col-graph .lc-agent-card {
  --lc-fleet-tint: linear-gradient(transparent, transparent); border-radius: 10px;
  --hui-agent-edge: color-mix(in oklch, var(--lc-member-hue, var(--dsw-alias-border-l2)) 70%, var(--dsw-alias-bg-layer-2));
  background: var(--dsw-alias-bg-layer-1); border-color: transparent; border-top-color: var(--hui-agent-edge);
}
/* The tile's states, restated over the tile: the current agent's outline,
   the pinned (selected) card, the linked hover highlight. */
html[data-hookah-ui] .lc-col-graph .lc-agent-card.lc-agent-self { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l2)); border-top-color: var(--hui-agent-edge) }
html[data-hookah-ui] .lc-col-graph .lc-agent-card:is(.lc-agent-pinned, .lc-member-pinned) { background: var(--lc-fleet-tile-selected); border-color: var(--lc-fleet-selected-border); border-top-color: var(--hui-agent-edge) }
html[data-hookah-ui] .lc-col-graph :is(.lc-agent-card:focus-visible, .lc-agent-card.lc-agent-hover) { background: var(--dsw-alias-interactive-bg-hover) }
html[data-hookah-ui] .lc-col-graph .lc-agent-card:hover { transform: none; background: var(--dsw-alias-interactive-bg-hover) }
html[data-hookah-ui] .lc-pulse-work-item { background: var(--dsw-alias-bg-layer-1); border: 1px solid transparent; border-radius: 10px; transform: none; box-shadow: none }
html[data-hookah-ui] .lc-pulse-work-item:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: transparent; transform: none; box-shadow: none }
html[data-hookah-ui] .lc-pulse-work-item.lc-pulse-work-focused { border-color: var(--dsw-alias-border-l4); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, transparent) }
/* Context Browser rows (rows 16, 17): untinted soft tiles. */
html[data-hookah-ui] .lc-br-cat-row { --lc-cat-tint: linear-gradient(transparent, transparent) }
html[data-hookah-ui] .lc-br-cat { background: var(--dsw-alias-bg-layer-1); border-color: transparent }
html[data-hookah-ui] .lc-pulse-task-filter { --lc-task-hue: var(--dsw-alias-label-tertiary) }
html[data-hookah-ui] :is(.lc-agents-links, .lc-pulse-arrows, .lc-pulse-lane-tracks, .lc-comms-avatar, .lc-pulse-event-dot) { filter: saturate(.7) }

/* Change requests (row 12), dsh's experimental forge card: flat on the
   session panel, colour only on status icons and diff counts. Matched by its
   stable data attribute, then its CSS-module class suffixes. */
html[data-hookah-ui] [data-forge-change] { background: transparent; --forge-card-surface: var(--dsw-alias-bg-layer-1) }
html[data-hookah-ui] [data-forge-change] + [data-forge-change] { border-top: 1px solid var(--dsw-alias-border-l2); border-radius: 0 }
html[data-hookah-ui] [data-forge-change] [class*="_tinted"][data-tone="open"] { color: var(--dsw-alias-label-secondary) }
html[data-hookah-ui] [data-forge-change] [class*="_rowValue"]:is([data-tone="error"], [data-tone="success"]) { color: var(--dsw-alias-label-primary) }
html[data-hookah-ui] [data-forge-change] :is([class$="_action"], [class*="_issue"]:not([data-state="closed"])) { color: var(--dsw-alias-label-secondary) }
html[data-hookah-ui] [data-forge-change] [class$="_action"] { text-decoration: underline; text-decoration-color: var(--dsw-alias-border-l2); text-underline-offset: 3px }

/* ---- Spec 0013: hookah identity ---- */
/* Row 4: no 'Preview' badge beside the home headline (ui-conversation's
   EmptyHero, found by its CSS-module class). */
html[data-hookah-ui] [class*="_previewBadge"] {
  display: none;
}
/* Rows 5-6: the home hookah's layer and canvas, as brand-official styles the
   pixel whale's: layout-neutral, behind the blank home, faint and grey. The
   lettering of a code puff is in --hui-code-ink. */
html[data-hookah-ui] [data-hookah-ui-hero] {
  display: contents;
}
html[data-hookah-ui] canvas[data-hookah-ui-hero-art] {
  --hui-code-ink: var(--dsw-alias-label-primary);
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  opacity: 0.18;
  color: var(--dsw-alias-label-secondary);
  filter: grayscale(1);
  font-family: var(--ds-font-family-code);
}
`;

// src/client/status-line.js
var UNITS = [[60, "min"], [24, "h"], [30, "d"], [12, "mo"], [Infinity, "y"]];
function ago(updatedAt, now) {
  if (!updatedAt) return "";
  let n = Math.floor((now - updatedAt) / 6e4);
  if (n < 1) return "now";
  for (const [size, unit] of UNITS) {
    if (n < size) return `${n}${unit} ago`;
    n = Math.floor(n / size);
  }
}
var PENDING = { "approval": "Waiting for approval", "plan-review": "Plan awaiting review", "question": "Waiting for answer" };
function statusLine(status, updatedAt, now) {
  const when = ago(updatedAt, now);
  const pending = PENDING[status?.pendingInteraction?.kind];
  if (pending) return pending;
  if (status?.running) return ["Running", when].filter(Boolean).join(" \xB7 ");
  if (status?.completionUnread) return [status.completionFailed ? "Run failed" : "Unread", when].filter(Boolean).join(" \xB7 ");
  return when;
}

// lucide:lucide
var lucide_default = { "mail-unread-outline": { "body": '<path d="M12.674 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4.675" /><path d="m2 7 9 5.701a2 2 0 0 0 2 0l1.084-.686" /><circle cx="19" cy="7" r="3" />', "fill": false }, "mail-read-outline": { "body": '<path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0z" /><path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" />', "fill": false }, "remote-connection-outline": { "body": '<path d="M10 14v4" /><path d="M18 5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h7" /><path d="M7 18h4" /><rect x="15" y="9" width="7" height="12" rx="2" />', "fill": false }, "layers-outline": { "body": '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />', "fill": false }, "save-outline": { "body": '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" />', "fill": false }, "new-chat-outline": { "body": '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />', "fill": false }, "search-outline": { "body": '<path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />', "fill": false }, "eye-outline": { "body": '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" />', "fill": false }, "eye-off-outline": { "body": '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49" /><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" /><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" /><path d="m2 2 20 20" />', "fill": false }, "globe-outline": { "body": '<circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" />', "fill": false }, "settings-outline": { "body": '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle cx="12" cy="12" r="3" />', "fill": false }, "panel-left-outline": { "body": '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" />', "fill": false }, "ellipsis-outline": { "body": '<circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />', "fill": false }, "plus-outline": { "body": '<path d="M5 12h14" /><path d="M12 5v14" />', "fill": false }, "check-outline": { "body": '<path d="M20 6 9 17l-5-5" />', "fill": false }, "branch-outline": { "body": '<path d="M15 6a9 9 0 0 0-9 9V3" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" />', "fill": false }, "chevron-down-outline": { "body": '<path d="m6 9 6 6 6-6" />', "fill": false }, "chevron-left-outline": { "body": '<path d="m15 18-6-6 6-6" />', "fill": false }, "chevron-right-outline": { "body": '<path d="m9 18 6-6-6-6" />', "fill": false }, "chevron-up-outline": { "body": '<path d="m18 15-6-6-6 6" />', "fill": false }, "close-outline": { "body": '<path d="M18 6 6 18" /><path d="m6 6 12 12" />', "fill": false }, "close-fill": { "body": '<path d="M18 6 6 18" /><path d="m6 6 12 12" />', "fill": false }, "copy-outline": { "body": '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />', "fill": false }, "refresh-outline": { "body": '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" />', "fill": false }, "like-outline": { "body": '<path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88" /><path d="M7 10v12" />', "fill": false }, "like-fill": { "body": '<path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88" /><path d="M7 10v12" />', "fill": true }, "dislike-outline": { "body": '<path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88" /><path d="M17 14V2" />', "fill": false }, "dislike-fill": { "body": '<path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88" /><path d="M17 14V2" />', "fill": true }, "share-outline": { "body": '<path d="M12 2v13" /><path d="m16 6-4-4-4 4" /><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />', "fill": false }, "deliver-doc": { "body": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" />', "fill": false }, "edit-outline": { "body": '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" />', "fill": false }, "think-outline": { "body": '<path d="M12 18V5" /><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4" /><path d="M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294" /><path d="M17.996 5.125a4 4 0 0 1 2.526 5.77" /><path d="M18 18a4 4 0 0 0 2-7.465" /><path d="M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517" /><path d="M6 18a4 4 0 0 1-2-7.465" /><path d="M6.004 5.125a4 4 0 0 0-2.526 5.77" />', "fill": false }, "agent-preset-outline": { "body": '<path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" />', "fill": false }, "hub-outline": { "body": '<rect x="16" y="16" width="6" height="6" rx="1" /><rect x="2" y="16" width="6" height="6" rx="1" /><rect x="9" y="2" width="6" height="6" rx="1" /><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" /><path d="M12 12V8" />', "fill": false }, "browse-outline": { "body": '<circle cx="12" cy="12" r="10" /><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />', "fill": false }, "context-injection-outline": { "body": '<path d="M14 2v5a1 1 0 0 0 1 1h5" /><path d="M4 11V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1" /><path d="M4 15h8" /><path d="m9 18 3-3-3-3" />', "fill": false }, "link-outline": { "body": '<path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><path d="m9 15 6-6" />', "fill": false }, "right-up-outline": { "body": '<path d="M7 7h10v10" /><path d="M7 17 17 7" />', "fill": false }, "enhance-outline": { "body": '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" /><path d="m14 7 3 3" /><path d="M5 6v4" /><path d="M19 14v4" /><path d="M10 2v2" /><path d="M7 8H3" /><path d="M21 16h-4" /><path d="M11 3H9" />', "fill": false }, "trash-outline": { "body": '<path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />', "fill": false }, "warning-outline": { "body": '<circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" />', "fill": false }, "warning-triangle-outline": { "body": '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" />', "fill": false }, "user-outline": { "body": '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />', "fill": false }, "users-outline": { "body": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" />', "fill": false }, "paper-plane-outline": { "body": '<path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z" /><path d="M20.7 3.3 9.34 14.66" />', "fill": false }, "stop-fill": { "body": '<rect width="18" height="18" x="3" y="3" rx="2" />', "fill": true }, "paperclip-outline": { "body": '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551" />', "fill": false }, "loading-outline": { "body": '<path d="M21 12a9 9 0 1 1-6.219-8.56" />', "fill": false }, "download-outline": { "body": '<path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />', "fill": false }, "upload-outline": { "body": '<path d="M12 3v12" /><path d="m17 8-5-5-5 5" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />', "fill": false }, "play-outline": { "body": '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />', "fill": false }, "pause-outline": { "body": '<rect x="14" y="3" width="5" height="18" rx="1" /><rect x="5" y="3" width="5" height="18" rx="1" />', "fill": false }, "speaker-outline": { "body": '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" /><path d="M16 9a5 5 0 0 1 0 6" /><path d="M19.364 18.364a9 9 0 0 0 0-12.728" />', "fill": false }, "fullscreen-outline": { "body": '<path d="M15 3h6v6" /><path d="m21 3-7 7" /><path d="m3 21 7-7" /><path d="M9 21H3v-6" />', "fill": false }, "code-outline": { "body": '<path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" />', "fill": false }, "cordis-plugin-outline": { "body": '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z" />', "fill": false }, "api-outline": { "body": '<path d="M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2" /><path d="m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06" /><path d="m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8" />', "fill": false }, "personalization-outline": { "body": '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" /><circle cx="13.5" cy="6.5" r=".5" fill="currentColor" /><circle cx="17.5" cy="10.5" r=".5" fill="currentColor" /><circle cx="6.5" cy="12.5" r=".5" fill="currentColor" /><circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />', "fill": false }, "project-add-outline": { "body": '<path d="M12 10v6" /><path d="M9 13h6" /><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />', "fill": false }, "folder-open-outline": { "body": '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />', "fill": false }, "folder-open": { "body": '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />', "fill": false }, "folder-close": { "body": '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />', "fill": false }, "light-outline": { "body": '<circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />', "fill": false }, "dark-outline": { "body": '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />', "fill": false }, "followsystem-outline": { "body": '<rect width="20" height="14" x="2" y="3" rx="2" /><line x1="8" x2="16" y1="21" y2="21" /><line x1="12" x2="12" y1="17" y2="21" />', "fill": false }, "data-outline": { "body": '<path d="M3 3v16a2 2 0 0 0 2 2h16" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" />', "fill": false }, "database-outline": { "body": '<ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14a9 3 0 0 0 18 0V5" /><path d="M3 12a9 3 0 0 0 18 0" />', "fill": false }, "clock-outline": { "body": '<circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />', "fill": false }, "gauge-outline": { "body": '<path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" />', "fill": false }, "send-outline": { "body": '<path d="m5 12 7-7 7 7" /><path d="M12 19V5" />', "fill": false }, "queue-outline": { "body": '<path d="M16 5H3" /><path d="M16 12H3" /><path d="M9 19H3" /><path d="m16 16-3 3 3 3" /><path d="M21 5v12a2 2 0 0 1-2 2h-6" />', "fill": false }, "checklist-outline": { "body": '<path d="M13 5h8" /><path d="M13 12h8" /><path d="M13 19h8" /><path d="m3 17 2 2 4-4" /><rect x="3" y="4" width="6" height="6" rx="1" />', "fill": false }, "list-pen-outline": { "body": '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" /><path d="M2 6h4" /><path d="M2 10h4" /><path d="M2 14h4" /><path d="M2 18h4" /><path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />', "fill": false }, "files-diff-outline": { "body": '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" /><path d="M9 10h6" /><path d="M12 13V7" /><path d="M9 17h6" />', "fill": false }, "goal-outline": { "body": '<circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" />', "fill": false }, "sparkle": { "body": '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />', "fill": false }, "inspect-outline": { "body": '<path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" /><circle cx="12" cy="12" r="3" /><path d="m16 16-1.9-1.9" />', "fill": false }, "skill-outline": { "body": '<path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />', "fill": false }, "question-outline": { "body": '<circle cx="12" cy="12" r="10" /><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" /><path d="M12 17h.01" />', "fill": false }, "info-outline": { "body": '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />', "fill": false }, "plugin-pinwheel-outline": { "body": '<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2" /><rect x="14" y="2" width="8" height="8" rx="1" />', "fill": false }, "alarm-clock-outline": { "body": '<circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M5 3 2 6" /><path d="m22 6-3-3" /><path d="M6.38 18.7 4 21" /><path d="M17.64 18.67 20 21" />', "fill": false }, "archive-outline": { "body": '<rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" />', "fill": false }, "wrap-lines-outline": { "body": '<path d="m16 16-3 3 3 3" /><path d="M3 12h14.5a1 1 0 0 1 0 7H13" /><path d="M3 19h6" /><path d="M3 5h18" />', "fill": false }, "compare-split-outline": { "body": '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M12 3v18" />', "fill": false }, "plan-outline": { "body": '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" /><path d="M15 5.764v15" /><path d="M9 3.236v15" />', "fill": false }, "compact-outline": { "body": '<path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8" /><path d="M9 19.8V15m0 0H4.2M9 15l-6 6" /><path d="M15 4.2V9m0 0h4.8M15 9l6-6" /><path d="M9 4.2V9m0 0H4.2M9 9 3 3" />', "fill": false }, "shield-outline": { "body": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />', "fill": false }, "check-circle-outline": { "body": '<circle cx="12" cy="12" r="10" /><path d="m16 9-5.5 5.5L8 12" />', "fill": false }, "unarchive-outline": { "body": '<path d="M12 13v8" /><path d="M20 8v11a2 2 0 0 1-2 2h-2" /><path d="M4 8v11a2 2 0 0 0 2 2h2" /><path d="m9 16 3-3 3 3" /><rect x="2" y="3" width="20" height="5" rx="1" />', "fill": false }, "pin-outline": { "body": '<path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />', "fill": false }, "pin-fill": { "body": '<path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />', "fill": true }, "flat-list-outline": { "body": '<path d="M3 5h.01" /><path d="M3 12h.01" /><path d="M3 19h.01" /><path d="M8 5h13" /><path d="M8 12h13" /><path d="M8 19h13" />', "fill": false }, "workspace-tree-outline": { "body": '<path d="M8 5h13" /><path d="M13 12h8" /><path d="M13 19h8" /><path d="M3 10a2 2 0 0 0 2 2h3" /><path d="M3 5v12a2 2 0 0 0 2 2h3" />', "fill": false }, "chevrons-up-down-outline": { "body": '<path d="m7 15 5 5 5-5" /><path d="m7 9 5-5 5 5" />', "fill": false }, "drag-handle-outline": { "body": '<circle cx="9" cy="12" r="1" /><circle cx="9" cy="5" r="1" /><circle cx="9" cy="19" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="15" cy="5" r="1" /><circle cx="15" cy="19" r="1" />', "fill": false }, "archive-off-outline": { "body": '<rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="m9.5 17 5-5" /><path d="m9.5 12 5 5" />', "fill": false }, "archive-check-outline": { "body": '<path d="M12 22V12" /><path d="m16 17 2 2 4-4" /><path d="M21 11.127V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.32-.753" /><path d="M3.29 7 12 12l8.71-5" /><path d="m7.5 4.27 8.997 5.148" />', "fill": false }, "sliders-two-outline": { "body": '<path d="M10 5H3" /><path d="M12 19H3" /><path d="M14 3v4" /><path d="M16 17v4" /><path d="M21 12h-9" /><path d="M21 19h-5" /><path d="M21 5h-7" /><path d="M8 10v4" /><path d="M8 12H3" />', "fill": false }, "microphone-outline": { "body": '<path d="M12 19v3" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><rect x="9" y="2" width="6" height="13" rx="3" />', "fill": false }, "apps-add-outline": { "body": '<circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />', "fill": false }, "apps-add-compact-outline": { "body": '<path d="M12 3v17a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1H3" /><path d="M16 19h6" /><path d="M19 22v-6" />', "fill": false }, "wifi-outline": { "body": '<path d="M12 20h.01" /><path d="M2 8.82a15 15 0 0 1 20 0" /><path d="M5 12.859a10 10 0 0 1 14 0" /><path d="M8.5 16.429a5 5 0 0 1 7 0" />', "fill": false }, "wifi-off-outline": { "body": '<path d="M12 20h.01" /><path d="M8.5 16.429a5 5 0 0 1 7 0" /><path d="M5 12.859a10 10 0 0 1 5.17-2.69" /><path d="M19 12.859a10 10 0 0 0-2.007-1.523" /><path d="M2 8.82a15 15 0 0 1 4.177-2.643" /><path d="M22 8.82a15 15 0 0 0-11.288-3.764" /><path d="m2 2 20 20" />', "fill": false }, "cursor-outline": { "body": '<path d="M13.97 15.76a3 3 0 0 1 1.8-1.8l5.71-2.08a1 1 0 0 0-.1-1.8l-17-7a1 1 0 0 0-1.3 1.3l7 17a1 1 0 0 0 1.86-.04z" />', "fill": false }, "keyboard-outline": { "body": '<path d="M10 8h.01" /><path d="M12 12h.01" /><path d="M14 8h.01" /><path d="M16 12h.01" /><path d="M18 8h.01" /><path d="M6 8h.01" /><path d="M7 16h10" /><path d="M8 12h.01" /><rect width="20" height="16" x="2" y="4" rx="2" />', "fill": false }, "screenshot-outline": { "body": '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" /><circle cx="12" cy="13" r="3" />', "fill": false }, "window-outline": { "body": '<rect x="2" y="4" width="20" height="16" rx="2" /><path d="M14 4v4" /><path d="M18 4v4" /><path d="M2 8h20" />', "fill": false }, "terminal-outline": { "body": '<path d="m7 11 2-2-2-2" /><path d="M11 13h4" /><rect width="18" height="18" x="3" y="3" rx="2" ry="2" />', "fill": false }, "agents-outline": { "body": '<path d="M12 6V2H8" /><path d="M15 11v2" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="M20 16a2 2 0 0 1-2 2H8.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 4 20.286V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z" /><path d="M9 11v2" />', "fill": false }, "quote-outline": { "body": '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" /><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" />', "fill": false } };

// src/client/icons.js
var STROKE = { regular: 1.75, medium: 2 };
var ROOT = { viewBox: "0 0 24 24", stroke: "currentColor", "stroke-linecap": "round", "stroke-linejoin": "round" };
function installIcons(ctx) {
  ctx.effect(() => {
    const saved = /* @__PURE__ */ new Map();
    const sync = () => {
      const sprite = document.querySelector("svg[data-dsh-icon-sprite]");
      if (sprite !== spriteSeen) watch(sprite);
      if (!sprite) return;
      const themed = ctx.theme.getTheme().active.icons ?? {};
      const byId = new Map([...sprite.children].map((el) => [el.id, el]));
      for (const symbol of saved.keys()) if (!symbol.isConnected) saved.delete(symbol);
      for (const [glyph, { body, fill }] of Object.entries(lucide_default)) {
        for (const [weight, stroke] of Object.entries(STROKE)) {
          const id = `dsw-icon-${glyph}-${weight}`;
          const symbol = byId.get(id);
          if (!symbol || saved.has(symbol) || id in themed) continue;
          saved.set(symbol, [[...symbol.attributes].map((a) => [a.name, a.value]), symbol.innerHTML]);
          for (const { name } of [...symbol.attributes]) if (name !== "id") symbol.removeAttribute(name);
          for (const [k, v] of Object.entries({ ...ROOT, fill: fill ? "currentColor" : "none", "stroke-width": stroke })) symbol.setAttribute(k, v);
          symbol.innerHTML = body;
        }
      }
    };
    let spriteSeen = null;
    const spriteWatch = new MutationObserver(sync);
    const watch = (sprite) => {
      spriteSeen = sprite;
      spriteWatch.disconnect();
      if (sprite) spriteWatch.observe(sprite, { childList: true });
    };
    const bodyWatch = new MutationObserver(() => {
      if (document.querySelector("svg[data-dsh-icon-sprite]") !== spriteSeen) sync();
    });
    bodyWatch.observe(document.body, { childList: true });
    sync();
    return () => {
      bodyWatch.disconnect();
      spriteWatch.disconnect();
      for (const [symbol, [attributes, children]] of saved) {
        if (!symbol.isConnected) continue;
        for (const { name } of [...symbol.attributes]) symbol.removeAttribute(name);
        for (const [k, v] of attributes) symbol.setAttribute(k, v);
        symbol.innerHTML = children;
      }
    };
  }, "hookah-ui: Lucide icons");
}

// src/client/brand.jsx
var import_react = require("react");

// src/client/brand-art.js
var BOWL = "M8.4 1.5A.5.5 0 0 1 8.9 1H13.1A.5.5 0 0 1 13.6 1.5V1.9A.5.5 0 0 1 13.1 2.4H8.9A.5.5 0 0 1 8.4 1.9ZM9 2.4H13C13 3.7 12.25 4.3 11.9 5.1H10.1C9.75 4.3 9 3.7 9 2.4Z";
var TRAY = "M6.2 5.6H15.8C15.8 6.65 13.9 7.15 11 7.15C8.1 7.15 6.2 6.65 6.2 5.6Z";
var STEM = "M10.15 7.1H11.85V12.9H10.15ZM9.75 8.6H12.25A.65.65 0 0 1 12.25 9.9H9.75A.65.65 0 0 1 9.75 8.6ZM11.8 10.55H12.9V11.65H11.8Z";
var VASE = "M9.35 12.75H12.65A.45.45 0 0 1 12.65 13.65H9.35A.45.45 0 0 1 9.35 12.75ZM9.95 13.6H12.05C12.05 15 16.2 15.7 16.2 19.05C16.2 21.95 13.9 23.25 11 23.25C8.1 23.25 5.8 21.95 5.8 19.05C5.8 15.7 9.95 15 9.95 13.6Z";
var TIP = "M19.05 16.5H21.25L20.85 21.5C20.82 22.15 19.48 22.15 19.45 21.5Z";
var MARK = BOWL + TRAY + STEM + VASE + TIP;
var HOSE = "M12.8 11.1C17.5 11.1 20.15 12.9 20.15 16.7";
var GLYPHS = [
  "M29.350 8.926H29.790C29.838 8.871 29.885 8.824 29.934 8.777C30.533 8.231 31.451 8.035 32.353 8.035C33.767 8.035 35.180 8.386 36.106 9.363C37.032 10.340 37.360 11.840 37.360 13.332V18.622H35.371V13.324C35.371 12.426 35.171 11.528 34.613 10.942C34.054 10.356 33.207 10.145 32.361 10.145C31.515 10.145 30.660 10.356 30.109 10.942C29.558 11.528 29.350 12.426 29.350 13.324V18.622H26.956V4.628H29.350Z",
  "M44.194 18.622C42.724 18.622 41.254 18.271 40.291 17.294C39.328 16.317 38.988 14.817 38.988 13.325C38.988 11.833 39.336 10.340 40.291 9.356C41.254 8.379 42.724 8.035 44.186 8.035C45.648 8.035 47.118 8.379 48.081 9.356C49.036 10.340 49.385 11.833 49.385 13.325C49.385 14.817 49.044 16.317 48.081 17.294C47.118 18.271 45.648 18.622 44.178 18.622ZM44.186 10.152C43.287 10.152 42.379 10.363 41.793 10.949C41.207 11.535 40.987 12.434 40.987 13.333C40.987 14.231 41.199 15.129 41.793 15.715C42.387 16.301 43.287 16.512 44.186 16.512C45.086 16.512 45.986 16.301 46.580 15.715C47.174 15.129 47.386 14.231 47.386 13.333C47.386 12.434 47.165 11.535 46.580 10.949C45.994 10.363 45.086 10.152 44.186 10.152Z",
  "M56.224 18.622C54.754 18.622 53.284 18.271 52.321 17.294C51.358 16.317 51.018 14.817 51.018 13.325C51.018 11.833 51.366 10.340 52.321 9.356C53.284 8.379 54.754 8.035 56.216 8.035C57.678 8.035 59.148 8.379 60.111 9.356C61.066 10.340 61.415 11.833 61.415 13.325C61.415 14.817 61.074 16.317 60.111 17.294C59.148 18.271 57.678 18.622 56.208 18.622ZM56.216 10.152C55.317 10.152 54.409 10.363 53.823 10.949C53.237 11.535 53.017 12.434 53.017 13.333C53.017 14.231 53.229 15.129 53.823 15.715C54.417 16.301 55.317 16.512 56.216 16.512C57.116 16.512 58.016 16.301 58.610 15.715C59.204 15.129 59.416 14.231 59.416 13.333C59.416 12.434 59.195 11.535 58.610 10.949C58.024 10.363 57.116 10.152 56.216 10.152Z",
  "M 65.442 4.628H 63.046V 18.622H 65.442V 4.628ZM 69.531 12.815L 73.459 18.621H 70.496L 66.567 12.815L 70.496 8.151H 73.459L 69.531 12.815Z",
  "M 80.075 8.035H 81.440V 10.152H 80.075C 79.229 10.152 78.375 10.363 77.823 10.949C 77.273 11.535 77.065 12.434 77.065 13.333C 77.065 14.231 77.265 15.129 77.823 15.715C 78.382 16.301 79.229 16.512 80.075 16.512C 80.922 16.512 81.776 16.301 82.327 15.715C 82.878 15.129 83.086 14.231 83.086 13.333V 8.035H 85.481V 18.622H 83.086V 17.731H 82.646C 82.598 17.786 82.551 17.833 82.503 17.880C 81.904 18.426 80.985 18.622 80.083 18.622C 78.669 18.622 77.256 18.271 76.330 17.294C 75.404 16.317 75.076 14.817 75.076 13.325C 75.076 11.833 75.412 10.340 76.330 9.356C 77.256 8.379 78.669 8.035 80.075 8.035Z",
  "M89.500 8.926H89.940C89.988 8.871 90.035 8.824 90.084 8.777C90.683 8.231 91.601 8.035 92.503 8.035C93.917 8.035 95.330 8.386 96.256 9.363C97.182 10.340 97.510 11.840 97.510 13.332V18.622H95.521V13.324C95.521 12.426 95.321 11.528 94.763 10.942C94.204 10.356 93.357 10.145 92.511 10.145C91.665 10.145 90.810 10.356 90.259 10.942C89.708 11.528 89.500 12.426 89.500 13.324V18.622H87.106V4.628H89.500Z"
];
var LETTERS = GLYPHS.join("");
var BADGE_SHIFT = -24.008;
var BADGE_RECT = { x: 129.348, y: 5.5, width: 52, height: 14, rx: 2 };
var BADGE_LETTERS = [
  "M132.848 8.93205H134.08V16.137H132.848V8.93205ZM136.5 8.93205H137.732V16.137H136.5V8.93205ZM133.365 13.024V11.99H137.193V13.024H133.365Z",
  "M140.397 14.432L140.672 13.453H143.202L143.532 14.432H140.397ZM140.287 16.137H139.055L141.277 8.93205H142.201L142.146 9.74605L140.947 13.915H140.969L140.287 16.137ZM145.039 16.137H143.741L143.07 13.948L143.081 13.937L141.871 9.74605L141.926 8.93205H142.817L145.039 16.137Z",
  "M146.846 8.93205H149.068C149.852 8.93205 150.443 9.11538 150.839 9.48205C151.235 9.84138 151.433 10.3327 151.433 10.956C151.433 11.22 151.396 11.4657 151.323 11.693C151.249 11.9204 151.125 12.1257 150.949 12.309C150.773 12.4924 150.531 12.65 150.223 12.782C149.922 12.9067 149.541 13.0057 149.079 13.079V13.321H146.846V12.639L148.023 12.485C148.631 12.4044 149.09 12.298 149.398 12.166C149.706 12.034 149.915 11.8764 150.025 11.693C150.135 11.5024 150.19 11.2934 150.19 11.066C150.19 10.6994 150.083 10.417 149.871 10.219C149.658 10.021 149.324 9.92205 148.87 9.92205H146.846V8.93205ZM146.395 8.93205H147.627V16.137H146.395V8.93205ZM151.917 16.093V16.137H150.366L149.024 14.322C148.87 14.1094 148.73 13.9407 148.606 13.816C148.481 13.684 148.345 13.5887 148.199 13.53C148.052 13.464 147.872 13.42 147.66 13.398C147.447 13.3687 147.176 13.3504 146.846 13.343V13.145H149.079C149.233 13.211 149.368 13.2844 149.486 13.365C149.61 13.4457 149.735 13.5447 149.86 13.662C149.992 13.7794 150.138 13.937 150.3 14.135L151.917 16.093Z",
  "M153.58 9.57005L153.591 8.93205H154.46L157.584 15.51V16.137H156.704L153.58 9.57005ZM158.024 16.137H156.968L156.88 8.93205H158.024V16.137ZM154.24 16.137H153.096V8.93205H154.152L154.24 16.137Z",
  "M159.963 8.93205H161.206V16.137H159.963V8.93205ZM160.095 9.96605V8.93205H164.858V9.96605H160.095ZM160.095 16.137V15.103H164.902V16.137H160.095ZM160.095 13.013V11.99H164.374V13.013H160.095Z",
  "M169.052 15.257C169.543 15.257 169.895 15.1654 170.108 14.982C170.328 14.7987 170.438 14.5457 170.438 14.223C170.438 14.047 170.405 13.8967 170.339 13.772C170.273 13.6474 170.152 13.5337 169.976 13.431C169.807 13.321 169.558 13.2147 169.228 13.112L168.491 12.881C167.846 12.6757 167.38 12.4044 167.094 12.067C166.808 11.7297 166.665 11.3007 166.665 10.78C166.665 10.428 166.76 10.1017 166.951 9.80105C167.142 9.50038 167.428 9.25838 167.809 9.07505C168.19 8.89172 168.663 8.80005 169.228 8.80005C169.631 8.80005 169.998 8.82938 170.328 8.88805C170.665 8.93938 171.039 9.01638 171.45 9.11905L171.274 10.175C170.834 10.0504 170.442 9.96238 170.097 9.91105C169.76 9.85238 169.463 9.82305 169.206 9.82305C168.737 9.82305 168.403 9.90738 168.205 10.076C168.007 10.2374 167.908 10.439 167.908 10.681C167.908 10.857 167.941 11.0147 168.007 11.154C168.073 11.286 168.19 11.407 168.359 11.517C168.535 11.627 168.784 11.7334 169.107 11.836L169.866 12.078C170.526 12.276 170.995 12.5327 171.274 12.848C171.553 13.156 171.692 13.585 171.692 14.135C171.692 14.5604 171.589 14.9344 171.384 15.257C171.179 15.5797 170.878 15.8327 170.482 16.016C170.093 16.1994 169.609 16.291 169.03 16.291C168.627 16.291 168.212 16.247 167.787 16.159C167.362 16.071 166.9 15.9427 166.401 15.774L166.665 14.718C167.156 14.894 167.6 15.0297 167.996 15.125C168.399 15.213 168.751 15.257 169.052 15.257Z",
  "M175.809 15.257C176.3 15.257 176.652 15.1654 176.865 14.982C177.085 14.7987 177.195 14.5457 177.195 14.223C177.195 14.047 177.162 13.8967 177.096 13.772C177.03 13.6474 176.909 13.5337 176.733 13.431C176.564 13.321 176.315 13.2147 175.985 13.112L175.248 12.881C174.603 12.6757 174.137 12.4044 173.851 12.067C173.565 11.7297 173.422 11.3007 173.422 10.78C173.422 10.428 173.517 10.1017 173.708 9.80105C173.899 9.50038 174.185 9.25838 174.566 9.07505C174.947 8.89172 175.42 8.80005 175.985 8.80005C176.388 8.80005 176.755 8.82938 177.085 8.88805C177.422 8.93938 177.796 9.01638 178.207 9.11905L178.031 10.175C177.591 10.0504 177.199 9.96238 176.854 9.91105C176.517 9.85238 176.22 9.82305 175.963 9.82305C175.494 9.82305 175.16 9.90738 174.962 10.076C174.764 10.2374 174.665 10.439 174.665 10.681C174.665 10.857 174.698 11.0147 174.764 11.154C174.83 11.286 174.947 11.407 175.116 11.517C175.292 11.627 175.541 11.7334 175.864 11.836L176.623 12.078C177.283 12.276 177.752 12.5327 178.031 12.848C178.31 13.156 178.449 13.585 178.449 14.135C178.449 14.5604 178.346 14.9344 178.141 15.257C177.936 15.5797 177.635 15.8327 177.239 16.016C176.85 16.1994 176.366 16.291 175.787 16.291C175.384 16.291 174.969 16.247 174.544 16.159C174.119 16.071 173.657 15.9427 173.158 15.774L173.422 14.718C173.913 14.894 174.357 15.0297 174.753 15.125C175.156 15.213 175.508 15.257 175.809 15.257Z"
];

// src/client/pixel-hookah.js
function attachPixelHookah(canvas) {
  const ctx = canvas.getContext("2d");
  if (ctx === null) return { play() {
  }, redraw() {
  }, dispose() {
  } };
  const COLS = 192, ROWS = 108, ABOVE = 60;
  const FPS = 24;
  const REST = 0.45;
  const PHRASES = [
    "ctx.plugin(Hookah)",
    "await coals.heat()",
    "bowl.pack(flavour)",
    "hose.draw()",
    "water.bubble()",
    "smoke.rise()",
    "await session.puff()",
    "// Into the Unknown",
    "const ring = smoke.ring()",
    "yield exhale",
    'ctx.on("turn/end", inhale)',
    "await agent.run()",
    "return next()",
    "useSession()",
    "type Context = Harness",
    "MCP.connect()"
  ];
  let nextFill = "pixels", fill = "pixels";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const S = 3.25, OX = 96 - 13.5 * S, OY = 104 - 23.2 * S;
  const g = (x, y) => [OX + x * S, OY + y * S];
  const WATER = 18.2;
  const base = new Float32Array(COLS * ROWS);
  const vase = new Uint8Array(COLS * ROWS);
  (() => {
    const off = document.createElement("canvas");
    off.width = COLS;
    off.height = ROWS;
    const o = off.getContext("2d", { willReadFrequently: true });
    o.setTransform(S, 0, 0, S, OX, OY);
    const fill2 = (d, v) => {
      o.fillStyle = `rgb(${v},${v},${v})`;
      o.fill(new Path2D(d));
    };
    o.lineCap = "round";
    const lin = (x0, x1, c0, c1) => {
      const gr = o.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, c0);
      gr.addColorStop(1, c1);
      return gr;
    };
    const grey = (v) => `rgb(${v},${v},${v})`;
    const glass = o.createRadialGradient(8.6, 15.6, 0.4, 11, 18.6, 6.2);
    glass.addColorStop(0, grey(150));
    glass.addColorStop(0.35, grey(70));
    glass.addColorStop(1, grey(110));
    o.fillStyle = glass;
    o.fill(new Path2D(VASE));
    o.save();
    o.clip(new Path2D(VASE));
    const water = o.createRadialGradient(8.4, 18.4, 0.5, 11.4, 20.4, 6);
    water.addColorStop(0, grey(255));
    water.addColorStop(0.55, grey(200));
    water.addColorStop(1, grey(120));
    o.fillStyle = water;
    o.fillRect(0, WATER, 24, 10);
    o.restore();
    o.strokeStyle = grey(235);
    o.lineWidth = 0.42;
    o.stroke(new Path2D(VASE));
    o.fillStyle = lin(7.9, 14.1, grey(255), grey(150));
    o.fill(new Path2D(BOWL));
    o.fillStyle = lin(6, 16, grey(255), grey(140));
    o.fill(new Path2D(TRAY));
    o.fillStyle = lin(9.4, 13, grey(255), grey(150));
    o.fill(new Path2D(STEM));
    o.strokeStyle = grey(190);
    o.lineWidth = 1.3;
    o.stroke(new Path2D(HOSE));
    o.fillStyle = lin(19, 21.3, grey(255), grey(160));
    o.fill(new Path2D(TIP));
    const px = o.getImageData(0, 0, COLS, ROWS).data;
    for (let i = 0; i < COLS * ROWS; i++) {
      const n = Math.sin(i * 12.9898 + i % COLS * 78.233) * 43758.5453;
      base[i] = px[i * 4] / 255 * (0.82 + 0.36 * (n - Math.floor(n)));
    }
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.clearRect(0, 0, COLS, ROWS);
    o.setTransform(S, 0, 0, S, OX, OY);
    o.save();
    o.clip(new Path2D(VASE));
    o.fillStyle = "#fff";
    o.fillRect(0, WATER + 0.5, 24, 10);
    o.restore();
    const w = o.getImageData(0, 0, COLS, ROWS).data;
    for (let i = 0; i < COLS * ROWS; i++) vase[i] = w[i * 4] > 200 ? 1 : 0;
  })();
  const smoke = new Float32Array(COLS * (ROWS + ABOVE));
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const fade = (q) => q * q * (3 - 2 * q);
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  let rings = [];
  const field = new Float32Array(COLS * (ROWS + ABOVE));
  const ringf = new Float32Array(COLS * (ROWS + ABOVE));
  let parts = [], bubbles = [];
  let width = 0, height = 0, cell = 0, left = 0, top = 0;
  let raf = 0, last = 0, t0 = performance.now(), puffAt = -Infinity, spawnAcc = 0;
  const [bx, by] = g(11, 0.9);
  const [mx, my] = g(20.15, 22);
  function spawn(x, y, n, o) {
    for (let k = 0; k < n; k++) parts.push({
      x0: x + (Math.random() - 0.5) * (o.spread ?? 1.5),
      x,
      y,
      vx: (o.vx ?? 0) + (Math.random() - 0.5) * 0.8,
      vy: -(o.speed ?? 6) * (0.75 + Math.random() * 0.5),
      drift: (Math.random() - 0.5) * (o.drift ?? 3),
      r0: o.r0 ?? 1.1,
      r1: (o.r1 ?? 5) * (0.8 + Math.random() * 0.4),
      age: 0,
      life: (o.life ?? 6) * (0.8 + Math.random() * 0.4),
      k: o.k ?? 0.5,
      ph: Math.random() * 6.28,
      wob: o.wob ?? 2.2
    });
  }
  function step(dt, now) {
    const t = (now - t0) / 1e3;
    const since = (now - puffAt) / 1e3;
    {
      spawnAcc += dt * 3;
      while (spawnAcc >= 1) {
        spawnAcc -= 1;
        spawn(bx, by, 1, { speed: 5, r1: 5, k: 0.26, life: 7, spread: 0.8, wob: 3 });
      }
    }
    if (since < 5.5) {
      if (since < 2.4 && Math.random() < dt * 14) {
        const cols = [];
        for (let x2 = Math.round(g(7, 0)[0]); x2 <= Math.round(g(15, 0)[0]); x2++) cols.push(x2);
        const x = cols[Math.floor(Math.random() * cols.length)];
        bubbles.push({ x, y: g(0, 22.4)[1], v: 7 + Math.random() * 6 });
      }
      if (since > 0.4 && since < 2.6) spawn(bx, by, Math.random() < dt * 7 ? 1 : 0, { speed: 8, r1: 7, k: 0.7, life: 6.5, wob: 5, drift: 7 });
      if (since > 1.1 && since < 1.9) spawn(mx + 1, my - 1, Math.random() < dt * 30 ? 1 : 0, { speed: 4, vx: 8, r1: 8, k: 0.5, life: 5, spread: 2, wob: 4, drift: 8 });
      for (const at of [1.6, 2.5]) if (since - dt < at && since >= at) rings.push({ x: mx + 3, y: my - 9, age: 0 });
    }
    smoke.fill(0);
    ringf.fill(0);
    rings = rings.filter((r) => (r.age += dt) < 4.5);
    for (const r of rings) {
      const u = r.age / 4.5, R = 3 + 14 * Math.sqrt(u), cx = r.x - 22 * u, cy = r.y - 42 * u + ABOVE, a = 1.4 * Math.min(1, u * 10) * (1 - u) ** 1.2;
      for (let y = Math.max(0, Math.floor(cy - R * 0.5 - 2)); y <= Math.ceil(cy + R * 0.5 + 2); y++) {
        for (let x = Math.max(0, Math.floor(cx - R - 2)); x <= Math.min(COLS - 1, Math.ceil(cx + R + 2)); x++) {
          const d = Math.abs(Math.hypot((x + 0.5 - cx) / R, (y + 0.5 - cy) / (R * 0.45)) - 1) * R;
          if (d < 2 && y < ROWS + ABOVE) ringf[y * COLS + x] += a * (1 - d / 2);
        }
      }
    }
    parts = parts.filter((p) => (p.age += dt) < p.life);
    for (const p of parts) {
      const u = p.age / p.life;
      p.y += p.vy * dt * (1 - 0.45 * u);
      const wind = 4 * Math.sin((by - p.y) * 0.07 - t * 0.6) + 2.5 * Math.sin((by - p.y) * 0.17 + t * 0.9);
      p.x0 += (p.vx * (1 - 0.5 * u) + p.drift * u) * dt;
      p.x = p.x0 + wind * Math.min(1, u * 2.5) + p.wob * u * Math.sin(p.ph + p.age * 1.4);
      const r = p.r0 + (p.r1 - p.r0) * Math.sqrt(u);
      const a = p.k * Math.min(1, u * 8) * (1 - u) ** 1.5;
      const cx = p.x, cy = p.y + ABOVE;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(ROWS + ABOVE - 1, Math.ceil(cy + r)); y++) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(COLS - 1, Math.ceil(cx + r)); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
          if (d < 1) smoke[y * COLS + x] += a * (1 - d * d);
        }
      }
    }
    bubbles = bubbles.filter((b) => (b.y -= b.v * dt) > g(0, WATER + 0.6)[1]);
  }
  function dot(x, y, a, size) {
    if (a < 0.02) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.beginPath();
    ctx.arc(left + (x + 0.5) * cell, top + (y + 0.5) * cell, cell * size, 0, Math.PI * 2);
    ctx.fill();
  }
  function active(since) {
    return since < 0 || since > 5.5 ? 0 : Math.min(1, since / 0.5, (5.5 - since) / 1.5);
  }
  function build(now) {
    const t = (now - t0) / 1e3;
    const since = (now - puffAt) / 1e3;
    const level = REST + (1 - REST) * active(since);
    const glow = Math.max(0.15, since < 4 ? Math.sin(Math.min(1, since / 0.6) * Math.PI / 2) * (1 - Math.max(0, since - 2.5) / 1.5) : 0);
    field.fill(0);
    const hole = /* @__PURE__ */ new Set(), cap = /* @__PURE__ */ new Set();
    for (const b of bubbles) {
      const i = Math.round(b.y) * COLS + b.x;
      hole.add(i);
      hole.add(i + 1);
      cap.add(i - COLS);
      cap.add(i - COLS + 1);
    }
    for (let i = 0; i < COLS * ROWS; i++) {
      let v = base[i];
      if (hole.has(i) && vase[i]) v = 0.06;
      else if (cap.has(i) && vase[i]) v = 1;
      else if (vase[i] && since < 2.6) v *= 0.85 + 0.15 * Math.sin(t * 9 + i % COLS * 0.7);
      field[i + ABOVE * COLS] = v * level;
    }
    for (const dx of [-2, 0, 2]) field[(Math.round(by) - 1 + ABOVE) * COLS + Math.round(bx) + dx] = 0.45 + 0.55 * glow * (0.75 + 0.25 * Math.sin(t * 7 + dx));
    for (let i = 0; i < COLS * (ROWS + ABOVE); i++) {
      let s = smoke[i];
      if (s > 0.02) {
        const x = i % COLS, y = (i - x) / COLS;
        const n = 0.65 * noise(x * 0.14, (y + t * 5) * 0.14) + 0.35 * noise(x * 0.37 + 9, (y + t * 8) * 0.37);
        const m = Math.min(1, Math.max(0, (n - 0.3) / 0.35));
        s = (1 - Math.exp(-1.6 * s)) * m * m * (3 - 2 * m);
      }
      s = Math.min(1, s + ringf[i]);
      if (s > field[i]) field[i] = s;
    }
    return since;
  }
  function paintDots(alpha) {
    for (let i = 0; i < COLS * (ROWS + ABOVE); i++) {
      const v = field[i];
      if (v < 0.035 || keep[i] > 0.4 + 0.75 * v) continue;
      const x = i % COLS, y = (i - x) / COLS - ABOVE;
      dot(x, y, alpha * 0.52 * (0.4 + 0.6 * v), 0.34 * v ** 0.6);
    }
  }
  function paintCode(alpha) {
    const img = matte.createImageData(COLS, ROWS + ABOVE);
    for (let i = 0; i < field.length; i++) img.data[i * 4 + 3] = Math.min(255, field[i] * 300);
    matte.putImageData(img, 0, 0);
    const h = cell * (ROWS + ABOVE);
    lay.clearRect(0, 0, layer.width, layer.height);
    lay.globalCompositeOperation = "source-over";
    lay.drawImage(lettering, 0, 0, layer.width, layer.height);
    lay.globalCompositeOperation = "destination-in";
    lay.drawImage(mask, 0, 0, layer.width, layer.height);
    ctx.globalAlpha = alpha;
    ctx.drawImage(layer, left, top - ABOVE * cell, COLS * cell, h);
  }
  function paint(now) {
    ctx.clearRect(0, 0, width, height);
    const since = build(now);
    if (since > 5.5 || since < 0) fill = "pixels";
    const c = fill === "code" ? active(since) : 0;
    if (c < 1) paintDots(1 - c);
    if (c > 0) paintCode(c);
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (now - last < 1e3 / FPS - 0.5) return;
    const dt = Math.min(0.1, (now - last) / 1e3);
    last = now;
    step(dt, now);
    paint(now);
  }
  function rest() {
    puffAt = -Infinity;
    fill = "pixels";
    parts = [];
    bubbles = [];
    rings = [];
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = getComputedStyle(canvas).color;
    const sceneWidth = Math.min(Math.max(width * 0.94, 720), height * 1.6, 1120) * 1.12;
    cell = sceneWidth / COLS;
    left = (width - sceneWidth) / 2;
    top = height * 0.43 - sceneWidth * ROWS / COLS / 2;
    if (cell > 0) letter();
    if (reduce.matches) {
      cancelAnimationFrame(raf);
      raf = 0;
      rest();
      paint(performance.now());
    }
  }
  const keep = new Float32Array(COLS * (ROWS + ABOVE)).map((_, i) => hash(i % COLS, Math.floor(i / COLS) + 0.5));
  const mask = document.createElement("canvas"), layer = document.createElement("canvas"), lettering = document.createElement("canvas");
  mask.width = COLS;
  mask.height = ROWS + ABOVE;
  const matte = mask.getContext("2d"), lay = layer.getContext("2d"), ink = lettering.getContext("2d");
  function letter() {
    const dpr = Math.min(devicePixelRatio, 2), w = COLS * cell, h = (ROWS + ABOVE) * cell, size = 7;
    for (const c of [layer, lettering]) {
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil(h * dpr);
    }
    ink.setTransform(dpr, 0, 0, dpr, 0, 0);
    const style = getComputedStyle(canvas);
    ink.fillStyle = style.getPropertyValue("--hui-code-ink").trim() || style.color;
    ink.font = `500 ${size}px ${style.fontFamily}`;
    ink.textBaseline = "middle";
    let seed = 2654435769;
    const random = () => {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      return seed / 4294967296;
    };
    for (let y = size; y < h; y += size * 1.2) {
      for (let x = -random() * size * 10; x < w; ) {
        const text = PHRASES[Math.floor(random() * PHRASES.length)];
        ink.globalAlpha = 0.65 + random() * 0.35;
        ink.fillText(text, x, y);
        x += ink.measureText(text).width + size * (0.35 + random() * 0.65);
      }
    }
    ink.globalAlpha = 1;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  const onReduce = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduce.matches) {
      rest();
      paint(performance.now());
    } else raf = requestAnimationFrame(tick);
  };
  reduce.addEventListener("change", onReduce);
  if (!reduce.matches) raf = requestAnimationFrame(tick);
  return {
    play() {
      if (reduce.matches || performance.now() - puffAt < 5500) return;
      puffAt = performance.now();
      fill = nextFill;
      nextFill = fill === "pixels" ? "code" : "pixels";
    },
    redraw() {
      ctx.fillStyle = getComputedStyle(canvas).color;
      if (cell > 0) letter();
      if (reduce.matches) paint(performance.now());
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      reduce.removeEventListener("change", onReduce);
    }
  };
}

// src/client/brand.jsx
var import_jsx_runtime = require("react/jsx-runtime");
function HookahMark({ size = 24 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "1.6 0 24 24", fill: "none", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: MARK, fill: "currentColor" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: HOSE, stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round" })
  ] });
}
function HookahName({ size = 24 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size * 132 / 24, height: size, viewBox: "26 0 132 24", fill: "none", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: LETTERS, fill: "currentColor" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { transform: `translate(${BADGE_SHIFT} 0)`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { ...BADGE_RECT, fill: "currentColor" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", { clipPath: "url(#hookah-ui-badge-clip)", children: BADGE_LETTERS.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d, fill: "var(--dsw-alias-label-primary-inverted)" }, d)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("clipPath", { id: "hookah-ui-badge-clip", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { width: "46", height: "14", transform: "translate(132.348 5.5)" }) }) })
    ] })
  ] });
}
var CONTROLS = 'button, a, input, textarea, select, label, [contenteditable], [role="button"], [role="dialog"], [role="menu"], [role="listbox"], [data-composer-card]';
function isBlankClick(event) {
  const target = event.target;
  const frame = event.currentTarget;
  const selection = window.getSelection();
  return event.button === 0 && frame.contains(target) && target.closest(CONTROLS) === null && !(selection !== null && !selection.isCollapsed && frame.contains(selection.anchorNode));
}
function PixelHookah({ hero, useTheme, children }) {
  const art = (0, import_react.useRef)(void 0);
  const palette = useTheme((theme) => theme.active);
  const canvasRef = (0, import_react.useCallback)((canvas) => {
    art.current?.dispose();
    art.current = canvas === null ? void 0 : attachPixelHookah(canvas);
  }, []);
  (0, import_react.useEffect)(() => {
    art.current?.redraw();
  }, [palette]);
  const onClick = (event) => {
    if (art.current !== void 0 && isBlankClick(event)) art.current.play();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { "data-hookah-ui-hero": "", onClick, children: [
    hero && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", { ref: canvasRef, "data-hookah-ui-hero-art": "", "aria-hidden": "true" }),
    children
  ] });
}

// src/client/work.js
var GROUPS = {
  thinking: "think",
  plan: "think",
  read: "look",
  readImage: "look",
  search: "look",
  webSearch: "look",
  webFetch: "look",
  subagents: "delegate",
  questions: "wait"
};
var groupOf = (activity) => GROUPS[activity] ?? "do";
function holder(show, hold = 1e3, clock = { now: () => performance.now(), set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) }) {
  let shown, at = -Infinity, wanted, timer2;
  const flush = () => {
    timer2 = void 0;
    if (wanted === shown) return;
    show(wanted, shown);
    shown = wanted;
    at = clock.now();
  };
  return (group) => {
    wanted = group;
    if (group === void 0 && timer2 !== void 0) {
      clock.clear(timer2);
      timer2 = void 0;
    }
    if (timer2 !== void 0 || group === shown) return;
    const left = at + hold - clock.now();
    if (shown === void 0 || group === void 0 || left <= 0) flush();
    else timer2 = clock.set(flush, left);
  };
}
function current() {
  const live = document.querySelectorAll("button[data-process-activity] [data-shimmer]");
  if (live.length) {
    const group = groupOf(live[live.length - 1].closest("[data-process-activity]").dataset.processActivity);
    return group === "wait" ? void 0 : group;
  }
  return document.querySelector("[data-chat-running]:not([data-holding])") ? "think" : void 0;
}
function watchWork(root = document.documentElement) {
  let frame = 0, wasTimer;
  const set = holder((group, was) => {
    if (group === void 0) delete root.dataset.huiWork;
    else root.dataset.huiWork = group;
    if (was === void 0) delete root.dataset.huiWorkWas;
    else root.dataset.huiWorkWas = was;
    clearTimeout(wasTimer);
    wasTimer = setTimeout(() => delete root.dataset.huiWorkWas, 250);
  });
  const observer = new MutationObserver(() => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      set(current());
    });
  });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-process-activity", "data-shimmer", "data-holding"] });
  set(current());
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(wasTimer);
    delete root.dataset.huiWork;
    delete root.dataset.huiWorkWas;
  };
}
var SPIRAL = "M" + Array.from({ length: 51 }, (_, k) => {
  const a = k * 0.25, r = 0.6 + 0.43 * a;
  return `${(8 + r * Math.cos(a)).toFixed(2)} ${(8 + r * Math.sin(a)).toFixed(2)}`;
}).join(" L");
var ART = {
  // B3 Swirl: a curl of smoke spinning out from the centre.
  think: {
    body: `<g class="s"><path d="${SPIRAL}" pathLength="100" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></g>`,
    style: ".s{transform-box:view-box;transform-origin:8px 8px;animation:spin 1.4s linear infinite}.s path{stroke-dasharray:28 72;animation:curl 1.4s ease-in-out infinite}@keyframes spin{to{transform:rotate(360deg)}}@keyframes curl{0%{stroke-dashoffset:28;opacity:.2}50%{opacity:1}100%{stroke-dashoffset:-72;opacity:.2}}",
    still: ".s,.s path{animation-delay:-.7s!important}"
  },
  // B2 Smoke rings: rings rise from the bottom and widen to the box's edges.
  look: {
    body: [0, -0.5, -1].map((d) => `<ellipse style="animation-delay:${d}s" cx="8" cy="13" rx="2.3" ry="1" fill="none" stroke="#000" stroke-width="1.3"/>`).join(""),
    style: "ellipse{animation:ring 1.5s ease-out infinite}@keyframes ring{0%{cy:13.5px;rx:1.2px;ry:.5px;opacity:0}15%{opacity:1}100%{cy:2.6px;rx:6.6px;ry:2.5px;opacity:0}}",
    still: ""
  },
  // B1 Bubbles: four bubbles rise, swaying, and pop at the top.
  do: {
    body: [[5, 0], [10.5, -0.4], [7.6, -0.8], [12, -1.2]].map(([x, d]) => `<circle style="animation-delay:${d}s" cx="${x}" cy="14" r="1.6" fill="none" stroke="#000" stroke-width=".95"/>`).join(""),
    style: "circle{animation:bub 1.6s cubic-bezier(.4,0,.7,1) infinite}@keyframes bub{0%{transform:translate(0,0) scale(.45);opacity:0}12%{opacity:1}35%{transform:translate(1px,-4px) scale(.8)}65%{transform:translate(-1px,-8.5px) scale(1)}86%{transform:translate(0,-11.2px) scale(1.1);opacity:1}100%{transform:translate(0,-12px) scale(1.7);opacity:0}}",
    still: ""
  },
  // B5 Hop: the hookah mark hops, squashing and stretching, and puffs a ring at each hop.
  delegate: {
    body: `<g class="h"><g transform="matrix(.6667 0 0 .6667 -1.0667 0)"><path d="${MARK}"/><path d="${HOSE}" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/></g></g><ellipse class="p" cx="8.4" cy=".6" rx="1.6" ry=".7" fill="none" stroke="#000" stroke-width="1"/>`,
    style: ".h{transform-origin:50% 100%;animation:hop .9s cubic-bezier(.3,0,.4,1) infinite}@keyframes hop{0%,100%{transform:translateY(0) scale(1,1)}22%{transform:translateY(0) scale(1.1,.86)}50%{transform:translateY(-2px) scale(.94,1.08)}75%{transform:translateY(0) scale(1.02,.98)}}.p{animation:pop .9s ease-out infinite}@keyframes pop{0%,40%{transform:translateY(1px) scale(.4);opacity:0}55%{opacity:1}100%{transform:translateY(-3.5px) scale(1.5);opacity:0}}",
    still: ""
  }
};
function svg(group, still = false) {
  const { body, style, still: pose } = ART[group];
  const freeze = still ? `*{animation-play-state:paused!important}${pose}` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 20 20"><style>circle,.h,.p{transform-box:fill-box;transform-origin:center}${style}${freeze}</style>${body}</svg>`;
}
var url = (text) => `url("data:image/svg+xml,${encodeURIComponent(text)}")`;
var each = (f) => Object.keys(ART).map(f).join("\n");
var workCss = `html[data-hookah-ui] {
${each((g) => `  --hui-mask-${g}: ${url(svg(g))};`)}
}
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] {
${each((g) => `    --hui-mask-${g}: ${url(svg(g, true))};`)}
  }
}
html[data-hookah-ui] {
  --hui-work-mask: var(--hui-mask-think);
  --hui-work-in: hookah-ui-in-think;
}
${each((g) => `html[data-hookah-ui][data-hui-work="${g}"] {
  --hui-work-mask: var(--hui-mask-${g});
  --hui-work-in: hookah-ui-in-${g};
}
html[data-hookah-ui][data-hui-work-was="${g}"] {
  --hui-was-mask: var(--hui-mask-${g});
  --hui-work-out: hookah-ui-out-${g};
}
@keyframes hookah-ui-in-${g} { from { opacity: 0; scale: 0.55 } }
@keyframes hookah-ui-out-${g} { from { opacity: 1 } to { opacity: 0; scale: 0.55 } }`)}
`;

// src/client/index.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var inject = ["slots"];
var listeners = /* @__PURE__ */ new Set();
var timer;
function useMinute() {
  const [t, set] = (0, import_react2.useState)(Date.now);
  (0, import_react2.useEffect)(() => {
    listeners.add(set);
    timer ??= setInterval(() => {
      const n = Date.now();
      listeners.forEach((f) => f(n));
    }, 6e4);
    return () => {
      listeners.delete(set);
      if (!listeners.size) {
        clearInterval(timer);
        timer = void 0;
      }
    };
  }, []);
  return t;
}
function StatusLine({ sessionId, useSessionStatus, useSessions }) {
  const status = useSessionStatus((map) => map.get(sessionId));
  const updatedAt = useSessions((list) => list.byId[sessionId]?.updatedAt);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { "data-hookah-ui-status": "", children: statusLine(status, updatedAt, useMinute()) });
}
function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement;
    const style = document.createElement("style");
    style.dataset.plugin = "hookah-ui";
    style.textContent = styles_default + workCss;
    root.dataset.hookahUi = "";
    document.head.appendChild(style);
    return () => {
      style.remove();
      delete root.dataset.hookahUi;
    };
  }, "hookah-ui scope");
  ctx.inject(["theme"], installIcons);
  ctx.effect(() => watchWork(), "hookah-ui working group");
  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component));
  cell("sidebar.session.row.trailing", { id: "hookah-ui-status", order: -1 }, StatusLine);
  cell("sidebar.brand.mark", { priority: -1 }, HookahMark);
  cell("sidebar.brand.name", { priority: -1 }, HookahName);
  ctx.inject(["theme"], (c) => c.slots.inject("conversation.hero.frame", () => c.slots.register({ name: "conversation.hero.frame", id: "pixel-whale", priority: -1 }, PixelHookah)));
}

    return module.exports
  },
})
