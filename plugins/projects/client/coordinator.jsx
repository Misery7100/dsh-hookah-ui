// A coordinator's session: its threads in the session panel, and its project as a view beside Chat and Trajectory (0163 rows 1-7).
import { useSyncExternalStore } from 'react'
import { Failed } from '../../../kit/kit.jsx'
import { setArchive } from './api.js'
import { FactoryContext } from './fields.jsx'
import { Jobs, useJobs } from './jobs.jsx'
import { leads, owners, panel, projectOf, rowsOf, usePanelState } from './live.js'
import { Project } from './Project.jsx'
import { Mark, toneOf } from './rows.jsx'
import { HISTORY, NEEDS, clock, isWorking, money, saidDone, signalOf, stateLabel } from './state.js'
import { fill } from './words.js'

const WORKS = ['working', 'fixing', 'prOpening', 'checksRunning']

/** Where a row stands in dsh's order: needs a person, at work, waits; what is finished folds away under them. */
export const statusOf = row => HISTORY.includes(row.state) ? 'done' : NEEDS.includes(row.state) && !row.theirs ? 'attention' : WORKS.includes(row.state) || isWorking(row) ? 'running' : 'waiting'

/** The word at a line's end; for a finished one the time, which dsh words itself. */
export function wordOf({ state, theirs, thread, entry, at }, t) {
  if (HISTORY.includes(state)) return at
  if (saidDone({ state, thread })) return t('lineDone')
  if (state === 'working' && thread.step !== undefined) return fill(t('stepN'), { n: thread.step })
  if (state === 'fixing') return fill(t('lineRound'), { k: thread.pr.round?.k ?? (thread.pr.rounds ?? 0) + 1 })
  if (state === 'queued') return entry.startsAt === undefined ? t('lineQueued') : fill(t('lineAt'), { time: clock(entry.startsAt) })
  if (state === 'awaitingReview' && thread.pr.review === 'approved') return t('lineApproved')
  return t(`line${state[0].toUpperCase()}${state.slice(1)}${theirs ? 'Theirs' : ''}`)
}

/** One line of the section, as dsh's panel takes it. A start in the queue has no session to open. */
export function lineOf(row, { open, now, t }) {
  const { kind, thread, entry } = row, task = text => text.replace(/\s+/g, ' ')
  const more = [thread?.pr?.number !== undefined && fill(t('linePr'), { n: thread.pr.number }), thread?.usage?.cost !== undefined && money(thread.usage.cost)].filter(Boolean).join(' · ')
  return {
    id: row.key, status: statusOf(row), text: task(kind === 'thread' ? thread.task : entry.task), time: wordOf(row, t),
    ...kind === 'thread' && { action: { kind: 'goto', onClick: open(thread.sessionId) } },
    details: { title: task((kind === 'thread' ? thread.fullTask ?? thread.task : entry.fullTask ?? entry.task)), statusText: [stateLabel(row, t), signalOf(row, now, t)].filter(Boolean).join(' · '), description: more ? [more] : undefined },
  }
}

/** The activity Threads: read only for a coordinator, and only while its panel is there. `status` is dsh's session status. */
export function threadsActivity({ id, status, locale, open, t }) {
  // The panel compares a line's click by identity, so each thread keeps one.
  const clicks = new Map(), click = sessionId => { if (!clicks.has(sessionId)) clicks.set(sessionId, () => open(sessionId)); return clicks.get(sessionId) }
  return {
    id, title: () => t('threadsTitle'),
    // After change requests (100), before subagents (200).
    order: 150,
    observe: sessionId => {
      let was, lines = [], ran
      const running = () => [...status.getSnapshot()].filter(([, of]) => of.running === true).map(([id]) => id).join()
      return {
        getSnapshot() {
          const rows = rowsOf(sessionId, status.getSnapshot()), words = locale.getSnapshot()
          if (rows !== was?.rows || words !== was.words) {
            was = { rows, words }
            lines = rows.map(row => lineOf(row, { open: click, now: Date.now(), t }))
          }
          return lines
        },
        subscribe(told) {
          let off
          // Which sessions lead is read all the time; the projects only for one that does.
          const turn = () => { if (leads(sessionId)) off ??= panel.subscribe(told); else { off?.(); off = undefined } }
          // A session that starts or stops may be a thread's: what became of it is asked at once, not at the next read.
          const live = () => { const now = running(); if (now !== ran && off) panel.reload(); ran = now; told() }
          ran = running()
          const offs = [owners.subscribe(() => { turn(); told() }), status.subscribe(live), locale.subscribe(told)]
          turn()
          return () => { for (const stop of [...offs, off]) stop?.() }
        },
      }
    },
  }
}

/** A line's mark, the same as on the pages (0162 row 3). */
export function LineMark({ sessionId, itemId, useSessionStatus }) {
  const asking = useSessionStatus(all => all)
  useSyncExternalStore(panel.subscribe, panel.getSnapshot)
  const row = rowsOf(sessionId, asking).find(({ key }) => key === itemId)
  return row === undefined ? null : <Mark tone={toneOf(row)} />
}

/** The project of the coordinator on screen, under its session's own input field. */
export function View({ sessionId, openBeside, renderFactorySlot, useSessionStatus, t }) {
  const { data, error, loading, reload } = usePanelState(), asking = useSessionStatus(all => all)
  useJobs('view', reload)
  const project = projectOf(sessionId)
  return <FactoryContext.Provider value={renderFactorySlot}><div className="hui-kit hui-pj hui-pj-view" data-conversation-composer-overlay=""><div className="hui-pj-page">
    {error && <Failed>{fill(t('loadFailed'), { reason: error })}</Failed>}
    {loading && !data && !error && <p className="hui-pj-note">{t('loading')}</p>}
    {data && (project === undefined ? <p className="hui-pj-note">{t('notLeading')}</p>
      : <Project key={project.id} inside project={project} {...{ data, asking, now: Date.now(), openSession: openBeside, reload, onArchive: thread => setArchive({ thread }), t }} />)}
    <Jobs data={data} t={t} />
  </div></div></FactoryContext.Provider>
}
