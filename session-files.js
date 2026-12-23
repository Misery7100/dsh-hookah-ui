// Host face of the session panel's Outputs and Sources (spec 0039): one session projection that keeps what the agent
// delivered and what it worked from. The browser holds only the loaded part of a long session, so the list is folded
// here, from the whole log.

/** The projection's key; the session panel copy reads it with `useProjection`. */
export const KEY = 'hookahUiFiles'

/** The newest of each list that are kept: the state is folded for every session and sent whole. */
const LIMIT = 100

const EMPTY = Object.freeze({ shown: Object.freeze({ outputs: [], files: [], servers: [], pages: [] }), waiting: [] })

/** `list` with `item` at its end, in the place of the one it stands for. */
const last = (list, item, same) => [...list.filter(other => !same(other)), item].slice(-LIMIT)

const text = value => typeof value === 'string' && value !== '' ? value : undefined

/**
 * What a call is about, from its arguments: the page of a web_fetch, without its fragment and only if a browser should
 * open it, or the artifact an artifact_delete names, whose result says it in words only.
 */
function aboutOf(name, args) {
  try {
    const given = typeof args === 'string' ? JSON.parse(args) : args
    if (name !== 'web_fetch') return text(given.id)
    const url = new URL(given.url)
    if (!/^https?:$/.test(url.protocol)) return undefined
    url.hash = ''
    return url.href
  } catch { return undefined }
}

const ARTIFACT = /^artifact_(create|import|update|patch|sheet_update|delete)$/

/** Whether a call's result says something the list needs. */
const awaited = name => name === 'web_fetch' || ARTIFACT.test(name)

/** A connector's call: dsh names its tools mcp__<server>__<tool>. */
function called(shown, name) {
  const [, server, tool] = /^mcp__(.+?)__(.+)$/.exec(name) ?? []
  // Asking a server for its tools is dsh's own business.
  if (server === undefined || tool === 'load_tools') return shown
  const was = shown.servers.find(row => row.name === server) ?? { name: server, calls: 0, tools: [] }
  const now = { name: server, calls: was.calls + 1, tools: was.tools.includes(tool) ? was.tools : [...was.tools, tool].slice(-LIMIT) }
  return { ...shown, servers: last(shown.servers, now, row => row.name === server) }
}

/** What a call that worked adds. `meta` is what the tool keeps for its own card. */
function settled(shown, name, about, meta, seq) {
  if (name === 'web_fetch') {
    // A page that answers "not found" is a result to dsh, not an error.
    if (about === undefined || (meta?.statusCode ?? 200) >= 400 || shown.pages.at(-1)?.url === about) return shown
    return { ...shown, pages: last(shown.pages, { url: about }, page => page.url === about) }
  }
  if (name === 'artifact_delete') {
    const outputs = shown.outputs.filter(row => row.artifact?.id !== about)
    return outputs.length === shown.outputs.length ? shown : { ...shown, outputs }
  }
  // Artifact Studio's own shape; another version of it is not guessed at.
  if (meta?.kind !== 'artifact' || meta.v !== 1 || text(meta.id) === undefined) return shown
  const same = row => row.artifact?.id === meta.id
  // A new version of an artifact from elsewhere is not one this session made.
  if (!/_(create|import)$/.test(name) && !shown.outputs.some(same)) return shown
  const workspaceId = text(meta.workspaceId)
  const artifact = { id: meta.id, scope: meta.scope === 'library' ? 'library' : 'workspace', ...(workspaceId && { workspaceId }) }
  if (artifact.scope === 'workspace' && workspaceId === undefined) return shown
  return { ...shown, outputs: last(shown.outputs, { artifact, title: text(meta.title) ?? meta.id, seq }, same) }
}

/** What the user attached. A user's message only: agents pass files to each other in messages too. */
function attached(shown, message, seq) {
  if (message.source?.kind !== 'user' || !Array.isArray(message.content)) return shown
  let files = shown.files
  for (const { type, attachment } of message.content) {
    if ((type !== 'file' && type !== 'image') || attachment === undefined) continue
    const { attachmentId: id, bytes } = attachment
    const name = text(attachment.name)
    const row = type === 'image' ? { id, bytes, ...(name && { name }), image: attachment, seq } : { id, bytes, name: name ?? id, seq }
    files = last(files, row, other => other.id === id && other.name === row.name)
  }
  return files === shown.files ? shown : { ...shown, files }
}

