// Spec 0031 row 5: the parts that ask, and the card that shows what was answered. A press is sent at once as a
// message; the chat is what remembers it, so an answered part looks the same after a reload.
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { IconCheckOutlineRegular, SegmentedControl, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { answerBlock, answerRows, askId, bare, fields, findAnswer, NONE, plain, waitingAnswer } from './parse.js'
import { Cell, Text } from './Text.jsx'

/** { sessionId, useChat, useProjection, send, streaming } of the reply a part stands in. */
export const Chat = createContext()

/** The rows that answer this part: from the chat, from the queue, or on their way; and the way to give them. */
function useAnswer() {
  const { sessionId, useChat, useProjection, send, streaming } = useContext(Chat)
  const ref = useRef(null), [at, setAt] = useState({}), [sent, setSent] = useState(), [failed, setFailed] = useState(false)
  useLayoutEffect(() => {
    const step = ref.current.closest('[data-chat-node-key]'), key = step?.dataset.chatNodeKey
    setAt({ key, id: askId(key, step ? [...step.querySelectorAll('[data-hui-ask]')].indexOf(ref.current) : -1) })
  }, [])
  const { key, id } = at
  const waiting = waitingAnswer(useProjection('inbox'), id)
  const found = useChat(useCallback(chat => findAnswer(chat, key, id), [key, id])) ?? waiting
  // Once the chat or the queue shows it they alone say whether it was given: it may be taken back out of the queue.
  useEffect(() => { if (found !== undefined) setSent(undefined) }, [found])
  const answer = found === undefined ? sent : answerRows(found, id)
  // While the reply is written its last line may still grow, and what is pressed cannot be taken back.
  const locked = streaming || answer !== undefined
  const give = rows => {
    if (locked) return
    setSent(rows)
    setFailed(false)
    ref.current.focus({ preventScroll: true }) // the pressed button goes away
    send(sessionId, answerBlock(id, rows)).catch(() => { setSent(undefined); setFailed(true) })
  }
  const attributes = { ref, tabIndex: -1, 'data-hui-ask': '', 'data-locked': locked ? '' : undefined }
  const says = <div role="status" className={failed ? 'hui-r-failed' : 'hui-r-said'}>{failed ? 'This could not be sent. Try again, or write it below.' : sent ? 'Sent' : ''}</div>
  return { attributes, answer, give, locked, says }
}

const letter = i => String.fromCharCode(65 + i % 26)

export function Choice({ part }) {
  const several = part.kind === 'choices', options = part.rows.filter(row => row[0])
  const { attributes, answer, give, locked, says } = useAnswer()
  const [picked, setPicked] = useState([]) // places
  const given = answer?.[0]?.slice(1)
  const on = i => given ? given.includes(bare(options[i][0])) : picked.includes(i)
  const press = i => {
    if (locked) return
    if (several) setPicked(picked.includes(i) ? picked.filter(p => p !== i) : [...picked, i].sort((a, b) => a - b))
    else give([[part.title, bare(options[i][0])]])
  }
  return <div {...attributes} className="hui-r-choice" data-several={several ? '' : undefined}>
    <div role="group" aria-label={plain(part.title) || 'Choices'}>{options.map(([name, ...about], i) => <button key={i} type="button" aria-pressed={on(i)} aria-disabled={locked || undefined} onClick={() => press(i)}>
      <span aria-hidden="true" className={several ? 'hui-r-box' : undefined}>{several ? <IconCheckOutlineRegular size={14} /> : letter(i)}</span>
      <span><span><Cell>{name}</Cell></span>{about.some(Boolean) && <small><Text>{about.filter(Boolean).join(' · ')}</Text></small>}</span>
      {!several && <IconCheckOutlineRegular size={16} aria-hidden="true" />}
    </button>)}</div>
    {several && !answer && <div className="hui-r-send"><button type="button" disabled={locked || picked.length === 0} onClick={() => give([[part.title, ...picked.map(i => bare(options[i][0]))]])}>Send</button></div>}
    {says}
  </div>
}

function Field({ field, id, value, onChange, disabled }) {
  const { type, options, min, max, step } = field, label = plain(field.label)
  if (type === 'switch') return <Switch checked={value} label={label} disabled={disabled} onChange={onChange} />
  if (type === 'pick' && options.length > 1 && options.length < 5 && options.join('').length <= 32) return <div className="hui-r-tabs"><SegmentedControl id={id} label={label} value={String(options.indexOf(value))} options={options.map((name, i) => ({ value: String(i), label: name }))} onChange={i => onChange(options[i])} disabled={disabled} /></div>
  if (type === 'pick') return <select id={id} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}>{options.map(name => <option key={name}>{name}</option>)}</select>
  if (type === 'number') return <span className="hui-r-range"><input id={id} type="range" aria-valuetext={field.write(value)} min={min} max={max} step={step} value={value} disabled={disabled} style={{ '--at': `${(value - min) / (max - min) * 100}%` }} onChange={event => onChange(Number(event.target.value))} /><output>{field.write(value)}</output></span>
  // Enter in a field would send the whole form, which cannot be taken back.
  return <input id={id} type={type} placeholder={field.hint} value={value} disabled={disabled} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} onChange={event => onChange(event.target.value)} />
}

export function Form({ part }) {
  const { fields: all, button } = fields(part.rows)
  const { attributes, answer, give, locked, says } = useAnswer()
  const id = useId(), [values, setValues] = useState({}) // by place
  const value = (field, i) => (answer?.[i]?.[1] !== undefined ? field.read(answer[i][1]) : values[i]) ?? field.first
  const submit = event => {
    event.preventDefault()
    give(all.map((field, i) => [field.label, field.write(value(field, i))]))
  }
  return <form {...attributes} className="hui-r-form" autoComplete="off" onSubmit={submit}>
    {all.map((field, i) => <div key={i}><label htmlFor={`${id}-${i}`}><Text>{field.label}</Text></label>
      <Field field={field} id={`${id}-${i}`} value={value(field, i)} disabled={locked} onChange={v => setValues({ ...values, [i]: v })} /></div>)}
    {!answer && <div className="hui-r-send"><button type="submit" disabled={locked}>{button}</button></div>}
    {says}
  </form>
}

/** One answer stands under its question; a form's stand beside their names. */
export const Answer = ({ part }) => <dl className={part.rows.length > 1 ? 'hui-r-facts' : 'hui-r-answer'}>{part.rows.map(([question, ...answer], i) =>
  <div key={i}>{question !== NONE && <dt><Text>{question}</Text></dt>}<dd data-none={answer.join('') === NONE ? '' : undefined}><Text>{answer.join(', ')}</Text></dd></div>)}</dl>
