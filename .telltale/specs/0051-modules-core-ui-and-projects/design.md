# Spec 0051 — Modules: core, ui and projects

- **Status:** 🚧 Accepted 2026-12-27 ("Go ahead mate"); P0 to P6 done; the release 0.7.0 waits for the owner. The owner, 2026-12-27: "refactor the plugin so everything will be clear and modular so we can add more parts in the future … a distinction between "ui" and "projects" plugins (no "sensencajo" anymore), add separate settings page for hookah harness which would carry per-module settings".
- **Scope:** the whole repository: folders, build, names, the settings page, the Projects page, the data folder. The next release may break.
- **Related:** 0001 (one npm package), 0050 (the coordinator joined), 0007 and 0040 (package copies and their guards), 0026 (settings screens).

---

## 1. Summary

One npm package of three plugins. **core** is always on and holds the settings page and what the others share. **ui** is the look with Mr. Coal. **projects** is the former sensencajo. Each of the last two has a switch and its own settings, and a fourth plugin is one more folder.

## 2. Motivation

The look sits loose at the top of the repository and the coordinator is a guest in a folder, with its own name, its own controls and no build step. A reader cannot tell the parts apart, and a new part has no obvious place.

## 3. Current state (measured 2026-12-27)

| Part | State |
|---|---|
| Look, browser | 45 files, clear. `styles.css` is one file of 4,510 lines |
| Look, server | 4 files, 840 lines, clear |
| Projects, server | `index.js` 4,696 lines, almost all inside one function `apply`: 210 functions |
| Projects, browser | `client.js` 2,454 lines written by hand, no build. 118 CSS classes of its own; own button, menu, dialog and icons although dsh shares its own |
| Settings | the look has 1 row in dsh's General page; projects has a page of its own |
| Specs | 50 and 57, both numbered from 0001; 465 and 733 rows name files; code cites them about 800 times |

**What was tried or measured for this plan**

- *The big function comes apart.* Its functions fall into 12 groups of about 50 to 580 lines. They share little state: the configuration, the store, and the set of running reviews. The rest of its state is used by one or two groups.
- *The look can be switched off alone.* With one added condition in its 21 guards and the look's row off, dsh came back in its own look, the projects page worked and the browser reported no error. The guards are read at startup, so this switch needs a restart.
- *One settings page can hold parts of other plugins.* dsh's General page does this: its registration declares the child slot `settings.general.group`, and other plugins register into it.
- *A single plugin can be switched from the browser.* dsh's plugin manager has `setPluginEnabled(id, enabled)`, which writes the profile's patch file.
- *The old name costs little now.* The owner's store has 2 projects and 126 threads, one of them unfinished, and no open pull request. No project check uses the old variable name.

## 4. Goals / Non-goals

- **Goals:** a folder per plugin with the same shape; no "sensencajo" in code, names or screens; one settings page; the Projects page drawn like the rest; nothing private in the public repository.
- **Non-goals:** new features for projects; more than one npm package; a public API for plugins by other people; reading old data inside the product.

## 5. Design

### 5.1 Folders

```
hookah-harness/
  package.json               the npm package; its own row is core
  README.md CHANGELOG.md LICENSE THIRD_PARTY_NOTICES.md
  build/                     build, CSS rules, first frame
  kit/                       shared source: colours, controls, icons, settings rows
  plugins/
    core/      host/ client/ lib/ test/  cordis.patch.yml
    ui/        host/ client/ lib/ test/  cordis.patch.yml  package.json
               coal/  home/  patches/  forks/
    projects/  host/ client/ lib/ test/  cordis.patch.yml  package.json
  docs/
  .telltale/                 one set of specs
  research/                  on the owner's machine only, ignored by git
```

A plugin is a folder with `cordis.patch.yml`, `package.json`, `host/index.js` and `client/index.jsx`. The build finds the folders by itself, so a new plugin changes no list but the package's patch files and `files`, and a test checks those two.

`kit/` is source, built into each plugin's browser file. It is not a plugin, so no plugin waits for another one to start. It takes button, menu, dialog, checkbox and hover card from dsh's shared controls and adds only what dsh lacks.

### 5.2 Core and the settings page

core registers one page, "Hookah Harness", in dsh's settings. It declares the child slot `hookah.settings.module`. ui and projects each register a part there: a title, one line of text, their settings. The page draws, for each plugin, its switch and its part; a plugin that is off shows only its name and switch.

