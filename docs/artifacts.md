# Artifacts from another device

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
