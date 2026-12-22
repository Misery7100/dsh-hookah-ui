# dsh-hookah-ui

A quiet, neutral dark and light theme for the [dsh](https://www.npmjs.com/package/@deepseek-ai/dsh)
web client. Unofficial; not made by or affiliated with DeepSeek.

- Neutral palettes, system UI fonts and Lucide icons, in light and dark.
- A two-line session sidebar with status dots, pins in the corner, and child
  sessions nested under their parent.
- A one-row conversation header, a narrower transcript and quieter tool groups.
- A composer that stays one line until the draft wraps or holds a list, quote,
  heading or code block, with Markdown shown as you type it and its chips on a
  row underneath.
- Your own messages rendered as Markdown; a question card in the conversation.
- The session panel as a column beside the transcript that docks and resizes.
- A line at the end of the conversation while subagents, background jobs or other
  work run in the background.
- A hookah mark, a dot-matrix hookah on the new-session screen, and working
  animations that follow what the turn is doing.

Below 768 px dsh keeps its own layout.

## Install

```sh
dsh plugin --profile <profile> add dsh-hookah-ui
```

Then restart dsh for that profile. Turn the theme off with its switch on dsh's
Plugins page, or remove it:

```sh
dsh plugin --profile <profile> remove dsh-hookah-ui
```

It does not combine with another theme plugin that restyles the same tokens,
such as dsh-dream-skin: install one per profile.

## Compatibility

dsh 0.3.0-rc.2 up to (not including) 0.4.0. The composer, session panel,
question card, sidebar and turn work (notice lines, step-group titles, footer
times) come from patched copies of dsh's own client packages (MIT), which
switch on only for the dsh version a release was built for, currently
0.3.0-rc.2. On another version those five parts show stock dsh,
the rest of the theme still applies, and dsh prints at startup:

```text
dsh-hookah-ui: this release's package copies were built for dsh 0.3.0-rc.2, but dsh 0.3.0-rc.3 is running, so the composer, session panel, question card, sidebar and turn work show stock dsh. Update dsh-hookah-ui to a release built for dsh 0.3.0-rc.3.
```

## Develop

```sh
git clone https://github.com/Misery7100/dsh-hookah-ui && cd dsh-hookah-ui
npm install && npm run build      # needs dsh installed (npm root -g, or DSH_ROOT)
dsh plugin --profile <profile> add link:$PWD
npm test                          # fails when a build output or patch is stale
```

- The theme is `src/client/` (CSS scoped under `html[data-hookah-ui]`, icons in
  `src/client/icons.json`).
- Each package copy is a git work tree in `.forks/<package>` made from the
  installed dsh plus `patches/<package>.patch`. Edit its `src/`, run
  `npm run build`, and the patch is rewritten from the work tree's diff.
- After a dsh update, set `config.dsh` in `package.json` to its version and run
  `npm run build`: old work trees move to `.forks/<package>@<old version>` and
  the patches are applied to the new code.
  If it reports `did not apply cleanly`, merge the hunk from the `.rej` file it
  names by hand, delete the `.rej`, and build again.

### Releasing

1. Set `version` in `package.json`; move the Unreleased notes in `CHANGELOG.md`
   under `## [X.Y.Z] - <date>` and update the links at its foot.
2. Commit on main, then `git push origin main vX.Y.Z` after `git tag vX.Y.Z`.

The release workflow checks the tag, runs CI, publishes the tarball CI built to
npm by trusted publishing, and makes a GitHub release from the changelog entry.

Design notes and decisions live in `.telltale/specs/`.

## Licence

MIT. Third-party code (dsh's client packages and what they bundle, Lucide
icons) is listed with its licence in `THIRD_PARTY_NOTICES.md`.
