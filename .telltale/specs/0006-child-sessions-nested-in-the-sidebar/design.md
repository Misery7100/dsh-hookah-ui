# Spec 0006 — Child sessions nested in the sidebar

- **Status:** ✅ Built — P2 done 2026-12-20 (4th package copy). Forks do not nest (row 14, owner): dsh 0.3.0-rc.2 writes no parent for ordinary forks, so only dsh-recorded parents nest
- **Scope:** The desktop sidebar shows a session forked or rewound from another listed session one level under it, with a fold toggle on the parent. Touches a new package copy of `dsh-client-ui-workspace` (`src/client/tree.ts`, `src/client/rows/Rows.tsx`, `Rows.module.css`), `index.js` (`COPIES`), `cordis.patch.yml`, `build.mjs` copy list. Subagents are not covered: they stay in the session panel. No contract changes: dsh's session list already carries `parentId` and `origin`.
- **Related:** spec 0001 rows 3 and 79 (sidebar rows), spec 0002 (package copies), spec 0004 P3 (startup warning), spec 0005 (dots and amber). Owner's proposal canvas: https://claude.ai/artifact/QcjCSCEm4RwaDukmMLZcA7

---

## 1. Summary

Forks and rewinds sit under the session they came from, on a thin rail, one level deep. The parent row keeps its own state on line 2 and ends in a "3 sessions ⌄" toggle; folded, the toggle carries the most urgent child state as a small dot.

## 2. Motivation

The owner forks sessions (review rounds, follow-ups) and the flat newest-first list scatters a family across the workspace. Finding "the second round of PR #212" means reading every title.

## 3. Current state

- `dsh-client-ui-workspace/src/client/tree.ts::deriveGroups` builds each workspace group as a flat list from `groupByWorkspace` and `sectionMembers` (pinned first, then by recency).
- `tree.ts::sessionVisible` hides `origin === 'subagent'` and `origin === 'side'` sessions; forks (no origin) and rewinds (`origin: 'rewind'`) are ordinary rows.
- `SessionSummary.parentId` is filled from the header's `parentSessionId` (`dsh-api-session-controller/src/client/sessions/service.ts:678`).
- `rows/Rows.tsx` renders one row per session node; our plugin CSS styles it (spec 0001 row 79: 52px, 14/12px text).

## 4. Goals / Non-goals

**Goals**

- A child row sits under its listed parent, one level, with a rail.
- Folding a family keeps its most urgent state visible.

**Non-goals**

- Subagents in the sidebar: the session panel owns them (spec 0002).
- Deeper trees: one level keeps rows 280px wide readable.
- Drag to re-parent: dsh records lineage; we only show it.

## 5. Design

### 5.1 Grouping (`tree.ts`)

After `sectionMembers` orders a workspace's visible sessions, walk each session's `parentId` chain to the top ancestor that is a visible row in the same group. A session with such an ancestor becomes a child of it; others stay top level. A family sorts by the newest `updatedAt` of its members; children newest first. A pinned parent pins the family.

### 5.2 Rows (`Rows.tsx`, `Rows.module.css`)

- Parent: the same row; line 2 right side shows `<button aria-expanded>` "N sessions" plus a chevron, 12px, secondary colour.
- Child: the same row, indented 16px, with a 1px rail 10px from the row's left edge.
- Folded: the toggle shows a 6px solid round dot for the most urgent child state (waiting, failed, unread, running), using spec 0005 colours.
- Fold state: localStorage key `dsh-claude-ui:folded`, a JSON array of parent session ids. Default open. A family holding the open session renders open.

## 6. Tests

- Unit: `tree.ts` grouping with a fixture list (fork chain of 3, parent in another workspace, archived parent, side session).
- Live: fork a session twice in test-3 (one fork of a fork), check nesting, fold, rollup dot, and that the selected child keeps its family open.

## 7. Out of scope

- Short child titles (the proposal's sensencajo item): titles stay as dsh names them.
- The proposal's "owner seat" label: needs a plugin that does not exist here.

## 8. Risks

- A 4th package copy is one more patch to merge per dsh update. Accepted: the spec 0004 startup warning names it.
- dsh may add its own nesting later; then this copy is dropped.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — Canvas.** The four boards on the design canvas; owner picks the OPEN rows' options.
- **P2 — Build.** Package copy, grouping, rows, fold state, tests, live check.
