// Spec 0163 row 8: the switch between the modes, in the sidebar's top row and as a column in the folded sidebar.
import { IconCodeOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { CODE, CODE_ORDER } from './modes.js'

const Code = { id: CODE, order: CODE_ORDER, label: () => 'Code', Icon: IconCodeOutlineRegular, waits: false }

/** Nothing while Code is the only one. `pick` gets the mode's id; `hint` draws dsh's tooltip around a button. */
export function ModeSwitch({ mode, modes, rail, pick, hint }) {
  if (modes.length === 0) return null
  return <div role="group" aria-label="Mode" data-hui-modes={rail ? 'rail' : 'row'}>
    {[Code, ...modes].sort((a, b) => a.order - b.order).map(({ id, label, Icon, waits }) => hint(id, label(),
      <button type="button" aria-pressed={mode === id} aria-label={waits ? `${label()}, waiting for you` : label()} onClick={() => { pick(id) }}>
        <Icon size={rail ? 16 : 15} />
        {waits && <i aria-hidden="true" />}
      </button>))}
  </div>
}
