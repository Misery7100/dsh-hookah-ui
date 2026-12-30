/** Repositories in projects (0171), against real Git; `git` and `gh` on the path are this file's own, to hold a clone and to answer as GitHub. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { after, afterEach, test } from 'node:test'
import { apply } from '../host/index.js'
import { cloneFailure, cloneProgress, readPlace } from '../host/clones.js'
import { CRITERIA, fakeCtx, tmp, until, wait } from './helpers.js'

const bin = tmp(), hold = join(bin, 'hold'), was = process.env.PATH
const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim()
const script = (name, text) => writeFileSync(join(bin, name), `#!/bin/sh\n${text}\n`, { mode: 0o755 })
script('git', `case " $* " in *" clone "*) i=0; while [ -e '${hold}' ] && [ $i -lt 400 ]; do sleep 0.05; i=$((i+1)); done;; esac\nexec '${real}' "$@"`)
process.env.PATH = `${bin}${delimiter}${was}`
after(() => { process.env.PATH = was })
const holding = (on) => (on ? writeFileSync(hold, '') : execFileSync('rm', ['-f', hold]))

const sh = (cwd, ...args) => execFileSync(real, ['-c', 'user.name=T', '-c', 'user.email=t@x', '-c', 'commit.gpgsign=false', '-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
/** A bare repository acme/<name>, by its file address. */
function remote(name, { empty = false, at = tmp() } = {}) {
  const dir = join(at, 'acme', `${name}.git`)
  mkdirSync(dir, { recursive: true })
  sh(dir, 'init', '-q', '--bare', '-b', 'main')
  if (!empty) {
    const work = tmp()
    sh(work, 'clone', '-q', dir, '.')
    sh(work, 'checkout', '-qb', 'main')
    writeFileSync(join(work, 'a.txt'), 'a\n')
    sh(work, 'add', '.')
    sh(work, 'commit', '-qm', 'a')
    sh(work, 'push', '-q', 'origin', 'main')
  }
  return `file://${dir}`
}

/** Hookah over `root`, with dsh's parts that a thread needs. `tell` are the messages sessions got, `tools` what each was given. */
async function hookah(root = tmp(), more = {}) {
  const routes = {}, tell = [], tools = [], live = new Map(), archived = new Set()
  let source, command
  const services = {
    webServer: { register: (r) => { routes[r.path] = r; return () => {} } }, tools: {},
    commands: { register: (def) => { command = def; return () => {} } },
    agents: {
      create: async (options) => {
        const agent = {
          id: options.sessionId, session: { id: options.sessionId, header: {} }, inject: () => {}, model: { select: () => {}, current: () => undefined },
          followup: (m) => tell.push([options.sessionId, m.source.kind, m.content[0].text]), steer(m) { this.followup(m) },
          ctx: { effect: (fn) => fn(), systemPrompt: { section: () => () => {} }, tools: { register: (tool) => { tools.push(tool); return () => {} }, restrict: () => () => {} } },
        }
        live.set(agent.id, agent)
        await options.setup?.({}, agent)
        await ctx.listeners['agent/created']({ agent, source: 'startup' })
        return { agent, dispose: async () => {} }
      },
      get: (id) => live.get(id),
    },
    sessionController: { resolveAgent: async (id) => ({ agent: live.get(id) }) },
    workspaceRegistry: { create: async () => ({ attachSession: async () => {} }), archivedSessionIds: archived, archiveSession: async (id) => { archived.add(id) } },
    modelController: { catalog: async () => ({ groups: [{ id: 'p', models: [{ id: 'm' }] }] }) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'p', model: 'm' }) },
    workingDirectory: { get: () => source, set: async (_agent, dir) => { source = dir } },
    worktrees: { create: async (_agent, { name }) => ({ path: `/w/${name}`, branch: name, baseCommit: sh(source, 'rev-parse', 'HEAD'), repositoryRoot: source }) },
  }
  const ctx = fakeCtx(services)
  apply(ctx, { root, maxOpenThreads: 8, ...more, cloneProtocols: ['https', 'ssh', 'file'] })
  await wait(0)
  const post = async (path, body) => {
    const res = { writeHead(status) { this.status = status }, setHeader() {}, end(text) { this.body = JSON.parse(text) } }
    const req = Object.assign([Buffer.from(JSON.stringify(body))], { method: 'POST', headers: { 'content-type': 'application/json' } })
    await routes[`/hookah/projects/${path}`].handler(req, res, { principal: { kind: 'owner' } })
    return res.body
  }
  const get = async (path) => (await routes[`/hookah/projects/${path.split('?')[0]}`].resource({ url: `http://x/${path}` })).json()
  const project = async (id = 'shop') => (await get('state')).projects.find((one) => one.id === id)
  return {
    root, routes, tell, tools, post, get, project, dispose: () => ctx.dispose(),
    run: (rawInput) => command.handler({ agent: { id: 'user' }, rawInput }),
    /** Its repository in this state. */
    comes: async (state, n = 0) => { let now; for (let i = 0; i < 500; i++) { now = await project(); if (now?.clones[n]?.state === state) return now; await wait(10) } throw new Error(`still ${JSON.stringify(now?.clones)}`) },
    act: (dir, action, erase) => post('project/repository', { projectId: 'shop', dir, action, ...(erase === undefined ? {} : { erase }) }),
  }
}

