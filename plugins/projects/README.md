# Projects

## Checks

A project can set one check command per folder, in the project's Settings. When a
thread ends a turn with `Status: done`, Hookah runs that folder's command in the
thread's worktree, through DSH's shell and under the thread's sandbox. A failed check
goes back into the same turn, up to `checkRetries` times. Each time, the thread gets
the check's failing lines and last lines, at most 2000 characters. The last result
goes into the thread's report to the coordinator, which counts a done report only
when its check passed or no check ran. Only the command you set ever runs; no model
can set or change one.

The check is the one full run of the suite for a done report: threads and the fresh
reviewer rely on it instead of running the suite themselves, so keep it fast enough
to finish within `checkTimeoutMs`.

### What the command gets

- Its working directory is the thread's worktree.
- `HOOKAH_BASE_COMMIT` holds the commit the worktree was made from. Compare
  against it, not against `main`, which moves on while the thread works.
- A new worktree has no installed dependencies: no `node_modules`, no `.venv`.
  Install them first, or call tools installed outside the worktree (`npx -y`, `uvx`,
  global installs):

  ```
  npm ci --prefer-offline --no-audit --fund=false && npm test
  uv sync --frozen -q && uv run pytest -q
  ```

### Guard the files threads must not change

Make the check fail when a thread changed the tests or the check's own configuration:

```
git diff --quiet "$HOOKAH_BASE_COMMIT" -- tests/acceptance .dependency-cruiser.cjs .dependency-cruiser-known-violations.json && npm test
```

Keep the files you guard out of files threads edit for their work. For example, keep
import-linter's contracts in `.importlinter`, not in `pyproject.toml`.

Or list them under **Files the check depends on** in project Settings, with commas between the globs. A
thread that changed one is sent back before its check runs, with the files named, unless
its scope names the file.

### Fitness checks

Each of these fails only on new violations once given a baseline, so a thread never
fails on debt it did not create.

- **Dependency cycles and layering, JS/TS:** run
  `npx depcruise src --config .dependency-cruiser.cjs --baseline` once and commit the
  baseline file it writes. Then check with
  `npx depcruise src --config .dependency-cruiser.cjs --ignore-known`.
- **Layers, boundaries and cycles, Python:** `lint-imports`, with layers, forbidden,
  protected and `acyclic_siblings` contracts, and `ignored_imports` for today's
  exceptions.
- **Coverage of changed lines:** after a test run that writes `coverage.xml`, run
  `diff-cover coverage.xml --compare-branch="$HOOKAH_BASE_COMMIT" --fail-under=80`.
- **Duplication, optional:** `jscpd src --threshold <today's percentage>`.

Not suggested:
- madge has no baseline mode, so it fails from day one in a repository with cycles.
- pydeps always exits 0.
- ESLint's `import-x/no-cycle` missed cycles that the tools above found.

For example, a JS/TS project:

```
npm ci --prefer-offline --no-audit --fund=false && git diff --quiet "$HOOKAH_BASE_COMMIT" -- .dependency-cruiser.cjs .dependency-cruiser-known-violations.json && npx depcruise src --config .dependency-cruiser.cjs --ignore-known && npx vitest run
```

And a Python project with uv:

```
uv sync --frozen -q && git diff --quiet "$HOOKAH_BASE_COMMIT" -- .importlinter && uv run lint-imports && uv run pytest -q --cov=src --cov-report=xml && uvx diff-cover coverage.xml --compare-branch="$HOOKAH_BASE_COMMIT" --fail-under=80
```

### telltale

A project that gates on telltale should name it by absolute path. DSH's `PATH` has
telltale only while telltale's DSH plugin is loaded:

```
~/.dsh/profiles/web/node_modules/@morzecrew/telltale/plugin/bin/telltale check --base "$HOOKAH_BASE_COMMIT"
```

## Settings of all projects, and of one

Models, presets, tools, limits, budgets and the models for a failed thread have one value for all
projects, in Settings › Hookah Harness › Projects. A project uses it, also when you change it
later, until you set its own. A new coordinator preset takes effect at the next rollover.
Projects made before this keep what they had: a value that differed became their own, and
the store as it was is kept as `store.before-0165.json` beside it.

