// What a form changed: only that is sent (0116 row 7, 0119 row 3, 0120 row 15).

export const modelKey = (selection) => (selection?.model ? JSON.stringify([selection.provider, selection.model]) : '')

export const parseModelKey = (key) => (key === '' ? { provider: '', model: '' } : (([provider, model]) => ({ provider, model }))(JSON.parse(key)))

/** `provider/model` typed by hand; the provider is everything before the first slash. */
export const parseModelText = (text) => {
  const trimmed = text.trim()
  const slash = trimmed.indexOf('/')
  return trimmed === '' ? { provider: '', model: '' } : { provider: slash === -1 ? '' : trimmed.slice(0, slash), model: slash === -1 ? trimmed : trimmed.slice(slash + 1) }
}

export const sameModel = (a, b) => (a?.provider ?? '') === (b?.provider ?? '') && (a?.model ?? '') === (b?.model ?? '') && (a?.effort ?? '') === (b?.effort ?? '')

const none = { provider: '', model: '', effort: '' }
const lines = (globs) => Object.fromEntries(Object.entries(globs ?? {}).map(([dir, list]) => [dir, list.join('\n')]))

/** A project's settings as the window edits them: numbers and globs as texts. */
export const formOf = (project) => ({
  threadModel: project.threadModel ?? none, coordinatorModel: project.coordinatorModel ?? none, reviewerModel: project.reviewerModel ?? none, preset: project.preset, coordinatorPreset: project.coordinatorPreset ?? '',
  memory: project.memory, rules: project.rules ?? '', reviewRules: project.reviewRules ?? '', dirs: project.dirs, checks: project.checks ?? {}, checkFiles: lines(project.checkFiles), reviewSkip: lines(project.reviewSkip),
  budget: Object.fromEntries(['daily', 'weekly'].map((period) => [period, String(project.budget?.[period] ?? '')])),
  maxThreadsPerDay: String(project.maxThreadsPerDay ?? ''), pauseAtBudget: project.pauseAtBudget === true, pullRequests: project.pullRequests === true,
})

const mapped = (texts, of) => Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, of(text)]))
const globList = (text) => text.split(/[,\n]/).map((glob) => glob.trim()).filter(Boolean)
const trimmed = (text) => text.trim()
const STORED = { memory: trimmed, rules: trimmed, reviewRules: trimmed, maxThreadsPerDay: trimmed, checks: (texts) => mapped(texts, trimmed), budget: (texts) => mapped(texts, trimmed), checkFiles: (texts) => mapped(texts, globList), reviewSkip: (texts) => mapped(texts, globList) }

const PER_DIR = ['checks', 'checkFiles', 'reviewSkip']
/** `per`, a form's or a project's, without what belongs to folders that are gone, as the host drops it. */
export const ofDirs = (per, dirs) => Object.fromEntries(PER_DIR.map((key) => [key, Object.fromEntries(Object.entries(per[key] ?? {}).filter(([dir]) => dirs.includes(dir)))]))

/** The project once `key` of its form is saved, as the next save compares with it. */
export const savedAs = (project, key, value) => ({ ...project, [key]: STORED[key]?.(value) ?? value, ...key === 'dirs' && ofDirs(project, value) })

/** What of the form's `key` is not stored. */
export const unsaved = (project, key, value) => changesOf(project, { ...formOf(project), [key]: value })

