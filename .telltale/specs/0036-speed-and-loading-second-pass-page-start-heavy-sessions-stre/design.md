# Spec 0036 — Speed and loading, second pass: page start, heavy sessions, streaming, history, loaders and skeletons

- **Status:** 🚧 Built and reviewed 2026-12-23, awaiting the owner's check. P2 from canvas page '0036 · P2 Loading',
  approved 2026-12-23 (1A the window's frame at once, 2A the shape of a conversation, 3A no button, 4A the same shapes
  everywhere).
- **Scope:** The cost of the plugin on every path a person waits for, measured against dsh 0.3.0-rc.2 without it: page
  start, opening a session, paging back through history, a reply being written, and everyday actions with a long history
  loaded. P1 changes nothing one can see. P2 draws what is shown while something loads. Touches the plugin's client and
  server half, the chat, conversation and deliverables copies and `build.mjs`. No contract changes.
- **Related:** spec 0022 (first pass: batched measuring, narrow invalidation), spec 0011 (jump button), spec 0032
  (working animations), spec 0018 (exchange footers).

---

## 1. Summary

A long session stays as quick as a short one. Rows far from the screen sleep, a session's last rows are drawn first, and
nothing asks the whole transcript a question for each word of a reply. On the same history the plugin is now faster than
dsh without it on every path but the page start, where the two are level.

## 2. Motivation

The owner: "Run deep performance audit and optimization for hookah-ui - even over stock dsh if possible. Lazy loading,
skeletons, loaders (history and others), etc. So we polish stuff before 0.4.0."

Measured in Chromium without a GPU, on a session of 160 turns written by a scripted model, medians of several runs:

| Path | dsh alone | before | after P1 |
|---|---|---|---|
| Reply written with the whole history loaded | 14 fps, worst frame 444 ms | 8 fps, 847 ms | 57 fps, 113 ms |
| Open the session: first rows | 129 ms | 231 ms | 94 ms |
| The same at a quarter of the speed | 633 ms | not measured | 399 ms |
| One page of older history | 209 ms | 237 ms | 135 ms |
| One key typed, whole history loaded | 25 ms | 33 ms | 12 ms |
| One screen scrolled, whole history loaded | 222 ms | 290 ms | 40 ms |
| Page start, cold and warm: input usable | 1021 and 534 ms | 1058 and 595 ms | 977 and 583 ms |
| Scripts of the plugin and its copies | 1.8 MB | 3.1 MB | 2.0 MB |

Two faults came up on the way. Coming back to a session left in the middle landed up to 6,000 px off, at the floor in the
worst case; dsh alone is exact. And the elements of the last session shown stayed in memory after it was left.

## 3. Current state

- dsh keeps every row it has loaded in the page. A new row or a word that wraps makes the browser restyle and lay out
  what the change can reach, and several rules make that the whole transcript.
- `ConversationRoot.module.css` asks for four marks with `.scrollBody:has([mark])`, six rules. To answer no, the browser
  walks all rows, once per line a reply gains.
- `src/client/work.js::workCss` set four inherited custom properties on the conversation element per kind of work, so
  each change of kind restyled every element in it. Its observer searched the whole page on each change.
- `ConversationWidthControls.tsx` and `ConversationContent.tsx` measure the conversation's width after the rows' own
  layout effects ran. Until then the width is 0 and the column 320 px, the smallest our formula allows (680 px in dsh).
- `lib/client.js` and the copies were not minified; dsh's own bundles are.

## 4. Goals / Non-goals

**Goals**

- Long sessions faster than in dsh without the plugin, and no other path slower beyond the spread between runs.
- Nothing visible changes in P1.
- A left session leaves nothing in memory.

**Non-goals**

- A virtual list. dsh's scroll memory, turn navigator, find in page and text selection all read real rows; sleeping rows
  give most of the gain and keep every row real.
- Splitting parts of our bundles off to load later. What is large in them is the editor (340 KB) and dsh's dictionaries
  (520 KB), both needed by the first screen and the same size in dsh alone. Charts and art of ours are about 40 KB.
- dsh's own start: about 500 ms go to one script with all plugins, which the plugin cannot change.

## 5. Design

### 5.1 The transcript

`chat/sleeping-rows.ts::sleepRows` watches the rows with one `IntersectionObserver`, 150% of a screen above and below.
A row outside gets `data-hui-far` and its measured height in `--hui-far`; `styles.css` answers with
`content-visibility: auto` and that height as `contain-intrinsic-height`. The last 12 rows never sleep. A sleeping row
wakes when something in it changes, except the age in its footer. Sleeping rows are observed only for 1.5 s after a
scroll, since comparing a thousand rows costs 86 ms a second. Browsers without `overflow-anchor` (Safari) wake every row
when the width or the text size changes and measure again after 400 ms.

