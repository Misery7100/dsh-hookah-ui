/** Repositories a project has by name or address: Hookah clones each, and the clone is a folder of the project (0171). */
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readdirSync, realpathSync, renameSync } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'

// What stands before an @ or behind a ? may be a secret, so it is never said back (0171 row 14).
const REFUSED = (text) => new Error(`dir must be absolute, or a repository as owner/name or its address: ${text.replace(/^.*@/s, '…@').replace(/\?.*$/s, '?…')}`)
const SECRET = () => new Error('an address with a password or a token in it is not taken: Git signs in with what this computer has')
/** A login name is short; a token stands in its place in an address copied from a script. */
const isToken = (user) => user.length >= 20 || /^(gh[a-z]_|github_pat_|gl[a-z]+-|ATBB|ATCTT)/.test(user)

/**
 * What one entry of a project's places means (0171 row 1): { dir } for an absolute path, else { name, host, path, address },
 * without an address for a bare owner/name, which github.com is asked for by gh's protocol.
 * @param {string[]} protocols - those an address may have.
 */
export function readPlace(text, protocols = ['https', 'ssh']) {
  const said = text.trim()
  if (isAbsolute(said)) return { dir: said }
  const parts = (path) => path.replace(/\/+$/, '').replace(/\.git$/, '').split('/').filter(Boolean)
  const found = (host, path, address) => {
    const all = parts(path)
    if (all.length === 0 || all.some((part) => part === '.' || part === '..')) throw REFUSED(said)
    return { name: all.slice(-2).join('/'), host, path: all.join('/'), ...(address === undefined ? {} : { address }) }
  }
  if (/^\w[\w.-]*\/[\w.-]+$/.test(said)) return found('github.com', said)
  const scp = /^(\w[\w.-]*@(\w[\w.-]*)):(?!\/\/)([^\s]+)$/.exec(said)
  if (scp !== null) {
    if (isToken(said.split('@')[0])) throw SECRET()
    return found(scp[2], scp[3], said)
  }
  const url = URL.canParse(said) ? new URL(said) : undefined
  if (url === undefined) throw REFUSED(said)
  if (url.password !== '' || (url.protocol === 'ssh:' ? isToken(url.username) : url.username !== '')) throw SECRET()
  // A host that starts with a dash would be an option to ssh.
  if (!protocols.includes(url.protocol.slice(0, -1)) || url.hostname.startsWith('-')) throw REFUSED(said)
  // As copied from a browser: a page of the repository is the repository.
  if (url.hostname === 'github.com') url.pathname = `/${parts(url.pathname).slice(0, 2).join('/')}`
  url.search = url.hash = ''
  return found(url.host, url.pathname, url.href)
}

/** Whether two places are one repository, whichever protocol each has. */
const keyOf = (place) => `${place.host}/${place.path}`.toLowerCase()

