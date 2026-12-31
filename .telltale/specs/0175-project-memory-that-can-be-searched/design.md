# Spec 0175 — Project memory that can be searched

- **Status:** Accepted 2026-12-31 — the owner approved building phases 1 and 2, then phase 3 on their AI Exchange account (row 13). All three phases are done; no engine is adopted (phase 3, log).
- **Scope:** reading a project's memory gives the newest lines first, in pages, and can search every topic; a long topic moves its oldest lines aside by itself; then our memory is compared with two outside memory engines on one real project. Touches `plugins/projects/host/memory.js` and `store.js`. What is injected into a session, `rules.md` and the way `MEMORY.md` is tidied stay as they are.
- **Related:** 0111 (index and topic files; row 3 said a read is never cut, rows 6 and 10 the append and the archive), 0122 rows 12 to 15 (sources, retired lines), 0173 (memory given again after a summary). Outside: [EverOS](https://github.com/EverMind-AI/EverOS), [MemOS](https://github.com/MemTensor/MemOS).

---

## 1. Summary

`projects_memory_read` gets two more fields. `search` returns the lines of all topics that have the given words. `before` turns a page back. Without them a read returns the newest 12,000 characters and says what it left out. A topic past 24,000 characters moves its oldest lines into an archive file that search still covers. Nothing is deleted and no model is called. The last phase puts 30 questions from a real project to our memory, EverOS and MemOS.

## 2. Motivation

**A long topic cannot be read whole.** In one real project a topic grew to 226 KB, 286 lines in nine days. Each of its last nine reads came back as 50,000 characters: dsh cuts a long tool result and keeps its start and its end. On 30 December 2026 the coordinator saw the lines of 22, 23, 29 and 30 December and none of those from 24 to 28 December.

**The cut read is also expensive.** Such a read stays in the context for 44 model calls at the median. The nine reads were sent again and again as about 4.9 million tokens. All other memory reads of the same sessions together come to 1.4 million.

**Nothing can be looked up.** To find what was decided on one pull request, a session has to read a whole topic.

**Most of that topic is progress.** 237 of its 286 lines hold the state of a pull request. The rule says memory is for facts, not progress, but the append tool also says "put detail under a topic", and that is where the progress went.

## 3. Current state (verified 2026-12-31)

- `memory.js::memoryReadTool` returns the whole file, `MEMORY.md` or one topic. It has one field, `topic`.
- `memory.js::appendMemory` adds one dated line. Only `MEMORY.md` has a size at which something happens: at 75% of `memoryMaxChars` the coordinator is asked to consolidate it. A topic has no limit.
- `memory.js::rewriteMemory` can replace a topic, but each old line must be kept or listed as retired. In the last 160 sessions of the project nobody did this for the long topic.
- `archive/` beside `MEMORY.md` holds whole copies made before a rewrite, and `retired.md`.
- dsh's `spill-policy` cuts every long tool result, ours included. It adds how many bytes are missing and the path of a file with the whole text, so a session can still open it, at the full price.

## 4. Goals / Non-goals

**Goals**

- A session finds one fact among all topics with one call.
- A read never skips the middle without saying so.
- A topic stays short without anybody's work, and no line is lost.
- A decision about an outside engine that rests on a measurement.

**Non-goals**

- Search by meaning. It needs an embedding model. Section 5.4 shows whether word search is too weak.
- Remembering by itself what sessions said. The same measurement shows whether that is missed.
- Judging which line is progress. Size decides, not meaning.

## 5. Design

### 5.1 Reading in pages

A page is the newest whole lines that fit into 12,000 characters, in the order of the file, at least one line. When older lines are left out, the page begins with:

```text
[lines 262-286 of 286; 261 older lines, 2026-12-22 to 2026-12-29, left out. Turn back with before: 262, or find one with search]
```

`before: 262` gives the page that ends with line 261. A topic with archived lines says so on its first page: `[271 older lines of this topic are in the archive; find them with search]`.

`MEMORY.md` is read the same way. At its usual size of 8,000 characters or less it is one page, as today.

### 5.2 Search

`search` is a string of words. A line matches when it has every word, in any order, without regard to case. When no line has them all, the lines with the most of them are returned, and the reply says so.

It looks through `MEMORY.md`, all topics and their archived lines; with `topic`, through that topic only. It leaves out `retired.md` and the copies made before a rewrite, because they hold what no longer counts.

```text
[3 lines have every word, newest first]
backlog-state: - 2026-12-29: …
deferred-findings: - 2026-12-28: …
backlog-state, archived: - 2026-12-24: …
```

At most 20 lines and 12,000 characters. When there are more, the first line says how many and asks for more words.

**Rejected:** a tool of its own. Each tool description is sent with every request of every session, and one more field costs less.

### 5.3 Moving old lines aside

When an append leaves a topic longer than 24,000 characters, its oldest whole lines move to `archive/older/<topic>.md`, until 12,000 characters or less are left. The lines are added there unchanged. That file is written first, so a crash in between can repeat lines but not lose them. The reply of the append names how many moved and where.

`MEMORY.md` is not touched by this. It keeps its own request to consolidate.

The append tool also says: `Do not log each step of a pull request or a thread; write one line when it settles.`

**Rejected:** asking the coordinator to tidy a topic, as for `MEMORY.md`. It would have to read 226 KB and name every line it drops.

**Rejected:** deleting lines about merged pull requests. Some of them hold the only record of a choice.

### 5.4 The comparison

| Memory | What it holds | How it is asked |
| --- | --- | --- |
| Today's | our files | read by topic, cut by dsh |
| Ours, new | our files | sections 5.1 and 5.2 |
| EverOS | made by its model from the sessions | its search |
| MemOS local | made by its model from the sessions | its search |

What the two engines are, from their code and documents:

- Both keep their data on this computer and look things up by words and by meaning. Both have a dsh plugin that recalls only when a person writes a message. A thread gets its task from Hookah, so it would have to call their search itself.
- EverOS is a Python server beside dsh and needs its own model key. Its plugin accepts dsh before 0.3.
- MemOS runs inside dsh and can use dsh's models. Its plugin accepts dsh up to 0.3.0-rc.4. It sends usage counts to an outside service unless that is switched off. An open report of its users says that nearly all skills it makes are never loaded.

30 questions come from the real project: 10 answered by recent lines of the memory, 10 by lines a read of today skips, and 10 only by what a session said. A fresh reader writes them with their answers and sources before any engine is started.

One model answers all, with the same instruction and at most 6 calls for each question. Another fresh reader, who does not know which memory an answer came from, marks each as right, wrong or not known. Also measured: tokens for each question, seconds, and the cost of building the memory.

An outside engine gets a spec of its own, as an option beside our files, when it has at least 5 more right answers than ours of the 30 and no more wrong ones. Otherwise we stay with ours. When it wins only on the last 10 questions, that spec is about remembering sessions, not about replacing the files.

## 6. Tests

1. A short file reads as today, without a first line in brackets.
2. A long topic: pages from the newest to the first line hold each line once, and the numbers and dates in brackets are right.
3. One line longer than a page is returned alone.
4. Search: every word, another case, no line with all words, one topic, archived lines, and neither `retired.md` nor old copies.
5. An append past the limit moves the oldest lines; topic and archive together hold every line once and in order. A second move adds to the same file.
6. A crash between the two writes loses nothing.
7. A copy of the real 226 KB topic goes through 2 and 5.

**Measured after release:** characters of memory read for each coordinator session, and lines added to topics for each day (10 to 71 before).

## 7. Docs

`CHANGELOG.md` under Changed, and the memory section of `plugins/projects/README.md`.

## 8. Out of scope

- **Showing archived lines on the Memory page of the settings.** The page lists the files of the memory folder as they stand. A change there needs a sketch.
- **Memory for Chat.** Both engines are made for that, and neither supports dsh 0.4 yet.

## 9. Risks

- **An old line that still counts moves aside.** Search finds it, and the first page of the topic says that there are archived lines.
- **A session does not think of searching.** The bracketed line names the field each time something is left out.
- **30 questions of one project are a small sample.** That is why the limit is 5 answers and not 1.
- **The comparison sends the text of real sessions to a model.** It starts only after the owner has named the provider and put its key in place.

## 10. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 11. Phasing

- **P1 — Reading and search.** Sections 5.1 and 5.2.
- **P2 — Moving old lines aside.** Section 5.3, and the docs.
- **P3 — The comparison.** Section 5.4. Waits on P1 and P2, and on the owner for the provider.
