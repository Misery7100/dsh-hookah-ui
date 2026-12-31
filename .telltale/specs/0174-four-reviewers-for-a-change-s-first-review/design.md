# Spec 0174 — Four reviewers for a change's first review

- **Status:** Accepted 2026-12-31 — the owner approved it with four reviewers again after a round that rewrites half of the change (row 17).
- **Scope:** the first review of a thread's change is done by four reviewers at once instead of one, their findings become one sorted list, and later reviews look at the fixes only. Touches `plugins/projects/host/reviews.js`, `store.js`, `prompts.js` and `values.js`, and one field in Settings. The way a review is owed, recorded and reported stays as it is.
- **Related:** 0122 rows 6 to 8 (brief, record, owed), 0131 rows 17 and 25 (reviewer model, reviews the coordinator starts), 0137 (later reviews, carried reviews), 0147 (Hookah runs the review), 0151 row 3 (`defect:` lines), 0165 row 5 (shared values), 0173 rows 10 and 14 (real inputs, a kind that comes back).

---

## 1. Summary

When a thread first reports done, Hookah starts four read-only reviewers instead of one. The first gets today's brief. The other three each look for one kind of defect: broken callers, two things at once, unusual data. A fifth pass joins what they found into one list and marks each finding `must` or `minor`. The thread gets the whole `must` list in one round. Minor findings are kept in a file and block nothing. Every later review is one reviewer who checks the fixes.

## 2. Motivation

**A thread is reviewed 3.2 times.** One real project had 292 reviews over 90 threads by 30 December 2026. They named 65 broken criteria and 198 departures. Each round costs a review, a rework turn and a turn of the coordinator.

**One reviewer sees a third of what is there.** A pilot gave three past changes of that project to 36 Flash reviewers, 12 for each change: six with today's brief and six with one focus each. The changes have 21 known defects between them. Each set below is scored by the share of those defects it found, averaged over the three changes:

| Set | Found | Cost a change |
| --- | --- | --- |
| Today's reviewer | 36% | $0.10 |
| Today's reviewer, four times | 67% | $0.39 |
| Today's + unusual data | 67% | $0.20 |
| Today's + unusual data + two at once | 79% | $0.29 |
| **Today's + unusual data + two at once + callers** | **86%** | **$0.37** |
| The same + failure paths | 86% | $0.48 |

So what one round misses, the next one finds, and the thread is sent back again.

**Many findings are true but small.** Fresh checkers read 30 of the Flash findings without knowing where they came from. None was wrong: 18 were real, 10 minor, 2 already known. Four reviewers without a sorting step would give a thread more to do, not less.

What the pilot does not show:

- Three changes of one project is a small sample. The order of the sets is less certain than the gap to one reviewer.
- The focuses were written by someone who knew three of the defects.
- The list of defects holds only what some review found, mostly those of Flash.
- Each pilot reviewer had its own copy of the repository. Section 5.2 has them share one.
- A sorting step was never tried. Phase 1 tries it before anything is built on it.

## 3. Current state (verified 2026-12-31)

- `reports.js` calls `reviews.js::runReview` for a done report that owes a review, and sends the report with what it returns.
- `runReview` writes the brief to `<home>/reviews/<thread>.md`, starts one subagent of the coordinator with `subagents.startActivation`, waits 45 minutes at most, and reads the reply with `store.js::parseReview`.
- A reviewer that fails is not tried again: the report says `Review: not run` and the coordinator starts one itself. In the pilot one of 36 small-model reviewers ended on a rate limit of the provider, which dsh does not retry.
- dsh runs at most 8 subagents of one coordinator at a time (`subagents.maxActiveSubagents`). One more is refused with the code `ACTIVATION_LIMIT_REACHED`.
- `store.js::reviewBrief` has a later reviewer read first what changed since the last review. It still asks for every defect in the whole change.
- The reviewer works in the thread's own worktree. Only the brief keeps it from writing there.
- `parseReview` counts `contradicts`, `omits`, `adds`, `settles`, `weakens` and `defect` lines alike. Nothing tells a lost record from an unclear comment.

