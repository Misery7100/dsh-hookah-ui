// Which other plugins wear the look (spec 0051 row 17). Each has a word in the page's data-hookah-ui, which its rules in
// styles/ ask for; the pages of Open Artifacts come from the host, which reads the same setting.
export const RESTYLED = [
  { id: 'requests', title: 'Change requests', about: 'Pull requests in the session panel and the sidebar' },
  { id: 'insights', title: 'Context Insights', about: 'The dashboards of the plugin dsh-context' },
  { id: 'artifacts', title: 'Open Artifacts', about: 'Artifact pages, from the next time one opens' },
]

/** The value of data-hookah-ui while the plugins in `stock` keep their own look. */
export const words = stock => RESTYLED.filter(({ id }) => id !== 'artifacts' && !(Array.isArray(stock) && stock.includes(id))).map(({ id }) => id).join(' ')

/** The saved list with one plugin put in or out; what another version put there stays. */
export const switched = (stock, id, on) => [...(Array.isArray(stock) ? stock : []).filter(one => one !== id), ...on ? [] : [id]]
