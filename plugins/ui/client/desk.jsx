// Spec 0048 rows 3 and 4: the start screen's lists. What waits for you, what ended since you were here, what comes next.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { relativeTime } from '@deepseek-ai/dsh-client-ui-primitives/client'
import { deskOf } from './desk.js'
import { useHeld } from './held.js'

export const deskTexts = {
  en: { waits: 'Waits for you', since: 'Since you were here', next: 'Next', read: 'Mark all read', open: 'Open', plan: 'A plan to review', failed: 'failed', busy: 'still working',
    checks: 'checks failed', conflict: 'has a conflict', changes: 'changes requested', task: 'automation', in: 'in {t}', more: 'Show {n} more', less: 'Show less', lost: 'Not sent. Open the session to answer.', sent: 'Answered: {a}' },
  zh: { waits: '等待你处理', since: '你离开之后', next: '接下来', read: '全部标为已读', open: '打开', plan: '有计划待审阅', failed: '失败', busy: '仍在运行',
    checks: '检查失败', conflict: '存在冲突', changes: '需要修改', task: '自动任务', in: '{t}后', more: '再显示 {n} 项', less: '收起', lost: '未发送。请打开会话回答。', sent: '已回答：{a}' },
  ja: { waits: 'あなたの対応待ち', since: '前回以降', next: '次の予定', read: 'すべて既読にする', open: '開く', plan: '確認待ちのプラン', failed: '失敗', busy: '作業を継続中',
    checks: 'チェックに失敗', conflict: '競合あり', changes: '変更の依頼あり', task: '自動タスク', in: '{t}後', more: 'さらに {n} 件を表示', less: '表示を減らす', lost: '送信できませんでした。セッションを開いて回答してください。', sent: '回答済み：{a}' },
  es: { waits: 'Te esperan', since: 'Desde tu última visita', next: 'Lo siguiente', read: 'Marcar todo como leído', open: 'Abrir', plan: 'Un plan por revisar', failed: 'falló', busy: 'sigue trabajando',
    checks: 'fallaron las comprobaciones', conflict: 'tiene un conflicto', changes: 'se pidieron cambios', task: 'automatización', in: 'en {t}', more: 'Mostrar {n} más', less: 'Mostrar menos', lost: 'No se envió. Abre la sesión para responder.', sent: 'Respondido: {a}' },
  fr: { waits: 'En attente de vous', since: 'Depuis votre passage', next: 'À suivre', read: 'Tout marquer comme lu', open: 'Ouvrir', plan: 'Un plan à relire', failed: 'échec', busy: 'toujours en cours',
    checks: 'vérifications en échec', conflict: 'a un conflit', changes: 'modifications demandées', task: 'automatisation', in: 'dans {t}', more: 'Afficher {n} de plus', less: 'Afficher moins', lost: 'Non envoyé. Ouvrez la session pour répondre.', sent: 'Répondu : {a}' },
  de: { waits: 'Wartet auf Sie', since: 'Seit Ihrem letzten Besuch', next: 'Als Nächstes', read: 'Alle als gelesen markieren', open: 'Öffnen', plan: 'Ein Plan zur Prüfung', failed: 'fehlgeschlagen', busy: 'arbeitet noch',
    checks: 'Prüfungen fehlgeschlagen', conflict: 'hat einen Konflikt', changes: 'Änderungen angefordert', task: 'Automatisierung', in: 'in {t}', more: '{n} weitere anzeigen', less: 'Weniger anzeigen', lost: 'Nicht gesendet. Öffnen Sie die Sitzung, um zu antworten.', sent: 'Beantwortet: {a}' },
  ru: { waits: 'Ждут вас', since: 'Пока вас не было', next: 'Дальше', read: 'Отметить всё прочитанным', open: 'Открыть', plan: 'План на проверку', failed: 'ошибка', busy: 'ещё работает',
    checks: 'проверки не прошли', conflict: 'есть конфликт', changes: 'запрошены изменения', task: 'автоматизация', in: 'через {t}', more: 'Показать ещё {n}', less: 'Свернуть', lost: 'Не отправлено. Откройте сеанс, чтобы ответить.', sent: 'Ответ: {a}' },
  pt: { waits: 'Esperam por você', since: 'Desde a sua visita', next: 'A seguir', read: 'Marcar tudo como lido', open: 'Abrir', plan: 'Um plano para revisar', failed: 'falhou', busy: 'ainda trabalhando',
    checks: 'verificações falharam', conflict: 'tem um conflito', changes: 'alterações solicitadas', task: 'automação', in: 'em {t}', more: 'Mostrar mais {n}', less: 'Mostrar menos', lost: 'Não enviado. Abra a sessão para responder.', sent: 'Respondido: {a}' },
}