In a project's settings a value that follows all projects is grey. One of its own is not, and
the arrow beside it goes back to the value of all projects; so does an emptied number, but an
empty budget or limit of threads a day means none. The page of all projects names those with
a value of their own.

## Reviews

When a thread with acceptance criteria reports done, Hookah has fresh reviewers read
the change before the coordinator hears of it, unless the project's check failed. They
are subagents of the coordinator, and read-only but for the tester. They run on the
project's Reviewer model, else on the one of all projects, else on DSH's default subagent
model.

- The first review of a change has four reviewers at once. One goes through the criteria.
  The others look for unusual data, two things at once, and callers that no longer fit.
  Reviewers in Settings makes it fewer, for all projects or for one.
- A tester works beside them. It writes tests from what the thread was asked to do, runs
  them, and only then reads the change. It reports what a failing test shows and nothing
  else, and it can write in its own folder, not in the project. Tester in Settings turns
  it off.
- A later review has one reviewer. It says of each must line of the last review whether it
  is fixed, and looks for new defects only in what changed since. When a rework rewrote
  half of the change or more, the reviewers of a first review read it all again.
- One more subagent joins what they all found into one list and marks each problem must or
  minor. A finding it leaves out, or cannot judge, counts as must.
- The coordinator gets one report with the verdict in it: the counts, every must line,
  every criterion no one could prove, and the paths of the full replies and of the minor
  findings. Must lines go back to the thread in one message; minor ones never do.
- A must line the tester found names its test, and the report the folder of the tests. The
  thread takes the test into the project's own before it fixes the change, and a later
  review runs it again. A review that starts over empties the folder first.
- Hookah's reviewers leave two of DSH's places for subagents to the coordinator; the rest
  wait their turn. One that ends with an error is started again after a minute, and once
  more after five.
- A reviewer has 45 minutes, and the whole review 90. When any of the others do not
  answer, the review stands and the report names them. When the one with the criteria does
  not, the thread goes on with another turn, or you pause the project, the report says
  that there was no review, and the coordinator starts one itself. It cannot resolve the
  thread without one.
- No review runs while the project is paused, or for the rounds in which a thread answers
  its own pull request.
- When a bot, CI or you find a defect a review missed, the coordinator proposes a review
  rule: a question every later review of the project asks. It counts once you add it in the
  view Project of the coordinator's session; the project's Settings hold the list.
- A report owes no new review when the last one held every criterion and left nothing to
  fix, and nothing changed since, or only files you list as needing no second review.

## In the sidebar

With the look on, the switch beside the name has a mode Projects. It lists the projects, each
with who waits for you and what works, and a click opens its coordinator. "New project" adds
one. An amber dot in the switch says that something waits for you, in whichever mode you are.

A project's row has a menu, behind three dots or a right click: its settings, its overview, Roll
over now, Pause, Archive resolved threads, Archive and Delete. What cannot act is not there, so a
paused project has Resume and no rollover.

If the coordinator is on your screen when it rolls over, the new one takes its place, with what you had
typed. The old session is archived a few seconds later.

In the mode Code the sidebar has no rows for coordinators and threads, nor for a workspace
that has nothing else; Settings, Hookah Harness, "Show project sessions in Code" puts them
back. Without the look, Projects is an entry in dsh's own list, which opens a list of all
projects.

## The start screen

Pressing Projects opens it. Its input field writes to the coordinator of the project chosen
under it, and opens that session once the message is sent. What is typed moves along when you
choose another project. Below stand what needs you, what works now, and four figures over all
projects, archived ones included: today, the last seven days, how much was read from the
cache, and how many threads passed their check at the first try.

A project without a coordinator, or whose coordinator was archived in dsh, opens a page of its
own instead: your first message there starts the coordinator, and "Start a thread without one"
starts a single thread that reports to nobody but you. While a project is paused, a first
message waits for Resume.

## In the coordinator's session

