// Spec 0013: the browser tab carries the plugin's name and icon. dsh rewrites its title as
// '<session> — DeepSeek Harness' with every session, so the end is replaced each time.

const DSH = 'DeepSeek Harness', OURS = 'Hookah Harness'

/** `title` with the product name at its end changed from one to the other. */
export const renamed = (title, from = DSH, to = OURS) => title.endsWith(from) ? title.slice(0, -from.length) + to : title

/** Name and icon (a URL) of the tab, until the returned function puts dsh's back. */
export function brandTab(icon) {
  const apply = (from, to) => {
    const next = renamed(document.title, from, to)
    if (next !== document.title) document.title = next
  }
  apply()
  const observer = new MutationObserver(() => { apply() })
  observer.observe(document.querySelector('title') ?? document.head, { childList: true, characterData: true, subtree: true })
  // dsh links one icon per colour scheme; ours follows the scheme by itself.
  const links = [...document.querySelectorAll('link[rel="icon"]')].map(link => [link, link.getAttribute('href')])
  for (const [link] of links) link.setAttribute('href', icon)
  return () => {
    observer.disconnect()
    apply(OURS, DSH)
    for (const [link, href] of links) link.setAttribute('href', href)
  }
}
