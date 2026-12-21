# Spec 0012 — Composer Markdown: hidden markers, block shortcuts and code colours

- **Status:** ✅ Built 2026-12-21 — P1 canvas (owner picked row 9 C, row 10 A), P2 hidden markers and code colours, P3 owner's round (Backspace removes markup, lists continue, ArrowDown leaves code)
- **Scope:** How the wide composer (768px and wider) shows the Markdown you
  type: block markers (`> `, `# `, `- `, `1. `) and inline markers (`**`, `_`,
  `` ` ``) are hidden instead of dimmed, Backspace brings a block marker back as
  text, a code fence becomes a block on Shift+Enter, and code lines get dsh's
  syntax colours. The draft's text never changes: what is sent is what is
  typed, as in spec 0001 P10. Modules touched: the conversation copy's editor
  (`input/editor/markdown.ts`, `markdown-parse.ts`, `keymap.ts`, a small React
  bridge in `DraftEditor.tsx`) and its `InputBar.module.css`. No contract
  changes. Narrow screens keep plain text (spec 0001 row 36).
- **Related:** spec 0001 P10 and rows 72-74 (live Markdown as built); spec
  0001 row 36 (wide-only shapes); owner review 2026-12-21 with two screenshots.

---

## 1. Summary

Typing `> ` turns the line into a quote and the marker disappears; Backspace
at the start of that line brings `> ` back as plain text. Headings and lists
work the same. `` ```js `` stays as typed until Shift+Enter, which opens a code
block labelled "js" with its closing fence added; its lines take the same
colours as code in agent replies and are not spell-checked. Inline markers show
only while the caret is inside their span.

## 2. Motivation

Owner, 2026-12-21: "when typing I still see markup symbols, syntax highlight
doesn't work". Screenshots: `>quote` shows the `>`; a `` ```js `` block shows
both fences and plain, spell-checked code. The owner asked for block shortcuts
(`> `, `# `, `` ```lang `` + Shift+Enter) with Backspace returning to the raw
marker, and accepted keeping the draft as plain Markdown (option A) over a
rich-text editor (option B: new Lexical packages, a Markdown conversion on
send that can change the sent text, risk to the @-reference and command
chips).

## 3. Current state

- The composer is a Lexical plain-text editor (`input/editor/runtime.ts`,
  `registerPlainText`); each line is a paragraph (Shift+Enter inserts one,
  `keymap.ts:326-331`); the projection joins paragraphs with `\n`.
- `markdown-parse.ts`: `lineKinds()` classifies lines (p, h1-h3, li, quote,
  fence, code; an unclosed fence shades every line after it), `leadLength()`
  the block marker's length, `inlineRuns()` the inline runs with flags b, i, c
  and m (marker).
- `markdown.ts`: a RootNode transform re-splits plain text nodes into runs with
  inline styles of `--hui-md-*` references; an update listener sets
  `data-hui-md` and `data-hui-md-edge` on paragraph elements. Markers get
  `color: var(--hui-md-mark)`: dimmed, never hidden. Fence and code lines are
  one plain run each: no colours.
- `InputBar.module.css:620-690`: the `--hui-md-*` values and the per-kind
  paragraph styles (heading sizes, quote bar, code shading and edges), wide
  composer only.
- dsh's highlighter: primitives `useCodeHighlighter(language)` (public
  `/client` entry, `code-highlighting.ts`) returns `code => HighlightSpan[][]`
  (`{ text, style }`, colours as `--shiki-token-*` variables), `undefined`
  while a lazy grammar loads; it re-renders once the grammar arrives. The copy
  can only use the `/client` entry: `build.mjs` shares nothing else at run
  time, so importing `highlight.ts` directly would bundle a second shiki.
- `QuoteNode.tsx` is dsh's quoted-selection chip, unrelated to Markdown quotes.

## 4. Goals / Non-goals

**Goals**

- No Markdown marker is visible unless you are editing it.
- Code in the composer looks like code in the conversation.
- The sent text stays exactly what was typed.

**Non-goals**

- A rich-text editor or a Markdown conversion on send (option B, declined).
- Tables, links, images, strikethrough, nested lists: they stay plain text.
- Narrow screens: plain text, as today.

## 5. Design

### 5.1 Hidden, not removed

A marker stays in the text; its run is styled to take no space (zero font
size). The caret never rests inside a hidden marker: a selection that lands
there moves to the marker's end, and ArrowLeft from the first visible
character goes to the previous line's end.

### 5.2 Blocks

A line that is a heading, list item or quote hides its marker as soon as the
marker is complete, also on the line you are typing. Bullets draw a "•";
ordered items keep their number as text. Backspace with the caret right after
a hidden marker reveals the line (raw text, no block look) instead of deleting;
the line stays raw while the caret is on it and is shown as a block again when
the caret leaves, if it still is one.

### 5.3 Code

A `` ```lang `` line is plain text until Shift+Enter at its end, which adds an
empty code line (the caret) and a closing fence. Fence lines render as the
block's edges: the opening one shows only the language, the closing one
nothing. Code lines take dsh's colours for that language and `spellcheck`
off. A React bridge in `DraftEditor.tsx` holds one `useCodeHighlighter` per
language present in the draft and re-runs the transform when a grammar loads.

### 5.4 Inline

`**`, `*`, `_` and `` ` `` markers hide unless the caret is inside their span or
touching it; then they show dimmed, as today.

### 5.5 P1 — canvas

Page '0012 · P1 Composer Markdown' on the design canvas: the real composer
with prototype content, dark and light. The owner settles the open rows.

## 6. Tests

Unit tests on the pure parts (`markdown-parse.ts`: which lines are blocks,
marker spans, fence pairing). Live checks at 1600×1000: typing each shortcut,
Backspace reveal, arrow keys and clicks around hidden markers, a JS and a
Python block coloured, the sent text byte-equal to what was typed.

## 7. Out of scope

- Markdown inside chips and @-references: left alone, as today.

## 8. Risks

- Caret movement around zero-width text differs between browsers; the snap
  rule (5.1) is checked in Chrome only, the owner's browser.
- A lazy grammar colours a block a moment after it is opened.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — canvas.** The look of every state; settles the open rows.
- **P2 — build.** Every row, unit tests and live checks.
- **P3 — owner's round (2026-12-21).** Backspace removes a block's markup instead of showing it raw; lists continue on Shift+Enter and switch the composer to two rows; ArrowDown leaves a code block in one press and the closing fence never holds the caret; a fence with no language opens as `plaintext`; the caret shows on a line that holds only its marker. Rows 4, 5, 9 and 11 amended; rows 13 to 18 added.
