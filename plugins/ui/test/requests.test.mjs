// Spec 0042 row 27 and spec 0051 row 17.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { approved, approvedOnes, cardFacts, cardOf, carryOut, choices, heard, notes, requestOf, requestSection, verdict } from '../client/requests.js'
import { RESTYLED, switched, words } from '../client/restyle.js'

const checks = (...states) => states.map(state => ({ state }))
const open = more => ({ state: 'open', draft: false, checks: [], checksTruncated: false, checksRollup: 'none', mergeability: 'mergeable', reviewDecision: 'none', ...more })

test('the end of a request\'s line says what matters most', () => {
  const bad = { checksRollup: 'failure', checks: checks('success', 'failure', 'skipped', 'neutral') }
  for (const [more, said] of [
    [{}, undefined],
    [{ checksRollup: 'success', checks: checks('success', 'success') }, { tone: 'good', count: '2/2' }],
    [{ checksRollup: 'pending', checks: checks('success', 'pending', 'skipped') }, { tone: 'running', count: '1/2' }],
    [{ checksRollup: 'success', checks: checks('skipped') }, { tone: 'good', count: undefined }],
    [{ checksRollup: 'success', checks: checks('success'), checksTruncated: true }, { tone: 'good', count: undefined }],
    [bad, { tone: 'bad', count: '1/2' }],
    [{ ...bad, mergeability: 'conflicting', draft: true }, { tone: 'bad', count: '1/2' }],
    [{ checksRollup: 'success', checks: checks('success'), mergeability: 'conflicting' }, { tone: 'warn', flag: 'conflicting' }],
    [{ reviewDecision: 'changes-requested', draft: true }, { tone: 'warn', flag: 'changesRequested' }],
    [{ draft: true, checksRollup: 'success', checks: checks('success') }, { tone: 'quiet', flag: 'draft' }],
  ]) assert.deepEqual(verdict(open(more)), said)
  assert.equal(verdict(open({ ...bad, state: 'merged' })), undefined)
  assert.equal(verdict(null), undefined)
})

test('a request is shown as approved while nothing is in its way', () => {
  const yes = { reviewDecision: 'approved' }
  assert.deepEqual([yes, { ...yes, checksRollup: 'pending', checks: checks('pending') }, {}, { ...yes, draft: true }, { ...yes, checksRollup: 'failure' }, { ...yes, mergeability: 'conflicting' }, { ...yes, state: 'merged' }].map(more => approved(open(more))), [true, true, false, false, false, false, false])
})

test('the sidebar\'s icons are marked by their place, the most urgent request first', () => {
  const yes = { reviewDecision: 'approved' }, states = new Map(Object.entries({ merged: { ...yes, state: 'merged' }, draft: { ...yes, draft: true }, plain: {}, good: yes, late: { ...yes, checksRollup: 'pending' }, bad: { ...yes, checksRollup: 'failure' } }).map(([url, more]) => [url, open(more)]))
  const ones = (...urls) => approvedOnes(urls.map(url => ({ url, dismissed: url === 'gone' })), states)
  assert.deepEqual(ones('merged', 'unread', 'draft', 'plain', 'good', 'bad'), [false, false, true, false, false, false])
  assert.deepEqual([ones('late'), ones('gone', 'good'), ones()], [[true], [true], []])
})

test('the facts are read where dsh\'s section reads them, and are missing without harm', () => {
  const panel = { getSnapshot: () => ({ state: {} }), subscribe() {} }, face = { hooks: { panel, locale: panel }, merge() {} }
  const slots = entries => ({ entries: name => { assert.equal(name, 'conversation.session.panel.section'); return entries } })
  assert.equal(requestSection(slots([{ options: { id: 'x' } }, { options: { id: 'change-requests' }, inject: id => id === 's' && face }]), 's'), face)
  for (const entries of [[], [{ options: { id: 'change-requests' } }], [{ options: { id: 'change-requests' }, inject: () => { throw new Error('gone') } }], [{ options: { id: 'change-requests' }, inject: () => ({ hooks: { panel } }) }]]) assert.equal(requestSection(slots(entries), 's').hooks.panel.getSnapshot().state, null)
})

