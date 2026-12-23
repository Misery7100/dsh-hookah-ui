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
var import_react6 = require("react");

// src/client/styles.css
var styles_default = `html[data-hookah-ui]{--dsh-font-family-text-default: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Inter, Roboto, "PingFang SC", "Microsoft YaHei", sans-serif;--dsh-font-family-code-default: ui-monospace, "JetBrains Mono", "SF Mono", Menlo, Consolas, "Liberation Mono", "PingFang SC", "Microsoft YaHei";--hui-pr: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z'/%3E%3C/svg%3E");--hui-pr-draft: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 14a2.25 2.25 0 1 1 0-4.5 2.25 2.25 0 0 1 0 4.5ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM14 7.5a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Zm0-4.25a1.25 1.25 0 1 1-2.5 0 1.25 1.25 0 0 1 2.5 0Z'/%3E%3C/svg%3E");--hui-pr-closed: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.25 1A2.25 2.25 0 0 1 4 5.372v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.251 2.251 0 0 1 3.25 1Zm9.5 5.5a.75.75 0 0 1 .75.75v3.378a2.251 2.251 0 1 1-1.5 0V7.25a.75.75 0 0 1 .75-.75Zm-2.03-5.273a.75.75 0 0 1 1.06 0l.97.97.97-.97a.748.748 0 0 1 1.265.332.75.75 0 0 1-.205.729l-.97.97.97.97a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018l-.97-.97-.97.97a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l.97-.97-.97-.97a.75.75 0 0 1 0-1.06ZM2.5 3.25a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0ZM3.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm9.5 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z'/%3E%3C/svg%3E");--hui-pr-merged: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z'/%3E%3C/svg%3E");--hui-pr-failed: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M2.344 2.343h-.001a8 8 0 0 1 11.314 11.314A8.002 8.002 0 0 1 .234 10.089a8 8 0 0 1 2.11-7.746Zm1.06 10.253a6.5 6.5 0 1 0 9.108-9.275 6.5 6.5 0 0 0-9.108 9.275ZM6.03 4.97 8 6.94l1.97-1.97a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l1.97 1.97a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-1.97 1.97a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L6.94 8 4.97 6.03a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018Z'/%3E%3C/svg%3E")}html[data-hookah-ui] body{--dsw-static-neutral-bluish-00: #ffffff;--dsw-static-neutral-bluish-50: #f7f7f7;--dsw-static-neutral-bluish-55: #f7f7f7;--dsw-static-neutral-bluish-60: #f7f7f7;--dsw-static-neutral-bluish-75: #f0f0f0;--dsw-static-neutral-bluish-90: #f0f0f0;--dsw-static-neutral-bluish-100: #f0f0f0;--dsw-static-neutral-bluish-150: #e6e6e6;--dsw-static-neutral-bluish-200: #e6e6e6;--dsw-static-neutral-bluish-300: #d2d2d2;--dsw-static-neutral-bluish-310: #d1d1d1;--dsw-static-neutral-bluish-400: #b1b1b1;--dsw-static-neutral-bluish-500: #9c9c9c;--dsw-static-neutral-bluish-600: #858585;--dsw-static-neutral-bluish-700: #656565;--dsw-static-neutral-bluish-750: #454545;--dsw-static-neutral-bluish-800: #363636;--dsw-static-neutral-bluish-850: #2a2a2a;--dsw-static-neutral-bluish-875: #252525;--dsw-static-neutral-bluish-900: #1f1f1f;--dsw-static-neutral-bluish-950: #191919;--dsw-static-neutral-bluish-1000: #111111;--dsw-alias-bg-base: #ffffff;--lc-canvas: var(--dsw-alias-bg-base);--dsw-specific-sidebar-fill: #f7f7f7;--dsw-alias-bg-layer-2: #f0f0f0;--dsw-specific-bubble: #f0f0f0;--dsw-specific-input-major: #f5f5f5;--dsw-specific-sidebar-nav-item-active: var(--hui-selected);--dsw-specific-sidebar-nav-item-active-accent: var(--hui-selected);--dsw-alias-border-l1: rgb(0 0 0 / 7%);--hui-line-card: rgb(0 0 0 / 7%);--hui-line-bar: rgb(0 0 0 / 9%);--hui-edge: #e6e6e6;--hui-ring: #dedede;--dsw-alias-label-primary: #1f1f1f;--dsw-alias-label-secondary: #5f5f5f;--dsw-alias-label-tertiary: #737373;--dsw-alias-label-caption: var(--dsw-alias-label-secondary);--dsw-alias-brand-primary: #c4633f;--dsw-alias-button-primary-fill: var(--dsw-alias-label-primary);--dsw-alias-button-info-fill: #c4633f;--dsw-alias-button-info-hover: #b05634;--dsw-alias-file-diff-added-marker: #2b7d36;--dsw-alias-file-diff-deleted-marker: var(--dsw-alias-state-error-primary);--dsw-alias-state-success-primary: #2b7d36;--dsw-alias-state-error-primary: #c0392b;--hui-hover: #ededed;--hui-selected: #e4e4e4;--hui-selected-meta: #555555;--hui-amber: #a16207;--hui-red: var(--dsw-alias-state-error-primary);--hui-blue: #2563eb;--hui-blue-tint: rgba(37, 99, 235, .1);--hui-rail: rgb(0 0 0 / 9%);--dsw-alias-link: var(--dsw-alias-brand-primary);--dsw-alias-state-business-primary: var(--dsw-alias-brand-primary);--dsw-alias-toast-action: var(--dsw-alias-brand-primary);--dsw-menu-surface-fill: #ffffff;--dsw-menu-backdrop-filter: none;--dsw-alias-menu-group-header-fill: #ffffff;--dsw-alias-tooltip-bg: #1f1f1f;--dsw-alias-tooltip-label: #ffffff;--dsw-alias-toast-bg: #ffffff;--dsw-alias-toast-label: var(--dsw-alias-label-primary);--hui-menu-line: rgb(0 0 0 / 12%);--dsw-alias-hovercard-bg: var(--dsw-menu-surface-fill);--dsw-alias-hovercard-label-primary: var(--dsw-alias-label-primary);--dsw-alias-hovercard-label-secondary: var(--dsw-alias-label-secondary);--dsw-alias-hovercard-label-tertiary: var(--dsw-alias-label-tertiary);--dsw-alias-hovercard-state-done: var(--dsw-alias-state-done-primary);--dsw-alias-hovercard-state-error: var(--hui-red);--hui-seg: rgb(0 0 0 / 5%);--hui-seg-on: #ffffff;--hui-dialog: #ffffff;--hui-mark: var(--dsw-alias-label-tertiary);--dsw-alias-markdown-code-block: #f7f7f7;--dsw-alias-markdown-code-block-banner: var(--dsw-alias-markdown-code-block);--hui-icode: rgb(0 0 0 / 6%);--dsw-alias-markdown-inline-code: var(--hui-icode);--hui-fence: #e6e6e6;--hui-qline: var(--hui-rail);--dsw-alias-state-business-tertiary: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, var(--dsw-alias-bg-base))}html[data-hookah-ui] body[data-ds-dark-theme]{--dsw-static-neutral-bluish-60: #f7f7f7;--dsw-alias-bg-base: #191919;--dsw-specific-sidebar-fill: #1f1f1f;--dsw-alias-bg-layer-2: #252525;--dsw-specific-bubble: #252525;--dsw-specific-input-major: #303030;--dsw-alias-border-l1: rgb(255 255 255 / 5%);--hui-line-card: rgb(255 255 255 / 4.5%);--hui-line-bar: rgb(255 255 255 / 12%);--hui-edge: #303030;--hui-ring: #3d3d3d;--hui-rail: rgb(255 255 255 / 9%);--hui-menu-line: rgb(255 255 255 / 14%);--hui-seg: rgb(255 255 255 / 5%);--hui-seg-on: rgb(255 255 255 / 22%);--dsw-alias-label-primary: #efefef;--dsw-alias-label-secondary: #9c9c9c;--dsw-alias-label-tertiary: #8e8e8e;--dsw-alias-brand-primary: #d17b5f;--dsw-alias-button-info-fill: #d17b5f;--dsw-alias-button-info-hover: #bf6c51;--dsw-alias-file-diff-added-marker: #6ab472;--dsw-alias-state-success-primary: #6ab472;--dsw-alias-state-error-primary: #ee6560;--hui-hover: #2a2a2a;--hui-selected: #404040;--hui-selected-meta: #adadad;--hui-amber: #d99f38;--hui-blue: #78a9ee;--hui-blue-tint: rgba(120, 169, 238, .14);--dsw-menu-surface-fill: #252525;--dsw-alias-menu-group-header-fill: #252525;--dsw-alias-tooltip-bg: #000000;--dsw-alias-tooltip-label: var(--dsw-alias-label-primary);--dsw-alias-toast-bg: #252525;--hui-dialog: #1f1f1f;--dsw-alias-markdown-code-block: #1f1f1f;--hui-icode: rgb(255 255 255 / 7.5%);--hui-fence: #1f1f1f;--dsw-alias-state-business-tertiary: color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-bg-base))}@keyframes hookah-ui-pulse{0%{opacity:.35}to{opacity:1}}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-window-drag]+div{flex-direction:column;align-items:stretch;gap:2px;margin-bottom:2px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar]:not(:has([data-window-drag]+[data-window-drag])) [data-window-drag]:not([data-windows-titlebar] *){box-sizing:border-box;height:44px;min-height:44px;margin-top:-6px;margin-bottom:12px;padding-block:0;align-items:center}html[data-hookah-ui]:not([data-hui-side]) [data-slot=sidebar]:not(:has([data-window-drag]+[data-window-drag])) [data-window-drag]:not([data-windows-titlebar] *){box-sizing:border-box;height:44px;min-height:44px;margin-top:-18px;align-items:center}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-slot="sidebar.session.action"] button{display:flex;align-items:center;justify-content:flex-start;gap:10px;height:auto;min-height:32px;margin-inline:-4px;padding:6px 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-weight:400;line-height:20px;cursor:pointer}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-slot="sidebar.session.action"] button svg{width:16px;height:16px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-slot="sidebar.session.action"] button span{justify-content:flex-start;gap:10px;width:auto}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-slot="sidebar.session.action"] button:hover,html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(div):hover,html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(span):hover{background:var(--hui-hover)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-scrollport]{margin-top:-4px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-scrollport]>nav{margin-top:-8px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-scrollport]{grid-template-rows:8px max-content 2px minmax(max-content,1fr)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-browser]{flex-grow:1}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(div),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(span){border-radius:8px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(div,span)>button:first-child{min-height:32px;padding-block:5px;gap:10px;border-radius:8px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(div,span)>button:first-child:hover{background:transparent}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-workspace-header]{margin-top:16px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-workspace-header]>span:first-child{font-size:12px;line-height:16px;font-weight:500;color:var(--dsw-alias-label-secondary);margin-left:1px}@media(hover:hover){html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-workspace-header]>:is(div):not(._),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-workspace-header]>:is(span:not(:first-child)){opacity:0}}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-workspace-header]:is(:hover,:focus-within,[data-hui-open])>:is(div),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-sidebar-workspace-header]:is(:hover,:focus-within,[data-hui-open])>:is(span){opacity:1}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]{height:auto;min-height:34px;padding-top:12px;padding-bottom:4px;gap:4px;color:var(--dsw-alias-label-secondary);background:transparent}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=folder]{display:none}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=chevron]{display:inline-flex;order:2;width:12px;color:inherit}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=chevron] svg{display:none}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=chevron]:before{content:"";width:5px;height:5px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translate(-1px) rotate(-45deg)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace][aria-expanded=true]>[data-hui-part=chevron]:before{transform:translateY(-2px) rotate(45deg)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=name]{order:1;flex:0 1 auto}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=name],html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=name] span{font-size:13px;line-height:18px;font-weight:400;color:inherit}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=workspace]>[data-hui-part=actions]{order:3;margin-left:auto}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;grid-template-areas:"title pin req act" "meta meta meta meta";align-items:center;height:auto;min-height:34px;padding:7px 10px 7px 9px;border-radius:8px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:hover{background:var(--hui-hover)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session][aria-selected=true]{background:var(--hui-selected)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=status]{grid-area:act;display:flex;align-items:center;width:24px;margin-right:-4px;justify-content:center;justify-self:end}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-pin]{grid-area:act;display:flex;justify-content:center;width:24px;margin:0 -4px 0 0;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session][data-hui-dot]>[data-hui-pin]{grid-area:pin;width:auto;margin:0 0 0 6px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:not([data-hui-dot])>[data-hui-part=status]{display:none}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=title]{grid-area:title;margin:0 2px 0 0;font-size:14px;line-height:20px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=meta]{grid-area:meta;display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session][aria-selected=true]>[data-hui-part=meta]{color:var(--hui-selected-meta)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=meta]>[data-hui-part=time]{display:none}html[data-hookah-ui] [data-hookah-ui-status]{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=menu]{grid-area:act;justify-self:end}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session][data-hui-request]{grid-template-columns:minmax(0,1fr) auto auto minmax(20px,auto)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=request]{grid-area:req;display:flex}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=request] [data-forge-row-worktree],html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=meta] [data-forge-row-change]{display:none}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=request] [data-forge-row-change]{width:16px;margin-left:3px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session][class*=_archived] [data-forge-row-change]{--hui-request-ink: var(--dsw-alias-label-tertiary)}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session] [data-slot="sidebar.workspaces.session.row.action"]>[data-plugin="@deepseek-ai/dsh-client-ui-workspace"]>:is(span),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session] [data-slot="sidebar.workspaces.session.row.action"]>[data-plugin="@deepseek-ai/dsh-client-ui-workspace"]>:is(div),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session] [data-slot="sidebar.workspaces.session.row.action"]>[data-plugin="@deepseek-ai/dsh-client-ui-workspace"]>:is(button){display:none}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=title][data-marquee]{text-overflow:ellipsis;mask-image:none;animation:none}@supports (animation-timeline: scroll()){html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=title],html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=title][data-marquee],html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session] [data-hookah-ui-status],html[data-hookah-ui] [data-composer-dock] [class*=_huiWorkspace]>span{text-overflow:clip;animation:hookah-ui-fade-out linear both;animation-timeline:scroll(self inline)}}@keyframes hookah-ui-fade-out{0%,to{mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=title][data-marquee]>span{display:inline;animation:none;transform:none}@media(hover:none){html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:is([aria-selected=true],[data-hui-menu])>:is([data-hui-part=status]),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:is([aria-selected=true],[data-hui-menu])>:is([data-hui-pin]),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:not([aria-selected=true],[data-hui-menu])>[data-hui-part=menu]{display:none}}@media(hover:hover){html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:is(:hover,[aria-selected=true],[data-hui-menu])>:is([data-hui-part=status]),html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]:is(:hover,[aria-selected=true],[data-hui-menu])>:is([data-hui-pin]),html[data-hookah-ui][data-hui-side][data-input-modality=keyboard] [data-slot=sidebar] [data-hui-row=session]:focus-within>:is([data-hui-part=status]),html[data-hookah-ui][data-hui-side][data-input-modality=keyboard] [data-slot=sidebar] [data-hui-row=session]:focus-within>:is([data-hui-pin]){display:none}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session][aria-selected=true]>[data-hui-part=menu]{display:inline-flex}}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state],html[data-hookah-ui] [data-hui-row=session] [data-state]{width:6px!important;height:6px!important;margin:0 2px;border-radius:50%;corner-shape:round}html[data-hookah-ui] [data-hui-row=session] [data-state]{margin:0}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state]:after,html[data-hookah-ui] [data-hui-row=session] [data-state]:after{inset:0}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=ongoing],html[data-hookah-ui] [data-hui-row=session] [data-state=ongoing]{background:var(--dsw-alias-label-secondary);animation:hookah-ui-pulse 1s ease-in-out infinite alternate}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=ongoing]>span,html[data-hookah-ui] [data-hui-row=session] [data-state=ongoing]>span{display:none}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=warning],html[data-hookah-ui] [data-hui-row=session] [data-state=warning]{color:var(--hui-amber)}html[data-hookah-ui] [data-hui-row=session][data-hui-wait] [data-hookah-ui-status]{color:var(--hui-amber)}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=done],html[data-hookah-ui] [data-hui-row=session] [data-state=done]{color:var(--hui-blue)}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=error],html[data-hookah-ui] [data-hui-row=session] [data-state=error]{color:var(--hui-red)}@media(prefers-reduced-motion:reduce){html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=ongoing],html[data-hookah-ui] [data-hui-row=session] [data-state=ongoing]{animation:none}}html[data-hookah-ui][data-hui-side] [data-slot=sidebar]>div>div:last-child{margin:0 -8px -6px;padding:0 8px;border-top:.5px solid var(--hui-line-bar)}html[data-hookah-ui] [data-slot="settings.launcher"] button[aria-haspopup]{border-radius:8px}html[data-hookah-ui] [data-slot="settings.launcher"] button[aria-haspopup]>span:first-child{background:var(--hui-selected);color:var(--dsw-alias-label-primary)}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup]{position:relative;height:36px;font-size:13px}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup]:before{content:"";position:absolute;inset:-4px 0 -4px -10px}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup]:is(:hover,[aria-expanded=true]){background-color:var(--hui-hover)}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup=menu]{padding:0 10px 0 8px}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup=menu][data-signed-out=true]{gap:11px;padding-left:13px;border-inline:0}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup=menu]>span:first-child{width:20px;height:20px}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup=menu]>span:first-child svg{width:12px;height:12px}html[data-hookah-ui][data-hui-side] [data-slot="settings.launcher"] button[aria-haspopup=menu]:after{content:"";flex:none;width:12px;height:12px;margin-left:auto;background:var(--dsw-alias-label-tertiary);mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E") center / 12px no-repeat}html[data-hookah-ui] [data-slot=sidebar] nav>div:has(>[aria-current=page][type=button]){background:var(--hui-selected)}html[data-hookah-ui] [data-conversation-content]{--dsw-alias-label-deep-diving: var(--dsw-alias-label-secondary);--dsw-alias-label-deep-diving-shimmer: var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-conversation-content][data-conversation-variant=main]{--dsh-chat-content-width-resolved: min( var(--dsh-chat-user-width, min(760px, max(320px, calc(var(--dsh-conversation-column-width) - 176px)))), max(480px, calc(var(--dsh-conversation-viewport-width) - var(--dsh-chat-end-reserve, 0px) - var(--dsh-composer-side-clearance, 16px) - 16px)) )}@media(min-width:480px)and (max-width:767px){html[data-hookah-ui] [data-conversation-content][data-conversation-variant=main]{--dsh-chat-content-width-resolved: min(600px, calc(var(--dsh-conversation-column-width) - 72px))}html[data-hookah-ui]:not([data-platform]) [data-sidebar-drawer] [data-shell-leading]{top:8px}}html[data-hookah-ui] [data-sidebar-drawer]:not([data-sidebar-collapsed]) [class*=_sidebarCol]{box-shadow:1px 0 0 var(--hui-ring)}@media(width<480px){html[data-hookah-ui] [data-conversation-content][data-conversation-variant=main]{--dsh-chat-content-width-resolved: calc(var(--dsh-conversation-column-width) - 32px);--dsh-composer-card-max-width: 100%;--dsh-composer-side-clearance: 12px}html[data-hookah-ui] [data-hui-chat-scroll]{padding-inline:16px}html[data-hookah-ui]:not([data-platform]) [data-sidebar-drawer] [data-shell-leading]{top:2px;left:4px}html[data-hookah-ui]:not([data-platform]) [data-shell-leading] [data-sidebar-opener]{width:44px;height:44px}}@media(width>=480px)and (hover:none){html[data-hookah-ui]:not([data-platform]) [data-sidebar-drawer] [data-shell-leading]{top:2px;left:6px}html[data-hookah-ui]:not([data-platform]) [data-shell-leading] [data-sidebar-opener]{width:40px;height:40px}}html[data-hookah-ui] [data-turn-process]{width:auto;height:24px;padding:0;border-bottom:0;line-height:24px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-turn-trigger]>button{min-height:24px;line-height:24px}html[data-hookah-ui] [data-turn-process]:hover{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-turn-process]>svg{transform:rotate(-90deg)}html[data-hookah-ui] [data-turn-process][aria-expanded=true]>svg{transform:rotate(0)}html[data-hookah-ui] [data-turn-process]>svg,html[data-hookah-ui] [data-turn-trigger]>button>svg:last-child,html[data-hookah-ui] button[data-process-activity] [data-step-process-chevron]{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] [data-turn-process]:hover>svg,html[data-hookah-ui] [data-turn-trigger]>button:hover>svg:last-child,html[data-hookah-ui] button[data-process-activity]:hover [data-step-process-chevron]{color:inherit}html[data-hookah-ui] button[data-process-activity]{gap:8px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] button[data-process-activity]:hover{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] button[data-process-activity]>span:first-child{display:contents}html[data-hookah-ui] button[data-process-activity] [data-step-process-icon]{position:static;order:1;display:inline-flex;opacity:1!important}html[data-hookah-ui] button[data-process-activity]>span:last-child{order:2}html[data-hookah-ui] button[data-process-activity] [data-step-process-chevron]{position:static;order:3;opacity:1!important;transform:rotate(-90deg)}html[data-hookah-ui] button[data-process-activity] [data-step-process-chevron] svg{width:12px;height:12px}html[data-hookah-ui] button[data-process-activity][aria-expanded=true] [data-step-process-chevron]{transform:rotate(180deg)}html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]>svg{display:none}html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child>:is(span),html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child>:is(svg),html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child>:is(div){display:none}html[data-hookah-ui] [data-chat-running]>[class*=_runningDivider]{display:none}html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon],html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child,html[data-hookah-ui] [data-chat-running] [data-hui-sign]{display:inline-grid;flex:none;align-content:center;width:16px;height:16px}html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]{margin-right:2px}html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]:before,html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]:after,html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child:before,html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child:after,html[data-hookah-ui] [data-chat-running] [data-hui-sign]:before,html[data-hookah-ui] [data-chat-running] [data-hui-sign]:after{content:"";grid-area:1 / 1;width:16px;height:16px;background:var(--dsw-alias-brand-primary);mask:var(--hui-work-mask) center / contain no-repeat;animation:var(--hui-work-in) .2s ease-out}html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]:after,html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child:after,html[data-hookah-ui] [data-chat-running] [data-hui-sign]:after{opacity:0;mask-image:var(--hui-was-mask, none);animation:var(--hui-work-out, none) .2s ease-in}html[data-hookah-ui] [class*=_toBottomSlot]{justify-content:center;padding-right:0}html[data-hookah-ui] [class*=_toBottomSlot]>button>svg{display:none}html[data-hookah-ui] [class*=_toBottomSlot]>button:before{content:"";width:16px;height:16px;background:currentColor;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath transform='rotate(180 8 8)' d='M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z'/%3E%3C/svg%3E") center / 16px no-repeat}html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button{box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent),var(--dsw-elevation-panel)}html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button:not(:hover){display:grid;place-items:center}html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button:not(:hover):before,html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button:not(:hover):after{content:"";grid-area:1 / 1;width:20px;height:20px;background:var(--dsw-alias-brand-primary);mask:var(--hui-work-mask) center / 20px 20px no-repeat;animation:var(--hui-work-in) .2s ease-out}html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button:not(:hover):after{opacity:0;mask-image:var(--hui-was-mask, none);animation:var(--hui-work-out, none) .2s ease-in}@media(width>=480px){html[data-hookah-ui] [data-conversation-scroll][data-hui-card]:not([data-hui-card=answer]) [class*=_toBottomSlot]>button{width:auto;gap:8px;padding:0 14px 0 12px;font-size:13px;line-height:18px;color:var(--hui-amber);background:color-mix(in srgb,var(--hui-amber) 14%,var(--dsw-alias-button-floating-fill))}html[data-hookah-ui] [data-conversation-scroll][data-hui-card]:not([data-hui-card=answer]) [class*=_toBottomSlot]>button:hover{background:color-mix(in srgb,var(--hui-amber) 20%,var(--dsw-alias-button-floating-fill))}html[data-hookah-ui] [data-conversation-scroll][data-hui-card]:not([data-hui-card=answer]) [class*=_toBottomSlot]>button:after{content:"Needs your input"}}html[data-hookah-ui] button[data-process-activity=questions][data-hui-live] [data-step-process-icon]:before,html[data-hookah-ui] [data-conversation-scroll][data-hui-card]:not([data-hui-card=answer]) button[data-process-activity][data-hui-live] [data-step-process-icon]:before{background:var(--hui-amber);mask-image:var(--hui-mask-wait);animation:none}html[data-hookah-ui] button[data-process-activity=questions][data-hui-live] [data-step-process-icon]:after,html[data-hookah-ui] [data-conversation-scroll][data-hui-card]:not([data-hui-card=answer]) button[data-process-activity][data-hui-live] [data-step-process-icon]:after{content:none}html[data-hookah-ui] [data-conversation-scroll][data-hui-card]:not([data-hui-card=answer]) [data-hui-live] [data-shimmer]>[aria-hidden=true]{display:none}html[data-hookah-ui] [data-conversation-scroll][data-hui-running=group] [data-chat-running]{display:none}html[data-hookah-ui] [data-chat-flow] blockquote{border-left:4px solid var(--hui-qline);padding-left:16px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-tool] [data-disclosure-row]{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-tool] [data-disclosure-row] [data-shimmer-decoration]~span{font-family:var(--ds-font-family-code);color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode])>[data-step-process-body]{border-radius:14px;border:1px solid var(--hui-line-card);mask-image:none;scrollbar-width:thin}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode])>[data-step-process-body][hidden]{border:0}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]{--dsw-font-markdown-code-block-small: calc(12px + var(--dsh-code-font-delta, 0px)) / calc(18px + var(--dsh-code-font-delta, 0px)) var(--ds-font-family-code);--dsw-font-markdown-code-block: var(--dsw-font-markdown-code-block-small);margin-top:-1px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]>[data-chat-flow-key]{margin-top:0!important}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]>[data-chat-flow-kind]:has([data-disclosure-row]){padding:var(--hui-step-pad, 6px 16px);border-top:1px solid var(--hui-step-line, transparent)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]:has([data-disclosure-row]:not([data-hui-omit] *)) [data-hui-omit],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]:has([data-disclosure-row]:not([data-hui-omit] *))>[data-chat-flow-key]:has([data-hui-omit]):not(:has([data-disclosure-row]:not([data-hui-omit] *))){display:none}@media(prefers-reduced-motion:no-preference){html[data-hookah-ui] [data-step-process][data-hui-live]:not([data-group-expanded-mode]) [data-step-process-content]>[data-chat-flow-key]{interpolate-size:allow-keywords;animation:hookah-ui-row-in .16s cubic-bezier(.4,0,.2,1)}}@keyframes hookah-ui-row-in{0%{height:0;padding-block:0;opacity:0;overflow:clip}to{height:auto;overflow:clip}}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header]+* *)+:is(div),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header]+* *)+:is(pre),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header]+* *)+:is(section){margin-left:max(72px,var(--hui-kind-width, 72px));margin-bottom:6px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [class*=_bodyWrap]{position:relative}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [class*=_bodyWrap]>button[class$=_button]{position:absolute;right:8px;bottom:10px;z-index:1;margin:0}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-terminal]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-search]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-diff]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-inspect]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-context-injection-body]){border-color:transparent}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:first-child{display:none}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child,html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]{justify-content:flex-start}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>span:first-child,html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>span:first-child{flex:none;width:var(--hui-kind-width, auto);min-width:72px;padding-right:12px;box-sizing:border-box;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:13px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>[class*=_sep],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>[class*=_sep],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>[data-shimmer-decoration],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>[data-shimmer-decoration]{display:none}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>:is(span):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>:is(button):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>:is(a):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>:is(span):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>:is(button):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>:is(a):nth-child(n+3){flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:13px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>[data-context-summary],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>[data-context-summary]{margin-left:8px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row][aria-expanded]:hover>span:last-child>span:first-child>:is(span):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row][aria-expanded]:hover>span:last-child>span:first-child>:is(button):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row][aria-expanded]:hover>span:last-child>span:first-child>:is(a):nth-child(n+3){color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] [class*=_diffAdded]{color:var(--dsw-alias-state-success-primary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] [class*=_diffRemoved]{color:var(--dsw-alias-state-error-primary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] :is([class*=_fileLink]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] :is([class*=_fileTargetLink]){text-decoration:none}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] :is([class*=_fileLink]):hover,html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] :is([class*=_fileTargetLink]):hover{text-decoration:underline solid 1px;text-underline-offset:3px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child:after{content:"";flex:none;width:12px;height:12px;margin-left:6px;background:var(--dsw-alias-label-tertiary);mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 4 4 4-4 4'/%3E%3C/svg%3E") center / 12px no-repeat;transition:transform .1s ease}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]:hover>span:last-child>span:first-child:after{background:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]:not([aria-expanded])>span:last-child>span:first-child:after{display:none}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row][aria-expanded=true]>span:last-child>span:first-child:after{transform:rotate(90deg)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-tool=read],[data-tool=read_image],[data-tool=write],[data-tool=edit],[data-tool=apply_patch],[data-tool=grep],[data-tool=glob]) [data-disclosure-row]>span:last-child :is(span:first-child,[class*=_highlight])>:is(span):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-tool=read],[data-tool=read_image],[data-tool=write],[data-tool=edit],[data-tool=apply_patch],[data-tool=grep],[data-tool=glob]) [data-disclosure-row]>span:last-child :is(span:first-child,[class*=_highlight])>:is(button):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-tool=read],[data-tool=read_image],[data-tool=write],[data-tool=edit],[data-tool=apply_patch],[data-tool=grep],[data-tool=glob]) [data-disclosure-row]>span:last-child :is(span:first-child,[class*=_highlight])>:is(a):nth-child(n+3){font-family:var(--ds-font-family-code);font-size:12px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] [class*=_diffStat]{font-size:12px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row] button{color:inherit}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([data-terminal]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_ioCard]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_codeBody]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_diffBody]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_readBody]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_imageBody]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_searchBody]),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] :is([class*=_webBody]){margin:4px 0 2px;border:1px solid transparent;border-radius:10px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [class*=_thinkBody]{padding-left:0;font-size:13px;line-height:20px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [class*=_summaryText]{visibility:hidden}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [data-disclosure-header]{background:none}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [class*=_thinkBody]{position:relative;z-index:2;margin-top:-26px;margin-right:18px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-chat-flow-kind=context] [class*=_body]:not([data-disclosure-header] *){width:auto;border:1px solid transparent;border-radius:10px;font:12px / 18px var(--ds-font-family-code)}html[data-hookah-ui] button[data-process-activity]:not([data-hui-live]) [data-step-process-icon]{display:none}html[data-hookah-ui] [data-turn-trigger]>button+div{margin-top:8px;padding:8px 16px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--hui-line-card)}html[data-hookah-ui] [data-turn-trigger]>button+div>p{display:none}html[data-hookah-ui] [data-turn-trigger]>button+div>div,html[data-hookah-ui] [data-turn-trigger]>button+div pre{margin:0;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:13px;line-height:20px}html[data-hookah-ui] [data-turn-process] [class*=durationNumber]{font-family:inherit;font-variant-numeric:tabular-nums}html[data-hookah-ui] [data-slot="conversation.chat.markdown.fence"]>div:not([data-hui-reply]),html[data-hookah-ui] [data-message-bubble] .md-code-block{--dsl-code-block-border-radius: 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px}html[data-hookah-ui] [class*=_userStack]{max-width:80%}html[data-hookah-ui] [data-message-bubble]{padding:12px 16px;border-radius:14px}html[data-hookah-ui] [data-turn-trigger]{border:0;background:none}html[data-hookah-ui] [data-turn-trigger]>button{justify-content:flex-start;gap:8px;width:auto;padding:0;background:none;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-turn-trigger]>button:hover{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-turn-trigger]>button>time{margin:0}html[data-hookah-ui] [data-turn-trigger]>button>svg:last-child{transform:rotate(-90deg)}html[data-hookah-ui] [data-turn-trigger]>button[aria-expanded=true]>svg:last-child{transform:rotate(0)}html[data-hookah-ui] [data-chat-flow-key][data-hui-line-state=notice]+[data-chat-flow-key] [data-turn-process]{display:none}html[data-hookah-ui] [data-chat-flow-key][data-hui-line-state=notice]+[data-chat-flow-kind=turn-process][data-hui-line-state]{margin-top:0!important}html[data-hookah-ui] [data-hui-turn-duration]{font-variant-numeric:tabular-nums}html[data-hookah-ui] [data-changed-files]{margin-top:0;border:0;border-radius:0;box-shadow:none;background:none;overflow:visible}html[data-hookah-ui] [data-changed-files]>button:first-child,html[data-hookah-ui] [data-changed-files]>span:first-child>button{display:inline-flex;align-self:flex-start;width:auto;max-width:100%;gap:0;height:24px;padding:0;background:none;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:24px}html[data-hookah-ui] [data-changed-files]>button:first-child:after,html[data-hookah-ui] [data-changed-files]>span:first-child>button:after{content:"";flex:none;width:12px;height:12px;margin-left:6px;background:var(--dsw-alias-label-tertiary);mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 4 4 4-4 4'/%3E%3C/svg%3E") center / 12px no-repeat}html[data-hookah-ui] [data-changed-files]>button:first-child:hover:after,html[data-hookah-ui] [data-changed-files]>span:first-child>button:hover:after{background:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-changed-files]>button[aria-expanded=true]:after{transform:rotate(90deg)}html[data-hookah-ui] [data-changed-files]>button:first-child>span:last-child>span:first-child,html[data-hookah-ui] [data-changed-files]>span:first-child>button>span:last-child>span:first-child{color:inherit;font-size:14px;line-height:24px}html[data-hookah-ui] [data-changed-files]>button:first-child:hover,html[data-hookah-ui] [data-changed-files]>span:first-child>button:hover{background:none;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-changed-files] :is([class*=_statCounts]),html[data-hookah-ui] [data-changed-files] :is([class*=_counts]){font-family:var(--ds-font-family-code);font-size:12px;line-height:24px}html[data-hookah-ui] [data-changed-files] button:is(:hover,:focus-visible) [class*=_statCounts]{display:inline-flex!important}html[data-hookah-ui] [data-changed-files] [class*=_stat]{font-size:12px;line-height:24px}html[data-hookah-ui] [data-changed-files]>button:first-child>span:first-child,html[data-hookah-ui] [data-changed-files]>span:first-child>button>span:first-child,html[data-hookah-ui] [data-changed-files] [class*=_previewHint],html[data-hookah-ui] [data-changed-files]>button:first-child:not([aria-expanded=true])~ul,html[data-hookah-ui] [data-changed-files]>button:not(:first-child){display:none!important}html[data-hookah-ui] [data-changed-files]>ul{max-height:min(400px,50vh);margin-top:8px;border:1px solid var(--hui-line-card);border-radius:14px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}html[data-hookah-ui] [data-changed-files]>ul button{justify-content:flex-start;gap:8px;min-height:32px;padding:4px 16px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-changed-files]>ul button:hover{background:none;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-changed-files]>ul button>span:first-child{font:12px / 24px var(--ds-font-family-code)}html[data-hookah-ui] [data-changed-files]>button:first-child>span:last-child,html[data-hookah-ui] [data-changed-files]>span:first-child>button>span:last-child{flex-direction:row;align-items:center;gap:8px}html[data-hookah-ui] [data-changed-files] span{font-weight:400}html[data-hookah-ui] [data-clock]{gap:2px}html[data-hookah-ui] [data-turn-tail] [data-clock=end]{margin-left:-5px}html[data-hookah-ui] :is([data-clock]>button):not(._),html[data-hookah-ui] :is([data-clock]>[data-slot] button){width:calc(24px + var(--dsh-content-font-delta, 0px));height:calc(24px + var(--dsh-content-font-delta, 0px));padding:5px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] :is([data-clock]>button,[data-clock]>[data-slot] button) svg{width:calc(14px + var(--dsh-content-font-delta, 0px));height:calc(14px + var(--dsh-content-font-delta, 0px))}html[data-hookah-ui] :is([data-clock]>button):hover:not(._),html[data-hookah-ui] :is([data-clock]>[data-slot] button):hover{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-clock=end]>span:last-child{margin-left:6px}@media(hover:none){html[data-hookah-ui] :is([data-clock]>button):not(._),html[data-hookah-ui] :is([data-clock]>[data-slot] button){position:relative;width:36px}html[data-hookah-ui] :is([data-clock]>button):not(._):after,html[data-hookah-ui] :is([data-clock]>[data-slot] button):after{content:"";position:absolute;inset:-8px 0}html[data-hookah-ui] [data-turn-tail] [data-clock=end]{margin-left:-11px}}html[data-hookah-ui] [data-clock=end]>span:last-child button[aria-haspopup=dialog]{height:calc(24px + var(--dsh-content-font-delta, 0px));padding:0 6px}html[data-hookah-ui] [data-clock=end]>span:last-child button[aria-haspopup=dialog] svg{width:calc(14px + var(--dsh-content-font-delta, 0px));height:calc(14px + var(--dsh-content-font-delta, 0px))}html[data-hookah-ui] [data-clock=end]>span:last-child button[aria-haspopup=dialog]:is(:hover,[aria-expanded=true]){color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-clock=end]>span:last-child time{font-size:12px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([hidden],[data-step-process-content] *),html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([hidden])+[data-chat-flow-key]:not([hidden]),html[data-hookah-ui] [data-chat-flow-kind=turn-process][data-hui-line-state]+[data-chat-flow-key]:not([hidden]),html[data-hookah-ui] :is([data-turn-process-member],[data-step-process])[hidden]+[data-chat-flow-key]:not([hidden]){margin-top:24px!important}html[data-hookah-ui] :is([data-chat-flow-kind=user],[data-chat-flow-kind=steering])+[data-chat-flow-key]:not([hidden],:empty,[data-hui-new],[data-chat-flow-kind=user],[data-chat-flow-kind=steering]){margin-top:12px!important}html[data-hookah-ui] [data-chat-flow-kind=turn-tail]+:is([data-chat-flow-kind=user]):not([data-hui-new]),html[data-hookah-ui] [data-chat-flow-kind=turn-tail]+:is([data-chat-flow-kind=steering]):not([data-hui-new]){margin-top:8px!important}html[data-hookah-ui] [data-chat-flow-kind=turn-tail]+[data-chat-flow-key]:not([data-chat-flow-kind=user],[data-chat-flow-kind=steering]):not([data-hui-new]){margin-top:16px!important}html[data-hookah-ui] [data-chat-flow-key][data-chat-group-part=response],html[data-hookah-ui] [data-chat-group-part=response]:not([hidden],:empty)+[data-chat-flow-key]:not([hidden],[class*=running],:has([data-chat-steering-batch])){--dsh-chat-flow-gap: 16px}html[data-hookah-ui] [data-chat-flow-kind=turn-tail]+:is([data-chat-flow-kind=turn-trigger]):not([data-hui-new]):not(._),html[data-hookah-ui] [data-chat-flow-kind=turn-tail]+:is([data-chat-flow-kind=turn-process][data-hui-line-state]):not([data-hui-new]),html[data-hookah-ui] [data-chat-flow-kind=turn-tail]+:is([data-step-process]):not([data-hui-new]):not(._),html[data-hookah-ui] [data-chat-flow-kind=turn-tail]:has([data-changed-files])+[data-chat-flow-key]:not([data-chat-flow-kind=user],[data-chat-flow-kind=steering]):not([data-hui-new]),html[data-hookah-ui] [data-chat-flow-kind=turn-tail]:has([data-changed-files]),html[data-hookah-ui] [data-step-process][data-chat-flow-key]+[data-chat-flow-kind=turn-tail],html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([hidden])+[data-chat-flow-kind=turn-tail]+[data-chat-flow-key]:not([data-chat-flow-kind=user],[data-chat-flow-kind=steering],[data-hui-new]){margin-top:24px!important}html[data-hookah-ui] [data-turn-tail]:has([data-changed-files]){gap:8px}html[data-hookah-ui] [data-hui-nested]:not([data-step-process] *){position:relative;padding-left:21px}html[data-hookah-ui] [data-hui-turn-line]>button+div{position:relative;margin-left:21px}html[data-hookah-ui] [data-hui-nested]:not([data-step-process] *):before,html[data-hookah-ui] [data-hui-turn-line]>button+div:before{content:"";position:absolute;left:5px;top:-24px;bottom:0;width:1px;background:var(--hui-rail);pointer-events:none}html[data-hookah-ui] [data-hui-turn-line]>button+div:before{left:-16px;top:-8px}html[data-hookah-ui] [data-chat-flow-kind=turn-process][data-hui-line-state][data-hui-line-state=open]+[data-hui-nested]{margin-top:8px!important}html[data-hookah-ui] [data-chat-flow-kind=turn-process][data-hui-line-state][data-hui-line-state=open]+[data-hui-nested]:not([data-step-process] *):before{top:-8px}html[data-hookah-ui] [data-chat-flow-key][data-hui-line-state=notice]+[data-chat-flow-kind=turn-process]+[data-hui-nested]{margin-top:24px!important}html[data-hookah-ui] [data-chat-flow-key][data-hui-line-state=notice]+[data-chat-flow-kind=turn-process]+[data-hui-nested]:not([data-step-process] *):before{top:-24px}html[data-hookah-ui] [data-question-reply]>[class*=_actions]{display:none}html[data-hookah-ui] [data-chat-flow-kind=question-reply],html[data-hookah-ui] [data-chat-flow-kind=question-reply]+[data-chat-flow-key]:not([hidden],[data-step-process]),html[data-hookah-ui] [data-chat-flow-kind=question-reply]+[hidden]+[data-chat-flow-key]:not([hidden],[data-step-process]){margin-top:16px!important}html[data-hookah-ui] [data-chat-flow-kind=turn-tail]:not(:has([data-turn-tail] :not([data-slot],[data-slot-item]))){display:none}html[data-hookah-ui] [data-hui-usage-turns]{margin-top:16px}html[data-hookah-ui] [data-hui-usage-turn-list]{max-height:200px;margin-right:-8px;padding-right:8px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}html[data-hookah-ui] [data-hui-usage-trigger]{color:var(--dsw-alias-label-tertiary)}@supports (animation-timeline: scroll()){html[data-hookah-ui] [data-step-process][data-chat-flow-key]:not([data-group-expanded-mode])>[data-step-process-body],html[data-hookah-ui] [data-chat-flow-key] [data-changed-files]>ul,html[data-hookah-ui] [data-chat-flow-key] [data-turn-trigger] [class*=_content],html[data-hookah-ui] [data-chat-flow-key] [data-terminal-output],html[data-hookah-ui] [data-queue-dock] [data-hui-queue-text=open],html[data-hookah-ui] [data-hui-fades],html[data-hookah-ui] [data-chat-flow-key] [data-variant=others][data-state] pre,html[data-hookah-ui] [data-chat-flow-key] [data-context-injection-body]{mask:linear-gradient(to bottom,transparent,#000 var(--hui-fade-top),#000 calc(100% - var(--hui-fade-end)),transparent) padding-box,linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0) border-box;mask-composite:add,exclude;animation:hookah-ui-scroll-fade linear both;animation-timeline:scroll(self)}}html[data-hookah-ui] [data-hui-command]{border-radius:10px;background:var(--dsw-alias-bg-base);box-shadow:inset 0 0 0 1px var(--hui-line-card)}html[data-hookah-ui] [data-hui-command]>[data-hui-fades]{box-sizing:border-box;max-height:min(220px,36vh);padding:10px 14px;overflow-y:auto;overscroll-behavior:contain;outline:none}html[data-hookah-ui] [data-hui-command] .md-code-block{--dsl-code-block-border-radius: 0;margin:0;border:0;border-radius:0;background:none}html[data-hookah-ui] [data-hui-command] pre{margin:0;padding:0;background:none!important;font-family:var(--ds-font-family-code);font-size:12.5px;line-height:20px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}html[data-hookah-ui] [data-hui-command] code{font:inherit;white-space:inherit}html[data-hookah-ui] [data-hui-ask] [data-hui-lines]{position:absolute;bottom:18px;left:20px}html[data-hookah-ui] [data-hui-lines]{display:block;margin-top:6px;color:var(--dsw-alias-label-tertiary);font-family:var(--dsw-font-family);font-size:12px;line-height:20px}@media(width<480px){html[data-hookah-ui] [data-hui-ask] [data-hui-lines]{position:static}}html[data-hookah-ui] [data-hui-chat-scroll]{padding-bottom:48px}html[data-hookah-ui] [data-conversation-scroll][data-hui-card] [data-hui-chat-scroll]{padding-bottom:16px}html[data-hookah-ui] [data-hui-new]{position:relative;padding-top:58px}html[data-hookah-ui] [data-hui-new]:before{content:"";position:absolute;top:20px;left:0;right:0;height:18px;background:var(--hui-blue);opacity:.7;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='6' viewBox='0 0 12 6'%3E%3Cpath d='M0 3 Q3 0.5 6 3 T12 3' fill='none' stroke='black' stroke-width='1.3'/%3E%3C/svg%3E") left center / 12px 6px repeat-x,linear-gradient(to right,#000 calc(50% - 26px),transparent calc(50% - 26px),transparent calc(50% + 26px),#000 calc(50% + 26px));mask-composite:intersect;pointer-events:none}html[data-hookah-ui] [data-hui-new]:after{content:"New";position:absolute;top:20px;left:50%;transform:translate(-50%);color:var(--hui-blue);font-size:13px;line-height:18px;font-weight:400;pointer-events:none}html[data-hookah-ui] [data-conversation-scroll] nav button[data-index]:before{background:var(--hui-selected)}html[data-hookah-ui] [data-conversation-scroll] nav button[data-index]:is(:hover,[aria-current],[data-selected]):before{background:var(--dsw-alias-label-secondary)}@media(prefers-reduced-motion:reduce){html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]:before,html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child:before,html[data-hookah-ui] [data-chat-running] [data-hui-sign]:before,html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button:not(:hover):before{animation:none}html[data-hookah-ui] button[data-process-activity][data-hui-live] [data-step-process-icon]:after,html[data-hookah-ui] [data-chat-running]:not([data-hui-phase])>span:last-child:after,html[data-hookah-ui] [data-chat-running] [data-hui-sign]:after,html[data-hookah-ui] [data-conversation-scroll][data-hui-running]:not([data-hui-card]) [class*=_toBottomSlot]>button:not(:hover):after{content:none}}html[data-hookah-ui] body>span>[class*=_card][class*=_compact]:not([class*=_surfaceTheme]){width:272px;padding:12px 14px;border-radius:12px;box-shadow:0 0 0 1px var(--hui-ring),0 8px 24px #0000003d}html[data-hookah-ui] :is([data-hui-part=request] [data-forge-row-change],[data-hui-hover] [data-forge-session-hover-change]>span:first-child)>svg{width:14px;height:14px;stroke:none;color:var(--hui-request-ink, var(--dsw-alias-label-tertiary));background:currentColor;mask:var(--hui-request, var(--hui-pr)) center / var(--hui-request-size, 14px) no-repeat}html[data-hookah-ui] [data-hui-part=request] [data-checks]{display:none}html[data-hookah-ui] :is([data-forge-row-change=open]),html[data-hookah-ui] :is([data-forge-session-hover-change=open]){--hui-request-ink: var(--dsw-alias-state-success-primary)}html[data-hookah-ui] :is([data-forge-row-change=blocked]),html[data-hookah-ui] :is([data-forge-session-hover-change=blocked]){--hui-request-ink: var(--hui-amber)}html[data-hookah-ui] :is([data-forge-row-change=draft]),html[data-hookah-ui] :is([data-forge-session-hover-change=draft]){--hui-request: var(--hui-pr-draft)}html[data-hookah-ui] :is([data-forge-row-change=closed]),html[data-hookah-ui] :is([data-forge-session-hover-change=closed]){--hui-request: var(--hui-pr-closed)}html[data-hookah-ui] :is([data-forge-row-change=merged]),html[data-hookah-ui] :is([data-forge-session-hover-change=merged]){--hui-request: var(--hui-pr-merged);--hui-request-ink: var(--dsw-alias-state-done-primary)}html[data-hookah-ui] :is([data-forge-row-change=open]):has([data-checks=pending]),html[data-hookah-ui] :is([data-forge-session-hover-change=open]):has([data-checks=pending]){--hui-request-ink: var(--dsw-alias-label-secondary)}html[data-hookah-ui] :is([data-forge-row-change]):has([data-checks=failure]),html[data-hookah-ui] :is([data-forge-session-hover-change]):has([data-checks=failure]){--hui-request: var(--hui-pr-failed);--hui-request-size: 13px;--hui-request-ink: var(--hui-red)}html[data-hookah-ui] [data-hui-hover] :is([data-forge-session-hover]),html[data-hookah-ui] [data-hui-hover] :is([data-session-schedule-tasks]){gap:6px}html[data-hookah-ui] [data-hui-hover] :is([data-forge-session-hover]>div,[data-session-schedule-task])>span:first-child{justify-content:center;width:16px;height:18px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] [data-hui-hover] :is([data-forge-session-hover]>div,[data-session-schedule-task])>span:first-child>svg{width:14px;height:14px}html[data-hookah-ui] [data-hui-hover] :is([data-forge-session-hover],[data-session-schedule-tasks]) span{font-family:inherit;line-height:18px}html[data-hookah-ui] [data-hui-hover] [data-session-schedule-task]>span{gap:0}html[data-hookah-ui] [data-hui-hover] [data-forge-session-hover] [class*=_hoverNote]{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-hui-hover] :is([data-forge-session-hover]>[class*=_hoverMore]),html[data-hookah-ui] [data-hui-hover] :is([data-session-schedule-tasks]>[class*=_omitted]){padding-left:24px;color:var(--dsw-alias-label-secondary);line-height:18px}html[data-hookah-ui] :is([data-hui-hover],[data-hui-dots]) [data-state=idle]{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] [data-composer-card] [data-slot="conversation.input.attachments"]>[class*=_rail]{box-sizing:border-box;flex:1 0 100%;margin:0 0 12px;padding:4px 4px 0}html[data-hookah-ui] [data-composer-card] [class*=_root]>[class*=_rail][role=group]{margin:-10px -10px 0 0;padding:10px 10px 0 0}html[data-hookah-ui] [data-composer-card] [class*=_thumbnail]{border:0;border-radius:10px}html[data-hookah-ui] [data-composer-card] [class*=_imageItem]:after{content:"";position:absolute;inset:0;border-radius:10px;box-shadow:inset 0 0 0 1px var(--hui-line-card);pointer-events:none}html[data-hookah-ui] [data-composer-card] [class*=_item]>[class*=_card]{border:1px solid var(--hui-ring);border-radius:10px}html[data-hookah-ui] [data-composer-card] [class*=_item] [class*=_remove]{top:-9px;right:-9px;width:20px;height:20px;background:var(--dsw-specific-input-major);box-shadow:inset 0 0 0 1px var(--hui-ring);color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-composer-card] [class*=_item] [class*=_remove]:before{content:"";position:absolute;inset:-8px}html[data-hookah-ui] [data-composer-card] [class*=_item] [class*=_removeFailed]{color:var(--hui-red)}html[data-hookah-ui] [data-composer-card] [class*=_item] [class*=_remove]:hover{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-menu-material]{border-radius:12px;box-shadow:0 0 0 1px var(--hui-ring),0 8px 24px #0000003d}html[data-hookah-ui] [data-menu-material] :is([role^=menuitem]),html[data-hookah-ui] [data-menu-material] :is([role=option]){border-radius:8px;min-height:min(32px,var(--dsh-menu-row-height, 32px))}html[data-hookah-ui] [data-menu-material] :is([role^=menuitem],[role=option]) svg{opacity:.62}html[data-hookah-ui] [role=tooltip]{border-radius:6px}html[data-hookah-ui] body>[role=alert]{border-radius:12px;box-shadow:0 0 0 1px var(--hui-ring),0 8px 24px #0000003d}html[data-hookah-ui] [role=presentation]>[role=dialog][aria-modal=true]{border-radius:16px;background:var(--hui-dialog);box-shadow:0 0 0 1px var(--hui-ring),0 16px 48px #00000052}@media(min-width:768px){html[data-hookah-ui] [data-shortcut-modal=settings]{--dsw-alias-settings-card-fill: transparent;--dsw-alias-settings-card-stroke: transparent;--dsw-alias-border-l2: var(--dsw-alias-border-l1);--dsw-radius-xl: 12px;grid-template-columns:220px minmax(0,1fr);grid-template-rows:44px minmax(0,1fr);width:960px}html[data-hookah-ui] [data-shortcut-modal=settings]>div:first-child{box-sizing:border-box;padding:12px 20px;border-bottom:.5px solid var(--hui-line-bar);font-size:14px;line-height:20px}html[data-hookah-ui] [data-shortcut-modal=settings]>nav+div{align-items:center;height:44px;padding:8px 10px 8px 0;border-bottom:.5px solid var(--hui-line-bar)}html[data-hookah-ui] [data-shortcut-modal=settings]>nav{padding:12px 10px 52px;background:var(--dsw-specific-sidebar-fill)}html[data-hookah-ui] body[data-ds-dark-theme] [data-shortcut-modal=settings]>nav{background:var(--dsw-alias-bg-base)}html[data-hookah-ui] [data-shortcut-modal=settings]>nav>div{gap:1px}html[data-hookah-ui] [data-shortcut-modal=settings]>nav button{gap:10px;height:32px;padding:0 10px;border-radius:8px}html[data-hookah-ui] [data-shortcut-modal=settings]>div:last-child{padding:18px 28px 28px}html[data-hookah-ui] [data-slot="settings.action"]>[data-plugin$="/dsh-client-ui-settings-general"] button{position:absolute;bottom:12px;left:10px;justify-content:space-between;width:200px;height:32px;padding:0 10px;border:0;border-radius:8px;box-shadow:none;color:var(--dsw-alias-label-secondary);font-size:13px}html[data-hookah-ui] [data-slot="settings.action"]>[data-plugin$="/dsh-client-ui-settings-general"] button:after{content:"";flex:none;width:12px;height:12px;background:currentColor;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 12 12 4M6 4h6v6'/%3E%3C/svg%3E") center / contain no-repeat}}@media(max-width:767px){html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [role=dialog][data-shortcut-modal=settings]{--dsw-alias-settings-card-fill: transparent;--dsw-alias-settings-card-stroke: transparent;--dsw-alias-border-l2: var(--dsw-alias-border-l1);--dsw-radius-xl: 12px;grid-template-rows:44px auto minmax(0,1fr);border-radius:0;box-shadow:none}html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [data-shortcut-modal=settings]>div:first-child{padding:12px 20px;font-size:14px;line-height:20px}html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [data-shortcut-modal=settings]>nav+div{align-items:center;height:44px;padding:8px 10px 8px 0}html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [data-shortcut-modal=settings]>nav>div{padding:4px 10px 10px;border-bottom:.5px solid var(--hui-line-bar)}html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [data-shortcut-modal=settings]>nav button{gap:8px;min-width:0;height:32px;padding:0 10px;border-radius:8px}html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [data-shortcut-modal=settings]>div:last-child{padding:18px 20px 28px}html[data-hookah-ui] [data-slot="settings.action"]>[data-plugin$="/dsh-client-ui-settings-general"] button{height:28px;padding:0 10px;border:0;border-radius:8px;box-shadow:none;color:var(--dsw-alias-label-secondary);font-size:13px}}html[data-hookah-ui] [data-slot="settings.section"] :is(h2),html[data-hookah-ui] [data-slot="settings.section"] :is(h3){font-size:15px;font-weight:500;line-height:22px}html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_intro]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_desc]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=Desc]){color:var(--dsw-alias-label-secondary);font-size:13px;line-height:18px}html[data-hookah-ui] [data-slot="settings.section"] [class*=_sectionHeader]{gap:4px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-general"]>div{gap:36px;padding:0}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-general"]>div>h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-general"]>div>section{gap:4px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-general"]>div>section>div{padding:0;border:0}html[data-hookah-ui] [data-slot="settings.general.group"]>[data-slot-item]>[data-slot]>[data-slot-item]>div,html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_group] [class*=_row]:not([class*=_rowText]){box-sizing:border-box;min-height:52px;padding-block:13px}html[data-hookah-ui] [data-slot="settings.general.group"] :is([class*=_rowText]),html[data-hookah-ui] [data-slot="settings.general.group"] :is([class*=_settingText]){gap:3px}html[data-hookah-ui] [data-slot="settings.general.group"]>[data-slot-item]>[data-slot]>[data-slot-item]>div[class*=_group]{flex-direction:row;align-items:center;justify-content:space-between;padding-block:0}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-models"]{--dsw-alias-bg-module-platform: #f7f7f7;--dsw-alias-border-l4: var(--hui-menu-line)}html[data-hookah-ui] body[data-ds-dark-theme] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-models"]{--dsw-alias-bg-module-platform: #252525}html[data-hookah-ui] [data-slot="settings.section"]>:is([data-plugin$="/dsh-client-ui-settings-models"],[data-plugin$="/dsh-client-ui-agent-preset"])>:is(div),html[data-hookah-ui] [data-slot="settings.section"]>:is([data-plugin$="/dsh-client-ui-settings-models"],[data-plugin$="/dsh-client-ui-agent-preset"])>:is(section){gap:10px;max-width:none}html[data-hookah-ui] [data-slot="settings.section"] [class*=_section]>ul[class*=_rows]{gap:0}html[data-hookah-ui] [data-slot="settings.section"] [class*=_rowCard]:not([class*=_rowCardOpen]){padding:12px 0;border-width:0 0 .5px;border-color:var(--dsw-alias-border-l1);border-radius:0}html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_rowName]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_name]){font-weight:400}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"]>[class*=_section]{gap:0;padding:0;font-size:14px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"]>[class*=_section]>:is([class*=_card]),html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"]>[class*=_section]>:is([class*=_balanceCard]){padding:0 0 14px;border:0;border-radius:0}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"]>[class*=_section]>[class*=_balanceCard]{gap:0;padding:0;border-top:.5px solid var(--dsw-alias-border-l1)}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"]>[class*=_section]>[class*=_actions]{padding-bottom:14px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"] [class*=_row]{min-height:52px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"] [class*=_amount]{font-size:14px;font-weight:400}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-settings-account"] [class*=_status]{font-size:13px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-remote-connection"]>div{gap:32px;max-width:none}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] [class*=_section]{max-width:none}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] section section{gap:12px;padding:0 0 13px;border-width:0 0 .5px;border-color:var(--dsw-alias-border-l1);border-radius:0}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] section section:last-child{padding-bottom:0;border-width:0}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] section section>header:not(:last-child){margin-bottom:-9px}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] [class*=_request]{padding:0;border:0}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] section section h3{font-size:14px;font-weight:400}html[data-hookah-ui] [data-slot^="settings.remoteConnection"]>section>[class*=_caution]{padding:0;border:0;background:none}html[data-hookah-ui] [data-slot^="settings.remoteConnection"]>section>[class*=_caution] [class*=_warning]{color:var(--dsw-alias-label-secondary);line-height:18px}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] [class*=_linkPreview],html[data-hookah-ui] [data-slot^="settings.remoteConnection"] [class*=_cardSurface]{padding:0;border:0}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] ul>li{padding-block:13px}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] ul>li:before{inset-inline:0}html[data-hookah-ui] [data-slot^="settings.remoteConnection"] [class*=_current]{background:var(--hui-icode);color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-slot="settings.section"] button[aria-haspopup=menu]{gap:8px;height:30px;margin-right:-8px;padding:0 8px 0 10px;border-radius:8px;background:transparent}html[data-hookah-ui] [data-slot="settings.section"] button[aria-haspopup=menu] svg{width:12px;height:12px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_cubeRow]{display:flex;gap:2px;padding:2px;border-radius:9px;background:var(--hui-seg)}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_cubeRow]>button{width:30px;height:26px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:0;line-height:0;gap:0}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_cubeRow]>button[aria-pressed=true]{background:var(--hui-seg-on);color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_cubeRow]>button>svg{width:15px;height:15px}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_stepper]{min-width:0;height:30px;background:transparent}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_arrows]{right:calc(100% + 6px)}html[data-hookah-ui] [data-slot="settings.general.group"] [data-slot-item]>div>button:not([role=switch]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_secondaryButton]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_linkButton]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_outline]){height:30px;padding:0 12px;border:1px solid var(--hui-menu-line);border-radius:8px;font-size:13px}html[data-hookah-ui] [data-slot="settings.general.group"] [data-slot-item]>div>button:not([role=switch]){background:transparent}html[data-hookah-ui] [data-slot="settings.section"] [class*=_outline]{box-shadow:none}html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_primary]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_dangerButton]){height:30px;padding:0 12px;border-radius:8px;font-size:13px}html[data-hookah-ui] [data-slot="settings.section"] [class*=_linkButton][class*=_primary]{border-color:transparent}html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_addButton]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_creatorButton]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_addModelButton]){flex:none;align-self:flex-start;min-width:0;height:32px;margin-left:-8px;padding:0 10px 0 8px;border:0;border-radius:8px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-agent-preset"] section>section{gap:0;margin-top:10px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-agent-preset"] h3{color:var(--dsw-alias-label-secondary);font-size:13px;font-weight:400;line-height:18px}html[data-hookah-ui] [data-slot="settings.section"]>[data-plugin$="/dsh-client-ui-agent-preset"] ul{display:block}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id]{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:24px;position:relative;isolation:isolate;padding:13px 0;border-width:0 0 .5px;border-color:var(--dsw-alias-border-l1);border-radius:0;background:none}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id]:last-child{border-width:0}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id]>button{gap:3px;padding:0;border-radius:4px;outline-offset:4px}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id]>div{padding:0;border:0}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id] [data-tip]:after{right:0;left:auto;transform:none}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id] code{display:none}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id] [class*=_cardName]{font-size:14px;font-weight:400}html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_rowCardOpen]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_addCard]),html[data-hookah-ui] [data-slot="settings.section"] :is([class*=_setupCard]){gap:14px;margin-block:12px;border:0;border-radius:12px}html[data-hookah-ui] [data-slot="settings.section"] [class*=_editorFooterSticky]{border-top:0}html[data-hookah-ui] [data-slot="settings.section"] [class*=_input]{border-width:1px;border-radius:8px;background-color:transparent}html[data-hookah-ui] [data-slot="settings.section"] [class*=_field]>[class*=_notice]{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-slot="settings.section"] [class*=_modelList]{--model-row-gap: 0px}html[data-hookah-ui] [data-slot="settings.section"] [class*=_modelEntry]{margin-inline:-8px;padding-inline:8px;border-radius:8px}html[data-hookah-ui] [data-slot="settings.section"] [class*=_modelEntry]:not([data-invalid]){border-width:0 0 .5px;border-color:var(--dsw-alias-border-l1)}html[data-hookah-ui] [data-slot="settings.section"] [class*=_modelGrip]{left:3px}html[data-hookah-ui] :is([data-shortcut-modal=settings],[class*=_guideDialog],.hui-r-tabs) [role=tablist]{--segmented-tabs-inset: 2px;padding:2px;border-radius:9px;background:var(--hui-seg)}html[data-hookah-ui] :is([data-shortcut-modal=settings],[class*=_guideDialog],.hui-r-tabs) [role=tablist]>span[aria-hidden]{border:0;border-radius:7px;background:var(--hui-seg-on)}html[data-hookah-ui] :is([data-slot="settings.section"],.hui-r-tabs) [role=tablist]>span[class*=_indicator]{top:2px;left:2px;width:calc((100% - 4px - 2px * (var(--dsh-segment-count) - 1)) / var(--dsh-segment-count));height:calc(100% - 4px);box-shadow:none}html[data-hookah-ui] :is([data-shortcut-modal=settings],[class*=_guideDialog],.hui-r-tabs) [role=tablist]>button{height:26px;min-height:0;font-size:13px}html[data-hookah-ui] [class*=_guideDialog] [class*=_guideHeader]{padding:0}html[data-hookah-ui] [class*=_guideDialog] [class*=_guideTitleRow],html[data-hookah-ui] [role=dialog][aria-modal=true]:has(>div>div>pre)>div>div:first-child,html[data-hookah-ui] [data-shortcut-modal=shortcuts] header{box-sizing:border-box;display:flex;flex:none;align-items:center;justify-content:space-between;height:44px;padding:0 10px 0 20px;border-bottom:.5px solid var(--hui-line-bar)}html[data-hookah-ui] [class*=_guideDialog] [class*=_guideTitleRow]>h2,html[data-hookah-ui] [role=dialog][aria-modal=true]:has(>div>div>pre)>div>div:first-child>h2,html[data-hookah-ui] [data-shortcut-modal=shortcuts] header>h2{font-size:14px;font-weight:500;line-height:20px}html[data-hookah-ui] [class*=_guideDialog] [class*=_guideIntro]{margin:0;padding:14px 20px;font-size:13px;line-height:18px}html[data-hookah-ui] [class*=_guideDialog] [class*=_guideTabs]{width:260px;margin:0 20px 18px}html[data-hookah-ui] [class*=_guideDialog] [class*=_guidePanel]{padding:0 20px 20px}html[data-hookah-ui] [class*=_guideDialog] [class*=_guidePanel] :is(h3),html[data-hookah-ui] [class*=_guideDialog] [class*=_guidePanel] :is(p){font-size:14px;line-height:22px}html[data-hookah-ui] [role=dialog] [class*=_viewerCode]{margin:-8px -24px 0;padding:16px 20px;border:0;border-radius:0;background:none}html[data-hookah-ui] [data-shortcut-modal=shortcuts] header>button{position:static}html[data-hookah-ui] [data-shortcut-modal=shortcuts] [class*=_searchRow]{padding:10px 12px;border-bottom:.5px solid var(--hui-line-bar)}html[data-hookah-ui] [data-shortcut-modal=shortcuts] [class*=_searchField]{height:28px;padding:0 8px;border:0;background:transparent}html[data-hookah-ui] [data-shortcut-modal=shortcuts] [class*=_list]{padding-inline:12px}html[data-hookah-ui] [data-shortcut-modal=shortcuts] li{min-height:36px;padding-block:5px}html[data-hookah-ui] [data-shortcut-modal=shortcuts] [class*=_unbound]{padding-right:0;background:transparent}@media(hover:hover){html[data-hookah-ui] [data-slot="settings.section"] button[aria-haspopup=menu]:is(:hover,[aria-expanded=true]):not(:disabled),html[data-hookah-ui] [data-slot="settings.general.group"] [data-slot-item]>div>button:not([role=switch]):hover:not(:disabled),html[data-hookah-ui] [data-slot="settings.section"] [class*=_secondaryButton]:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}html[data-hookah-ui] [data-slot="settings.section"] li[data-agent-preset-id]:hover:not([class*=_cardActive]):before{content:"";position:absolute;inset:0 -10px;z-index:-1;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover)}html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_cubeRow]>button:hover{color:var(--dsw-alias-label-primary)}}html[data-hookah-ui] [role=switch]{--dsw-alias-brand-primary: #2a7bdc;--dsw-alias-label-primary-foreground: #ffffff}html[data-hookah-ui] body[data-ds-dark-theme] [role=switch]{--dsw-alias-switch-thumb: #d8d8d8}html[data-hookah-ui] [class*=_sidebarCol]{border-right-color:var(--hui-edge)}html[data-hookah-ui] [data-model-id] [data-tone]{display:none}html[data-hookah-ui] [class*=_statusTag]{font-size:11px}html[data-hookah-ui] [class*=_statusTag]:not([data-tone=danger],[data-tone=warning]){border-color:transparent;background:var(--hui-icode);color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-slot="conversation.view"]>[data-plugin$="/dsh-client-ui-trajectory"]{--dsw-alias-bg-layer-1: var(--dsw-alias-bg-base);--dsw-alias-bg-layer-2: var(--dsw-alias-bg-base);--dsw-specific-sidebar-fill: var(--dsw-alias-bg-base)}html[data-hookah-ui] body[data-ds-dark-theme] :is([class^=lc-]),html[data-hookah-ui] body[data-ds-dark-theme] :is([class*=" lc-"]){--color-indigo-500: #4e61d2;--color-amber-500: #b17000;--color-green-500: #43b966;--color-purple-500: #9d4bb5;--color-orange-500: #d75a07;--color-blue-500: #1174b4;--color-teal-500: #15b898;--color-pink-500: #be3c7a;--color-violet-500: #aa83fd;--color-red-500: var(--dsw-alias-state-error-primary);--hui-heat: var(--dsw-alias-brand-primary)}html[data-hookah-ui] body:not([data-ds-dark-theme]) :is([class^=lc-]),html[data-hookah-ui] body:not([data-ds-dark-theme]) :is([class*=" lc-"]){--color-indigo-500: #586dd4;--color-amber-500: #cd8301;--color-green-500: #0d7435;--color-purple-500: #782f8d;--color-orange-500: #c05008;--color-blue-500: #005ba9;--color-teal-500: #0ba694;--color-pink-500: #a7336b;--color-violet-500: #9f7deb;--color-red-500: var(--dsw-alias-state-error-primary);--hui-heat: var(--dsw-alias-brand-primary)}html[data-hookah-ui] body{--lc-shadow-card: none;--lc-shadow-tile: none;--lc-shadow-hover: none;--lc-control-track: var(--dsw-alias-bg-layer-2)}html[data-hookah-ui] .lc-heat-cell{border-radius:5px}html[data-hookah-ui] .lc-heat-0{background:color-mix(in srgb,var(--dsw-alias-label-secondary) 12%,transparent)}html[data-hookah-ui] .lc-heat-1{background:color-mix(in srgb,var(--hui-heat) 30%,transparent)}html[data-hookah-ui] .lc-heat-2{background:color-mix(in srgb,var(--hui-heat) 52%,transparent)}html[data-hookah-ui] .lc-heat-3{background:color-mix(in srgb,var(--hui-heat) 76%,transparent)}html[data-hookah-ui] .lc-heat-4{background:var(--hui-heat)}html[data-hookah-ui] :is(.lc-gran),html[data-hookah-ui] :is(.lc-kinds){border:0;border-radius:8px;padding:2px;background:var(--dsw-alias-bg-layer-2)}html[data-hookah-ui] .lc-gran-btn{border-radius:6px}html[data-hookah-ui] :is(.lc-gran-on):not(._._._),html[data-hookah-ui] :is(.lc-gran-on:hover):not(._._),html[data-hookah-ui] :is(.lc-kinds .lc-kind-all.lc-gran-on):not(._),html[data-hookah-ui] :is(.lc-kinds .lc-kind-all.lc-gran-on:hover),html[data-hookah-ui] body:not([data-ds-dark-theme]) :is(.lc-ov-chip-on):not(._),html[data-hookah-ui] body:not([data-ds-dark-theme]) :is(.lc-ov-chip-on:hover){background:color-mix(in srgb,var(--dsw-alias-label-primary) 13%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .lc-grid{border-top:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 70%,transparent)}html[data-hookah-ui] :is(.lc-axis),html[data-hookah-ui] :is(.lc-ov-usage-tick),html[data-hookah-ui] :is(.lc-tstrip-axis){color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .lc-ov-usage-bar{border-radius:3px 3px 0 0;max-width:8px}html[data-hookah-ui] .lc-ov-usage-tokens{background:var(--color-blue-500)}html[data-hookah-ui] .lc-ov-usage-cost{background:var(--color-teal-500)}html[data-hookah-ui] .lc-ov-usage-swatch{border-radius:2px}html[data-hookah-ui] .lc-donut-seg{stroke-width:3}html[data-hookah-ui] :is(.lc-sl-dot),html[data-hookah-ui] :is(.lc-ov-tally-dot){border-radius:50%}html[data-hookah-ui] .lc-card{border-radius:12px;padding:16px 18px;box-shadow:none}html[data-hookah-ui] .lc-card-title{font-size:14px;font-weight:500;margin-bottom:12px}html[data-hookah-ui] .lc-stat{background:transparent;border:1px solid var(--hui-line-card);border-radius:10px;padding:10px 12px;gap:2px;box-shadow:none}html[data-hookah-ui] .lc-stat-label{font-size:12px;font-weight:500}html[data-hookah-ui] .lc-stat-sub{font-size:12px}html[data-hookah-ui] .lc-stat-value{text-align:left}html[data-hookah-ui] .lc-core-kv{border-radius:10px}html[data-hookah-ui] .lc-duration{opacity:.6}html[data-hookah-ui] .lc-ov-pagecontent{padding:0 32px 32px}html[data-hookah-ui] :is(.lc-ov-page .lc-card),html[data-hookah-ui] :is(.lc-ov-kpi):not(._),html[data-hookah-ui] :is(.lc-root .lc-card),html[data-hookah-ui] :is(.lc-root .lc-stat),html[data-hookah-ui] :is(.lc-root .lc-core-kv){background:transparent;border-color:transparent;box-shadow:none;padding-left:0;padding-right:0}html[data-hookah-ui] [data-slot="conversation.view"] .lc-root{padding:24px 32px 32px}html[data-hookah-ui] [data-slot="conversation.view"] .lc-root .lc-cols{gap:32px;margin-bottom:32px}html[data-hookah-ui] [data-slot="conversation.view"] .lc-root .lc-card{padding-top:16px;padding-bottom:16px}html[data-hookah-ui] .lc-pulse{gap:32px}html[data-hookah-ui] :is(.lc-ov-page,.lc-root) .lc-card-title{padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--dsw-alias-border-l1)}html[data-hookah-ui] :is(.lc-ov-first),html[data-hookah-ui] :is(.lc-ov-stats),html[data-hookah-ui] :is(.lc-ov-body){gap:32px}html[data-hookah-ui] :is(.lc-ov-first),html[data-hookah-ui] :is(.lc-ov-stats){margin-bottom:32px}html[data-hookah-ui] .lc-ov-kpis{gap:16px}html[data-hookah-ui] .lc-ov-kpi{align-items:flex-start;justify-content:flex-start;gap:6px;padding-top:14px;padding-bottom:14px}html[data-hookah-ui] .lc-ov-kpi .lc-stat-label{font-size:13px;line-height:18px;font-weight:400;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .lc-ov-kpi .lc-stat-value{font-size:26px;line-height:32px;font-weight:500;letter-spacing:-.01em;font-variant-numeric:tabular-nums}html[data-hookah-ui] .lc-ov-kpi .lc-stat-sub{margin-top:auto;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary);white-space:normal}html[data-hookah-ui] .lc-col-donut .lc-donut-row{gap:32px;align-items:center}html[data-hookah-ui] .lc-col-donut .lc-donut{width:176px!important;height:176px!important}html[data-hookah-ui] .lc-col-donut .lc-donut-center b{font-size:20px!important}html[data-hookah-ui] .lc-col-donut .lc-donut-center span{font-size:12px!important}html[data-hookah-ui] .lc-donut svg{width:100%;height:100%}html[data-hookah-ui] .lc-donut-center b{font-weight:500;font-variant-numeric:tabular-nums}html[data-hookah-ui] .lc-donut-center span{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .lc-sl{grid-template-columns:minmax(0,1fr);gap:0;max-width:460px}html[data-hookah-ui] .lc-sl-row{display:grid;grid-template-columns:8px minmax(0,1fr) auto 48px;align-items:center;column-gap:10px;margin:0 -8px;padding:0 8px;min-height:28px;font-size:13px;border-radius:6px}html[data-hookah-ui] .lc-sl-main{display:contents}html[data-hookah-ui] .lc-sl-label{font-weight:400;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .lc-sl-sub{order:2;margin:0;font-size:12px;color:var(--dsw-alias-label-tertiary);text-align:right}html[data-hookah-ui] .lc-sl-pct{order:3;font-weight:500;color:var(--dsw-alias-label-secondary);min-width:0}html[data-hookah-ui] .lc-ov-grid{gap:16px}html[data-hookah-ui] .lc-ov-session{min-height:0;border-radius:12px;border-color:transparent;padding:14px 16px;gap:10px;background:var(--dsw-alias-bg-layer-1);box-shadow:none}html[data-hookah-ui] .lc-ov-session:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:transparent}html[data-hookah-ui] .lc-ov-session.lc-ov-session-current{border-color:color-mix(in srgb,var(--color-blue-500) 65%,transparent)}html[data-hookah-ui] .lc-ov-session-head{align-items:baseline;gap:12px}html[data-hookah-ui] .lc-ov-session-title{font-size:14px;line-height:20px;font-weight:500}html[data-hookah-ui] .lc-ov-session-times{flex-direction:row}html[data-hookah-ui] .lc-ov-session-time{font-size:12px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] :is(.lc-ov-session-created),html[data-hookah-ui] :is(.lc-ov-session-preview){display:none}html[data-hookah-ui] .lc-ov-session-crumb{margin-top:-6px;font-size:12px}html[data-hookah-ui] .lc-ov-crumb-project{font-family:inherit;font-size:12px;line-height:16px;padding:0;background:none;border-radius:0;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .lc-ov-session-body{margin-top:auto;gap:20px}html[data-hookah-ui] .lc-ov-session-body .lc-donut{width:84px!important;height:84px!important}html[data-hookah-ui] .lc-ov-session-body .lc-donut-center b{font-size:13px!important}html[data-hookah-ui] .lc-ov-session-body .lc-donut-center span{font-size:10px!important}html[data-hookah-ui] .lc-ov-mini-stats{gap:5px}html[data-hookah-ui] .lc-ov-mini-stat{font-size:12px}html[data-hookah-ui] .lc-ov-mini-label{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .lc-ov-mini-value{font-weight:400;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .lc-ov-page{--lc-list-stripe: transparent }html[data-hookah-ui] .lc-ov-tally{border-radius:6px}html[data-hookah-ui] .lc-ov-tally-bar{background:var(--dsw-alias-label-tertiary)!important;opacity:.35}html[data-hookah-ui] .lc-ov-tally-name{font-size:12px;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .lc-ov-tile-body{scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--dsw-alias-label-tertiary) 45%,transparent) transparent}@property --hui-fade-top{syntax: "<length>"; inherits: false; initial-value: 0px}@property --hui-fade-end{syntax: "<length>"; inherits: false; initial-value: 0px}@keyframes hookah-ui-scroll-fade{0%{--hui-fade-top: 0px;--hui-fade-end: 32px }10%,90%{--hui-fade-top: 24px;--hui-fade-end: 32px }to{--hui-fade-top: 24px;--hui-fade-end: 0px }}@supports (animation-timeline: scroll()){html[data-hookah-ui] :is(.lc-ov-tile-body),html[data-hookah-ui] :is([data-hui-usage-turn-list]){mask-image:linear-gradient(to bottom,transparent,#000 var(--hui-fade-top),#000 calc(100% - var(--hui-fade-end)),transparent);animation:hookah-ui-scroll-fade linear both;animation-timeline:scroll(self)}}html[data-hookah-ui] body :where(.lc-card-title),html[data-hookah-ui] body :where(.lc-stat-label),html[data-hookah-ui] body :where(.lc-stat-value),html[data-hookah-ui] body :where(.lc-stat-q),html[data-hookah-ui] body :where(.lc-stat-tip-head),html[data-hookah-ui] body :where(.lc-sl-label),html[data-hookah-ui] body :where(.lc-sl-pct),html[data-hookah-ui] body :where(.lc-pi-label),html[data-hookah-ui] body :where(.lc-pi-value),html[data-hookah-ui] body :where(.lc-ledger-label),html[data-hookah-ui] body :where(.lc-ledger-total),html[data-hookah-ui] body :where(.lc-ledger-chip b),html[data-hookah-ui] body :where(.lc-ledger-chip-label),html[data-hookah-ui] body :where(.lc-core-kv b),html[data-hookah-ui] body :where(.lc-core-kv-events-list),html[data-hookah-ui] body :where(.lc-ledger-team-count),html[data-hookah-ui] body :where(.lc-strip-pair b),html[data-hookah-ui] body :where(.lc-settings-group-title),html[data-hookah-ui] body :where(.lc-bar-tip-head),html[data-hookah-ui] body :where(.lc-bar-tip-delta-head .lc-bar-tip-fig),html[data-hookah-ui] body :where(.lc-bar-tip-stat-fig),html[data-hookah-ui] body :where(.lc-bar-tip-brief-tag),html[data-hookah-ui] body :where(.lc-chip-label),html[data-hookah-ui] body :where(.lc-chip-on),html[data-hookah-ui] body :where(.lc-timeline-flag-label),html[data-hookah-ui] body :where(.lc-turn),html[data-hookah-ui] body :where(.lc-ms-count),html[data-hookah-ui] body :where(.lc-detail-metric),html[data-hookah-ui] body :where(.lc-kind),html[data-hookah-ui] body :where(.lc-event-tokens),html[data-hookah-ui] body :where(.lc-fa-n),html[data-hookah-ui] body :where(.lc-fa-lang),html[data-hookah-ui] body :where(.lc-fa-badge),html[data-hookah-ui] body :where(.lc-fa-delta),html[data-hookah-ui] body :where(.lc-fa-read),html[data-hookah-ui] body :where(.lc-cmd-rail-h),html[data-hookah-ui] body :where(.lc-cmd-kpi b),html[data-hookah-ui] body :where(.lc-cmd-attn-k),html[data-hookah-ui] body :where(.lc-cmd-attn-n),html[data-hookah-ui] body :where(.lc-cmd-tool),html[data-hookah-ui] body :where(.lc-cmd-dur-3),html[data-hookah-ui] body :where(.lc-modal-title),html[data-hookah-ui] body :where(.lc-gate-version-value),html[data-hookah-ui] body :where(.lc-map-cat-label),html[data-hookah-ui] body :where(.lc-br-cat-label),html[data-hookah-ui] body :where(.lc-br-delta),html[data-hookah-ui] body :where(.lc-br-tdelta),html[data-hookah-ui] body :where(.lc-ts-card-head),html[data-hookah-ui] body :where(.lc-ts-call-state),html[data-hookah-ui] body :where(.lc-ts-param-name),html[data-hookah-ui] body :where(.lc-ts-param-req),html[data-hookah-ui] body :where(.lc-ts-desc-md div h1),html[data-hookah-ui] body :where(.lc-ts-desc-md div h2),html[data-hookah-ui] body :where(.lc-ts-desc-md div h3),html[data-hookah-ui] body :where(.lc-ts-desc-md div h4),html[data-hookah-ui] body :where(.lc-ts-desc-md div h5),html[data-hookah-ui] body :where(.lc-ts-desc-md div h6),html[data-hookah-ui] body :where(.lc-att-ext),html[data-hookah-ui] body :where(.lc-agent-pct),html[data-hookah-ui] body :where(.lc-inspector-caption),html[data-hookah-ui] body :where(.lc-comms-avatar),html[data-hookah-ui] body :where(.lc-pulse-work-id),html[data-hookah-ui] body :where(.lc-pulse-work-kind-badge),html[data-hookah-ui] body :where(.lc-bal-option-head),html[data-hookah-ui] body :where(.lc-ov-balance-value),html[data-hookah-ui] body :where(.lc-ov-update-version),html[data-hookah-ui] body :where(.lc-skilld-name),html[data-hookah-ui] body :where(.lc-ov-list-title),html[data-hookah-ui] body :where(.lc-ov-session-title),html[data-hookah-ui] body :where(.lc-ov-mini-value),html[data-hookah-ui] body :where(.lc-psec-figure b),html[data-hookah-ui] body :where(.lc-psec-stat-tip-head),html[data-hookah-ui] body :where(.lc-psec-stat-tip-head b),html[data-hookah-ui] body :where(.lc-psec-rank-meta>b),html[data-hookah-ui] body :where(.lc-psec-stat b),html[data-hookah-ui] body :where(.lc-dp-today),html[data-hookah-ui] body :where(.lc-recom-fallback),html[data-hookah-ui] body :where(.lc-recom-brand),html[data-hookah-ui] body :where(.lc-recom-promo),html[data-hookah-ui] body :where(.lc-agent-label),html[data-hookah-ui] body :where(.lc-comms-party-name),html[data-hookah-ui] body :where(.lc-comms-outcome),html[data-hookah-ui] body :where(.lc-comms-detail-caption),html[data-hookah-ui] body :where(.lc-comms-person-direction),html[data-hookah-ui] body :where(.lc-pulse-eyebrow),html[data-hookah-ui] body :where(.lc-pulse-stat dd),html[data-hookah-ui] body :where(.lc-pulse-task-lane-label),html[data-hookah-ui] body :where(.lc-pulse-task-chip),html[data-hookah-ui] body :where(.lc-pulse-lane-name),html[data-hookah-ui] body :where(.lc-pulse-lane-linked),html[data-hookah-ui] body :where(.lc-pulse-event-dot),html[data-hookah-ui] body :where(.lc-pulse-delegation-label),html[data-hookah-ui] body :where(.lc-pulse-work-group-owner),html[data-hookah-ui] body :where(.lc-pulse-work-group-name),html[data-hookah-ui] body :where(.lc-pulse-work-owner>span:not(.lc-comms-avatar)),html[data-hookah-ui] body :where(.lc-pulse-work-owner-name),html[data-hookah-ui] body :where(.lc-pulse-work-subject),html[data-hookah-ui] body :where(.lc-pulse-work-kind){font-weight:500}html[data-hookah-ui] :is(.lc-ov-page,.lc-root) :is(b),html[data-hookah-ui] :is(.lc-ov-page,.lc-root) :is(strong){font-weight:500}html[data-hookah-ui] .lc-psec-pct{font-weight:500!important}html[data-hookah-ui] .lc-psec-rank-meta>b,html[data-hookah-ui] :is(.lc-psec-steps),html[data-hookah-ui] :is(.lc-psec-steps-label),html[data-hookah-ui] :is(.lc-psec-foot),html[data-hookah-ui] :is(.lc-psec-rank-name),html[data-hookah-ui] :is(.lc-psec-agent-state),html[data-hookah-ui] :is(.lc-psec-stat-tip-summary),html[data-hookah-ui] :is(.lc-psec-stat-tip-foot){font-size:12px}html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-head),html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-note),html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-rows),html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-stat-sub),html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-brief-line),html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-brief-tag),html[data-hookah-ui] .lc-psec-tip :is(.lc-bar-tip-brief-more){font-size:12px}html[data-hookah-ui] .lc-psec-foot{padding-left:0}html[data-hookah-ui] .lc-bar-tip-delta-head .lc-bar-tip-fig,html[data-hookah-ui] .lc-ts-desc-md div h1,html[data-hookah-ui] .lc-ts-desc-md div h2,html[data-hookah-ui] .lc-ts-desc-md div h3,html[data-hookah-ui] .lc-ts-desc-md div h4,html[data-hookah-ui] .lc-ts-desc-md div h5,html[data-hookah-ui] .lc-ts-desc-md div h6{font-weight:500}html[data-hookah-ui] .lc-comms-party-to:before{font-weight:500}html[data-hookah-ui] :is(.lc-card-sub),html[data-hookah-ui] :is(.lc-card-rate){color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] :is(.lc-ov-tally-count),html[data-hookah-ui] :is(.lc-ov-tally-note){color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .lc-ov-tally-more{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .lc-pulse-header{background:transparent;border-color:transparent;border-bottom-color:var(--dsw-alias-border-l1);box-shadow:none;border-radius:0;padding-top:0;padding-left:0;padding-right:0}html[data-hookah-ui] .lc-pulse-header:after{display:none}html[data-hookah-ui] .lc-pulse-eyebrow{color:var(--dsw-alias-label-secondary);letter-spacing:.08em;font-weight:500}html[data-hookah-ui] .lc-pulse-stat{border-color:transparent;background:transparent;padding-left:0;padding-right:0}html[data-hookah-ui] .lc-col-graph .lc-agent-card{--lc-fleet-tint: linear-gradient(transparent, transparent);border-radius:10px;--hui-agent-edge: color-mix(in oklch, var(--lc-member-hue, var(--dsw-alias-border-l2)) 70%, var(--dsw-alias-bg-layer-2));background:var(--dsw-alias-bg-layer-1);border-color:transparent;border-top-color:var(--hui-agent-edge)}html[data-hookah-ui] .lc-col-graph .lc-agent-card.lc-agent-self{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,var(--dsw-alias-border-l2));border-top-color:var(--hui-agent-edge)}html[data-hookah-ui] .lc-col-graph .lc-agent-card:is(.lc-agent-pinned,.lc-member-pinned){background:var(--lc-fleet-tile-selected);border-color:var(--lc-fleet-selected-border);border-top-color:var(--hui-agent-edge)}html[data-hookah-ui] .lc-col-graph :is(.lc-agent-card:focus-visible),html[data-hookah-ui] .lc-col-graph :is(.lc-agent-card.lc-agent-hover){background:var(--dsw-alias-interactive-bg-hover)}html[data-hookah-ui] .lc-col-graph .lc-agent-card:hover{transform:none;background:var(--dsw-alias-interactive-bg-hover)}html[data-hookah-ui] .lc-pulse-work-item{background:var(--dsw-alias-bg-layer-1);border:1px solid transparent;border-radius:10px;transform:none;box-shadow:none}html[data-hookah-ui] .lc-pulse-work-item:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:transparent;transform:none;box-shadow:none}html[data-hookah-ui] .lc-pulse-work-item.lc-pulse-work-focused{border-color:var(--dsw-alias-border-l4);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-business-primary) 24%,transparent)}html[data-hookah-ui] .lc-br-cat-row{--lc-cat-tint: linear-gradient(transparent, transparent) }html[data-hookah-ui] .lc-br-cat{background:var(--dsw-alias-bg-layer-1);border-color:transparent}html[data-hookah-ui] .lc-pulse-task-filter{--lc-task-hue: var(--dsw-alias-label-tertiary) }html[data-hookah-ui] :is(.lc-agents-links),html[data-hookah-ui] :is(.lc-pulse-arrows),html[data-hookah-ui] :is(.lc-pulse-lane-tracks),html[data-hookah-ui] :is(.lc-comms-avatar),html[data-hookah-ui] :is(.lc-pulse-event-dot){filter:saturate(.7)}html[data-hookah-ui] [data-forge-change]{background:transparent;--forge-card-surface: var(--dsw-alias-bg-layer-1) }html[data-hookah-ui] [data-forge-change]+[data-forge-change]{border-top:1px solid var(--dsw-alias-border-l1);border-radius:0}html[data-hookah-ui] [data-forge-change] [class*=_tinted][data-tone=open]{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-forge-change] [class*=_rowValue]:is([data-tone=error],[data-tone=success]){color:var(--dsw-alias-label-primary)}html[data-hookah-ui] [data-forge-change] :is([class$=_action]):not(._),html[data-hookah-ui] [data-forge-change] :is([class*=_issue]:not([data-state=closed])){color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-forge-change] [class$=_action]{text-decoration:underline;text-decoration-color:var(--dsw-alias-border-l2);text-underline-offset:3px}html[data-hookah-ui] [class*=_previewBadge]{display:none}html[data-hookah-ui] [data-hookah-ui-hero]{display:contents}html[data-hookah-ui] canvas[data-hookah-ui-hero-art]{--hui-code-ink: var(--dsw-alias-label-primary);position:absolute;inset:0;z-index:-1;width:100%;height:100%;display:block;pointer-events:none;opacity:.18;color:var(--dsw-alias-label-secondary);filter:grayscale(1);font-family:var(--ds-font-family-code)}@keyframes hookah-ui-sheet{0%{translate:0 100%;box-shadow:0 0 0 100vmax transparent}}@keyframes hookah-ui-sheet-out{to{translate:0 100%;box-shadow:0 0 0 100vmax transparent}}@media(width<480px){html[data-hookah-ui] :is([data-menu-material]:not([data-composer-overlay] *)),html[data-hookah-ui] :is([data-hui-sheet]):not(._){--dsh-menu-row-height: 48px;position:fixed!important;inset:auto 0 var(--hui-keyboard, 0px) 0!important;z-index:1100;box-sizing:border-box;position-area:none;position-try-fallbacks:none;align-self:auto;justify-self:auto;width:auto!important;min-width:0!important;max-width:none!important;height:auto;max-height:min(75dvh,calc(100dvh - var(--hui-keyboard, 0px) - 56px))!important;margin:0;padding:0 var(--hui-sheet-side, 8px) calc(12px + env(safe-area-inset-bottom,0px));border-radius:20px 20px 0 0;background:var(--dsw-menu-surface-fill, var(--dsw-specific-menu));box-shadow:0 -1px 0 0 var(--hui-ring),0 0 0 100vmax var(--dsw-alias-bg-mask-1);animation:hookah-ui-sheet .2s ease-out}html[data-hookah-ui] [data-hui-sheet]:not([data-menu-material]){z-index:990}html[data-hookah-ui] :is([data-menu-material]:not([data-composer-overlay] *)):before,html[data-hookah-ui] :is([data-hui-sheet]):not(._):before{content:"";position:sticky;top:0;z-index:1;display:block;flex:none;align-self:stretch;height:28px;margin:0 0 -4px;background:var(--hui-ring);mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='4'%3E%3Crect width='36' height='4' rx='2'/%3E%3C/svg%3E") center 8px no-repeat;touch-action:none}html[data-hookah-ui] :is([data-menu-material]:not([data-composer-overlay] *)):after,html[data-hookah-ui] :is([data-hui-sheet]):not(._):after{content:"";position:fixed;inset:0;z-index:-1}html[data-hookah-ui] [data-menu-material]:not([data-composer-overlay] *) :is([role^=menuitem]),html[data-hookah-ui] [data-menu-material]:not([data-composer-overlay] *) :is([role=option]){min-height:48px;padding:6px 12px;gap:14px;font-size:15px;line-height:22px}html[data-hookah-ui] [data-menu-material]:not([data-composer-overlay] *) [role^=menuitem] [class*=_itemIcon],html[data-hookah-ui] [data-menu-material]:not([data-composer-overlay] *) [role^=menuitem] [class*=_itemIcon] svg{width:18px;height:18px}}@media(width<480px){html[data-hookah-ui] [data-hui-sheet][data-session-panel]{z-index:90}html[data-hookah-ui] [data-hui-sheet][data-session-panel-motion=exit]{animation:hookah-ui-sheet-out .16s ease-in forwards}html[data-hookah-ui] [data-menu-material] [class*=_heading]{padding-inline:12px;font-size:12px}html[data-hookah-ui] [data-composer-overlay] [data-menu-material] :is([role^=menuitem]),html[data-hookah-ui] [data-composer-overlay] [data-menu-material] :is([role=option]){min-height:44px}@supports (animation-timeline: scroll()){html[data-hookah-ui] [data-menu-material]:not([data-composer-overlay] *)>[role=presentation]{mask-image:linear-gradient(to bottom,transparent,#000 var(--hui-fade-top),#000 calc(100% - var(--hui-fade-end)),transparent);animation:hookah-ui-scroll-fade linear both;animation-timeline:scroll(self)}}}@media(width<480px)and (prefers-reduced-motion:reduce){html[data-hookah-ui] :is([data-menu-material]:not([data-composer-overlay] *)),html[data-hookah-ui] :is([data-hui-sheet]):not(._){animation-duration:1ms}}@media(width<480px){html[data-hookah-ui] [data-sidebar-drawer] [class*=_sidebarCol],html[data-hookah-ui] [data-sidebar-drawer] [data-slot=sidebar] [data-shortcut-modal=sidebar]{width:min(324px,calc(100vw - 48px))!important}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav>:is(div,span)>button:first-child,html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-window-drag]+div button[class*=_newSession]{height:44px;font-size:15px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] nav [class*=_panelUnpin]{top:0;width:44px;height:44px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]{padding-block:9px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=title]{font-size:15px;line-height:22px}html[data-hookah-ui][data-hui-side] [data-slot=sidebar] [data-hui-row=session]>[data-hui-part=meta]{font-size:13px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]{--hui-step-pad: 9px 12px;--hui-step-line: var(--hui-line-card)}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content]>[data-chat-flow-key]:first-child{--hui-step-line: transparent}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child{height:auto;max-height:none;overflow:visible}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child,html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]{position:relative;box-sizing:border-box;height:38px;padding-top:18px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child,html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child{flex:1 1 100%;width:100%}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>span:first-child,html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>span:first-child{position:absolute;top:0;left:0;width:auto;min-width:0;padding-right:0;line-height:18px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child:after{position:absolute;top:3px;right:0;margin:0}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>:is(span):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>:is(button):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>:is(a):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>:is(span):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>:is(button):nth-child(n+3),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>:is(a):nth-child(n+3){font-size:14px;line-height:20px}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child>span:first-child>[data-context-summary],html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-row]>span:last-child [aria-hidden=true] [class*=_highlight]>[data-context-summary]{margin-left:0}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header]+* *)+:is(div),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header]+* *)+:is(pre),html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-disclosure-header]:not([data-disclosure-header]+* *)+:is(section){margin-left:0}html[data-hookah-ui] [data-step-process]:not([data-group-expanded-mode]) [data-step-process-content] [data-hui-cut] [class*=_thinkBody]{margin-top:-24px;margin-right:0;font-size:14px}html[data-hookah-ui] [data-slot=sidebar] :is([data-window-drag],[data-sidebar-workspace-header],[data-hui-part=menu]) button,html[data-hookah-ui] [data-shortcut-modal=settings]>nav button,html[data-hookah-ui] [data-shortcut-modal=settings]>nav+div button,html[data-hookah-ui] [data-turn-process],html[data-hookah-ui] button[data-process-activity]{position:relative}html[data-hookah-ui] [data-slot=sidebar] :is([data-window-drag],[data-sidebar-workspace-header]) button:after,html[data-hookah-ui] [data-shortcut-modal=settings]>nav+div button:after{content:"";position:absolute;inset:-8px -2px}html[data-hookah-ui] [data-slot=sidebar] [data-hui-part=menu] button:after,html[data-hookah-ui] [data-turn-process]:after,html[data-hookah-ui] button[data-process-activity]:after{content:"";position:absolute;inset:-10px}html[data-hookah-ui] [data-shortcut-modal=settings]>nav button:after{content:"";position:absolute;inset:-4px 0}html[data-hookah-ui]:not([data-windows-titlebar],[data-platform=darwin]) [data-shortcut-modal=settings]>nav button{height:36px}html[data-hookah-ui] [data-shortcut-modal=settings]>nav button>span[aria-hidden=true]{display:none}html[data-hookah-ui] [data-slot="settings.general.group"]>[data-slot-item]>[data-slot]>[data-slot-item]>div,html[data-hookah-ui] [data-slot="settings.general.group"] [class*=_group] [class*=_row]:not([class*=_rowText]){min-height:60px}}
`;

