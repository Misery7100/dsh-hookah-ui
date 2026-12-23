# Spec 0038 — Session owners: a plugin can say which session another belongs under

- **Status:** ✅ Built and reviewed 2026-12-23. Rows 7 to 9 are what the build added to the contract.
- **Scope:** One optional client service, `sessionOwners`, through which another plugin says which session owns which.
  The sidebar's nesting asks it first and falls back to the parent in dsh's session header. Touches the workspace copy
  (`tree.ts`, `rows/WorkspaceBrowser.tsx`, `contract/slots.ts`, `index.ts`, a new `session-owners.ts`). New public
  contract: the service. No visible change without a source.
- **Related:** spec 0006 (nesting, rows 1, 2, 7, 13, 14). Owner's proposal, 2026-12-23
  (`hookah-ui-session-owners-proposal.md`). First user: the sensencajo plugin, in its own repository and spec.

---

## 1. Summary

A plugin calls `sessionOwners.set('its-name', { childId: ownerId })`. The sidebar then nests each child under its
owner by the rules it already has. Without a source every row stands where it stands today.

## 2. Motivation

dsh writes a session's parent once, when the session is made: it says who created it, not who it belongs to now. Three
cases nest wrongly:

1. A coordinator rolls over: the old one is archived, and all its threads go to the top level (spec 0006 row 7).
2. A thread was started from a panel, by the owner: it has no parent at all.
3. Threads from before nesting existed.

The header cannot be corrected: dsh has no call for it, and the corrected value would be false.

## 3. Current state

- `tree.ts::huiNest` calls `nestFamilies(members, id => list.byId[id]?.parentId, archived)` for each open group.
- `families.ts::nestFamilies` walks the parents up; an archived one ends the walk, a listed one becomes the root, the
  topmost listed one wins, and a cycle leaves its rows at the top level.
- `rows/WorkspaceBrowser.tsx::SessionTree` derives the groups in one `useMemo`.
- No client service in dsh 0.3.0-rc.2 is called `sessionOwners`.

## 4. Goals / Non-goals

**Goals**

- Any plugin can name owners, and this plugin knows nothing about the ones that do.
- With no source the tree is the same as before.

**Non-goals**

- Labels on the owner's row ("Coordinator"): one optional field later, once a source has a text worth showing.
- Fold state on a rollover: a family folded under the old owner is open under the new one.
- Keeping owners on the server: each source rebuilds its map after a reload.
- Subagents: they are not in the sidebar, and `currentRowSessionId` keeps using the header.

## 5. Design

### 5.1 The service

```ts
interface SessionOwners {
  /** Replace everything `source` says: session id to the id of the session it belongs under. */
  set(source: string, owners: Readonly<Record<string, string>>): () => void
  /** The owner a source gave this session, or undefined. */
  ownerOf(sessionId: string): string | undefined
  /** Called after an owner changed. */
  subscribe(listener: () => void): () => void
}
```

- The workspace copy provides it with `ctx.provide('sessionOwners', …)`. Another plugin uses it with
  `ctx.inject(['sessionOwners'], scope => scope.effect(() => scope.sessionOwners.set('sensencajo', map)))`; that
  callback never runs without this plugin, and also not on a dsh version the copy does not match.
- One merged `Map` is rebuilt on each `set` or dispose, from a copy of what each source gave.

### 5.2 Nesting

`parentOf = id => owners.get(id) ?? list.byId[id]?.parentId`, at every step of the walk. All rules of spec 0006 stay.

## 6. Tests

- Unit, the service: replace, dispose, two sources, an unchanged map, an entry without an owner.
- Unit, the tree (`deriveGroups`): no source gives today's tree; `t1 -> c2` with an archived header parent `c1` nests
  `t1` under `c2`; after the dispose `t1` is at the top level.
- Live, in a dsh home of its own with a small second plugin: nested, moved to another owner, disposed.

## 7. Out of scope

- What sensencajo sets: its own spec.

## 8. Risks

- The service's name and methods are public once released. Accepted: the owner wrote the contract.

## 9. Decisions

The decision rows are in [decisions.yaml](decisions.yaml).

## 10. Phasing

- **P1 — The service and the tree.** Rows 1 to 6.