/** Git's own words, as the owner can act on them; `host` is where the repository is. */
export function cloneFailure(said, host) {
  const lines = said.split(/[\r\n]+/).map((line) => line.trim()).filter(Boolean), has = (pattern) => pattern.test(said)
  const login = host === 'github.com' ? ': gh auth login, then gh auth setup-git' : ''
  if (has(/terminal prompts disabled|could not read (Username|Password)|Authentication failed/i)) return `Git is not signed in to ${host} on this computer. Sign in there${login}`
  if (has(/Host key verification failed/i)) return `This computer has never connected to ${host} by SSH. Run ssh ${host} there once and accept its key`
  if (has(/Permission denied \(/i)) return `${host} does not accept this computer's SSH key`
  if (has(/repository .*not found|not found|does not appear to be a git repository|does not exist/i)) return `${host} did not find it, or your account may not read it. Check the name, or sign in on this computer${login}`
  if (has(/Could not resolve host/i)) return `${host} was not reached. Check the connection`
  if (has(/No space left on device/i)) return 'There is no space left on the disk'
  return (lines.find((line) => /^(fatal|error): /.test(line)) ?? lines.at(-1) ?? 'Git stopped without a word').replace(/^(fatal|error): /, '')
}

// How much of the whole each part of Git's work is, roughly: what is received takes the time.
const STAGES = [['Receiving objects', 0, 90], ['Resolving deltas', 90, 7], ['Updating files', 97, 3]]
/** How far a line of git clone --progress is: { percent, amount? }; undefined for any other line. */
export function cloneProgress(line) {
  for (const [name, from, share] of STAGES) {
    const at = new RegExp(`${name}:\\s+(\\d+)%`).exec(line)
    if (at === null) continue
    const amount = /, ([\d.]+ [KMGT]?i?B)/.exec(line)?.[1]
    return { percent: Math.floor(from + share * Number(at[1]) / 100), ...(amount === undefined ? {} : { amount }) }
  }
}

const LIST_MS = 5 * 60_000

export function clones(app) {
  const { ctx, cfg, store } = app
  // Not among the settings: the tests clone from this disk.
  const protocols = cfg.cloneProtocols ?? ['https', 'ssh']
  /** The clones Git works at, by where they will stand. */
  const running = new Map()
  let closing = false

  const place = (text) => readPlace(text, protocols)
  /** Folders and repositories of one list, each read before anything is changed. */
  const splitPlaces = (list) => {
    const read = list.map(place)
    return { folders: read.filter((p) => p.dir !== undefined).map((p) => p.dir), repositories: read.filter((p) => p.dir === undefined) }
  }

  /** Whether the folder `dir` is a clone of this place. */
  const isCloneOf = async (dir, wanted) => {
    const origin = await originOf(dir)
    try { return origin !== undefined && keyOf(place(origin)) === keyOf(wanted) } catch { return false }
  }
  // As it was cloned: `git remote get-url` would give it as the owner's insteadOf rewrites it.
  const originOf = (dir) => app.bareGit(dir, ['config', '--get', 'remote.origin.url'], { timeout: 10_000 }).then((r) => r.stdout.trim(), () => undefined)

  /**
   * A new entry of project.clones for each repository the project has not (0171 rows 2, 4, 13), not stored yet. A place
   * on disk is taken only when a clone of the same repository was kept there.
   */
  async function newClones(project, repositories) {
    if (repositories.length === 0) return []
    const base = join(cfg.root, 'repos', project.id)
    await mkdir(base, { recursive: true })
    const real = realpathSync(base), made = [], taken = () => [...project.clones ?? [], ...made]
    for (const wanted of repositories) {
      if (taken().some((clone) => keyOf(place(clone.address)) === keyOf(wanted))) continue
      const address = wanted.address ?? await shortAddress(wanted.path)
      const name = basename(wanted.path).replace(/[^\w.-]+/g, '-').replace(/^[.-]+/, '') || 'repository'
      for (let n = 1; ; n += 1) {
        const dir = join(real, n === 1 ? name : `${name}-${n}`), free = () => !taken().some((clone) => clone.dir === dir)
        if (!free()) continue
        const there = existsSync(dir), kept = there && await isCloneOf(dir, wanted)
        if ((there && !kept) || !free()) continue
        made.push({ name: wanted.name, address, dir, state: kept ? 'ready' : 'cloning' })
        break
      }
    }
    return made
  }

  /** github.com by the protocol gh is set to; https without gh. */
  async function shortAddress(path) {
    const protocol = await app.quiet('gh', ['config', 'get', 'git_protocol', '-h', 'github.com'], { timeout: 10_000 }).then((r) => r.stdout.trim(), () => 'https')
    return protocol === 'ssh' ? `git@github.com:${path}.git` : `https://github.com/${path}.git`
  }

  /** Refuses entries made before the project went or took others, while nothing of the change is written yet. */
  function checkClones(project, made) {
    const same = (one, two) => one.dir === two.dir || keyOf(place(one.address)) === keyOf(place(two.address))
    if (store.data.projects[project.id] !== project || made.some((one) => project.clones?.some((clone) => same(one, clone)))) throw new Error(`project ${project.id} changed while this was checked; run it again`)
  }

  /** Store the entries, then clone what is not there; no await before the save, so no other change comes between. */
  function takeClones(project, made) {
    if (made.length === 0) return
    project.clones = [...project.clones ?? [], ...made]
    for (const clone of made) if (clone.state === 'ready') project.dirs = [...new Set([...project.dirs, clone.dir])]
    store.save()
    for (const clone of made) if (clone.state === 'cloning') begin(project, clone)
  }

  /** Whether the project still has this clone: it may have been removed while Git worked. */
  const holds = (project, clone) => store.data.projects[project.id] === project && project.clones?.includes(clone) === true

  /** A folder beside `dir`: a clone being made, or one being deleted. */
  const beside = (dir, kind) => `${dir}.${kind}-${randomBytes(6).toString('hex')}`
  const clearParts = async (dir) => {
    // By the whole pattern, for a repository may be named web.part-x.
    const name = basename(dir), ours = (entry) => entry.startsWith(name) && /^\.(part|gone)-[0-9a-f]{12}$/.test(entry.slice(name.length))
    const left = (() => { try { return readdirSync(dirname(dir)) } catch { return [] } })()
    await Promise.all(left.filter(ours).map((entry) => rm(join(dirname(dir), entry), { recursive: true, force: true, maxRetries: 3 })))
  }

  function begin(project, clone) {
    clone.state = 'cloning'
    delete clone.error
    store.save()
    // One removed or forgotten a moment ago may still be ending there.
    const run = { percent: 0 }, before = running.get(clone.dir)?.done
    running.set(clone.dir, run)
    run.done = Promise.resolve(before).then(() => work(clone, run)).catch((error) => String(error?.message ?? error)).then(async (error) => {
      // At dsh's end the next start clears: a plugin that is only read again may be cloning there already.
      if (error !== undefined && !closing) await clearParts(clone.dir).catch(() => {})
      if (running.get(clone.dir) === run) running.delete(clone.dir)
      // Cut off by dsh's own end, it stays 'cloning' and starts again (row 3).
      if (closing || !holds(project, clone)) return
      clone.state = run.stopped ? 'stopped' : error === undefined ? 'ready' : 'failed'
      if (clone.state === 'failed') clone.error = error
      if (clone.state === 'ready') project.dirs = [...new Set([...project.dirs, clone.dir])]
      project.updatedAt = Date.now()
      store.save()
      if (clone.state === 'ready') app.checkQueue()
      if (clone.state === 'failed' && app.liveCoordinator(project) !== undefined) app.tellCoordinator(project, `the repository ${clone.name} was not cloned: ${error}. Threads for it wait.`, 'repository')
    })
  }

  /** One git clone, into a folder that gets its own name only once it is whole (row 3). Resolves to the reason when it failed. */
  async function work(clone, run) {
    await clearParts(clone.dir)
    if (run.stopped || closing) return 'stopped'
    // Whole already, when dsh ended between the rename and the save.
    if (existsSync(clone.dir)) return await isCloneOf(clone.dir, place(clone.address)) ? undefined : `there is another folder at ${clone.dir}`
    const part = beside(clone.dir, 'part'), { host } = place(clone.address)
    // A server that says nothing for five minutes is given up; one that packs a large repository says how far it is.
    // Its own process group: no terminal to ask in, and Stop reaches ssh and the rest too (row 14).
    const child = run.child = spawn('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'http.lowSpeedLimit=1', '-c', 'http.lowSpeedTime=300',
      'clone', '--progress', '--no-recurse-submodules', '--origin', 'origin', '--', clone.address, part], {
      detached: true, stdio: ['ignore', 'ignore', 'pipe'],
      env: { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: '', SSH_ASKPASS_REQUIRE: 'never', GCM_INTERACTIVE: 'never', GIT_ALLOW_PROTOCOL: protocols.join(':') },
    })
    let said = '', line = ''
    child.stderr.setEncoding('utf8').on('data', (text) => {
      const lines = (line + text).split(/[\r\n]/)
      line = lines.pop()
      for (const one of lines) {
        const at = cloneProgress(one)
        if (at === undefined) said = `${said}${one}\n`.slice(-8000)
        else Object.assign(run, at, { percent: Math.max(run.percent, at.percent) })
      }
    })
    const code = await new Promise((resolve) => { child.on('error', (error) => { said = error.code === 'ENOENT' ? 'fatal: git is not installed on this computer' : `fatal: ${error.message}`; resolve(1) }); child.on('close', resolve) })
    if (run.stopped || closing) return 'stopped'
    if (code !== 0) return cloneFailure(said + line, host)
    if (await app.bareGit(part, ['rev-parse', '--verify', 'HEAD'], { timeout: 10_000 }).then(() => false, () => true)) return `${clone.name} has no commit yet, so no thread could start from it`
    if (run.stopped || closing) return 'stopped'
    await rename(part, clone.dir)
  }

  const kill = (run, signal) => { try { process.kill(-run.child.pid, signal) } catch { run.child?.kill(signal) } }
  async function halt(dir) {
    const run = running.get(dir)
    if (run === undefined) return
    run.stopped = true
    kill(run, 'SIGTERM')
    const last = setTimeout(() => kill(run, 'SIGKILL'), 3000)
    await run.done
    clearTimeout(last)
  }

  function cloneAt(project, dir) {
    const clone = project.clones?.find((one) => one.dir === dir)
    if (clone === undefined) throw new Error(`${dir} is not a repository of project ${project.id}`)
    return clone
  }

  async function stopClone(project, dir) {
    const clone = cloneAt(project, dir)
    if (!running.has(dir)) throw new Error(`${clone.name} is not being cloned`)
    await halt(dir)
    // Git may have been through already.
    return clone.state === 'ready' ? `${clone.name} was cloned already` : `the clone of ${clone.name} was stopped`
  }

  function retryClone(project, dir) {
    const clone = cloneAt(project, dir)
    if (!['failed', 'stopped'].includes(clone.state) || running.has(dir)) throw new Error(`${clone.name} is ${clone.state}`)
    begin(project, clone)
    return `cloning ${clone.name}`
  }

  /** The threads that have, or are about to get, a copy in this clone, of whichever project. */
  const threadsIn = (dir) => {
    const archived = app.archivedIds()
    return Object.entries(store.data.threads).filter(([id, t]) => t.dir === dir && !archived.has(id)).length
  }
  const counted = (n, one, many) => `${n} ${n === 1 ? one : many}`

  /** Why this clone's files may not go: something in it exists nowhere else, or another project works there (row 15). Undefined when nothing does. */
  async function heldIn(project, dir) {
    const other = Object.values(store.data.projects).find((one) => one.dirs.some((at) => at.startsWith(`${dir}/`) || (one !== project && at === dir)))
    if (other !== undefined) return `The project ${other.name} has a folder there`
    const threads = threadsIn(dir)
    if (threads > 0) return `${counted(threads, 'thread still has', 'threads still have')} a copy in it`
    const git = async (...args) => (await app.bareGit(dir, args, { timeout: 30_000, maxBuffer: 32 << 20 })).stdout
    try {
      const copies = (await git('worktree', 'list', '--porcelain')).split('\n\n').filter((one) => one.trim() !== '' && !/^prunable/m.test(one)).length - 1
      if (copies > 0) return `${counted(copies, 'worktree', 'worktrees')} of it ${copies === 1 ? 'is' : 'are'} still there`
      // Whatever the owner's Git hides of it, files Git ignores among them: nothing brings those back.
      const changed = (await git('-c', 'status.showUntrackedFiles=all', 'status', '--porcelain', '--ignored')).split('\n').filter(Boolean)
      if (changed.some((line) => !line.startsWith('!!'))) return 'It has changes that are not committed'
      if (changed.length > 0) return `It has files that Git ignores, such as ${changed[0].slice(3)}`
      if ((await git('stash', 'list')).trim() !== '') return 'It has stashed changes'
      // What was pushed once may be gone there since.
      await git('fetch', '--quiet', '--prune', '--no-tags', '--no-recurse-submodules', 'origin')
      const refs = ['HEAD', ...(await git('for-each-ref', '--format=%(refname)', 'refs/heads')).split('\n').filter(Boolean)]
      const own = []
      for (const ref of refs) if ((await git('rev-list', '--max-count=1', ref, '--not', '--remotes=origin')).trim() !== '') own.push(ref)
      const branches = own.filter((ref) => ref !== 'HEAD').length
      if (branches > 0) return `${counted(branches, 'branch has', 'branches have')} commits that its origin has not`
      if (own.length > 0) return 'It has commits that its origin has not'
    } catch (error) {
      return `Git could not check it: ${String(error?.stderr || error?.message || error).split('\n')[0]}`
    }
  }

  /** Take a repository from its project; its files only when `erase` is asked and nothing in them would be lost (rows 7, 15). */
  async function removeClone(project, dir, erase) {
    const clone = cloneAt(project, dir)
    const alone = () => { if (project.dirs.filter((one) => !project.clones.some((c) => c.dir === one)).length + project.clones.length < 2) throw new Error('a project needs at least one folder or repository') }
    alone()
    await halt(dir)
    const whole = clone.state === 'ready'
    if (erase && whole) {
      const reason = await heldIn(project, dir)
      if (reason !== undefined) throw new Error(`the clone of ${clone.name} was not deleted: ${reason}`)
    }
    // No await from here to the save: what was checked still stands.
    if (!holds(project, clone)) throw new Error(`${clone.name} was removed already`)
    alone()
    if (erase && threadsIn(dir) > 0) throw new Error(`the clone of ${clone.name} was not deleted: a thread was started in it`)
    // Out of its place at once, so the repository can be added again while the files go.
    const gone = erase && whole ? beside(dir, 'gone') : undefined
    if (gone !== undefined) renameSync(dir, gone)
    project.clones = project.clones.filter((one) => one !== clone)
    if (project.clones.length === 0) delete project.clones
    app.dropDir(project, dir)
    dropWaiting(project, clone)
    project.updatedAt = Date.now()
    store.save()
    app.renewSpawnTool(project)
    if (!whole) return `${clone.name} removed`
    if (!erase) return `${clone.name} removed; its clone stays in ${dir}`
    await rm(gone, { recursive: true, force: true, maxRetries: 3 })
    return `${clone.name} removed with its clone`
  }

  /** Starts that waited for a repository go with it (row 5). */
  function dropWaiting(project, clone) {
    for (const [id, entry] of Object.entries(store.data.queued ?? {})) {
      if (entry.projectId !== project.id || entry.args.dir !== clone.dir) continue
      delete store.data.queued[id]
      if (entry.by === 'tool') app.tellCoordinator(project, `the owner removed the repository ${clone.name}, so queued ${id} will not start. Its task: ${entry.args.task.slice(0, 200)}`, 'queued')
    }
  }

  /** The repository a start in `dir` has to wait for; without a folder it is the project's first, when that is not there yet. */
  const cloneFor = (project, dir) => project?.clones?.find((clone) => clone.state !== 'ready' && (dir === undefined ? project.dirs.length === 0 : clone.dir === dir))

  /** Folders a thread can be started for, those not cloned yet among them. */
  const placesOf = (project) => [...project.dirs, ...(project.clones ?? []).filter((clone) => clone.state !== 'ready').map((clone) => clone.dir)]

  /** What the pages show of a project's repositories. */
  const clonesOf = (project) => (project.clones ?? []).map(({ name, dir, state, error }) => {
    const { percent, amount } = running.get(dir) ?? {}
    return { name, dir, state, ...(error === undefined ? {} : { error }), ...(state !== 'cloning' ? {} : { percent: percent ?? 0, ...(amount === undefined ? {} : { amount }) }) }
  })

  let listed
  /** The owner's repositories on GitHub (row 8), read through gh; a failure is asked again. */
  function repositories() {
    if (listed !== undefined && Date.now() - listed.at < LIST_MS) return listed.read
    const page = (n) => app.quiet('gh', ['api', `user/repos?per_page=100&sort=pushed&page=${n}`, '--jq', '[.[] | {name: .full_name, about: .description, private, at: .pushed_at, archived}]'], { timeout: 30_000 })
      .then((r) => JSON.parse(r.stdout))
    const read = Promise.all([1, 2, 3].map(page)).then((pages) => ({ items: pages.flat().filter((one) => !one.archived).map(({ name, about, private: hidden, at }) => ({ name, about: about ?? '', private: hidden === true, at: Date.parse(at) || 0 })) }), (error) => {
      listed = undefined
      const said = String(error?.stderr || error?.message || error)
      return { items: [], reason: error?.code === 'ENOENT' ? 'gh is not installed on this computer' : /auth login/.test(said) ? 'gh is not signed in on this computer: gh auth login' : said.split('\n')[0] }
    })
    listed = { at: Date.now(), read }
    return read
  }

  /** At start: clones that dsh's end cut off begin again; at its end, Git goes too. */
  function watchClones() {
    ctx.effect(() => {
      for (const project of Object.values(store.data.projects)) for (const clone of project.clones ?? []) if (clone.state === 'cloning') begin(project, clone)
      return () => { closing = true; for (const run of running.values()) if (run.child !== undefined) kill(run, 'SIGTERM') }
    }, 'hookah-projects: clones')
  }

  /** A project that goes leaves its clones on disk; those still being made end. */
  const endClones = (project) => { for (const clone of project.clones ?? []) void halt(clone.dir) }

  Object.assign(app, {
    splitPlaces, newClones, checkClones, takeClones, stopClone, retryClone, removeClone, heldIn, cloneAt, cloneFor, placesOf, clonesOf, repositories, watchClones, endClones,
  })
}
