// What the dialogs of this page share.
import { Button, Failed } from '../../../kit/kit.jsx'
import { useRun } from './run.js'

/** A button that keeps the keyboard while something runs: a press then does nothing. */
export const Act = ({ busy, onClick, ...rest }) => <Button aria-disabled={busy || undefined} onClick={busy ? undefined : onClick} {...rest} />

/** One thing sent at a time: [{ busy, error, done }, send], where send answers true once it is done. */
export function useSend(source) {
  const [state, run] = useRun()
  return [state, (path, body) => run(path, () => source.send(path, body))]
}

export const Footer = ({ state, idle, busy, disabled, onClose, onSubmit }) => <>
  {state.error && <Failed>{state.error}</Failed>}
  <Act busy={state.busy !== undefined} onClick={onClose}>Cancel</Act>
  <Act kind="main" busy={state.busy !== undefined} disabled={disabled} onClick={onSubmit}>{state.busy === undefined ? idle : busy}</Act>
</>
