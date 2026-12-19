window.__ModuleLoader__.load({
  id: 'dsh-claude-ui',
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
var styles_default = `/* dsh-claude-ui token layer (spec 0001, P1). Every rule is scoped under
   html[data-claude-ui] (row 3), so removing the attribute restores stock dsh. */

/* Fonts: the -default stacks, so a font chosen in Settings still wins (p1#4). */
html[data-claude-ui] {
  --dsh-font-family-text-default: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Inter, Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  /* No bare monospace tail: Windows CJK would fall back to SimSun (p1#17). */
  --dsh-font-family-code-default: ui-monospace, 'JetBrains Mono', 'SF Mono', Menlo, Consolas, 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei';
}

/* Untinted ramp: dsh's greys carry a blue cast; same lightness, no tint (p1#2). */
html[data-claude-ui] body {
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
  --cui-hover: #ededed;
  --cui-selected: #e6e6e6;
  --cui-selected-meta: #4f4f4f;
  --cui-amber: #e0a100;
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
  --cui-menu-line: #e6e6e6;
  --cui-dialog: #ffffff;
  --dsw-alias-state-business-tertiary: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, #ffffff);
}

/* Dark roles, sampled from the reference screenshot (row 5). */
html[data-claude-ui] body[data-ds-dark-theme] {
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
  --cui-hover: #2a2a2a;
  --cui-selected: #404040;
  --cui-selected-meta: #b0b0b0;
  --cui-amber: #f7b316;
  --dsw-menu-surface-fill: #262626;
  --dsw-alias-menu-group-header-fill: #262626;
  --dsw-alias-tooltip-bg: #000000;
  --dsw-alias-tooltip-label: #e8e8e8;
  --dsw-alias-toast-bg: #262626;
  --dsw-alias-toast-label: #e8e8e8;
  --cui-menu-line: #333333;
  --cui-dialog: #1f1f1f;
  --dsw-alias-state-business-tertiary: color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, #181818);
}

/* ---- P2 sidebar. Wide sidebar only: the 56 px rail keeps its stock layout.
   Hooks are data and aria attributes and child positions, never hashed
   classes (row 8, p2#5). ---- */

@keyframes claude-ui-pulse { from { opacity: .35 } to { opacity: 1 } }

/* Below 768 px dsh shows its mobile drawer, kept stock (\xA77). */
@media (min-width: 768px) {

/* Brand: "dsh" title (p2#2). */
html[data-claude-ui] [data-claude-ui-brand] {
  color: var(--dsw-alias-label-primary);
  letter-spacing: 0;
}

/* New session + Search: plain nav rows stacked in the stock row (p2#3). */
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) div:has(> [data-slot="sidebar.session.action"]) {
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
  margin-bottom: 2px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button:not([data-claude-ui-search]),
html[data-claude-ui] [data-claude-ui-search] {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  height: auto;
  min-height: 34px;
  padding: 7px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-weight: 400;
  line-height: 20px;
  cursor: pointer;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button:not([data-claude-ui-search]) span {
  justify-content: flex-start;
  gap: 10px;
  width: auto;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-slot="sidebar.session.action"] button:hover,
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > *:hover {
  background: var(--cui-hover);
}
html[data-claude-ui] [data-slot="sidebar"]:has([data-collapsed="true"]) [data-claude-ui-search] {
  display: none;
}

/* Plugins, Automation tasks, More: same 2 px rhythm as the rows above. */
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-scrollport] > nav {
  margin-top: -8px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > * {
  border-radius: 8px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > * > button:first-child {
  min-height: 34px;
  padding-block: 7px;
  gap: 10px;
  border-radius: 8px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) nav > * > button:first-child:hover {
  background: transparent;
}

/* Workspaces label; its icons show on hover, keyboard focus or open search. */
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header] {
  margin-top: 16px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header] > span:first-child {
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header] > :not(:first-child) {
  opacity: 0;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-sidebar-workspace-header]:is(:hover, :focus-within, :has([aria-expanded="true"])) > * {
  opacity: 1;
}

/* Workspace rows: grey group label, chevron after the name, no folder. */
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] {
  height: auto;
  min-height: 34px;
  padding-top: 12px;
  padding-bottom: 4px;
  gap: 4px;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(1) {
  display: none;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(2) {
  display: inline-flex;
  order: 2;
  width: 12px;
  color: inherit;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(2) svg {
  display: none;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(2)::before {
  content: '';
  width: 5px;
  height: 5px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: translateX(-1px) rotate(-45deg);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"][aria-expanded="true"] > :nth-child(2)::before {
  transform: translateY(-2px) rotate(45deg);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(3) {
  order: 1;
  flex: 0 1 auto;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(3),
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(3) * {
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
  color: inherit;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="workspace:"] > :nth-child(4) {
  order: 3;
  margin-left: auto;
}

/* Session rows: two lines (title + dot, status line); actions replace the dot. */
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"] {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  grid-template-areas: "title dot act" "meta meta meta";
  align-items: center;
  column-gap: 8px;
  height: auto;
  min-height: 34px;
  padding: 7px 10px;
  border-radius: 8px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"]:hover {
  background: var(--cui-hover);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"][aria-selected="true"] {
  background: var(--cui-selected);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"] > :nth-child(1) {
  grid-area: dot;
  width: auto;
  min-width: 7px;
  justify-self: end;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"] > :nth-child(2) {
  grid-area: title;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"] > :nth-child(3) {
  grid-area: meta;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"][aria-selected="true"] > :nth-child(3) {
  color: var(--cui-selected-meta);
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"] > :nth-child(3) > :first-child {
  display: none;
}
html[data-claude-ui] [data-claude-ui-status] {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"] > :nth-child(4) {
  grid-area: act;
  justify-self: end;
}
@media (hover: hover) {
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"]:is(:hover, :has([aria-expanded="true"])) > :nth-child(1),
html[data-claude-ui][data-input-modality="keyboard"] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) [data-row-key^="session:"]:focus-within > :nth-child(1) {
  display: none;
}
}

/* Status dots: running pulses in the accent, needs-you amber, unread primary. */
html[data-claude-ui] [data-row-key^="session:"] [data-state] {
  width: 7px !important;
  height: 7px !important;
  border-radius: 50%;
}
html[data-claude-ui] [data-row-key^="session:"] [data-state="ongoing"] {
  background: var(--dsw-alias-brand-primary);
  animation: claude-ui-pulse 1s ease-in-out infinite alternate;
}
html[data-claude-ui] [data-row-key^="session:"] [data-state="ongoing"] > * {
  display: none;
}
html[data-claude-ui] [data-row-key^="session:"] [data-state="warning"] {
  color: var(--cui-amber);
}
html[data-claude-ui] [data-row-key^="session:"] [data-state="done"] {
  color: var(--dsw-alias-label-primary);
}
@media (prefers-reduced-motion: reduce) {
  html[data-claude-ui] [data-row-key^="session:"] [data-state="ongoing"] {
    animation: none;
  }
}

/* Footer: round avatar, top hairline (p2#9: no extra gear). */
html[data-claude-ui] [data-slot="sidebar"]:not(:has([data-collapsed="true"])) div:has(> div > [data-slot="sidebar.settings"]) {
  border-top: 1px solid var(--dsw-alias-border-l1);
  padding-top: 6px;
}
html[data-claude-ui] [data-slot="settings.launcher"] button[aria-haspopup] {
  border-radius: 8px;
}
html[data-claude-ui] [data-slot="settings.launcher"] button[aria-haspopup] > span:first-child {
  background: var(--cui-selected);
  color: var(--dsw-alias-label-primary);
}
}

/* ---- P3 conversation (approved P3 canvas). Same hooks as P2: data and aria
   attributes, element types and child positions under data-slot anchors
   (row 8). Below 768 px the conversation stays stock (\xA77). ---- */

/* Code fills are tokens (row 8). */
html[data-claude-ui] body {
  --dsw-alias-markdown-code-block: #f7f7f7;
  --dsw-alias-markdown-code-block-banner: #f7f7f7;
}
html[data-claude-ui] body[data-ds-dark-theme] {
  --dsw-alias-markdown-code-block: #1f1f1f;
  --dsw-alias-markdown-code-block-banner: #1f1f1f;
}
/* The running line is grey with a white shimmer (row 18; links and the
   business blue take the accent app-wide since P6, in the token blocks). */
html[data-claude-ui] [data-conversation-content] {
  --dsw-alias-label-deep-diving: var(--dsw-alias-label-secondary);
  --dsw-alias-label-deep-diving-shimmer: var(--dsw-alias-label-primary);
}

@media (min-width: 768px) {

/* 760 px column by default, never wider than dsh's column - 176 px limit; a
   width the user drags is written inline as --dsh-chat-user-width and wins (p3#3). */
html[data-claude-ui] [data-conversation-content][data-conversation-variant="main"] {
  --dsh-chat-content-width-resolved: var(--dsh-chat-user-width, min(760px, max(320px, calc(var(--dsh-conversation-column-width) - 176px))));
}

/* Header: built as one row in the package copy (forks/dsh-client-ui-conversation,
   patches/dsh-client-ui-conversation.patch). */

/* Turn line: grey words, chevron right when closed, down when open, no rule. */
html[data-claude-ui] [data-turn-process] {
  width: auto;
  height: auto;
  border-bottom: 0;
  color: var(--dsw-alias-label-secondary);
}
html[data-claude-ui] [data-turn-process]:hover {
  color: var(--dsw-alias-label-primary);
}
html[data-claude-ui] [data-turn-process] > svg {
  transform: rotate(-90deg);
}
html[data-claude-ui] [data-turn-process][aria-expanded="true"] > svg {
  transform: rotate(0deg);
}

/* Step groups: icon, words, then the chevron (right closed, down open). */
html[data-claude-ui] button[data-process-activity] {
  gap: 8px;
  color: var(--dsw-alias-label-secondary);
}
html[data-claude-ui] button[data-process-activity]:hover {
  color: var(--dsw-alias-label-primary);
}
html[data-claude-ui] button[data-process-activity] > span:first-child {
  display: contents;
}
html[data-claude-ui] button[data-process-activity] [data-step-process-icon] {
  position: static;
  order: 1;
  display: inline-flex;
  opacity: 1 !important;
}
html[data-claude-ui] button[data-process-activity] > span:last-child {
  order: 2;
}
html[data-claude-ui] button[data-process-activity] [data-step-process-chevron] {
  position: static;
  order: 3;
  opacity: 1 !important;
  transform: rotate(-90deg);
}
html[data-claude-ui] button[data-process-activity] [data-step-process-chevron] svg {
  width: 12px;
  height: 12px;
}
html[data-claude-ui] button[data-process-activity][aria-expanded="true"] [data-step-process-chevron] {
  transform: rotate(180deg);
}
/* A running group swaps its icon for the orange 4-dot spinner. */
html[data-claude-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon] > svg {
  display: none;
}
html[data-claude-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::before {
  content: "";
  width: 4px;
  height: 4px;
  margin: 0 7px 7px 0;
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary);
  box-shadow: 7px 0 var(--dsw-alias-brand-primary), 0 7px var(--dsw-alias-brand-primary), 7px 7px var(--dsw-alias-brand-primary);
  animation: claude-ui-pulse 1s ease-in-out infinite alternate;
}

/* Tool rows: grey, the summary (tool name, file, command) in mono. */
html[data-claude-ui] [data-tool] [data-disclosure-row] {
  color: var(--dsw-alias-label-secondary);
}
html[data-claude-ui] [data-tool] [data-disclosure-row] [data-shimmer-decoration] ~ span {
  font-family: var(--ds-font-family-code);
  color: var(--dsw-alias-label-primary);
}

/* Code blocks: hairline, 10 px radius; fills come from the tokens above. */
html[data-claude-ui] [data-slot="conversation.chat.markdown.fence"] > div {
  --dsl-code-block-border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
}

/* User message. */
html[data-claude-ui] [data-message-bubble] {
  border-radius: 14px;
}

/* Turn trigger: a grey line, not a card. */
html[data-claude-ui] [data-turn-trigger] {
  border: 0;
  background: none;
}
html[data-claude-ui] [data-turn-trigger] > button {
  justify-content: flex-start;
  gap: 8px;
  width: auto;
  padding: 0;
  background: none;
  color: var(--dsw-alias-label-secondary);
}
html[data-claude-ui] [data-turn-trigger] > button:hover {
  color: var(--dsw-alias-label-primary);
}
html[data-claude-ui] [data-turn-trigger] > button > time {
  margin: 0;
}
html[data-claude-ui] [data-turn-trigger] > button > svg:last-child {
  transform: rotate(-90deg);
}
html[data-claude-ui] [data-turn-trigger] > button[aria-expanded="true"] > svg:last-child {
  transform: rotate(0deg);
}

/* Changed-files card: hairline card, one-line header, file rows (not checked
   live: profile claude-ui has no turn that edited files). The header is the
   first button, or sits in a hover-card span when one file changed. */
html[data-claude-ui] [data-changed-files] {
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: none;
}
html[data-claude-ui] [data-changed-files] > button:first-child,
html[data-claude-ui] [data-changed-files] > span:first-child > button {
  height: auto;
  padding: 10px 14px;
  background: none;
}
html[data-claude-ui] [data-changed-files] > button:first-child > span:first-child,
html[data-claude-ui] [data-changed-files] > span:first-child > button > span:first-child {
  display: none;
}
html[data-claude-ui] [data-changed-files] > button:first-child > span:last-child,
html[data-claude-ui] [data-changed-files] > span:first-child > button > span:last-child {
  flex-direction: row;
  align-items: center;
  gap: 10px;
}
html[data-claude-ui] [data-changed-files] ul {
  border-top: 0;
}
html[data-claude-ui] [data-changed-files] ul button {
  padding: 8px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
html[data-claude-ui] [data-changed-files] ul button > span:first-child {
  font-family: var(--ds-font-family-code);
  color: var(--dsw-alias-label-primary);
}

/* Turn outline at the left: quieter dashes. */
html[data-claude-ui] [data-conversation-scroll] nav button[data-index]::before {
  background: var(--cui-selected);
}
html[data-claude-ui] [data-conversation-scroll] nav button[data-index]:is(:hover, [aria-current], [data-selected])::before {
  background: var(--dsw-alias-label-secondary);
}

@media (prefers-reduced-motion: reduce) {
  html[data-claude-ui] button[data-process-activity]:has([data-shimmer]) [data-step-process-icon]::before {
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
  html[data-claude-ui] [data-menu-material] {
    border-radius: 12px;
    box-shadow: 0 0 0 1px var(--cui-menu-line), 0 8px 24px rgba(0, 0, 0, 0.24);
  }
  html[data-claude-ui] [data-menu-material] :is([role^='menuitem'], [role='option']) {
    border-radius: 8px;
  }

  html[data-claude-ui] [role='tooltip'] {
    border-radius: 6px;
  }

  /* Toasts are portalled to body; inline role=alert errors are not touched. */
  html[data-claude-ui] body > [role='alert'] {
    border-radius: 12px;
    box-shadow: 0 0 0 1px var(--cui-menu-line), 0 8px 24px rgba(0, 0, 0, 0.24);
  }

  /* Modal dialogs (dsh's Modal puts them in a role=presentation root; the
     image lightbox is not one): 16px corners, the dialog fill, a hairline. */
  html[data-claude-ui] [role='presentation'] > [role='dialog'][aria-modal='true'] {
    border-radius: 16px;
    background: var(--cui-dialog);
    box-shadow: 0 0 0 1px var(--cui-menu-line), 0 16px 48px rgba(0, 0, 0, 0.32);
  }

  /* Settings: a header line across the dialog, the nav column ruled off,
     32px nav rows, groups as hairline cards without a fill. The panel is a
     grid of title, nav, header and pages; hooks are its slots and the nav tag. */
  html[data-claude-ui] [data-shortcut-modal='settings'] {
    --dsw-alias-settings-card-fill: transparent;
    --dsw-alias-settings-card-stroke: var(--cui-menu-line);
    --dsw-radius-xl: 12px;
  }
  html[data-claude-ui] [data-shortcut-modal='settings'] > :is(:has(> [data-slot='settings.header']), :has([data-slot='settings.close'])) {
    border-bottom: 1px solid var(--cui-menu-line);
  }
  html[data-claude-ui] [data-shortcut-modal='settings'] > nav {
    border-right: 1px solid var(--cui-menu-line);
  }
  html[data-claude-ui] [data-shortcut-modal='settings'] > nav button {
    height: 32px;
    padding-top: 0;
    padding-bottom: 0;
    border-radius: 8px;
  }
  /* Dropdowns and the theme tiles (a row of three pressed-state buttons)
     read as outlines; the hover keeps a fill. */
  html[data-claude-ui] [data-shortcut-modal='settings'] :is(button[aria-haspopup='menu'], :has(> button[aria-pressed] ~ button[aria-pressed] ~ button[aria-pressed]) > button[aria-pressed]) {
    border-radius: 8px;
    background: transparent;
    box-shadow: inset 0 0 0 1px var(--cui-menu-line);
  }
  html[data-claude-ui] [data-shortcut-modal='settings'] :has(> button[aria-pressed] ~ button[aria-pressed] ~ button[aria-pressed]) > button[aria-pressed='true'] {
    border-color: transparent;
    box-shadow: inset 0 0 0 1px var(--dsw-alias-label-primary);
  }
}
@media (min-width: 768px) and (hover: hover) {
  html[data-claude-ui] [data-shortcut-modal='settings'] :is(button[aria-haspopup='menu'], :has(> button[aria-pressed] ~ button[aria-pressed] ~ button[aria-pressed]) > button[aria-pressed]):hover {
    background: var(--cui-hover);
  }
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
  const pending = PENDING[status?.pendingInteraction];
  if (pending) return pending;
  if (status?.running) return ["Running", when].filter(Boolean).join(" \xB7 ");
  if (status?.completionUnread) return [status.completionFailed ? "Run failed" : "Unread", when].filter(Boolean).join(" \xB7 ");
  return when;
}

// src/client/index.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var inject = ["slots"];
var Icon = ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
  "svg",
  {
    viewBox: "0 0 16 16",
    width: "16",
    height: "16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.6",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    children
  }
);
var BrandMark = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Icon, { children: [
  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "2", y: "3", width: "12", height: "10", rx: "2" }),
  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2 6h12" })
] });
var BrandName = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-claude-ui-brand": "", children: "dsh" });
function SearchLayer({ children }) {
  const open = () => document.querySelector("[data-sidebar-workspace-header] button[aria-expanded]")?.click();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    children,
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", "data-claude-ui-search": "", onClick: open, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Icon, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "7", cy: "7", r: "4.5" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10.5 10.5 14 14" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Search" })
    ] })
  ] });
}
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { "data-claude-ui-status": "", children: statusLine(status, updatedAt, useMinute()) });
}
function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement;
    const style = document.createElement("style");
    style.dataset.plugin = "claude-ui";
    style.textContent = styles_default;
    root.dataset.claudeUi = "";
    document.head.appendChild(style);
    return () => {
      style.remove();
      delete root.dataset.claudeUi;
    };
  }, "claude-ui scope");
  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component));
  cell("sidebar.brand.mark", { priority: -1 }, BrandMark);
  cell("sidebar.brand.name", { priority: -1 }, BrandName);
  cell("sidebar.session.action", { id: "claude-ui-search" }, SearchLayer);
  cell("sidebar.session.row.trailing", { id: "claude-ui-status", order: -1 }, StatusLine);
}

    return module.exports
  },
})