// src/client/replies/reply.css
var reply_default = 'html[data-hookah-ui] [data-hui-reply]{--hui-series-2: #c05008;--hui-series-3: #0ba694;container-type:inline-size;border-radius:14px;box-shadow:inset 0 0 0 1px var(--hui-line-card);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}html[data-hookah-ui] body[data-ds-dark-theme] [data-hui-reply]{--hui-series-2: #d75a07;--hui-series-3: #15b898 }html[data-hookah-ui] [data-hui-reply]>section{padding:16px 18px}html[data-hookah-ui] [data-hui-reply]>section+section{border-top:1px solid var(--hui-line-card)}html[data-hookah-ui] [data-hui-reply] h4{margin:0 0 10px;font-size:13px;line-height:18px;font-weight:400}html[data-hookah-ui] [data-hui-reply] strong{font-weight:500}html[data-hookah-ui] [data-hui-reply] p{margin:0}html[data-hookah-ui] [data-hui-reply] i{visibility:hidden;font-style:normal}html[data-hookah-ui] [data-hui-reply] pre{margin:0;font:12px/18px var(--dsh-font-family-code, ui-monospace, monospace);white-space:pre-wrap;overflow-wrap:anywhere}html[data-hookah-ui] .hui-r-text{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] [data-hui-reply] [data-tone=ok]{--hui-tone: var(--dsw-alias-state-success-primary) }html[data-hookah-ui] [data-hui-reply] [data-tone=warn]{--hui-tone: var(--hui-amber) }html[data-hookah-ui] [data-hui-reply] [data-tone=bad]{--hui-tone: var(--hui-red) }html[data-hookah-ui] [data-hui-reply] [data-tone=run]{--hui-tone: var(--dsw-alias-brand-primary) }html[data-hookah-ui] .hui-r-tone{display:inline-flex;align-items:baseline;gap:8px}html[data-hookah-ui] .hui-r-tone:before{content:"";flex:none;width:7px;height:7px;border-radius:50%;corner-shape:round;background:var(--hui-tone, var(--dsw-alias-label-tertiary));transform:translateY(-1px)}html[data-hookah-ui] .hui-r-numbers{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:16px 28px}html[data-hookah-ui] .hui-r-numbers>div{min-width:0}html[data-hookah-ui] .hui-r-numbers>div>span{display:block;font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-numbers>div>div{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:8px;margin-top:4px;font-size:12px}html[data-hookah-ui] .hui-r-numbers>div>div>span:first-child{font-size:22px;line-height:28px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}html[data-hookah-ui] .hui-r-numbers>div>div>span+span{color:var(--hui-tone, var(--dsw-alias-label-secondary));white-space:nowrap}html[data-hookah-ui] [data-hui-reply] [data-series="0"]{--hui-series: var(--hui-blue) }html[data-hookah-ui] [data-hui-reply] [data-series="1"]{--hui-series: var(--dsw-alias-label-tertiary) }html[data-hookah-ui] [data-hui-reply] [data-series="2"]{--hui-series: var(--hui-series-2) }html[data-hookah-ui] [data-hui-reply] [data-series="3"]{--hui-series: var(--hui-series-3) }html[data-hookah-ui] .hui-r-legend{display:flex;flex-wrap:wrap;gap:2px 16px;margin-bottom:10px;font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-legend>span{display:inline-flex;align-items:center;gap:6px}html[data-hookah-ui] .hui-r-legend>span:before{content:"";width:10px;height:2px;border-radius:1px;background:var(--hui-series)}html[data-hookah-ui] .hui-r-legend[data-dashed]>span[data-series="1"]:before{background:linear-gradient(90deg,var(--hui-series) 4px,transparent 4px 6px,var(--hui-series) 6px)}html[data-hookah-ui] .hui-r-line{display:grid;grid-template:"scale plot ends" 118px "none below nil" 16px / auto minmax(0,1fr) auto;row-gap:10px;padding-top:8px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .hui-r-scale{grid-area:scale;position:relative;padding-right:10px;font-variant-numeric:tabular-nums}html[data-hookah-ui] .hui-r-ends{grid-area:ends;position:relative;padding-left:10px;font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap}html[data-hookah-ui] .hui-r-ends>i{display:block;max-width:110px;overflow:hidden}html[data-hookah-ui] .hui-r-ends>span{left:10px;right:0;overflow:hidden;text-overflow:ellipsis}html[data-hookah-ui] .hui-r-scale>span{position:absolute;transform:translateY(-50%)}html[data-hookah-ui] .hui-r-ends>span{position:absolute;transform:translateY(-50%)}html[data-hookah-ui] .hui-r-ends>span:first-child{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .hui-r-plot{grid-area:plot;position:relative;outline:none;touch-action:pan-y}html[data-hookah-ui] .hui-r-plot:focus-visible{border-radius:4px;box-shadow:0 0 0 2px var(--hui-ring)}html[data-hookah-ui] .hui-r-plot>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}html[data-hookah-ui] .hui-r-plot path{fill:none;stroke:var(--hui-series);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}html[data-hookah-ui] .hui-r-plot path[data-series="1"]{stroke-width:1.5;stroke-dasharray:4 4;stroke-linecap:butt}html[data-hookah-ui] .hui-r-grid{position:absolute;left:0;right:0;height:1px;background:var(--hui-line-card)}html[data-hookah-ui] .hui-r-at{position:absolute;top:0;bottom:0;border-left:1px dashed var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .hui-r-dot{position:absolute;width:8px;height:8px;margin:-4px;border-radius:50%;corner-shape:round;background:var(--hui-series);box-shadow:0 0 0 2px var(--dsw-alias-bg-base)}html[data-hookah-ui] .hui-r-value{position:absolute;z-index:1;top:0;display:grid;gap:2px;box-sizing:border-box;max-width:200px;padding:8px 10px;border-radius:10px;background:var(--dsw-menu-surface-fill);box-shadow:0 0 0 1px var(--hui-menu-line);font-size:12px;white-space:nowrap;pointer-events:none;transform:translate(10px)}html[data-hookah-ui] .hui-r-value[data-side=left]{transform:translate(calc(-100% - 10px))}html[data-hookah-ui] .hui-r-value>span{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-value>span>span{overflow:hidden;text-overflow:ellipsis}html[data-hookah-ui] .hui-r-value>[data-series]:before{content:"";flex:none;width:10px;height:2px;border-radius:1px;background:var(--hui-series)}html[data-hookah-ui] .hui-r-value b{margin-left:auto;padding-left:10px;font-weight:400;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .hui-r-value>span:not([data-series])>b{margin-left:0;padding-left:0}html[data-hookah-ui] .hui-r-below{grid-area:below;position:relative}html[data-hookah-ui] .hui-r-line[data-topped]{padding-top:18px}html[data-hookah-ui] .hui-r-columns{position:absolute;inset:0;display:flex}html[data-hookah-ui] .hui-r-columns>div{position:relative;flex:1;display:flex;justify-content:center;gap:2px;min-width:0;transition:opacity .12s}html[data-hookah-ui] .hui-r-columns>div[data-off]{opacity:.45}html[data-hookah-ui] .hui-r-columns>div>span{position:relative;flex:none;border-radius:4px 4px 0 0;background:var(--hui-series)}html[data-hookah-ui] .hui-r-columns>div>span[data-below]{border-radius:0 0 4px 4px}html[data-hookah-ui] .hui-r-columns>div>b{position:absolute;left:50%;transform:translate(-50%,calc(-100% - 2px));font-size:12px;font-weight:400;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-below>span{position:absolute;transform:translate(-50%);white-space:nowrap}html[data-hookah-ui] .hui-r-below>span[data-edge=start]{transform:none}html[data-hookah-ui] .hui-r-below>span[data-edge=end]{transform:translate(-100%)}@container (width < 400px){html[data-hookah-ui] .hui-r-below>span:not([data-few]){display:none}html[data-hookah-ui] .hui-r-columns b:not([data-few]){display:none}}html[data-hookah-ui] .hui-r-bars{display:grid;grid-template-columns:fit-content(40%) minmax(0,1fr) auto;column-gap:12px;align-items:center;font-variant-numeric:tabular-nums}html[data-hookah-ui] .hui-r-bars>div{display:contents}html[data-hookah-ui] .hui-r-bars>div>div{display:contents}html[data-hookah-ui] .hui-r-bars>div>span{overflow:hidden;padding:4px 0;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-bars>div>div>span+span{font-size:12px;line-height:16px}html[data-hookah-ui] .hui-r-bars [data-series]{display:block;height:8px;min-width:2px;border-radius:0 4px 4px 0;background:var(--hui-series)}html[data-hookah-ui] .hui-r-table{overflow-x:auto;scrollbar-width:thin}html[data-hookah-ui] .hui-r-table table{display:table;width:100%;margin:0;border:0;border-collapse:collapse;font-size:13px;line-height:20px}html[data-hookah-ui] .hui-r-table tr{border:0;background:none}html[data-hookah-ui] .hui-r-table th{padding:0 24px 8px 0;border:0;background:none;font-size:12px;line-height:16px;font-weight:400;text-align:left;white-space:nowrap;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-table td{min-width:0;max-width:none;padding:7px 24px 7px 0;border:0;border-top:1px solid var(--hui-line-card);text-align:left;vertical-align:top;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-table td:first-child{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .hui-r-table [data-numeric]{padding-right:36px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}@container (width < 400px){html[data-hookah-ui] .hui-r-table [data-numeric]{padding-right:20px}}html[data-hookah-ui] .hui-r-table th:last-child{padding-right:0}html[data-hookah-ui] .hui-r-table td:last-child{padding-right:0}html[data-hookah-ui] .hui-r-table tr:last-child>td{padding-bottom:0}html[data-hookah-ui] .hui-r-table button{all:unset;display:inline-flex;align-items:center;gap:4px;vertical-align:top;cursor:pointer}html[data-hookah-ui] .hui-r-table [data-numeric] button{flex-direction:row-reverse}html[data-hookah-ui] .hui-r-table button:hover{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .hui-r-table button:focus-visible{border-radius:4px;box-shadow:0 0 0 2px var(--hui-ring)}html[data-hookah-ui] .hui-r-table button>svg{opacity:0}html[data-hookah-ui] .hui-r-table button:hover>svg{opacity:.5}html[data-hookah-ui] .hui-r-table [aria-sort]{color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .hui-r-table [aria-sort] button>svg{opacity:1}html[data-hookah-ui] .hui-r-table [aria-sort=ascending] button>svg{transform:rotate(180deg)}html[data-hookah-ui] .hui-r-filter{box-sizing:border-box;width:100%;height:32px;margin:0 0 12px;padding:0 10px;border:0;border-radius:9px;outline:none;background:var(--hui-seg);color:inherit;font:inherit}html[data-hookah-ui] .hui-r-filter:focus-visible{box-shadow:inset 0 0 0 1px var(--hui-ring)}html[data-hookah-ui] .hui-r-filter::placeholder{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .hui-r-none{padding-top:7px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-steps{display:grid;gap:12px;margin:0;padding:0;list-style:none}html[data-hookah-ui] .hui-r-steps>li{display:flex;gap:12px;margin:0;padding:0}html[data-hookah-ui] .hui-r-steps>li::marker{content:none}html[data-hookah-ui] .hui-r-steps>li>span{flex:none;display:flex;align-items:center;justify-content:center;width:15px;height:20px;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .hui-r-steps>li[data-state=done]>span{color:var(--dsw-alias-state-success-primary)}html[data-hookah-ui] .hui-r-steps>li[data-state=run]>span{color:var(--dsw-alias-brand-primary)}html[data-hookah-ui] .hui-r-steps>li[data-state=bad]>span{color:var(--hui-red)}html[data-hookah-ui] .hui-r-steps>li[data-state=next]>span:before{content:"";box-sizing:border-box;width:11px;height:11px;border:1.5px solid currentColor;border-radius:50%;corner-shape:round}html[data-hookah-ui] .hui-r-steps>li[data-state=next]>div{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-steps>li>div{min-width:0}html[data-hookah-ui] .hui-r-steps>li>div>div+div{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-facts{margin:-4px 0}html[data-hookah-ui] .hui-r-facts>div{display:flex;justify-content:space-between;gap:24px;padding:4px 0}html[data-hookah-ui] .hui-r-facts dt{flex:none;max-width:50%;margin:0;font-weight:400;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-facts dd{min-width:0;margin:0;text-align:right;overflow-wrap:anywhere}html[data-hookah-ui] .hui-r-tabs{margin-bottom:12px;overflow-x:auto;scrollbar-width:none}html[data-hookah-ui] .hui-r-tabs>[role=tablist]{width:max-content}html[data-hookah-ui] .hui-r-panel{position:relative;padding:10px 36px 10px 12px;border-radius:10px;background:var(--hui-seg);color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-panel>button{all:unset;position:absolute;top:5px;right:6px;display:flex;padding:7px;border-radius:7px;cursor:pointer;color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .hui-r-panel>button:hover{color:var(--dsw-alias-label-primary);background:var(--hui-seg)}html[data-hookah-ui] .hui-r-panel>button:focus-visible{box-shadow:0 0 0 2px var(--hui-ring)}html[data-hookah-ui] .hui-r-choice>[role=group]{display:grid;gap:2px;margin:0 -10px}html[data-hookah-ui] .hui-r-choice>[role=group]>button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:10px;cursor:pointer}html[data-hookah-ui] .hui-r-choice>[role=group]>button:hover{background:var(--hui-seg)}html[data-hookah-ui] .hui-r-choice>[role=group]>button:focus-visible{box-shadow:inset 0 0 0 1px var(--hui-ring)}html[data-hookah-ui] .hui-r-choice>[role=group]>button[aria-pressed=true]{background:var(--hui-seg)}html[data-hookah-ui] .hui-r-choice>[role=group]>button>span:first-child{flex:none;width:24px;border-radius:6px;background:var(--hui-seg);font-size:12px;line-height:24px;text-align:center;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-choice>[role=group]>button>span+span{flex:1;min-width:0}html[data-hookah-ui] .hui-r-choice small{display:block;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-choice>[role=group]>button>svg{flex:none;visibility:hidden;color:var(--hui-blue)}html[data-hookah-ui] .hui-r-choice>[role=group]>button[aria-pressed=true]>svg{visibility:visible}html[data-hookah-ui] .hui-r-choice[data-locked]>[role=group]>button{cursor:default}html[data-hookah-ui] .hui-r-choice[data-locked]>[role=group]>button[aria-pressed=false]{background:none;opacity:.5}html[data-hookah-ui] .hui-r-form{margin:-6px 0 0}html[data-hookah-ui] .hui-r-form>div:not(.hui-r-send){display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 24px;min-height:44px}html[data-hookah-ui] .hui-r-form .hui-r-tabs{max-width:100%;margin:0}html[data-hookah-ui] .hui-r-form input:not([type=range]){box-sizing:border-box;width:220px;height:32px;margin:0;padding:0 10px;border:0;border-radius:9px;outline:none;background:var(--hui-seg);color:inherit;font:inherit}html[data-hookah-ui] .hui-r-form input[type=date]{width:auto}html[data-hookah-ui] .hui-r-form select{max-width:100%;height:32px;padding:0 8px;border:0;border-radius:9px;outline:none;background:var(--hui-seg);color:inherit;font:inherit}html[data-hookah-ui] .hui-r-form option{background:var(--dsw-menu-surface-fill)}html[data-hookah-ui] .hui-r-form input:focus-visible{box-shadow:inset 0 0 0 1px var(--hui-ring)}html[data-hookah-ui] .hui-r-form select:focus-visible{box-shadow:inset 0 0 0 1px var(--hui-ring)}html[data-hookah-ui] .hui-r-form input::placeholder{color:var(--dsw-alias-label-tertiary)}html[data-hookah-ui] .hui-r-range{display:flex;align-items:center;gap:12px}html[data-hookah-ui] .hui-r-range output{min-width:28px;text-align:right;font-variant-numeric:tabular-nums}html[data-hookah-ui] .hui-r-form input[type=range]{appearance:none;width:160px;height:24px;margin:0;background:linear-gradient(90deg,#2a7bdc var(--at),color-mix(in srgb,currentColor 20%,transparent) var(--at)) center / 100% 4px no-repeat;cursor:pointer}html[data-hookah-ui] .hui-r-form input[type=range]::-webkit-slider-thumb{appearance:none;width:16px;height:16px;border-radius:50%;corner-shape:round;background:#fff;box-shadow:0 0 0 1px #00000024,0 1px 3px #0000004d}html[data-hookah-ui] .hui-r-form input[type=range]::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #00000024,0 1px 3px #0000004d}html[data-hookah-ui] .hui-r-form[data-locked]>div:not(.hui-r-send){opacity:.6}html[data-hookah-ui] .hui-r-send{display:flex;justify-content:flex-end;padding-top:10px}html[data-hookah-ui] .hui-r-send>button{all:unset;box-sizing:border-box;height:32px;padding:0 14px;border-radius:9px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-bg-base);line-height:32px;cursor:pointer}html[data-hookah-ui] .hui-r-send>button:disabled{opacity:.4;cursor:default}html[data-hookah-ui] .hui-r-send>button:focus-visible{box-shadow:0 0 0 2px var(--hui-ring)}html[data-hookah-ui] .hui-r-failed{padding-top:10px;color:var(--hui-red)}html[data-hookah-ui] .hui-r-said{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}html[data-hookah-ui] [data-hui-ask]{position:relative;outline:none}@media(width<480px){html[data-hookah-ui] .hui-r-form>div:not(.hui-r-send){padding:6px 0}html[data-hookah-ui] .hui-r-form input:not([type=range]){font-size:16px}html[data-hookah-ui] .hui-r-form input[type=text]{width:100%}html[data-hookah-ui] .hui-r-range{flex:1 0 180px}html[data-hookah-ui] .hui-r-form input[type=range]{flex:1;width:auto;min-width:0}html[data-hookah-ui] .hui-r-form select,html[data-hookah-ui] .hui-r-filter{font-size:16px}html[data-hookah-ui] .hui-r-choice>[role=group]>button{min-height:48px}html[data-hookah-ui] .hui-r-send>button{height:40px;padding:0 18px;line-height:40px}}html[data-hookah-ui] [data-hui-reply=answer]{max-width:480px;font-size:14px;line-height:22px}html[data-hookah-ui] [data-hui-reply=answer]>section{padding:14px 18px}html[data-hookah-ui] .hui-r-answer{margin:0}html[data-hookah-ui] .hui-r-answer dt{margin:0;font-weight:400;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-answer dt+dd{margin-top:8px}html[data-hookah-ui] .hui-r-answer dd{margin:0;overflow-wrap:anywhere}html[data-hookah-ui] [data-hui-reply] dd[data-none]{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-note{display:flex;gap:10px}html[data-hookah-ui] .hui-r-note>svg{flex:none;margin-top:2px;color:var(--hui-tone, var(--dsw-alias-label-secondary))}html[data-hookah-ui] .hui-r-note p+p{color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-shape{display:grid;gap:12px}html[data-hookah-ui] .hui-r-shape>span{height:10px;width:130px;border-radius:5px;background:var(--hui-seg)}html[data-hookah-ui] .hui-r-shape>span+span{height:64px;width:100%;border-radius:10px}html[data-hookah-ui] .hui-r-setting{display:flex;align-items:center;gap:8px;border-bottom:.5px solid var(--dsw-alias-border-l2)}html[data-hookah-ui] .hui-r-setting>div:first-child{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0;padding-right:48px;font-size:13px;line-height:18px;color:var(--dsw-alias-label-secondary)}html[data-hookah-ui] .hui-r-setting>div:first-child>div:first-child{font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}html[data-hookah-ui] .hui-r-setting button{display:inline-flex;align-items:center;gap:12px;border:0;color:inherit;font:inherit;font-size:14px;line-height:22px;cursor:pointer}html[data-hookah-ui] .hui-r-setting [role=alert]{color:var(--hui-red)}@media(width<768px){html[data-hookah-ui] .hui-r-setting>div:first-child{padding-right:16px}}\n';

