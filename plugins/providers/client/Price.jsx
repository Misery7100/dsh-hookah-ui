// The dialog that changes a price (0158 row 6), opened from the page of a model (0178).
import { useId, useState } from 'react'
import { Dialog, Field, Row } from '../../../kit/kit.jsx'
import { Footer, useSend } from './form.jsx'
import { from, hoursLine, priceLine } from './say.js'

const text = n => n === undefined ? '' : String(n)
/** An empty field goes as null, for the server half to say what is missing. */
const number = value => value.trim() === '' ? null : Number(value.replace(',', '.'))

/** The price and the hours of a model at one provider: the list's, or the owner's own. */
export function PriceDialog({ provider, model, source, onClose }) {
  const { price, list } = model, start = price ?? list
  const [own, setOwn] = useState(price?.source.kind === 'own' || list === undefined), [state, send] = useSend(source), name = useId()
  const [form, setForm] = useState({ miss: text(start?.miss), hit: text(start?.hit), output: text(start?.output), hours: price?.hoursFrom ? '' : price?.hours ?? '', peakFactor: text(price?.hoursFrom ? 1 : price?.peakFactor ?? 1) })
  const field = (key, label, rest) => <Field label={label} value={form[key]} onChange={value => setForm({ ...form, [key]: value })} {...rest} />
  const save = async () => {
    const numbers = own && { miss: number(form.miss), hit: number(form.hit), output: number(form.output) }
    if (await send('price', { provider: provider.id, model: model.id, ...numbers, hours: form.hours, peakFactor: number(form.peakFactor) })) onClose()
  }
  // An own price takes the hours along where they can be seen and changed; back at the list they are its own again.
  const choose = value => {
    setOwn(value)
    if (list?.hoursFrom && (!value || price?.hoursFrom) && form.hours === (value ? '' : list.hours)) setForm({ ...form, hours: value ? list.hours : '', peakFactor: text(value ? list.peakFactor : 1) })
  }
  const radio = (value, title, hint) => <label className="hui-pv-radio">
    <input type="radio" name={name} checked={own === value} onChange={() => choose(value)} />
    <span>{title}<span className="hui-kit-hint">{hint}</span></span></label>
  return <Dialog title={`Price of ${model.name} at ${provider.name}`} close="Close" onClose={onClose} footer={<Footer state={state} idle="Save" busy="Saving…" onClose={onClose} onSubmit={save} />}>
    <div role="radiogroup" aria-label="Which price counts">
      {list === undefined ? radio(false, 'No price', 'No list has this model, so what it spends is not counted') : radio(false, 'List price, kept up to date', `${from(list)}: ${priceLine(list)}`)}
      {radio(true, 'My own price', 'Stays as you typed it')}
    </div>
    {own && <div className="hui-pv-three">{[['miss', 'Input'], ['hit', 'Cached'], ['output', 'Output']].map(([key, label]) =>
      <div key={key}><span aria-hidden="true">{label}</span>{field(key, `${label}, dollars per million tokens`, { inputMode: 'decimal' })}</div>)}</div>}
    <div className="hui-pv-hours">
      <span aria-hidden="true">Cheaper or dearer hours, in UTC</span>
      {field('hours', 'Cheaper or dearer hours, in UTC', { placeholder: !own && list?.hours ? 'Kept up to date' : 'None' })}
      <p className="hui-kit-hint">{!own && list?.hours ? `Left empty: ${hoursLine(list)}${list.except ? ', and not on Chinese public holidays' : ''}.` : `For example Mon-Fri 01:00-04:00, 06:00-10:00${list?.except ? '. Typed hours count on holidays too' : ''}`}</p>
    </div>
    {form.hours.trim() !== '' && <Row title="Price in those hours, times">{field('peakFactor', 'Price in those hours, times', { inputMode: 'decimal', className: 'hui-pv-short' })}</Row>}
    <p className="hui-kit-hint">{price === undefined ? 'The first price of a model counts for its earlier calls too.' : 'A new price counts from the next call. Earlier spend stays as it was.'}</p>
  </Dialog>
}
