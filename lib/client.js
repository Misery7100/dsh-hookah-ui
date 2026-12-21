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
var import_react = require("react");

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

/* Turn line: grey words, chevron right when closed, down when open, no rule. */
html[data-hookah-ui] [data-turn-process] {
  width: auto;
  height: auto;
  border-bottom: 0;
  color: var(--dsw-alias-label-secondary);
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
/* A running group swaps its icon for the orange 4-dot spinner: one dot lit
   at a time, clockwise from the top left (owner 2026-12-20). The element is
   the top-left dot; its shadows are top right, bottom left, bottom right. */
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon] > svg {
  display: none;
}
/* ui-chat's turn clock row shows the same dots in place of its whale and
   'Deep diving for 9s' text (owner 2026-12-20); its screen-reader status
   stays. */
html[data-hookah-ui] [data-chat-running] > span:last-child > * {
  display: none;
}
/* Working dots G, the rolling wave (spec 0005 row 8, owner's pick 2026-12-20):
   four 4px dots drawn as box-shadows of one pseudo-element; each swells
   (scale .55 to 1.35, alpha .35 to 1) and sinks over 1.2s, a quarter cycle
   after the one before, clockwise from top-left. Sampled every 5%. A box
   shadow is never painted under its own element, so the element sits 7px
   left of the grid, unpainted, and all four dots are offset shadows. */