// icon.svg
var icon_default = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><style>.i{fill:%232b2b2b}.e{fill:%23c4633f}@media (prefers-color-scheme:dark){.i{fill:%23e8e8e8}.e{fill:%23e08a6b}}</style><g transform="translate(5.240 3.964) scale(1.16)"><path class="i" d="M9 2.4H13C13 3.7 12.25 4.3 11.9 5.1H10.1C9.75 4.3 9 3.7 9 2.4ZM6.2 5.6H15.8C15.8 6.65 13.9 7.15 11 7.15C8.1 7.15 6.2 6.65 6.2 5.6ZM10.15 7.1H11.85V12.9H10.15ZM9.75 8.6H12.25A.65.65 0 0 1 12.25 9.9H9.75A.65.65 0 0 1 9.75 8.6ZM11.8 10.55H12.9V11.65H11.8ZM9.35 12.75H12.65A.45.45 0 0 1 12.65 13.65H9.35A.45.45 0 0 1 9.35 12.75ZM9.95 13.6H12.05C12.05 15 16.2 15.7 16.2 19.05C16.2 21.95 13.9 23.25 11 23.25C8.1 23.25 5.8 21.95 5.8 19.05C5.8 15.7 9.95 15 9.95 13.6ZM12.55 11.7L12.34 11.56L12.2 11.35L12.15 11.1L12.2 10.85L12.34 10.64L12.55 10.5L12.8 10.45L13.09 10.45L13.37 10.46L13.78 10.49L14.18 10.54L14.56 10.6L14.93 10.67L15.29 10.76L15.64 10.87L15.97 10.99L16.29 11.12L16.59 11.27L16.88 11.43L17.16 11.6L17.42 11.78L17.67 11.98L17.9 12.19L18.12 12.41L18.32 12.64L18.51 12.88L18.68 13.13L18.84 13.39L18.98 13.65L19.1 13.93L19.21 14.21L19.31 14.49L19.39 14.78L19.45 15.08L19.5 15.38L19.53 15.69L19.55 15.99L19.55 16.34L19.53 16.75L19.48 17.14L19.41 17.53L19.31 17.9L19.19 18.25L19.04 18.59L18.87 18.91L18.68 19.21L18.47 19.5L18.23 19.77L17.98 20.01L17.7 20.24L17.41 20.45L17.11 20.64L16.79 20.81L16.68 20.86L16.64 20.72L16.67 20.61L16.7 20.5L16.74 20.39L16.77 20.27L16.79 20.16L16.81 20.04L16.83 19.92L16.85 19.81L16.87 19.69L16.88 19.57L16.88 19.45L16.89 19.33L16.91 19.22L17.17 18.99L17.4 18.75L17.61 18.48L17.79 18.18L17.94 17.86L18.07 17.52L18.14 17.24L18.2 16.95L18.23 16.64L18.25 16.31L18.24 15.95L18.22 15.63L18.17 15.32L18.1 15.01L18.02 14.72L17.91 14.44L17.78 14.16L17.63 13.9L17.46 13.65L17.27 13.41L17.06 13.19L16.83 12.98L16.58 12.78L16.3 12.59L16 12.42L15.67 12.27L15.41 12.17L15.13 12.07L14.85 11.99L14.54 11.92L14.22 11.86L13.89 11.81L13.54 11.78L13.18 11.76L12.8 11.75ZM5.43 17.38L5.39 17.48L5.35 17.59L5.31 17.71L5.28 17.82L5.24 17.93L5.22 18.05L5.19 18.16L5.17 18.28L5.15 18.4L5.13 18.51L5.07 18.62L4.76 18.39L4.46 18.14L4.18 17.88L3.91 17.6L3.66 17.31L3.43 17.01L3.22 16.68L3.03 16.35L2.86 15.99L2.71 15.62L2.59 15.24L2.49 14.84L2.42 14.43L2.39 14.14L2.36 13.85L2.35 13.55L2.35 13.41L3.65 13.39L3.65 13.65L3.68 14.01L3.72 14.35L3.79 14.68L3.87 14.99L3.97 15.28L4.09 15.57L4.23 15.83L4.38 16.09L4.55 16.34L4.74 16.58L4.94 16.8L5.16 17.02L5.4 17.23ZM1.9 13.56L2.44 8.98A0.72 0.72 0 0 1 3.88 9.03L4.1 13.64Z"/><path class="e" d="M8.4 1.5A.5.5 0 0 1 8.9 1H13.1A.5.5 0 0 1 13.6 1.5V1.9A.5.5 0 0 1 13.1 2.4H8.9A.5.5 0 0 1 8.4 1.9Z"/></g></svg>%0A';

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
var TIP = "M1.9 13.56L2.44 8.98A0.72 0.72 0 0 1 3.88 9.03L4.1 13.64Z";
var HOSE = "M12.55 11.7L12.34 11.56L12.2 11.35L12.15 11.1L12.2 10.85L12.34 10.64L12.55 10.5L12.8 10.45L13.09 10.45L13.37 10.46L13.78 10.49L14.18 10.54L14.56 10.6L14.93 10.67L15.29 10.76L15.64 10.87L15.97 10.99L16.29 11.12L16.59 11.27L16.88 11.43L17.16 11.6L17.42 11.78L17.67 11.98L17.9 12.19L18.12 12.41L18.32 12.64L18.51 12.88L18.68 13.13L18.84 13.39L18.98 13.65L19.1 13.93L19.21 14.21L19.31 14.49L19.39 14.78L19.45 15.08L19.5 15.38L19.53 15.69L19.55 15.99L19.55 16.34L19.53 16.75L19.48 17.14L19.41 17.53L19.31 17.9L19.19 18.25L19.04 18.59L18.87 18.91L18.68 19.21L18.47 19.5L18.23 19.77L17.98 20.01L17.7 20.24L17.41 20.45L17.11 20.64L16.79 20.81L16.68 20.86L16.64 20.72L16.67 20.61L16.7 20.5L16.74 20.39L16.77 20.27L16.79 20.16L16.81 20.04L16.83 19.92L16.85 19.81L16.87 19.69L16.88 19.57L16.88 19.45L16.89 19.33L16.91 19.22L17.17 18.99L17.4 18.75L17.61 18.48L17.79 18.18L17.94 17.86L18.07 17.52L18.14 17.24L18.2 16.95L18.23 16.64L18.25 16.31L18.24 15.95L18.22 15.63L18.17 15.32L18.1 15.01L18.02 14.72L17.91 14.44L17.78 14.16L17.63 13.9L17.46 13.65L17.27 13.41L17.06 13.19L16.83 12.98L16.58 12.78L16.3 12.59L16 12.42L15.67 12.27L15.41 12.17L15.13 12.07L14.85 11.99L14.54 11.92L14.22 11.86L13.89 11.81L13.54 11.78L13.18 11.76L12.8 11.75ZM5.43 17.38L5.39 17.48L5.35 17.59L5.31 17.71L5.28 17.82L5.24 17.93L5.22 18.05L5.19 18.16L5.17 18.28L5.15 18.4L5.13 18.51L5.07 18.62L4.76 18.39L4.46 18.14L4.18 17.88L3.91 17.6L3.66 17.31L3.43 17.01L3.22 16.68L3.03 16.35L2.86 15.99L2.71 15.62L2.59 15.24L2.49 14.84L2.42 14.43L2.39 14.14L2.36 13.85L2.35 13.55L2.35 13.41L3.65 13.39L3.65 13.65L3.68 14.01L3.72 14.35L3.79 14.68L3.87 14.99L3.97 15.28L4.09 15.57L4.23 15.83L4.38 16.09L4.55 16.34L4.74 16.58L4.94 16.8L5.16 17.02L5.4 17.23Z";
var MOUTH = [3.19, 8.28];
var MARK = BOWL + TRAY + STEM + VASE + HOSE + TIP;
var MARK_BOX = "-1.1 0 24 24";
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
  const S = 3.25, OX = 96 - 11 * S, OY = 104 - 23.2 * S;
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
    o.fillStyle = grey(190);
    o.fill(new Path2D(HOSE));
    o.fillStyle = lin(1.9, 4.1, grey(255), grey(160));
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
  const [mx, my] = g(...MOUTH);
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
  function step2(dt, now) {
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
      if (since > 1.1 && since < 1.9) spawn(mx, my - 1, Math.random() < dt * 30 ? 1 : 0, { speed: 8, vx: -3, r1: 8, k: 0.5, life: 5, spread: 2, wob: 4, drift: 8 });
      for (const at of [1.6, 2.5]) if (since - dt < at && since >= at) rings.push({ x: mx, y: my - 3, age: 0 });
    }
    smoke.fill(0);
    ringf.fill(0);
    rings = rings.filter((r) => (r.age += dt) < 4.5);
    for (const r of rings) {
      const u = r.age / 4.5, R = 3 + 14 * Math.sqrt(u), cx = r.x - 8 * u, cy = r.y - 42 * u + ABOVE, a = 1.4 * Math.min(1, u * 10) * (1 - u) ** 1.2;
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
    step2(dt, now);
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
    if (cell > 0) letter2();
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
  function letter2() {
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
      if (cell > 0) letter2();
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: MARK_BOX, fill: "none", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: MARK, fill: "currentColor" }) });
}
function HookahName({ size = 24 }) {
  (0, import_react.useLayoutEffect)(() => {
    document.documentElement.dataset.huiSide = "";
    return () => {
      delete document.documentElement.dataset.huiSide;
    };
  }, []);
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

// src/client/tab.js
var DSH = "DeepSeek Harness";
var OURS = "Hookah Harness";
var renamed = (title, from = DSH, to = OURS) => title.endsWith(from) ? title.slice(0, -from.length) + to : title;
function brandTab(icon) {
  const apply2 = (from, to) => {
    const next = renamed(document.title, from, to);
    if (next !== document.title) document.title = next;
  };
  apply2();
  const observer = new MutationObserver(() => {
    apply2();
  });
  observer.observe(document.querySelector("title") ?? document.head, { childList: true, characterData: true, subtree: true });
  const links = [...document.querySelectorAll('link[rel="icon"]')].map((link) => [link, link.getAttribute("href")]);
  for (const [link] of links) link.setAttribute("href", icon);
  return () => {
    observer.disconnect();
    apply2(OURS, DSH);
    for (const [link, href] of links) link.setAttribute("href", href);
  };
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
  write: "write",
  edit: "write",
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
var LIVE_GROUP = "button[data-process-activity]:is([data-hui-live], :has([data-shimmer]))";
function groupIn(scroll, card) {
  if (card && card !== "answer") return void 0;
  const live = scroll.querySelectorAll(LIVE_GROUP);
  if (live.length) {
    const group = groupOf(live[live.length - 1].dataset.processActivity);
    return group === "wait" ? void 0 : group;
  }
  const row = scroll.querySelector("[data-chat-running]:not([data-holding])");
  return !row ? void 0 : row.dataset.huiPhase === "writing" ? "write" : "think";
}
function waiting(scroll) {
  const place = scroll.querySelector(":scope > [data-hui-takeover] > * > *")?.closest("[data-hui-takeover]") ?? scroll.querySelector("[data-composer-seat] :is([data-question-key], [data-plan-review-key], [data-approval-key])")?.closest("[data-composer-seat]");
  return !place ? void 0 : place.querySelector("[data-plan-review-key]") ? "plan" : place.querySelector("[data-approval-key]") ? "approval" : place.querySelector("[data-hui-review], [data-hui-continued]") ? "answer" : "question";
}
var runningIn = (scroll) => scroll.querySelector(LIVE_GROUP) ? "group" : scroll.querySelector("[data-chat-running]:not([data-holding])") ? "turn" : void 0;
function watchWork() {
  let frame = 0;
  const mark = (element, state) => {
    for (const [name, value] of Object.entries(state)) {
      if (element.dataset[name] === value) continue;
      if (value === void 0) delete element.dataset[name];
      else element.dataset[name] = value;
    }
  };
  const holders = /* @__PURE__ */ new WeakMap();
  const holderOf = (scroll) => {
    let set = holders.get(scroll);
    if (!set) {
      let wasTimer;
      set = holder((group, was) => {
        mark(scroll, { huiWork: group, huiWorkWas: was });
        clearTimeout(wasTimer);
        wasTimer = setTimeout(() => mark(scroll, { huiWorkWas: void 0 }), 250);
      });
      holders.set(scroll, set);
    }
    return set;
  };
  const conversations = () => document.querySelectorAll("[data-conversation-scroll]");
  const update = () => {
    for (const scroll of conversations()) {
      const card = waiting(scroll);
      mark(scroll, { huiRunning: runningIn(scroll), huiCard: card });
      holderOf(scroll)(groupIn(scroll, card));
    }
  };
  const observer = new MutationObserver(() => {
    if (frame) return;
    update();
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-process-activity", "data-hui-live", "data-hui-continued", "data-shimmer", "data-holding", "data-hui-phase", "data-hui-review"] });
  update();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const scroll of conversations()) {
      holders.get(scroll)?.(void 0);
      mark(scroll, { huiRunning: void 0, huiCard: void 0, huiWork: void 0, huiWorkWas: void 0 });
    }
  };
}
var WAVE = "M1.2 9.6C3 5.2 4.6 5.2 5.6 8.4S8 12.6 9.6 8.6S12.8 5.6 14.8 8";
var ART = {
  // 1A Ember: a coal and its halo, glowing in place.
  think: {
    body: '<circle class="h" cx="8" cy="8" r="6"/><circle class="e" cx="8" cy="8" r="3.4"/>',
    style: ".e{animation:e 2.6s ease-in-out infinite}.h{animation:h 2.6s ease-in-out infinite}@keyframes e{0%,100%{transform:scale(.8);opacity:.6}50%{transform:scale(1.05);opacity:1}}@keyframes h{0%,100%{transform:scale(.66);opacity:.08}50%{transform:scale(1.15);opacity:.24}}",
    still: "*{animation-delay:-1.3s!important}"
  },
  // Smoke rings: they rise and widen to the box's edges.
  look: {
    body: [0, -0.8, -1.6].map((d) => `<ellipse style="animation-delay:${d}s" cx="8" cy="13.4" rx="2" ry="1" fill="none" stroke="#000" stroke-width="1.3"/>`).join(""),
    style: "ellipse{animation:ring 2.4s ease-out infinite}@keyframes ring{0%{cy:14px;rx:1.2px;ry:.5px;opacity:0}15%{opacity:1}100%{cy:2.6px;rx:7px;ry:2.3px;opacity:0}}",
    still: ""
  },
  // A wave that writes itself and leaves the way it came.
  write: {
    body: `<path pathLength="100" d="${WAVE}" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/>`,
    style: "path{stroke-dasharray:100 100;animation:wr 2.4s cubic-bezier(.45,0,.4,1) infinite}@keyframes wr{0%{stroke-dashoffset:100}55%,70%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:-100;opacity:.7}}",
    still: "*{animation-delay:-1.5s!important}"
  },
  // Bubbles: three rise, swaying, and pop at the top.
  do: {
    body: [[4.6, 0], [11, -0.8], [7.8, -1.6]].map(([x, d]) => `<circle style="animation-delay:${d}s" cx="${x}" cy="14" r="1.7" fill="none" stroke="#000" stroke-width="1.1"/>`).join(""),
    style: "circle{animation:bub 2.4s cubic-bezier(.4,0,.7,1) infinite}@keyframes bub{0%{transform:translate(0,0) scale(.45);opacity:0}12%{opacity:1}35%{transform:translate(.8px,-3.6px) scale(.8)}65%{transform:translate(-.8px,-8px) scale(1)}88%{transform:translate(0,-11px) scale(1.1);opacity:1}100%{transform:translate(0,-11.8px) scale(1.5);opacity:0}}",
    still: ""
  },
  // Hop: the hookah mark hops once and rests.
  delegate: {
    body: `<g class="m"><path transform="translate(1.4 1.4) scale(.6)" d="${MARK}"/></g>`,
    style: ".m{transform-origin:50% 100%;animation:hop 1.5s cubic-bezier(.3,0,.4,1) infinite}@keyframes hop{0%,55%,100%{transform:translateY(0) scale(1,1)}12%{transform:translateY(0) scale(1.08,.88)}28%{transform:translateY(-1.2px) scale(.95,1.05)}42%{transform:translateY(0) scale(1.02,.98)}}",
    still: ""
  },
  // 5A Ripple, in amber: the user's turn (row 6). No group: styles.css draws it where something waits.
  wait: {
    body: '<circle cx="8" cy="8" r="3.2"/><circle class="r" cx="8" cy="8" r="6.6" fill="none" stroke="#000" stroke-width="1.3"/>',
    style: ".r{animation:r 2.6s ease-out infinite}@keyframes r{0%,20%{transform:scale(.5);opacity:0}38%{opacity:.85}100%{transform:scale(1.08);opacity:0}}",
    still: ".r{animation-delay:-1.3s!important}"
  }
};
function svg(name, still = false) {
  const { body, style, still: pose } = ART[name];
  const freeze = still ? `*{animation-play-state:paused!important}${pose}` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><style>circle,ellipse,.m{transform-box:fill-box;transform-origin:center}${style}${freeze}</style>${body}</svg>`;
}
var url = (text) => `url("data:image/svg+xml,${encodeURIComponent(text)}")`;
var masks = (still) => Object.keys(ART).map((name) => `--hui-mask-${name}: ${url(svg(name, still))};`).join("\n");
var each = (f) => Object.keys(ART).filter((name) => name !== "wait").map(f).join("\n");
var workCss = `html[data-hookah-ui] {
${masks(false)}
}
@media (prefers-reduced-motion: reduce) {
  html[data-hookah-ui] {
${masks(true)}
  }
}
html[data-hookah-ui] {
  --hui-work-mask: var(--hui-mask-think);
  --hui-work-in: hookah-ui-in-think;
}
${each((g) => `html[data-hookah-ui] [data-hui-work="${g}"] {
  --hui-work-mask: var(--hui-mask-${g});
  --hui-work-in: hookah-ui-in-${g};
}
html[data-hookah-ui] [data-hui-work-was="${g}"] {
  --hui-was-mask: var(--hui-mask-${g});
  --hui-work-out: hookah-ui-out-${g};
}
@keyframes hookah-ui-in-${g} { from { opacity: 0; scale: 0.55 } }
@keyframes hookah-ui-out-${g} { from { opacity: 1 } to { opacity: 0; scale: 0.55 } }`)}
`;

// src/client/sheets.js
var SHEET = "[data-menu-material], [data-hui-sheet]";
var GRIP = 28;
var PULL = 60;
function sheetOf(target) {
  const sheet = target?.closest?.(SHEET);
  return sheet && !sheet.closest("[data-composer-overlay]") ? sheet : null;
}
function watchSheets(doc = document) {
  const phone = () => matchMedia("(width < 480px)").matches;
  const top = (sheet) => sheet.getBoundingClientRect().top;
  const close = (sheet) => {
    const under = [...doc.querySelectorAll("[data-hui-sheet]")].find((other) => other !== sheet) ?? doc.body;
    under.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  };
  const click = (event) => {
    const sheet = sheetOf(event.target);
    if (sheet !== event.target || !phone() || event.clientY >= top(sheet)) return;
    event.stopPropagation();
    close(sheet);
  };
  let touch;
  const back = (sheet) => {
    sheet.style.removeProperty("translate");
  };
  const start = (event) => {
    if (touch) back(touch.sheet);
    touch = void 0;
    const sheet = event.touches.length === 1 ? sheetOf(event.target) : null;
    if (!sheet || !phone()) return;
    const from = event.touches[0].clientY;
    const down = from - top(sheet);
    if (down <= GRIP) touch = { sheet, from, by: 0, beside: down < 0 };
  };
  const move = (event) => {
    if (!touch) return;
    touch.by = event.touches[0].clientY - touch.from;
    if (!touch.beside) touch.sheet.style.setProperty("translate", `0 ${Math.max(0, touch.by)}px`);
  };
  const end = (event) => {
    if (!touch) return;
    const { sheet, by, beside } = touch;
    touch = void 0;
    if (event.type === "touchend" && (beside ? Math.abs(by) < 10 : by >= PULL)) {
      if (event.cancelable) event.preventDefault();
      close(sheet);
      setTimeout(back, 400, sheet);
    } else back(sheet);
  };
  const meta = doc.querySelector('meta[name="viewport"]');
  const content = meta?.getAttribute("content");
  if (content && !content.includes("interactive-widget")) meta.setAttribute("content", `${content}, interactive-widget=resizes-content`);
  const view = globalThis.visualViewport;
  const keyboard = () => {
    const height = view.scale === 1 ? Math.round(innerHeight - view.height - view.offsetTop) : 0;
    doc.documentElement.style.setProperty("--hui-keyboard", `${Math.max(0, height)}px`);
  };
  const on = [
    ["click", click, true],
    ["touchstart", start, { passive: true }],
    ["touchmove", move, { passive: true }],
    ["touchend", end, { passive: false }],
    ["touchcancel", end, { passive: true }]
  ];
  for (const args of on) doc.addEventListener(...args);
  view?.addEventListener("resize", keyboard);
  return () => {
    for (const args of on) doc.removeEventListener(...args);
    view?.removeEventListener("resize", keyboard);
    if (view) doc.documentElement.style.removeProperty("--hui-keyboard");
    if (content) meta.setAttribute("content", content);
  };
}

// src/client/replies/Reply.jsx
var import_react4 = require("react");
var import_client3 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/replies/asks.jsx
var import_react2 = require("react");
var import_client2 = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/client/replies/parse.js
var KINDS = ["numbers", "line", "columns", "bars", "table", "compare", "steps", "facts", "tabs", "note", "choice", "choices", "form", "answer"];
var HEAD = new RegExp(`^(${KINDS.join("|")})(?::?\\s+(.*?)|:)?\\s*$`, "i");
function cells(line) {
  const text = line.trim(), out = [""];
  const compact = /^\|.*\|$/.test(text) && !/\s\|\s/.test(text);
  let code = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "`") code = !code && text.includes("`", i + 1);
    if (c === "\\" && text[i + 1] === "|") {
      out[out.length - 1] += "|";
      i++;
    } else if (c === "|" && !code && (compact || /^\s?$/.test(text[i - 1] ?? "") && /^\s?$/.test(text[i + 1] ?? ""))) out.push("");
    else out[out.length - 1] += c;
  }
  if (out.length > 2 && text.startsWith("|")) out.shift();
  if (out.length > 1 && /(^|[^\\])\|$/.test(text)) out.pop();
  return out.map((cell) => cell.trim());
}
var BARRED = /* @__PURE__ */ new Set(["numbers", "line", "columns", "bars", "table", "compare", "facts", "form"]);
var isRule = (line) => /^[\s|:-]*-{3,}[\s|:-]*$/.test(line);
function parse(code, streaming = false) {
  const lines = code.replace(/\r\n?/g, "\n").split("\n");
  if (streaming) lines.pop();
  const parts = [];
  let part, gap = 0;
  for (const line of lines) {
    if (line.trim() === "") {
      gap++;
      continue;
    }
    const head = HEAD.exec(line.trim());
    const starts = part === void 0 || gap > 0 && (part.kind !== "tabs" || head && /^\w.*[^:]$/.test(line)) || head && head[2] === void 0 && BARRED.has(part.kind) && part.lines.length > 0;
    if (starts) {
      part = head ? { kind: head[1].toLowerCase(), title: head[2] ?? "", source: line, lines: [] } : { kind: void 0, title: "", source: line, lines: [line] };
      parts.push(part);
    } else {
      const text = "\n".repeat(gap) + line;
      part.source += "\n" + text;
      if (part.kind === "tabs" || !isRule(line)) part.lines.push(...text.split("\n"));
    }
    gap = 0;
  }
  return parts.map((p, i) => ({ ...p, rows: p.lines.map(cells), open: streaming && i === parts.length - 1 }));
}
function pieces(text) {
  const out = [];
  let rest = 0;
  for (const m of text.matchAll(/`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g)) {
    if (m.index > rest) out.push({ text: text.slice(rest, m.index) });
    out.push(m[1] !== void 0 ? { code: m[1] } : m[2] !== void 0 ? { bold: m[2] } : { text: m[3], href: m[4] });
    rest = m.index + m[0].length;
  }
  if (rest < text.length) out.push({ text: text.slice(rest) });
  return out;
}
var plain = (text) => pieces(text ?? "").map((p) => p.code ?? (p.bold !== void 0 ? plain(p.bold) : p.href ? plain(p.text) : p.text)).join("");
var TONES = { ok: "ok", good: "ok", warn: "warn", bad: "bad", error: "bad", run: "run", running: "run", off: "off" };
function toned(cell) {
  const mark = /^\((\w+)\)\s*(.*)$/.exec(cell ?? "");
  const tone = mark && Object.hasOwn(TONES, mark[1].toLowerCase()) && TONES[mark[1].toLowerCase()];
  return tone ? { tone, text: mark[2] } : { tone: void 0, text: cell ?? "" };
}
function change(cell) {
  const word = /^(.*?)\s*\b(good|bad)$/i.exec(cell ?? "");
  return word ? { tone: word[2].toLowerCase() === "good" ? "ok" : "bad", text: word[1] } : toned(cell);
}
var bare = (cell) => plain(toned(cell).text).replace(/\s+/g, " ").trim();
var UNITS2 = {
  ms: 1e-3,
  s: 1,
  sec: 1,
  second: 1,
  m: 60,
  min: 60,
  minute: 60,
  h: 3600,
  hr: 3600,
  hour: 3600,
  d: 86400,
  day: 86400,
  w: 604800,
  week: 604800,
  k: 1e3,
  K: 1e3,
  M: 1e6,
  B: 1e9,
  bn: 1e9,
  T: 1e12,
  kb: 1e3,
  mb: 1e6,
  gb: 1e9,
  tb: 1e12,
  kib: 1024,
  mib: 1024 ** 2,
  gib: 1024 ** 3,
  tib: 1024 ** 4
};
var TIMES = /* @__PURE__ */ new Set(["ms", "s", "sec", "second", "m", "min", "minute", "h", "hr", "hour", "d", "day", "w", "week"]);
var MONTHS = "janfebmaraprmayjunjulaugsepoctnovdec";
var month = (word) => word?.length >= 3 && MONTHS.indexOf(word.slice(0, 3).toLowerCase()) % 3 === 0 ? MONTHS.indexOf(word.slice(0, 3).toLowerCase()) / 3 + 1 : 0;
var unitOf = (word, spaced) => {
  if (spaced && word === "B") return 1;
  const one = word.replace(/(?<=\w\w)s$/, "");
  return UNITS2[word] ?? UNITS2[one] ?? UNITS2[word.toLowerCase()] ?? UNITS2[one.toLowerCase()];
};
function measure(cell) {
  const text = bare(cell).replace(/[−–]/g, "-");
  const parts = /^(-?)(?:(\d+) ?d(?:ays?)? ?)?(?:(\d+) ?h(?:ours?|rs?)? ?)?(?:(\d+) ?m(?:in(?:ute)?s?)? ?)?(?:(\d+(?:\.\d+)?) ?s(?:ec(?:ond)?s?)?)?$/i.exec(text);
  if (parts && parts.slice(2).filter((v) => v !== void 0).length > 1) {
    const [d, h, m, s] = parts.slice(2).map((v) => Number(v ?? 0)), value = (parts[1] ? -1 : 1) * (d * 86400 + h * 3600 + m * 60 + s);
    return { value, raw: value, factor: 1, before: "", after: "s", time: true, mixed: true };
  }
  const one = /^([-+]?)([$€£¥₽]?) ?([-+]?)(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d*\.?\d+)(?:e([-+]?\d+))?( ?)(%|[a-zµ]+)?(\/[a-z]+)?$/i.exec(text);
  if (!one || one[7] && month(one[7])) return void 0;
  const factor = one[7] === void 0 || one[7] === "%" ? 1 : unitOf(one[7], one[6] !== "") ?? 1;
  const raw = (one[1] === "-" || one[3] === "-" ? -1 : 1) * Number(one[4].replace(/,/g, "")) * 10 ** Number(one[5] ?? 0);
  if (!(Math.abs(raw * factor) < 1e300)) return void 0;
  return { value: raw * factor, raw, factor, before: one[2], after: one[7] === void 0 ? "" : one[6] + one[7] + (one[8] ?? ""), time: TIMES.has(one[7]?.toLowerCase().replace(/(?<=\w\w)s$/, "")) && one[7] !== "M" };
}
var amount = (cell) => measure(cell)?.value ?? NaN;
function day(cell) {
  const m = /^(?:(\d{4})-(\d\d)-(\d\d)|(\d{1,2}) ([a-z]{3,9})\.?(?:,? (\d{4}))?|([a-z]{3,9})\.? (\d{1,2})(?:,? (\d{4}))?)(?=$|[ ,T])/i.exec(bare(cell));
  if (!m) return NaN;
  const mon = m[2] ? Number(m[2]) : month(m[5] ?? m[7]);
  return mon ? Number(m[1] ?? m[6] ?? m[9] ?? 0) * 400 + mon * 32 + Number(m[3] ?? m[4] ?? m[8]) : NaN;
}
var blank = (cell) => /^[-–—]?$/.test(bare(cell));
function columnType(column) {
  const filled = column.filter((cell) => !blank(cell));
  return filled.length === 0 ? "word" : filled.every((cell) => !Number.isNaN(amount(cell))) ? "number" : filled.every((cell) => !Number.isNaN(day(cell))) ? "date" : "word";
}
var collator = new Intl.Collator(void 0, { numeric: true, sensitivity: "base" });
function sorted(rows, column, type, turned) {
  const value = type === "number" ? amount : day;
  const compare = type === "word" ? (a, b) => collator.compare(bare(a), bare(b)) : (a, b) => value(b) - value(a) || collator.compare(bare(a), bare(b));
  return rows.toSorted(({ [column]: a }, { [column]: b }) => blank(a) - blank(b) || (blank(a) ? 0 : compare(a, b) * (turned ? -1 : 1)));
}
function headed([head = [], ...body]) {
  if (body.filter((row) => row.length === head.length + 1).length > body.length / 2) head = ["", ...head];
  return { head, body: body.map((row) => row.length > head.length ? [...row.slice(0, head.length - 1), row.slice(head.length - 1).join(" | ")] : row) };
}
var STATES = { x: "done", "\u2713": "done", "\u2714": "done", done: "done", "~": "run", ">": "run", running: "run", "!": "bad", "\u2717": "bad", "\u2715": "bad", failed: "bad", "": "next", next: "next" };
function step(row) {
  const mark = /^(?:(?:[-*]|\d+[.)]) )?\[([^\]]{0,8})\]\s*(.*)$/.exec(row[0]), name = mark?.[1].trim().toLowerCase();
  const known = mark && Object.hasOwn(STATES, name);
  return { state: known ? STATES[name] : "next", text: known ? mark[2] : row[0], detail: row.slice(1).filter(Boolean).join(" \xB7 ") };
}
function tabs(part) {
  const out = [];
  for (const line of part.lines) {
    const name = /^==\s*(.+?)\s*=*$/.exec(line), inline = /^(.+?) \| (.+)$/.exec(line);
    if (name) out.push({ name: name[1], lines: [] });
    else if (out.length > 0 && !(out.at(-1).inline && inline)) out.at(-1).lines.push(line);
    else if (inline) out.push({ name: inline[1].trim(), lines: [inline[2]], inline: true });
  }
  return out.map(({ name, lines }) => ({ name, text: lines.join("\n") }));
}
function series(rows) {
  const { head, body } = headed(rows);
  const named = head.length > 2 || head.length === 2 && (head[0] === "" || measure(head[1]) === void 0);
  const read = (cells2) => cells2.map(([x, ...rest]) => ({ x: plain(x), texts: rest.map(bare), values: rest.map(amount) })).filter((point) => point.values.some((v) => !Number.isNaN(v)));
  const points = read(named ? body : rows);
  const count = Math.min(4, Math.max(0, ...points.map((point) => point.values.length)));
  return { names: Array.from({ length: count }, (_, i) => named ? plain(head[i + 1] ?? "") : ""), points };
}
function ticks(low, high, count = 4) {
  if (low === high || low > 0 && low <= high * 0.5) low = Math.min(0, low);
  if (low === high || high < 0 && high >= low * 0.5) high = Math.max(0, high);
  if (low === high) return [0, 1];
  const raw = (high - low) / count, power = 10 ** Math.floor(Math.log10(raw));
  const unit = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw - 1e-12 * power);
  const out = [];
  for (let i = Math.floor(low / unit + 1e-9); out.length === 0 || out.at(-1) < high - unit * 1e-9; i++) out.push(Number((i * unit).toPrecision(12)));
  return out;
}
function axis(cells2, zero = false) {
  const all = cells2.map(measure).filter(Boolean), most = all.reduce((a, b) => Math.abs(b.value) > Math.abs(a.value) ? b : a);
  const size = Math.abs(most.value);
  const { factor, before, after } = most.time && most.raw === most.value && all.some((m) => m.time) && size >= 120 ? size >= 7200 ? { factor: 3600, before: "", after: "h" } : { factor: 60, before: "", after: "m" } : most;
  const values = all.map((m) => m.value).concat(zero ? 0 : []);
  const scale = ticks(Math.min(...values) / factor, Math.max(...values) / factor);
  const write = (options) => scale.map((v) => (v < 0 ? "-" : "") + before + new Intl.NumberFormat("en", options).format(Math.abs(v)) + after);
  const short = write({ notation: "compact", maximumFractionDigits: 2 });
  return { values: scale.map((v) => v * factor), labels: new Set(short).size === short.length ? short : write({ maximumFractionDigits: 12 }) };
}
function every(labels, px) {
  const width = (i) => labels[i].length * 6.2, slot = px / Math.max(1, labels.length - 1);
  for (let k = 1; ; k++) {
    let fits = true;
    for (let i = 0; fits && i + k < labels.length; i += k) fits = width(i) / (i === 0 ? 1 : 2) + width(i + k) / 2 + 6 <= slot * k;
    if (fits) return k;
  }
}
var MAGNITUDES = /* @__PURE__ */ new Set(["k", "m", "b", "bn", "t"]);
var FIELDS = {
  pick(cells2) {
    const filled = cells2.filter(Boolean), starred = filled.find((cell) => /^\*(?!\*)/.test(cell)), option = (cell) => bare(cell.replace(/^\*(?!\*)/, ""));
    const options = [...new Set(filled.map(option))];
    return options.length > 0 && { options, first: option(starred ?? filled[0]) };
  },
  number(cells2) {
    const [min, max, first, by] = cells2.map(measure);
    if (!min || !max) return void 0;
    const units = [min, max, first, by].filter((m) => m?.after && !MAGNITUDES.has(m.after.trim().toLowerCase()) || m?.after === "m");
    const unit = units.filter((m) => !m.mixed).reduce((a, b) => b.factor < a.factor ? b : a, units.find((m) => !m.mixed) ?? units[0] ?? { factor: 1, after: "" });
    const count = (m) => m && (units.includes(m) ? Number((m.value / unit.factor).toPrecision(12)) : units.length > 0 ? m.raw : m.value);
    const low = count(min), high = count(max), step2 = count(by);
    if (low >= high) return void 0;
    return {
      min: low,
      max: high,
      step: step2 > 0 ? step2 : Number.isInteger(low) && Number.isInteger(high) ? 1 : (high - low) / 100,
      first: Math.min(high, Math.max(low, count(first) ?? low)),
      write: (v) => `${max.before}${v}${unit.after}`,
      read: (text) => count(measure(text))
    };
  },
  switch: ([first]) => ({ first: /^(on|yes|true)$/i.test(first ?? ""), write: (v) => v ? "Yes" : "No", read: (text) => text === "Yes" }),
  text: ([hint]) => ({ hint: bare(hint), first: "", write: (v) => v.trim() || NONE, read: (text) => text === NONE ? "" : text }),
  date: ([first]) => ({ first: /^\d{4}-\d\d-\d\d$/.test(first ?? "") ? first : "", write: (v) => v || NONE, read: (text) => text === NONE ? "" : text })
};
FIELDS.slider = FIELDS.number;
var same = (value) => value;
var NONE = "\u2014";
function fields(rows) {
  const out = [];
  let button = "Send";
  for (const [label, type = "", ...rest] of rows) {
    const field = label && Object.hasOwn(FIELDS, type.toLowerCase()) && FIELDS[type.toLowerCase()](rest);
    if (field) out.push({ write: same, read: same, ...field, label, type: type.toLowerCase() === "slider" ? "number" : type.toLowerCase() });
    else if (/^(send|button|submit)$/i.test(label) && type) button = bare(type);
  }
  return { fields: out, button };
}
var cellText = (text) => String(text).replace(/\s+/g, " ").trim().replace(/\|/g, "\\|") || NONE;
var askId = (key, place) => {
  const at = /(\d+):(\d+)$/.exec(key ?? "");
  return at && place >= 0 ? `#${at[1]}.${at[2]}.${place + 1}` : void 0;
};
var answerBlock = (id, rows) => `\`\`\`hookah-ui
answer${id ? " " + id : ""}
${rows.map((row) => row.map(cellText).join(" | ")).join("\n")}
\`\`\``;
function answerRows(text, id) {
  const code = /^```hookah-ui\n(answer[^\n]*\n[\s\S]*?)\n```\s*$/.exec(text)?.[1];
  if (code === void 0 || !id) return void 0;
  const [part] = parse(code);
  return part.title === id ? part.rows : void 0;
}
var textOf = (content) => (content ?? []).map((block) => block.text ?? "").join("");
function findAnswer({ order, nodes }, key, id) {
  if (!id) return void 0;
  for (let i = order.length - 1; i >= 0 && order[i] !== key; i--) {
    const node = nodes.get(order[i]);
    if (node?.kind !== "user" && node?.kind !== "steering") continue;
    const text = textOf(node.data.content);
    if (answerRows(text, id)) return text;
  }
  return void 0;
}
var waitingAnswer = (inbox, id) => id && [...inbox?.["next-turn"] ?? [], ...inbox?.["next-step"] ?? []].map((message) => textOf(message.content)).find((text) => answerRows(text, id));
function showAs(part) {
  const { kind, rows, open } = part;
  const ready = kind === "numbers" || kind === "facts" ? rows.some((row) => row[1]) : kind === "line" || kind === "columns" || kind === "bars" ? series(rows).points.length > 0 : kind === "table" || kind === "compare" ? rows.length > (open ? 0 : 1) : kind === "steps" ? rows.length > 0 : kind === "tabs" ? tabs(part).length > 0 : kind === "choice" || kind === "choices" ? rows.some((row) => row[0]) : kind === "form" ? fields(rows).fields.length > 0 : kind === "answer" ? rows.length > 0 : kind === "note" && (part.title !== "" || rows.length > 0);
  return ready ? "draw" : open && kind !== void 0 && rows.length < 2 ? "shape" : "text";
}

