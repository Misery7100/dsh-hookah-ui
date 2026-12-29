// The look's part of its settings page (spec 0051 rows 3 and 17).
import { Fragment, useState } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { SettingsRow } from './replies/SettingsRow.jsx'
import { RESTYLED, switched } from './restyle.js'
import { placeOf } from './dock.js'
import { CODE, CODE_ORDER } from './modes.js'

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

/** Spec 0166 row 10: a switch for each place of the dock, the same the field's "+" card has there. */
function Dock({ useDock, setDock, modes }) {
  const away = useDock(places => places).split(' ')
  const rows = [...modes(), { id: CODE, order: CODE_ORDER, label: () => 'Code' }].sort((a, b) => a.order - b.order)
  return <>
    <h3 className="hui-r-group">Dock</h3>
    <div className="hui-r-dock" role="group" aria-label="Dock">
      <div>The row under the input field, in this browser</div><span>Start screen</span><span>Session</span>
      {rows.map(({ id, label }) => <Fragment key={id}>
        <div>{label()}</div>
        {[true, false].map(start => <Switch key={start} checked={!away.includes(placeOf(id, start))} label={`${label()}, ${start ? 'start screen' : 'session'}`}
          onChange={on => { setDock(placeOf(id, start), !on) }} />)}
      </Fragment>)}
    </div>
  </>
}

export function Settings({ useSettings, set, ...dock }) {
  const { value, status, writable } = useSettings(form => form), stock = value?.stockLook ?? []
  // They share one list, and the form has the new one only after the host's answer.
  const [saving, setSaving] = useState(false)
  const save = async (next) => { setSaving(true); try { return await set('stockLook', next) } finally { setSaving(false) } }
  return <>
    <SettingsRow useReplies={useSettings} setReplies={next => set('replies', next)} />
    <Dock {...dock} />
    <h3 className="hui-r-group">Session panel</h3>
    <Choice title="Environment" about="Folder, branch and local changes, which the line under the input field shows too" on={value?.environment === true}
      disabled={status !== 'ready' || !writable} set={on => set('environment', on)} />
    <h3 className="hui-r-group">Restyle other plugins</h3>
    {RESTYLED.map(plugin => <Choice key={plugin.id} {...plugin} on={!stock.includes(plugin.id)} disabled={saving || status !== 'ready' || !writable}
      set={on => save(switched(stock, plugin.id, on))} />)}
  </>
}