/**
 * The state after one event of the session's log. The same state comes back when the event says nothing here, and
 * `shown` stays the same object while only calls start and end.
 */
export function apply(state, { type, data, seq }) {
  const showing = shown => shown === state.shown ? state : { ...state, shown }
  switch (type) {
    case 'user/message': return showing(attached(state.shown, data, seq))
    case 'deliverables/presented': return showing((data.files ?? []).reduce((shown, { path, description }) => ({
      ...shown, outputs: last(shown.outputs, { path, ...(text(description) && { description }), seq }, row => row.path === path),
    }), state.shown))
    case 'tool/call': {
      if (!awaited(data.name)) return showing(called(state.shown, data.name))
      const about = aboutOf(data.name, data.arguments)
      return { ...state, waiting: [...state.waiting, { callId: data.callId, name: data.name, ...(about && { about }) }] }
    }
    case 'tool/result': {
      const call = state.waiting.find(row => row.callId === data.message.toolCallId)
      if (call === undefined) return state
      return {
        waiting: state.waiting.filter(row => row !== call),
        shown: data.message.isError === true ? state.shown : settled(state.shown, call.name, call.about, data.meta, seq),
      }
    }
    // A call from inside a program: started and settled in one event.
    case 'tool/ptc-dispatch': {
      if (!awaited(data.name)) return showing(called(state.shown, data.name))
      return data.isError ? state : showing(settled(state.shown, data.name, aboutOf(data.name, data.arguments), data.meta, seq))
    }
    // Calls that never got a result.
    case 'turn/end': return state.waiting.length === 0 ? state : { ...state, waiting: [] }
    default: return state
  }
}

/**
 * The projection for `ctx.sessionProjections.register`.
 * @param {object} z - the running dsh's zod.
 * @param {(file: { attachmentId: string, name: string, bytes: number }) => string | undefined} pathOf - where dsh saved an
 * attached file; undefined when it is not there. Asked once for each file.
 */
export function sessionFiles(z, pathOf) {
  const seq = z.number().int().nonnegative()
  const file = { id: z.string(), bytes: z.number(), name: z.string().optional(), image: z.record(z.string(), z.unknown()).optional(), seq }
  const lists = files => z.object({
    outputs: z.array(z.union([
      z.object({ path: z.string(), description: z.string().optional(), seq }).strict(),
      z.object({ artifact: z.object({ id: z.string(), scope: z.enum(['workspace', 'library']), workspaceId: z.string().optional() }).strict(), title: z.string(), seq }).strict(),
    ])),
    files: z.array(files),
    servers: z.array(z.object({ name: z.string(), calls: z.number().int(), tools: z.array(z.string()) }).strict()),
    pages: z.array(z.object({ url: z.string() }).strict()),
  }).strict()
  // dsh compares views by identity: the same lists give the same view.
  const views = new WeakMap(), placed = new WeakMap()
  const place = (row) => {
    if (row.image !== undefined) return row
    if (!placed.has(row)) {
      let path
      try { path = pathOf({ attachmentId: row.id, name: row.name, bytes: row.bytes }) } catch { /* shown without one */ }
      placed.set(row, path === undefined ? row : { ...row, path })
    }
    return placed.get(row)
  }
  const view = ({ shown }) => {
    if (!views.has(shown)) views.set(shown, { ...shown, files: shown.files.map(place) })
    return views.get(shown)
  }
  return {
    key: KEY,
    stateVersion: 1,
    stateSchema: z.object({
      shown: lists(z.object(file).strict()),
      waiting: z.array(z.object({ callId: z.string(), name: z.string(), about: z.string().optional() }).strict()),
    }).strict(),
    init: () => EMPTY,
    apply,
    // Not in the session list's rows: only an open session shows it.
    wire: { viewSchema: lists(z.object({ ...file, path: z.string().optional() }).strict()), view, summary: false },
  }
}
