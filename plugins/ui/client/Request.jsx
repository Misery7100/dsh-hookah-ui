import { useLayoutEffect, useRef, useState } from 'react'
import {
  IconBranchOutlineRegular, IconCheckCircleOutlineRegular, IconClockOutlineRegular, IconCloseOutlineRegular, IconCopyOutlineRegular,
  IconEllipsisOutlineRegular, IconFilesDiffOutlineRegular, IconRightUpOutlineRegular, Menu,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { approved, approvedOnes, carryOut, choices, heard, notes, verdict } from './requests.js'

const icons = () => ({ changes: IconFilesDiffOutlineRegular, open: IconRightUpOutlineRegular, copy: IconCopyOutlineRegular, ready: IconCheckCircleOutlineRegular, merge: IconBranchOutlineRegular, auto: IconClockOutlineRegular, wait: IconClockOutlineRegular, remove: IconCloseOutlineRegular })
const HOST = new Set(['ready', 'wait', 'merge', 'auto'])
const card = node => node?.closest('[data-forge-change]')

/** The card's menu in place of dsh's, which has no room for Merge. */
function RequestMenu({ request, actions, say }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), button = useRef(null), head = useRef(undefined)
  const { url, snapshot, forge } = request, all = icons()
  const number = request.ref?.number ?? /\/(\d+)\/?(?:[?#].*)?$/s.exec(url)?.[1], name = number === undefined ? snapshot?.title ?? url : say('number', { number })
  // Before the first read there is no commit yet; the one that comes then stays while the menu is open.
  if (open) head.current ??= snapshot?.headSha
  useLayoutEffect(() => {
    const row = card(button.current)
    row?.toggleAttribute('data-hui-pr-open', open)
    return () => { row?.removeAttribute('data-hui-pr-open') }
  }, [open])
  const word = id => id === 'viewOn' && !forge?.label ? say('view') : say(id, { forge: forge?.label })
  const told = notes(request).map(([key, values]) => say(key, values?.method ? { method: say(`mergeMethod.${values.method}`) } : values)).join(' · ')
  const items = choices(request).flatMap((group, at) => [...at > 0 ? [{ type: 'separator', id: `line-${at}` }] : [], ...group.flatMap(({ id, text, disabled = false, danger, ways }) => {
    const Icon = all[id], base = snapshot?.baseBranch
    return [...told && (id === 'wait' || id === 'merge') ? [{ type: 'label', id: 'told', text: told }] : [], { id, label: word(text), icon: <Icon size={14} />, danger, disabled: disabled || busy && HOST.has(id),
      submenu: ways && !busy ? [{ type: 'label', id: `${id}-title`, text: say(id === 'merge' ? 'mergeTitle' : 'autoMergeTitle', { name, base }) }, ...ways.map(way => ({ id: `${id}:${way}`, label: <span data-hui-pr-way=""><span>{say(`mergeMethod.${way}`)}</span><span>{say(`mergeNote.${way}`, { base })}</span></span> }))] : undefined }]
  })])
  const select = (chosen) => {
    setOpen(false)
    // dsh's own press: it also closes the panel where that lies over the chat.
    if (chosen === 'changes') { card(button.current)?.querySelector('[data-forge-opens="changes"]')?.click(); return }
    const done = carryOut(chosen, request, actions, head.current)
    if (done === undefined) return
    // One request at a time: dsh says how it went.
    setBusy(true); void done.finally(() => { setBusy(false) })
  }
  return <span data-hui-pr-menu="">
    <Menu portal align="end" open={open} onClose={() => { setOpen(false) }} items={items} onSelect={select}
      anchor={<button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={say('actions', { name })} onClick={() => { head.current = undefined; setOpen(!open) }}>
        <IconEllipsisOutlineRegular size={16} />
      </button>} />
  </span>
}

const NONE = []
/** Marks the approved requests of a session in the sidebar, for styles/cards.css: its row's icon, or the lines of its hover card. */
export function Approved({ sessionId, useSessions, useStates }) {
  const linked = useSessions(({ byId }) => byId[sessionId]?.projectionValues?.forgeChangeRequests ?? NONE), states = useStates(all => all)
  const own = useRef(null), ones = approvedOnes(linked, states).join()
  useLayoutEffect(() => {
    const row = own.current.closest('[data-hui-row="session"]'), marked = row ? [row] : [...own.current.closest('[data-hui-hover]')?.querySelectorAll('[data-forge-session-hover-change]') ?? []]
    marked.forEach((node, i) => node.toggleAttribute('data-hui-approved', ones.split(',')[i] === 'true'))
  }, [ones])
  return <i ref={own} hidden />
}

/** What our rows have beside dsh's title and number: changed lines, checks and the menu. */
export function RequestFacts({ url, usePanel, useLocale, say, ...actions }) {
  const request = usePanel(({ state }) => state?.changeRequests.find(one => one.url === url)), locale = useLocale(value => value)
  // dsh says below that the last read failed: what was read before may no longer be so.
  const snapshot = request?.update && 'failure' in request.update ? null : request?.snapshot ?? null
  const own = useRef(null), known = request !== undefined, ready = approved(snapshot)
  // The rest of the card is dsh's: styles/panels.css reads there that this line and this menu stand in it.
  useLayoutEffect(() => {
    const row = card(own.current), marks = ['data-hui-pr', 'data-hui-approved']
    marks.forEach((name, i) => row?.toggleAttribute(name, [known, ready][i]))
    return () => { for (const name of marks) row?.removeAttribute(name) }
  }, [known, ready])
  if (!known) return null
  const end = verdict(snapshot)
  return <span data-hui-pr-facts="" ref={own}>
    {snapshot && <>
      <span data-hui-added="">{`+${snapshot.additions.toLocaleString(locale)}`}</span>
      <span data-hui-deleted="">{`−${snapshot.deletions.toLocaleString(locale)}`}</span>
    </>}
    <span data-hui-heard="">{heard(snapshot).map(([key, values]) => say(key, values)).join(' · ')}</span>
    {end && <span data-hui-verdict={end.tone} aria-hidden="true"><i /><span>{end.count ?? (end.flag && say(`flag.${end.flag}`))}</span></span>}
    <RequestMenu request={request} actions={actions} say={say} />
  </span>
}
