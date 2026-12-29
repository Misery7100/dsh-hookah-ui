/**
 * Where the parts of the window's frame stand on the page's first paint (spec 0036 row 11).
 * @typedef {{ w: number, h: number, side: number, mark?: [number, number], input: [number, number, number, number], round: number }} Frame
 *   the window's size, the sidebar's width and the place of its mark, the input field's box and corner
 */
export const KEY = 'hookah-harness.frame'
/** dsh's own record of its sidebar, which it reads when it starts. */
export const WIDTHS = 'dsh.layout.widths'

/**
 * The frame the window had when it was last hidden or left, moved to the size it has now.
 * @param {unknown} saved - what the client half wrote, unchecked.
 * @param {unknown} widths - dsh's record of its panels' widths, unchecked.
 * @param {number} w - the window's width.
 * @param {number} h - its height.
 * @returns {{ sure: boolean, side: number, mark?: [number, number], name: boolean, input: number[], round: number }}
 *   `sure` when the field will stand exactly there: the window has the size and sidebar it had.
 */
export function place(saved, widths, w, h) {
  const numbers = list => Array.isArray(list) && list.every(Number.isFinite)
  const phone = w < 768
  const known = !!saved && numbers([saved.w, saved.h, saved.side, saved.round]) && numbers(saved.input) && saved.input.length === 4 && (saved.w < 768) === phone
  // dsh starts with the sidebar open at the width it was dragged to, below 1024px as a rail, whatever it was before.
  const drawn = Number.isFinite(widths?.sidebar) && widths.sidebar > 0 ? Math.min(420, Math.max(264, Math.round(widths.sidebar))) : 280
  const side = phone ? 0 : w < 1024 ? 56 : drawn
  const parts = { side, ...!phone && { mark: known && numbers(saved.mark) ? saved.mark : [16, 10] }, name: side > 56, round: known ? saved.round : phone ? 24 : 14 }
  if (known && saved.w === w && saved.h === h && Math.abs(saved.side - side) < 2) return { sure: true, ...parts, input: saved.input }
  const [x, y, wide, high] = known ? saved.input : [0, h / 2, 0, phone ? 48 : 44]
  if (phone) return { sure: false, ...parts, input: [16, h - (known ? saved.h - y : 180), w - 32, high] }
  // What a docked session panel took at the right, while the transcript keeps its 480px beside it.
  const panel = known ? Math.max(0, saved.w + saved.side - 2 * x - wide) : 0
  const right = w - side - panel < 528 ? 0 : panel
  // At the window's end it is a session's; else a start screen's, 640px at most (0163 row 15), which a first visit opens.
  const low = known && saved.h - y - high < saved.h / 4
  // The column's own rule in styles.css: 760px, at most the space less 176px, and 16px more on each side.
  const now = Math.min(low ? 792 : 640, Math.max(352, w - side - 144), w - side - right - 25)
  return { sure: false, ...parts, input: [side + (w - side - right - now) / 2, low ? h - (saved.h - y) : known ? y * h / saved.h : y, now, high] }
}