// src/client/replies/Text.jsx
var import_client = require("@deepseek-ai/dsh-client-ui-primitives/client");
var import_jsx_runtime2 = require("react/jsx-runtime");
function Link({ href, children }) {
  const { openExternalLink, getTriggerProps } = (0, import_client.useMarkdownDelegate)();
  const open = openExternalLink && ((event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openExternalLink(href);
  });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { href, target: "_blank", rel: "noopener noreferrer", ...getTriggerProps?.({ kind: "url", url: href }), onClick: open, children });
}
var Text = ({ children }) => pieces(children ?? "").map((p, i) => p.code !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("code", { children: p.code }, i) : p.bold !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Text, { children: p.bold }) }, i) : p.href ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Link, { href: p.href, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Text, { children: p.text }) }, i) : p.text);
function Cell({ children }) {
  const { tone, text } = toned(children);
  return tone ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "hui-r-tone", "data-tone": tone, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Text, { children: text }) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Text, { children: text });
}

// src/client/replies/asks.jsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var Chat = (0, import_react2.createContext)();
function useAnswer() {
  const { sessionId, useChat, useProjection, send, streaming } = (0, import_react2.useContext)(Chat);
  const ref = (0, import_react2.useRef)(null), [at, setAt] = (0, import_react2.useState)({}), [sent, setSent] = (0, import_react2.useState)(), [failed, setFailed] = (0, import_react2.useState)(false);
  (0, import_react2.useLayoutEffect)(() => {
    const step2 = ref.current.closest("[data-chat-node-key]"), key2 = step2?.dataset.chatNodeKey;
    setAt({ key: key2, id: askId(key2, step2 ? [...step2.querySelectorAll("[data-hui-ask]")].indexOf(ref.current) : -1) });
  }, []);
  const { key, id } = at;
  const waiting2 = waitingAnswer(useProjection("inbox"), id);
  const found = useChat((0, import_react2.useCallback)((chat) => findAnswer(chat, key, id), [key, id])) ?? waiting2;
  (0, import_react2.useEffect)(() => {
    if (found !== void 0) setSent(void 0);
  }, [found]);
  const answer = found === void 0 ? sent : answerRows(found, id);
  const locked = streaming || answer !== void 0;
  const give = (rows) => {
    if (locked) return;
    setSent(rows);
    setFailed(false);
    ref.current.focus({ preventScroll: true });
    send(sessionId, answerBlock(id, rows)).catch(() => {
      setSent(void 0);
      setFailed(true);
    });
  };
  const attributes = { ref, tabIndex: -1, "data-hui-ask": "", "data-locked": locked ? "" : void 0 };
  const says = /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "status", className: failed ? "hui-r-failed" : "hui-r-said", children: failed ? "This could not be sent. Try again, or write it below." : sent ? "Sent" : "" });
  return { attributes, answer, give, locked, says };
}
var letter = (i) => String.fromCharCode(65 + i % 26);
function Choice({ part }) {
  const several = part.kind === "choices", options = part.rows.filter((row) => row[0]);
  const { attributes, answer, give, locked, says } = useAnswer();
  const [picked, setPicked] = (0, import_react2.useState)([]);
  const given = answer?.[0]?.slice(1);
  const on = (i) => given ? given.includes(bare(options[i][0])) : picked.includes(i);
  const press = (i) => {
    if (locked) return;
    if (several) setPicked(picked.includes(i) ? picked.filter((p) => p !== i) : [...picked, i].sort((a, b) => a - b));
    else give([[part.title, bare(options[i][0])]]);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ...attributes, className: "hui-r-choice", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "group", "aria-label": plain(part.title) || "Choices", children: options.map(([name, ...about], i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", "aria-pressed": on(i), "aria-disabled": locked || void 0, onClick: () => press(i), children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "aria-hidden": "true", children: letter(i) }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Cell, { children: name }),
        about.some(Boolean) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Text, { children: about.filter(Boolean).join(" \xB7 ") }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.IconCheckOutlineRegular, { size: 16, "aria-hidden": "true" })
    ] }, i)) }),
    several && !answer && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "hui-r-send", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", disabled: locked || picked.length === 0, onClick: () => give([[part.title, ...picked.map((i) => bare(options[i][0]))]]), children: "Send" }) }),
    says
  ] });
}
function Field({ field, id, value, onChange, disabled }) {
  const { type, options, min, max, step: step2 } = field, label = plain(field.label);
  if (type === "switch") return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.Switch, { checked: value, label, disabled, onChange });
  if (type === "pick" && options.length > 1 && options.length < 5 && options.join("").length <= 32) return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "hui-r-tabs", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_client2.SegmentedControl, { id, label, value: String(options.indexOf(value)), options: options.map((name, i) => ({ value: String(i), label: name })), onChange: (i) => onChange(options[i]), disabled }) });
  if (type === "pick") return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { id, value, disabled, onChange: (event) => onChange(event.target.value), children: options.map((name) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { children: name }, name)) });
  if (type === "number") return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "hui-r-range", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { id, type: "range", "aria-valuetext": field.write(value), min, max, step: step2, value, disabled, style: { "--at": `${(value - min) / (max - min) * 100}%` }, onChange: (event) => onChange(Number(event.target.value)) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("output", { children: field.write(value) })
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { id, type, placeholder: field.hint, value, disabled, onKeyDown: (event) => {
    if (event.key === "Enter") event.preventDefault();
  }, onChange: (event) => onChange(event.target.value) });
}
function Form({ part }) {
  const { fields: all, button } = fields(part.rows);
  const { attributes, answer, give, locked, says } = useAnswer();
  const id = (0, import_react2.useId)(), [values, setValues] = (0, import_react2.useState)({});
  const value = (field, i) => (answer?.[i]?.[1] !== void 0 ? field.read(answer[i][1]) : values[i]) ?? field.first;
  const submit = (event) => {
    event.preventDefault();
    give(all.map((field, i) => [field.label, field.write(value(field, i))]));
  };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("form", { ...attributes, className: "hui-r-form", autoComplete: "off", onSubmit: submit, children: [
    all.map((field, i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("label", { htmlFor: `${id}-${i}`, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Text, { children: field.label }) }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { field, id: `${id}-${i}`, value: value(field, i), disabled: locked, onChange: (v) => setValues({ ...values, [i]: v }) })
    ] }, i)),
    !answer && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "hui-r-send", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "submit", disabled: locked, children: button }) }),
    says
  ] });
}
var Answer = ({ part }) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dl", { className: part.rows.length > 1 ? "hui-r-facts" : "hui-r-answer", children: part.rows.map(([question, ...answer], i) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
  question !== NONE && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Text, { children: question }) }),
  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { "data-none": answer.join("") === NONE ? "" : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Text, { children: answer.join(", ") }) })
] }, i)) });