core knows the plugins from a list the build writes, so a plugin that is off can still be named and switched on. The switch calls dsh's plugin manager. For ui the page says that dsh has to be restarted, and why.

### 5.3 ui

Its guards ask `uiOn(baseUrl)` first: whether the profile's patch file has the row `hookah-ui` switched off. `styles.css` is cut along the sections it already has into about ten files, without changing a rule. The setting "Interactive replies" moves from General to the new page.

### 5.4 projects

`host/` gets one file per group: projects, memory, threads, models, coordinator, reports, reviews, checks, spend, pulls, agents, routes. Each exports one function that takes what it needs and returns what others call. `index.js` only joins them. No behaviour changes in that step; the 92 tests go through the plugin's front door and stay as they are.

`client/` gets the same build as ui: a file per card and dialog, controls from `kit/`. Then the page is redrawn on a canvas first, like every screen before it.

### 5.5 Names

| Now | Then |
|---|---|
| Tab and page Sensencajo | Projects |
| Rows `hookah-ui`, `sensencajo` | `hookah-harness` (core), `hookah-ui`, `hookah-projects` |
| Tools `sensencajo_spawn_thread` and 10 more | `projects_spawn_thread` … |
| Command `/sensencajo` | `/projects` |
| Branches `sensencajo/forze-127` | `threads/forze-127` |
| Addresses `/sensencajo/…` | `/hookah/projects/…` |
| Message kinds, prompt tags, CSS classes `sensencajo-…` | `projects-…`; CSS `hui-…` |
| `SENSENCAJO_BASE_COMMIT` | `HOOKAH_BASE_COMMIT` |
| `~/.dsh/sensencajo` | `~/.dsh/hookah-harness/projects` |

### 5.6 The owner's data

A script outside the package copies the old folder once and corrects the copy. Memory, standing rules, settings, prices, costs and the list of threads come along; finished threads keep the branch names they have. Both projects start a new coordinator, because a session keeps the folder it began in; its predecessor writes a handoff first. The old folder stays as the backup.

### 5.7 Specs

The 57 specs of the coordinator become 0101 to 0157, and the citations in its code and tests change with them. A script rewrites the file names in the rows of both sets from the list of moves. Cited commit hashes of the old repository are taken out, so it can be deleted. Afterwards the guard on LOCKED rows works again for projects, which it does not today.

The decision rows are in [decisions.yaml](decisions.yaml).

## 6. Alternatives rejected

- **Three npm packages:** three releases and three versions that have to fit each other, for one owner and one dsh.
- **One browser file for all plugins:** a switch could then not turn a plugin off without the others knowing.
- **ui and projects without core:** the settings page would vanish together with the plugin that happens to own it.
- **Reading old data or accepting old names in the product:** code for one user and one day.
- **Rewriting projects from scratch:** it has 92 tests and 57 specs of settled behaviour; it needs to be cut, not invented again.

## 7. Phasing

Each phase ends with all tests green, a review by a fresh agent and a push. Behaviour and look change only where the phase says so.

- **P0 — private things out.** `reports/` and `research_notes/` to the ignored `research/`, paths of the owner's machine out of the specs. If row 10 says so, the public history is replaced before anything is built on it.
- **P1 — folders and build.** Section 5.1, one build and one test run for all plugins, specs renumbered. Nobody sees a difference.
- **P2 — names and data.** Section 5.5, and the script of 5.6, tried on a copy first.
- **P3 — core and the settings page.** Canvas, then page, switches and the ui guards. **Release 0.7.0.**
- **P4 — projects, server.** The function `apply` into 12 files, one group per commit.
- **P5 — projects, browser.** Canvas for the dashboard, a project's page and the dialogs, for desktop and phone; then built from `kit/`. **Release 0.8.0.**
- **P6 — the look's own house.** `styles.css` cut into files, the plugin recipe in `docs/`, leftovers out.

## 8. Risks

| Risk | What is done about it |
|---|---|
| Moving files breaks a path nobody tests, such as the guards or a profile that names a copy | after P1 the packed file is installed into a separate dsh home and opened, as in spec 0050 |
| Splitting `apply` changes the order in which things start or stop | groups join in today's order; one group per commit, so a fault has one suspect |
| Two dsh on one data folder overwrite each other | a lock file in the data folder comes with P2 |
| 107 checks in the browser tests name the old CSS classes | P2 renames them mechanically; P5 rewrites those of redrawn parts |
| The owner's threads work during the change | P2 is installed only while no thread is open |
