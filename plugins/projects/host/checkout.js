/** Keeping a repository's checkout level with its remote. */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

export function checkout(app) {
  const { ctx } = app

  const git = promisify(execFile)

  // ── Pull requests (0105) ──
  /** git or gh with no prompts, on the screen neither, through execFile and never a shell; model text is only an argument value or stdin (0105 row 2). */
  function quiet(file, args, { input, env, ...options } = {}) {
    const run = git(file, args, { timeout: 120_000, maxBuffer: 4 << 20, ...options, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: '', SSH_ASKPASS_REQUIRE: 'never', GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1', ...env } })
    run.child.stdin?.end(input)
    return run
  }

  /** git in `dir` with the repository's own programs off: a thread can write its Git directory, and a hook left there must not run outside its sandbox. */
  const bareGit = (dir, args, options) => quiet('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-C', dir, ...args], options)

  // ── The project folders' own checkouts (0146) ──
  // One folder at a time, as two folders may share a repository; a call joins the one for its folder that has not begun.
  // ponytail: one queue for every project, so a remote that does not answer holds the others up to 30 s; one per repository if that hurts.
  let freshenLast = Promise.resolve()
  const freshenNext = new Map()
  /**
   * Fetches the branch `dir` has checked out and fast-forwards the checkout when Git can without touching a local change
   * (0146 rows 1-2). Never throws. `from` is the commit a new thread starts from when the checkout stays behind, `line`
   * the sentence that says how the folder stands, `fresh` whether it has all of its upstream; {} when it follows nothing.
   */
  function freshen(dir) {
    let run = freshenNext.get(dir)
    if (run === undefined) {
      run = freshenLast.then(() => {
        freshenNext.delete(dir)
        return freshenNow(dir)
      })
      freshenNext.set(dir, run)
      freshenLast = run
    }
    return run
  }
  async function freshenNow(dir) {
    const run = async (args, options) => (await bareGit(dir, args, { env: { LC_ALL: 'C' }, ...options })).stdout.trim()
    const why = (error) => {
      const said = String(error?.stderr ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
      const line = said.find((l) => /^(error|fatal): /.test(l)) ?? said[0] ?? (error?.killed ? 'Git did not answer in time' : String(error?.message ?? error).split('\n')[0])
      return line.replace(/^(error|fatal): /, '').replace(/[:.]$/, '')
    }
    const behind = (line, rest = {}) => {
      ctx.logger?.warn?.(`hookah-projects: ${line}`)
      return { ...rest, fresh: false, line }
    }
    let head, ref, remote, remoteRef
    try {
      head = await run(['symbolic-ref', 'HEAD'])
      ;[ref, remote, remoteRef] = (await run(['for-each-ref', '--format=%(upstream) %(upstream:remotename) %(upstream:remoteref)', head])).split(' ')
    } catch {
      return {}
    }
    if (!remoteRef || remote === '.') return {}
    const branch = head.replace('refs/heads/', '')
    const upstream = ref.replace('refs/remotes/', '')
    try {
      await run(['fetch', '--no-tags', '--no-recurse-submodules', '--no-write-fetch-head', '--no-auto-maintenance', remote, `+${remoteRef}:${ref}`], { timeout: 30_000 })
      // The owner may have switched branches while it fetched: only the branch that follows this upstream is moved to it.
      if (await run(['symbolic-ref', 'HEAD']).catch(() => undefined) !== head) return freshenNow(dir)
      const [own, missing] = (await run(['rev-list', '--left-right', '--count', `HEAD...${ref}`])).split('\t').map(Number)
      if (own > 0 && missing > 0) return behind(`${dir} has commits of its own and lacks some of ${upstream}, so it stays as it is; new threads start from ${branch}.`)
      if (missing > 0) {
        const from = await run(['rev-parse', ref])
        try {
          // Flags over the owner's own merge settings; an ignored file, which Git would overwrite, counts as a local one.
          // Never stopped by a timeout, which could leave the files half moved.
          await run(['merge', '--ff-only', '--no-squash', '--no-autostash', '--no-overwrite-ignore', '--quiet', from], { timeout: 0 })
        } catch (error) {
          return behind(`${dir} stays behind ${upstream}: ${why(error)}. New threads start from ${upstream} (${from.slice(0, 7)}).`, { from })
        }
      }
      return { fresh: true, line: `${dir} is at ${branch} ${(await run(['rev-parse', 'HEAD'])).slice(0, 7)} and has all of ${upstream}.` }
    } catch (error) {
      return behind(`${dir} could not be brought up to date: ${why(error)}. New threads start from ${branch} as it is.`)
    }
  }

  Object.assign(app, {
    git, quiet, bareGit, freshen,
  })
}