test('what a place is: a folder, a repository by name or address, or nothing that is taken (0171 rows 1, 14)', () => {
  assert.deepEqual(readPlace(' /a/b '), { dir: '/a/b' })
  assert.deepEqual(readPlace('acme/web-shop'), { name: 'acme/web-shop', host: 'github.com', path: 'acme/web-shop' })
  for (const [text, name, host] of [
    ['https://github.com/acme/web-shop', 'acme/web-shop', 'github.com'], ['https://github.com/acme/web-shop.git', 'acme/web-shop', 'github.com'],
    ['git@github.com:acme/web-shop.git', 'acme/web-shop', 'github.com'], ['ssh://git@host.example:2222/group/sub/tool.git', 'sub/tool', 'host.example:2222'],
    ['https://gitlab.example/group/sub/tool', 'sub/tool', 'gitlab.example'],
  ]) assert.deepEqual([readPlace(text).name, readPlace(text).host], [name, host], text)
  assert.equal(readPlace('https://github.com/acme/web-shop/tree/main/src?tab=readme#top').address, 'https://github.com/acme/web-shop')
  for (const text of ['rel', './a/b', '../a', '~/code/x', 'acme/..', 'http://github.com/a/b', 'file:///tmp/x', 'ext::sh -c x', '-oProxyCommand=x@h:p', 'a b/c', '']) assert.throws(() => readPlace(text), /dir must be absolute, or a repository/, text)
  for (const text of ['user:secret@github.com:a/b', 'http://github.com/a/b?access_token=secret', 'secret@host']) assert.throws(() => readPlace(text), (error) => /or its address/.test(error.message) && !error.message.includes('secret'), text)
  assert.throws(() => readPlace('ssh://-oProxyCommand=x/a/b'))
  assert.equal(readPlace('ghost@host.example:a/b').name, 'a/b', 'a login name is not a token')
  for (const text of ['https://user:secret@github.com/a/b', 'https://ghp_secret@github.com/a/b', 'ssh://git:secret@h/a/b', 'ssh://ghp_secret@github.com/a/b', 'ghp_secret@github.com:a/b', 'http://ghp_secret@github.com/a/b', 'git://u:secret@h/a/b']) assert.throws(() => readPlace(text), (error) => /a password or a token/.test(error.message) && !error.message.includes('secret'), text)
})

test('how far a clone is, and why one failed, in words to act on', () => {
  assert.deepEqual(cloneProgress('Receiving objects:  50% (5/10), 148.00 MiB | 3.10 MiB/s'), { percent: 45, amount: '148.00 MiB' })
  assert.deepEqual(cloneProgress('Resolving deltas: 100% (4/4), done.'), { percent: 97 })
  assert.equal(cloneProgress("Cloning into 'x'..."), undefined)
  assert.match(cloneFailure("fatal: could not read Username for 'https://github.com': terminal prompts disabled", 'github.com'), /not signed in to github\.com on this computer.*gh auth login/)
  assert.match(cloneFailure('remote: Repository not found.\nfatal: repository x not found', 'github.com'), /did not find it/)
  assert.doesNotMatch(cloneFailure('fatal: repository x not found', 'h.example'), /gh auth/)
  assert.match(cloneFailure('Host key verification failed.\nfatal: Could not read from remote repository.', 'h.example'), /Run ssh h\.example/)
  assert.match(cloneFailure('git@h: Permission denied (publickey).', 'h.example'), /SSH key/)
  assert.equal(cloneFailure('error: odd\nmore', 'h'), 'odd')
})

