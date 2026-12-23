<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Misery7100/dsh-hookah-ui/main/.github/assets/banner-dark.svg">
    <img src="https://raw.githubusercontent.com/Misery7100/dsh-hookah-ui/main/.github/assets/banner-light.svg" alt="Hookah Harness: neutral dark and light reskin of the dsh web client">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/Misery7100/dsh-hookah-ui/actions/workflows/ci.yml"><img src="https://github.com/Misery7100/dsh-hookah-ui/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://www.npmjs.com/package/dsh-hookah-ui"><img src="https://img.shields.io/npm/v/dsh-hookah-ui?color=c4633f" alt="npm version"></a>
  <a href="#compatibility"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FMisery7100%2Fdsh-hookah-ui%2Fmain%2Fpackage.json&amp;query=%24.config.dsh&amp;label=dsh&amp;color=c4633f" alt="dsh version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-green" alt="Licence: MIT"></a>
</p>

A quiet, neutral dark and light theme for the [dsh](https://www.npmjs.com/package/@deepseek-ai/dsh)
web client. Unofficial; not made by or affiliated with DeepSeek.

- Neutral palettes, system UI fonts and Lucide icons, in light and dark, with
  GitHub's Octicons for pull requests.
- A two-line session sidebar with status dots, pins in the corner, and child
  sessions nested under their parent.
- A one-row conversation header, a narrower transcript and quieter tool groups.
- A composer that stays one line until the draft wraps or holds a list, quote,
  heading or code block, with Markdown shown as you type it and its chips on a
  row underneath.
- Your own messages rendered as Markdown; a question card in the conversation.
- Interactive replies: charts, sortable tables, steps, choices and forms the
  agent draws inside a reply. Settings, General, Interactive replies says when:
  "When useful", "When I ask" or "Off".
- The session panel as a column beside the transcript that docks and resizes,
  with every file the agent delivered in the session and everything it worked
  from.
- Made for [Open Artifacts](https://www.npmjs.com/package/dsh-open-artifacts):
  with that plugin installed, its canvases, slides and documents open beside the
  chat like a part of the app. They come through dsh's own port, so a dsh you
  reach over a forwarded port (`ssh -L`) needs no second one. Open it there as
  `localhost` or `127.0.0.1`. Behind a web proxy such as `tailscale serve`
  artifacts stay closed. Do not hand dsh's port on as plain TCP to people you
  do not trust: the artifacts would not ask them to sign in.
- A line at the end of the conversation while subagents, background jobs or other
  work run in the background.
- A hookah mark, a dot-matrix hookah on the new-session screen, and working
  animations that follow what the turn is doing.

Windows under 768 px get the same look with the sidebar as a drawer; phones, under 480 px, have a layout of their own.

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
question and approval cards, sidebar and turn work (notice lines, step-group titles, footer
times, the list of edited files) and a phone's model menu come from patched
copies of dsh's own client packages (MIT), which switch on only for the dsh
version a release was built for, currently 0.3.0-rc.2. On another version those
parts show stock dsh, an answer you press in an interactive reply shows as its
plain text, the rest of the theme still applies, and dsh prints at startup:

```text
dsh-hookah-ui: this release's package copies were built for dsh 0.3.0-rc.2, but dsh 0.3.0-rc.3 is running, so the composer, session panel, question and approval cards, sidebar, turn work and model menu show stock dsh. Update dsh-hookah-ui to a release built for dsh 0.3.0-rc.3.
```

## Licence

MIT. Third-party code (dsh's client packages and what they bundle, Lucide
and Octicons drawings) is listed with its licence in `THIRD_PARTY_NOTICES.md`.
