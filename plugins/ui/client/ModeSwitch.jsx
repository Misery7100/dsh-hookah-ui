// Spec 0163 row 8: the switch between the modes, in the sidebar's top row and as a column in the folded sidebar.
import { IconCodeOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { CODE, CODE_ORDER } from './modes.js'

const Code = { id: CODE, order: CODE_ORDER, label: () => 'Code', Icon: IconCodeOutlineRegular }

const SAID = { asks: 'waiting for you', news: 'unread' }

/** Nothing while there is only one mode; `code` is false while the reader has hidden Code, `codeSign` what its sessions have for the reader. The mode that is open has no dot beside its own list, which says it. `pick` gets the mode's id; `hint` draws dsh's tooltip around a button. */
export function ModeSwitch({ mode, modes, code = true, codeSign, rail, pick, hint }) {
  const all = code ? [{ ...Code, waits: codeSign }, ...modes] : [...modes]
  if (all.length < 2) return null
  return <div role="group" aria-label="Mode" data-hui-modes={rail ? 'rail' : 'row'}>
    {all.sort((a, b) => a.order - b.order).map(({ id, label, Icon, waits }) => { const sign = rail || mode !== id ? waits : undefined; return hint(id, label(),
      <button type="button" aria-pressed={mode === id} aria-label={sign ? `${label()}, ${SAID[sign]}` : label()} onClick={() => { pick(id) }}>
        <Icon size={rail ? 16 : 15} />
        {sign && <i data-sign={sign} aria-hidden="true" />}
      </button>) })}
  </div>
}
