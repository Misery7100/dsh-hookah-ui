// The Projects page without the look, whose sidebar and start screen have all of this: figures, what waits, the projects, what works (0162 row 7).
import { useState } from 'react'
import { IconChevronRightOutlineRegular, IconFolderOpenOutlineRegular, IconPlusOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button } from '../../../kit/kit.jsx'
import { Cell, Strip, Week } from './numbers.jsx'
import { List } from './rows.jsx'
import { isWorking, money, pausedText, shortNames, threadRows, waitsOf } from './state.js'
import { fill, plural } from './words.js'

const sum = (list, of) => list.reduce((total, item) => total + (of(item) ?? 0), 0)

/** A figure with nothing to count yet; the words say why. */
const None = ({ why }) => <small role="img" aria-label={why} title={why}>–</small>

/** Today, the week, the share read from the cache and what passed at the first try, over all projects. */
export function Figures({ projects, t }) {
  const days = (projects[0]?.days ?? []).map(({ day }, i) => ({ day, cost: sum(projects, p => p.days?.[i]?.cost), hit: sum(projects, p => p.days?.[i]?.hit), input: sum(projects, p => p.days?.[i]?.input) }))
  const today = days.at(-1)
  const reports = sum(projects, p => p.stats?.doneReports)
  return <Strip label={t('figures')}>
    <Cell name={t('today')} value={money(today?.cost ?? 0)}>{days.length > 0 && <Week days={days} label={t('spend7')} />}</Cell>
    <Cell name={t('week')} value={money(sum(days, day => day.cost))} />
    <Cell name={t('cached')} value={today?.input > 0 ? `${Math.floor(100 * today.hit / today.input)}%` : <None why={t('nothingRead')} />} words={today?.input > 0 && t('thatDay')} />
    <Cell name={t('firstTry')} value={reports > 0 ? sum(projects, p => p.stats?.firstTryPasses) : <None why={t('noReports')} />} words={reports > 0 && fill(t('ofN'), { n: reports })} />
  </Strip>
}

/** What a project's row says of it: who waits, what works, what rests. */
function Counts({ project, asking, t }) {
  const { needs, progress } = threadRows([project], { history: false, projectRows: false, asking })
  const working = progress.filter(isWorking).length, queued = progress.filter(row => row.state === 'queued').length, idle = progress.filter(row => row.state === 'idle').length, rest = progress.length - working - queued - idle
  const rules = project.ruleProposals?.length ?? 0
  const calm = [working > 0 && fill(t('workingCount'), { n: working }), queued > 0 && fill(t('queuedCount'), { n: queued }), rest > 0 && fill(t('progressCount'), { n: rest }), idle > 0 && fill(t('idleCount'), { n: idle })]
  const waits = [project.pausedAt !== undefined && pausedText(project, t), needs.length > 0 && plural(t, 'needYou', needs.length), rules > 0 && plural(t, 'projRules', rules)].filter(Boolean).join(' · ')
  const rests = calm.filter(Boolean).join(' · ')
  return <span className="hui-pj-sub">{waits && <span className="hui-pj-state" data-tone="ask">{waits}</span>}{waits && rests && ' · '}{rests || (!waits && t('projNone'))}</span>
}

function ProjectRow({ project, asking, onOpen, t }) {
  const daily = project.budget?.daily
  // A click anywhere on the row opens the project; its name is the keyboard's way (0128 rows 1, 8).
  return <div className="hui-pj-row hui-pj-project" data-click="" title={shortNames(project.dirs).join(', ')} onClick={() => onOpen(project.id)}>
    <span className="hui-pj-folder"><IconFolderOpenOutlineRegular size={16} aria-hidden="true" /></span>
    <div className="hui-pj-main"><button type="button" className="hui-pj-name">{project.name}</button><Counts project={project} asking={asking} t={t} /></div>
    <Week days={project.days ?? []} label={t('spend7')} />
    <span className="hui-pj-cost">{money(project.todayCost ?? 0)}{daily !== undefined && <span>{fill(t('ofBudget'), { budget: money(daily) })}</span>}</span>
    <IconChevronRightOutlineRegular size={14} aria-hidden="true" />
  </div>
}

export function Overview({ data, asking, onOpen, onAdd, t, ...rest }) {
  const [archived, setArchived] = useState(false), [opened, setOpened] = useState(undefined)
  const live = data.projects.filter(p => p.archivedAt === undefined), old = data.projects.filter(p => p.archivedAt !== undefined)
  const { needs, progress } = threadRows(live, { history: false, projectRows: true, asking })
  // What waits for the owner first.
  const shown = archived ? old : [...live].sort((a, b) => waitsOf(b, asking) - waitsOf(a, asking) || a.name.localeCompare(b.name))
  const list = { named: true, opened, setOpened, t, ...rest }
  return <>
    <header className="hui-pj-top"><h1>{t('title')}</h1>
      <Button icon={<IconPlusOutlineRegular size={14} />} aria-haspopup="dialog" onClick={onAdd}>{t('addProject')}</Button></header>
    {data.projects.length === 0 ? <p className="hui-pj-note">{t('empty')}</p> : <>
      <Figures projects={data.projects} t={t} />
      <div className="hui-pj-table"><List title={t('needsYou')} rows={needs} {...list} />
      <section aria-label={t(archived ? 'archivedProjects' : 'title')}>
        <h2 className="hui-pj-head">{t(archived ? 'archivedProjects' : 'title')} <span>{shown.length}</span>
          {(old.length > 0 || archived) && <Button kind="quiet" onClick={() => setArchived(!archived)}>{archived ? t('activeProjects') : fill(t('archivedN'), { n: old.length })}</Button>}</h2>
        {shown.map(project => <ProjectRow key={project.id} project={project} asking={asking} onOpen={onOpen} t={t} />)}
        {shown.length === 0 && <p className="hui-pj-note">{t(archived ? 'noArchived' : 'noActive')}</p>}
      </section>
      {/* What rests or is queued stands on its project's page. */}
      <List title={t('workingNow')} rows={progress.filter(row => ['working', 'fixing', 'prOpening', 'checksRunning'].includes(row.state))} {...list} /></div>
    </>}
  </>
}
