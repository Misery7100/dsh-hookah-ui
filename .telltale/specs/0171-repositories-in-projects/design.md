# Spec 0171 — Repositories in projects

- **Status:** Accepted 2026-12-30 — the owner picked 1A, 2A and 4A on the canvas "Repositories in projects" and accepted section 3 as drawn.
- **Scope:** a project takes a repository by its name or address; Hookah clones it, shows how that goes, and treats the clone as a folder of the project.
- **Related:** 0105 row 2, 0110 row 7, 0113 rows 1 and 6, 0114 rows 1 and 2, 0116 row 2, 0125 rows 4 and 5, 0128 row 13, 0146 rows 1 to 3, 0162 row 20, 0163 rows 10 and 46, 0167.

---

## 1. Summary

New project and a project's settings have one field for a repository's name, its address or a folder's path. The owner's GitHub repositories are offered while they type. Hookah clones in the background into its own data folder, beside the project's folder. The project and its coordinator are there at once; a thread for a repository that is still being cloned waits for it.

## 2. Motivation

The owner, 2026-12-30: "Can we support ability to add repos, not only folders (automatic clone into project directory etc)? Canvas and functional description first please". Then, on the canvas: "1A 2A 3 ok 4A".

## 3. Current state (verified 2026-12-30)

- A project is a name and `dirs`, absolute paths that exist. `checkedDirs` refuses any other, and any inside Hookah's own `projects` folder.
- dsh has no clone of its own: neither its workspace service nor its Change requests plugin makes one.
- A folder's checkout is fetched and fast-forwarded before each new thread and after a merge (0146), so a clone needs nothing more to stay up to date.
- `startThread` already keeps starts in `store.data.queued` until their model is cheap (0125).
- A coordinator's working directory is the project's home folder, and dsh's `workspace-write` sandbox lets it write anywhere below that.
- A coordinator's spawn tool lists the folders the project had when the tool was built; a later change is not in it until dsh restarts.

## 4. Goals / Non-goals

**Goals**

- A repository is added by typing a few letters of its name.
- No password is asked for, shown or stored.
- What works in a folder works in a clone, with no second path through the code.

**Non-goals**

- A coordinator that adds repositories itself, a new repository on GitHub, another branch than the default one, submodules, and shallow or partial clones: a worktree of a partial clone fetches inside a thread's sandbox.
- A clone inside the project's folder (4B): the coordinator could change it without a thread or a review.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml).

### 5.1 What is stored

A project gets `clones`, a list of `{ name, address, dir, state, error }`. `dir` is where the clone stands, known before it is made, so the coordinator's tool and brief can name it from the start. Once cloned, `dir` joins `dirs`, and everything that reads `dirs` works as it does for a folder. How far a clone is stays in memory.

### 5.2 One list in, one place that reads it

The page and `/projects project add` send one list. An absolute path is a folder; `owner/name`, an `https` or an `ssh` address is a repository; anything else is refused. The host decides, so there is one reading of it.

### 5.3 The clone

`host/clones.js` runs one `git clone` for each repository into a folder with another name beside the last one, and renames it when Git is through, so a folder at `dir` is always a whole clone. Git runs in a process group of its own: it has no terminal to ask in, and Stop ends all of it.

### 5.4 Threads that wait

A start for a repository not cloned yet goes to the same `queued` list as a cheap start, and the pass that starts those skips it until the clone stands.

### 5.5 Removing

Removing a clone takes it out of `dirs`. Its files go only when the owner says so, and only when Git and Hookah find nothing in it that exists nowhere else.

## 6. Testing

The host against real Git repositories in temporary folders, as `checkout.test.js` does: a clone, a failed one, a stop, a restart, a start that waits, a removal with and without unsaved work. The client's reading of what is typed, its rows and its words in `client.test.js`. The pages are looked at in both themes and at 390px on a trial dsh, with a repository cloned from GitHub.

## 7. Phasing

- **p1** the host: the store, the clone, the starts that wait, removal, the routes.
- **p2** the pages: the field, the cards, settings, removal, the start screen and the sidebar.
