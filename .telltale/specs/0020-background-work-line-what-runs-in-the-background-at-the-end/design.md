# Spec 0020 — Background work line: what runs in the background, at the end of the conversation

- **Status:** 🚧 Built 2026-12-22, awaiting the owner's check — P1 canvas approved 2026-12-22 (all A); P2 built and reviewed.
- **Scope:** One line at the end of the transcript, on screens 768px and wider, that says what runs in the
  background of the session: subagents, background jobs and other plugins' activities the header button
  counts. A new component in the session panel copy, shown in a new slot of the chat copy. Not covered: the
  session panel and its header button (unchanged), narrow screens, a list with Stop buttons in the
  conversation. No contract changes outside the two copies.
- **Related:** spec 0019 (the loader), spec 0011 (the end of the transcript), spec 0010 row 10 (48px above the
  composer); `.forks/dsh-client-ui-session-panel/src/client/island.ts`, `activities.ts`,
  `.forks/dsh-client-ui-chat/src/client/chat/ChatView.tsx`.

---

## 1. Summary

While anything runs in the background, the conversation ends with one line: the loader, then a count per kind,
like "1 subagent working, 2 background jobs running". A single item also says which. The line stays while the
agent itself works, opens the session panel when that is hidden, and goes when the last item ends.

## 2. Motivation

The owner, 2026-12-22, comparing with the reference: a coordinator session ends its turn with "Waiting." and
nothing in the conversation says what it waits for. dsh shows it only at the edges: rows in the session panel,
or, with the panel hidden, icons with counts on the header button.

## 3. Current state

- Plugins report work through `sessionPanelActivities` (`SessionPanelActivityHub`): each activity observes a
  Session while a holder (`hold(sessionId)`) is mounted. Today: subagents (200), shared tasks (250, not on the
  island), background jobs (300), Computer Use (400).
- `islandSource` derives ordered parts `{id, title, count}` of ongoing items (running, attention) for the header
  button; `presentationOf` says whether the panel shows.
- `ChatView.tsx` renders the flow slot in the transcript column; nothing follows it but the text-interaction
  surface.
- dsh registers every shell command as a job when it starts, a foreground one too, labelled with its command
  (`dsh-tool-bash/src/index.ts`, `label: args.command`), with nothing that tells them apart. The chat snapshot
  lists the calls the agent waits on (`legacy.runningCalls` or its successor, with parsed `args`).

## 4. Goals / Non-goals

**Goals**

- Where the owner reads and types, see that work goes on and what kind.
- Never call a command the agent is waiting on "background".

**Non-goals**

- Managing the work: the panel has details and Stop (owner 4 A).

## 5. Design

### 5.1 The slot (chat copy)

`conversation.chat.background`: single, session scope, no owner props. `ChatView.tsx` renders it in the
transcript column right after `conversation.chat.flow`, so it scrolls with the transcript and following the
tail includes it.

### 5.2 The words (`background.ts`, session panel copy, new, pure)

`backgroundWork(parts, items, waitedOn)` keeps the parts with something ongoing, in the header button's order,
and drops from 'background-jobs' one ongoing job per command in `waitedOn` with the same text (row 5).
`backgroundWords(work, t, english)` makes the line's words and, for a single item, its name (rows 2, 6).
`waitedOnCommands(calls)` reads the commands of running calls, nested ones too, less those started with
`run_in_background`.

### 5.3 The line (`BackgroundLine.tsx` and its CSS module, session panel copy, new)

Holds the Session's activities while mounted, as the header button does. Shows a change of words once it has
been stable for 500ms, and hides at once (row 7). A button that calls the header button's `toggle` while the
panel is available and hidden, plain text otherwise (row 4).

## 6. Tests

`test/background.test.mjs`: the three pure functions (plurals, order, a single item's name, an uncounted part,
a waited-on command, two jobs with one command, another language). Live in Greeting: background jobs, a
foreground command, the panel hidden and open, both themes.

## 7. Out of scope

- Telling foreground subagents apart: "1 subagent working" is true either way.

## 8. Risks

- Two jobs with the same command, one waited on: one is counted, but the single-item name is the same text.
  Accepted.
- A dsh update that changes job labels would count foreground commands; the copies are rebuilt and checked per
  dsh version anyway.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** Approved 2026-12-22 (all A).
- **P2 — Build.** Rows 1-7: the slot, `background.ts`, `BackgroundLine.tsx`, tests.
