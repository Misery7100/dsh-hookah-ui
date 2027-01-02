# Spec 0179 — A tester in a change's first review

- **Status:** Complete 2027-01-02 (accepted the same day)
- **Scope:** the first review of a thread's change gets one more subagent, a tester. It writes tests from the rules before it reads the change, runs them, and reports what fails. Its findings join the one list of spec 0174, and its failing tests go to the thread as proof. Touches `plugins/projects/host/reviews.js`, `store.js`, `agents.js`, `prompts.js` and `values.js`, and one switch in Settings.
- **Related:** 0174 (four reviewers, the sorter, later reviews), 0124 row 3 (a coordinator's subagents are read-only), 0147 (Hookah runs the review), 0173 row 10 (real inputs), 0122 row 6 (the contract is what a reviewer gets, never the thread's account).

---

## 1. Summary

Today four reviewers read a change. None of them has to prove anything by running it. This spec adds a fifth subagent that starts from the other end: from the contract it lists what the change must do, writes a small test for each case, runs them, and only then looks at the code. What fails is a finding with its proof attached.

## 2. Motivation

**Reading misses what nobody thinks to try.** One feature was built by agents four times, each build with known serious bugs, six in all. Two runs of four reviewers for each build read them. Both runs missed the same bug: a documented way to order a startup step that cannot be built at all.

**Tests from the rules found it.** On 1 January 2027 eight testers got the same four builds, two for each. Measured against the same six bugs:

| Who | Found |
| --- | --- |
| Testers alone | 3 |
| Reviewers, regular Flash | 4 |
| Reviewers, regular Flash, and testers | 5 |
| Reviewers, abliterated Flash | 5 |
| Reviewers, abliterated Flash, and testers | 6 |

- Both testers of that build found the bug the reviewers missed. The test files of all eight catch it when they are run on that build.
- They reported 10 failing tests. All fail again on a clean copy. 8 are right; 2, which are one complaint, fail on every build and are doubtful.
- Their other new findings were small, and reviewers had them too.
- A tester cost about $0.23 and took 12 to 19 minutes, about twice a reviewer.

What this does not show:

- It is one feature in one Python project, with two testers for each build. The one bug they added is the whole gain.
- Testers ran on regular Flash only.
- Only one of the eight files has a test for the bug of a missing spec, and two for that of an application's own keyring. One tester finds a part of what testers can find.

## 3. Current state (verified 2027-01-02)

- `reviews.js::runReview` starts `REVIEWERS` (four) for a first review and after a rewrite, and one for any other. Each gets `store.js::reviewBrief`, reads the thread's own worktree, and answers in lines that `openLines` finds.
- A sorter joins the open lines into one list of `must`, `minor`, `known` and `wrong` (0174 rows 10 to 12).
- `agents.js::equip` gives every subagent of a coordinator a list of denied tools, `write` and `edit` among them, and DSH's read-only sandbox. Such a subagent cannot keep a file, so it cannot write a test and run it.
- DSH's `startActivation` takes `cwd` and `childId`. In the mode `workspace-write` only that folder and the computer's folder for temporary files can be written. The rest of the disk can be read.
- The eight testers worked in just that way, by accident: their worktrees were read-only, they kept the test file in a folder of their own, and ran it against the worktree with the worktree's own packages.

## 4. Goals / Non-goals

**Goals**

- A bug that the contract's words rule out, and that a test can show, is found in the first review.
- A thread gets a failing test with a finding, not only a sentence.
- The thread's worktree stays as the thread left it.

**Non-goals**

- Replacing reviewers. Alone, testers found half.
- A test suite of Hookah's own. What is worth keeping, the thread takes into the project's tests.

## 5. Design

### 5.1 When it runs

Whenever `runReview` starts the reviewers of a first review, also after a rewrite (0174 row 17), it starts the tester beside them. It needs a contract with criteria. A shared value `tester`, on unless changed, switches it off for all projects or for one. It does not depend on `reviewers`.

It is the fifth in the order, so places for subagents go to the reviewers first. It has their 45 minutes, their tries after an error, and the review's 90 minutes.

**Rejected:** two testers. All eight files catch the bug that one was added for, and the second costs as much as two reviewers. Section 6 measures whether that holds.

**Rejected:** a tester in place of the fourth reviewer. Nothing measured says which reviewer could go.

### 5.2 Where it writes

Hookah makes an empty folder `<home>/reviews/<thread>.tests`, and the tester starts in it with the sandbox mode `workspace-write`. It may use `write`, `edit` and `apply_patch`; every other denied tool stays denied. The worktree is outside that folder, so it cannot be changed.

An old folder is removed when the thread's next first review begins, as the other review files are.

**Rejected:** a worktree of its own. It has no installed packages.

**Rejected:** a tool that takes a test and runs it. The sandbox does the same with the tools the model knows.

### 5.3 Its brief

The brief is that of the trial, with the folder and the answer changed:

