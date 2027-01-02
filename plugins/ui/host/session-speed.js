// Host face of the speed in the session card (spec 0035): dsh counts only the time in which something came, so a model that
// thinks out of sight looked thirty times as fast as it is. Folded here, from the whole log, by the rule the lanes use.
import { charsOf, firstOf, paceOf } from '../../providers/host/work.js'

/** The projection's key; the chat and conversation copies read it with `useProjection`. */
export const KEY = 'hookahUiSpeed'

const EMPTY = Object.freeze({ shown: Object.freeze({ tokens: 0, ms: 0 }), start: null })

function apply(state, { type, time, data }) {
  // A call that is tried again begins anew: the time of the one that failed wrote nothing.
  if (type === 'step/start' || type === 'llm/retry-started') return { ...state, start: time }
  if (type !== 'assistant/message' || state.start === null) return state
  const first = firstOf(data.stream), out = data.usage?.outputTokens
  if (!(first >= state.start) || !(out > 0)) return { ...state, start: null }
  const { write } = paceOf({ wait: first - state.start, write: Math.max(0, time - first), out, chars: charsOf(data.message?.content) })
  return { shown: { tokens: state.shown.tokens + out, ms: state.shown.ms + write }, start: null }
}

/**
 * The projection for `ctx.sessionProjections.register`: the tokens written and the time that took.
 * @param {object} z - the running dsh's zod.
 */
export function sessionSpeed(z) {
  const shown = z.object({ tokens: z.number().nonnegative(), ms: z.number().nonnegative() }).strict()
  return {
    key: KEY,
    stateVersion: 1,
    stateSchema: z.object({ shown, start: z.number().nullable() }).strict(),
    init: () => EMPTY,
    apply,
    wire: { viewSchema: shown, view: (state) => state.shown, summary: false },
  }
}
