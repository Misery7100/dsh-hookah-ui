/**
 * The values all projects share (0165 rows 5, 6). `defaults` of the store holds those the owner changed, `own` of a
 * project those that are its own, and `valueOf` is the one reader. An `own` is never changed in place, only replaced, so
 * an edit sees whether another came between.
 */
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

export const NO_MODEL = { provider: '', model: '', effort: '' }

/** Every shared value with what it is until the owner changes it. An empty model or preset is dsh's default. */
export const USUAL = {
  threadModel: NO_MODEL, coordinatorModel: NO_MODEL,
  // The model a thread's fresh review runs on, read at each brief (0131 rows 4, 12).
  reviewerModel: NO_MODEL,
  // How many review a change the first time (0174 row 2).
  reviewers: 4,
  // Whether one more subagent tries the change with tests of its own, the first time (0179 row 2).
  tester: true,
  preset: '', coordinatorPreset: '',
  // Tell a thread's coordinator once past this much spend without a report; 0 is off (0119 row 8).
  runawayUsd: 1,
  // A thread's turn stops after this many model calls; 0 is off (0126 row 9).
  maxStepsPerTurn: 100,
  // A coordinator past this many tokens of context is due a rollover; 0 is never (0127 row 2).
  rolloverTokens: 150000,
  // A thread past this many tokens of context is summarized, also in the middle of a turn; 0 is never (0135 row 1, 0173 row 1).
  threadCompactTokens: 120000,
  // A thread stops for its owner once its task has used this many tokens in all; 0 is never (0173 row 17).
  threadStopTokens: 30000000,
  // The rungs an escalation climbs, in order (0120 row 4).
  ladder: [],
  // The tools a coordinator does without (0148 row 1).
  coordinatorHiddenTools: COORDINATOR_HIDDEN_TOOLS,
  // USD a day and a week, and threads a day; null is none (0119 row 3, 0126 rows 11, 12).
  budgetDaily: null, budgetWeekly: null, pauseAtBudget: false, maxThreadsPerDay: null,
  // Open a pull request for an accepted thread (0105 row 3).
  pullRequests: false,
}

export const isValue = (key) => Object.hasOwn(USUAL, key)

/** What this value is for all projects, and for one. */
export const sharedValue = (data, key) => data.defaults[key] ?? USUAL[key]
export const valueOf = (data, project, key) => (project?.own !== undefined && Object.hasOwn(project.own, key) ? project.own[key] : sharedValue(data, key))

const OLD_DEFAULTS = { defaultThreadModel: 'threadModel', defaultCoordinatorModel: 'coordinatorModel', defaultPreset: 'preset', defaultCoordinatorPreset: 'coordinatorPreset' }
const OLD_FIELDS = ['threadDefaults', 'coordinatorDefaults', 'reviewerDefaults', 'preset', 'budget', 'pauseAtBudget', 'maxThreadsPerDay', 'pullRequests']

/**
 * A store of before 0165, brought to shared values in place: a project's old field becomes its own value only where it
 * differs from that of all projects, so none behaves differently after it.
 * @returns {boolean} whether there was anything to bring.
 */
export function shareValues(data) {
  const old = Object.keys(OLD_DEFAULTS).some((key) => Object.hasOwn(data.defaults, key))
    || Object.values(data.projects).some((project) => OLD_FIELDS.some((key) => Object.hasOwn(project, key)))
  if (!old) return false
  for (const [from, to] of Object.entries(OLD_DEFAULTS)) {
    const value = data.defaults[from]
    if (value !== undefined) data.defaults[to] ??= typeof value === 'object' ? { ...NO_MODEL, ...value } : value
    delete data.defaults[from]
  }
  const model = (selection) => (selection?.model ? { provider: selection.provider ?? '', model: selection.model, effort: selection.reasoningEffort ?? '' } : NO_MODEL)
  const same = (a, b) => a === b || (typeof a?.model === 'string' && ['provider', 'model', 'effort'].every((key) => (a[key] ?? '') === (b?.[key] ?? '')))
  for (const project of Object.values(data.projects)) {
    const was = {
      threadModel: model(project.threadDefaults), coordinatorModel: model(project.coordinatorDefaults),
      preset: project.preset ?? '', coordinatorPreset: project.coordinatorDefaults?.preset ?? '',
      // Without a model of its own a project already followed the shared one (0131 row 17).
      ...(project.reviewerDefaults?.model ? { reviewerModel: model(project.reviewerDefaults) } : {}),
      budgetDaily: project.budget?.daily ?? null, budgetWeekly: project.budget?.weekly ?? null,
      pauseAtBudget: project.pauseAtBudget === true, maxThreadsPerDay: project.maxThreadsPerDay ?? null, pullRequests: project.pullRequests === true,
    }
    const own = { ...Object.fromEntries(Object.entries(was).filter(([key, value]) => !same(value, sharedValue(data, key)))), ...project.own }
    for (const key of OLD_FIELDS) delete project[key]
    if (Object.keys(own).length > 0) project.own = own
  }
  return true
}