// A test that fails while Git is held must not hold the next ones.
afterEach(() => holding(false))

test('a project with a repository is there at once; its thread waits for the clone and starts by itself (0171 rows 2, 3, 5, 6, 13)', async () => {
  holding(true)
  const h = await hookah(), address = remote('web')
  const added = await h.post('projects', { name: 'Shop', dirs: [address] })
  assert.match(added.text, /cloning acme\/web/)
  const now = await h.project(), dir = join(h.root, 'repos', 'shop', 'web')
  assert.deepEqual([now.dirs, now.clones], [[], [{ name: 'acme/web', dir, state: 'cloning', percent: 0 }]])
  const brief = h.tell.find(([, , text]) => text.startsWith('You are the coordinator'))[2]
  assert.ok(brief.includes(dir) && brief.includes('Not cloned yet: acme/web.'))
  const spawn = h.tools.findLast((tool) => tool.name === 'projects_spawn_thread')
  assert.deepEqual(spawn.parameters.properties.dir.enum, [dir])
  assert.match(await spawn.execute({ dir, title: 'T', task: 'by the tool', criteria: CRITERIA }, { agent: { id: now.coordinator.sessionId } }), /^queued queued-\w+: acme\/web is still being cloned; the thread starts once it is$/)
  assert.match((await h.post('thread', { projectId: 'shop', task: 'by the page' })).text, /still being cloned/)
  assert.deepEqual((await h.project()).queued.map((one) => one.waits), ['acme/web', 'acme/web'])
  holding(false)
  const whole = await h.comes('ready')
  assert.deepEqual([whole.dirs, whole.clones], [[dir], [{ name: 'acme/web', dir, state: 'ready' }]])
  assert.equal(readFileSync(join(dir, 'a.txt'), 'utf8'), 'a\n')
  assert.deepEqual(readdirSync(join(h.root, 'repos', 'shop')), ['web'])
  await until(() => h.tell.filter(([, , text]) => text.startsWith('by the')).length === 2)
  const { threads, queued } = await h.project()
  assert.deepEqual([threads.map((one) => one.dir), queued], [[dir, dir], []])
  h.dispose()
})

