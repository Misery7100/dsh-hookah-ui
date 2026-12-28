# Spec 0159 — The coordinator sees its threads' change requests

- **Status:** ✅ Implemented — phase 1 built 2026-12-28 (the owner on the five points: "Yes please"); run on a real dsh with one coordinator and one thread, not yet seen by the owner with real requests.
- **Scope:** Projects attaches the change requests of a project's open threads to its coordinator's session, and takes them off again; the sidebar and the start screen of the look tell a thread's request from its coordinator's own. No new surface, no new setting, no change to what a model is sent.
- **Related:** 0105 (a thread's pull request), 0027 and 0042 rows 26 and 27 (icon and list of requests), 0038 and 0144 (owners), 0048 (start screen).

---

## 1. Summary

The list "Change requests" in a coordinator's session panel has every request of its open threads, with dsh's states and our menu. In the sidebar the icon stays with the thread; on the start screen a request opens its thread.

## 2. Motivation

The owner, 2026-12-28, with a picture of a coordinator and four threads with requests: "Should coordinator be attached to thread's change requests automatically? So from coordinator's session we can see all PR statuses."

## 3. Current state (verified 2026-12-28)

- `openPullRequest` in `plugins/projects/host/pulls.js` binds a request Hookah opened to the thread's session only (`forgeSession.track`). A request the thread meets by `gh` or by a push is bound to the thread by dsh itself.
- dsh's `forgeSession` has `track(session, url)` and `dismiss(session, url)`; both write a plugin record, which no model is sent. `sessionController.projections({ sessionId }, signal)` reads `forgeChangeRequests` (`url`, `dismissed`) of a session without waking it.
- `workspace/session-archived` is emitted for an archived session.
- `huiNest` in the sidebar copy shows a request the parent has too only on the parent. `deskOf` lists a request once, for the bound session that was active last.

## 4. Goals / Non-goals

**Goals**

- The coordinator's list is what its open threads' lists are together.
- What the owner takes off the coordinator stays off.

**Non-goals**

- Telling the coordinator's model: the waits of 0138 to 0154 do that.
- Requests of subagents of a thread: they are not on the thread's list either.

## 5. Design

A part `plugins/projects/host/requests.js`. A change of a thread's or the coordinator's session marks its project; one second later the project is brought in line, one pass at a time. A pass reads the lists of the threads that changed, works out what is new and what is gone, and only then resolves the coordinator's session.

`project.requests = { of: <coordinator session id>, urls: { <canonical url>: { from: [<thread id>], ours: <boolean> } } }` is what was seen to. A thread whose list cannot be read keeps what it gave.

## 6. Tests

`plugins/projects/test/requests.test.js` with a stand-in for dsh's two services; `families.test.mjs` and `desk.test.mjs` for the look. Not tested: dsh's own polling.

## 7. Out of scope

- A list of merged requests per project: the page Projects has the threads with their states.

## 8. Risks

- A project with many threads makes a long list: it shrinks as threads are archived. Accepted.
- dsh refreshes the coordinator's requests at the end of each of its turns that ran a tool. A request is polled once however many sessions have it. Accepted.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — All of it.** Rows 1 to 5.
