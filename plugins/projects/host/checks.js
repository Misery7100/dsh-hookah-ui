/** The project's check command, run before a thread's done report counts. */
import { checkOf, userMessage } from './common.js'
import { failurePacket, reportStatus } from './store.js'

export function checks(app) {
  const { ctx, cfg, store } = app

  /**
   * The done gate (0116): when a thread is about to end a turn whose last text reports done, run its folder's check
   * command, and send a failure back into the same turn. A turn runs the check at most checkRetries + 1 times; the
   * last result goes into its report. Per thread: { turn, runs, result } of the current turn.
   */
  const gates = new Map()

  function guardStops() {
    ctx.on('agent/turn-stopping', async ({ agent, turn, signal }) => {
      const thread = store.data.threads[agent.id]
      if (thread === undefined || thread.removedAt !== undefined) return
      // Only the owner's stored command ever reaches the shell (0116 row 1).
      const command = checkOf(store.data.projects[thread.projectId], thread.dir)
      if (command === undefined || reportStatus(app.lastText.get(agent.id)) !== 'done') return
      let gate = gates.get(agent.id)
      if (gate?.turn !== turn) gates.set(agent.id, gate = { turn, runs: 0 })
      if (gate.runs > cfg.checkRetries) return
      // A change to the files the check depends on stops it before it runs (0134 row 3).
      const edited = await checkFilesEdited(agent.id, thread)
      // Stopped and aborted: nothing recorded or sent, as an aborted run (0134 p1#8).
      if (edited !== undefined && signal?.aborted) return
      const result = edited === undefined ? await runCheck(agent, thread, command, signal)
        : { status: 'failed', command, edited, exit: '[not run: check files edited]', output: `Check files edited: ${edited.join(', ')}` }
      if (result === undefined) return
      gate.runs += 1
      gate.result = result
      if (result.status !== 'not-run') {
        // The commit a run tested, when nothing uncommitted rode along; a stopped check ran nothing (0136 row 1).
        const head = edited === undefined ? await cleanHead(thread.worktree) : undefined
        thread.check = { at: Date.now(), passed: result.status === 'passed', exitCode: result.exitCode, ...(edited === undefined ? {} : { edited }), ...(head === undefined ? {} : { head }) }
        store.save()
      }
      if (result.status === 'failed' && gate.runs <= cfg.checkRetries) {
        // The done that failed is spent: only text the thread writes after this counts for the next stop.
        app.lastText.delete(agent.id)
        app.count(store.data.projects[thread.projectId], 'checkRetries')
        store.save()
        agent.steer(userMessage((edited !== undefined ? [
          "Hookah did not run this project's check: the change edits files the check depends on.",
          `Files: ${edited.join(', ')}`,
          // checkout of a file the thread created fails and restores none of the others (0134 p1#2).
          `They are the owner's. Make them match the base commit again: git diff ${thread.baseCommit} -- ${edited.join(' ')} shows what changed; delete any of them that is new.`,
          'Then end your turn with Status: done again.',
          'If the task needs them changed, end your turn with Status: blocked and say why.',
        ] : [
          "Hookah ran this project's check, and it failed, so the task is not done yet.",
          `Command: ${command}`, `In: ${thread.worktree}`, result.exit, result.output,
          'Fix the cause, then end your turn with Status: done again.',
          'If the check contradicts the task, end your turn with Status: blocked and say what contradicts it.',
        ]).join('\n'), 'projects-check'))
      }
    })
  }

  /**
   * Run a check through DSH's shell, in the thread's worktree under its session's sandbox, never node:child_process
   * (0116 row 4). Undefined when the turn was aborted: nothing is recorded or sent.
   */
  async function runCheck(agent, thread, command, signal) {
    const shell = ctx.get('shell')
    if (shell === undefined) return { status: 'not-run', command, reason: 'no shell service' }
    let result
    try {
      const sandboxPolicy = ctx.get('sandboxPolicy')?.resolve({ session: agent.session })
      // The base commit is Hookah's own value, never model text (0122 row 23, 0116 row 1).
      const env = thread.baseCommit === undefined ? undefined : { HOOKAH_BASE_COMMIT: thread.baseCommit }
      const run = await shell.execute(shell.resolve({ command, workdir: thread.worktree, timeoutMs: cfg.checkTimeoutMs, signal, sandboxPolicy, env }))
      result = await run.result()
    } catch (error) {
      if (signal?.aborted) return undefined
      return { status: 'not-run', command, reason: error?.message ?? String(error) }
    }
    if (result.aborted || signal?.aborted) return undefined
    const exit = result.timedOut ? `[timed out after ${result.timeoutMs} ms]` : result.signal ? `[killed by ${result.signal}]` : `[exit code: ${result.exitCode}]`
    // Its failing lines and last lines, at most 2000 characters (0122 row 11).
    const output = failurePacket(result.stdout?.text ?? '', result.stderr?.text ?? '')
    return { status: result.exitCode === 0 && !result.timedOut ? 'passed' : 'failed', command, exitCode: result.exitCode, exit, output }
  }

  /** A worktree's HEAD when git status --porcelain prints nothing; a dirty worktree or a failing git gives undefined (0136 row 1). */
  async function cleanHead(worktree) {
    try {
      if ((await app.quiet('git', ['-C', worktree, 'status', '--porcelain'], { timeout: 10_000 })).stdout.trim() !== '') return undefined
      return (await app.quiet('git', ['-C', worktree, 'rev-parse', 'HEAD'], { timeout: 10_000 })).stdout.trim() || undefined
    } catch {
      return undefined
    }
  }

  /** Whether a commit is HEAD or an ancestor of it in the worktree; a failing git counts as no (0137 row 4). */
  async function isAncestor(worktree, commit) {
    try {
      await app.quiet('git', ['-C', worktree, 'merge-base', '--is-ancestor', commit, 'HEAD'], { timeout: 10_000 })
      return true
    } catch {
      return false
    }
  }

  /**
   * The folder's check files a done thread changed and its contract's scope does not name (0134 row 3); undefined when
   * there are none, or when they cannot be listed, which is logged and lets the check run as before (row 4).
   */
  async function checkFilesEdited(sessionId, thread) {
    const globs = store.data.projects[thread.projectId]?.checkFiles?.[thread.dir]
    if (!(globs?.length > 0)) return undefined
    try {
      const edited = (await app.changedFiles(thread, false)).filter((file) => app.matchesAny(file, globs) && !app.matchesAny(file, thread.contract?.scope ?? []))
      return edited.length > 0 ? edited : undefined
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: check files of ${sessionId} not listed, the check runs as before: ${error?.message ?? error}`)
    }
  }

  Object.assign(app, {
    gates, cleanHead, isAncestor, guardStops,
  })
}
