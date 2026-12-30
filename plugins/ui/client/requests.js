// The change requests of the session panel (spec 0042 row 27). dsh's forge plugin draws a card for each; its slot for other
// plugins' buttons lets us add a second line and a menu, but hands over an address only. The status and the actions
// come from the entry that plugin registers for the section.
import { blocked } from './desk.js'

const SECTION = 'conversation.session.panel.section'
const still = value => ({ getSnapshot: () => value, subscribe: () => () => {} })
const NOTHING = { hooks: { panel: still({ state: null }), locale: still(undefined) } }

/** A session's change requests and what can be done with them; nothing where dsh's plugin is another one than ours was made for. */
export function requestSection(slots, sessionId) {
  try {
    const face = slots.entries(SECTION).find(entry => entry.options.id === 'change-requests').inject(sessionId)
    return [face.hooks.panel, face.hooks.locale].every(hook => typeof hook.subscribe === 'function') ? face : NOTHING
  } catch { return NOTHING }
}

/** Checks passed of all that ran, as '27/35'. Skipped and neutral ones say nothing, as on GitHub; of a list that is cut off, neither number is right. */
function checksPassed({ checks, checksTruncated }) {
  const ran = checks.filter(({ state }) => state !== 'skipped' && state !== 'neutral')
  return ran.length > 0 && !checksTruncated ? `${ran.filter(({ state }) => state === 'success').length}/${ran.length}` : undefined
}

/**
 * What stands at the end of the line: the one thing that matters most.
 * @param {object | null | undefined} snapshot - the request's status as dsh reads it from the code host.
 * @returns {{ tone: 'bad' | 'warn' | 'good' | 'quiet' | 'running', count?: string, flag?: 'conflicting' | 'changesRequested' | 'draft' } | undefined}
 *   `count` is checks passed of all that ran, `flag` the end of dsh's own word for it.
 */
export function verdict(snapshot) {
  if (snapshot?.state !== 'open') return undefined
  const count = checksPassed(snapshot)
  if (snapshot.checksRollup === 'failure') return { tone: 'bad', count }
  if (snapshot.mergeability === 'conflicting') return { tone: 'warn', flag: 'conflicting' }
  if (snapshot.reviewDecision === 'changes-requested') return { tone: 'warn', flag: 'changesRequested' }
  if (snapshot.draft) return { tone: 'quiet', flag: 'draft' }
  return snapshot.checksRollup === 'none' ? undefined : { tone: snapshot.checksRollup === 'success' ? 'good' : 'running', count }
}

/** Approved, and nothing in the way: the icon says so. */
export const approved = state => state?.state === 'open' && !state.draft && state.reviewDecision === 'approved' && !blocked(state)

const urgency = state => !state ? 3 : state.state === 'merged' ? 4 : state.state === 'closed' ? 5 : state.draft ? 2 : blocked(state) ? 0 : 1
/**
 * Which of a session's requests are approved, in the order dsh's sidebar draws them: the most urgent first (its
 * session-list.ts). Its icons carry no address, only their place.
 * @returns {boolean[]}
 */
export const approvedOnes = (linked, states) => linked.filter(one => !one.dismissed).map(({ url }) => states.get(url))
  .sort((a, b) => urgency(a) - urgency(b)).map(approved)

/**
 * The rows of a request's menu, in groups; `text` ends the name of dsh's word for it. What cannot be undone is a second
 * step: merging asks how, and that press merges.
 * @param {object} request - the panel's entry.
 * @returns {{ id: string, text: string, disabled?: boolean, danger?: boolean, ways?: string[] }[][]}
 */
export function choices({ ref, snapshot }) {
  const open = snapshot?.state === 'open', ways = snapshot?.mergeMethods ?? [], auto = snapshot?.autoMerge
  const merging = !open ? [] : snapshot.draft ? [{ id: 'ready', text: 'markReady' }]
    : snapshot.mergeReady && ways.length > 0 ? [{ id: 'merge', text: 'merge', ways }]
    : auto?.enabled ? [{ id: 'wait', text: 'autoMergeCancel', disabled: !auto.canDisable }]
    : [{ id: 'merge', text: 'merge', disabled: true }, ...auto?.canEnable && ways.length > 0 ? [{ id: 'auto', text: 'autoMerge', ways }] : []]
  return [
    [...snapshot && ref !== null ? [{ id: 'changes', text: 'viewChanges' }] : [], { id: 'open', text: 'viewOn' }, { id: 'copy', text: 'copy' }],
    merging,
    [{ id: 'remove', text: 'remove', danger: true }],
  ].filter(group => group.length > 0)
}

/**
 * What the card over a request says, one line for each (spec 0045 row 3): `key` ends the name of dsh's word for it.
 * A review is waited for only where the code host's rules ask for one, which GitHub says as 'review-required'.
 * While checks run, `count` is how many have passed: the row's own end may say something more urgent.
 * @returns {{ icon: string, tone: 'bad' | 'warn' | 'good' | 'quiet', key: string, values?: object, count?: string }[] | undefined}
 *   undefined for a request that is not open: dsh's own word has the time it ended.
 */
