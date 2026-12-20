# dsh-claude-ui

A dsh 0.3.x plugin that reskins the dsh web client: neutral dark and light
palettes, system UI fonts, a two-line session sidebar, and a one-row
conversation header with a narrower transcript and quieter tool groups, and a
composer that stays one line until the draft wraps (then + and send move under
the text), with its chips on a meta row underneath, and the session
panel as a full-height column beside the transcript. The home screen uses the
same composer; menus, tooltips, toasts, dialogs and Settings get solid fills,
hairlines and smaller corners, and links and focus rings take the accent.
Icons are drawn from Lucide under Light, Dark and System; a theme that brings
its own icons keeps them. Markdown shows as you type it (headings, bold,
italic, inline code, lists, quotes, shaded code fences, with the markers kept
and dimmed; the text sent is what you typed; Shift+Enter and paste make one
paragraph per line), and your own messages render as Markdown with dsh's
renderer, references kept as chips.
Below 768 px dsh keeps its own layout.

Design and decisions: spec 0001 (the look) and spec 0002 (owner feedback round 2:
no Search row for now, dsh's own DeepSeek Harness brand, 32 px nav rows, a view
dropdown in the header, and a session panel that docks down to a 480 px transcript
and resizes from 260 to 420 px by its left edge) under `.telltale/specs/`
(`telltale show 1`, `telltale show 2`).

## Install

```sh
npm install && npm run build      # builds lib/client.js and the package copies in forks/
dsh plugin --profile <profile> add link:$PWD
```

Restart dsh for that profile. `npm run build` needs dsh installed: it finds it with
`npm root -g`, or set `DSH_ROOT` to the folder of the `@deepseek-ai/dsh` package. Remove with `dsh plugin --profile <profile> remove dsh-claude-ui`.

## Not compatible with dsh-dream-skin

Both plugins rebind the same `--dsw-*` theme tokens. Install one or the other in a
profile, not both.

## Icons

`src/client/icons.json` maps each dsh icon glyph to a Lucide icon (`"name:fill"`
paints it solid, `null` keeps dsh's drawing). `npm run build` reads the drawings
from `lucide-static` and fails on an unknown glyph or Lucide name. At runtime the
plugin swaps the drawings inside dsh's icon sprite and puts dsh's back when it is
turned off. Lucide's licence is in `THIRD_PARTY_NOTICES.md`.

## Package copies

Where dsh's layout does not fit, the plugin runs its own copy of a dsh client
package (MIT): `cordis.patch.yml` disables the stock row and loads
`./forks/<package>` instead. The copy keeps the package name, so other plugins
still find it. Turning the plugin off brings the stock package back. Copies:
`dsh-client-ui-conversation` (header, composer, home screen),
`dsh-client-ui-session-panel` (session panel) and `dsh-client-ui-user-questions`
(question card).

- `npm run build` copies the package from the installed dsh into `.forks/<package>`
  (a git work tree whose one commit is dsh's code), applies
  `patches/<package>.patch`, and builds `forks/<package>`.
- Edit the copy in `.forks/<package>/src`, then run `npm run build`: the patch is
  rewritten from the work tree's diff.
- After a dsh update, run `npm run build` and restart dsh. The old work tree moves
  to `.forks/<package>@<old version>`, the patch is applied to the new version, and
  the build stops on a conflict: fix it in `.forks/<package>`, then build again.

## Develop

```sh
npm test    # fails when lib/client.js, a copy, or a patch is stale, then runs the tests
```