test('a clone that fails says why, tells the coordinator, and Try again starts what waited (0171 rows 5, 6)', async () => {
  // Held until the coordinator is there: only a live one is told, a later one reads it in its brief.
  holding(true)
  const at = tmp(), h = await hookah()
  await h.post('projects', { name: 'Shop', dirs: [`file://${at}/acme/web.git`] })
  holding(false)
  const failed = await h.comes('failed'), [{ dir, error }] = failed.clones
  assert.match(error, /did not find it/)
  assert.deepEqual(readdirSync(join(h.root, 'repos', 'shop')), [])
  await until(() => h.tell.some(([, kind]) => kind === 'projects-repository'))
  assert.match(h.tell.find(([, kind]) => kind === 'projects-repository')[2], /^the repository acme\/web was not cloned: .*Threads for it wait\.$/)
  assert.match((await h.post('thread', { projectId: 'shop', task: 'wait' })).text, /is not cloned \(/)
  remote('web', { at })
  assert.equal((await h.act(dir, 'retry')).text, 'cloning acme/web')
  await h.comes('ready')
  await until(() => h.tell.some(([, , text]) => text === 'wait'))
  assert.match((await h.act(dir, 'retry')).error, /acme\/web is ready/)
  h.dispose()
})

test('an empty repository is refused with its reason (0171 row 3)', async () => {
  const h = await hookah()
  await h.post('projects', { name: 'Shop', dirs: [remote('bare', { empty: true })] })
  assert.equal((await h.comes('failed')).clones[0].error, 'acme/bare has no commit yet, so no thread could start from it')
  h.dispose()
})

test('Stop ends Git and leaves nothing; what dsh cut off starts again when it is back (0171 row 3)', async () => {
  holding(true)
  const h = await hookah()
  await h.post('projects', { name: 'Shop', dirs: [remote('web')] })
  const [{ dir }] = (await h.project()).clones
  await wait(50)
  assert.match((await h.act(dir, 'stop')).text, /was stopped/)
  assert.equal((await h.project()).clones[0].state, 'stopped')
  assert.deepEqual(readdirSync(join(h.root, 'repos', 'shop')), [])
  assert.match((await h.act(dir, 'stop')).error, /not being cloned/)
  await h.act(dir, 'retry')
  h.dispose()
  await wait(50)
  assert.equal(JSON.parse(readFileSync(join(h.root, 'store.json'), 'utf8')).projects.shop.clones[0].state, 'cloning')
  holding(false)
  const again = await hookah(h.root)
  await again.comes('ready')
  assert.ok(existsSync(join(dir, 'a.txt')))
  again.dispose()
})

test('a list of folders never drops a clone; removing keeps its files, and the same repository takes them again (0171 rows 4, 7)', async () => {
  const h = await hookah(), folder = tmp(), web = remote('web')
  await h.post('projects', { name: 'Shop', dirs: [web] })
  const [{ dir }] = (await h.comes('ready')).clones
  assert.match((await h.act(dir, 'remove')).error, /at least one folder or repository/)
  assert.deepEqual((await h.post('project', { id: 'shop', changes: { dirs: [folder, web] } })).dirs, [folder, dir], 'the one it has is not added twice')
  assert.ok(h.tools.findLast((tool) => tool.name === 'projects_spawn_thread').parameters.properties.dir.enum.includes(folder), 'the running coordinator can use it')
  await h.post('project', { id: 'shop', changes: { checks: { [dir]: 'npm test' } } })
  sh(dir, 'checkout', '-qb', 'kept')
  assert.match((await h.act(dir, 'remove')).text, /its clone stays in/)
  const without = await h.project()
  assert.deepEqual([without.dirs, without.clones, without.checks], [[folder], [], {}])
  await h.post('project', { id: 'shop', changes: { dirs: [folder, web] } })
  const back = await h.project()
  assert.deepEqual([back.dirs, back.clones[0].state, sh(dir, 'branch', '--show-current')], [[folder, dir], 'ready', 'kept'])
  // Another repository of that name gets a place of its own.
  await h.post('project', { id: 'shop', changes: { dirs: [folder, dir, remote('web')] } })
  assert.equal((await h.comes('ready', 1)).clones[1].dir, `${dir}-2`)
  assert.match((await h.run('project rm shop')).text, /and its clones in .*repos\/shop/)
  assert.ok(existsSync(dir))
  h.dispose()
})

test('a clone is deleted only while nothing in it exists nowhere else (0171 row 15)', async () => {
  const h = await hookah(), folder = tmp(), web = remote('web')
  await h.post('projects', { name: 'Shop', dirs: [folder, web] })
  const [{ dir }] = (await h.comes('ready')).clones, held = async () => (await h.get(`project/held?project=shop&dir=${encodeURIComponent(dir)}`)).reason
  const refused = async (reason) => {
    assert.match(await held(), reason)
    assert.match((await h.act(dir, 'remove', true)).error, reason)
    assert.ok(existsSync(dir) && (await h.project()).dirs.includes(dir))
  }
  assert.equal(await held(), undefined)
  writeFileSync(join(dir, 'new.txt'), 'x')
  await refused(/not committed/)
  sh(dir, 'add', '.')
  sh(dir, 'stash')
  await refused(/stashed/)
  sh(dir, 'stash', 'drop')
  sh(dir, 'checkout', '-qb', 'own')
  sh(dir, 'commit', '-q', '--allow-empty', '-m', 'mine')
  sh(dir, 'checkout', '-q', 'main')
  await refused(/1 branch has commits that its origin has not/)
  sh(dir, 'push', '-q', 'origin', 'own')
  assert.equal(await held(), undefined)
  // A commit that only another remote had is not at its origin.
  sh(dir, 'update-ref', 'refs/remotes/fork/own', 'own')
  // Pushed once and deleted there since; the clone still has the remote's branch as it was.
  sh(web.slice(7), 'branch', '-D', 'own')
  await refused(/1 branch has commits that its origin has not/)
  sh(dir, 'push', '-q', 'origin', 'own')
  // The owner's Git may hide new files, and hides those it ignores.
  sh(dir, 'config', 'status.showUntrackedFiles', 'no')
  writeFileSync(join(dir, 'new.txt'), 'x')
  await refused(/not committed/)
  writeFileSync(join(dir, '.git', 'info', 'exclude'), 'new.txt\n')
  await refused(/files that Git ignores, such as new\.txt/)
  execFileSync('rm', [join(dir, 'new.txt')])
  await h.post('projects', { name: 'Other', dirs: [dir] })
  await refused(/The project Other has a folder there/)
  await h.run('project rm other')
  const copy = join(tmp(), 'copy')
  sh(dir, 'worktree', 'add', '-q', '--detach', copy)
  await refused(/1 worktree of it is still there/)
  sh(dir, 'worktree', 'remove', copy)
  const started = (await h.post('thread', { projectId: 'shop', dir, task: 'x' })).text.split(' ')[1]
  await refused(/1 thread still has a copy/)
  await h.post('thread/archive', { sessionId: started })
  assert.equal((await h.act(dir, 'remove', true)).text, 'acme/web removed with its clone')
  assert.ok(!existsSync(dir))
  assert.deepEqual((await h.project()).dirs, [folder])
  h.dispose()
})

test('a repository that is removed takes the starts that waited for it, and its coordinator is told (0171 row 5)', async () => {
  holding(true)
  const h = await hookah()
  await h.post('projects', { name: 'Shop', dirs: [tmp(), remote('web')] })
  const { clones: [{ dir }], coordinator } = await h.project()
  await h.tools.findLast((tool) => tool.name === 'projects_spawn_thread').execute({ dir, title: 'T', task: 'gone', criteria: CRITERIA }, { agent: { id: coordinator.sessionId } })
  assert.equal((await h.act(dir, 'remove')).text, 'acme/web removed')
  await until(() => h.tell.some(([, , text]) => /will not start/.test(text)))
  const now = await h.project()
  assert.deepEqual([now.clones, now.queued, readdirSync(join(h.root, 'repos', 'shop'))], [[], [], []])
  assert.ok(h.tell.some(([, , text]) => /the owner removed the repository acme\/web, so queued .* Its task: gone/.test(text)))
  holding(false)
  h.dispose()
})

test('what changes at once: an edit does not bring back a repository removed meanwhile, two edits take one once, a forgotten project clones nothing (0171 rows 2, 7)', async () => {
  const h = await hookah(), folder = tmp(), web = remote('web')
  await h.post('projects', { name: 'Shop', dirs: [folder, web] })
  const [{ dir }] = (await h.comes('ready')).clones, other = tmp()
  await h.post('project', { id: 'shop', changes: { checks: { [dir]: 'npm test' } } })
  // The edit waits for Git to name the origin of the folder that is in its way.
  const api = remote('api')
  mkdirSync(join(h.root, 'repos', 'shop', 'api'))
  const edit = h.post('project', { id: 'shop', changes: { dirs: [folder, dir, other, api] } })
  await wait(0)
  const removed = h.act(dir, 'remove')
  await Promise.all([edit, removed])
  const now = await h.project()
  assert.deepEqual([now.dirs, now.clones.map((one) => one.name), now.checks], [[folder, other], ['acme/api'], {}])
  await h.comes('ready')
  mkdirSync(join(h.root, 'repos', 'shop', 'tool'))
  const tool = remote('tool'), both = await Promise.all([1, 2].map(() => h.post('project', { id: 'shop', changes: { dirs: [folder, tool] } })))
  assert.equal(both.filter((one) => /changed while this was checked/.test(one.error ?? '')).length, 1)
  assert.deepEqual((await h.project()).clones.map((one) => one.name), ['acme/api', 'acme/tool'])
  await h.comes('ready', 1)
  holding(true)
  await h.post('project', { id: 'shop', changes: { dirs: [folder, remote('late')] } })
  await h.run('project rm shop')
  holding(false)
  await h.post('projects', { name: 'Shop', dirs: [web, remote('late')] })
  await h.comes('ready', 1)
  assert.deepEqual(readdirSync(join(h.root, 'repos', 'shop')).filter((name) => /part|gone/.test(name)), [])
  h.dispose()
})

test('a start that waited for its repository waits for a free place too; a cheap one is planned by price (0171 row 5)', async () => {
  holding(true)
  const root = tmp()
  writeFileSync(join(root, 'store.json'), JSON.stringify({ format: 1, projects: {}, threads: {}, prices: [{ model: 'p/m', hours: '00:00-24:00', peakFactor: 1 }] }))
  const h = await hookah(root, { maxOpenThreads: 1 })
  await h.post('projects', { name: 'Shop', dirs: [remote('web')] })
  const { clones: [{ dir }], coordinator } = await h.project(), spawn = h.tools.findLast((tool) => tool.name === 'projects_spawn_thread')
  assert.match(spawn.parameters.properties.dir.description, /waits and starts once it is cloned/)
  await h.post('thread', { projectId: 'shop', task: 'first' })
  await h.post('thread', { projectId: 'shop', task: 'second' })
  await spawn.execute({ dir, title: 'T', task: 'cheap', start: 'cheap', criteria: CRITERIA }, { agent: { id: coordinator.sessionId } })
  assert.deepEqual((await h.project()).queued.map((one) => one.once), [true, true, undefined])
  holding(false)
  await h.comes('ready')
  await until(() => h.tell.some(([, , text]) => /queued .* did not start/.test(text)))
  const now = await h.project()
  assert.deepEqual([now.threads.map((one) => one.task), now.queued.map((one) => [one.task, one.waits])], [['first'], [['second', undefined]]])
  await h.post('project', { id: 'shop', changes: { dirs: [tmp()] } })
  assert.match((await h.act(dir, 'remove')).text, /its clone stays/)
  assert.deepEqual((await h.project()).queued, [], 'a start that waits for a free place goes with it too')
  h.dispose()
})

test('owner/name is cloned by the protocol gh is set to (0171 row 1)', async () => {
  holding(true)
  script('gh', 'case "$*" in *git_protocol*) echo ssh;; esac')
  const h = await hookah()
  await h.post('projects', { name: 'Shop', dirs: ['acme/web'] })
  const stored = () => { try { return JSON.parse(readFileSync(join(h.root, 'store.json'), 'utf8')).projects.shop?.clones[0].address } catch { return undefined } }
  await until(() => stored() !== undefined)
  assert.equal(stored(), 'git@github.com:acme/web.git')
  await h.act((await h.project()).clones[0].dir, 'stop')
  h.dispose()
})

test('a refused place stores nothing, and a secret is not repeated (0171 row 14)', async () => {
  const h = await hookah()
  const reply = await h.post('projects', { name: 'Shop', dirs: ['https://ghp_secret@github.com/a/b'] })
  assert.match(reply.error, /a password or a token/)
  assert.ok(!JSON.stringify([reply, await h.get('state')]).includes('ghp_secret'))
  assert.equal(await h.project(), undefined)
  h.dispose()
})

test("the owner's repositories on GitHub, read once for a while; without gh the reason (0171 row 8)", async () => {
  const h = await hookah(), count = join(bin, 'count')
  script('gh', `echo x >> '${count}'\ncase "$*" in *"&page=1"*) echo '[{"name":"acme/web","about":null,"private":true,"at":"2026-12-29T10:00:00Z","archived":false},{"name":"acme/old","private":false,"at":"2020-01-01T00:00:00Z","archived":true}]';; *) echo '[]';; esac`)
  const wanted = { items: [{ name: 'acme/web', about: '', private: true, at: Date.parse('2026-12-29T10:00:00Z') }] }
  assert.deepEqual([await h.get('repositories'), await h.get('repositories')], [wanted, wanted])
  assert.equal(readFileSync(count, 'utf8').trim().split('\n').length, 3)
  h.dispose()
  script('gh', 'echo "To get started with GitHub CLI, please run:  gh auth login" >&2; exit 4')
  const other = await hookah()
  assert.deepEqual(await other.get('repositories'), { items: [], reason: 'gh is not signed in on this computer: gh auth login' })
  other.dispose()
})
