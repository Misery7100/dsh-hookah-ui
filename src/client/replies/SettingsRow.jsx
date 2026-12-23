// Spec 0031 row 6: the setting 'Interactive replies', a row like dsh's own in Settings, General, Chat experience.
import { useRef, useState } from 'react'
import { IconChevronDownOutlineRegular, Menu } from '@deepseek-ai/dsh-client-ui-primitives/client'

const OPTIONS = [{ id: 'useful', label: 'When useful' }, { id: 'asked', label: 'When I ask' }, { id: 'off', label: 'Off' }]

export function SettingsRow({ useReplies, setReplies }) {
  const settings = useReplies(value => value)
  const [open, setOpen] = useState(false), [failed, setFailed] = useState(false), button = useRef(null)
  const { id: value, label } = OPTIONS.find(option => option.id === settings.value?.replies) ?? OPTIONS[0]
  const select = id => {
    button.current?.focus({ preventScroll: true })
    setOpen(false)
    setFailed(false)
    if (id !== value) setReplies(id).then(accepted => setFailed(!accepted), () => setFailed(true))
  }
  return <div className="hui-r-setting">
    <div>
      <div>Interactive replies</div>
      <div>Charts, tables and forms inside a reply</div>
      {failed && <div role="alert">This could not be saved. Try again.</div>}
    </div>
    <Menu open={open} onClose={() => setOpen(false)} items={OPTIONS} selectedId={value} onSelect={select} align="end" portal
      anchor={<button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Interactive replies: ${label}`} disabled={settings.status !== 'ready' || !settings.writable} onClick={() => setOpen(!open)}>
        {label}<IconChevronDownOutlineRegular aria-hidden="true" />
      </button>} />
  </div>
}
