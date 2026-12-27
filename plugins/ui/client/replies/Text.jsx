// Inline text of a reply: `code`, **bold** and links (spec 0031 row 2).
import { useMarkdownDelegate } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { pieces, toned } from './parse.js'

// A link opens where dsh's own do: its setting may send it to the side panel, and its menu applies.
function Link({ href, children }) {
  const { openExternalLink, getTriggerProps } = useMarkdownDelegate()
  const open = openExternalLink && (event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    openExternalLink(href)
  })
  return <a href={href} target="_blank" rel="noopener noreferrer" {...getTriggerProps?.({ kind: 'url', url: href })} onClick={open}>{children}</a>
}

export const Text = ({ children }) => pieces(children ?? '').map((p, i) =>
  p.code !== undefined ? <code key={i}>{p.code}</code>
    : p.bold !== undefined ? <strong key={i}><Text>{p.bold}</Text></strong>
      : p.href ? <Link key={i} href={p.href}><Text>{p.text}</Text></Link> : p.text)

/** Text that may open with a mark such as (ok): a coloured dot before it. */
export function Cell({ children }) {
  const { tone, text } = toned(children)
  return tone ? <span className="hui-r-tone" data-tone={tone}><Text>{text}</Text></span> : <Text>{text}</Text>
}
