// Spec 0163 row 12: the mode Chat, conversations in a folder of their own.
export const CHAT = 'chat'

// Lucide's messages-square: dsh has no bubble, and its pen is that of "New chat" (row 41).
const Icon = ({ size = 16 }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
  <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />
</svg>

export const chatTexts = {
  en: { chat: 'Chat', newChat: 'New chat', chatHeadline: 'What is on your mind?', chatPlaceholder: 'Ask anything', chatReply: 'Reply', pinned: 'Pinned', recents: 'Recents', noChats: 'No chats yet' },
  zh: { chat: '聊天', newChat: '新聊天', chatHeadline: '在想什么？', chatPlaceholder: '随便问', chatReply: '回复', pinned: '已置顶', recents: '最近', noChats: '暂无聊天' },
  ja: { chat: 'チャット', newChat: '新しいチャット', chatHeadline: '何を考えていますか？', chatPlaceholder: '何でも聞いてください', chatReply: '返信', pinned: 'ピン留め', recents: '最近', noChats: 'チャットはまだありません' },
  es: { chat: 'Chat', newChat: 'Nuevo chat', chatHeadline: '¿Qué tienes en mente?', chatPlaceholder: 'Pregunta lo que quieras', chatReply: 'Responder', pinned: 'Fijados', recents: 'Recientes', noChats: 'Aún no hay chats' },
  fr: { chat: 'Discussion', newChat: 'Nouvelle discussion', chatHeadline: 'À quoi pensez-vous ?', chatPlaceholder: 'Posez une question', chatReply: 'Répondre', pinned: 'Épinglées', recents: 'Récentes', noChats: 'Aucune discussion' },
  de: { chat: 'Chat', newChat: 'Neuer Chat', chatHeadline: 'Was beschäftigt Sie?', chatPlaceholder: 'Fragen Sie etwas', chatReply: 'Antworten', pinned: 'Angeheftet', recents: 'Zuletzt', noChats: 'Noch keine Chats' },
  ru: { chat: 'Чат', newChat: 'Новый чат', chatHeadline: 'О чём думаете?', chatPlaceholder: 'Спросите что угодно', chatReply: 'Ответить', pinned: 'Закреплённые', recents: 'Недавние', noChats: 'Чатов пока нет' },
  pt: { chat: 'Chat', newChat: 'Novo chat', chatHeadline: 'No que está pensando?', chatPlaceholder: 'Pergunte qualquer coisa', chatReply: 'Responder', pinned: 'Fixados', recents: 'Recentes', noChats: 'Ainda não há chats' },
}

/**
 * Whose workspaces are Chat's, and what the page is told of them.
 * @param {object} page
 * @param {string[]} page.folders - the folders of chats, that of the new ones first.
 * @param {{ getSnapshot(): { phase: string, items: { path: string, workspaceId: string, sessionIds: string[] }[] }, subscribe: Function }} page.workspaces
 * @param {{ getSnapshot(): Map<string, { pendingInteraction?: unknown }>, subscribe: Function }} page.status
 * @param {(session: string) => boolean} page.known - whether a session can still be opened.
 * @param {(session: string) => void} page.show @param {(workspace: string) => void} page.begin @param {(key: string) => string} page.t
 */
export function chatMode({ folders, workspaces, status, known, show, begin, t }) {
  const keeps = ({ path }) => folders.includes(path), own = () => workspaces.getSnapshot().items.filter(keeps)
  const start = () => workspaces.getSnapshot().items.find(({ path }) => path === folders[0])?.workspaceId
  const run = () => { const to = start(); if (to !== undefined) begin(to) }
  return {
    id: CHAT, order: 0, label: () => t('chat'), Icon, first: { label: () => t('newChat'), run },
    lists: { pinned: () => t('pinned'), recents: () => t('recents'), none: () => t('noChats') },
    keeps, start, home: { headline: () => t('chatHeadline'), placeholder: () => t('chatPlaceholder'), reply: () => t('chatReply') },
    open: last => { if (last !== undefined && known(last)) show(last); else run() },
    holds: session => workspaces.getSnapshot().phase === 'ready' ? own().some(({ sessionIds }) => sessionIds.includes(session)) : undefined,
    heard: told => workspaces.subscribe(told),
    waits: {
      getSnapshot: () => { const all = status.getSnapshot(); return own().some(({ sessionIds }) => sessionIds.some(id => known(id) && all.get(id)?.pendingInteraction !== undefined)) },
      subscribe: told => { const stops = [workspaces.subscribe(told), status.subscribe(told)]; return () => { for (const stop of stops) stop() } },
    },
  }
}

/** Marks the page while a chat is in the main view: the styles then leave out what a chat has no use for. */
export function watchPlain(root, { getSnapshot, subscribe }) {
  const mark = () => { root.toggleAttribute('data-hui-plain', getSnapshot()) }
  const stop = subscribe(mark)
  mark()
  return () => { stop(); root.removeAttribute('data-hui-plain') }
}
