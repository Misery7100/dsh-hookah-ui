// What our plugins' pages share, built into each plugin's own browser file (spec 0051 row 2). dsh's controls come first:
// this gives them our sizes and adds the rows of a settings page. A plugin that uses it puts kit.css on the page.
import { useEffect, useState } from 'react'
import { Button as DshButton, IconChevronDownOutlineRegular, IconInfoOutlineRegular, Input, Menu, Modal, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client'

/** One class list; what is not a text is left out. */
export const classes = (...names) => names.filter(name => typeof name === 'string' && name).join(' ')

/** dsh's button. `kind`: main (filled), line (default) or quiet; `danger` turns it red; `bare` hides its label on a phone. */
export function Button({ kind = 'line', danger = false, bare = false, icon, children, className, ...rest }) {
  return <DshButton variant={kind === 'main' ? 'primary' : kind === 'quiet' ? 'ghost' : 'outline'} size="sm" icon={icon}
    className={classes('hui-kit-button', kind === 'line' && 'hui-kit-line', kind === 'quiet' && !danger && 'hui-kit-quiet', danger && (kind === 'main' ? 'hui-kit-danger-main' : 'hui-kit-danger'), bare && 'hui-kit-bare', className)} {...rest}>
    {bare ? <span className="hui-kit-label">{children}</span> : children}
  </DshButton>
}

/** dsh's dialog. A field with data-modal-autofocus gets the keyboard. */
export const Dialog = ({ title, close, onClose, footer, children }) =>
  <Modal open title={title} closeLabel={close} onClose={onClose} footer={<div className="hui-kit-foot">{footer}</div>} className="hui-kit-dialog" contentClassName="hui-kit-dialog-body">{children}</Modal>

/** A group of settings with an optional title, what stands at the end of its line, and a line about it. */
export const Group = ({ title, end, hint, children }) => <section className="hui-kit-group">
  {end ? <div className="hui-kit-group-head"><h3 className="hui-kit-group-title">{title}</h3>{end}</div> : title && <h3 className="hui-kit-group-title">{title}</h3>}
  {hint && <p className="hui-kit-hint">{hint}</p>}
  {children}
</section>

/** A longer text behind an info icon, shown on hover, focus or a tap; `of` is what it is about. */
export const About = ({ of, children }) => <Tooltip label={children} side="top" maxWidth={320} portal openOnClick>
  <button type="button" className="hui-kit-about" aria-label={`About: ${of}`}><IconInfoOutlineRegular aria-hidden="true" /></button></Tooltip>

/** One setting: title and hint left, its control right; `tall` puts the control below them. `about` is a longer text behind an info icon. */
export const Row = ({ title, hint, about, tall = false, children }) => <div className="hui-kit-row" data-tall={tall ? '' : undefined}>
  {title && <div className="hui-kit-text"><div className="hui-kit-title">{title}{about && <About of={title}>{about}</About>}</div>{hint && <p className="hui-kit-hint">{hint}</p>}</div>}
  {children}
</div>

/**
 * A choice out of `options` ({ id, label, short, title }, dsh's headings, separators and submenus among them): dsh's menu
 * under a button that shows the chosen one. `also` are other chosen ids, `said` and `face` what the button says and shows.
 * `search` ({ label, emptyMessage }) puts a field over the rows, which looks in their labels and titles; `menu` goes to dsh's menu.
 */
export function Select({ label, value, options, onChange, disabled = false, also, said, face, search, menu }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState('')
  const found = search === undefined ? options : options.filter(({ label: name, title = '' }) => `${name}\n${title}`.toLowerCase().includes(query.trim().toLowerCase()))
  const rows = options.filter(option => option.type === undefined), at = rows.findIndex(option => option.id === value), current = rows[at]
  // dsh's menu starts on its first row and Tab picks the row it is on, so start on the chosen one.
  useEffect(() => { if (open) setQuery(''); if (open && at > 0 && !search) document.querySelectorAll('.hui-kit-menu [role^="menuitem"]')[at]?.focus() }, [open])
  return <Menu portal autoFocus align="end" className="hui-kit-choice" open={open} onClose={() => setOpen(false)} {...also ? { selectedIds: [value, ...also] } : { selectedId: value }} listClassName="hui-kit-menu"
    items={found.map(({ short: _short, title: _title, ...item }) => item)}
    onSelect={id => { setOpen(false); if (id !== value) onChange(id) }}
    search={search && { ...search, value: query, onChange: setQuery, skipAutoFocusOnTouch: true }} {...menu}
    anchor={<button type="button" className="hui-kit-select" disabled={disabled} aria-haspopup="menu" aria-expanded={open}
      aria-label={`${label}: ${said ?? current?.label ?? ''}`} title={current?.title ?? (current?.short && current.label)} onClick={() => setOpen(!open)}>
      <span>{face ?? current?.short ?? current?.label}</span><IconChevronDownOutlineRegular size={14} aria-hidden="true" />
    </button>} />
}

export const Field = ({ label, onChange, className, ...rest }) =>
  <Input className={classes('hui-kit-input', className)} aria-label={label} onChange={event => onChange(event.target.value)} {...rest} />

/** A text of several lines; `code` is for commands and globs. */
export const Area = ({ label, onChange, code = false, rows, ...rest }) =>
  <textarea className="hui-kit-field" data-code={code ? '' : undefined} rows={rows} style={{ '--rows': rows }} aria-label={label} onChange={event => onChange(event.target.value)}
    {...code && { spellCheck: false, autoCorrect: 'off', autoCapitalize: 'off' }} {...rest} />

/** What went wrong, read out at once. */
export const Failed = ({ children }) => <p className="hui-kit-failed" role="alert">{children}</p>

/** Put a stylesheet on the page; returns what takes it away. */
export function wear(name, css) {
  const style = document.createElement('style')
  style.dataset.plugin = name
  style.textContent = css
  document.head.appendChild(style)
  return () => style.remove()
}
