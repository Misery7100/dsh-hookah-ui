# dsh-hookah-ui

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
`npm root -g`, or set `DSH_ROOT` to the folder of the `@deepseek-ai/dsh` package. Remove with `dsh plugin --profile <profile> remove dsh-hookah-ui`.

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
`dsh-client-ui-session-panel` (session panel), `dsh-client-ui-user-questions`
(question card) and `dsh-client-ui-workspace` (sidebar sessions, with child
sessions nested one level under the session dsh records as their parent).

- `npm run build` copies the package from the installed dsh into `.forks/<package>`
  (a git work tree whose one commit is dsh's code), applies
  `patches/<package>.patch`, and builds `forks/<package>`.
- Edit the copy in `.forks/<package>/src`, then run `npm run build`: the patch is
  rewritten from the work tree's diff.

### After a dsh update

A copy runs only while dsh is the version it was built from; otherwise that
package shows stock dsh. At startup the plugin says so in dsh's output:

```text
dsh-hookah-ui: the package copies were built for dsh 0.3.0-rc.2, but dsh 0.3.0-rc.3 is running, so the composer, session panel, question card and sidebar show stock dsh. Run npm run build in /path/to/dsh-hookah-ui, then restart dsh.
```

1. Run `npm run build` in this folder. Each old work tree moves to
   `.forks/<package>@<old version>` and the patch is applied to the new code.
2. If it prints `did not apply cleanly`, open the `.rej` file it names in
   `.forks/<package>`, make that change by hand in the file next to it, delete
   the `.rej`, and run `npm run build` again. The patch in `patches/` stays as
   it was until the build succeeds. Packages before the failing one are
   already rebuilt; the rest keep stock dsh until then.
3. Run `npm test`, then restart dsh.

## Develop

```sh
npm test    # fails when lib/client.js, a copy, or a patch is stale, then runs the tests
```