html[data-hookah-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::before,
html[data-hookah-ui] [data-chat-running] > span:last-child::before {
  --hui-dot: var(--dsw-alias-brand-primary);
  content: "";
  width: 4px;
  height: 4px;
  margin: 0 14px 7px -7px;
  border-radius: 50%;
  corner-shape: round;
  background: transparent;
  box-shadow: 7px 0 var(--hui-dot), 14px 0 var(--hui-dot), 14px 7px var(--hui-dot), 7px 7px var(--hui-dot);
  animation: hookah-ui-dots 1.2s linear infinite;
}
@keyframes hookah-ui-dots {
  0% { box-shadow: 7px 0 0 -0.90px color-mix(in srgb, var(--hui-dot) 35%, transparent), 14px 0 0 -0.21px color-mix(in srgb, var(--hui-dot) 63%, transparent), 14px 7px 0 0.66px color-mix(in srgb, var(--hui-dot) 98%, transparent), 7px 7px 0 0.03px color-mix(in srgb, var(--hui-dot) 73%, transparent); }
  5% { box-shadow: 7px 0 0 -0.85px color-mix(in srgb, var(--hui-dot) 37%, transparent), 14px 0 0 -0.42px color-mix(in srgb, var(--hui-dot) 55%, transparent), 14px 7px 0 0.56px color-mix(in srgb, var(--hui-dot) 94%, transparent), 7px 7px 0 0.29px color-mix(in srgb, var(--hui-dot) 83%, transparent); }
  10% { box-shadow: 7px 0 0 -0.70px color-mix(in srgb, var(--hui-dot) 43%, transparent), 14px 0 0 -0.61px color-mix(in srgb, var(--hui-dot) 47%, transparent), 14px 7px 0 0.41px color-mix(in srgb, var(--hui-dot) 88%, transparent), 7px 7px 0 0.50px color-mix(in srgb, var(--hui-dot) 92%, transparent); }
  15% { box-shadow: 7px 0 0 -0.49px color-mix(in srgb, var(--hui-dot) 52%, transparent), 14px 0 0 -0.76px color-mix(in srgb, var(--hui-dot) 41%, transparent), 14px 7px 0 0.22px color-mix(in srgb, var(--hui-dot) 80%, transparent), 7px 7px 0 0.65px color-mix(in srgb, var(--hui-dot) 98%, transparent); }
  20% { box-shadow: 7px 0 0 -0.23px color-mix(in srgb, var(--hui-dot) 62%, transparent), 14px 0 0 -0.86px color-mix(in srgb, var(--hui-dot) 37%, transparent), 14px 7px 0 0.01px color-mix(in srgb, var(--hui-dot) 72%, transparent), 7px 7px 0 0.70px var(--hui-dot); }
  25% { box-shadow: 7px 0 0 0.03px color-mix(in srgb, var(--hui-dot) 73%, transparent), 14px 0 0 -0.90px color-mix(in srgb, var(--hui-dot) 35%, transparent), 14px 7px 0 -0.21px color-mix(in srgb, var(--hui-dot) 63%, transparent), 7px 7px 0 0.66px color-mix(in srgb, var(--hui-dot) 98%, transparent); }
  30% { box-shadow: 7px 0 0 0.29px color-mix(in srgb, var(--hui-dot) 83%, transparent), 14px 0 0 -0.85px color-mix(in srgb, var(--hui-dot) 37%, transparent), 14px 7px 0 -0.42px color-mix(in srgb, var(--hui-dot) 55%, transparent), 7px 7px 0 0.56px color-mix(in srgb, var(--hui-dot) 94%, transparent); }
  35% { box-shadow: 7px 0 0 0.50px color-mix(in srgb, var(--hui-dot) 92%, transparent), 14px 0 0 -0.70px color-mix(in srgb, var(--hui-dot) 43%, transparent), 14px 7px 0 -0.61px color-mix(in srgb, var(--hui-dot) 47%, transparent), 7px 7px 0 0.41px color-mix(in srgb, var(--hui-dot) 88%, transparent); }
  40% { box-shadow: 7px 0 0 0.65px color-mix(in srgb, var(--hui-dot) 98%, transparent), 14px 0 0 -0.49px color-mix(in srgb, var(--hui-dot) 52%, transparent), 14px 7px 0 -0.76px color-mix(in srgb, var(--hui-dot) 41%, transparent), 7px 7px 0 0.22px color-mix(in srgb, var(--hui-dot) 80%, transparent); }
  45% { box-shadow: 7px 0 0 0.70px var(--hui-dot), 14px 0 0 -0.23px color-mix(in srgb, var(--hui-dot) 62%, transparent), 14px 7px 0 -0.86px color-mix(in srgb, var(--hui-dot) 37%, transparent), 7px 7px 0 0.01px color-mix(in srgb, var(--hui-dot) 72%, transparent); }
  50% { box-shadow: 7px 0 0 0.66px color-mix(in srgb, var(--hui-dot) 98%, transparent), 14px 0 0 0.03px color-mix(in srgb, var(--hui-dot) 73%, transparent), 14px 7px 0 -0.90px color-mix(in srgb, var(--hui-dot) 35%, transparent), 7px 7px 0 -0.21px color-mix(in srgb, var(--hui-dot) 63%, transparent); }
  55% { box-shadow: 7px 0 0 0.56px color-mix(in srgb, var(--hui-dot) 94%, transparent), 14px 0 0 0.29px color-mix(in srgb, var(--hui-dot) 83%, transparent), 14px 7px 0 -0.85px color-mix(in srgb, var(--hui-dot) 37%, transparent), 7px 7px 0 -0.42px color-mix(in srgb, var(--hui-dot) 55%, transparent); }
  60% { box-shadow: 7px 0 0 0.41px color-mix(in srgb, var(--hui-dot) 88%, transparent), 14px 0 0 0.50px color-mix(in srgb, var(--hui-dot) 92%, transparent), 14px 7px 0 -0.70px color-mix(in srgb, var(--hui-dot) 43%, transparent), 7px 7px 0 -0.61px color-mix(in srgb, var(--hui-dot) 47%, transparent); }
  65% { box-shadow: 7px 0 0 0.22px color-mix(in srgb, var(--hui-dot) 80%, transparent), 14px 0 0 0.65px color-mix(in srgb, var(--hui-dot) 98%, transparent), 14px 7px 0 -0.49px color-mix(in srgb, var(--hui-dot) 52%, transparent), 7px 7px 0 -0.76px color-mix(in srgb, var(--hui-dot) 41%, transparent); }
  70% { box-shadow: 7px 0 0 0.01px color-mix(in srgb, var(--hui-dot) 72%, transparent), 14px 0 0 0.70px var(--hui-dot), 14px 7px 0 -0.23px color-mix(in srgb, var(--hui-dot) 62%, transparent), 7px 7px 0 -0.86px color-mix(in srgb, var(--hui-dot) 37%, transparent); }
  75% { box-shadow: 7px 0 0 -0.21px color-mix(in srgb, var(--hui-dot) 63%, transparent), 14px 0 0 0.66px color-mix(in srgb, var(--hui-dot) 98%, transparent), 14px 7px 0 0.03px color-mix(in srgb, var(--hui-dot) 73%, transparent), 7px 7px 0 -0.90px color-mix(in srgb, var(--hui-dot) 35%, transparent); }
  80% { box-shadow: 7px 0 0 -0.42px color-mix(in srgb, var(--hui-dot) 55%, transparent), 14px 0 0 0.56px color-mix(in srgb, var(--hui-dot) 94%, transparent), 14px 7px 0 0.29px color-mix(in srgb, var(--hui-dot) 83%, transparent), 7px 7px 0 -0.85px color-mix(in srgb, var(--hui-dot) 37%, transparent); }
  85% { box-shadow: 7px 0 0 -0.61px color-mix(in srgb, var(--hui-dot) 47%, transparent), 14px 0 0 0.41px color-mix(in srgb, var(--hui-dot) 88%, transparent), 14px 7px 0 0.50px color-mix(in srgb, var(--hui-dot) 92%, transparent), 7px 7px 0 -0.70px color-mix(in srgb, var(--hui-dot) 43%, transparent); }
  90% { box-shadow: 7px 0 0 -0.76px color-mix(in srgb, var(--hui-dot) 41%, transparent), 14px 0 0 0.22px color-mix(in srgb, var(--hui-dot) 80%, transparent), 14px 7px 0 0.65px color-mix(in srgb, var(--hui-dot) 98%, transparent), 7px 7px 0 -0.49px color-mix(in srgb, var(--hui-dot) 52%, transparent); }
  95% { box-shadow: 7px 0 0 -0.86px color-mix(in srgb, var(--hui-dot) 37%, transparent), 14px 0 0 0.01px color-mix(in srgb, var(--hui-dot) 72%, transparent), 14px 7px 0 0.70px var(--hui-dot), 7px 7px 0 -0.23px color-mix(in srgb, var(--hui-dot) 62%, transparent); }
  100% { box-shadow: 7px 0 0 -0.90px color-mix(in srgb, var(--hui-dot) 35%, transparent), 14px 0 0 -0.21px color-mix(in srgb, var(--hui-dot) 63%, transparent), 14px 7px 0 0.66px color-mix(in srgb, var(--hui-dot) 98%, transparent), 7px 7px 0 0.03px color-mix(in srgb, var(--hui-dot) 73%, transparent); }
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
/* Row 3: while a turn runs, an accent ring and the working dots; hover brings
   the arrow back. Not while a takeover waits (row 4 wins); dsh's holding status
   (data-holding) is not running. Wide screens only, like this whole block, which is where
   the takeover lives (p2#4). Still under reduced motion (p2#6). */
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button {
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent), var(--dsw-elevation-panel);
}
html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::before {
  --hui-dot: var(--dsw-alias-brand-primary);
  width: 4px;
  height: 4px;
  margin: 0 14px 7px -7px;
  border-radius: 50%;
  corner-shape: round;
  background: transparent;
  mask: none;
  box-shadow: 7px 0 var(--hui-dot), 14px 0 var(--hui-dot), 14px 7px var(--hui-dot), 7px 7px var(--hui-dot);
  animation: hookah-ui-dots 1.2s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] [data-conversation-scroll]:has([data-chat-running]:not([data-holding]), button[data-process-activity] [data-shimmer]):not(:has(> [data-hui-takeover] > * > *)) [class*="_toBottomSlot"] > button:not(:hover)::before {
    animation: none;
  }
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
  margin: 2px;
  background: var(--hui-amber);
  box-shadow: none;
  animation: none;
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

/* Tool rows: grey, the summary (tool name, file, command) in mono. */
html[data-hookah-ui] [data-tool] [data-disclosure-row] {
  color: var(--dsw-alias-label-secondary);
}
html[data-hookah-ui] [data-tool] [data-disclosure-row] [data-shimmer-decoration] ~ span {
  font-family: var(--ds-font-family-code);
  color: var(--dsw-alias-label-primary);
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

/* User message. */
html[data-hookah-ui] [data-message-bubble] {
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

/* Changed-files card: hairline card, one-line header, file rows (not checked
   live: profile hookah-ui has no turn that edited files). The header is the
   first button, or sits in a hover-card span when one file changed. */
html[data-hookah-ui] [data-changed-files] {
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: none;
}
html[data-hookah-ui] [data-changed-files] > button:first-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button {
  height: auto;
  padding: 10px 14px;
  background: none;
}
html[data-hookah-ui] [data-changed-files] > button:first-child > span:first-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button > span:first-child {
  display: none;
}
html[data-hookah-ui] [data-changed-files] > button:first-child > span:last-child,
html[data-hookah-ui] [data-changed-files] > span:first-child > button > span:last-child {
  flex-direction: row;
  align-items: center;
  gap: 10px;
}
html[data-hookah-ui] [data-changed-files] ul {
  border-top: 0;
}
/* Spec 0010 row 4: no bold in the card. */
html[data-hookah-ui] [data-changed-files] span {
  font-weight: 400;
}
html[data-hookah-ui] [data-changed-files] ul button {
  padding: 8px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
html[data-hookah-ui] [data-changed-files] ul button > span:first-child {
  font-family: var(--ds-font-family-code);
  color: var(--dsw-alias-label-primary);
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
  html[data-hookah-ui] [data-chat-running] > span:last-child::before {
    animation: none;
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
  html[data-hookah-ui] .lc-ov-tile-body {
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

// src/client/index.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var inject = ["slots"];
var listeners = /* @__PURE__ */ new Set();
var timer;
function useMinute() {
  const [t, set] = (0, import_react.useState)(Date.now);
  (0, import_react.useEffect)(() => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-hookah-ui-status": "", children: statusLine(status, updatedAt, useMinute()) });
}
function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement;
    const style = document.createElement("style");
    style.dataset.plugin = "hookah-ui";
    style.textContent = styles_default;
    root.dataset.hookahUi = "";
    document.head.appendChild(style);
    return () => {
      style.remove();
      delete root.dataset.hookahUi;
    };
  }, "hookah-ui scope");
  ctx.inject(["theme"], installIcons);
  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component));
  cell("sidebar.session.row.trailing", { id: "hookah-ui-status", order: -1 }, StatusLine);
}

    return module.exports
  },
})
