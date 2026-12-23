# Spec 0040 — Open Artifacts beside the chat: its pages in the sidebar, its artifacts in Outputs

- **Status:** ✅ Built and pushed 2026-12-23, not yet released. The owner's direct request, after a test of the plugin: no canvas page
- **Scope:** What Hookah Harness does when the npm plugin `dsh-open-artifacts` is installed beside it, on dsh's web
  version. Touches a new package copy of `dsh-client-ui-sidebar-browser` (`view/BrowserBody.tsx`,
  `view/BrowserTitle.tsx`), `cordis.patch.yml`, `lib/copies.cjs`, `build.mjs`, `index.js` (`COPIES`), the chat copy (where
  links open), the session panel copy and `session-files.js` (Outputs). No code of that plugin is copied. New reliance:
  its tool `Artifact`, the addresses `open-artifacts://artifact/<id>` and `/a/<id>`, and two of its routes, each with a
  way on without it.
- **Related:** spec 0039 (Outputs, its rows 3 and 8), spec 0001 rows 2 and 8 (package copies), spec 0029.

---

## 1. Summary

With Open Artifacts installed, a canvas, slides or a document opens in the right sidebar beside the chat, without a
browser's address bar and under its own name, and the session panel's Outputs lists it.

## 2. Motivation

The owner, 2026-12-23: "We have canvas in claude, do we have something similar in dsh?" `dsh-open-artifacts` 0.35.0
(Apache-2.0) opened our own design canvas unchanged. Asked what to build for it, the owner took all three proposals:
"Switch dsh's Browser tab on, so the canvas always opens beside the chat. List its artifacts in Outputs, next to Artifact
Studio's. Hide the browser's address bar for its pages, so it looks like part of the app. Let's do it".

## 3. Current state

Found with 0.35.0 in dsh 0.3.0-rc.2:

- It shows a page with `sidebarRight.openTabIn(sessionId, 'browser', { params: { url } })` where a tab kind `browser` is
  registered, else in a new window. dsh's row `ui-sidebar-browser` has that kind and is off outside the desktop app
  (`disabled: ctx.get('profileContext')?.name !== 'desktop'`).
- With the kind there, dsh's chat opens every link of a reply in it (`linkOpening`, default `sidebar`). On the web that is
  a frame, which many sites refuse.
- Its tool `Artifact` answers JSON: `{ url: 'open-artifacts://artifact/art_…', root, view_url:
  'http://127.0.0.1:4800/a/art_…', type_url, … }` for a new one, `{ deleted: url }`. The action left out means `publish`.
- `POST /api/open-artifacts.artifacts.open?id=` answers `{ url, sessionId, title }` with the port its server has now;
  `GET /api/open-artifacts.artifacts` lists `{ id, title, … }`.

## 4. Goals / Non-goals

**Goals**

- Nothing changes for anyone who does not have that plugin.
- Links in replies open where they opened before.

**Non-goals**

- An editor of our own, or parts of theirs.
- dsh's desktop app: it has the Browser tab, and stock dsh keeps drawing it there.
- Cards of artifacts in the chat: that plugin draws its own.

## 5. Design

### 5.1 The tab

A ninth package copy, `dsh-client-ui-sidebar-browser`, inserted as `ui-sidebar-browser-copy`. It runs while it matches dsh,
the profile is not the desktop's, and `node_modules/dsh-open-artifacts` is in the profile (`lib/copies.cjs::beside`).
dsh's own row stays as it is.

### 5.2 Its pages

A page is an artifact's when its address is on this computer (`127.0.0.1`, `localhost`, `[::1]`) with the path
`/a/art_…`. Then the tab has no toolbar, comes back by itself after a reload instead of asking, and is named by the
artifact's title from the plugin's list, or "Open Artifacts" without one. Any other page is dsh's Browser tab as it was.

### 5.3 Links

On the web, links in replies open in the sidebar only if the person chose that in the settings
(`chatSettings.user.linkOpening`); dsh's default counts there as "a new tab", in the setting's row too.

### 5.4 Outputs

`session-files.js` reads the `Artifact` tool: `publish` of a new one, `import` and `adopt` add a row
`{ page: { id, url }, title, seq }`; `publish` of a listed one moves it up and may rename it; `delete` removes it. The panel
shows these rows while a `browser` tab kind is there. A press asks the plugin's open route for the address, or takes the
one from the log, and shows the tab that already has it.

## 6. Tests

- Unit: the fold with the tool's real answers; the rows; which addresses are an artifact's; where a link opens; `beside`.
- Live: with and without the plugin; its library, a turn's `open`, Outputs, a page reload, a link in a reply.

## 7. Out of scope

- Its look inside the page: that is its own, and follows the system's light or dark.

## 8. Risks

- The plugin moves fast (35 minor versions in a month). Everything read from it has a way on: no row, the address from the
  log, the plain name.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Build.** Rows 1 to 4.