export function cardFacts(snapshot) {
  if (snapshot?.state !== 'open') return undefined
  const { draft, reviewDecision: review, checksRollup: checks } = snapshot, [[key, values]] = heard(snapshot), all = []
  if (draft) all.push({ icon: 'draft', tone: 'quiet', key: 'flag.draft' })
  if (snapshot.mergeability === 'conflicting') all.push({ icon: 'conflict', tone: 'warn', key: 'flag.conflicting' })
  if (review === 'approved') all.push({ icon: 'approved', tone: 'good', key: 'review.approved' })
  if (review === 'changes-requested') all.push({ icon: 'changes', tone: 'warn', key: 'review.changesRequested' })
  if (review === 'review-required' && !draft) all.push({ icon: 'review', tone: 'quiet', key: 'review.required' })
  // dsh's words have no singular: '1 checks failed'.
  if (checks === 'failure') all.push({ icon: 'failed', tone: 'bad', ...key === 'ci.failed' && values.count === 1 ? { key: 'ci.failedUnlisted' } : { key, values } })
  if (checks === 'pending') all.push({ icon: 'running', tone: 'quiet', key, count: checksPassed(snapshot) })
  if (checks === 'success') all.push({ icon: 'passed', tone: 'good', key })
  return all.length > 0 ? all : [{ icon: 'open', tone: 'quiet', key: 'state.open' }]
}

/**
 * The request a card is about. dsh tells the card its title and a line that ends in the branches, no address.
 * @param {object[]} requests - the section's entries.
 * @returns {{ head: string, base: string, ended?: 'merged' | 'closed', facts?: object[] } | undefined} without `facts`
 *   dsh's own state stands: the request has ended, or its last read failed.
 */
export function cardOf(requests, title, line) {
  const one = requests?.find(({ snapshot }) => snapshot?.title === title && line?.endsWith(`${snapshot.headBranch} → ${snapshot.baseBranch}`))
  if (one === undefined) return undefined
  const { update, snapshot } = one, stale = Boolean(update && 'failure' in update)
  return { head: snapshot.headBranch, base: snapshot.baseBranch, ended: stale || snapshot.state === 'open' ? undefined : snapshot.state, facts: stale ? undefined : cardFacts(snapshot) }
}

/**
 * The panel's way to the request a card is about, with the words in the reader's language.
 * @param {() => string | undefined} dressed - the parts Settings, Look dress (spec 0051 row 17); without 'requests' among
 *   them the card stays dsh's.
 */
export const requestOf = (ctx, sessionId, dressed) => (title, line) => {
  if (!dressed()?.split(' ').includes('requests')) return undefined
  const card = cardOf(requestSection(ctx.slots, sessionId).hooks.panel.getSnapshot().state?.changeRequests, title, line), say = ctx.locale.bind('forgePanel')
  return card && { ...card, facts: card.facts?.map(({ icon, tone, key, values, count }) => ({ icon, tone, text: [say(`change.${key}`, values), count].filter(Boolean).join(' · ') })) }
}

const WAITS = { none: 'ci.none', pending: 'ci.running', success: 'ci.passed' }
/** An open request's status for assistive technology: dsh's words, and the values they take. */
export function heard(snapshot) {
  if (snapshot?.state !== 'open') return []
  const count = state => snapshot.checksTruncated ? 0 : snapshot.checks.filter(check => check.state === state).length, failed = count('failure'), cancelled = count('cancelled'), flag = verdict({ ...snapshot, checksRollup: 'none' })?.flag
  return [
    snapshot.checksRollup === 'failure' ? failed > 0 ? ['ci.failed', { count: failed }] : cancelled > 0 ? ['ci.cancelled', { count: cancelled }] : ['ci.failedUnlisted'] : [WAITS[snapshot.checksRollup] ?? 'ci.none'],
    ...flag ? [[`flag.${flag}`]] : [], ...approved(snapshot) ? [['review.approved']] : [], ...snapshot.autoMerge?.enabled ? [['autoMergeOn']] : [],
  ]
}

/** What dsh says beside the step that merges: why the host would refuse it, or how it will merge by itself. */
export function notes({ snapshot }) {
  if (snapshot?.state !== 'open' || snapshot.draft || snapshot.mergeReady && snapshot.mergeMethods.length > 0) return []
  const auto = snapshot.autoMerge
  if (auto?.enabled) return [['autoMergeOnTitle', { base: snapshot.baseBranch }], ...auto.method === null ? [] : [['autoMergeMethod', { method: auto.method }]], ...auto.enabledBy === null ? [] : [['autoMergeBy', { login: auto.enabledBy }]]]
  const why = [
    ['conflict', snapshot.mergeability === 'conflicting'], ['changesRequested', snapshot.reviewDecision === 'changes-requested'], ['reviewRequired', snapshot.reviewDecision === 'review-required'],
    ['checksFailed', snapshot.checksRollup === 'failure'], ['checksPending', snapshot.checksRollup === 'pending'],
  ].filter(([, so]) => so).map(([key]) => [`blocked.${key}`])
  return why.length > 0 ? why : [['blocked.other']]
}

/**
 * Do what was chosen in the menu. `headSha` is the commit the reader saw when it opened: with a newer one the host refuses.
 * @returns {Promise<void> | undefined} the end of a step the host does.
 */
export function carryOut(chosen, request, actions, headSha) {
  const [id, method] = chosen.split(':'), page = request.snapshot?.url ?? request.url
  switch (id) {
    case 'open': return void actions.openLink(page)
    case 'copy': return void actions.copyText(page)
    case 'remove': return void actions.remove(request)
    case 'ready': return actions.markReady(request)
    case 'wait': return actions.autoMerge(request, { enabled: false })
    case 'merge': return headSha && method ? actions.merge(request, { method, headSha }) : undefined
    case 'auto': return headSha && method ? actions.autoMerge(request, { enabled: true, method, headSha }) : undefined
  }
}