test('the menu has every step dsh offers, and merging takes a second press', () => {
  const ids = (more, ref = {}) => choices({ ref, snapshot: more && open({ mergeReady: false, mergeMethods: ['squash', 'rebase'], ...more }) }).map(group => group.map(({ id, ways, disabled }) => id + (disabled ? ' off' : '') + (ways ? ` ${ways}` : '')).join())
  const auto = more => ({ autoMerge: { enabled: false, canEnable: false, canDisable: false, ...more } })
  assert.deepEqual(ids({ mergeReady: true }), ['changes,open,copy', 'merge squash,rebase', 'remove'])
  assert.deepEqual(ids({ mergeReady: true, ...auto({ canEnable: true }) }), ids({ mergeReady: true }), 'what can be merged now needs no waiting')
  assert.deepEqual(ids({})[1], 'merge off'); assert.deepEqual(ids({ mergeReady: true, mergeMethods: [] })[1], 'merge off')
  assert.deepEqual(ids(auto({ canEnable: true }))[1], 'merge off,auto squash,rebase')
  assert.deepEqual([ids(auto({ enabled: true, canDisable: true }))[1], ids(auto({ enabled: true }))[1]], ['wait', 'wait off'])
  assert.deepEqual(ids({ mergeReady: true, ...auto({ enabled: true, canDisable: true }) })[1], 'merge squash,rebase', 'as dsh: ready now wins')
  assert.deepEqual(ids({ draft: true })[1], 'ready')
  assert.deepEqual(ids({ state: 'merged', mergeReady: true }), ['changes,open,copy', 'remove'])
  assert.deepEqual([ids(undefined), ids({}, null)[0]], [['open,copy', 'remove'], 'open,copy'], 'not read yet, or of a host dsh does not know')
})

test('what is chosen in the menu is what happens, with the commit that was seen', () => {
  const did = [], actions = Object.fromEntries(['openLink', 'copyText', 'remove', 'markReady', 'merge', 'autoMerge'].map(name => [name, (...given) => { did.push([name, ...given]); return Promise.resolve() }]))
  const request = { url: 'u', snapshot: { url: 'page', headSha: 'newer' } }, after = (chosen, head = 'seen', of = request) => { did.length = 0; carryOut(chosen, of, actions, head); return did[0] }
  assert.deepEqual(after('merge:rebase'), ['merge', request, { method: 'rebase', headSha: 'seen' }])
  assert.deepEqual(after('auto:squash'), ['autoMerge', request, { enabled: true, method: 'squash', headSha: 'seen' }])
  assert.deepEqual(after('wait'), ['autoMerge', request, { enabled: false }])
  assert.deepEqual([after('merge'), carryOut('merge:squash', request, actions, undefined), carryOut('auto:squash', request, actions, undefined)], [undefined, undefined, undefined], 'never without a way and a commit')
  assert.deepEqual([after('open'), after('copy'), after('copy', 'seen', { url: 'u', snapshot: null }), after('ready'), after('remove')], [['openLink', 'page'], ['copyText', 'page'], ['copyText', 'u'], ['markReady', request], ['remove', request]])
})

