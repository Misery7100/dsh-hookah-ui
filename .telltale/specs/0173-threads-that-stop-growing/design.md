# Spec 0173 — Threads that stop growing

- **Status:** Accepted 2026-12-30 — the owner approved all three phases and the review replay of section 10.
- **Scope:** five changes to Hookah Projects' engine: a thread is summarized in the middle of its work, goes on by itself after the step cap, and stops for the owner when it has used too much; a rule for any input names its real inputs; a defect that comes back is first met with a smaller requirement. It does not change which models run, which tools a thread gets, or how a coordinator rolls over (section 8).
- **Related:** 0119 row 8 (runaway alert), 0120 (ladder), 0122 rows 1, 6, 7 (contract, brief, record), 0126 rows 9 and 10 (step cap), 0128 row 19 (Needs you), 0135 (compaction between rounds), 0141 row 1 (held turns), 0143 rows 15 to 18 ("for every"), 0151 (review replay), 0152 rows 3 and 4 (a kind that comes back), 0165 row 5 (shared values).

---

## 1. Summary

Threads now grow in two ways nothing stops: the context inside one turn, and the task itself, round after round. This spec puts a bound on each. Hookah summarizes a thread as soon as its context passes the limit, also in the middle of a turn. When a defect comes back, the coordinator first asks whether the requirement is needed. A thread past 30 million tokens stops until the owner says to go on.

## 2. Motivation

The owner, 2026-12-30: "one thread spent about 150M tokens already … Maybe we doing something wrong? Or maybe spec quality is bad? Now we need to do a big effort into the engine optimization."

From the logs of one real project, 20 to 30 December 2026: 92 threads, 2,068M tokens.

- **Context.** 71% of the threads' context tokens were sent in calls above 150k of context. Threads are only summarized between turns, and a turn has up to 100 calls: the largest thread reached 372k.
- **Concentration.** The median thread used 5.6M tokens. The ten largest used 53% of all.
- **A requirement no one could meet.** The thread that prompted this spec, 157M tokens, had the criterion "for every pair of distinct supported inputs, fingerprints differ" over a field typed `Any`. The one shipped type has a single text field. The encoder grew to about 960 lines with a test file of 4,899, while reviewers tried classes changed at runtime.
- **Only one direction to go.** In 19 hours the coordinator put the same returning defect to the owner twelve times. The options were another design, another round, a stronger model or a hold. Dropping the requirement itself was never one of them, also after the coordinator had called the cases "near-zero real-world value".
- **Long contracts go with heavy threads.** With 8 or more criteria the median is 59M tokens (15 threads); with fewer it is 4 to 5M (77 threads). Larger tasks explain part of it.

## 3. Current state (verified 2026-12-30)

- `threads.js::startCompaction` runs dsh's `/compact` on an idle thread at or above `threadCompactTokens`, just before a message goes to it. It returns at once when the thread is running.
- dsh's own automatic summary starts near 90% of the model's window. Its threshold is a setting of each agent preset, out of this plugin's reach (0135 row 2).
- `agents.js::guardSteps` listens to `agent/pre-step` and rejects step `maxStepsPerTurn` + 1. dsh then ends the turn with reason `blocked`. The messages claimed for a rejected step are gone unless the listener keeps them, as it does for a paused project in `project.held`.
- `reports.js::wake` reports a turn stopped at the cap to the coordinator, which must send a message before the thread goes on: 21 times in the project above, each a call of the coordinator's model.
- `spend.js::alertRunaway` compares dollars since the last report with `runawayUsd`. On a cheap model it says little: the 157M thread cost $1.68 at the saved prices.
- `prompts.js` asks for "for every X, Y" criteria. `store.js::reviewBrief` tells the reviewer to "try inputs beyond" the listed cases. Neither says which inputs are real.
- A report carries the usage since the last report, never the total or the size of the change.

## 4. Goals / Non-goals

**Goals**

- A thread's context stays near the limit during a turn as well.
- The coordinator is not woken for something Hookah can do itself.
- A criterion about any input can be met, and the reviewer and the bots are held to the same inputs.
- The owner sees what a returning defect has cost and can drop its requirement in one answer.
- No thread uses more than 30M tokens without the owner knowing.

**Non-goals**

- Fewer or shallower reviews.
- A limit on the number of rework rounds; that rule stays as it is.

## 5. Design

### 5.1 Summarize in the middle of a turn

The `agent/pre-step` listener that holds the step cap reads the thread's context, as `startCompaction` does. At or above `threadCompactTokens` it keeps the claimed messages and rejects the step. dsh ends the turn. Once the agent is idle, Hookah runs `/compact` and sends the thread a message that has it go on, then the kept messages in their order. The coordinator hears nothing of it.

The message carries the contract again. A summary may drop a criterion's wording, and threads will now be summarized more often.

One attempt that leaves the context at or above the limit is the last until the thread's next report. Without that, a limit below the size of a fresh context would stop every step.

