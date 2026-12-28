// The page Hookah Harness in dsh's settings (spec 0051 row 3): our plugins with their switches, and a page for each,
// which the plugin itself fills through the slot hookah.settings.module.
import { useEffect, useId, useRef, useState } from 'react'
import { IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconWarningOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { askedPage } from '../../../kit/page.js'

const MODULE = 'hookah.settings.module'

/** What there is to say about a plugin's switch; nothing while it is on. */
const said = (plugin, state) => state?.failed ? 'This could not be changed. Try again, or use the Plugins page.'
  : state?.restart ? 'dsh does not take this up while it runs. Restart dsh to finish.'
    : state?.on === false ? plugin.off : undefined

/** A plugin's title with its switch, and below them what the switch has done; `children` draws the title. */
function Plugin({ as: Tag, className, plugin, state, set, children }) {
  const id = useId(), text = said(plugin, state)
  return <Tag className={className} data-off={state?.on === false ? '' : undefined}>
    <div className="hui-core-line">
      {children}
      {/* Not disabled while dsh works on it: that would take the keyboard away from it. A second press does nothing. */}
      {state && <Switch checked={state.on} label={plugin.title} describedBy={text && id} onChange={on => { set(plugin.id, on) }} />}
    </div>
    {/* Always there, so that a screen reader hears its text come. */}
    <div role="status" id={id}>{text && <p className="hui-core-note"><IconWarningOutlineRegular aria-hidden="true" /><span>{text}</span></p>}</div>
  </Tag>
}

/** The settings of the sidebar's modes (0163 row 13), while the look, which has the switch, and Projects are on. */
function Modes({ form, set }) {
  const id = useId(), [state, setState] = useState({})
  if (form?.status !== 'ready') return null
  const change = async (on) => {
    setState({ saving: true })
    setState({ failed: !await Promise.resolve(set('projectSessions', on)).then(done => done !== false, () => false) })
  }
  return <section className="hui-core-group" aria-labelledby={id}>
    <h3 className="hui-core-title" id={id}>Modes</h3>
    <p className="hui-core-about">What the switch above the sidebar shows.</p>
    <div className="hui-core-item hui-core-line">
      <div className="hui-core-text"><span>Show project sessions in Code</span><span className="hui-core-about">Coordinators and threads also stand in their workspaces, as plain rows.</span>
        {state.failed && <span className="hui-core-about" role="alert">This could not be saved. Try again.</span>}</div>
      <Switch checked={form.value?.projectSessions === true} label="Show project sessions in Code" disabled={state.saving || !form.writable} onChange={change} />
    </div>
  </section>
}

export function Settings({ plugins, usePlugins, useModes, set, setMode, renderSlot }) {
  const states = usePlugins(value => value), modes = useModes(form => form)
  const [open, setOpen] = useState(askedPage), back = useRef(null), rows = useRef({}), left = useRef(undefined)
  // The keyboard goes where the reader went: to the way back, and from there to the row they came from.
  useEffect(() => {
    if (open !== undefined) back.current?.focus({ preventScroll: true })
    else if (left.current !== undefined) rows.current[left.current]?.focus({ preventScroll: true })
    left.current = open
  }, [open])
  const plugin = plugins.find(({ id }) => id === open)
  if (plugin === undefined) {
    return <div className="hui-core">
      <h2 className="hui-core-page">Hookah Harness</h2>
      <ul className="hui-core-list">{plugins.map(plugin => <Plugin key={plugin.id} as="li" className="hui-core-item" plugin={plugin} state={states[plugin.id]} set={set}>
        <svg className="hui-core-icon" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: plugin.icon }} />
        <button type="button" className="hui-core-open" ref={node => { rows.current[plugin.id] = node }} onClick={() => setOpen(plugin.id)}>
          <span className="hui-core-text"><span className="hui-core-title">{plugin.title}</span><span className="hui-core-about">{plugin.about}</span></span>
          <IconChevronRightOutlineRegular aria-hidden="true" />
        </button>
      </Plugin>)}</ul>
      {['hookah-ui', 'hookah-projects'].every(id => states[id]?.on) && <Modes form={modes} set={setMode} />}
    </div>
  }
  const state = states[plugin.id]
  return <div className="hui-core">
    <button type="button" className="hui-core-back" ref={back} onClick={() => setOpen(undefined)}><IconChevronLeftOutlineRegular aria-hidden="true" />Hookah Harness</button>
    <Plugin as="header" className="hui-core-head" plugin={plugin} state={state} set={set}>
      <div className="hui-core-text"><h2 className="hui-core-title">{plugin.title}</h2><p className="hui-core-about">{plugin.about}</p></div>
    </Plugin>
    {state?.on !== false && renderSlot(MODULE, {}, { only: plugin.id })}
  </div>
}
