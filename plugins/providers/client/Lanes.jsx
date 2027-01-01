// The tab Lanes: how a new session chooses its seller (0177 rows 7, 8; the owner's pick 4A).
import { useEffect, useRef, useState } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Failed, Field, Group, Row, Select } from '../../../kit/kit.jsx'
import { KINDS, count } from './count.js'
import { useRun } from './run.js'

const WAYS = [{ id: 'fast', label: 'Fast' }, { id: 'cheap', label: 'Cheap' }]
const HOURS = Array.from({ length: 24 }, (_, hour) => ({ id: String(hour), label: `${String(hour).padStart(2, '0')}:00` }))

/** A number that is saved when the field is left, or by Enter. */
function Amount({ label, value, unit, onSave }) {
  const [text, setText] = useState(String(value)), saved = useRef(value)
  saved.current = value
  useEffect(() => setText(String(value)), [value])
  const save = async () => { const next = Number(text.trim().replace(',', '.')); if (text.trim() === '' || Number.isNaN(next)) setText(String(value)); else if (next !== value) { await onSave(next); setText(String(saved.current)) } }
  return <span className="hui-pv-number"><Field label={label} inputMode="decimal" value={text} onChange={setText} onBlur={save} onKeyDown={event => { if (event.key === 'Enter') save() }} /><span className="hui-pv-unit">{unit}</span></span>
}

/** What a kind of work is like, as far as the last seven days say. */
const mixText = ({ own, cached }) => own ? `${Math.round(cached)} of 100 tokens are cached` : 'Too few calls in the last 7 days to say'

export function Lanes({ source, facts }) {
  const { limits: { fast, cheap, sessions, keeps, night, work }, prompts, mixes } = facts, [{ busy, error }, run] = useRun(), set = part => run('limits', () => source.send('limits', part))
  return <>
    {error && <Failed>{error}</Failed>}
    <Group title="The lanes" hint="Worked out for each model and each kind of work, so threads and small jobs can get different sellers.">
      <Row title="Fast" hint="The quickest seller that costs at most this part of the maker's own price"><Amount label="Fast, percent of the maker's price" value={fast} unit="%" onSave={fast => set({ fast })} /></Row>
      <Row title="Cheap" hint="The cheapest seller that is at most this much slower than the quickest"><Amount label="Cheap, times slower" value={cheap} unit="times" onSave={cheap => set({ cheap })} /></Row>
    </Group>
    <Group title="Limits">
      <Row title="Sessions at once on one plan" hint="A plan costs nothing more, so Cheap takes it first. Past this number the next seller is taken."><Amount label="Sessions at once on one plan" value={sessions} onSave={sessions => set({ sessions })} /></Row>
      <Row title="Only sellers that promise to keep no prompts" hint={`${keeps ? 'Leaves' : 'Would leave'} out ${prompts.out} of your ${count(prompts.of, 'seller')}`} about="Only sellers inside AI Exchange say this. Your own providers count as not promising it.">
        <Switch label="Only sellers that promise to keep no prompts" checked={keeps} disabled={busy !== undefined} onChange={keeps => { set({ keeps }) }} /></Row>
    </Group>
    <Group title="Which work takes which lane" hint="Any session or project can choose another one. Under a name: what its tokens were like in your last 7 days.">
      {KINDS.map(([kind, label]) => <Row key={kind} title={label} hint={mixText(mixes[kind])}><Select label={`Lane of ${label}`} value={work[kind]} options={WAYS} onChange={way => set({ work: { [kind]: way } })} /></Row>)}
      <Row title="Cheap at night" hint="Threads and reviews that start between these hours">
        {night.on && <span className="hui-pv-number"><Select label="From" value={String(night.from)} options={HOURS} onChange={hour => set({ night: { from: Number(hour) } })} />to<Select label="To" value={String(night.to)} options={HOURS} onChange={hour => set({ night: { to: Number(hour) } })} /></span>}
        <Switch label="Cheap at night" checked={night.on} disabled={busy !== undefined} onChange={on => { set({ night: { on } }) }} /></Row>
    </Group>
  </>
}