/** What the store keeps, and one check for each value, whoever it is for. */
export function values(app) {
  const { ctx, store } = app

  const number = (key, value, ok, what) => { if (typeof value !== 'number' || !ok(value)) throw new Error(`${key} must be ${what}`) }
  const optional = (key, value, ok, what) => { if (value !== null) number(key, value, ok, `${what}, or null to remove it`) }
  const amount = (key, value) => optional(key, value, (n) => Number.isFinite(n) && n > 0, 'a number above 0')
  const whole = (key, value) => number(key, value, (n) => Number.isInteger(n) && n >= 0, 'a whole number >= 0, 0 for off')
  const yesNo = (key, value) => { if (typeof value !== 'boolean') throw new Error(`${key} must be true or false`) }
  // An unknown preset is refused here rather than at the next spawn; an empty one means dsh's default.
  const preset = async (key, value) => {
    if (typeof value !== 'string') throw new Error(`${key} must be a string`)
    if (value !== '') await ctx.get('agentPresets')?.resolve(value)
  }
  const model = async (key, value, project) => {
    if (typeof value?.provider !== 'string' || typeof value.model !== 'string' || (value.effort !== undefined && typeof value.effort !== 'string')) {
      throw new Error(`${key} must be { provider, model, effort? }`)
    }
    if (value.model === '') {
      // dsh's default model carries its own effort (0120 row 14).
      if (value.provider || value.effort) throw new Error(`${key}: a provider or an effort needs a model`)
      return NO_MODEL
    }
    const next = { provider: value.provider, model: value.model, effort: value.effort ?? '' }
    await app.modelOptions(project, { ...next, reasoningEffort: next.effort }, project === undefined ? `the ${key.replace('Model', '')} model of all projects:` : `project ${project.id}`)
    return next
  }
  const CHECKS = {
    threadModel: model, coordinatorModel: model, reviewerModel: model, preset, coordinatorPreset: preset,
    runawayUsd: (key, value) => number(key, value, (n) => Number.isFinite(n) && n >= 0, 'a number >= 0, 0 for off'),
    maxStepsPerTurn: whole, rolloverTokens: whole, threadCompactTokens: whole, threadStopTokens: whole,
    reviewers: (key, value) => number(key, value, (n) => Number.isInteger(n) && n >= 1 && n <= 4, 'a whole number from 1 to 4'),
    tester: yesNo,
    ladder: (key, value) => app.checkLadder(value),
    coordinatorHiddenTools: (key, value) => {
      if (!Array.isArray(value) || value.some((name) => typeof name !== 'string')) throw new Error(`${key} must be a list of tool names`)
      const names = [...new Set(value.map((name) => name.trim()).filter((name) => name !== ''))]
      const needed = names.find((name) => name.startsWith('projects_'))
      if (needed !== undefined) throw new Error(`${needed} is one the coordinator needs`)
      return names
    },
    budgetDaily: amount, budgetWeekly: amount, pauseAtBudget: yesNo,
    maxThreadsPerDay: (key, value) => optional(key, value, (n) => Number.isInteger(n) && n >= 1, 'a whole number >= 1'),
    pullRequests: (key, value) => {
      yesNo(key, value)
      if (value && ctx.get('forge') === undefined) throw new Error("pull requests need DSH's Change requests & worktrees plugin")
    },
  }

  /** `value` as it is stored, or an error that says what it must be; `project` when it is one project's own. */
  const checkValue = async (key, value, project) => (await CHECKS[key](key, value, project)) ?? value

  /** The model value as a session takes it. */
  const selectionOf = ({ provider, model, effort }) => ({ provider, model, reasoningEffort: effort ?? '' })

  /** Every shared value as it is for all projects. */
  const sharedValues = () => Object.fromEntries(Object.keys(USUAL).map((key) => [key, sharedValue(store.data, key)]))

  /** What `project` spends at most: { daily?, weekly? } in USD. */
  function budgetOf(project) {
    const daily = app.valueOf(project, 'budgetDaily'), weekly = app.valueOf(project, 'budgetWeekly')
    return { ...(daily === null ? {} : { daily }), ...(weekly === null ? {} : { weekly }) }
  }

  Object.assign(app, { NO_MODEL, checkValue, selectionOf, sharedValues, budgetOf, valueOf: (project, key) => valueOf(store.data, project, key) })
}
