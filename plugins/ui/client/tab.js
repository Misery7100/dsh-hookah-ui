// Spec 0013: the browser tab carries the plugin's name and icon. dsh rewrites its title as
// '<session> — DeepSeek Harness' with every session, so the end is replaced each time.

const DSH = 'DeepSeek Harness', OURS = 'Hookah Harness'
// Under an icon on a phone's home screen (spec 0042 row 29); iOS would cut the whole name.
const SHORT = 'Hookah'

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
  // iOS reads these two when the page is added to the home screen. The icon is the server half's; its address is new,
  // so Safari does not take an older one from its cache. iOS keeps one icon and knows no dark one on a page, so the page
  // offers the one for the scheme the phone is in at that moment.
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const home = [['meta[name="apple-mobile-web-app-title"]', 'content', () => SHORT], ['link[rel="apple-touch-icon"]', 'href', was => `${was}?${dark.matches ? 'dark' : 'light'}`]]
    .flatMap(([selector, name, to]) => {
      const tag = document.querySelector(selector), was = tag?.getAttribute(name)
      if (!was) return []
      const put = () => { tag.setAttribute(name, to(was)) }
      put()
      dark.addEventListener('change', put)
      return [() => { dark.removeEventListener('change', put); tag.setAttribute(name, was) }]
    })
  return () => {
    observer.disconnect()
    apply(OURS, DSH)
    for (const [link, href] of links) link.setAttribute('href', href)
    for (const undo of home) undo()
  }
}
