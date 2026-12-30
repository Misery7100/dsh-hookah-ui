# Spec 0172 — Hookah Harness on dsh 0.4

- **Status:** 🚧 In progress: phases 1 to 3 built; dev moves next, the release waits for the owner
- **Scope:** Moves Hookah Harness from dsh 0.3.0-rc.2 to 0.4.0-rc.2: the package copies of plugins/ui, the calls the
  plugins make to dsh's services, the tests, README and the pinned version. No new feature and no change to the look
  beyond what dsh's own new parts need to fit in. The release for 0.4 no longer runs on 0.3.
- **Related:** specs 0001 (rows 2 and 8), 0007, 0008 (row 1), 0051, 0105, 0163, 0168; dsh's own
  docs/upgrade-guide, v0.3.0-rc.3 to v0.4.0-rc.2.

---

## 1. Summary

The 13 package copies are made again from dsh 0.4.0-rc.2 with our changes carried over, our own code uses the new
service names and calls, and package.json asks for dsh 0.4.

## 2. Motivation

npm's `latest` of dsh is 0.4.0-rc.2 since 2026-12-29. On it release 0.9.0 falls back to stock dsh for the composer,
session panel, cards, sidebar, turn work, model menu and Plugins page, and has no mode switch (seen on a separate
install). A new user therefore gets hardly any of the look.

## 3. Current state

- `plugins/ui/build.mjs::FORKS` lists 13 copies. Of the 841 hunks in `plugins/ui/patches`, 133 do not apply to 0.4.0-rc.2:
  plugin-manager 34, chat 22, conversation 22, session-panel 14, workspace 13, input-trigger 12, model-selection 8,
  approval 3, user-questions 3, deliverables 1, layout 1, sidebar 0, sidebar-browser 0.
- dsh moved the trigger service out of `dsh-client-ui-input-trigger` into `dsh-client-input-trigger`; our patch
  changes `controller.ts`, which went with it.
- `ctx.forge` calls on one change request moved to `ctx.forge.status`, `.actions`, `.code`, `.review`, `.discussion` and
  `.viewer`, each of which must be named in `inject`.
- A workspace owns an environment with a list of directories; `Workspace.path` and `Workspace.status()` are gone.
- Service keys use `:` in place of `.` (`remote:pluginManager`, `uiSession:sessionStatus`).

## 4. Goals / Non-goals

**Goals**

- Everything release 0.9.0 and the unreleased changes do works on dsh 0.4.0-rc.2, looking the same.
- Where dsh now has an extension point for what a patch does, use it if that makes the patch smaller.

**Non-goals**

- Running on 0.3 and 0.4 from one release: the copies are built for one dsh, and people on 0.3 have 0.9.0.
- dsh's workspaces of several folders inside Projects: a project keeps its own folders.
- Changing the owner's main dsh or its data.

## 5. Design

### 5.1 Copies

`DSH_ROOT` points the build at a separate 0.4.0-rc.2. Each copy is made again, its rejected hunks are merged by hand, and
where dsh rewrote a part our change is made anew on the new code. Our own words, sizes and behaviour stay; what dsh added
stays too, unless a decision of an earlier spec says otherwise.

### 5.2 Our own code

The calls in the plugins' host and client parts follow dsh's upgrade guides. No fallback for 0.3 is kept.

### 5.3 Version

`package.json` `config.dsh` is `0.4.0-rc.2` and `engines.dsh` is `>=0.4.0-rc.2 <0.5.0`. README's Compatibility says so.

## 6. Tests

The whole suite with `DSH_ROOT` at 0.4.0-rc.2, and every screen looked at on a separate dsh 0.4 in both themes and at 390px:
start screens, a session with tools, questions and approvals, menus, session panel, Plugins, Settings, Projects.

## 7. Out of scope

- The release itself: the owner says when.
- dsh 0.4.1: its alpha is out, and it is a bump of its own.

## 8. Risks

- dsh 0.4 stores workspaces and schedules in a new format that 0.3 does not read: a home is backed up before it is opened
  with 0.4, and the owner's main home is not opened by us at all.
- A hunk that applies can still be wrong, when dsh changed what is around it: hence the look at every screen.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — the copies.** plugins/ui/patches and FORKS build against 0.4.0-rc.2; rows 1, 2, 3, 6.
- **P2 — our own code.** Host and client calls, tests, version, README; rows 4, 5, 7. Waits on P1.
- **P3 — on a real dsh.** Every screen looked at, what is wrong mended, dev moved; row 8. Waits on P2.
