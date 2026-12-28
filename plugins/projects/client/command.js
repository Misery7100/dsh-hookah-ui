/**
 * Gives the row of `/projects` in dsh's command menu a name and an icon, as dsh's own commands have.
 * @param {Array<{ trigger: string, name: string, candidates: Function }> | undefined} sources - the menu's sources.
 * @param {{ label: () => string, icon: Function }} face - what the row gets.
 * @returns {(() => void) | undefined} takes it away again.
 */
export function faced(sources, { label, icon }) {
  const source = sources?.find(one => one.trigger === '/' && one.name === 'command')
  if (typeof source?.candidates !== 'function') return undefined
  const { candidates } = source
  source.candidates = async (...all) => (await candidates(...all)).map(row => row.name === 'projects' && !row.icon ? { ...row, label: label(), icon } : row)
  return () => { source.candidates = candidates }
}
