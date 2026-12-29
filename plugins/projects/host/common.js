/** Names of the tools, what each kind of session is denied, and small helpers several parts use. */
import { randomUUID } from 'node:crypto'
import { periodOf, priceAt } from './store.js'


/** The open-thread cap, clamped to 1-8 (0115 row 8). */
export const openThreadCap = (cfg) => Math.min(8, Math.max(1, Math.floor(cfg.maxOpenThreads)))

/** Sources whose context lacks the memory: a new session, or one whose history was cleared or compacted. */
export const MEMORY_SOURCES = new Set(['startup', 'clear', 'compact'])

export const SPAWN_TOOL = 'projects_spawn_thread'
export const MEMORY_TOOL = 'projects_memory_append'
export const MEMORY_READ_TOOL = 'projects_memory_read'
export const MEMORY_REWRITE_TOOL = 'projects_memory_rewrite'
export const MESSAGE_TOOL = 'projects_message_thread'
export const CLOSE_TOOL = 'projects_close_thread'
export const CHECKLIST_TOOL = 'projects_checklist'
// A thread never messages another session (0102 rows 1 and 12), and never runs a shell outside its worktree: tersio's
// rtk_run runs every command in the home folder (0123 row 1).
// GitHub's MCP write tools: pull requests are Hookah's to open and the owner's to merge (0105 row 2).
export const GITHUB_WRITE_TOOLS = Object.freeze([
  'actions_run_trigger', 'add_comment_to_pending_review', 'add_issue_comment', 'add_reply_to_pull_request_comment', 'create_branch',
  'create_or_update_file', 'create_pull_request', 'create_repository', 'delete_file', 'fork_repository', 'issue_write', 'merge_pull_request',
  'pull_request_review_write', 'push_files', 'sub_issue_write', 'update_issue_comment', 'update_issue_status', 'update_pull_request',
  'update_pull_request_branch',
].map((name) => `mcp__github__${name}`))
// What a coordinator does not get unless the owner says otherwise (0148 row 2): tools its rules forbid or its job never
// needs. Each is described in every request it makes.
export const COORDINATOR_HIDDEN_TOOLS = Object.freeze([
  'Artifact', 'ArtifactComments', 'ArtifactData', 'plugin_manager',
  ...['install', 'logs', 'reinstall', 'restart', 'start', 'status', 'stop', 'uninstall', 'update'].map((name) => `dsh_daemon_${name}`),
  'cordis_inspect', 'enter_worktree', 'exit_worktree', 'subagent_fork', 'summon_experts', 'create_goal', 'get_goal', 'update_goal',
  'todo_write', 'present', 'read_image', 'list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource',
  ...[
    'actions_run_trigger', 'add_comment_to_pending_review', 'create_branch', 'create_or_update_file', 'create_repository', 'delete_file',
    'fork_repository', 'get_label', 'get_latest_release', 'get_me', 'get_release_by_tag', 'get_tag', 'get_team_members', 'get_teams',
    'list_branches', 'list_issue_fields', 'list_issue_types', 'list_releases', 'list_repository_collaborators', 'list_tags',
    'merge_pull_request', 'push_files', 'search_repositories', 'search_users', 'sub_issue_write', 'ui_get', 'update_issue_status',
    'update_pull_request_branch',
  ].map((name) => `mcp__github__${name}`),
])
export const THREAD_DENIED_TOOLS = Object.freeze(['session_send_message', 'rtk_run', ...GITHUB_WRITE_TOOLS])
// A coordinator's subagent reads and reports (0124 row 2): no file writes, no other sessions, no delegation, no host
// changes, and no shell outside DSH's sandbox.
export const SUBAGENT_DENIED_TOOLS = Object.freeze([
  'write', 'edit', 'apply_patch', 'str_replace_editor',
  'session_send_message', 'send_message', 'interrupt_agent', 'project_thread_start', 'project_thread_message', 'project_memory_write', 'im_send', 'im_reply', 'im_send_file',
  'subagent', 'subagent_fork', 'workflow', 'ralph',
  'plugin_manager', 'plugin_market', 'schedule_create', 'schedule_edit', 'job_kill', 'enter_worktree', 'exit_worktree', 'change_host',
  'rtk_run', 'codegraph_sync',
  // Seen in the owner's live check (0124 p0#2): other plugins' tools that change the host, delegate, or write to GitHub.
  'dsh_daemon_install', 'dsh_daemon_reinstall', 'dsh_daemon_restart', 'dsh_daemon_start', 'dsh_daemon_stop', 'dsh_daemon_uninstall', 'dsh_daemon_update',
  'summon_expert', 'summon_experts',
  ...GITHUB_WRITE_TOOLS,
])
export const REVIEW_BRIEF_TOOL = 'projects_review_brief'
export const REVIEW_RECORD_TOOL = 'projects_review_record'
export const WATCH_TOOL = 'projects_watch_pull_request'
export const PROPOSE_RULE_TOOL = 'projects_propose_rule'
/** Longest a project's review rules get: a long list dilutes every review (0149 row 3). */
export const REVIEW_RULES_MAX = 4000
export const STRING_OUTPUT = Object.freeze({ schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] })

/** A folder's check command, or undefined when it has none; only the owner's stored command counts (0116 row 1). */
export function checkOf(project, dir) {
  const command = project?.checks?.[dir]
  return typeof command === 'string' && command.trim() !== '' ? command : undefined
}

/** Register a system prompt section on one agent's own scope; returns its disposer (0115 row 1). */
export function promptSection(agent, section) {
  const fiber = agent.ctx.inject?.(['systemPrompt'], (scope) => { scope.systemPrompt.section(section) })
  return () => { fiber?.dispose?.() }
}

/** A frozen user-role message, the shape agent.inject() and agent.followup() take. */
export function userMessage(text, kind, id = randomUUID()) {
  return Object.freeze({ id, role: 'user', content: [{ type: 'text', text }], source: { kind } })
}

export const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** A session's log entries with a seq past `after`, read newest page first, returned oldest first. */
export async function eventsAfter(controller, address, after = -1) {
  const fresh = []
  let beforeSeq
  for (;;) {
    const page = await controller.events({ address, maxMessages: 200, ...(beforeSeq === undefined ? {} : { beforeSeq }) }, new AbortController().signal)
    const events = page.records.map((record) => record.event).filter((event) => Number.isFinite(event?.seq))
    fresh.push(...events.filter((event) => event.seq > after))
    if (!page.hasMore || events.length === 0 || events[0].seq <= after) break
    beforeSeq = events[0].seq
  }
  return fresh.sort((a, b) => a.seq - b.seq)
}

/** DSH reads a subagent's log through its direct parent. */
export const subagentAddress = (sessionId, parent) => ({ kind: 'subagent', parentSessionId: parent, childSessionId: sessionId, mode: 'unknown' })

/** A model call's { model, period, usage } under the price in force at its time, or undefined for any other log entry. */
export function callOf(prices, event) {
  if (event.type !== 'assistant/message' || event.data?.usage === undefined) return undefined
  const source = event.data.message?.source ?? {}
  const model = `${source.provider}/${source.model}`
  return { model, period: periodOf(priceAt(prices, model, event.time), event.time), usage: event.data.usage }
}
