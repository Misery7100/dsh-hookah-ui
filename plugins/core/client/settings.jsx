// The page Hookah Harness in dsh's settings (spec 0051 row 3): our plugins with their switches, and a page for each,
// which the plugin itself fills through the slot hookah.settings.module.
import { useEffect, useId, useRef, useState } from 'react'
import { IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconWarningOutlineRegular, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Button, Field, Select } from '../../../kit/kit.jsx'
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

/** The folder of new chats: a path, which the host makes before it is saved. */
function ChatFolder({ folder, broken, set, off, idle }) {
  const [text, setText] = useState(undefined), [state, setState] = useState({})
  const save = async (event) => {
    event.preventDefault()
    setState({ saving: true })
    try {
      const answer = await fetch(new URL('hookah/ui/chat-folder', document.baseURI), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ folder: text }) })
      const said = await answer.json().catch(() => ({}))
      if (!answer.ok || !Array.isArray(said.folders)) throw new Error(said.error ?? 'The folder could not be made.')
      if (await set('chatFolders', said.folders) === false) throw new Error('This could not be saved. Try again.')
      setText(undefined)
      setState({})
    } catch (error) { setState({ error: error.message }) }
  }
  return <form className="hui-core-item hui-core-line" data-idle={idle ? '' : undefined} onSubmit={save}>
    <div className="hui-core-text"><span>Folder for chats</span><span className="hui-core-about">New chats start here. Older ones stay where they are.</span>
      {text === undefined ? <span className="hui-core-about hui-core-path">{folder}</span>
        : <Field label="Folder for chats" value={text} onChange={setText} autoFocus spellCheck={false} disabled={state.saving}
          onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setText(undefined); setState({}) } }} />}
      {(state.error ?? broken) && <span className="hui-core-about" role="alert">{state.error ?? `Chat is not in the switch: ${broken}`}</span>}</div>
    {text === undefined ? <Button disabled={off || idle} onClick={() => { setText(folder) }}>Change…</Button>
      : <Button type="submit" disabled={state.saving || text.trim() === ''}>Save</Button>}
  </form>
}

/** The settings of the sidebar's modes (0163 row 13), while the look is on, which has the switch. */
function Modes({ form, set, projects, setProjects }) {
  const id = useId(), [state, setState] = useState({})
  if (form?.status !== 'ready') return null
  const told = globalThis.__HOOKAH_UI_MODES__, value = form.value ?? {}, chat = value.chat !== false, folder = value.chatFolders?.[0] ?? told?.folders?.[0]
  const broken = folder === told?.folders?.[0] ? told?.broken : undefined
  // Without another mode Code is there whatever was chosen, so one always is.
  const others = (chat && !broken) || projects, code = value.code !== false || !others
  // A mode that is off is none to open at.
  const opens = [{ id: 'last', label: 'Last used' }, chat && { id: 'chat', label: 'Chat' }, code && { id: 'code', label: 'Code' }, projects && { id: 'projects', label: 'Projects' }].filter(Boolean)
  const save = field => async (next) => {
    setState({ saving: true })
    setState(await Promise.resolve(set(field, next)).then(done => done !== false, () => false) ? {} : { failed: field })
  }
  const off = state.saving || !form.writable, lost = field => state.failed === field && <span className="hui-core-about" role="alert">This could not be saved. Try again.</span>
  // `idle` belongs to a mode that is off: it keeps what was chosen for when the mode is back.
  const row = (field, title, about, checked, { idle = false, only = false, change = save(field) } = {}) => <div className="hui-core-item hui-core-line" data-idle={idle ? '' : undefined}>
    <div className="hui-core-text"><span>{title}</span><span className="hui-core-about">{about}</span>{lost(field)}</div>
    <Switch checked={checked} label={title} disabled={off || idle || only} onChange={change} />
  </div>
  return <section className="hui-kit hui-core-group" aria-labelledby={id}>
    <h3 className="hui-core-title" id={id}>Modes</h3>
    <p className="hui-core-about">What the switch above the sidebar shows. One mode always stays on, and alone it needs no switch.</p>
    {row('chat', 'Chat', 'Conversations without a repository, in a folder of their own.', chat, { only: chat && !code && !projects })}
    {row('code', 'Code', 'Sessions in your workspaces. Hidden, they are kept, and the search still finds them.', code, { only: code && !others })}
    {row('mode-projects', 'Projects', 'Coordinators and their threads. This is the switch of the plugin above: off, no thread starts.', projects, { only: projects && !code && !(chat && !broken), change: setProjects })}
    {row('chatTools', 'Files and commands in chats', 'New chats can read and change files and run commands. Without it they talk and search the web.', value.chatTools === true, { idle: !chat })}
    {row('projectSessions', 'Show project sessions in Code', 'Coordinators and threads also stand in their workspaces, as plain rows.', value.projectSessions === true, { idle: !code || !projects })}
    {told?.folders && <ChatFolder folder={folder} broken={chat ? broken : undefined} set={set} off={off} idle={!chat} />}
    <div className="hui-core-item hui-core-line">
      <div className="hui-core-text"><span>Open at</span><span className="hui-core-about">The mode a new window starts in.</span>{lost('openAt')}</div>
      <Select label="Open at" value={opens.some(({ id }) => id === value.openAt) ? value.openAt : 'last'} disabled={off} onChange={save('openAt')} options={opens} />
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
      {states['hookah-ui']?.on && <Modes form={modes} set={setMode} projects={states['hookah-projects']?.on === true} setProjects={on => { set('hookah-projects', on) }} />}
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