/** Only what the form changed; a model goes with its effort (0120 row 15). */
export function changesOf(project, form) {
  const changes = {}
  if (!sameModel(form.threadModel, project.threadModel)) Object.assign(changes, { provider: form.threadModel.provider, model: form.threadModel.model, effort: form.threadModel.effort ?? '' })
  if (!sameModel(form.coordinatorModel, project.coordinatorModel)) {
    Object.assign(changes, { coordinatorProvider: form.coordinatorModel.provider, coordinatorModel: form.coordinatorModel.model, coordinatorEffort: form.coordinatorModel.effort ?? '' })
  }
  if (!sameModel(form.reviewerModel, project.reviewerModel)) {
    Object.assign(changes, { reviewerProvider: form.reviewerModel.provider, reviewerModel: form.reviewerModel.model, reviewerEffort: form.reviewerModel.effort ?? '' })
  }
  if (form.preset !== project.preset) changes.preset = form.preset
  if (form.coordinatorPreset !== (project.coordinatorPreset ?? '')) changes.coordinatorPreset = form.coordinatorPreset
  if (form.memory.trim() !== project.memory) changes.memory = form.memory.trim()
  if (form.rules.trim() !== (project.rules ?? '')) changes.rules = form.rules.trim()
  if (form.reviewRules.trim() !== (project.reviewRules ?? '')) changes.reviewRules = form.reviewRules.trim()
  if (form.dirs.join('\n') !== project.dirs.join('\n')) changes.dirs = form.dirs
  // Only the checks that changed, of folders the save keeps (0116 row 7).
  const checks = Object.fromEntries(Object.entries(form.checks ?? {}).map(([dir, command]) => [dir, command.trim()])
    .filter(([dir, command]) => form.dirs.includes(dir) && command !== (project.checks?.[dir] ?? '')))
  if (Object.keys(checks).length > 0) changes.checks = checks
  // Check files the same way, compared as their globs (0134 row 7).
  // One glob per line or comma (0139 row 5).
  const globs = (text) => text.split(/[,\n]/).map((glob) => glob.trim()).filter((glob) => glob !== '').join(', ')
  const checkFiles = Object.fromEntries(Object.entries(form.checkFiles ?? {}).map(([dir, text]) => [dir, globs(text)])
    .filter(([dir, text]) => form.dirs.includes(dir) && text !== (project.checkFiles?.[dir] ?? []).join(', ')))
  if (Object.keys(checkFiles).length > 0) changes.checkFiles = checkFiles
  // Skip review the same way (0137 row 3).
  const reviewSkip = Object.fromEntries(Object.entries(form.reviewSkip ?? {}).map(([dir, text]) => [dir, globs(text)])
    .filter(([dir, text]) => form.dirs.includes(dir) && text !== (project.reviewSkip?.[dir] ?? []).join(', ')))
  if (Object.keys(reviewSkip).length > 0) changes.reviewSkip = reviewSkip
  // A changed budget goes as a number, a cleared one as null; text that is no number goes as typed, for the host to
  // refuse, so a typo never removes a budget (0119 row 3).
  const budget = Object.fromEntries(Object.entries(form.budget ?? {}).map(([period, text]) => [period, text.trim()])
    .filter(([period, text]) => text !== String(project.budget?.[period] ?? ''))
    .map(([period, text]) => [period, text === '' ? null : Number.isFinite(Number(text)) ? Number(text) : text]))
  if (Object.keys(budget).length > 0) changes.budget = budget
  // The same for the threads per day: blank removes the cap (0126 row 11).
  const cap = (form.maxThreadsPerDay ?? '').trim()
  if (cap !== String(project.maxThreadsPerDay ?? '')) changes.maxThreadsPerDay = cap === '' ? null : Number.isFinite(Number(cap)) ? Number(cap) : cap
  if (form.pauseAtBudget !== (project.pauseAtBudget === true)) changes.pauseAtBudget = form.pauseAtBudget
  if (form.pullRequests !== (project.pullRequests === true)) changes.pullRequests = form.pullRequests
  return changes
}

/** The defaults that differ from `before`. */
export const defaultChanges = (before, form) => Object.fromEntries(Object.entries(form).filter(([key, value]) =>
  (typeof value === 'string' ? value !== (before[key] ?? '') : !sameModel(value, before[key]))))

export const rungName = (rung, t) => `${rung.model} · ${rung.provider} · ${rung.effort || t('rungDefault')}`