## 4. Goals / Non-goals

**Goals**

- Most of what is wrong with a change is known after its first review.
- A thread is sent back once with everything, and only for what matters.
- A later review cannot reopen the whole change.
- A rate limit does not cost a review.

**Non-goals**

- A general swarm for any task. This is one fixed use with a known gain.
- Reviewers that write or fix. They stay read-only.

## 5. Design

### 5.1 Who reviews

A review is a *first review* when the thread has none recorded. It gets `reviewers` reviewers, a shared value from 1 to 4, usually 4. They are added in the order of the table in section 2, so 1 is today's review.

| # | Name | Added to the brief |
| --- | --- | --- |
| 1 | `the contract` | nothing |
| 2 | `unusual data` | `For every collection, row or entry the change handles, take none, one, many, duplicates, and a mix of old and new ones: which one is handled wrongly?` |
| 3 | `two at once` | `Take two callers, workers or events that overlap at every step of the changed code, in either order, and a repeat of the same one: which order leaves something wrong?` |
| 4 | `callers` | `For every changed function, read each caller and each sibling that does the same job another way: which one is now wrong, or was left without the change?` |

Reviewers 2 to 4 get today's brief with a last part: `Your focus: {name}. {text} Other reviewers take the rest, so spend everything on this. Criterion verdicts are optional; report what you find as defect lines, each with the input or order that shows it.`

All run on the project's reviewer model.

**Rejected:** splitting the criteria between two reviewers. With two focuses added it found 81% at best, and no reviewer sees the whole contract.

**Rejected:** a small model. Qwen4 35B found 66% with four focused reviewers at nearly the price of Flash, and three of its 36 runs failed.

### 5.2 How they run

They share the thread's worktree, so nothing has to be installed again. Two lines go into each brief of a first review: write nothing into the worktree, use a folder of one's own outside it; and only reviewer 1 may run the whole suite.

Hookah's reviewers of one coordinator use at most two slots fewer than dsh allows, so the coordinator keeps two for its own subagents. The rest wait their turn, in the order their threads reported.

A reviewer that ends with `error` is started again after one minute, and once more after five. A start refused with `ACTIVATION_LIMIT_REACHED` waits for a free slot and is not counted as a try. Each reviewer has 45 minutes from its own start; the whole review has 90.

When reviewer 1 has no verdict in the end, the review is not run, as today. When only others are missing, the review stands and says so: `Reviewers: 3 of 4 answered; missing: callers.`

What stops a review today stops all of its reviewers.

**Rejected:** a copy of the worktree for each reviewer. A copy has no installed packages, and making them takes minutes and gigabytes for each change.

### 5.3 One list

Hookah numbers every open line of the replies: `R2.3` is the third of reviewer 2. An open line is a broken or unproven criterion or a departure line, as `reviewLines` picks them today. With more than one open line in all, a fresh read-only subagent on the reviewer model, the *sorter*, gets the contract, the numbered lines and the paths of the full replies. It answers one line for each problem:

```text
must (R1.2, R3.1) A3: what goes wrong and when, path:line
must (R2.1): what goes wrong and when, path:line
minor (R4.2): what, path:line
known (R3.4): what, and the decision or line that chose it
```

- `must`: real callers or real data reach it, and it loses or damages data, gives a wrong result, lets in what must be refused, stops the work, or goes against a criterion or a decision.
- `minor`: true, and none of these.
- `known`: a decision of the contract or a comment in the code chose it.
- When it cannot tell, it writes `must`.

The sorter looks at the code of each line but looks for nothing new.

Code keeps it honest. A number the answer leaves out goes on the list as `must`, in the reviewer's words. A criterion that reviewer 1 called broken stays `must`. A line that names a criterion makes that criterion broken in the record. If the sorter fails, every open line counts as `must`, and the report says the list was not sorted.

