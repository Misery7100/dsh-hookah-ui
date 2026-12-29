// The look's part of its settings page (spec 0051 rows 3 and 17).
import { useState } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { SettingsRow } from './replies/SettingsRow.jsx'
import { RESTYLED, switched } from './restyle.js'

function Choice({ title, about, on, disabled, set }) {
  const [failed, setFailed] = useState(false)
  const change = async (next) => { setFailed(false); setFailed(!await set(next).catch(() => false)) }
  return <div className="hui-r-setting">
    <div>
      <div>{title}</div>
      <div>{about}</div>
      {failed && <div role="alert">This could not be saved. Try again.</div>}
    </div>
    <Switch checked={on} label={title} disabled={disabled} onChange={change} />
  </div>
}

export function Settings({ useSettings, set }) {
  const { value, status, writable } = useSettings(form => form), stock = value?.stockLook ?? []
  // They share one list, and the form has the new one only after the host's answer.
  const [saving, setSaving] = useState(false)
  const save = async (next) => { setSaving(true); try { return await set('stockLook', next) } finally { setSaving(false) } }
  return <>
    <SettingsRow useReplies={useSettings} setReplies={next => set('replies', next)} />
    <h3 className="hui-r-group">Session panel</h3>
    <Choice title="Environment" about="Folder, branch and local changes, which the line under the input field shows too" on={value?.environment === true}
      disabled={status !== 'ready' || !writable} set={on => set('environment', on)} />
    <h3 className="hui-r-group">Restyle other plugins</h3>
    {RESTYLED.map(plugin => <Choice key={plugin.id} {...plugin} on={!stock.includes(plugin.id)} disabled={saving || status !== 'ready' || !writable}
      set={on => save(switched(stock, plugin.id, on))} />)}
  </>
}
