# Spec 0168 — Plugins pages: one page of everything, a catalog and a page for each plugin

- **Status:** Accepted 2026-12-30 — the owner picked 1A, 2A, 3 and 4A on the canvas "Plugins pages of Hookah Harness".
- **Scope:** dsh's Plugins page in its web client: its lists, its tabs Installed, Connectors and Discover, and the pages of a plugin. Not the dialogs that install, update and uninstall, and nothing on dsh's server side.
- **Related:** 0001 rows 6, 8; 0007 rows 1, 2; 0023 row 4; 0046 row 7; 0051 row 4.

---

## 1. Summary

The page opens on everything at once: the plugins you have, the official connectors and the popular plugins of your catalog, with one search over all three. A plugin's page has its text at the left and facts at the right.

## 2. Motivation

The owner, 2026-12-30, over pictures of the page: "Can we redesign these pages to be closer to reference? […] obviously we can't implement everything without extra plugins, however we can consider this situation (connectors enabled, custom plugin indexes enabled with index "https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json"). And obviously we don't need serif title :)". Then, on the canvas: "1A 2A 3 ok 4A".

## 3. Current state (verified 2026-12-30, dsh 0.3.0-rc.2)

- `dsh-client-ui-plugin-manager` draws the page, declares the list slot `plugins.tab` and renders the chosen entry with `renderSlot('plugins.tab', …, { only: tab })`.
- `dsh-client-ui-connectors` and `dsh-client-ui-plugin-market` each register one tab. Both come from optional bundles, so their rows are inserted by patches of their own, which may stand after ours in the profile: `cordis.patch.yml` of this plugin cannot switch those rows off.
- Discover opens an entry's page inside its own state and asks for index order. The catalog names 23 categories and two sort keys, `github_stars` and `downloads_30d`; none of its 9,427 plugins has an icon.
- `client/updates.js` presses the page's button Refresh to say which plugin has an update.

## 4. Goals / Non-goals

**Goals**

- What you have and what you could add are seen on one page, and one search finds both.
- Nothing offers an installation that dsh would refuse.
- With neither optional plugin on, the page still works and says what they would add.

**Non-goals**

- Facts nobody supplies: the reference's Safety and Authorization.
- Pictures from other sites, such as GitHub avatars: each would be a request to a third party.
- The dialogs for installing, updating and uninstalling: they stay dsh's.

## 5. Design

One more copy, `dsh-client-ui-plugin-manager`. It draws the tab Discover itself with the controller of dsh's own `dsh-client-ui-plugin-market`, whose source it bundles, and the list of the tab Connectors with the controller of `dsh-client-ui-connectors`; both only while the plugin in question has registered its tab. Every other tab, the MCP servers and a connector's picture stay with the slot. So no row of those two bundles is touched, and with the copy off the page is dsh's own.

New files in the copy start with `hui-`. The rows are in [decisions.yaml](decisions.yaml).

## 6. Tests

What is computed (which dsh a plugin needs, the name and the author in a catalog title, what a search keeps, the order of connectors) is tested without a browser. The pages are looked at on the trial dsh with the real catalog, in both themes and at phone width.

## 7. Alternatives rejected

- **1B, no page of everything:** closest to dsh, but what can be added stays behind two tabs.
- **2B, categories at the left:** all counts are seen, at the price of a second column.
- **4B, a first letter:** most names begin with "dsh-", and a letter says nothing about the plugin.
- **Copies of the other two packages:** their rows are not ours to switch off (section 3), and the one of Connectors has a server half.

## 8. Risks

- The copy bundles the source of two packages it does not patch: a new dsh can move their files. The build then fails, as it does for a patch that does not apply.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — the lists.** The copy, its head with search and tabs, All, Installed, Connectors and Discover (rows 1 to 8).
- **P2 — the pages of a plugin.** Installed, from the catalog, a connector; related plugins (rows 9 to 12).
