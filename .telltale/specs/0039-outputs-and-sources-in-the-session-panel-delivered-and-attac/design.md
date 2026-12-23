# Spec 0039 — Outputs and sources in the session panel: delivered and attached files in one place

- **Status:** 🚧 Built, reviewed and run live 2026-12-23, awaiting the owner's check. Canvas page '0039 · P1 Outputs and
  sources' approved 2026-12-23 (1A, 2A, 3A, 4A). Rows 5 to 12 are what the build settled.
- **Scope:** Two sections in dsh's session panel: what the agent delivered in this session, and what it worked from.
  Touches the plugin's server half (`index.js`: one session projection), the session panel copy, and the chat copy for
  the way to a message. New contract: the projection's name and shape. dsh's own records stay as they are.
- **Related:** spec 0002 (session panel), spec 0024 (quiet lines), spec 0025 (fades), spec 0029 rows 6 and 9 (sheets on
  a phone), spec 0001 row 6 (icons).

---

## 1. Summary

The session panel gets Outputs (delivered files, artifacts) and Sources (attached files, connectors, web pages) under
Environment. Each shows only while it has something, and lists the whole session, however little of it is loaded.

## 2. Motivation

The owner, 2026-12-23, with a picture of the reference's panel (Outputs, Sources with an archive and GitHub, View all):
"Does dsh have something similar in session panel?" It does not. Delivered files stand as cards at the end of their
turn, attached files in their message, so in a long session both are found by scrolling only.

## 3. Current state

Found in dsh 0.3.0-rc.2:

- The panel takes sections from any plugin: slot `conversation.session.panel.section` (`id`, `order`, `label`); a
  section that renders nothing is hidden. Environment has order 0, change requests 100, subagents 200, jobs 300.
- Delivered files: event `deliverables/presented`, `{ turn, callId, files: [{ path, description? }] }`, appended by
  `dsh-tool-present` with absolute paths.
- Attached files: `file` and `image` blocks of a user message, `{ attachmentId, name, bytes }`. The server knows their
  saved path (`ctx.attachments.fileHostPath(ref)`), the browser does not. A file card in a message opens nothing.
- Connectors: tool calls are named `mcp__<server>__<tool>`. Web pages: `web_fetch` calls with their address.
- Artifact Studio: `artifact_create` calls; an artifact opens at `dsh-resource://artifact/workspace/<workspace>/<id>`.
- The browser holds only the loaded part of a long session. A complete list needs a projection on the server
  (`ctx.sessionProjections.register`), as `dsh-experimental-forge-session` has for change requests.
- `workspaceFiles` previews any path the session's filesystem can read, also outside the workspace.

## 4. Goals / Non-goals

**Goals**

- Every delivered and attached file of a session is one click away, however old its turn is.
- A session without any looks as before.

**Non-goals**

- Making outputs from the panel, or attaching files there: the input field has that.
- Files the agent only changed: the Environment section's changed files show them.

## 5. Design

### 5.1 The list, on the server

`session-files.js` (new, beside `index.js`): one projection, key `hookahUiFiles`, `summary: false`, registered through
`ctx.inject(['sessionProjections', 'attachments'], …)` with the running dsh's own zod.

```js
view = {
  outputs: [{ path, description?, seq } | { artifact: { id, scope, workspaceId? }, title, seq }],
  files:   [{ id, name, bytes, path?, image?: ref, seq }],
  servers: [{ name, calls, tools: [string] }],
  pages:   [{ url }],
}
```

It folds `deliverables/presented`; `file` and `image` blocks of a user's `user/message`; `tool/call` with
`tool/result`, and `tool/ptc-dispatch`, for `mcp__*`, `web_fetch` and `artifact_*`. A failed page or artifact does not
count, a failed connector call does. A thing named again moves to the end. Each list keeps its newest 100.

### 5.2 The sections, in the session panel copy

`FilesSections.tsx`: Outputs (order 40), Sources (order 50). Rows are dsh's panel rows; the name is dsh's `MarqueeText`,
which slides on hover. Files and connectors show five rows, then dsh's fold control when it hides two or more.

### 5.3 What a click does

- A file: `sidebarRight.openResource(sessionFileAddress(sessionId, path))`. A picture: dsh's picture viewer.
- A file that has no path or that dsh cannot show (archives, audio, video, programs): the chat goes to its turn.
- An artifact: `sidebarRight.openResource('dsh-resource://artifact/…')`. A page: as dsh's link setting says.
- A connector: nothing; its tooltip names the tools.

The chat copy does the last two of the first kind through a `hookah-ui:chat` event on the document, `{ sessionId, seq }`
or `{ sessionId, url }`: the panel is not always inside it (on a phone it is a sheet of the page).

## 6. Tests

- Unit: the fold (each event, failures, duplicates, limits, a nested call), the state read back through its schema.
- Unit: the rows (order, fold at five, plural words, where a click goes) with the sections rendered to text.
- Live, in a private dsh home: attach a file, a zip and a picture; deliver a file; fetch a page; a connector; an old
  turn that is not loaded; a phone.

## 7. Out of scope

- Rows for whole workspaces or sessions the agent read.

## 8. Risks

- A projection is folded for every session the server loads: its state must stay small, so web pages are capped.
- Artifact Studio is a third-party plugin: its tool names and addresses can change. Its rows then stay away.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** The owner picks rows 1 to 4.
- **P2 — Build.** Projection, sections, tests, live check.