// src/client/replies/charts.jsx
var import_react3 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
var PLOT = 118;
var has = (v) => v !== void 0 && !Number.isNaN(v);
var longest = (texts) => texts.reduce((a, b) => a.length > b.length ? a : b);
var legend = (names, dashed) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "hui-r-legend", "data-dashed": dashed ? "" : void 0, children: names.map((name, s) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "data-series": s, children: name }, s)) });
var chartTitle = (part) => part.title || (({ names }) => names.length === 1 ? names[0] : "")(series(part.rows));
function Chart({ part }) {
  const columns = part.kind === "columns";
  const [at, setAt] = (0, import_react3.useState)();
  const { names, points } = series(part.rows);
  const { values: scale, labels: marks } = axis(points.flatMap((point) => point.texts.slice(0, names.length)), columns);
  const low = scale[0], high = scale.at(-1);
  const x = (i) => columns ? (i + 0.5) / points.length * 100 : points.length > 1 ? i / (points.length - 1) * 100 : 50;
  const y = (v) => (high - v) / (high - low) * 100;
  const path = (s) => points.map(({ values: v }, i) => has(v[s]) ? `${has(points[i - 1]?.values[s]) ? "L" : "M"}${x(i)} ${y(v[s])}` : "").join("");
  const last = names.map((_, s) => points.findLastIndex((point) => has(point.values[s])));
  const heights = last.filter((i) => i >= 0).map((i, s) => y(points[i].values[s]) / 100 * PLOT).sort((a, b) => a - b);
  const several = names.length > 1, apart = several && !columns && heights.length === names.length && heights.every((h, i) => i === 0 || h - heights[i - 1] >= 16);
  const labels = points.map((point) => point.x), wide = every(labels, 480), narrow = every(labels, 230);
  const tops = columns && !several ? points.map((point) => point.texts[0] ?? "") : [], topped = tops.length > 0 && every(tops, 480) === 1;
  const near = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    setAt(Math.min(points.length - 1, Math.max(0, columns ? Math.floor(across * points.length) : Math.round(across * (points.length - 1)))));
  };
  const step2 = (event) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      setAt(Math.min(points.length - 1, Math.max(0, (at ?? (by > 0 ? -1 : points.length)) + by)));
    }
  };
  const shown = points[at];
  const title = [plain(part.title), ...names].filter(Boolean).join(", ");
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    several && !apart && legend(names, !columns),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "hui-r-line", "data-topped": topped ? "" : void 0, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "hui-r-scale", "aria-hidden": "true", children: [
        scale.map((v, i) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { top: `${y(v)}%` }, children: marks[i] }, v)),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("i", { children: longest(marks) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          className: "hui-r-plot",
          role: "group",
          tabIndex: 0,
          "aria-label": `${title && title + ". "}${points.map((point) => `${point.x}: ${point.texts.join(", ")}`).join("; ")}`,
          onPointerMove: near,
          onPointerDown: near,
          onPointerLeave: (event) => {
            if (event.pointerType === "mouse") setAt(void 0);
          },
          onKeyDown: step2,
          onBlur: () => setAt(void 0),
          children: [
            scale.map((v) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "hui-r-grid", style: { top: `${y(v)}%` } }, v)),
            shown && !columns && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "hui-r-at", style: { left: `${x(at)}%` } }),
            columns ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "hui-r-columns", "aria-hidden": "true", children: points.map((point, i) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { "data-off": shown && i !== at ? "" : void 0, children: [
              names.map((_, s) => {
                const v = point.values[s];
                return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "data-series": s, "data-below": v < 0 ? "" : void 0, style: { width: `min(28px, ${72 / names.length}%)`, top: `${y(Math.max(v || 0, 0))}%`, height: `${Math.abs(v || 0) / (high - low) * 100}%` } }, s);
              }),
              topped && has(point.values[0]) && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("b", { "data-few": every(tops, 230) === 1 ? "" : void 0, style: { top: `${y(Math.max(point.values[0], 0))}%` }, children: tops[i] })
            ] }, i)) }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true", children: names.map((_, s) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { "data-series": s, d: path(s), vectorEffect: "non-scaling-stroke" }, s)).reverse() }),
            !columns && names.map((_, s) => {
              const i = shown ? at : last[s], v = points[i]?.values[s];
              return has(v) && (s !== 1 || shown) && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "hui-r-dot", "data-series": s, style: { left: `${x(i)}%`, top: `${y(v)}%` } }, s);
            }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { role: "status", children: shown && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "hui-r-value", "data-side": x(at) > 50 ? "left" : "right", style: { left: `${columns ? (at + (x(at) > 50 ? 0 : 1)) / points.length * 100 : x(at)}%` }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: shown.x }),
              names.map((name, s) => shown.texts[s] && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { "data-series": several ? s : void 0, children: [
                several && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: name }),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("b", { children: shown.texts[s] })
              ] }, s))
            ] }) })
          ]
        }
      ),
      apart && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "hui-r-ends", children: [
        names.map((name, s) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { style: { top: `${y(points[last[s]].values[s])}%` }, children: name }, s)),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("i", { children: longest(names) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "hui-r-below", "aria-hidden": "true", children: labels.map((label, i) => i % wide === 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "data-few": i % narrow === 0 ? "" : void 0, "data-edge": columns || points.length < 2 ? void 0 : i === 0 ? "start" : i === points.length - 1 && !apart ? "end" : void 0, style: { left: `${x(i)}%` }, children: label }, i)) })
    ] })
  ] });
}
function Bars({ part }) {
  const { names, points } = series(part.rows);
  const values = points.flatMap((point) => point.values.slice(0, names.length)).filter(has);
  const low = Math.min(0, ...values), range = Math.max(0, ...values) - low || 1;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    names.length > 1 && legend(names),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "hui-r-bars", children: points.map((point, i) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { role: "group", "aria-label": point.x, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { title: point.x, style: { gridRow: `span ${names.length}` }, children: point.x }),
      names.map((_, s) => {
        const v = point.values[s];
        return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: has(v) && v !== 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { "data-series": s, style: { marginLeft: `${(Math.min(v, 0) - low) / range * 100}%`, width: `${Math.abs(v) / range * 100}%` } }) }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: point.texts[s] })
        ] }, s);
      })
    ] }, i)) })
  ] });
}

