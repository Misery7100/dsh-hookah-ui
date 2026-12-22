# Spec 0021 — Plugin identity: name, description, icon and the README's banner and badges

- **Status:** ✅ Built 2026-12-22 — P1 canvas approved (1A, 2B, 3A, 4A); P2 built and checked on the dev profile; the README on GitHub is seen after the push
- **Scope:** How the plugin presents itself outside its own theme: the name,
  description and icon dsh shows on its Plugins page, and the top of the
  README on GitHub and npm. Touches `package.json` (`icon`, `exports`,
  `files`), a new `locale/en.json`, a new icon file, `README.md` and
  `.github/assets/`. The npm package name, the loader row id and the client
  code do not change. No contract changes.
- **Related:** spec 0013 (the hookah mark and wordmark, `src/client/brand-art.js`),
  spec 0008 row 6 (the README's release steps), spec 0001 rows 2 and 6
  (LOCKED); dsh's `dsh-app-boot/src/package-meta.ts`;
  `morzecrew/morzer`'s README (the model for banner and badges).

---

## 1. Summary

dsh's Plugins page shows "Hookah Harness", "Neutral dark and light reskin of
the dsh web client" and a hookah icon in place of the package name and dsh's
stock icon. The README opens with a banner and four badges in place of its
title, and no longer has a Develop section.

## 2. Motivation

Owner, 2026-12-22, on 0.2.0 installed from npm: the Plugins page shows only
`dsh-hookah-ui` with dsh's stock icon. The same message asks for a README
banner with badges, and a later one for the Develop section to go.

## 3. Current state

- `readPluginMeta` (`dsh-app-boot/src/package-meta.ts`) reads the title and
  description from the exported `<package>/locale/en.json` (`meta.title`,
  `meta.description`), falling back to the exported `package.json`'s `name`
  and `description`; the icon is `package.json` `icon`, a relative SVG, PNG,
  JPEG or WebP path of at most 256 KiB, sent as a data URI.
- Our `exports` names only `.` and `./client`, so dsh can read neither file:
  the existing `description` never shows, and there is no icon.
- The page draws the icon in an `<img>`, 36 px in a 48 px frame on cards and
  30 px in a 40 px frame on component rows. In Chromium an SVG image's
  `prefers-color-scheme` follows the page's `color-scheme`, which dsh sets
  from its theme (checked 2026-12-22, Chromium 158).
- The plugin's page in dsh shows the README, leaving raw HTML out.

## 4. Goals / Non-goals

**Goals**

- The owner's name and description, and our mark, on dsh's Plugins page.
- A README that opens with a banner and badges on GitHub and npm.

**Non-goals**

- Renaming the npm package or the loader row: installs would break.
- Names for the package copies' component rows: dsh reads metadata only for
  package names, and the copies are relative paths.
- Other languages for the name and description: dsh falls back to English.

## 5. Design

### 5.1 Plugin metadata

`locale/en.json` holds `{"meta": {"title": "Hookah Harness", "description":
"Neutral dark and light reskin of the dsh web client"}}`. `package.json`
exports `./package.json` and `./locale/*.json`, declares `icon`, and lists
both files in `files`.

### 5.2 README

A centred banner in raw HTML, then a centred row of badges: CI, npm version,
the dsh version it is built for (read from `package.json` `config.dsh`),
licence. The banner lives in `.github/assets/`, which npm does not package,
so its address is absolute. The Develop section is removed; the release steps
stay in spec 0008 row 6.

## 6. Tests

- A test in `test/` asserts the exports, that the icon and locale files exist
  and are packaged, and the icon's size limit.
- Live: the Plugins page on the dev profile in both themes, and the plugin's
  own page. The README on GitHub after the push.

## 7. Out of scope

- Screenshots in the README.

## 8. Risks

- npm may drop `<picture>`: the plain image inside it still shows.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** The icon and the banner on the canvas page; settles rows 3-6.
- **P2 — Build.** Metadata, icon, banner, badges, test, live checks.
