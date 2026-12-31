# Spec 0176 — Memory that finds what sessions said

- **Status:** Accepted 2026-12-31 — the owner approved building both phases, with the repeat test on their AI Exchange account. Both are done: 27 of 30 questions right with the built tool (phase 2, log).
- **Scope:** a coordinator's search in the project's memory also returns what people and agents said in the project's past sessions, from the index that dsh 0.4 already keeps. Touches `plugins/projects/host/memory.js`, `store.js` and `agents.js`. The memory files, what is injected into a session, and the memory of threads and reviewers stay as they are.
- **Related:** 0175 (search in memory files; its phase 3 log holds the comparison this spec follows from), 0174 (reviewers don't see each other's findings), 0111 (memory files). Outside: dsh's `dsh-session-search` and `dsh-session-search-sqlite`.

---

## 1. Summary

`projects_memory_read` with `search` answers in two parts. First come the matching memory lines, as today. Below them come up to five excerpts from past sessions of the project, each with its date and who said it. No new tool, no new field, no index of our own, no model call. Only coordinators get the second part.

## 2. Motivation

**Memory holds only what somebody wrote down.** In the comparison of spec 0175, ten of thirty questions asked for things that were only said in sessions. Our memory answered none of them, EverOS seven.

**A trial closes that gap.** The same thirty questions, three times each, answered by the same model and marked without names:

| Memory | Right of 30 | Recent | Skipped before 0175 | Only in sessions | Tokens read per question |
|---|---|---|---|---|---|
| Files only (0175) | 19 | 10 | 9 | 0 | 14,772 |
| EverOS | 19 | 6 | 6 | 7 | 15,903 |
| Files and sessions, every word needed | 22 | 10 | 9 | 3 | 16,021 |
| **Files and sessions, most words** | **26** | 10 | 9 | 7 | 15,378 |

The trial searched the stored text of 435 sessions with a small script. It did not use dsh's index, so phase 2 asks the questions again with what is built.

## 3. Current state (verified 2026-12-31)

- `memory.js::memoryReadTool` searches `MEMORY.md`, the topics and their archives through `store.js::searchMemory`. Every session that gets the project's memory has the tool: coordinators, threads, their subagents, and sessions the owner opens in the project's folder (`agents.js::equipRead`).
- dsh 0.4 mounts `ctx.sessionSearch` in its base bundle with `warmup: false`: the index is built in the background once somebody searches. It holds titles, what the user sent, answers, thinking and tool calls. Text that a plugin or dsh adds as a user message is left out.
- One query returns at most one hit per session, only where one message has every word, with an excerpt of 160 characters. It can be limited to sessions whose folder is in a given list.
- Every session that Hookah starts for a project runs in the project's home folder. In the real project all 646 stored sessions do, 555 of them under the folder's name from before the plugin was renamed.
- dsh 0.3 has no such service.

## 4. Goals and non-goals

**Goals**
- A coordinator finds what was said and never written down, with the search it already uses.
- At least 24 of the same 30 questions right with the built tool, and no more wrong answers than files alone gave (4 of 90).

**Non-goals**
- A search by meaning. Words were enough for 26 of 30.
- Writing found things into memory by itself. The coordinator decides that, as today.
- Tool results and thinking. They are long, and the trial did without them.
- Session search in Chat and Code.

## 5. Design

### 5.1 The answer

```text
[2 lines have every word, newest first]
backlog-state: - 2026-12-29: …
…

[7 messages in past sessions have every word; the best 5 follow]
2026-12-24, owner: …
2026-12-24, agent: …
```

An excerpt has at most 1,200 characters, cut around the place where most of the words stand together, with line breaks as spaces. Five excerpts are at most 6,000 characters on top of the 12,000 for memory lines.

The owner's words are marked `owner` only in a session where a person writes: a coordinator or a session of the owner. In a thread or a subagent what the "user" sent comes from another agent, so it is marked `agent`.

With `topic` the search stays in that topic, without sessions.

### 5.2 Most words

First a query with all words. Where it finds fewer than five sessions and there are two or more words, each word is asked for alone, and the messages with the most of the words fill up the rest. The first line then says how many of the words they have.

**Rejected:** needing every word. A third of the model's searches found nothing that way (85 of 254), and four questions fewer were right.

### 5.3 Whole text of a hit

dsh's excerpt of 160 characters is too short to answer from, and its length is a setting of a plugin that isn't ours. So the message is read from its session through `sessionController.events`, one page that ends at the hit, and cut here.

### 5.4 Who gets it

Coordinators, and sessions the owner opens in the project. Not threads and not subagents: a reviewer that could search sessions would read the findings of the reviewers beside it (0174), and a thread would pay for text that its contract doesn't need. The running session is left out of its own search.

### 5.5 An index that is not ready

When a coordinator starts, one search in the background makes dsh build the index. While it is incomplete, the first line of the second part says so with dsh's counts. When the service is missing or fails, the search returns memory lines alone, and on dsh 0.3 the tool's description doesn't mention sessions.

### 5.6 Which sessions belong to the project

Sessions whose folder is the project's home folder, `store.js::projectHome`, or its old place `<dsh home>/sensencajo/projects/<id>`, where most sessions of the first projects are. Sessions of the owner in the code folders are left out: they are not of the project, and their folder can belong to two projects.

## 6. Tests

- All words in one session; words spread over messages; more than five sessions; no hit; one word; a word that needs the two parts to differ.
- The excerpt: start, middle and end of a message, a message shorter than the excerpt, letters outside the basic plane at the cut.
- Who gets it: a coordinator and the owner's session do; a thread, a reviewer and a subagent of a subagent don't.
- The running session is not in its own results; a session of another project is not either.
- No service, a service that throws, an index that is not complete, a session that was removed after it was indexed.

## 7. Docs

The README section "Memory" gets two sentences, `CHANGELOG.md` one entry. The coordinator's own rules stay as they are; the tool's description names the second part.

## 8. Phasing

| Phase | Content | Done when |
|---|---|---|
| 1 | The second part of the search: query, most words, whole text, who gets it, an index that is not ready | Tests for each; a real dsh 0.4 in a trial home returns a session's sentence that no memory file has |
| 2 | The thirty questions again with the built tool on a copy of the real sessions, same model and marking | At least 24 right and at most 4 wrong answers of 90, or the owner decides |

## 9. Risks

- **An old statement beats a newer decision.** Memory lines come first and every excerpt has a date. In the trial 2 of 77 answers were wrong.
- **Text reaches another provider.** A coordinator on another provider than an earlier thread sends that thread's words there. Only sessions of the same project are searched.
- **Thirty questions tuned to one project.** The trial was run once with the first settings chosen, and not tuned on the questions.
- **dsh changes its search service.** It is used in one place, and without it the tool works as today.

## 10. Decisions

In `decisions.yaml`; read them with `telltale show 176`.
