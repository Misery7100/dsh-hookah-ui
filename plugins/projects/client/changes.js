// A form of settings, and what it changed: only that is sent (0116 row 7, 0165 rows 5, 9). `base` is what is stored:
// { shared, own?, …a project's fields }. Without `own` it is the page of all projects.

export const modelKey = (selection) => (selection?.model ? JSON.stringify([selection.provider, selection.model]) : '')

export const parseModelKey = (key) => (key === '' ? { provider: '', model: '' } : (([provider, model]) => ({ provider, model }))(JSON.parse(key)))

/** `provider/model` typed by hand; the provider is everything before the first slash. */
export const parseModelText = (text) => {
  const trimmed = text.trim()
  const slash = trimmed.indexOf('/')
  return trimmed === '' ? { provider: '', model: '' } : { provider: slash === -1 ? '' : trimmed.slice(0, slash), model: slash === -1 ? trimmed : trimmed.slice(slash + 1) }
}

const MODELS = ['threadModel', 'coordinatorModel', 'reviewerModel'], TOKENS = ['rolloverTokens', 'threadCompactTokens', 'threadStopTokens'], MONEY = ['runawayUsd', 'budgetDaily', 'budgetWeekly']
/** Those whose empty field means none; an empty one of the others goes back to the value of all projects. */
const NONE = ['budgetDaily', 'budgetWeekly', 'maxThreadsPerDay']
const NUMBERS = [...TOKENS, ...MONEY, 'maxStepsPerTurn', 'maxThreadsPerDay', 'reviewers']
const SHARED = [...MODELS, ...NUMBERS, 'preset', 'coordinatorPreset', 'pauseAtBudget', 'tester', 'pullRequests', 'ladder', 'coordinatorHiddenTools']

export const isOwn = (base, key) => Object.hasOwn(base.own ?? {}, key)
export const valueIn = (base, key) => (isOwn(base, key) ? base.own[key] : base.shared[key])

/** A number as its field shows it: 150K, 30M, $5.00, 100, or nothing. */
export const numberText = (key, value) => {
  if (typeof value !== 'number') return String(value ?? '')
  if (TOKENS.includes(key)) return value > 0 && value % 1000000 === 0 ? `${value / 1000000}M` : value > 0 && value % 1000 === 0 ? `${value / 1000}K` : String(value)
  return MONEY.includes(key) ? `$${Number(value.toFixed(2)) === value ? value.toFixed(2) : value}` : String(value)
}

/** What was typed as a number; a text that is none goes as typed, for the host to refuse, so a typo never removes a limit. */
export const numberFrom = (text) => {
  const plain = text.trim().replace(/^\$\s*/, ''), short = /^([\d.]+)\s*([km])$/i.exec(plain)
  const number = short ? Math.round(Number(short[1]) * (/k/i.test(short[2]) ? 1e3 : 1e6)) : Number(plain)
  return plain !== '' && Number.isFinite(number) ? number : text.trim()
}

const none = { provider: '', model: '', effort: '' }
const list = (globs) => Object.fromEntries(Object.entries(globs ?? {}).map(([dir, all]) => [dir, all.join(', ')]))
const FIELDS = { name: (base) => base.name, dirs: (base) => base.dirs, checks: (base) => base.checks ?? {}, checkFiles: (base) => list(base.checkFiles), reviewSkip: (base) => list(base.reviewSkip), rules: (base) => base.rules ?? '', reviewRules: (base) => base.reviewRules ?? '' }

/** One value as its control shows it, and all of them. */
export const shown = (base, key) => (NUMBERS.includes(key) ? numberText(key, valueIn(base, key)) : MODELS.includes(key) ? { ...none, ...valueIn(base, key) } : SHARED.includes(key) ? valueIn(base, key) : FIELDS[key](base))
export const formOf = (base) => Object.fromEntries([...SHARED, ...base.own ? Object.keys(FIELDS) : []].map((key) => [key, shown(base, key)]))

const PER_DIR = ['checks', 'checkFiles', 'reviewSkip']
/** `per`, a form's or a project's, without what belongs to folders that are gone, as the host drops it. */
export const ofDirs = (per, dirs) => Object.fromEntries(PER_DIR.map((key) => [key, Object.fromEntries(Object.entries(per[key] ?? {}).filter(([dir]) => dirs.includes(dir)))]))

const globList = (text) => text.split(/[,\n]/).map((glob) => glob.trim()).filter(Boolean)
const mapped = (texts, of) => Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, of(text)]))
const comparable = (key, value) => (key === 'coordinatorHiddenTools' ? [...value ?? []].sort() : MODELS.includes(key) ? [value?.provider ?? '', value?.model ?? '', value?.effort ?? ''] : value)
const same = (key, a, b) => JSON.stringify(comparable(key, a)) === JSON.stringify(comparable(key, b))

/** What saving `value` of the form's `key` sends, { changes, follow? }, or nothing when it is what is stored. */
export function changeOf(base, key, value) {
  if (SHARED.includes(key)) {
    const next = !NUMBERS.includes(key) ? value : value.trim() === '' ? null : numberFrom(value)
    if (next === null && !NONE.includes(key)) return !base.own ? { changes: { [key]: null } } : isOwn(base, key) ? { changes: {}, follow: [key] } : undefined
    return same(key, next, valueIn(base, key)) ? undefined : { changes: { [key]: next } }
  }
  if (key === 'dirs') return value.join('\n') === base.dirs.join('\n') ? undefined : { changes: { dirs: value } }
  if (!PER_DIR.includes(key)) return value.trim() === (base[key] ?? '') ? undefined : { changes: { [key]: value.trim() } }
  // Only the folders that changed (0116 row 7), globs compared as a list (0134 row 7, 0137 row 3).
  const text = (one) => (key === 'checks' ? one.trim() : globList(one).join(', ')), before = FIELDS[key](base)
  const changed = Object.entries(value).map(([dir, one]) => [dir, text(one)]).filter(([dir, one]) => base.dirs.includes(dir) && one !== (before[dir] ?? ''))
  return changed.length === 0 ? undefined : { changes: { [key]: Object.fromEntries(changed) } }
}

/** What is stored once `change` was taken, as the next save compares with it. */
export function savedAs(base, key, value, change, reply) {
  if (!base.own) return { ...base, shared: reply.defaults ?? { ...base.shared, ...change.changes } }
  if (SHARED.includes(key)) {
    const own = { ...base.own, ...change.changes }
    for (const gone of change.follow ?? []) delete own[gone]
    return { ...base, own }
  }
  if (key === 'dirs') { const dirs = reply.dirs ?? value; return { ...base, dirs, ...ofDirs(base, dirs) } }
  return { ...base, [key]: key === 'checks' ? mapped(value, (one) => one.trim()) : PER_DIR.includes(key) ? mapped(value, globList) : value.trim() }
}

export const rungName = (rung, t) => `${rung.model} · ${rung.provider} · ${rung.effort || t('rungDefault')}`
