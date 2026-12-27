import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { apply } from '../host/index.js'
import { holdFolder } from '../host/lock.js'
import { fakeCtx, tmp, wait } from './helpers.js'

/** Another process that holds the folder, as a second dsh does. */
async function other(root) {
  const child = spawn(process.execPath, ['--input-type=module', '-e', `import { holdFolder } from ${JSON.stringify(new URL('../host/lock.js', import.meta.url).href)}; holdFolder(${JSON.stringify(root)}); console.log('held'); setInterval(() => {}, 1000)`])
  await once(child.stdout, 'data')
  return child
}

test('one dsh per data folder: a second one says on the page who has it, and opens it once that one is gone (0051 row 6)', async () => {
  const root = tmp(), file = join(root, 'lock'), child = await other(root)
  const routes = {}, warned = []
  const ctx = fakeCtx({ webServer: { register: (r) => { routes[r.path] = r; return () => {} } }, logger: { warn: (m) => warned.push(m) } })
  try {
    apply(ctx, { root, lockAgainMs: 20 })
    assert.deepEqual(Object.keys(routes), ['/hookah/projects/state', '/hookah/projects/owners'], 'nothing else of projects runs')
    const reply = await routes['/hookah/projects/state'].resource()
    assert.equal(reply.status, 503)
    assert.match((await reply.json()).error, new RegExp(`^another dsh \\(process ${child.pid}\\) works with the projects in `))
    assert.deepEqual((await (await routes['/hookah/projects/owners'].resource()).json()).owners, {})
    assert.equal(warned.length, 1)
    await wait(100)
    assert.equal(JSON.parse(readFileSync(file, 'utf8')).pid, child.pid, 'asking again takes nothing')
  } finally { child.kill('SIGKILL') }
  await once(child, 'exit')
  for (let i = 0; i < 100 && routes['/hookah/projects/projects'] === undefined; i++) await wait(20)
  assert.equal((await routes['/hookah/projects/state'].resource(new Request('http://x/hookah/projects/state'))).status, 200)
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).pid, process.pid)
  ctx.dispose()
  assert.equal(existsSync(file), false, 'given back at the end')
})

test('a process number in use again holds nothing', async () => {
  const root = tmp(), child = await other(root), file = join(root, 'lock')
  try {
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), born: 'before the last start of the computer' }))
    assert.equal(holdFolder(root).holder, undefined)
  } finally { child.kill() }
})

test('a reload in the same dsh takes the lock over, and the copy it replaced leaves it alone', () => {
  const root = join(tmp(), 'new', 'folder'), before = holdFolder(root), after = holdFolder(root)
  before.release()
  assert.ok(existsSync(join(root, 'lock')))
  after.release()
  assert.equal(existsSync(join(root, 'lock')), false)
  writeFileSync(join(root, 'lock'), 'half a line')
  assert.equal(holdFolder(root).holder, undefined, 'an unreadable lock holds nothing')
})

test('a store that cannot be read gives the folder back', () => {
  const root = tmp()
  writeFileSync(join(root, 'store.json'), '{')
  assert.throws(() => apply(fakeCtx(), { root }))
  assert.equal(existsSync(join(root, 'lock')), false)
})
