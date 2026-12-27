# Spec 0050 — The coordinator joins the package

- **Status:** ✅ P1 built 2026-12-27; joined as one commit, without the history sections 1 and 4 speak of (row 1). The owner, 2026-12-27: "So now we need to integrate sensencajo into hookah-harness".
- **Scope:** `coordinator/` (the former sensencajo repository), `package.json`, `cordis.patch.yml`'s neighbour in `coordinator/`, the tests, README and changelog. No change to what the coordinator does or how it looks.
- **Related:** spec 0001 row 2 (one npm package); the coordinator's own specs in `coordinator/.telltale`.

---

## 1. Summary

One npm package holds the look and the coordinator. The coordinator's repository moves in with its whole history, as the folder `coordinator/`.

## 2. Motivation

Both are made by one owner for one dsh, and the sidebar already nests the coordinator's threads. Two packages mean two releases and two things to update.

## 3. Current state

The look is the npm package hookah-harness 0.6.0, built from the top of this repository. The coordinator is a repository of its own that is linked into the owner's profile and was never on npm. It keeps projects, threads and costs in one file, `store.json`, under `~/.dsh/sensencajo`.

dsh takes a list of patch files for one package, and resolves a row name that starts with `./` from the patch file's folder.

## 4. Goals / Non-goals

- **Goals:** one install, one version, one release; every old commit reachable by its hash; the coordinator's data untouched.
- **Non-goals:** new names for tools, branches or messages; a new data folder; a shared set of buttons and colours; a switch that turns off the look alone. Each is a later spec.

## 5. Design

The look stays at the top of the repository. Moving it into a folder of its own would change every guard in `cordis.patch.yml`, the paths in profiles that name a copy, the release workflow and the paths of 49 specs, and would give a reader nothing.

The inner `coordinator/package.json` stays, because dsh takes a plugin's browser id from the nearest manifest. It is private and declares no bundle.

Two running coordinators would write to one `store.json`. A profile that still has the old package therefore keeps it, and the coordinator of this package stays off there.

The decision rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- **`ui/` and `coordinator/` side by side:** see section 5. It can still be done later.
- **Copying the files without history:** the coordinator's specs and logs cite commits by hash.
- **Renumbering one project's specs:** code and tests cite the numbers more than a thousand times.

## 7. Phasing

- **P1:** the history, one package, tests, README, changelog; tried in a dsh home of its own.
