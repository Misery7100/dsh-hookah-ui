# Spec 0041 — One way in: Open Artifacts through dsh's own port, in our colours

- **Status:** ✅ P1 and P4 built 2026-12-24, released in 0.5.0. P2 (addresses, then ports) was built and taken out again the same day, before any release: rows 18 to 30 and 5.6 are history. 5.7 is the plan of P4; what was built is in the rows that replace 32. P3 (other plugins) when the owner names one
- **Scope:** The pages of `dsh-open-artifacts` come to the browser through dsh's own port, so a forwarded dsh needs no
  second port, and take Hookah Harness's colours on the way. A new server module (`gateway.js`, wired in `index.js`), its
  stylesheet (`artifacts.css`), the Browser tab's copy (the address a page is loaded from) and the chat copy (links to
  artifacts). Phase 1 is a dsh opened as `localhost` or `127.0.0.1`, on this computer or through a tunnel; phase 2 is
  Tailscale's HTTPS name. New reliance: that plugin's port file and the names its server gives its pages.
- **Related:** spec 0040 (the tab, its rows 5, 9, 10, 14), spec 0024 (the palette), spec 0001 rows 2, 3 and 8.

---

## 1. Summary

dsh's port passes requests for names under `<key>.localhost` on to the artifact server of this computer. The Browser tab
loads an artifact from there instead of from port 4800. The key is known only to a page of the signed-in owner.

## 2. Motivation

The owner opens dsh through a forwarded port or Tailscale ("This is main case"). Artifacts came from
`http://127.0.0.1:4800`, which on the owner's laptop is the laptop: "127.0.0.1 refused to connect". Its styles were out
of reach too: "Which means we can't adjust it's style to match hookah harness ones?" A workaround for each plugin with a
server of its own would repeat this; the owner asked for "kinda redirects to installed plugins from dsh port".

## 3. Current state

Found with `dsh-open-artifacts` 0.35.0 and dsh 0.3.0-rc.2, partly by a trial:

- Its server listens on 127.0.0.1 only, on the port in `daemon.json` of its home (`OPEN_ARTIFACTS_HOME`, else
  `~/.agents/open-artifacts`). It asks for no sign-in: who reaches the port is trusted, if the `Host` and `Origin` are its own.
- It uses several origins on that one port: its pages on `127.0.0.1`, `localhost` or `[::1]`, editors on
  `<label>.type.localhost`, an artifact's own pages on `art_….frame.localhost`. It takes the port for these from `Host`.
- `frame-host/client/shell.js`, around artifacts of the kind Page, accepts only `127.0.0.1`, `localhost` or `[::1]` as
  the page around it (`LOCAL_ORIGIN`).
- Its colours are 15 custom properties, `--open-artifacts-*`, set for light on `:root` and for dark on
  `:root[data-theme=dark]` and, without a `data-theme`, by the system's scheme.
- dsh's `webserver/request` event hands a plugin every HTTP request before dsh's routes and before its sign-in check.
  WebSocket upgrades of a path nobody registered are closed before any plugin sees them.
- dsh fills its page through `webserver/index-inject`, which names the peer the page speaks for.
- Browsers resolve every name under `.localhost` to the computer they run on, and treat each as an origin of its own.

## 4. Goals / Non-goals

**Goals**

- Forwarding dsh's port alone is enough, whatever port it has on the other side.
- An artifact's page never shares dsh's origin: dsh can run commands.
- dsh's port gives nobody more than a signed-in owner already has.
- What a person or an agent put in an artifact is passed on byte for byte.

**Non-goals**

- Other plugins with servers of their own: phase 3, when the owner names one. No setting for ports until then: a name
  that leads to any port of this computer would open every local service to a page in the frame.
- Changing that plugin's files or its settings.

## 5. Design

### 5.1 Names

`open-artifacts.<key>.localhost`, `<label>.type.<key>.localhost` and `<id>.frame.<key>.localhost`, on the port the
browser used. They stand for `127.0.0.1`, `<label>.type.localhost` and `<id>.frame.localhost` on the artifact server. A
name of another form, or with another key, is not ours: dsh answers as it would without us.

### 5.2 The key

