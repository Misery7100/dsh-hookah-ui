<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Misery7100/hookah-harness/main/.github/assets/banner-dark.svg">
    <img src="https://raw.githubusercontent.com/Misery7100/hookah-harness/main/.github/assets/banner-light.svg" alt="Hookah Harness">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/Misery7100/hookah-harness/actions/workflows/ci.yml"><img src="https://github.com/Misery7100/hookah-harness/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://www.npmjs.com/package/hookah-harness"><img src="https://img.shields.io/npm/v/hookah-harness?color=c4633f" alt="npm version"></a>
  <a href="#compatibility"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FMisery7100%2Fhookah-harness%2Fmain%2Fpackage.json&amp;query=%24.config.dsh&amp;label=dsh&amp;color=c4633f" alt="dsh version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-green" alt="Licence: MIT"></a>
</p>

A quiet, neutral dark and light theme for the [dsh](https://www.npmjs.com/package/@deepseek-ai/dsh)
web client. Unofficial; not made by or affiliated with DeepSeek.

- Neutral palettes, the [Allo](https://github.com/joshpuckett/allo) typeface and
  Lucide icons, in light and dark, with GitHub's Octicons for pull requests.
- A two-line session sidebar with status dots, pins on the second line, and child
  sessions nested under their parent.
- A one-row conversation header, a narrower transcript and quieter tool groups.
- A composer that stays one line until the draft wraps or holds a list, quote,
  heading or code block, with Markdown shown as you type it and its chips on a
  row underneath.
- Your own messages rendered as Markdown; a question card in the conversation.
- Interactive replies: charts, sortable tables, steps and forms the
  agent draws inside a reply. Settings, General, Interactive replies says when:
  "When useful", "When I ask" or "Off".
- The session panel as a column beside the transcript that docks and resizes,
  with every file the agent delivered in the session and everything it worked
  from.
- Made for [Open Artifacts](https://www.npmjs.com/package/dsh-open-artifacts):
  with that plugin installed, its canvases, slides and documents open beside the
  chat like a part of the app. They come through dsh's own port, so a dsh you
  reach over a forwarded port (`ssh -L`) needs no second one. Open it there as
  `localhost` or `127.0.0.1`, or [give them names](#artifacts-from-another-device)
  if you open dsh under a domain of yours.
- A line at the end of the conversation while subagents, background jobs or other
  work run in the background.
- A new-session screen that lists what waits for you, what ended since you were
  here and what comes next, and takes the answer to a simple question.
- Mr. Coal, a block of hookah coal: the logo, and the one on the input field who
  shows how your sessions are. In a session its subagents sit beside him as small
  coals. A small moving picture shows what the turn is doing: a breath of smoke
  while it thinks, rings while a command runs, lines while it reads, loops while it
  writes, small coals for subagents and a question mark while it waits for you.

Windows under 768 px get the same look with the sidebar as a drawer; phones, under 480 px, have a layout of their own.
Added to a phone's home screen, dsh opens as an app with Mr. Coal as its icon.

## Install

```sh
dsh plugin --profile <profile> add hookah-harness
```

Then restart dsh for that profile. Turn the theme off with its switch on dsh's
Plugins page, or remove it:

```sh
dsh plugin --profile <profile> remove hookah-harness
```

It does not combine with another theme plugin that restyles the same tokens,
such as dsh-dream-skin: install one per profile.

## Artifacts from another device

An artifact is a page with code an agent wrote. Browsers keep pages apart by
address, so neither dsh nor another artifact may share one with it. On this
computer and through a tunnel that takes care of itself. If you open dsh under a
web address, for example over Tailscale, artifacts need addresses of their own
there: names below a domain of yours. One port is enough for everything, and it
is set up once. Without a domain, use a tunnel, such as `ssh -L`.

You need `dsh.example.com` for dsh itself and `*.dsh.example.com` for artifacts,
both leading to your computer, a certificate for both, and a web server that
hands every request on to dsh's port (3080 here). Tell the plugin in
`~/.dsh/profiles/<profile>/cordis.patch.yml` and restart dsh; if the file has a
`hookah-ui` entry already, add the line to its `config`:

```yaml
- id: hookah-ui
  config:
    artifactNames: "*.dsh.example.com"
```

With Tailscale, point both DNS records at your computer's Tailscale address, so
that only your own devices reach it. [Caddy](https://caddyserver.com) with the
plugin of your DNS provider gets the certificate without being reachable from the
internet:

```text
https://dsh.example.com:8443, https://*.dsh.example.com:8443 {
	bind 127.0.0.1
	tls {
		dns cloudflare {env.CF_API_TOKEN}
	}
	reverse_proxy 127.0.0.1:3080
}
```

```sh
tailscale serve --bg --tcp=443 tcp://127.0.0.1:8443
dsh --profile web --trusted-host dsh.example.com
```

- Use a domain that holds nothing else you sign in to. To a browser, all of it is
  one site with the artifacts.
- Another web server has to let in only these names and send `X-Forwarded-For`,
  as Caddy does. By that the plugin tells it from a browser on this computer.
- Open dsh as `https://dsh.example.com`. After you changed the setting, load a
  page that was open already once more.
- Two dsh can share the domain: give the second one `dev.dsh.example.com` and
  `artifactNames: "dev-*.dsh.example.com"`, and have the web server tell them
  apart by the start of the name. Both need this plugin and the setting: it also
  keeps the artifacts of one out of the other.
- If a device does not find the name, its router or DNS filter may block public
  names that lead to private addresses. Let that device ask another DNS server
  for the domain, in Tailscale under DNS, Nameservers, Restrict to domain.
- Your sign-in to dsh counts there too, and ends when you sign out of dsh. A
  page that is open at that moment shows changes until you close it.
- Keep it inside your own network, as you keep dsh. Do not hand dsh's port on as
  plain TCP to people you do not trust: the artifacts would not ask them to sign
  in.
- A web page made by an agent can set cookies for your domain, though it cannot
  read yours. If dsh answers 431 or asks you to sign in again and again after you
  opened one, delete the cookies of that domain.

## Compatibility

dsh 0.3.0-rc.2 up to (not including) 0.4.0. The composer, session panel,
question and approval cards, sidebar and turn work (notice lines, step-group titles, footer
times, the list of edited files), a phone's model menu and the tab that shows Open
Artifacts come from patched copies of dsh's own client packages (MIT), which switch on only for the dsh
version a release was built for, currently 0.3.0-rc.2. On another version those
parts show stock dsh, an answer you press in an interactive reply shows as its
plain text, the rest of the theme still applies, and dsh prints at startup:

```text
hookah-harness: this release's package copies were built for dsh 0.3.0-rc.2, but dsh 0.3.0-rc.3 is running, so the composer, session panel, question and approval cards, sidebar, turn work and model menu show stock dsh. Update hookah-harness to a release built for dsh 0.3.0-rc.3.
```

## Licence

MIT. Third-party code (dsh's client packages and what they bundle, Lucide
and Octicons drawings) is listed with its licence in `THIRD_PARTY_NOTICES.md`.
