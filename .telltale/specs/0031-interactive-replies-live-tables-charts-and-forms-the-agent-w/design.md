# Spec 0031 — Interactive replies: live tables, charts and forms the agent writes into a reply

- **Status:** ✅ Built 2026-12-23 — P1 canvas approved (1A, 2B, 3A, all three settings; page "0031 · P1 Interactive replies"); P2 the format and the parts, P3 answering, P4 the instructions and the setting, each reviewed and run live
- **Scope:** A small set of interface parts the agent can put into a reply as
  a code block, drawn by the plugin in its own look; how the agent learns of
  them, what a press does, and the setting that governs them.
- **Related:** spec 0001 row 2 (LOCKED: one package, no dsh function
  replaced), row 3 (LOCKED: scoped styles) and §4 (its non-goals did not plan
  features of this kind); specs 0005 and 0014 (question and answered cards);
  spec 0029 (phones).

---

## 1. Summary

The agent can put a `hookah-ui` block into a reply: a few plain lines that the
plugin draws as numbers, charts, tables, steps, choices and forms in its own
look. The format is the plugin's own (rows 1-3), most of it works without the
agent (row 4), answers go back as a message (row 5), and one setting says when
the agent uses it (rows 6-7).

## 2. Motivation

Owner, 2026-12-23: something similar to @changfenhuang/dsh-genui within the
plugin.

## 3. Current state

- **dsh-genui** (MIT, 0.21.0 read, 0.18 in the owner's web profile): a section
  of the system prompt and a 72 KB guide teach the agent a `dsh-ui` code block
  of JSON; the browser half watches the page for such blocks and draws over
  30 parts. 1.2 MB of client code, larger engines on demand.
- **dsh** has a slot for this, `conversation.chat.markdown.fence`: layers keyed
  by a code block's language, with the code and whether it still streams. Its
  own math, diff and action-card blocks use it. A plugin's host half can add a
  section with `ctx.systemPrompt.section`.
- **The plugin** has a host half that only checks its copies at startup, and
  no feature that talks to the agent.

## 4. Goals / Non-goals

**Goals**

- Parts look like the rest of the plugin, dark and light, on a phone too.
- What the browser can do alone (sort, filter, sliders, tabs) needs no request.
- Without the plugin the reply still reads: the block shows as code.

**Non-goals**

- 3D, maps, large diagrams, free HTML from the agent.

## 5. Design

The decision rows are in [decisions.yaml](decisions.yaml). Options passed over
on the canvas: no frame, a filled panel, dsh-genui's JSON or dsh-genui itself in
our colours, an answer that lands in the input field.

Why lines and not JSON: the same table takes about half the characters, a line
that is finished can be drawn while the next is written, one bad line does not
cost the block, and without the plugin the reply still reads.

## 6. Phasing

- **P1 — Canvas.**
- **P2 — The format and the parts to look at** (rows 1-4): numbers, line,
  columns, bars, table, compare, steps, facts, tabs, note.
- **P3 — Answering** (row 5): choice, choices, form, answer.
- **P4 — The agent and the setting** (rows 6, 7).
