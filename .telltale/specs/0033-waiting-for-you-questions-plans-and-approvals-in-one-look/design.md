# Spec 0033 — Waiting for you: questions, plans and approvals in one look

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A, 2A, 3A, 4A, 5A; page "0033 · P1 Waiting for you"); P2 built, reviewed and run live
- **Scope:** The four cards that wait for the user (questions, plan review,
  command approval, computer-use approval), what they do with long content, and
  what the work line says while one waits.
- **Related:** specs 0003 and 0005 (question card, its place, the waiting
  state), spec 0014 (answered questions), spec 0016 row 7 (scroll fades), spec
  0029 (phones), spec 0032 question 5 (the waiting sign).

---

## 1. Summary

The four cards that wait for the user are one card (rows 1, 12, 13), and the line
above says who waits (rows 2, 9, 19). A command approval is as wide as the
conversation and shows the command as code, what access it asks for and why (rows
3, 8, 10, 11, 17). A question card has two widths (rows 4, 16), and a long question
scrolls by itself while its answers stay in view (rows 5, 14, 15). Every part that
scrolls fades (row 6). The approval card is an eighth package copy (rows 7, 18).

## 2. Motivation

Owner, 2026-12-23, with screenshots: the approval still has the old format and
its command is unformatted; a card over its maximum height has no fade; and
everything that asks for the user deserves one polished look.

## 3. Current state

- **Four cards** register in dsh's slot conversation.composer: questions and
  plan review (our copy of dsh-client-ui-user-questions), command approvals
  (dsh-client-ui-approval, stock) and computer use (dsh-cua, which draws dsh's
  shared card conversation.approval.card).
- **The command** comes from our chat copy (ApprovalCommand, slot
  conversation.approval.detail) as bare text, so its line breaks collapse.
- **The reason** is one sentence made by dsh-sandbox: "Allow this operation with
  <mode> permissions: <what the agent wrote>".
- **The work line** keeps the running tool's animation and name while its
  approval waits; the page's state knows questions and plans only (work.js).
- **The question card** scrolls its body with a hard edge.
- **Keys:** Enter allows and Escape rejects while the approval has the focus.

## 4. Goals / Non-goals

**Goals**

- One card and one order of content for all four.
- A command can be read and checked before it is allowed.

**Non-goals**

- What dsh asks for, when, and what a choice does.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options are on the
canvas; the picks are rows 1 to 7, what building settled rows 8 to 19.

## 6. Phasing

- **P1 — Canvas.**
- **P2 — The cards and the work line.**
