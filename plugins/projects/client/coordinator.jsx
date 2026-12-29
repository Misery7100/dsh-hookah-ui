// A coordinator's session: its threads in the session panel, and its project as a view beside Chat and Trajectory (0163 rows 1-7).
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Button as DshButton, IconSettingsOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Failed } from '../../../kit/kit.jsx'
import { kept, setArchive } from './api.js'
import { FactoryContext } from './fields.jsx'
import { useSeen } from './follow.js'
import { useHome, useKept } from './jobs.jsx'
import { leads, owners, panel, projectOf, rowsOf, useLeads, usePanelState } from './live.js'
import { Inside, openDialog } from './Project.jsx'
import { toneOf } from './rows.jsx'
import { ago, briefly, clock, HISTORY, isWorking, money, NEEDS, saidDone, signalOf, stateLabel } from './state.js'
import { fill } from './words.js'

const WORKS = ['working', 'fixing', 'prOpening', 'checksRunning']

/** Where a row stands in dsh's order: needs a person, at work, waits; what is finished folds away under them. */
export const statusOf = row => HISTORY.includes(row.state) ? 'done' : NEEDS.includes(row.state) && !row.theirs ? 'attention' : WORKS.includes(row.state) || isWorking(row) ? 'running' : 'waiting'

/** The icon of a line, one of a subagent's: what became of it, where that is told, else where it stands (0163 row 30). */
export const glyphOf = row => ({ good: 'done', done: 'done', bad: 'failed' })[toneOf(row)] ?? (row.state === 'idle' ? 'inactive' : statusOf(row))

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


/** The state in the card over a line, with one age, worded as a subagent's: of a finished thread dsh tells it itself. */
function stateOf(row, now, t) {
  const brief = briefly(t), { state, thread } = row
  const more = HISTORY.includes(state) ? '' : state === 'idle' ? thread.lastReportAt !== undefined && ago(thread.lastReportAt, now, brief) : signalOf(row, now, brief)
  return [stateLabel(row, t), more].filter(Boolean).join(' · ')
}

/** One line of the section, as dsh's panel takes it. A start in the queue has no session to open. */
export function lineOf(row, { open, now, t }) {
  const { kind, thread, entry } = row, usage = thread?.usage
  const more = [thread?.pr?.number !== undefined && fill(t('linePr'), { n: thread.pr.number }), usage?.cost !== undefined && money(usage.cost)].filter(Boolean)
  return {
    id: row.key, status: statusOf(row), glyph: glyphOf(row), text: (kind === 'thread' ? thread : entry).task.replace(/\s+/g, ' '), time: wordOf(row, t),
    ...kind === 'thread' && { action: { kind: 'goto', onClick: open(thread.sessionId) } },
    // The card is a subagent's: name, state, tokens and cost, pull request. The whole task is the thread's first message (0163 row 32).
    details: { statusText: stateOf(row, now, t), description: more.length > 0 ? more : undefined, usage: usage?.total > 0 ? { tokens: usage.total } : undefined },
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

export const VIEW = 'hookah-project'

/** The project of the coordinator on screen, on the whole pane: the session's input field is hidden meanwhile (0167 row 1). */
export function View({ sessionId, openBeside, renderFactorySlot, useSessionStatus, t }) {
  const { data, error, loading, reload } = usePanelState(), asking = useSessionStatus(all => all)
  const project = projectOf(sessionId)
  const place = useRef(null)
  useSeen('viewed', sessionId)
  useKept()
  useLayoutEffect(() => {
    const scrollport = place.current?.closest('[data-conversation-scroll]')
    scrollport?.setAttribute('data-hookah-whole', '')
    return () => scrollport?.removeAttribute('data-hookah-whole')
  }, [])
  return <FactoryContext.Provider value={renderFactorySlot}><div ref={place} className="hui-kit hui-pj hui-pj-view" data-conversation-composer-overlay=""><div className="hui-pj-page">
    {error && <Failed>{fill(t('loadFailed'), { reason: error })}</Failed>}
    {loading && !data && !error && <p className="hui-pj-note">{t('loading')}</p>}
    {data && (project === undefined ? <p className="hui-pj-note">{t('notLeading')}</p>
      : <Inside key={project.id} led project={project} {...{ data, asking, now: Date.now(), openSession: openBeside, reload, onArchive: thread => setArchive({ thread }), t }} />)}
  </div></div></FactoryContext.Provider>
}

/**
 * In the header of a coordinator's session: its project's settings, from every view (0164 row 6). The header is there
 * over Chat as well, so it chooses the view that 'Show the project' asks for, where the look's copy of dsh lets it (0165 row 14).
 */
export const Gear = props => useLeads(props.sessionId) ? <Settings {...props} /> : null

function Settings({ sessionId, huiShowView, huiShowChat, huiMoveDraft, t }) {
  usePanelState()
  const project = projectOf(sessionId), asked = kept.show === sessionId
  useKept()
  useHome(project && 'session', project?.id, sessionId)
  useSeen('lead', sessionId, { move: huiMoveDraft })
  useEffect(() => {
    if (!asked) return
    kept.show = undefined
    huiShowView?.(VIEW)
  }, [asked])
  // The view's own way back to the field it hides.
  useEffect(() => { kept.showChat = huiShowChat; kept.notify(); return () => { if (kept.showChat === huiShowChat) kept.showChat = undefined } }, [sessionId, huiShowChat])
  const label = project ? fill(t('settingsOf'), { name: project.name }) : t('settings')
  return <Tooltip label={label} side="bottom" delayMs={500}><DshButton size="sm" className="hui-pj-gear" icon={<IconSettingsOutlineRegular size={16} />} aria-label={label} aria-haspopup="dialog" onClick={() => { if (project) openDialog(project, 'settings') }} /></Tooltip>
}
