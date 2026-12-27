# Spec 0157 — A returning state defect gets a state-machine test before its design

- **Status:** 🚧 In progress — phase 1 built 2026-12-27: the coordinator's rules ask for a state-machine test before the design when a kind of defect about state, ordering or rollback comes back. Next: a live case on forze after a DSH restart.
- **Scope:** what the coordinator does when a kind of defect about state, the
  order of events or rollback comes back. It adds one line to
  `coordinatorProtocol` in `index.js`, and its test. No contract changes. Not
  covered: other kinds of defect, which keep 0152 row 3 as it is, and what a
  thread is told in its own protocol.
- **Related:** 0152 rows 3 and 4 (the design pass and the thread that stops);
  0122 row 20 (the checklists).

---

## 1. Summary

When such a kind comes back, the thread first writes a test that runs random
sequences of the real operations and compares the result with a small model. The
design pass then starts from the failing sequences instead of from reading alone.

## 2. Motivation

forze's task #1262 (pull request #1284), December 2026:

- One rollback bug kind in `transport/evidence.py` needed four designs (D15, D17,
  D18, D19). Each of the first three left a new order of events. The task cost
  about $6.40, 43% of forze's spend in that stretch.
- A state-machine test of 135 lines, run afterwards on the pull request's
  commits, failed within seconds on each of the four that had the bugs.
- It also failed on the merged fix, in two orders of events that a plain script
  confirmed (forze #1290). 600 sequences did not find them; 4,000 did, in 6 of 6
  runs of 2 to 8 seconds.
- No thread on forze's hard tasks wrote such a test, though Hypothesis is there.

This is one trial on one module. Its model also took one rule, which facts count
after a target is replaced, from the finished design.

## 3. Current state

`index.js::coordinatorProtocol` has the line of 0152 row 3 under Reports: stop
patching, have one read-only subagent work out the whole kind, and send its
design to the thread as one round. The thread has stopped with `Status: blocked`
(0152 row 4). Nothing asks for a test before the design.

## 4. Goals / Non-goals

**Goals**

- The design pass sees the orders of events that fail, not only those a reader
  thinks of.
- Rules nobody has settled show up before the design, because the model needs
  them.

**Non-goals**

- A new tool or check in sensencajo: a line of instruction is enough to try it.
- Such a test for every stateful task: the evidence is for a kind that came back.
- A new dependency in the project: a seeded random loop does the same.

## 5. Design

One line follows the line of 0152 row 3; row 1 holds its text. The thread writes
the test, because the design's subagent is read-only. It reports `blocked`, not
`done`, so no review and no project check run on a test that must still fail. It
commits nothing, so the branch and its pull request stay as they are until the
fix.

**Rejected**

- *The test as part of the design's round:* the design would again be made from
  reading alone, which is what failed three times.
- *A seventh checklist:* it saves about 200 tokens in each request, but needs a
  change to the tool and a line that points to it. Do it if the rules grow.

## 6. Tests

The protocol test asserts the line verbatim, right after the line it extends.
Whether a coordinator follows it, and whether it saves design rounds, only a live
case can show.

## 7. Risks

- The test costs one more thread turn. Accepted: a design round costs more.
- The model can be wrong in the same way as the code. The rules it had to assume
  are listed for the design to settle.

## 8. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 9. Phasing

- **P1 — the line.** Row 1, with its test.
