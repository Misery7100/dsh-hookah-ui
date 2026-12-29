// The page Memory: what the project remembers, to read (0165 row 13).
import { useEffect, useState } from 'react'
import { IconCheckOutlineRegular, IconChevronRightOutlineRegular, IconCopyOutlineRegular, MarkdownText, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Failed, Group } from '../../../kit/kit.jsx'
import { getJson } from './api.js'
import { IconButton, Return } from './values.jsx'
import { fill } from './words.js'

/** 820, 3.1K, 8K. */
const thousands = n => n < 1000 ? String(n) : `${(n / 1000).toFixed(1).replace('.0', '')}K`

/** For code in a file; dsh has no words of its own for these outside a conversation. */
const labelsOf = t => ({ code: { copyLabel: t('copy'), copiedLabel: t('copied') }, footnotes: t('footnotes') })

export function Memory({ project, t }) {
  const [memory, setMemory] = useState(undefined), [name, setName] = useState(undefined), [copied, setCopied] = useState(false)
  useEffect(() => { getJson(`/hookah/projects/memory?project=${encodeURIComponent(project.id)}`).then(setMemory, error => setMemory({ error: String(error?.message ?? error) })) }, [])
  if (memory === undefined) return <p className="hui-kit-hint">{t('loading')}</p>
  if (memory.error !== undefined) return <Failed>{fill(t('readFailed'), { reason: memory.error })}</Failed>
  // From the project's own folder, which the page General names; a copy has it in full.
  // The first is the one every session starts with, and only it has a size to keep to.
  const { path, files, most } = memory, main = file => path.endsWith(`/${file.name}`), open = files.find(file => file.name === name), size = file => thousands(file.text.length), limit = thousands(most)
  if (open) return <>
    <Return onClick={() => setName(undefined)}>{t('memory')}</Return>
    <div className="hui-pj-filehead"><b>{open.name}</b>{main(open) && <span className="hui-pj-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, 100 * open.text.length / most)}%` }} /></span>}
      <span className="hui-kit-hint">{fill(t(main(open) ? 'charsOf' : 'chars'), { n: size(open), limit })}</span></div>
    <div className="hui-pj-filetext"><MarkdownText variant="compact" text={open.text} labels={labelsOf(t)} /></div>
  </>
  return <Group title={t('memoryTitle')} hint={t(files.length === 0 ? 'memoryNone' : 'memoryHint')}>
    <ul className="hui-pj-files">{files.map(file => <li key={file.name}><button type="button" onClick={() => setName(file.name)}>
      <span>{file.name}<small>{t(main(file) ? 'memoryMain' : 'memoryTopic')}</small></span><small>{main(file) ? fill(t('sizeOf'), { n: size(file), limit }) : size(file)}</small><IconChevronRightOutlineRegular size={14} aria-hidden="true" /></button></li>)}</ul>
    <p className="hui-pj-path"><code title={path}>{path.startsWith(`${project.home}/`) ? path.slice(project.home.length + 1) : path}</code>
      <IconButton icon={copied ? IconCheckOutlineRegular : IconCopyOutlineRegular} label={t(copied ? 'copied' : 'copyMemoryPath')} onClick={async () => setCopied(await writeClipboard(path))} /></p>
  </Group>
}
