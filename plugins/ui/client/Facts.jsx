import { useEffect } from 'react'
import { IconBranchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'

export const factTexts = {
  en: { oneFile: '1 file', files: '{n} files' }, zh: { oneFile: '1 个文件', files: '{n} 个文件' }, ja: { oneFile: '1 ファイル', files: '{n} ファイル' },
  es: { oneFile: '1 archivo', files: '{n} archivos' }, fr: { oneFile: '1 fichier', files: '{n} fichiers' }, de: { oneFile: '1 Datei', files: '{n} Dateien' },
  ru: { oneFile: 'Файлов: 1', files: 'Файлов: {n}' }, pt: { oneFile: '1 arquivo', files: '{n} arquivos' },
}

/** Under the field of a session in a repository. A coordinator changes nothing itself, so its row is left to Projects. */
export function Facts({ sessionId, useFacts, useOwners, view, refresh, say, t }) {
  const facts = useFacts(all => all), leads = useOwners(ownerOf => ownerOf(sessionId)) === sessionId
  // dsh's own row does this while the panel shows; here it may be closed.
  useEffect(() => {
    if (leads) return undefined
    refresh()
    window.addEventListener('focus', refresh)
    return () => { window.removeEventListener('focus', refresh) }
  }, [leads, refresh])
  if (leads || facts === undefined) return null
  const { branch, count, added, deleted } = facts
  if (branch === undefined && count === 0) return null
  return <span data-hui-facts="">
    {branch !== undefined && <span data-hui-branch="" title={branch}><IconBranchOutlineRegular size={14} aria-hidden="true" /><span>{branch}</span></span>}
    {count > 0 && <button type="button" data-hui-changes="" aria-label={say('changes.local.viewAria', { count, added, deleted })} onClick={view}>
      {count === 1 ? t('oneFile') : t('files', { n: count })}<ins>+{added}</ins><del>−{deleted}</del>
    </button>}
  </span>
}
