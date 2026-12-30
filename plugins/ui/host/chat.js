// Spec 0163 rows 12 and 13: the folder chats live in, dsh's workspace for it, and what the page is told of the modes.
import { realpathSync, statSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { presetOf } from './preset.js'

const real = dir => { try { return realpathSync(dir) } catch { return dir } }
const read = value => typeof value?.get === 'function' ? value.get() : value

/** The folders of chats, that of the new ones first: as they were set, else one under dsh's own home. */
export const chatFolders = (config, home) => {
  const set = read(config?.chatFolders)
  return (Array.isArray(set) && set.length > 0 ? set : [join(home, 'hookah-harness', 'chat')]).map(real)
}

/**
 * Make a folder for chats.
 * @param {unknown} folder - an absolute path, or one that starts with '~/'.
 * @returns {Promise<string>} its canonical path, as dsh records workspaces.
 */
export async function makeFolder(folder) {
  if (typeof folder !== 'string' || folder.trim() === '') throw new Error('Name a folder.')
  const named = folder.trim(), dir = named === '~' || named.startsWith('~/') ? join(homedir(), named.slice(1)) : named
  if (!isAbsolute(dir)) throw new Error('Name the whole path of the folder, from / or ~/.')
  await mkdir(dir, { recursive: true })
  if (!statSync(dir).isDirectory()) throw new Error(`${dir} is not a folder.`)
  return real(dir)
}

const LIMIT = 16 * 1024

/** The owner's request for another folder: makes it and its workspace, and answers with all folders, the new one first. `used` says whether a folder has sessions already. */
export const folderRoute = ({ folders, create, used = () => false }) => async (req, res, peer) => {
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    res.end(JSON.stringify(body))
  }
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return send(405, { error: 'POST only' }) }
  if (peer?.principal?.kind !== 'owner') return send(403, { error: 'owner access required' })
  // Only this type makes another site's page ask first, which dsh then refuses.
  if (String(req.headers['content-type']).split(';', 1)[0].trim().toLowerCase() !== 'application/json') return send(415, { error: 'content-type must be application/json' })
  try {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > LIMIT) return send(413, { error: 'request body is too large' })
      chunks.push(chunk)
    }
    const dir = await makeFolder(JSON.parse(Buffer.concat(chunks).toString('utf8'))?.folder)
    // Its sessions would leave Code, and stay chats for good.
    if (!folders().includes(dir) && used(dir)) throw new Error(`${dir} is a workspace with sessions of its own. Choose another folder.`)
    await create(dir)
    send(200, { folders: [dir, ...folders().filter(old => old !== dir)] })
  } catch (error) {
    send(400, { error: error?.message ?? String(error) })
  }
}

/** Keeps the folder and its workspace there while Chat is on, and tells the owner's page of both before it draws. */
export function chat(ctx, config, home) {
  const on = () => read(config?.chat) !== false, folders = () => chatFolders(config, home)
  let broken
  ctx.on('webserver/index-inject', (table, peer) => {
    if (peer?.principal?.kind === 'owner') table.unshift({ kind: 'global', name: '__HOOKAH_UI_MODES__', value: { chat: on(), ...(read(config?.code) === false ? { code: false } : {}), folders: folders(), ...(broken === undefined ? {} : { broken }), openAt: read(config?.openAt), preset: presetOf({ chatTools: read(config?.chatTools) }) } })
  })
  ctx.inject(['workspaceRegistry'], c => {
    const ensure = async () => {
      if (!on()) return
      const [dir] = folders()
      try { await c.workspaceRegistry.create(await makeFolder(dir)); broken = undefined } catch (error) {
        broken = String(error?.message ?? error)
        c.logger?.warn?.('hookah-harness: the folder for chats, %s, could not be made: %s', dir, broken)
      }
    }
    void ensure()
    c.on('settings/document-updated', (id) => { if (id === 'hookah-ui') void ensure() })
    c.inject(['webServer'], w => w.effect(() => w.webServer.register({
      kind: 'exact', path: '/hookah/ui/chat-folder', auth: 'required',
      handler: folderRoute({ folders, create: dir => c.workspaceRegistry.create(dir), used: dir => c.workspaceRegistry.list().some(({ defaultEnvironmentId, sessionIds }) => sessionIds.length > 0 && c.workspaceRegistry.environments.mainDirectory(defaultEnvironmentId) === dir) }),
    }), 'hookah-ui: folder for chats'))
  })
}