// src/client/replies/Reply.jsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var Numbers = ({ part }) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "hui-r-numbers", children: part.rows.filter((row) => row[1]).map(([label, value, delta], i) => {
  const { tone, text } = change(delta);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: label }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Cell, { children: value }) }),
      text && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { "data-tone": tone, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: text }) })
    ] })
  ] }, i);
}) });
var FILTER_FROM = 10;
function Table({ part, plain: compare }) {
  const [sort, setSort] = (0, import_react4.useState)();
  const [filter, setFilter] = (0, import_react4.useState)("");
  const { head, body } = (0, import_react4.useMemo)(() => headed(part.rows), [part]);
  const types = (0, import_react4.useMemo)(() => head.map((_, i) => compare ? "word" : columnType(body.map((row) => row[i]))), [head, body, compare]);
  const wanted = filter.trim().toLowerCase();
  const rows = (0, import_react4.useMemo)(() => {
    const found = wanted ? body.filter((row) => row.some((cell) => plain(cell).toLowerCase().includes(wanted))) : body;
    return sort ? sorted(found, sort.column, types[sort.column], sort.turned) : found;
  }, [body, wanted, sort, types]);
  const press = (column) => setSort(sort?.column !== column ? { column, turned: false } : sort.turned ? void 0 : { column, turned: true });
  const upward = (column) => sort.turned === (types[column] !== "word");
  const numeric = (i) => types[i] === "number" ? "" : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    !compare && body.length >= FILTER_FROM && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { className: "hui-r-filter", type: "search", placeholder: `Filter ${body.length} rows`, "aria-label": "Filter rows", value: filter, onChange: (event) => setFilter(event.target.value) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "hui-r-table", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("table", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("tr", { children: head.map((name, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { scope: "col", "data-numeric": numeric(i), "aria-sort": sort?.column === i ? upward(i) ? "ascending" : "descending" : void 0, children: compare || !name ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: name }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", onClick: () => press(i), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: name }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_client3.IconChevronDownOutlineRegular, { size: 11, "aria-hidden": "true" })
      ] }) }, i)) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("tbody", { children: rows.map((row, r) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("tr", { children: head.map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { "data-numeric": numeric(i), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Cell, { children: row[i] }) }, i)) }, r)) })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { role: "status", children: wanted && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "hui-r-none", children: rows.length === 0 ? "Nothing matches" : `${rows.length} of ${body.length} rows` }) })
  ] });
}
var STEP_ICONS = { done: import_client3.IconCheckOutlineRegular, run: import_client3.IconLoadingOutlineRegular, bad: import_client3.IconCloseOutlineRegular };
var Steps = ({ part }) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("ol", { className: "hui-r-steps", children: part.rows.map((row, i) => {
  const { state, text, detail } = step(row), Icon = STEP_ICONS[state];
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("li", { "data-state": state, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { "aria-label": { done: "Done", run: "Running", bad: "Failed", next: "Next" }[state], role: "img", children: Icon && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { size: 15, "aria-hidden": "true" }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: text }) }),
      detail && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: detail }) })
    ] })
  ] }, i);
}) });
var Facts = ({ part }) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("dl", { className: "hui-r-facts", children: part.rows.filter((row) => row[1]).map(([name, ...value], i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("dt", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: name }) }),
  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Cell, { children: value.join(" \xB7 ") }) })
] }, i)) });
function Tabs({ part }) {
  const id = (0, import_react4.useId)(), all = tabs(part), [name, setName] = (0, import_react4.useState)();
  const { copied, copy } = (0, import_client3.useClipboardCopy)();
  const at = Math.max(0, all.findIndex((tab) => tab.name === name));
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    all.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "hui-r-tabs", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_client3.SegmentedControl, { id, label: part.title || "Versions", value: String(at), options: all.map((tab, i) => ({ value: String(i), label: tab.name })), onChange: (value) => setName(all[value].name) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "hui-r-panel", id: `${id}-${at}-panel`, ...all.length > 1 && { role: "tabpanel", "aria-labelledby": `${id}-${at}` }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("pre", { children: all[at].text }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", "aria-label": copied ? "Copied" : "Copy", onClick: () => copy(all[at].text), children: copied ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_client3.IconCheckOutlineRegular, { size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_client3.IconCopyOutlineRegular, { size: 14 }) })
    ] })
  ] });
}
var NOTE_ICONS = { warn: import_client3.IconWarningOutlineRegular, bad: import_client3.IconWarningOutlineRegular, ok: import_client3.IconCheckOutlineRegular };
function Note({ part }) {
  const { tone, text } = toned(part.title), Icon = NOTE_ICONS[tone] ?? import_client3.IconInfoOutlineRegular;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "hui-r-note", "data-tone": tone, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { size: 16, "aria-hidden": "true" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
      text && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: text }) }),
      part.lines.map((line, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: line }) }, i))
    ] })
  ] });
}
var VIEWS = { numbers: Numbers, line: Chart, columns: Chart, bars: Bars, table: Table, compare: (props) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Table, { ...props, plain: true }), steps: Steps, facts: Facts, tabs: Tabs, note: Note, choice: Choice, choices: Choice, form: Form, answer: Answer };
var TITLES = { line: chartTitle, columns: chartTitle, bars: chartTitle, note: () => "", answer: () => "" };
var Shape = () => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "hui-r-shape", role: "status", "aria-label": "Being written", children: [
  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", {}),
  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", {})
] });
var Part = (0, import_react4.memo)(function Part2({ part }) {
  const as = showAs(part), View = VIEWS[part.kind];
  if (as !== "draw") return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { children: as === "shape" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Shape, {}) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("pre", { className: "hui-r-text", children: part.source }) });
  const title = (TITLES[part.kind] ?? ((p) => p.title))(part);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("section", { "data-kind": part.kind, children: [
    title && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h4", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Text, { children: title }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(View, { part })
  ] });
}, (a, b) => a.part.source === b.part.source && a.part.open === b.part.open);
var STILL = 600;
function Reply({ code, streaming, children, sessionId, useChat, useProjection, send }) {
  const [still, setStill] = (0, import_react4.useState)();
  (0, import_react4.useEffect)(() => {
    if (!streaming) return;
    const timer2 = setTimeout(() => setStill(code), STILL);
    return () => clearTimeout(timer2);
  }, [code, streaming]);
  const open = streaming && still !== code;
  const parts = (0, import_react4.useMemo)(() => parse(code, open), [code, open]);
  const chat = (0, import_react4.useMemo)(() => ({ sessionId, useChat, useProjection, send, streaming }), [sessionId, useChat, useProjection, send, streaming]);
  if (parts.length === 0 && !open) return children;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Chat.Provider, { value: chat, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { "data-hui-reply": parts[0]?.kind === "answer" ? "answer" : "", children: [
    parts.map((part, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Part, { part }, i)),
    parts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("section", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Shape, {}) })
  ] }) });
}

