// Spec 0042 rows 37 to 39: which dsh this is, in the row at the sidebar's foot, and what to do when its connection is gone,
// there and above the input field. dsh draws the row (its sign-in is in the same package, so that one is not copied) and
// the badge beside it; styles.css puts these words into the row, and the badge in the row's place.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

export const NS = 'hookahUi'
export const texts = {
  // Short: beside dsh's word for it there are 60 to 90px in the narrowest sidebar.
  en: { again: 'Try now', update: 'Update available' }, zh: { again: '重试', update: '可更新' },
  ja: { again: '再試行', update: 'アップデートあり' }, es: { again: 'Reintentar', update: 'Actualización disponible' },
  fr: { again: 'Réessayer', update: 'Mise à jour disponible' }, de: { again: 'Erneut', update: 'Update verfügbar' },
  ru: { again: 'Повторить', update: 'Доступно обновление' }, pt: { again: 'Tentar', update: 'Atualização disponível' },
}

/** `text` as a CSS string. What could end one is not in the name of a computer or a profile. */
export const quoted = text => `"${String(text ?? '').replace(/[^\p{L}\p{N} ._'-]/gu, '')}"`

/**
 * What the row says by itself: a name, or nothing worth reading.
 * @param {Element | null} button - dsh's launcher.
 * @param {string} signedIn - what dsh writes when DeepSeek did not tell the account's name.
 * @param {'named' | 'here'} was - what it said last: the rail has the picture alone.
 * @returns {'named' | 'here'} 'here' where the computer's name takes its place.
 */
export function rowSays(button, signedIn, was = 'here') {
  if (button?.dataset.signedOut !== 'false') return 'here'
  const label = button.querySelector(':scope > span:nth-child(2)')
  if (!label) return was
  return label.textContent === '' || label.textContent === signedIn ? 'here' : 'named'
}

/** Draws nothing: a neighbour of the row, it keeps the words on it while the sidebar is there. */
export function Here({ t, signedIn, where = globalThis.__HOOKAH_UI_HERE__ }) {
  const own = useRef(null)
  const again = t('again')
  useEffect(() => {
    const foot = own.current?.closest('[data-slot="sidebar.footer.action"]')?.parentElement?.parentElement
    if (!foot) return undefined
    let row
    const names = ['--hui-here', '--hui-profile', '--hui-again']
    const clear = () => { if (row) { for (const name of names) row.style.removeProperty(name); delete row.dataset.huiHere; delete row.dataset.huiGone } }
    const say = () => {
      const next = foot.querySelector('[data-slot="settings.launcher"]')?.parentElement
      if (!next) return
      if (next !== row) {
        clear()
        row = next
        ;[where?.host, where?.profile, again].forEach((text, i) => { row.style.setProperty(names[i], quoted(text)) })
      }
      if (where?.host) row.dataset.huiHere = rowSays(row.querySelector('button[aria-haspopup="menu"]'), signedIn(), row.dataset.huiHere)
      // While dsh's badge is there the row's own words make room.
      row.toggleAttribute('data-hui-gone', row.querySelector(':scope > :is([data-phase], [role="status"])') !== null)
    }
    say()
    const observer = new MutationObserver(say)
    observer.observe(foot, { childList: true, characterData: true, subtree: true })
    return () => { observer.disconnect(); clear() }
  }, [again, signedIn, where])
  return <span ref={own} hidden />
}

/** A phone that wakes up is back sooner than this. */
const LATE = 2000

/** Above the input field, where no open sidebar says it (styles.css). */
export function Offline({ t, connection, say }) {
  const state = useSyncExternalStore(connection.state.subscribe, connection.state.getSnapshot)
  const gone = state === 'disconnected' || state === 'connecting'
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!gone) { setLate(false); return undefined }
    const timer = setTimeout(() => { setLate(true) }, LATE)
    return () => { clearTimeout(timer) }
  }, [gone])
  const words = gone && late ? state === 'connecting' ? `${say('connection.connecting')}…` : say('connection.error') : ''
  // The region that is read out is there before its words, or some screen readers miss them.
  return <>
    <span data-hui-said="" role="status">{words}</span>
    {words !== '' && <div data-hui-offline={state}>
      <span aria-hidden="true">{words}</span>
      <button type="button" onClick={() => { connection.reconnect() }}>{t('again')}</button>
    </div>}
  </>
}
