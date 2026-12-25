# Spec 0042 — Polish before 0.5.0: file icons, start screen, captions, font, link colours, code blocks

- **Status:** ✅ Built, reviewed and run live 2026-12-24 and 25, released in 0.5.0. Canvas page '0042 · P1 Polish before 0.5.0':
  the owner picked 1A, 2A (2B where the workspace was deleted), 5A, 6A, 7A, 8A, and 4A of the fonts' second round. 3A was
  built without being named; it waits for the owner's word. Rows 9 to 14 are what the build settled
- **Scope:** Seven points the owner raised on 2026-12-24 before the release of 0.5.0. Looks only, with two changes of
  behaviour: where the start screen opens after a session was archived elsewhere, and what stays in place while a code
  block scrolls. No contract changes.
- **Related:** spec 0001 row 6 (no Anthropic typeface or icon), spec 0005 rows 5 to 7 (blue and amber), spec 0010 row 11
  (the "New" line), spec 0024 (palette), specs 0028 and 0035 (the row under the input field), spec 0039 (Outputs and
  Sources), spec 0040 (artifacts in Outputs).

---

## 1. Summary

Files get one set of line icons. The start screen keeps the workspace of an archived session, loses its dashed frame and
gets the row of a session. Captions in the session panel stand at the right edge and name an artifact's kind. Links are
blue, the "New" line takes the accent. Code blocks are a thin line with four inks, and only their copy button stays while
you scroll.

## 2. Motivation

The owner, 2026-12-24, with eleven pictures: "We need neutral icon set for attachments"; the start screen's "strange
focus ring" and its "still messy" composer; "Anthropic Sans - for hookah UI? is this font public?"; "bigger spacing and
capitalize 'artifact' caption"; "Canonical kinda blue for links and amber for separator? Ofc we have blue for unread";
"fix color scheme for codeblocks and codeblock container style"; "In reference only copy button follows scroll".

## 3. Current state

Found in dsh 0.3.0-rc.2 and our copies:

- **File icons.** `FileTypeIcon` of `dsh-client-ui-primitives` (coloured) on delivered files (`PresentedFileCard`), in
  messages (`UserContent`), in the queue and in changed files. The session panel has line icons of its own
  (`file-icons.tsx`, Lucide).
- **Start screen without a workspace.** `InputBar` with `onRequestWorkspace` gets `.cardWorkspaceTrigger`: a dashed
  `::after` with dsh's corner radius around the whole card. It also stands in for a session that was archived elsewhere.
- **Start screen's row.** `ConversationContent.heroWorkspaceRow`: workspace, `conversation.hero.agentPreset`, then
  `conversation.hero.options`. Our row of specs 0028 and 0035 (`docked`) leaves the start screen out.
- **Font.** `--dsh-font-family-text-default` names system fonts only. Anthropic Sans was made for Anthropic and is not
  offered for download.
- **Captions.** `files.artifact` is 'artifact', set right after the name. The list of `dsh-open-artifacts` also has each
  artifact's type.
- **Colours.** `--dsw-alias-link` is the accent, the "New" line and unread dots are `--hui-blue`, `--hui-amber` means
  "waits for you".
- **Code blocks.** `CodeBlock` colours its text by `--shiki-*` of dsh's theme, which we never set. Its title row
  (`.bannerWrap`) is `position: sticky; top: 0` over the page's own colour.

## 4. Goals / Non-goals

**Goals**

- One quiet look for the seven points, in dark and light, as picked on the canvas.

**Non-goals**

- Anthropic's own typefaces and icons (spec 0001 row 6).

## 5. Design

### 5.1 File icons (1A)

`FileTypeIcon` is drawn by many packages that we do not copy, so its glyphs are replaced by the plugin's stylesheet: the
svg becomes a box in `currentColor` behind a mask with a Lucide drawing, its own shapes are hidden. Nine drawings: sheet,
text (text, PDF, Word), code, archive, image, slides, video, folder, the rest. Colour: the secondary label.
`CodeFileIcon` (logos of languages) has no class; it is known by its `viewBox` inside the places that show files.

### 5.2 Start screen (2A, 2B)

- When the open session is archived, here or elsewhere, and its workspace is still there, the window opens that
  workspace's blank session, as "New session" does. If the workspace is gone, or that fails, dsh's empty start screen.
- That screen has no dashed frame; a press anywhere in the field still opens the list. "Choose workspace" is in the
  primary label's colour, the other chips are not.

### 5.3 The row under the start field (3A)

Left: workspace, agent preset. Right: model, and the session card's button with the access level and what plugins add, as
specs 0028 and 0035 have it in a session; any access level but `workspace-write` stays in the row. The workspace's icon is
the same closed folder of 14px in both rows (owner: "workspace icon differs").

### 5.4 Captions (5A)

At the right edge of the row, 13px, secondary, never cut; the name fades before it. For an artifact of
`dsh-open-artifacts` its kind, from the `type` its list has: Design, Document, Slides, Sheet, Data, Whiteboard, Motion,
Design system, Page; for any other, and for Artifact Studio's, "Artifact". Also "12 calls". A web page's path stays with
its host: it is the rest of the address, not a caption.

### 5.5 Colours (6A)

`--dsw-alias-link` is `--hui-blue`; links in replies have a 1px underline at 45% of it. The "New" line and its word are in
the accent. Unread dots stay blue, amber stays "waits for you".

### 5.6 Code (7A, 8A)

Inks, dark and light: calls and commands `--hui-blue`; strings `#a3d17c`, `#3b7a1e`; keywords `#b9a5f0`, `#6d4bc3`;
numbers and constants `#dfb26a`, `#955a00`; comments the tertiary label; the rest the primary one. They are the theme's
`--shiki-*`, so diffs and the file viewer have them too. A code block in the conversation has no fill and no title row: a
1px line in `--hui-rail`, 10px corners, 12px 48px 12px 18px of space, the copy button at its top right. The button is
sticky inside its block; nothing else is. The wrap button and the language's name are hidden.

## 6. Tests

- Unit: the archive's way (workspace there, gone, creation refused, another session opened meanwhile), an artifact's kind,
  the row's entries on the start screen, the stylesheet's selectors against dsh's built class names.
- Live, dark and light, in the private test dsh: every place with a file icon, both start screens, the card on the start
  screen, a long block scrolled, a link, the "New" line; a phone's width.

## 7. Out of scope

- The names plugins give their modes and buttons: they come from the plugin, in its language.

## 8. Risks

- A font shipped with the plugin has to be there before the first text is drawn, or the page moves when it comes.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Eight choices, page '0042 · P1 Polish before 0.5.0'.
- **P2 — Build.** Waits for the picks.