A replay of the recorded contexts, with each summary starting again at 45k:

| Limit | Context tokens left | Summaries | Threads past 30M |
| --- | --- | --- | --- |
| 80k | 37% | 547 | 4 |
| 100k | 42% | 328 | 5 |
| **120k** | **47%** | **226** | **6** |
| 150k | 54% | 152 | 8 |

120k is the pick: lower limits summarize far more often for little gain. The replay leaves out what a thread reads again after a summary, so the real saving is smaller.

**Rejected:** a lower threshold in dsh's own preset. It would hold for every session on that preset, the owner's own as well, and presets are the owner's.

### 5.2 Go on after the step cap

The first time a turn reaches the cap after a report, Hookah tells the thread to go on. The second time in a row it reports as today. The cap still catches a thread that runs in circles, after 200 calls.

### 5.3 Name the inputs

A criterion gets an optional field `inputs`: what can really produce X, as callers, fields or files. The spawn tool refuses a criterion the reviewer settles that says "for every", "for any" or "for all" without it. In the project above 50 of 511 criteria are of this kind or close to it.

The reviewer may try any input those sources can produce. One they cannot is a `note:` line, which counts as nothing. A bot's finding outside them is answered under Deviations and fixed only when the coordinator asks. For a security criterion the source is whoever can send the input, so hostile inputs stay in.

### 5.4 Ask whether it is needed

When a defect comes back, the read-only subagent first answers who needs the behaviour and what real caller or data makes the case. Next it answers whether dropping, narrowing or declaring something removes the whole kind. Only then does it design. If the smaller requirement would do, the coordinator puts that to the owner at once. If the defect comes back after the design, the first option is always to drop or narrow the requirement.

Every report gets a `So far` line with the totals, so the question can say what the defect has cost.

### 5.5 Stop at 30 million

`threadStopTokens`, 30,000,000 unless changed and 0 for never, counts all tokens of a thread, its subagents and the threads it was escalated from. At the limit the next step is rejected and the thread reports with a `Stopped` line. It takes no message until the owner presses `Go on` in Needs you, which allows as much again.

It counts tokens and not dollars: a cheap model hides the growth, and the tokens are what the work and the subscription are measured in.

**Rejected:** letting the coordinator lift it after the owner answers. The message that hands a coordinator over has the same source as one the owner typed, so Hookah could not tell the two apart.

## 6. Tests

1. A turn at the limit is stopped, summarized and continued. The coordinator gets no report, and the kept messages arrive once and in order.
2. A summary that fails or frees too little lets the turn go on, with no second attempt before the next report.
3. A reload between the stop and the message that continues resumes the thread.
4. The first cap continues and the second reports; a report starts the count again.
5. The spawn tool refuses "for every" without `inputs`, and takes it with them, or when CI or the owner settles the criterion.
6. A `note:` line changes no figure of a review.
7. Past `threadStopTokens` the message tool refuses, `Go on` lifts it once, and an escalated thread counts what came before.
8. On a trial home with the scripted model: one thread is stopped in the middle of a turn whose last entries are tool results, and goes on from its summary.
9. The replay of 0151 with the new brief finds no fewer known defects than 8.5 of 29.

After release, on the owner's next 20 threads: median context per call, tokens per thread, and first-try passes, against 171k on average, 5.6M and 188 of 259.

## 7. Docs

`CHANGELOG.md` under Changed. The hint of `Compact a thread at` in Settings, and one new field.

## 8. Out of scope

- **The coordinator's cost.** Its model and its subagents are about $87 of the project's $112. That is a choice of models and of what a coordinator does itself, and it needs its own measurements.
- **The tools a thread is given.** About 25k tokens of tool descriptions go with each request. It is next in line: worth it, but which tools a thread can do without has to be read from the logs first.
- **A swarm of small models** for reading and searching. A pilot with a benchmark of its own.
- **Clearing out old review rules.** Those are the owner's; the page already removes one with a press.

## 9. Risks

- **A summary loses something the thread needs.** It then reads files again, or repeats an attempt that failed. The contract is sent again, and the first-try passes after release show it.
- **Inputs named too narrowly** hide a real defect. The reviewer still reports it as `defect:`, which counts, when real code can reach it.
- **The coordinator writes empty `inputs`** to get past the check. The reviewer sees them, and the owner sees them in the spec.
- **A large task that is right** stops at 30M. One press lets it go on; 6 of 92 threads would have been stopped.

## 10. Unresolved questions

- Whether the replay of 0151 may be run: 24 reviews, about $2 at list prices.
- The owner's saved value of `Compact a thread at` is 150,000, so a new default does not reach it. Either they set 120,000, or it stays at a little less gain.

## 11. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 12. Phasing

- **P1 — The context.** Sections 5.1 and 5.2.
- **P2 — The question.** Sections 5.3 and 5.4.
- **P3 — The stop.** Section 5.5.
