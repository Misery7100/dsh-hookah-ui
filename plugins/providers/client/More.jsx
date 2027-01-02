import { useState } from 'react'
import { IconEllipsisOutlineRegular, Menu } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button } from '../../../kit/kit.jsx'

/** What is done rarely, behind three dots: `items` are `{ id, label, hint?, danger?, run }` or 'line'; what is false is left out. */
export function More({ label, items }) {
  const [open, setOpen] = useState(false), shown = items.filter(Boolean)
  // A line stands between two groups, never at an end.
  const rows = shown.filter((one, i) => one !== 'line' || (i > 0 && i < shown.length - 1 && shown[i - 1] !== 'line'))
  if (rows.length === 0) return null
  return <Menu portal autoFocus align="end" open={open} onClose={() => setOpen(false)} listClassName="hui-kit-menu hui-pv-more"
    onSelect={id => { setOpen(false); rows.find(one => one.id === id).run() }}
    items={rows.map((one, i) => one === 'line' ? { type: 'separator', id: `line-${i}` } : { id: one.id, danger: one.danger, label: <span>{one.label}{one.hint && <small>{one.hint}</small>}</span> })}
    anchor={<Button kind="quiet" className="hui-pv-dots" icon={<IconEllipsisOutlineRegular size={16} />} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} />} />
}