```text
Try to break one finished change with tests you write from its rules.
Worktree: {worktree}. You can read it and run its code, not change it.
Your folder: {folder}. Write your tests there and nowhere else. Run them against the worktree, with the worktree's own packages and test settings.
Base commit: {base}
Spec: {spec}
{the contract, without how each criterion is checked}

Work in this order:
1. Read the rules and the spec. Do not open the change yet: no git diff, and none of the tests it added.
2. For each rule, list the cases its words promise: every way to do it that the text names, every way the public API lets a user do the same, every value the text calls right or wrong, and each rule together with every other rule it can meet. Read the public API as it was at the base commit (git show {base}:path) to learn those ways, not to learn how the change works.
3. Write one small test for each case, with what the rule's words say must happen. A thing that worked at the base commit and that no rule changes must still work: add tests for those near the change too.
4. Run them.
5. Only now read the change, and only to tell for each failing test whether the test is wrong or the change is. Correct a wrong test. Never weaken one because the code disagrees with the rule.

Answer with one line for each case where the change is wrong: 'A1: broken — what goes wrong and when, test: {file}::{name}', or, when it breaks no criterion, 'defect: what goes wrong and when, test: {file}::{name}'. Put the worst first. Then one line: 'tests: how many written, how many fail'. A case without a failing test does not count. Finding nothing is a valid answer.
If no test can be run here, answer only: 'tests: none could run, and why'.
```

The project's review rules follow, as in every reviewer's brief. The check of a criterion is left out, so that the tester does not write the test the thread already has.

### 5.4 Its findings

They are numbered `R5.n`, by the place of the tester after four reviewers, and go to the sorter with the rest. The sorter's brief has one more line when there are any:

`A line of the tester names a test in {folder}. Run that test alone. It is wrong when the test passes, or asks for something neither the contract nor the spec says and the base commit did not do.`

`Held` lines are not asked for, and a criterion the tester does not name stays as reviewer 1 has it.

Without an answer, or with `tests: none could run`, the review stands and the report names it: `Reviewers: 4 of 5 answered; missing: the tester (no test could be run: {why}).`

### 5.5 What the thread gets

A `must` line that came from a tester's line keeps its `test:` part. The Review part of the report adds, when there is such a line:

`Tests that show it: {folder}`

The coordinator's rule for sending `must` lines back gets one sentence: `When the report names tests that show a line, give the thread their path and tell it to take each into the project's own tests, see it fail, and then fix the change.`

A later review's brief names the test beside the line it checks (`M1 … test: …`) and asks to run it: a line whose test still fails is `still there`.

### 5.6 Settings

`Tester` under Checks, below `Reviewers`: a switch. Hint: `One more subagent tries the change with tests of its own, the first time. It takes about 15 minutes.`

## 6. Tests

1. A first review starts four reviewers and a tester; a later one starts one; switched off, all briefs and the report are those of today to the letter.
2. The tester's session starts in its own folder with `workspace-write`; a write into the worktree is refused; every other subagent stays read-only.
3. Its `broken` and `defect` lines reach the sorter and the list with their test; a tester that finds nothing adds no line.
4. Without the tester's answer the review stands and names it.
5. The report names the folder only when a `must` line came from a test.
6. A later brief names the test of each line it checks.
7. What stops a review stops the tester.
8. On a trial home with the scripted model: a first review with a failing test, the rework, and the second review.

**Measured after release**, with the 20 threads of 0174: `must` lines that only the tester had, how many of them the thread or the owner called wrong, and its cost for each.

## 7. Docs

`CHANGELOG.md` under Added, and the section `Reviews` of `plugins/projects/README.md`.

## 8. Out of scope

- **Running the kept tests by Hookah itself.** The thread takes them into the project's suite, which the project's check runs.
- **Two whole builds that test each other.** It found everything in the trial, for four to five times the cost.

## 9. Risks

- **It costs half as much again.** About $0.23 more for each first review, where four reviewers cost about $0.48. The measurement of section 6 decides whether it stays on.
- **Some projects cannot run a test that stands outside them.** A test runner may refuse a file outside its root, or not find packages. The tester may link what it needs into its folder. If it cannot, it says so and the review stands. Phase 1 tries this on a JavaScript project too, since the trial had only Python.
- **It bends its own test to fit the code.** Step 5 lets it read the change. In the trial no right test was seen to be dropped, but only what the eight wrote down was checked.
- **Its tests use the computer.** They are its own small file, not the whole suite.
- **A test run writes into the worktree.** It cannot: caches go to the tester's folder or are not written.

## 10. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 11. Phasing

- **P1 — The tester and its folder.** Sections 5.1 to 5.3: the start, the sandbox, the brief, and its answer read into lines. Tried once on a Python and once on a JavaScript change with a real model.
- **P2 — The list and the thread.** Sections 5.4 to 5.6, the later review, and the docs.
