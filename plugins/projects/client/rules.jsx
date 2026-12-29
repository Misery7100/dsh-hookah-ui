// The page Rules: each rule on a line, written only by the owner (0165 row 10, 0140 row 1, 0149 row 1).
import { IconCloseOutlineRegular, IconEditOutlineRegular, IconPlusOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Area, Button, Group } from '../../../kit/kit.jsx'
import { IconButton } from './values.jsx'
import { fill } from './words.js'

/** Rules are stored as one text, a blank line between them. */
export const rulesOf = text => text.split(/\n\s*\n/).map(rule => rule.trim()).filter(Boolean)

/** The stored text with the edit in it: `was` is the rule it changes, none for a new one; an emptied rule goes. */
export const withEdit = (form, { key, was, text }) => {
  const rules = rulesOf(form[key]), at = was === undefined ? -1 : rules.indexOf(was)
  rules[at === -1 ? rules.length : at] = text
  return rulesOf(rules.join('\n\n')).join('\n\n')
}

/** `edit` is the one being written, { key, was, text }; the window keeps it, and `write` saves it, also when the window closes. */
export function Rules({ v, edit, setEdit, write }) {
  const { t } = v
  // One at a time: another begins once this one is saved.
  const begin = async next => { if (await write()) setEdit(next) }
  const onEnter = event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) { event.preventDefault(); write() } }
  // From its buttons too, and not the Escape that ends an input method's word.
  const onEscape = event => { if (event.key === 'Escape') { event.stopPropagation(); if (!event.nativeEvent?.isComposing) setEdit(undefined) } }
  const editor = <div className="hui-pj-editing" onKeyDown={onEscape}>
    <Area autoFocus onFocus={({ target }) => target.setSelectionRange(target.value.length, target.value.length)} label={t('ruleText')} rows={2} value={edit?.text} readOnly={edit?.saving} onChange={text => setEdit({ ...edit, text })} onKeyDown={onEnter} />
    <div><span className="hui-kit-hint">{t('ruleKeys')}</span><Button kind="quiet" onClick={() => setEdit(undefined)}>{t('cancel')}</Button><Button kind="main" onClick={write}>{t('save')}</Button></div></div>
  const list = (key, title, hint) => {
    const rules = rulesOf(v.form[key]), here = edit?.key === key, at = !here ? undefined : edit.was === undefined ? rules.length : rules.indexOf(edit.was)
    return <Group title={t(title)} hint={t(hint)} end={<Button kind="quiet" icon={<IconPlusOutlineRegular size={14} />} aria-label={`${t('addRule')}: ${t(title)}`} onClick={() => begin({ key, text: '' })}>{t('addRule')}</Button>}>
      {(rules.length > 0 || here) && <ul className="hui-pj-rules">
        {rules.map((rule, i) => <li key={`${i} ${rule}`}>{i === at ? editor : <><p>{rule}</p>
          <IconButton icon={IconEditOutlineRegular} label={fill(t('editRule'), { rule })} onClick={() => begin({ key, was: rule, text: rule })} />
          <IconButton icon={IconCloseOutlineRegular} label={fill(t('removeRule'), { rule })} onClick={() => v.keep({ [key]: rules.filter((_, j) => j !== i).join('\n\n') })} /></>}</li>)}
        {here && (at === rules.length || at === -1) && <li key="new">{editor}</li>}
      </ul>}
    </Group>
  }
  return <>
    {list('rules', 'rulesLabel', 'rulesHint')}
    {list('reviewRules', 'reviewRulesLabel', 'reviewRulesHint')}
    <p className="hui-kit-hint hui-pj-after">{t('rulesFoot')}</p>
  </>
}