/** Rows a list shows by itself (row 7); the rest is one press away. */
const SHOWN = 4
const KEY = 'hookah-ui:desk'
const DEFAULT = 'default-workspace'

function useMinute() {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => { set(Date.now()) }, 60_000)
    return () => { clearInterval(timer) }
  }, [])
  return now
}

/** The answers of a simple question. */
function Answers({ pending, options, about, off, press }) {
  const { channel } = useSyncExternalStore(pending.subscribe, pending.getSnapshot)
  if (channel === 'none' && !off) return null
  return options.map(option =>
    <button key={option.value} type="button" data-hui-act="" disabled={off} title={option.about} aria-describedby={about} onClick={() => { press(option) }}>{option.label}</button>)
}

/** One that waits, or that was answered here. `mine` is what became of the answer given here. */
function Waiting({ row, mine, space, t, open, answer }) {
  const opener = useRef(null), about = useId(), state = mine?.state
  return <li data-hui-ask="">
    {state === 'sent' ? <span data-hui-mark="sent" aria-hidden="true" /> : <span data-hui-dot="amber" aria-hidden="true" />}
    <div data-hui-asked={state === 'sent' ? 'sent' : ''}>
      <div>
        <p id={about} data-hui-whole={row.quick ? '' : undefined}>{row.text ?? t('plan')}</p>
        <div data-hui-about="">{[row.name, space].filter(Boolean).join(' · ')}</div>
      </div>
      <span data-hui-acts="">
        {row.quick && state !== 'sent' && <Answers pending={row.pending} options={row.quick.options} about={about} off={state === 'sending'}
          press={option => { if (answer(row, option)) opener.current?.focus({ preventScroll: true }) }} />}
        {state === 'sent' && <span data-hui-said-here="" aria-hidden="true">{mine.label}</span>}
        <span data-hui-heard="" role="status">{state === 'sent' ? t('sent', { a: mine.label }) : ''}</span>
        <button ref={opener} type="button" data-hui-act="" aria-label={`${t('open')}: ${row.name}`} onClick={() => { open(row.id) }}>{t('open')}</button>
      </span>
    </div>
    <span data-hui-lost="" role="status">{state === 'lost' ? t('lost') : ''}</span>
  </li>
}

/** A row that opens something. `why` is a reason that has to be read; a workspace's name may give way. */
const Line = ({ mark, name, about, why, end, bad, onClick }) =>
  <li><button type="button" data-hui-line="" onClick={onClick}>{mark}<span data-hui-name="">{name}</span><span data-hui-about={why ? 'why' : ''}>{why ?? about}</span><span data-hui-end={bad ? 'bad' : ''}>{end}</span></button></li>

/** What stands at the end of its row: that it goes on, that it failed, or else `end`, when it ended. */
export const standing = (row, busy, end, t) => busy ? { end: t('busy') } : row.failed ? { end: t('failed'), bad: true } : { end }