test('the status is there in words, and Merge says why not', () => {
  assert.deepEqual(heard(open({ checksRollup: 'failure', checks: checks('success', 'failure', 'failure'), mergeability: 'conflicting' })), [['ci.failed', { count: 2 }], ['flag.conflicting']])
  assert.deepEqual(heard(open({ checksRollup: 'pending', checks: checks('pending'), reviewDecision: 'approved', autoMerge: { enabled: true } })), [['ci.running'], ['review.approved'], ['autoMergeOn']])
  assert.deepEqual([heard(open({ checksRollup: 'failure', checksTruncated: true })), heard(open({})), heard(open({ state: 'merged' })), heard(null)], [[['ci.failedUnlisted']], [['ci.none']], [], []])
  const at = more => notes({ snapshot: open({ mergeReady: false, mergeMethods: ['squash'], baseBranch: 'main', ...more }) })
  assert.deepEqual([at({}), at({ mergeReady: true }), at({ draft: true }), at({ state: 'closed' })], [[['blocked.other']], [], [], []])
  assert.deepEqual(at({ reviewDecision: 'review-required', checksRollup: 'pending' }), [['blocked.reviewRequired'], ['blocked.checksPending']])
  assert.deepEqual(at({ autoMerge: { enabled: true, method: 'squash', enabledBy: null } }), [['autoMergeOnTitle', { base: 'main' }], ['autoMergeMethod', { method: 'squash' }]])
})

