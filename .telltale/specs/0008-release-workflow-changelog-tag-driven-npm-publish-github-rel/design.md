# Spec 0008 — Release workflow: changelog, tag-driven npm publish, GitHub releases

- **Status:** ✅ Built — P1 done 2026-12-20; the release workflow first runs live on the owner's first tag, after the one-time steps in §5.5
- **Scope:** Releases dsh-hookah-ui from GitHub Actions instead of by hand, in
  the shape the owner's other repositories use (forze's `release.yaml`): a
  Keep a Changelog `CHANGELOG.md`, a CI workflow on pushes and pull requests,
  and a release workflow on a `v*` tag that runs CI, packs the tarball,
  publishes it to npm through trusted publishing (OIDC, no token), and makes a
  GitHub release from the changelog entry. Touches `.github/`, `CHANGELOG.md`,
  `package.json`, `build.mjs` and `README.md`. The npm account, the trusted
  publisher on npmjs.com, the GitHub environment and the repository's
  visibility are the owner's to set; the first version is published by hand,
  since npm adds a trusted publisher only to a package that exists.
- **Related:** spec 0007 (the tarball and `prepublishOnly`);
  `~/GitLibrary/Morze/forze/.github/workflows/release.yaml` (the model).

---

## 1. Summary

A release is a commit that moves the changelog's Unreleased section under a
version, a matching `version` in `package.json`, and a `vX.Y.Z` tag on main.
Pushing the tag runs CI, publishes that exact tarball to npm with provenance,
and creates a GitHub release carrying the changelog entry and the tarball.

## 2. Motivation

The owner does not want to publish by hand (2026-12-20). A hand publish also
depends on the owner's machine having the right dsh version installed, since
the package copies are built from it.

## 3. Current state

- No `.github/`, no `CHANGELOG.md`. `package.json` has `prepublishOnly`
  (`npm run build && npm test`, spec 0007 row 4).
- `build.mjs` builds the copies from the dsh it finds with `npm root -g` or
  `DSH_ROOT`; nothing records which dsh version a release is built for except
  each copy's `upstream.json`, and `forks/` is not committed.
- `npm test` starts with `build.mjs --check`, which fails in a fresh clone
  until `npm run build` has made the `.forks/` work trees.
- forze's release flow: tag push, reusable CI, a tag-on-main check, build,
  publish with `id-token: write` in an environment, then a GitHub release
  whose body is the changelog entry (`mindsers/changelog-reader-action`,
  `softprops/action-gh-release`); every action pinned by commit SHA;
  `step-security/harden-runner` first.

## 4. Goals / Non-goals

**Goals**

- One source for the dsh version a release is built for, used by CI and
  checked by the build.
- CI on every push to main and every pull request: build, outputs committed,
  tests.
- A tag-driven release with no npm token stored anywhere.
- A changelog the GitHub release reads from.

**Non-goals**

- Automatic version bumps or release PRs (release-please, changesets): one
  maintainer, rare releases.
- Publishing the first version from CI: npm needs the package to exist before
  a trusted publisher can be added.
- Testing on other operating systems.

## 5. Design

### 5.1 The dsh version

`package.json` gains `"config": { "dsh": "0.3.0-rc.2" }`. `build.mjs` fails,
in both modes, when the installed dsh's version differs:
`package.json config.dsh is <pinned>, but dsh <installed> is installed: install dsh <pinned>, or set config.dsh to <installed> after a dsh update.`

### 5.2 CI (`.github/workflows/ci.yml`)

On `push` to main, `pull_request`, `workflow_call` and `workflow_dispatch`;
`permissions: contents: read`. One job on `ubuntu-latest`: harden-runner
(audit), checkout, `actions/setup-node` with Node 26 (what development runs;
its npm 12 meets trusted publishing's 11.5.1) and npm cache, `npm install -g
--ignore-scripts @deepseek-ai/dsh@<config.dsh>`, `npm ci`, `npm run build`,
`git diff --exit-code` (the committed `lib/client.js` and `patches/` match the
build), `npm test`, `npm pack`, and the tarball uploaded as artifact
`package`, so a release publishes the tarball CI tested.

### 5.3 Release (`.github/workflows/release.yml`)

On `push` of tags `v*`; `permissions: contents: read`.

1. `verify`: checkout with history; the tag commit must be on main; the tag
   must equal `v` plus `package.json` `version`.
2. `ci`: needs `verify`, calls `ci.yml`, which leaves the tarball as artifact
   `package`.
3. `publish`: environment `npm`; `permissions: contents: read, id-token:
   write`; Node 26; `npm publish <tarball> --ignore-scripts` (the tarball is
   built; an unscoped package is public). Trusted publishing adds provenance
   when the repository is public.
4. `github-release`: `permissions: contents: write`; the changelog entry for
   the version becomes the release body; the tarball is attached.

Every action is pinned to a full commit SHA with its version in a comment, as
in forze.

### 5.4 Changelog and README

`CHANGELOG.md` follows Keep a Changelog 1.1.0 with SemVer: `## [Unreleased]`
first, then `## [0.1.0] - 2026-12-20` describing the first release. The
README's Develop section gains "Releasing": bump `version`, move Unreleased
under the new version with the date, commit on main, tag `vX.Y.Z`, push the
tag.

### 5.5 The owner's one-time steps

1. Publish 0.1.0 by hand: `npm login`, then `npm publish` in the repository
   (the pre-publish step builds and tests).
2. On npmjs.com, the package's settings, add a trusted publisher: GitHub
   Actions, owner `Misery7100`, repository `dsh-hookah-ui`, workflow
   `release.yml`, environment `npm`.
3. In the GitHub repository, create the environment `npm` (a required
   reviewer is optional).
4. Make the repository public (provenance needs it).

## 6. Tests

- `npm test` locally, and the CI workflow on the first push after the
  repository has Actions.
- The release workflow runs for real on the first tag after the owner's
  steps; nothing exercises it before that. `actionlint`, if installed,
  checks both files' syntax.

## 7. Out of scope

- Dependabot or Renovate for action pins: worth adding with the first pin
  that goes stale.

## 8. Risks

- A dsh version whose global install fails in CI without its native scripts:
  `--ignore-scripts` skips them, and the build only reads dsh's files.
- A tag pushed before the changelog is updated: the release body comes out
  empty; the version check does not catch it. Accepted: one maintainer.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Workflows, changelog, README.** Rows 1–7. Waits on spec 0007 P2.