/** One that ended unread, or goes on after that: beside its name always its workspace. */
function Ended({ row, space, end, t, open }) {
  const busy = useHeld({ state: row.busy ? 'work' : 'done' }, row.id).state === 'work'
  return <Line mark={<span data-hui-dot={row.failed ? 'red' : 'blue'} aria-hidden="true" />} name={row.name}
    about={space} {...standing(row, busy, end, t)} onClick={() => { open(row.id) }} />
}

/** One list, folded to its first rows; `aside` is what stands at the end of its title. Rows that are `settled` do not count. */
function List({ title, rows, render, aside, settled = () => false, t }) {
  const id = useId(), [all, setAll] = useState(false)
  if (!rows.length) return null
  let left = SHOWN
  const first = rows.filter(row => settled(row) || left-- > 0), rest = rows.length - first.length
  return <section aria-labelledby={id}>
    <header><h2 id={id}>{title}</h2>{aside}</header>
    <ul>{(all ? rows : first).map(render)}</ul>
    {rest > 0 && <button type="button" data-hui-fold="" aria-expanded={all} onClick={() => { setAll(!all) }}>{all ? t('less') : t('more', { n: rest })}</button>}
  </section>
}

/** How long a list has to stand still before a press in it counts, as browsers have it for their own questions. */
const STILL = 500

/**
 * What waits, in the order it was first seen here: a new one comes last. One answered here stays in its place and says so,
 * until the start screen is left or it waits again.
 */
