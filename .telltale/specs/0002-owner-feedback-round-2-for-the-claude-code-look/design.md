# Spec 0002 — Owner feedback round 2 for the Claude Code look

- **Status:** ✅ Built — P1 (fixes) and P2 (view dropdown, docked and resizable panel) built 2026-12-20
- **Scope:** The owner's second live review (2026-12-20, nine items with
  screenshots) of the dsh-claude-ui plugin built by spec 0001. Fixes to the
  composer card, live Markdown, Markdown in the owner's messages, the sidebar
  top, nav rows and brand, and the conversation header's end padding (P1, no
  canvas: the owner named the targets); then the header's view switch and a
  session panel that docks at every wide width (P2, canvas first, the owner
  asked for options). Code stays where spec 0001 put it: src/client/* for the
  plugin and patches/dsh-client-ui-conversation.patch and
  patches/dsh-client-ui-session-panel.patch for the package copies. No contract
  changes beyond what spec 0001's rows allow. Spec 0001's rows still govern
  everything this spec does not change.
- **Related:** spec 0001 (rows 6, 8, 14, 36, 41, 63, 69, 71, 72), canvas
  https://claude.ai/artifact/K2onByzgkczCh3t5s7oVef, the owner's screenshots in
  the session of 2026-12-20.

---

## 1. Summary

Nine owner items. P1 fixes seven: the composer keeps its hairline at rest, the
two-row composer returns to one row when the draft fits again, a code fence
being typed no longer adds a sideways scrollbar, the owner's messages render
Markdown the way agent replies do (quoted lines included), the sidebar loses
the broken Search row and gets even nav spacing with a three-dot More, the
header's last button gets its end padding, and the sidebar top shows dsh's own
brand again, centred on the header's 48 px row. P2 brings a canvas for the
header view switch and a session panel docked beside the transcript at every
wide width. Syntax colours in message code (item 3) wait on the owner: they do
not show in agent replies either in the test browser, with the plugin on or
off.

## 2. Motivation

The owner's items, verbatim numbering:

1. The composer's border shows only while it has focus; it should always show.
2. After Shift+Enter and deleting the new line, the card stays in two rows,
   even when the draft is emptied.
3. Code blocks in the owner's messages have no syntax colours.
4. Typing a code fence shows a horizontal scrollbar under it.
5. Markdown in agent replies and in the owner's messages renders differently
   (sizes, spacing; a quote, a heading and the next line ran together).
6. Search does not work; the spacing between Search and Plugins is odd; More
   should show three dots.
7. The header's last button lacks end padding; for Chat, Trajectory and ···,
   a dropdown or options on a canvas.
8. The session panel shows as a popover; it should be a docked right panel,
   as in Claude.
9. The sidebar's collapse icon is misaligned; bring back dsh's own logo.

## 3. Current state

- Composer hairline: `.cuiCard:has(.scroll :focus)::before` in the
  conversation copy's skeleton/InputBar.module.css draws it on focus only.
- Two-row switch (spec 0001 row 71): InputBar.tsx measures
  `range.selectNodeContents(input)`; the range's rectangle includes each fully
  selected `<p>` element's box, which spans the input's width, so in two-row
  mode the draft never "fits" and the card never returns, even when empty.
- Fence lines: `.cuiSkin .input p[data-cui-md='fence'|'code']` use
  `margin: 0 -6px`, wider than `.scroll`, so it scrolls sideways.
- Message Markdown (spec 0001 row 69): UserText.tsx builds the source from text
  nodes' `display` and renders MarkdownText `variant="compact"`. The
  message-quotes plugin's rule (dsh-message-quotes quote-rule.ts) turns lines
  starting with "> " into `quote` nodes and its separator text nodes display
  "\n\n" around them as fewer newlines, so the Markdown source loses the line
  breaks; the compact variant draws headings at text size and tight gaps.
- Search: src/client/index.jsx registers `sidebar.session.action` cell
  `claude-ui-search`, whose click looks for
  `[data-sidebar-workspace-header] button[aria-expanded]`, which no longer
  exists. Its row is 34 px tall, the stock nav rows 36 px.
- More: glyph `apps-add-outline` (only the sidebar's More uses it) maps to
  Lucide `grid-2x2-plus` in src/client/icons.json.
- Brand: src/client/index.jsx shadows `sidebar.brand.mark` and
  `sidebar.brand.name` with a window glyph and "dsh". The sidebar top row
  centres at y 36 while the conversation header's buttons centre at y 24.
- Header: the last button ("Open right sidebar") ends at x 1604 in a 1600 px
  window.
- Session panel: the session-panel copy docks only when the conversation body
  is at least content width (760) + 16 + 16 + 40 + 8 + 300 px wide
  (SessionPanel.module.css `.dockProbe`), about a 1420 px window with the
  sidebar open; narrower, it is an overlay card.
- Code colours: CodeBlock (ui-primitives) highlights only once an
  IntersectionObserver sees the block; in the headless test browser no block
  gets highlight markup, in replies or messages, with the plugin on or off.

## 4. Goals / Non-goals

**Goals**

- Items 1, 2, 4, 5, 6, 7 (padding) and 9 fixed and checked live (P1).
- A canvas with options for the view switch and a docked panel at every wide
  width (P2), built after the owner picks.

**Non-goals**

- A working Search: the owner agreed to drop it for now and come back later.
- Syntax colours in message code until the owner confirms agent replies show
  them in their browser (then it is a P1 follow-up or a new phase).

## 5. Design

### 5.1 Composer (P1)

- Hairline at rest: `.cuiCard::before` always carries
  `box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent)`;
  focus raises it to 22%.
- Two-row switch: the one-line width is measured from the text itself: the
  right edge of the rightmost text node or chip on the line, minus the input's
  content left edge; an empty draft measures 0. Everything else of spec 0001
  row 71 stays.
- Fence lines: no negative margin; the shading starts at the line's own edge,
  padding 0 10px.

### 5.2 Markdown in the owner's messages (P1)

- The Markdown source takes each `text` and `quote` node's original text (not
  its display text), so line breaks and "> " quotes reach the renderer;
  every other node stays a placeholder with a portal (spec 0001 row 69).
- MarkdownText renders with the default `body` variant, the one agent replies
  use; the bubble keeps its own text colour. The compact overrides go.

### 5.3 Sidebar and header (P1)

- Remove the `claude-ui-search` cell. Nav rows keep dsh's own 36 px rows,
  which are then evenly spaced.
- `apps-add-outline` maps to Lucide `ellipsis`.
- Remove the `sidebar.brand.mark` and `sidebar.brand.name` cells, so dsh's own
  mark and name show. The sidebar's top row is 48 px tall with the brand and
  the collapse button centred on it, level with the header's buttons.
- The conversation header gets 12 px end padding on wide screens.

### 5.4 View switch and docked panel (P2)

Canvas first with options; spec rows follow the owner's pick. The owner
picked (2026-12-20): view switch A, the dropdown; panel A, docking down to a
480 px transcript with the floating card below that; and the resize handle.

- **View switch.** On wide screens the header's tab strip and its ⋯ become
  one quiet button with the active view's name and a chevron. Its menu is
  dsh's own views menu (`conversation.session.header.views.actions`, which
  entry-customization fills): every view with a check on the active one,
  then Browse other plugins and Create your plugin. The conversation copy's
  `ConversationSession.tsx` passes all views to that menu instead of the
  folded ones; pinning has no place in a dropdown, so saved pins stay stored
  and unused. Without the menu's provider the stock tabs stay.
- **Docking floor.** dsh docks the panel only when the full transcript width
  fits beside it, so a wide or dragged transcript keeps it a card on any
  laptop (the owner never saw it docked on a 1728 px MacBook window). The
  session-panel copy's dock probe tests `min(content width, 480px)` instead;
  while the panel reserves its gutter, the plugin's content-width rule narrows
  the transcript and composer to what is left (never below 480 px).
- **Resize.** A drag handle on the docked panel's start edge sets its width,
  260–420 px, kept in localStorage; the probe, the reserve, and the overlay
  card all read the same `--panel-min-width`.

## 6. Tests

- npm test (build check, client unit tests, Markdown parser test).
- Live, headless Chromium on profile claude-ui: the two-row switch going to two
  rows and back (Shift+Enter then Backspace, and select-all then Backspace),
  fence typing without sideways overflow, bubble rendering of the Greeting
  session's messages, nav row rectangles, header end padding, brand rectangle.
- Plugin off and on restores stock.

## 7. Out of scope

- Search: dropped (owner, 2026-12-20).
- Item 3 until the owner confirms where colours show.

## 8. Risks

- Removing the brand cells shows dsh's DeepSeek mark: it is dsh's own brand,
  which spec 0001 row 6 allows.
- `body` variant headings in a bubble are as large as in replies; that is what
  the owner asked for.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Fixes the owner named.** No canvas. Items 1, 2, 4, 5, 6, 7
  (padding), 9.
- **P2 — View switch and docked panel.** Canvas with options, then the build.