### 5.4 What the coordinator gets

The Review part of the report keeps its first line and its place:

```text
Review: 7 held (A1, A2, …), 1 broken, 3 must fix, 4 minor.
must A3: …
must: …
Minor, not to be sent back: <home>/reviews/<thread>.minor.md
Full replies: <home>/reviews/<thread>.reply.md
```

The coordinator's rules change in one place: every `must` line goes back to the thread in one message; a minor line never does, and is not a reason to keep a thread open. When it reports finished work to the owner it gives the number of minor findings and the file.

### 5.5 Later reviews

One reviewer. Its brief lists the `must` lines of the last review and asks for one line on each, `fixed` or `still there`, with evidence. Next it reads what changed since that review and reports defects in those lines only. A defect elsewhere is reported when it meets one that is `must`; it is told not to look for them.

Its own findings are not sorted by a second subagent. It gets the meaning of `must` and `minor` in its brief and writes the words itself.

A round that rewrites the change is no small fix. Whether such a round gets four reviewers again is row 17.

### 5.6 Settings

`Reviewers` under Checks, below `Reviewer`: a number from 1 to 4, for all projects and for one, as every shared value. Hint: `How many review a change the first time. Later reviews always have one.`

## 6. Tests

1. A first review starts four, a later one starts one, and `reviewers: 1` gives today's brief to the letter.
2. With 8 slots, two threads that report together start 6 reviewers and then 2.
3. A reviewer that ends with an error is started again twice; `ACTIVATION_LIMIT_REACHED` uses up no try.
4. Without reviewer 4 the review is recorded and names it; without reviewer 1 it is not run.
5. A number the sorter leaves out comes back as `must`; a broken criterion cannot become `minor`; a failed sorter loses nothing.
6. A new turn of the thread, a pause and an unload stop all reviewers.
7. The report has the `must` lines, and the minor file has the rest.
8. A later brief lists the last `must` lines and none of the minor ones.
9. On a trial home with the scripted model: a whole first review, a rework and a second review.

**Measured after release**, on the next 20 threads that are reviewed, against the project of section 2: reviews per thread (3.2 before), tokens per thread (5.6M at the median), and defects that a bot, CI or the owner still finds.

## 7. Docs

`CHANGELOG.md` under Changed, and the section `Reviews` of `plugins/projects/README.md`.

## 8. Out of scope

- **Fixing by several agents at once.** dsh's agent teamwork gets its own test, on one real merged list, after this is built.
- **Showing minor findings on the project's page.** First see how many there are and whether anyone reads them. A page needs a sketch.
- **Fewer reviewers for a small change.** A small diff already costs each reviewer less, and nothing measured says where the line would be.

## 9. Risks

- **It costs more if the rounds do not get fewer.** $0.27 more for each first review is about $24 over 90 threads at list prices, in a project that cost $112. The measurement of section 6 decides whether it stays at 4.
- **The sorter calls a real defect minor.** Phase 1 measures it, doubt counts as `must`, and the minor file keeps the line.
- **Four reviewers load the computer.** One suite at a time for each change, and six reviewers at most for each project.
- **A reviewer writes into the shared worktree.** Today's brief forbids it as well, and three more readers make a slip more likely. A thread's `git status` before and after the review shows it, and the report says so.
- **A later review misses what the first one missed.** With 86% found the rest is small, and bots, CI and the owner still look.

## 10. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 11. Phasing

- **P1 — The sorter, tried first.** Its prompt and parser, run on the pilot's saved replies: 6 runs, 2 for each change, started by the owner on the dev dsh. It passes when no finding is lost and at most 1 in 10 of the findings the checkers called real is sorted as minor. If it fails, the prompt is changed once and tried again; after that the owner decides.
- **P2 — Four reviewers and one list.** Sections 5.1 to 5.4 and 5.6. Waits on P1.
- **P3 — Later reviews.** Section 5.5, and the docs.