`chat/last-rows-first.ts::useLastRowsFirst` gives the flow the last 32 entries for the first paint and all of them in a
transition after it, when there are more than 64, the reader comes to the end, and the 32 fill one and a half screens.

### 5.2 What asks the page

- `skeleton/scroll-marks.ts::watchMarks` writes `data-hui-marks` on the scrollport (`moving`, `overscroll`, `anchor`,
  `overlay`) and `data-hui-overlay` on the body and the View. The six rules read those.
- `work.js` looks at the last 24 rows only, and `workCss` sets a kind's properties on the four elements that draw it.
- The jump button carries `data-hui-bottom` and its slot `data-hui-bottom-slot`; rules that ended in `button` were tried
  on every button of the transcript.
- `relative-clock.ts` has one 30 s timer for all footers instead of one each.

### 5.3 Widths and memory

`ConversationContent.tsx` starts a conversation's body with the three width properties the last one had. What differs is
measured as before. In `measure-batch.ts` the shared observer's callback stands outside `measureOnResize`, whose scope
would keep the first row it was made for; `work.js` holds the flow and the composer by `WeakRef`.

### 5.4 Page start

`build.mjs::minify` minifies the finished bundles, scripts and styles, with class names kept. The start screen's art is
attached when the browser is idle, at the latest after 500 ms; its lettering is drawn for the first puff that needs it,
and frames are asked for only when one is due: 24 a second during a puff, 12 at rest.

### 5.5 The page's first frame (P2)

`splash.mjs::splashRows` builds three rows for dsh's index page into `lib/splash.json`: a style, the parts (sidebar, mark
with name, input field, words) and a script. `index.js` puts them first into the table of `webserver/index-inject`, so
they are drawn before dsh's own scripts hold the page back. The colours are the tokens of `styles.css`, taken at build
time as `light-dark(light, dark)`; dsh's head style sets `color-scheme` from the saved theme.

`src/client/frame.js` writes the frame to localStorage `dsh-hookah-ui.frame` when the page is left: the window's size, the
sidebar's width, the mark's place, the input field's box and corner. `src/splash/place.js::place` moves it to the size the
window has now, or uses dsh's own measures (sidebar 280 px, a rail of 56 px below 1024 px, none below 768 px).

`src/splash/page.js` lifts the frame, in 160 ms, once the input field stands where the frame drew it, at the latest 700 ms
after the interface came. dsh draws its start screen for about 130 ms before the last session; the frame covers that jump.
When dsh's own start screen drops its ring to say what failed, the frame goes at once. After five seconds it says
'Loading plugins…', dsh's words.

### 5.6 Shapes for what loads (P2)

One element with `data-hui-ghosts` (`talk`, `older`, `diff`) is one shape: `--dsw-alias-bg-skeleton` seen through an SVG
mask, its words kept for screen readers. `styles.css` draws all of them, and does the same to two places of packages that
are not copied: the file list (`[data-files-row="loading"]`) and the balances of the account page. The token gets one
value for all of dsh's own shapes too: white at 5.6 %, black at 7 %.

- Opening a session: `ChatView.tsx` shows `talk` at the end of the transcript, over the input field, while `openState` is
  `loading`.
- Older messages: the block above the first message keeps one height while there are more, so nothing moves. It shows
  `older` while a page loads or waits to be put in, and 'Earlier messages did not load' with 'Try again' after a failure.
  dsh loads the next page two screens before the top, so an idle block is only seen when the loaded messages do not fill
  the screen, where scrolling cannot ask for more. There it has dsh's 'Load earlier' button.

## 6. Tests

`test/splash.test.mjs`: where the first frame's parts stand, and that the rows come first and in the tokens' colours. The
frame against the interface it gives way to, and every loading state, are checked in a browser with a server that is held.

`test/speed.test.mjs`: which rows sleep and wake, no `:has()` on the transcript's ancestors in the conversation copy,
bundles minified with class names kept. `test/work.test.mjs` covers the search among the last rows. Speed, scroll
position, find in page, turn jumps, resizing, coming back and memory are checked in a browser against dsh without the
plugin; those scripts are not in the repository, since they need a private dsh home with a scripted model.

## 7. Out of scope

- A narrower window moves the reader's place by some hundred pixels in a long history. dsh alone moves it by thousands.

## 8. Risks

- `content-visibility` clips what a row paints outside its box. Only rows more than one and a half screens away have it.
- The first paint of a session shows 32 rows. dsh drops a jump to a loaded turn whose row is not drawn, so a press or a key
  draws every row before it arrives.
- The marks on the scrollport are written by script. A View that sets one from its own state, later than its first
  effects, gets the layout a moment after it asked; no View of dsh does.

- The frame remembers one window. With two open, a reload can draw the other one's place for the input field; it lifts
  after 700 ms at most.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Nothing one can see.** Rows 1 to 10.
- **P2 — What is shown while something loads.** The page start, opening a session, older history, files, changes and the
  account page. Rows 11 to 15.