// src/client/replies/SettingsRow.jsx
var import_react5 = require("react");
var import_client4 = require("@deepseek-ai/dsh-client-ui-primitives/client");
var import_jsx_runtime6 = require("react/jsx-runtime");
var OPTIONS = [{ id: "useful", label: "When useful" }, { id: "asked", label: "When I ask" }, { id: "off", label: "Off" }];
function SettingsRow({ useReplies, setReplies }) {
  const settings = useReplies((value2) => value2);
  const [open, setOpen] = (0, import_react5.useState)(false), [failed, setFailed] = (0, import_react5.useState)(false), button = (0, import_react5.useRef)(null);
  const { id: value, label } = OPTIONS.find((option) => option.id === settings.value?.replies) ?? OPTIONS[0];
  const select = (id) => {
    button.current?.focus({ preventScroll: true });
    setOpen(false);
    setFailed(false);
    if (id !== value) setReplies(id).then((accepted) => setFailed(!accepted), () => setFailed(true));
  };
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "hui-r-setting", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: "Interactive replies" }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { children: "Charts, tables and forms inside a reply" }),
      failed && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { role: "alert", children: "This could not be saved. Try again." })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
      import_client4.Menu,
      {
        open,
        onClose: () => setOpen(false),
        items: OPTIONS,
        selectedId: value,
        onSelect: select,
        align: "end",
        portal: true,
        anchor: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("button", { ref: button, type: "button", "aria-haspopup": "menu", "aria-expanded": open, "aria-label": `Interactive replies: ${label}`, disabled: settings.status !== "ready" || !settings.writable, onClick: () => setOpen(!open), children: [
          label,
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_client4.IconChevronDownOutlineRegular, { "aria-hidden": "true" })
        ] })
      }
    )
  ] });
}

