/** One dsh per data folder (0051 row 6): two would overwrite each other's store.json. */
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const alive = (pid) => {
  try { process.kill(pid, 0); return true } catch (error) { return error?.code === 'EPERM' }
}

/** When a process started, in a form that is the same each time it is asked; a number in use again has another one. */
function born(pid) {
  try {
    // ps works it out from the clock on Linux, a second off now and then; the kernel's own count is exact, per boot.
    if (process.platform === 'linux') return `${readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim()} ${readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').at(-1).split(' ')[19]}`
    return execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C', TZ: 'UTC' }, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch { return undefined }
}

/**
 * Hold `<root>/lock` for this process until released. A reload in the same process takes it over, and so does anyone
 * once the process that holds it is gone, however it ended.
 * ponytail: two dsh that find a dead one's lock in the same instant both get it; an OS file lock if that ever happens.
 * @param {string} root - the data folder, made when missing.
 * @returns {{ holder: number } | { release: () => void }} the process that holds it, or how to give it back.
 */
export function holdFolder(root) {
  const file = join(root, 'lock')
  const read = () => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return undefined } }
  const now = read()
  if (Number.isInteger(now?.pid) && now.pid !== process.pid && alive(now.pid) && born(now.pid) === now.born) return { holder: now.pid }
  mkdirSync(root, { recursive: true })
  const id = randomUUID()
  writeFileSync(file, JSON.stringify({ pid: process.pid, born: born(process.pid), id }))
  return { release() { if (read()?.id === id) rmSync(file, { force: true }) } }
}
