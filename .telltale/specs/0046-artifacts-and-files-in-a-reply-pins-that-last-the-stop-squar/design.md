# Spec 0046 — Artifacts and files in a reply, pins that last, the stop square

- **Status:** ✅ Built, reviewed and run live 2026-12-25. The owner picked 1A on the canvas page '0043 to 0046 · Endings,
  signs, cards, replies', then asked for narrower cards and no 'ZIP'
- **Scope:** What a link to an artifact of Open Artifacts and a delivered file look like in a reply; what the reader
  unpins from the sidebar and from the views' menu; the size of the stop button's square. Package copies of
  dsh-client-ui-chat, dsh-client-ui-deliverables, dsh-client-ui-sidebar and dsh-client-ui-conversation. The chat's own
  contract gains `kindWords`, the words for an artifact's kind.
- **Related:** spec 0010 row 6 (the stop button), spec 0039 (Outputs), spec 0040 (artifacts beside the chat), spec 0042
  rows 1 and 5 (file icons, an artifact's kind).

---

## 1. Summary

What is unpinned stays so. The stop square is as large as the reference's. Artifacts and files in a reply are cards of one
form, one line each.

## 2. Motivation

The owner, 2026-12-25, with four pictures: "if agent sends link to artifact, can we format it similarly? [...] Most likely
better to make it consistent across outputs"; "unpin -> reload page -> plugin pinned again. any issues on our side?";
"Maybe bigger stop button as on ref - for visual balance and better proportions?"

## 3. Current state

- **Links:** a link to an artifact is drawn like any web link, with a globe; a bare address stands as it is. A press opens
  it beside the chat (spec 0040 row 2, 0041 row 6).
- **Files:** `PresentedFileCard.tsx` (copy of dsh-client-ui-deliverables), cards of two lines, two in a row, 60px high;
  above them dsh says that a host without a desktop cannot open files in other apps, on every server, every time.
- **Pins:** `panel-pins.ts` and `view-pins.ts` keep the ids in memory only, by dsh's design.
- **Stop:** a square of 10px; the reference's is about 12px.

## 4. Goals / Non-goals

**Goals**

- One form for what the agent hands over, in a reply as in Outputs.

**Non-goals**

- Pins shared between browsers: dsh has no setting for them.

## 5. Design

### 5.1 Pins (P1)

Both stores get a name under which dsh's store keeps them in the browser's storage, and read it with a check.

### 5.2 Stop (P1)

The square in `InputBar.tsx`, in both buttons that can stop.

### 5.3 Artifacts and files in a reply (P2)

dsh's Markdown (dsh-client-ui-primitives) is not copied. It hands code blocks to the chat by their language, so
`chat/artifact-links.ts::withArtifacts` turns a line that is nothing but an artifact link into a block of the language
`hui-artifact`, one line of JSON per link, and `ChatView.tsx` draws that with `ArtifactCards.tsx`. The scanner follows
code, HTML and code spans, also in lists and quotes; where it is not sure, the link stays.

`artifact-pages.ts` reads the plugin's list and changes the words of finished links whose words are the address. The kinds'
words come from the session panel copy's dictionary (`sessionPanel`), which has them for Outputs.

`PresentedFileCard.tsx` and `Deliverables.module.css` draw the files. The two cards have the same numbers in two packages.

## 6. Tests

`test/pins.test.mjs`: both lists over a reload, the fixed entries, broken values. `test/artifact-links.test.mjs`: which
lines become cards, and 21 texts that must stay as they are. The cards' widths and long names are checked live.

## 7. Out of scope

- Artifacts of Artifact Studio, which have cards of their own at the end of a reply.

## 8. Risks

- The list of artifacts, with their names, comes from the plugin; until it is there a card shows the link's own words.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Pins and the stop square.** Rows 1 and 2.
- **P2 — Artifacts and files in a reply.** As picked on the canvas.
