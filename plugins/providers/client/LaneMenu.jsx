// In the menu of a session's model: its lane, and whom it takes there; and the line when another seller goes on (0177 row 9; the owner's pick 5A).
import { useEffect, useState, useSyncExternalStore } from 'react'
import { IconCheckOutlineRegular, IconChevronRightOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { costText, soloSellers, picked, speedText } from './count.js'
import { LABELS, lineText, modelOf, only, through, wayOf } from './lanes.js'
import { question } from './source.js'

export const PANE = 'hookah-lane'

function useChoice({ sessionId, lanes, directoryFor }) {
  const directory = directoryFor(sessionId), [, again] = useState(0)
  const { current } = useSyncExternalStore(heard => directory.store.subscribe(heard), () => directory.store.getSnapshot())
  useEffect(() => lanes.watch(() => again(n => n + 1)), [])
  return { directory, current, model: modelOf(current, lanes.sold()) }
}

export function LaneRow({ locked, openPane, ...props }) {
  const { current, model } = useChoice(props)
  if (model === undefined) return null
  return <button type="button" role="menuitem" className="hui-pv-lane-row" data-model-menu-pane={PANE} disabled={locked} onClick={() => openPane({ key: PANE, title: 'Lane' })}>
    <span>Lane</span><span>{props.lanes.caption(props.sessionId, current)}</span><IconChevronRightOutlineRegular aria-hidden="true" /></button>
}

/** One line of the pane. The one in use, or the first, has the keyboard when the pane opens. */
const Choice = ({ name, hint, on, role = 'menuitemradio', ...rest }) => <button type="button" role={role} aria-checked={role === 'menuitemradio' ? on : undefined} className="hui-pv-lane-choice" {...rest}>
  <span>{name}<small>{hint}</small></span>{role === 'menuitem' ? <IconChevronRightOutlineRegular aria-hidden="true" /> : on && <IconCheckOutlineRegular aria-hidden="true" />}</button>

export function LanePane({ locked, dismiss, reportFailure, ...props }) {
  const { directory, current, model: id } = useChoice(props), { source, lanes, sessionId } = props
  const [facts, setFacts] = useState(source.facts.get()), [one, setOne] = useState(false), [busy, setBusy] = useState(false)
  useEffect(() => { const stop = source.facts.watch(setFacts); source.facts.load(); lanes.load(sessionId); return stop }, [])
  const has = lanes.of(sessionId) ?? {}, { kind = 'chats', usual } = has, model = facts?.models?.find(one => one.id === id)
  if (model === undefined) return <p className="hui-pv-lane-note" role="status">{facts === undefined ? 'Reading…' : facts.error ?? 'No lane has this model now.'}</p>
  const now = wayOf(current, has), says = seller => `${seller.name} · ${speedText(seller, kind)} · ${costText(seller, kind)}`
  const take = async selection => {
    setBusy(true)
    const keeps = current.reasoningEffort !== undefined && (selection.efforts === undefined || selection.efforts.includes(current.reasoningEffort))
    // The lane it is in by name, but not in fact: another one stood in, or the table changed since. It chooses anew.
    const again = selection.provider === current.provider && selection.model === current.model
    const done = again ? await question('again', { session: sessionId }).then(() => ({ ok: true }), error => ({ ok: false, error })) : await directory.select({ provider: selection.provider, model: selection.model, ...keeps && { reasoningEffort: current.reasoningEffort } }).catch(error => ({ ok: false, error }))
    setBusy(false)
    if (done === undefined) return
    if (!done.ok) return reportFailure(done.error.message)
    lanes.load(sessionId)
    dismiss()
  }
  const off = locked || busy
  if (one) return <>{soloSellers(model, kind, facts.limits?.keeps).map((seller, at, all) => { const way = only(seller), is = one => current.provider === only(one).provider && current.model === only(one).model, on = is(seller)
    return <Choice key={seller.key} name={seller.name} hint={`${speedText(seller, kind)} · ${costText(seller, kind)}`} on={on} autoFocus={on || at === 0 && !all.some(is)} disabled={off} onClick={on ? dismiss : () => take({ ...way, efforts: seller.efforts ?? [] })} /> })}</>
  return <>
    {['fast', 'cheap'].map(way => { const seller = now === way && model.sellers.find(({ key }) => key === has.key) || picked(model, kind, way); return <Choice key={way} name={LABELS[way]} hint={seller ? says(seller) : 'No seller in use'} on={now === way} autoFocus={now === way} disabled={off} onClick={now === way ? dismiss : () => take(through(way, usual, id))} /> })}
    <hr />
    <Choice role="menuitem" name="One seller…" hint={now === undefined ? `Now ${lanes.caption(sessionId, current)}` : 'This session uses nobody else'} autoFocus={now === undefined} disabled={off} onClick={() => setOne(true)} />
  </>
}

const EVENT = 'plugin:hookah-harness/lane'
/** The line in the chat, as dsh builds its parts out of a session's events. On the level `turn` it stays to be seen while the turn's steps fold. */
export const laneLine = {
  kind: PANE, target: 'chat',
  match: event => event.type === EVENT && event.data ? { id: String(event.seq), role: 'start' } : null,
  start: (_, { event }) => ({ seq: event.seq, data: event.data }),
  update: ({ state }) => state,
  buildViewNode: ({ key, id, state, start }) => ({ key, id, kind: PANE, target: 'chat', anchorSeq: state.seq, location: start?.location ?? { kind: 'unresolved' }, groupTree: 'turn', visibility: 'visible', data: state.data }),
}
export function LaneLine({ node, sessionId, lanes }) {
  // The composer names the lane too, and hears of it here.
  useEffect(() => { lanes.load(sessionId) }, [])
  return <p className="hui-pv-lane-line">{lineText(node.data)}</p>
}