export function useAsked(waits, now = () => performance.now()) {
  const [mine, setMine] = useState({}), order = useRef([]), moved = useRef(-Infinity)
  const waiting = new Map(waits.map(row => [row.key, row]))
  for (const { key } of waits) if (!order.current.includes(key)) order.current.push(key)
  const set = (key, next) => { setMine(({ [key]: was, ...all }) => next === undefined ? all : { ...all, [key]: { ...was, ...next } }) }
  const rows = order.current.map(key => waiting.get(key) ?? mine[key]?.row).filter(Boolean)
  const places = rows.map(row => row.key).join()
  useLayoutEffect(() => { moved.current = now() }, [places])
  useEffect(() => {
    for (const [key, { state, left }] of Object.entries(mine)) {
      if (state !== 'sent') continue
      if (!waiting.has(key)) { if (!left) set(key, { left: true }) } else if (left) set(key, undefined)
    }
  })
  /** Whether a press counts: not the second of a double click, not one meant for a row that has just moved away. */
  const steady = () => {
    const still = now() - moved.current >= STILL
    moved.current = still ? moved.current : now()
    return still
  }
  const answer = (row, { value, label }) => {
    if (!steady()) return false
    moved.current = now()
    set(row.key, { row, label, state: 'sending', left: false })
    row.pending.answer({ answers: [{ id: row.quick.id, selected: [value] }] }).then(() => { set(row.key, { state: 'sent' }) }, () => { set(row.key, { state: 'lost' }) })
    return true
  }
  return { rows, mine, steady, answer }
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** How long the lists have to be empty before the field goes back to the middle. */
const QUIET = 1500
/** The same both ways, or one of them feels wrong. */
const GLIDE = { duration: 500, easing: 'cubic-bezier(.4, 0, .2, 1)' }

/** Where the headline and the field stand, for `glide`. */
function places() {
  const card = document.querySelector('[data-conversation-variant="main"] [data-composer-card]')
  const stack = card?.closest('[class*="composerHero"]')
  const boxes = one => getComputedStyle(one).display === 'contents' ? [...one.children].flatMap(boxes) : [one]
  // On a phone the headline's box fills what is left over, and only the headline in it moves.
  const head = stack?.firstElementChild
  return stack && { card, all: new Map([...stack.children].flatMap(boxes).map(one => one === head ? one.firstElementChild ?? one : one).map(one => [one, one.getBoundingClientRect().top])), top: card.getBoundingClientRect().top }
}

let gliding = []
const still = () => {
  for (const one of gliding) one.cancel()
  gliding = []
}

/**
 * What stood there goes to its new place; lists that have come go with the field. One glide may break off another: it
 * starts from where things are at that moment.
 */
function glide({ card, all, top }, lists) {
  still()
  if (calm()) return
  const moved = top - card.getBoundingClientRect().top
  const ways = [...all].map(([one, was]) => [one, was - one.getBoundingClientRect().top])
  for (const [one, by] of ways) if (one.isConnected && Math.abs(by) > 1) gliding.push(one.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], GLIDE))
  if (lists) gliding.push(lists.animate([{ transform: `translateY(${moved + 12}px)`, opacity: 0 }, { opacity: 0, offset: 0.25 }, { transform: 'none', opacity: 1 }], GLIDE))
  // Its own clock, frame by frame: the first moving frame takes the browser long, and the move is to wait for it, not
  // to leap over it.
  const these = gliding
  for (const one of these) one.pause()
  let last
  const step = now => {
    if (these !== gliding) return
    const by = last === undefined ? 0 : Math.min(now - last, 24)
    last = now
    let left = false
    for (const one of these) {
      one.currentTime += by
      if (one.currentTime < one.effect.getComputedTiming().endTime) left = true; else one.finish()
    }
    if (left) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

/** A list folds away, then `done`. Should it stay after all, it is back in five seconds. */
function fold(list, done) {
  if (calm()) { done(); return }
  list.style.overflow = 'hidden'
  const going = list.animate([{ height: `${list.offsetHeight}px`, opacity: 1 }, { opacity: 0, offset: 0.6 }, { height: '0px', opacity: 0 }], { duration: 240, easing: 'ease-in-out', fill: 'forwards' })
  setTimeout(done, 240)
  setTimeout(() => { going.cancel(); list.style.overflow = '' }, 5000)
}

/** Whether something is written in the input field. */
const drafting = () => Boolean(document.querySelector('[data-composer-card] [contenteditable="true"]')?.textContent.trim())

/**
 * The conversation copy's `conversation.hero.desk`. While it lists something the page has html[data-hui-desk], which puts
 * the field near the top (ConversationRoot.module.css). The first row to come waits for the end of a draft; after the last
 * one has gone the field goes back to the middle. After a reload the last state holds until the sessions are known.
 */
export function Desk({ useSessions, useSessionStatus, useWorkspaces, useTasks, useRequests, useOwners, useElsewhere, useReady, t, time, words, open, openTasks, markRead }) {
  const sessions = useSessions(all => all), status = useSessionStatus(all => all), spaces = useWorkspaces(all => all)
  const { items: tasks, ready: read } = useTasks(all => all), requests = useRequests(all => all), ownerOf = useOwners(one => one), elsewhere = useElsewhere(one => one), marks = useReady(ready => ready)
  const now = useMinute()
  const { waits, since, next, unsure } = useMemo(() => deskOf({ sessions, status, spaces, requests, tasks, now, words, ownerOf, elsewhere }), [sessions, status, spaces, requests, tasks, now, words, ownerOf, elsewhere])
  const { rows: asked, mine, steady, answer } = useAsked(waits)
  const some = asked.length + since.length + next.length > 0
  const [held, setHeld] = useState(() => { try { return localStorage.getItem(KEY) } catch { return null } })
  const [late, setLate] = useState(false), [shown, setShown] = useState(false), arrived = useRef(false), stood = useRef(undefined), root = useRef(null)
  useEffect(() => {
    const timer = setTimeout(() => { setLate(true) }, 3000)
    return () => { clearTimeout(timer) }
  }, [])
  const sure = sessions.phase === 'ready' && marks && !unsure, known = late || (sure && read)
  const up = shown || held !== null
  useLayoutEffect(() => {
    if (some && !shown && !(arrived.current && known && drafting())) {
      if (arrived.current && !up) stood.current = places()
      setShown(true)
    }
    // Back from a session with nothing left to list: in the middle from the start. The tasks come later, but matter only
    // when there was something of 'Next' the last time.
    if (!arrived.current && !some && sure && held !== 'next') setHeld(null)
    arrived.current = true
  })
  useLayoutEffect(() => {
    if (up) document.documentElement.dataset.huiDesk = ''
    if (stood.current) glide(stood.current, root.current)
    stood.current = undefined
    if (!up) return undefined
    return () => { delete document.documentElement.dataset.huiDesk }
  }, [up])
  useEffect(() => {
    if (known && sessions.phase === 'ready') try { if (some) localStorage.setItem(KEY, next.length ? 'next' : ''); else localStorage.removeItem(KEY) } catch {}
  }, [known, some, sessions.phase, next.length > 0])
  // The field stays when the start screen is left, and is not to take a move along. Rows that come from now on open their place.
  useEffect(() => () => { still() }, [])
  useEffect(() => {
    if (!shown) return undefined
    const timer = setTimeout(() => { if (root.current) root.current.dataset.huiLater = '' }, 600)
    return () => { clearTimeout(timer) }
  }, [shown])
  // Nothing listed any more: back to the middle, once it has been quiet for a while and nothing is being written or
  // chosen. A row that comes before that keeps the field where it is.
  const empty = known && sessions.phase === 'ready' && up && !some
  useEffect(() => {
    if (!empty) return undefined
    const timer = setInterval(() => {
      if (drafting() || document.querySelector('[data-conversation-variant="main"] [aria-expanded="true"]')) return
      stood.current = places()
      if (root.current?.contains(document.activeElement)) stood.current?.card.focus({ preventScroll: true })
      setShown(false)
      setHeld(null)
    }, QUIET)
    return () => { clearInterval(timer) }
  }, [empty])
  if (!shown) return null
  const spaceOf = title => title === DEFAULT ? time.default() : title
  return <div data-hui-lists="" ref={root} tabIndex={-1}>
    <List title={t('waits')} rows={asked} settled={row => mine[row.key]?.state === 'sent'} t={t} render={row =>
      <Waiting key={row.key} row={row} mine={mine[row.key]} space={spaceOf(row.space)} t={t} answer={answer} open={id => { if (steady()) open(id) }} />} />
    <List title={t('since')} rows={since} t={t}
      aside={marks && <button type="button" data-hui-fold="" onClick={event => {
        const list = event.currentTarget.closest('section')
        fold(list, () => { for (const { id } of since) markRead(id) })
        // This button goes with its list.
        root.current?.focus({ preventScroll: true })
      }}>{t('read')}</button>}
      render={row => <Ended key={row.key} row={row} space={spaceOf(row.space)} end={time.ago(row.at, now)} t={t} open={open} />} />
    <List title={t('next')} rows={next} t={t} render={row => row.task
      ? <Line key={row.key} mark={<span data-hui-mark="task" aria-hidden="true" />} name={row.name} about={t('task')} end={time.in(row.at, now, t)} onClick={openTasks} />
      : <Line key={row.key} mark={<span data-hui-mark={row.why} aria-hidden="true" />} name={row.name} why={t(row.why)} end={`#${row.number}`} onClick={() => { open(row.id) }} />} />
  </div>
}

/** Times in the sidebar's own words, from dsh's workspace dictionary; one to come is rounded, as on dsh's page of tasks. */
export function times(say) {
  const span = (from, to) => { const { unit, n } = relativeTime(from, to); return unit === 'now' ? undefined : say(`time.${unit}`, { n }) }
  return {
    default: () => say('workspace.defaultName'),
    ago(at, now) { const t = span(at, now); return t === undefined ? say('time.now') : say('time.ago', { t }) },
    in: (at, now, t) => t('in', { t: span(now, at + (at - now < 3_600_000 ? 30_000 : 1_800_000)) ?? say('time.minutes', { n: 1 }) }),
  }
}
