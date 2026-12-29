// Settings › Hookah Harness › Projects: the values that every project follows, unless it has its own (0165 row 8).
import { useEffect, useState } from 'react'
import { Failed, Group } from '../../../kit/kit.jsx'
import { getJson, post, useChoices } from './api.js'
import { useForm } from './form.js'
import { Ladder, ModelValue, PresetValue, PullRequests, Reviewer, RolloverAt, Spending, ThreadLimits, Tools, ToolsValue, othersOf } from './values.jsx'
import { fill } from './words.js'

function Shared({ data, t }) {
  const [tools, setTools] = useState(false), choices = useChoices(), { state, settle, ...form } = useForm({ shared: data.defaults }, change => post('/hookah/projects/defaults', change))
  const v = { ...form, ...choices, forge: data.forge === true, subagentModels: data.subagentModels, others: othersOf(data.projects, choices, t), t }
  // Closing dsh's settings leaves a field without a word: what is typed goes then.
  useEffect(() => () => { settle() }, [])
  return <div>
    <div className="hui-pj-allhead"><p className="hui-kit-hint">{t('defaultsHint')}</p>
      {state.error !== undefined ? <Failed>{fill(t('saveFailed'), { reason: state.error })}</Failed> : state.warning !== undefined ? <Failed>{fill(t('savedWithWarning'), { warning: state.warning })}</Failed>
        : <span className="hui-kit-hint" role="status">{state.saving ? t('saving') : state.done ? t('saved') : ''}</span>}</div>
    {tools ? <Tools v={v} onBack={() => setTools(false)} /> : <>
      <Group title={t('coordinator')}>
        <ModelValue v={v} of="coordinatorModel" group={t('coordinator')} title={t('model')} /><PresetValue v={v} of="coordinatorPreset" group={t('coordinator')} title={t('preset')} />
        <RolloverAt v={v} /><ToolsValue v={v} onOpen={() => setTools(true)} />
      </Group>
      <Group title={t('threadList')}><ModelValue v={v} of="threadModel" group={t('threadList')} title={t('model')} /><PresetValue v={v} of="preset" group={t('threadList')} title={t('preset')} /><ThreadLimits v={v} /></Group>
      <Ladder v={v} />
      <Group title={t('reviewTitle')}><Reviewer v={v} /></Group>
      <Group title={t('acceptTitle')}><PullRequests v={v} /></Group>
      <Spending v={v} />
      {/* Providers has them (0158 row 7). */}
      <Group title={t('pricesTitle')} hint={t('pricesHint')} />
    </>}
  </div>
}

export function Defaults({ t }) {
  const [data, setData] = useState(undefined)
  useEffect(() => { getJson('/hookah/projects/state').then(setData, error => setData({ error: String(error?.message ?? error) })) }, [])
  if (data?.error !== undefined) return <Failed>{fill(t('loadFailed'), { reason: data.error })}</Failed>
  return data === undefined ? <p className="hui-kit-hint">{t('loading')}</p> : <Shared data={data} t={t} />
}