// src/client/index.jsx
var import_jsx_runtime7 = require("react/jsx-runtime");
var inject = ["slots"];
var listeners = /* @__PURE__ */ new Set();
var timer;
function useMinute() {
  const [t, set] = (0, import_react6.useState)(Date.now);
  (0, import_react6.useEffect)(() => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { "data-hookah-ui-status": "", children: statusLine(status, updatedAt, useMinute()) });
}
function apply(ctx) {
  ctx.effect(() => {
    const root = document.documentElement;
    const style = document.createElement("style");
    style.dataset.plugin = "hookah-ui";
    style.textContent = styles_default + reply_default + workCss;
    root.dataset.hookahUi = "";
    document.head.appendChild(style);
    return () => {
      style.remove();
      delete root.dataset.hookahUi;
    };
  }, "hookah-ui scope");
  ctx.inject(["theme"], installIcons);
  ctx.effect(() => watchWork(), "hookah-ui working group");
  ctx.effect(() => watchSheets(), "hookah-ui sheets");
  ctx.effect(() => brandTab(icon_default), "hookah-ui browser tab");
  const cell = (key, options, component) => ctx.slots.inject(key, () => ctx.slots.register({ name: key, ...options }, component));
  cell("sidebar.session.row.trailing", { id: "hookah-ui-status", order: -1 }, StatusLine);
  ctx.inject(["sessions"], (c) => {
    const send = async (sessionId, text) => {
      const { kind } = await c.sessions.scope(sessionId).get("conversation").sendSession(c.sessions.binding(sessionId).session, text, [], "queue");
      if (kind === "error") throw new Error("not sent");
    };
    c.slots.inject("conversation.chat.markdown.fence", () => c.slots.register(
      { name: "conversation.chat.markdown.fence", key: "hookah-ui", id: "hookah-ui-reply" },
      (props) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Reply, { ...props, send })
    ));
  });
  ctx.inject(["configForms"], (c) => {
    const form = c.configForms.get("hookah-ui"), name = "settings.general.group.display.item";
    c.effect(() => c.configForms.whileServed(["hookah-ui"], () => c.slots.inject(name, () => c.slots.register(
      { name, id: "hookah-ui-replies", order: 13.5, inject: () => ({ hooks: { replies: form }, setReplies: (value) => form.set("replies", value) }) },
      SettingsRow
    ))), "hookah-ui replies setting");
  });
  cell("sidebar.brand.mark", { priority: -1 }, HookahMark);
  cell("sidebar.brand.name", { priority: -1 }, HookahName);
  ctx.inject(["theme"], (c) => c.slots.inject("conversation.hero.frame", () => c.slots.register({ name: "conversation.hero.frame", id: "pixel-whale", priority: -1 }, PixelHookah)));
}

    return module.exports
  },
})