128 random bits as 32 hex digits, made once and kept in `<dsh home>/hookah-ui/gateway-key`, mode 0600, so that what the
pages keep in the browser (the place of a toolbar, a panel's width) outlives a restart. The page gets it as the global
`__HOOKAH_UI_GATEWAY__` only when its peer's principal is the owner.

### 5.3 Passing on

Method, path, body and headers go as they came, with `Host`, `Origin` and `Referer` turned back into the server's names,
and without `Cookie` and `Authorization`. In the answer the server's names are turned into ours: in every header, and in
the body of its own pages and answers (HTML, JSON and `shell.js`). Never in a file of an artifact: nothing from
`<id>.frame.localhost`, and no `/_api/file`. The server gone: status 502 and a line of text.

### 5.4 Colours

`artifacts.css` sets the 15 properties to values of our palette, light and dark. It is added at the end of `<head>` of
its page and of the editors' own pages, not to anything an artifact is made of. Its accent, which marks selections on a
canvas, is our blue, not our orange.

### 5.5 The tab

The address in the tab's record, its address bar and Outputs stays `http://127.0.0.1:4800/a/art_…`. Only the frame's
`src` is the name of 5.1, where the dsh page itself is open over HTTP as `localhost`, `*.localhost`, `127.x` or `::1`, and has a key.
A link to an artifact in a reply opens in the tab beside the chat, whatever is set for links.

### 5.6 From outside (phase 2)

The owner, 2026-12-24, shown five ways to do it: "build it", for three configurable addresses, extra HTTPS ports of this
computer's Tailscale name to begin with.

A web address has no names below it, so three are set, `artifactAddresses` in the plugin's config: for the server's own
pages, for all editors, for what artifacts are made of. Each leads to dsh's port through whatever terminates HTTPS
(`tailscale serve --https=<port>`), and is known by its `Host`. The server has a name for each kind and each artifact, so
the rest is read from the path:

- editors: `/<kind>/<token>/` and `/_open-artifacts/editors/<kind>/` name the kind. `/f/<token>/`, the page around an
  artifact's own HTML, belongs to the kind whose address it came in.
- content: `/_f/<version>/`; which artifact has a version is learned from `/f/<token>/api/frame/session` and from that
  page's WebSocket.

Sign-in: dsh's page asks `GET /api/hookah-ui.artifacts-ticket` (signed in, owner only) for a ticket of one minute and
hands it to `/_hookah-ui/in` on each address, which answers with a cookie of its own: 24 hours, `HttpOnly`, `Secure`,
`SameSite=Strict`. Without it an address answers 401. One exception, since a browser sends no cookie with a preflight:
an editor's `/<kind>/<token>/`, whose token of 128 bits is told only in answers to a signed-in page.

An artifact's page shares its site, and with ports its host, with dsh. So while addresses are set dsh's own pages carry
`X-Frame-Options: SAMEORIGIN`; dsh's cookie is `HttpOnly`, and it refuses requests of another `Origin`.

### 5.7 Names of a domain (phase 4)

The owner, 2026-12-24, asked why the tunnel needs one port and Tailscale twenty, and for "more consistent approach rather
than opening specific ports". A tunnel has names without end below `localhost`; a Tailscale computer has one name, and
its own names below that are announced but not there yet. A domain of the owner's has them today: `dsh.example.com` for
dsh and `*.dsh.example.com` for artifacts, both leading to the computer's Tailscale address, one port, one certificate.

- **Setting.** `artifactNames: '*.dsh.example.com'`. The star stands for `open-artifacts`, `type-<label>` or `art-<id>`:
  one label, since a wildcard certificate covers one. Text may stand before the star (`dev-*.dsh.example.com`), so that
  two dsh share a domain and a certificate. The port is the one the browser uses for dsh.
- **Sign-in.** dsh's cookie belongs to its own host name and does not reach the names below it. When dsh gives its page
  to someone it knows, we add a cookie for the domain above the star: `HttpOnly`, `Secure`, `SameSite=Strict`, holding
  dsh's host and the one cookie dsh knows this browser by, sealed with a key that stays here (AES-256-GCM). At every
  request for an artifact it is opened and dsh is asked about it, so a sign-out in dsh ends it. dsh's page given to
  someone it does not know takes the cookie away.
- **The rest is 5.6 as built**: who may show a page, dsh's `X-Frame-Options`, a preflight without a cookie, no cookie of
  dsh's or ours handed to the artifact server. A name is never given to another, so nothing is cleared and none run out.
- **Beside the ports**, until the owner has tried it; then the ports can go before they are ever released.

Turned down: a ticket handed from dsh to each name (a redirect for every page, and none for what a page asks of another
name before showing it); a key in the name instead of a sign-in (names are told to DNS servers, and an artifact reads its
own); dsh's cookie copied as it is (every server below the domain would get it).

## 6. Tests

- Unit, against a small server that plays the artifact server: names, keys, headers both ways, a stream, an upload, an
  artifact's file with our names in it, a server that is gone; that `artifacts.css` has the palette's values.
- Live, in a private home with the artifact server's port refused to the browser: every kind of artifact it has, light
  and dark, a comment, a rename, a reload, a restart of dsh; dsh on another forwarded port.

## 7. Out of scope

- Tailscale: `.localhost` leads to the device itself there, and its name has no names below it. Phase 2 gives the same
  pages HTTPS ports of that name (`tailscale serve --https=<port>`), all leading to dsh's one port, where dsh's own
  sign-in cookie holds, since cookies do not tell ports apart.
- Safari where it does not resolve names under `.localhost`: the address bar comes back after 5 seconds (spec 0040 row 10).

## 8. Risks

- That plugin may change its names or `shell.js`. Then its page keeps silent, and the tab shows the address bar.
- The key is part of an address, so an artifact that loads something from the web shows it to that site. It opens
  nothing by itself: one must also reach dsh's port, and the artifact server refuses a foreign `Origin`.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Through dsh's port.** 5.1 to 5.5 for `localhost`; rows 1 to 7.
- **P2 — Tailscale.** The same under an HTTPS name, on a phone too. Waits for P1.
- **P3 — Other plugins.** When the owner names one.
- **P4 — Names of a domain.** 5.7. Beside the ports of P2.