A project you add on the page starts its coordinator by itself. Its session panel lists the
project's threads, one line each with its state, the resolved ones folded under them. A click
opens the thread beside the coordinator. The menu that switches between Chat and Trajectory has a third
view there, Project, which has the whole pane: the input field comes back with Chat. At the left
stand what the coordinator asks, proposed rules, the threads, open pull requests and what is
done, by day, with Find once there are more than nine. A bar tells how far a thread is: work,
check, review, merge. At the right stand spend, the coordinator, pause and first-try passes, or
the thread you click. A narrow pane has the figures on top and opens a thread under its row.

## The coordinator's tools

Every tool a session has is described in each request it makes. A coordinator starts
without the ones its job never needs, such as DSH's artifact and daemon tools and
the GitHub tools that write to a repository. They are in Settings, under Coordinator, Tools, in groups: switch one on and the coordinator has it from the next rollover on.

## Work while a merge waits

The coordinator goes on with other work while a pull request waits for your merge, and is
reminded when one is ready and nothing else runs. When it starts a thread whose scope
shares files with other open work, Hookah names that work, so it can wait instead.

## Repositories

A project works in folders and repositories. A repository is given as `owner/name` for GitHub
or as an `https://` or `ssh` address, and Hookah clones it to `repos/<project>/<name>` beside
the project's own folder.

- Git signs in with what the computer already has. Hookah asks for no password, and refuses an
  address with a password or a token in it.
- The suggestions come from `gh`. Without it an address, a name or a path still works.
- A clone that dsh's end cut off starts again when dsh is back.
- Submodules are not cloned.
- Delete the clone too is off while the clone has a changed, new or ignored file, a stash, a
  thread's worktree, or a commit that its origin lacks.

## Your checkout

Hookah keeps each project folder's own checkout level with its remote branch, so
new threads start from the newest code. It does this before each new thread, and when a
pull request merges that the coordinator follows or that Hookah opened: it fetches the
branch the folder has checked out, then fast-forwards the checkout. A thread that takes over
from a failed one starts from that thread's branch instead.

- It never touches your work. When a file you changed or added is in the way, ignored files
  included, the checkout stays as it is, and the thread starts from the fetched commit
  instead.
- When your branch has commits of its own, the checkout stays as it is and threads
  start from your branch.
- It never resets, stashes, switches branch, commits or pushes there.
- A folder with no remote branch to follow is left alone.
- The repository's own Git hooks, such as `post-merge`, do not run for it: a thread can
  write them, and they would run outside its sandbox.

## Other plugins

**tersio.** Threads cannot use tersio's `rtk_run`, because it runs every command in
your home folder instead of the thread's worktree. They use DSH's `bash` instead.
While tersio's RTK mode is on, tersio sends every `bash` command through the `rtk`
binary, and without that binary every `bash` call fails with `rtk is not installed`.
Install it with `tersio doctor --fix rtk`, or turn RTK mode off; otherwise threads
have no shell and stop as blocked.

## Two dsh at the same time

Projects keeps everything in `~/.dsh/hookah-harness/projects`, and only one dsh at a time
works with that folder. If you run two dsh with different profiles, the second one shows on
its Projects page which process has it, and opens the projects once that one stops. To use
projects in both, give one of them a folder of its own in its profile's `cordis.patch.yml`
and restart it:

```yaml
- id: hookah-projects
  config:
    root: !!js dshHomePath('hookah-harness', 'projects-2')
```

## Memory

A project's memory is a folder of Markdown files: `MEMORY.md`, which each new session
of the project gets, and one file for each topic, read when it is needed. The
coordinator adds to it, one dated line for each fact, with its source; you can add lines
yourself with `/projects memory append`.

- A session reads a topic a page at a time, the newest page first. A page holds
  about 12,000 characters and says which lines it left out.
- A search looks for words in `MEMORY.md`, all topics and the archived lines. It uses
  no model and no index.
- On dsh 0.4 a search also returns up to five excerpts from past sessions of the project,
  each with its date and whether you or an agent wrote it. It uses the index dsh keeps of
  your sessions. This is for the coordinator and for sessions you open in the project's
  own folder; threads and reviewers get the memory files only.
- A topic past 24,000 characters moves its oldest lines to
  `archive/older/<topic>.md`, until one page is left. Nothing in `archive/` is ever
  deleted; it also holds a copy of each file made before a rewrite.
