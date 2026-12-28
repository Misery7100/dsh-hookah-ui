# Spec 0163: Chat, Code and Projects modes

- **Status:** Accepted 2026-12-29 — the owner agreed to the concept and picked 1A (without figures in the panel), 2B, 3A and 4 on the canvas "Chat, Code and Projects modes".
- **Touches:** `plugins/projects/client`, `plugins/ui/client`, `plugins/ui/.forks/dsh-client-ui-workspace`, `plugins/ui/.forks/dsh-client-ui-sidebar`, `plugins/core`
- **Supersedes:** 0128 rows 1 to 3 (one page with two views), 0006 and 0144 (nested sessions), step by step as the phases land.

## Motivation

Projects has grown its own copies of what dsh already draws: a page for a session's work, lists of threads, a way back. The sidebar nests threads under their coordinator, which was built for projects only and costs a third of our copy of dsh's session list. Ordinary questions, repository work and coordinated projects share one list, though the owner does them at different times.

## Current state

- `plugins/projects/client/index.jsx::Page` stands in dsh's main slot with an overview and a project's page. `SessionBack` in a session's header leads there.
- `plugins/projects/host/routes.js::sessionOwners` names each thread's current coordinator, and each coordinator as its own owner. The sidebar nests by it (0144).
- dsh has the places this design needs: `sessionPanelActivities` for a list of work in the session panel, `conversation.view` for a view beside Chat and Trajectory, the `subagentchat` tab for a session beside another one, `sidebarRight.mounted` for the session on screen.

## Design

Three modes, chosen by a switch in the sidebar's top row:

- **Chat**: conversations without a repository. No workspaces in the sidebar, only Pinned and Recents.
- **Code**: the sidebar as it is today, without the sessions of projects.
- **Projects**: one row per project, which opens its current coordinator. Threads have no row.

A coordinator's session is where a project is worked on. Its threads stand in the session panel, one line each, like subagents. A click opens the thread beside the coordinator. Everything else about the project (figures, all threads, pull requests, history, settings, pause) is a view of that session named Project, beside Chat and Trajectory. The overview of all projects is the start screen of the Projects mode.

The link between a session and its project stays; only the nesting goes.

The decision rows are in [decisions.yaml](decisions.yaml).

## Rejected

- Coordinator sessions in the Projects sidebar: a rollover replaces the session, so the row would change its identity and its place.
- Figures (budget, ring, chart) in the session panel: too much at a glance (owner, 2026-12-29).
- A "+" for a new thread in the panel: threads are started through the coordinator (owner, 2026-12-29).
- A tab "All threads" in the right sidebar: the Project view shows the same, with more room.
- Hiding the view's name in our copy of the conversation: the view is registered only while a coordinator is on screen, which also works without the look.

## Phasing

1. Threads in the session panel, a thread beside its coordinator, the Project view.
2. The switch, the Projects and Code sidebars, hiding and its settings; the nesting goes.
3. Chat, the start screens of Chat and Projects, a project without a coordinator; the old page goes.
