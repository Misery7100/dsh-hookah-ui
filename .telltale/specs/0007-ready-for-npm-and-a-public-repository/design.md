# Spec 0007 — Ready for npm and a public repository

- **Status:** ✅ Built — P1 (portable copies) and P2 (tarball, warning, notices, README) done 2026-12-20; publishing and visibility are the owner's (spec 0008 automates releases)
- **Scope:** Makes dsh-hookah-ui installable from npm on a machine that never
  built it, and fit to publish as a public repository: the package copies stop
  depending on paths of the build machine, the tarball carries them, the
  notices cover dsh's code, the startup warning speaks to npm users, and the
  README is rewritten for people who install the theme. Touches `build.mjs`,
  `cordis.patch.yml`, `index.js`, `package.json`, `THIRD_PARTY_NOTICES.md`,
  `README.md` and the tests. Publishing to npm and changing the repository's
  visibility are the owner's acts and stay outside the build. No change to
  the look.
- **Related:** spec 0001 rows 2, 6, 8 (delivery, brand rule, package copies);
  spec 0004 rows 6, 8, 9 (startup warning, the name, the rename).

---

## 1. Summary

An `npm install dsh-hookah-ui` into a dsh 0.3.0-rc.2 profile gets the theme
and all four package copies, with no build step and no path from the machine
that published it. Every published file is covered by a notice, the README
tells a new user what the theme is and how to install it, and a pre-publish
check refuses a tarball whose copies are missing or stale.

## 2. Motivation

The owner wants to publish the theme on npm and make the repository public
(2026-12-20). As built, an npm install elsewhere would show stock dsh for the
composer, session panel, question card and sidebar:

- `package.json` `files` lists `index.js`, `cordis.patch.yml`,
  `lib/client.js` and `THIRD_PARTY_NOTICES.md`: no `forks/`, so the tarball
  has no copies and every copy guard reads a missing `upstream.json`.
- `build.mjs` writes each `forks/<pkg>/upstream.json` with `manifest`, the
  absolute path of the build machine's dsh package
  (`/home/<user>/.npm-global/lib/node_modules/@deepseek-ai/dsh/...`); the
  guards in `cordis.patch.yml` and `index.js` read that path, so on any other
  machine the read fails and the guard switches the copy off.
- `build.mjs` links `forks/<pkg>/node_modules` to the build machine's dsh
  `node_modules` (absolute symlink); a copy's host half (`lib/index.js`)
  imports `@deepseek-ai/schemastery` through it. npm drops symlinks when it
  packs, and the target would not exist elsewhere.
- The startup warning (spec 0004 row 6) tells the user to run
  `npm run build in <repo folder>`; an npm user has no repository and no
  build script.
- `THIRD_PARTY_NOTICES.md` covers Lucide only. Each `forks/<pkg>/` carries
  dsh's `LICENSE`, but `patches/*.patch` (in the repository) holds DeepSeek's
  MIT code with no notice beside it.
- The README (87 lines) is written for the owner building locally.

## 3. Current state

- `build.mjs::FORKS`: four copies; per copy it writes `lib/client.js`,
  copies `package.json`, `LICENSE`, `locale`, `lib/index.js`, writes
  `upstream.json` `{ manifest, version }` and symlinks `node_modules`.
- `cordis.patch.yml`: per copy, a stock row disabled and a copy row enabled
  while `JSON.parse(readFileSync(u.manifest)).version === u.version`, with
  `baseUrl` the profile folder (the package is read at
  `node_modules/dsh-hookah-ui/...`).
- `index.js::apply`: reads each `upstream.json` and its `manifest`, warns
  once when missing or different.
- dsh runs from its global install (`lib/bin.js`); a profile's
  `node_modules` holds only the profile's own dependencies, so
  `@deepseek-ai/*` does not resolve from the profile.

## 4. Goals / Non-goals

**Goals**

- A copy's guard finds the running dsh's version of its stock package
  without a path recorded at build time.
- A copy's host half resolves `@deepseek-ai/schemastery` (and any other dsh
  import) on a machine that never built it.
- The npm tarball carries `forks/`, the notices and nothing from the
  development setup (`.forks/`, `patches/`, `src/`, `test/`, `.telltale/`).
- `npm publish` runs build and tests first and fails if a copy is stale.
- The startup warning names the right fix for an npm install and for a
  checkout.
- A README for users; a notice for every third-party file in the repository
  and the tarball.

**Non-goals**

- Publishing, the npm account, and making the repository public: the owner's
  acts.
- Copies for dsh versions other than 0.3.0-rc.2: each dsh release still
  needs a rebuild and a new publish (README says so).
- Rewriting git history (author emails, spec names that predate the rename).

## 5. Design

### 5.1 Finding the running dsh (P1 spike)

Candidates, tried in order in the P1 spike; the first that works on this
machine and survives a fresh `npm pack` install into a second profile wins:

1. Resolve from the dsh process: `createRequire(realpathSync(process.argv[1]))`
   resolves `@deepseek-ai/<pkg>` from dsh's own tree; walk up from the
   resolved entry to its `package.json`.
2. Something the loader context or dsh exposes (a version global or a
   resolved package path), if the spike finds one.

`upstream.json` keeps only `{ version }`; the absolute `manifest` field goes.

### 5.2 The host half's imports (P1 spike)

Candidates: bundle each copy's `lib/index.js` with its dsh imports inlined
(esbuild, as `lib/client.js` already is), provided a second schemastery
instance is accepted by the Loader; or resolve the imports at runtime from
the dsh tree found in 5.1. No symlink is written.

### 5.3 Tarball and publish

`files` adds `forks/`. `prepublishOnly` runs `npm run build && npm test`.
`npm pack --dry-run` lists the four copies, and no `.forks/`, `patches/`,
`src/`, `test/` or `.telltale/`.

### 5.4 Startup warning

A checkout (a `build.mjs` beside `index.js`) keeps spec 0004 row 6's
messages. An installed package gets: `dsh-hookah-ui: this release's package
copies were built for dsh <built>, but dsh <installed> is running, so the
composer, session panel, question card and sidebar show stock dsh. Update
dsh-hookah-ui to a release built for dsh <installed>.`

### 5.5 Notices and README

`THIRD_PARTY_NOTICES.md` gains a dsh section: the copies in `forks/` and the
patches in `patches/` are modified from `@deepseek-ai/dsh` packages, with
DeepSeek's MIT licence text. The README is rewritten: what the theme is
(described on its own terms, no product name of another vendor, spec 0001
row 6), install, compatibility, the update warning, turning it off, and a
short development section.

## 6. Tests

- `npm test` keeps its 16 tests; the warning test gains the installed case.
- The P1 spike's proof: `npm pack`, install the tarball into a second dsh
  profile that never saw the repository, start dsh on another port, check
  `html[data-hookah-ui]`, the copies' markers (`[data-hui-row]`, the composer
  card) and the absence of a startup warning.
- Not tested: an install on another operating system.

## 7. Out of scope

- An automated release (CI publish on a dsh release): worth it once a second
  dsh version is out.

## 8. Risks

- The spike finds no stable way to locate the running dsh: then npm users get
  the theme without the copies, and the README says so. Accepted only after
  the spike's candidates fail.
- dsh's package layout changes in a later release: the guard's fallback is
  stock dsh plus the warning, as today.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Portable copies (spike, then build).** Rows 1–3. Waits on nothing.
- **P2 — Tarball, warning, notices, README.** Rows 4–8. Waits on P1.