test('every rule for another plugin stands under its switch, and our names are nobody else\'s', () => {
  const dir = new URL('../client/styles/', import.meta.url), css = readdirSync(dir).map(name => readFileSync(new URL(name, dir), 'utf8')).join('\n').replace(/\/\*[^]*?\*\//g, '')
  // The sidebar's rows and the places our own copies give a request keep their layout with the switch off.
  const kept = /data-hui-part|data-hui-side|data-hui-rolled|data-hui-request\b|data-hui-hover-/
  const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap(([, list]) => list.split(/,\s*(?=html\[)/)).map(one => one.trim()).filter(one => (/data-forge-|--lc-|\.lc-|"lc-/.test(one)) && !/~="(requests|insights)"/.test(one) && !kept.test(one))
  assert.deepEqual(loose, [])
  assert.doesNotMatch(css.replace(/html\[data-hookah-ui~="insights"\][^{}]*\{[^}]*\}/g, ''), /--lc-/)
  const patches = new URL('../patches/', import.meta.url)
  for (const name of readdirSync(patches)) assert.doesNotMatch(readFileSync(new URL(name, patches), 'utf8'), /data-hui-pr\b/, name)
})

test('a plugin is switched without losing what is not known here', () => {
  assert.equal(words(undefined), 'requests insights'); assert.equal(words(['requests', 'artifacts']), 'insights')
  assert.deepEqual(switched(['later', 'insights'], 'insights', true), ['later']); assert.deepEqual(switched(['later', 'insights'], 'insights', false), ['later', 'insights'])
  assert.deepEqual(switched(undefined, 'artifacts', false), ['artifacts']); assert.equal(RESTYLED.length, 3)
})

test('the card over a request: a line for each fact, and a review is waited for only where the rules ask for one (0045 row 3)', () => {
  const says = over => cardFacts({ state: 'open', draft: false, reviewDecision: 'none', mergeability: 'mergeable', checksRollup: 'none', checks: [], checksTruncated: false, reviewers: [], ...over })?.map(({ icon, tone, key, values }) => [icon, tone, key, ...values ? [values.count] : []])
  const ran = (...states) => states.map(state => ({ state }))
  assert.deepEqual(says({ reviewDecision: 'review-required', checksRollup: 'pending' }), [['review', 'quiet', 'review.required'], ['running', 'quiet', 'ci.running']])
  assert.deepEqual(says({ reviewers: [{ login: 'kim', requested: true }], checksRollup: 'success' }), [['passed', 'good', 'ci.passed']], 'someone was asked, the rules do not ask')
  assert.deepEqual(says({ draft: true, reviewDecision: 'review-required' }), [['draft', 'quiet', 'flag.draft']], 'a draft waits for its author')
  assert.deepEqual(says({ reviewDecision: 'approved', checksRollup: 'failure', checks: ran('failure', 'failure', 'success') }), [['approved', 'good', 'review.approved'], ['failed', 'bad', 'ci.failed', 2]])
  assert.deepEqual(says({ reviewDecision: 'changes-requested', mergeability: 'conflicting' }), [['conflict', 'warn', 'flag.conflicting'], ['changes', 'warn', 'review.changesRequested']])
  assert.deepEqual([says({ checksRollup: 'failure', checks: ran('failure') }), says({ checksRollup: 'failure', checks: ran('cancelled', 'cancelled') })], [[['failed', 'bad', 'ci.failedUnlisted']], [['failed', 'bad', 'ci.cancelled', 2]]])
  assert.deepEqual([says({}), says({ state: 'merged' })], [[['open', 'quiet', 'state.open']], undefined])
})

test('the card finds its request by title and branches, and keeps what dsh says of one that ended or cannot be read (0045 row 3)', () => {
  const one = (title, headBranch, more) => ({ update: null, snapshot: { title, headBranch, baseBranch: 'main', state: 'open', reviewDecision: 'none', mergeability: 'unknown', checksRollup: 'none', checks: [], ...more } })
  const all = [{ update: null, snapshot: null }, one('Same', 'a'), one('Same', 'b', { state: 'merged' }), { ...one('Lost', 'c'), update: { failure: { code: 'network' } } }]
  assert.deepEqual(cardOf(all, 'Same', '#2 · b → main'), { head: 'b', base: 'main', ended: 'merged', facts: undefined })
  assert.equal(cardOf(all, 'Same', '#1 · a → main').facts.length, 1)
  assert.deepEqual(cardOf(all, 'Lost', '#3 · c → main'), { head: 'c', base: 'main', ended: undefined, facts: undefined })
  assert.deepEqual([cardOf(all, 'Other', '#1 · a → main'), cardOf(all, 'Same', undefined), cardOf(undefined, 'Same', '#1 · a → main')], [undefined, undefined, undefined])
})

test('the panel hands a card its request from dsh\'s own section, unless Settings leave requests as dsh has them (0045 row 3)', () => {
  const snapshot = { title: 'Fix', headBranch: 'a', baseBranch: 'main', state: 'open', reviewDecision: 'review-required', mergeability: 'mergeable', checksRollup: 'none', checks: [] }
  const hook = value => ({ getSnapshot: () => value, subscribe: () => () => {} }), asked = []
  const section = { options: { id: 'change-requests' }, inject: id => { asked.push(id); return { hooks: { panel: hook({ state: { changeRequests: [{ update: null, snapshot }] } }), locale: hook('en') } } } }
  const ctx = { slots: { entries: () => [section] }, locale: { bind: ns => key => `${ns}:${key}` } }
  assert.deepEqual(requestOf(ctx, 's1', () => 'requests insights')('Fix', '#7 · a → main'), { head: 'a', base: 'main', ended: undefined, facts: [{ icon: 'review', tone: 'quiet', text: 'forgePanel:change.review.required' }] })
  assert.deepEqual(asked, ['s1'])
  // Checks that run say how many have passed, whatever the row's end says; a list that is cut off has no number.
  const running = { ...snapshot, reviewDecision: 'none', checksRollup: 'pending', checks: [{ state: 'success' }, { state: 'pending' }, { state: 'skipped' }] }
  const said = (more) => { Object.assign(snapshot, running, more); return requestOf(ctx, 's1', () => 'requests')('Fix', '#7 · a → main').facts.map(({ text }) => text) }
  assert.deepEqual([said({}), said({ checksTruncated: true })], [['forgePanel:change.ci.running · 1/2'], ['forgePanel:change.ci.running']])
  Object.assign(snapshot, { reviewDecision: 'review-required', checksRollup: 'none', checks: [], checksTruncated: undefined })
  assert.deepEqual([requestOf(ctx, 's1', () => 'insights')('Fix', '#7 · a → main'), requestOf(ctx, 's1', () => undefined)('Fix', '#7 · a → main')], [undefined, undefined])
  assert.equal(requestOf({ ...ctx, slots: { entries: () => [] } }, 's1', () => 'requests')('Fix', '#7 · a → main'), undefined, 'without dsh\'s plugin')
})
