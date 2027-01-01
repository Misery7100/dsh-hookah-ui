// Settings › Models, in the place of dsh's own page: every model once with who sells it, the lanes, and the providers (0177 rows 4, 10; the owner's picks 1A, 2A, 3A, 4A).
import { useEffect, useRef, useState } from 'react'
import { IconDataOutlineMedium, IconPlusOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Failed, Row } from '../../../kit/kit.jsx'
import { Add } from './Add.jsx'
import { AddModel } from './AddModel.jsx'
import { namesModels } from './dsh.js'
import { Lanes } from './Lanes.jsx'
import { Model, Models } from './Models.jsx'
import { Providers } from './Providers.jsx'

const TABS = [['models', 'Models', 'Every model once, whoever sells it.'], ['lanes', 'Lanes', 'How a new session chooses its seller. It then stays there, so cached input stays cheap.'], ['providers', 'Providers', 'Who you have a key or a plan with.']]

function Tabs({ at, onChange }) {
  const list = useRef(null)
  const move = event => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (TABS.findIndex(([id]) => id === at) + step + TABS.length) % TABS.length
    onChange(TABS[next][0])
    list.current?.children[next].focus()
  }
  return <div ref={list} role="tablist" aria-label="Models, lanes and providers" className="hui-pv-tabs" style={{ padding: 0, background: 'none' }} onKeyDown={move}>
    {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={id === at} tabIndex={id === at ? 0 : -1} onClick={() => onChange(id)}>{label}</button>)}
  </div>
}

/**
 * @param source what the server half says.
 * @param dsh dsh's own page's store and writers, or undefined where they are not known: then nothing can be added here.
 * @param advanced shows dsh's own page instead of this one.
 * @param asked the tab somebody asked for, once.
 */
export function Page({ source, dsh, advanced, asked }) {
  const [tab, setTab] = useState(() => asked?.() ?? 'models'), [open, setOpen] = useState(undefined), [adding, setAdding] = useState(undefined)
  const [state, setState] = useState(source.get()), [facts, setFacts] = useState(source.facts.get()), [rows, setRows] = useState(dsh?.controller.store.getSnapshot())
  const [kind, setKind] = useState('threads'), [from, setFrom] = useState(''), [times, setTimes] = useState({})
  useEffect(() => {
    const stops = [source.watch(setState), source.facts.watch(setFacts)]
    source.load()
    source.facts.load()
    if (dsh) {
      const { store } = dsh.controller
      if (store.getSnapshot().status === 'idle') dsh.controller.load()
      // Once dsh has read its settings anew, what is sold where may be another thing.
      let before = store.getSnapshot()
      stops.push(store.subscribe(() => { const now = store.getSnapshot(); setRows(now); if (now.status === 'ready' && now.rows !== before.rows) { source.load(); source.facts.load() } before = now }))
    }
    return () => { for (const stop of stops) stop?.() }
  }, [])

  const model = facts?.models?.find(({ id }) => id === open), gone = open !== undefined && facts?.models !== undefined && model === undefined
  // Who removed the model they looked at is at the list, also when it comes back later.
  useEffect(() => { if (gone) setOpen(undefined) }, [gone])
  // Prices that depend on the hour are read again when the next of those hours begins.
  const next = Math.min(...(facts?.models ?? []).flatMap(one => one.sellers.flatMap(({ turn }) => turn?.at ?? [])))
  useEffect(() => {
    if (!Number.isFinite(next)) return undefined
    const timer = setTimeout(source.facts.load, Math.max(1000, next - Date.now() + 1000))
    return () => clearTimeout(timer)
  }, [next])

  const error = state?.error ?? facts?.error
  if (error) return <div className="hui-pv hui-kit"><Failed>{error}</Failed><div><Button onClick={advanced}>Open dsh's own page</Button></div></div>
  if (state === undefined || facts === undefined) return <p className="hui-kit-hint" role="status">Reading…</p>
  const shared = { source, dsh, rows, state, facts, kind, onKind: setKind, onAdd: setAdding }
  const can = dsh !== undefined && rows?.writable === true
  // Without a provider that takes a model by its name there is nothing to add one to.
  const byModel = tab === 'models' && can && rows.rows.some(namesModels)
  return <div className="hui-pv hui-kit">
    {model ? <Model {...shared} can={can} model={model} times={times} onTimes={setTimes} onBack={() => setOpen(undefined)} /> : <>
      <div className="hui-pv-top"><p className="hui-kit-hint">{TABS.find(([id]) => id === tab)[2]}</p>
        {can && tab !== 'lanes' && <Button kind="main" icon={<IconPlusOutlineRegular />} aria-haspopup="dialog" onClick={() => setAdding(byModel ? { model: true } : {})}>{byModel ? 'Add a model' : 'Add a provider'}</Button>}</div>
      <Tabs at={tab} onChange={setTab} />
      <div role="tabpanel" aria-label={TABS.find(([id]) => id === tab)[1]} className="hui-pv-panel">
        {tab === 'models' ? <Models {...shared} from={from} onFrom={setFrom} onOpen={setOpen} /> : tab === 'lanes' ? <Lanes {...shared} /> : <Providers {...shared} can={can} advanced={advanced} onShow={id => { setFrom(id); setTab('models') }} />}
      </div>
    </>}
    {adding?.model && <AddModel {...shared} of={adding.of} onClose={() => setAdding(undefined)} />}
    {adding && !adding.model && <Add {...shared} advanced={advanced} onClose={() => setAdding(undefined)} />}
  </div>
}

/** What the plugin's place in Settings, Hookah Harness says: its page is another one. */
export const Moved = ({ opener }) => { const open = opener(); return <Row title="Its page is Models, in these settings" hint="What each model costs and who sells it, your providers, their keys and prices.">{open && <Button onClick={open}>Open Models</Button>}</Row> }

/** The section's icon. dsh's list of sections has a row for each page with this id, ours and its own behind it: the icon marks both, and page.css leaves out the second. */
export const Icon = () => <span data-hui-models="" style={{ display: 'contents' }}><IconDataOutlineMedium size={16} /></span>

/** In the footer of dsh's own page: the way back to this one. */
export const Back = ({ back }) => {
  // Whoever leaves dsh's page for another section finds this one the next time. dsh draws its page anew at times, so the seat may come back at once.
  useEffect(() => { back.stay(); return back.leave }, [])
  return <div className="hui-pv-back"><Button onClick={back.now}>Back to models and sellers</Button></div>
}
