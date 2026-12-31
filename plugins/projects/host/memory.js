/** A project's memory and rules: what a new session is given, and the tools that read and write them. */
import { appendFileSync, constants, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import {
  MEMORY_READ_TOOL, MEMORY_REWRITE_TOOL, MEMORY_SOURCES, MEMORY_TOOL, PROPOSE_RULE_TOOL, REVIEW_RULES_MAX, STRING_OUTPUT, userMessage,
} from './common.js'
import { threadProtocol } from './prompts.js'
import {
  addOlder, checkTopic, contractText, cutMemory, datedLine, memoryLines, memoryPage, memoryPath, newestMemory, normalizeRule, projectForCwd, projectHome, ruleKey, searchMemory, splitTopic, writeAtomic,
} from './store.js'

export function memory(app) {
  const { ctx, cfg, store } = app

  async function memoryText(project) {
    let text
    try {
      text = await readFile(memoryPath(cfg.root, project), 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return undefined
      throw error
    }
    text = text.trim()
    if (text === '') return undefined
    text = newestMemory(text, cfg.memoryMaxChars)
    return `<project-memory project="${project.name}">\n${text}\n</project-memory>`
  }

  /** A project's standing rules file, which only the owner writes (0111 row 5). */
  const rulesPath = (project) => join(projectHome(cfg.root, project), 'rules.md')
  /** The memory tools append to the memory file, so it is never the rules file. */
  const checkMemoryPath = (project, memory) => {
    if (resolve(memoryPath(cfg.root, { ...project, memory })) === resolve(rulesPath(project))) throw new Error('memory path cannot be the standing rules file')
  }
  /** The rules as written, trimmed; '' when there are none. */
  const readRules = (project) => readMemory(rulesPath(project))?.trim() ?? ''
  /** The state route's copy of a project's rules: read again only when rules.md's mtime or size changed, '' when unreadable (0111 row 5). */
  const rulesSeen = new Map()
  function polledRules(project) {
    try {
      const { mtimeMs, size } = statSync(rulesPath(project))
      const seen = rulesSeen.get(project.id)
      if (seen?.mtimeMs === mtimeMs && seen.size === size) return seen.text
      const text = readRules(project)
      rulesSeen.set(project.id, { mtimeMs, size, text })
      return text
    } catch {
      return ''
    }
  }

  function giveMemory() {
    // Rules, then memory, once per fresh context, in one message so their order holds (0111 row 7); a resumed session
    // already holds them in its log.
    ctx.on('agent/created', async ({ agent, source }) => { if (MEMORY_SOURCES.has(source)) for (const message of await rulesOf(agent)) agent.inject(message) })
  }
  /** Rules, memory, and a thread's protocol and contract, once more after a summary; the gate of steps comes before it. */
  function giveAfterSummary() {
    // DSH's summary drops them, whoever asked for it, and creates no agent that would get them anew: the next step brings
    // them, before what it reads anyway. Injected, they could cost a finished turn one more call (0173 p1).
    ctx.on('session/event', (session, event) => {
      if (event.type === 'compaction/end' && event.data?.error === undefined) dropped.add(session.id)
    })
    ctx.on('agent/pre-step', async (payload, next) => {
      const decision = await next(), id = payload.agent?.id
      if (decision?.kind !== 'enter' || !dropped.has(id) || (payload.step === 1 && decision.messages.length === 0)) return decision
      dropped.delete(id)
      return { ...decision, messages: [...await droppedRules(payload.agent), ...decision.messages] }
    })
  }
  // ponytail: in memory only; a restart between a summary and the next step leaves the rules out until the next summary.
  /** Sessions whose last summary dropped their rules. */
  const dropped = new Set()
  async function droppedRules(agent) {
    const thread = store.data.threads[agent.id], project = store.data.projects[thread?.projectId]
    const own = project === undefined || thread.removedAt !== undefined ? []
      : [userMessage([threadProtocol(project, thread, app.pullsOn(project)), contractText(thread.contract)].filter(Boolean).join('\n\n'), 'projects-protocol')]
    return [...own, ...await rulesOf(agent)]
  }
  /** A project's rules and memory as one message, or none, for a session in its folder. */
  async function rulesOf(agent) {
    const project = projectForCwd(store.data.projects, app.cwdOf(agent.session), app.homeOf)
    if (project === undefined) return []
    // Each read fails alone: unreadable rules still let the memory in, and the other way round.
    const blocks = []
    try {
      const rules = readRules(project)
      if (rules) blocks.push(`<project-rules project="${project.name}">\n${cutMemory(rules, cfg.rulesMaxChars, 'rules')}\n</project-rules>`)
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: rules of ${project.id} not injected into ${agent.id}: ${error?.message ?? error}`)
    }
    try {
      const memory = await memoryText(project)
      if (memory !== undefined) blocks.push(memory)
    } catch (error) {
      ctx.logger?.warn?.(`hookah-projects: memory of ${project.id} not injected into ${agent.id}: ${error?.message ?? error}`)
    }
    return blocks.length > 0 ? [userMessage(blocks.join('\n\n'), 'projects-memory')] : []
  }

  function setMemory(project, text) {
    const file = memoryPath(cfg.root, project)
    const written = cutMemory(text, cfg.memoryMaxChars)
    writeAtomic(file, `${written}\n`)
    memoryWritten(project, written.trim().length, false)
    const cut = text.length > cfg.memoryMaxChars ? `, cut at ${cfg.memoryMaxChars} characters` : ''
    return `memory of ${project.id} replaced at ${file}${cut}`
  }

  /**
   * Read and write in one synchronous step, so appends in this process never interleave. With topic, the line goes to
   * <topic>.md beside MEMORY.md, and a new topic is first named in MEMORY.md (0111 row 6): index first, so a crash
   * between the two leaves at worst a repeated index line, never a topic the index does not name.
   */
  function appendMemory(project, text, topic, source) {
    // The coordinator's lines name where each fact comes from; the owner's slash command writes none (0122 row 12).
    if (source !== undefined) text = `${text} (source: ${source})`
    const index = memoryPath(cfg.root, project)
    const file = topic === undefined ? undefined : topicPath(index, topic)
    const addLine = (file, line) => {
      const current = readMemory(file)
      const next = `${current ?? ''}${!current || current.endsWith('\n') ? '' : '\n'}${line}\n`
      writeAtomic(file, next)
      return next.trim().length
    }
    const over = (length) => length <= cfg.memoryMaxChars ? '' : `; the file is ${length} characters, past memoryMaxChars (${cfg.memoryMaxChars}): sessions receive its newest lines up to that length, and read the older ones with ${MEMORY_READ_TOOL}`
    const addIndex = (line) => {
      const length = addLine(index, line)
      memoryWritten(project, length, true)
      return over(length)
    }
    if (file === undefined) return `appended to the memory of ${project.id} at ${index}${addIndex(datedLine(text))}`
    const named = readMemory(file)?.trim() ? '' : `; topic ${topic} is new, so ${index} now names it${addIndex(datedLine(`topic ${topic}: ${text}`))}`
    addLine(file, datedLine(text))
    return `appended to memory topic ${topic} of ${project.id} at ${file}${named}${moveOlder(index, topic, file)}`
  }

  /**
   * Move a long topic's oldest lines to the end of its archive file, unchanged; the archive is written first, so a crash
   * between the two repeats lines and loses none (0175 row 7). Returns what the append's reply adds (row 8).
   */
  function moveOlder(index, topic, file) {
    const split = splitTopic(readMemory(file))
    if (split === undefined) return ''
    const older = olderPath(index, topic)
    // The line is stored already: a failure here must not have it appended a second time.
    try {
      writeAtomic(older, addOlder(readMemory(older) ?? '', split.older))
      writeAtomic(file, split.text)
    } catch (error) {
      return `; its older lines could not be moved aside: ${error.message}`
    }
    const n = memoryLines(split.older.join('\n')).length
    return `; ${n} older ${n === 1 ? 'line' : 'lines'} moved to ${older}, where search still finds them`
  }

  /**
   * MEMORY.md was written at `length` characters. Below 75% of memoryMaxChars the consolidation request is cleared, so a
   * later crossing asks again; at or above it, an append asks the live coordinator once, recorded before it is sent (0111 row 8).
   */
  function memoryWritten(project, length, append) {
    if (length < Math.floor(0.75 * cfg.memoryMaxChars)) {
      if (project.memoryConsolidation === undefined) return
      delete project.memoryConsolidation
      store.save()
      return
    }
    if (!append || project.memoryConsolidation !== undefined || app.liveCoordinator(project) === undefined || ctx.get('sessionController') === undefined) return
    project.memoryConsolidation = 'asked'
    store.save()
    store.flush()
    app.tellCoordinator(project, `Project memory is ${length} of ${cfg.memoryMaxChars} characters. Consolidate it: read it with ${MEMORY_READ_TOOL}, then replace it with ${MEMORY_REWRITE_TOOL}: merge repeated facts, drop facts that later lines replace, and move detail into topics, keeping one dated line per durable fact.`, 'memory')
  }

  /**
   * Replace MEMORY.md or one topic whole, after copying the old file into the archive; the archive is never deleted
   * (0111 rows 9-10). One synchronous step, so no append interleaves.
   */
  function rewriteMemory(project, text, topic, retired = []) {
    const index = memoryPath(cfg.root, project)
    const file = topic === undefined ? index : topicPath(index, topic)
    const next = text.trim()
    if (next === '') throw new Error('text must be non-empty')
    const old = readMemory(file)
    // A blank file is no memory yet, as a blank topic is a new one (0111 row 6).
    if (!old?.trim()) throw new Error(topic === undefined ? `project ${project.id} has no memory yet; start it with ${MEMORY_TOOL}` : `no memory topic ${topic}; start it with ${MEMORY_TOOL}`)
    if (topic === undefined && next.length > cfg.memoryMaxChars) throw new Error(`memory rewrite is ${next.length} characters; keep it under ${cfg.memoryMaxChars}`)
    // No line leaves the file unaccounted for: each is kept as it is, or retired with why (0122 row 14).
    if (!Array.isArray(retired) || !retired.every((e) => typeof e?.line === 'string' && e.line.trim() !== '' && typeof e.why === 'string' && e.why.trim() !== '')) {
      throw new Error('retired must be a list of { line, why }, both non-empty')
    }
    const lines = (t) => t.split('\n').map((line) => line.trim()).filter((line) => line !== '')
    const kept = new Set(lines(next))
    const why = new Map(retired.map((entry) => [entry.line.trim(), entry.why]))
    const dropped = [...new Set(lines(old))].filter((line) => !kept.has(line))
    const unaccounted = dropped.filter((line) => !why.has(line))
    if (unaccounted.length > 0) {
      throw new Error([`memory rewrite refused: ${unaccounted.length} lines of the current file are neither kept nor retired:`, ...unaccounted.slice(0, 10), 'Keep each one as it is, or list it under retired with why.'].join('\n'))
    }
    const folder = join(dirname(index), 'archive')
    const archive = archiveMemory(file, folder, topic ?? basename(index).replace(/\.md$/, ''))
    writeAtomic(file, `${next}\n`)
    // Each retired line is kept with its reason; a retired entry naming no dropped line is ignored (0122 row 15).
    const log = join(folder, 'retired.md')
    app.count(project, 'memoryRewrites')
    app.count(project, 'linesRetired', dropped.length)
    store.save()
    if (topic === undefined) memoryWritten(project, next.length, false)
    if (dropped.length > 0) appendFileSync(log, dropped.map((line) => `${datedLine(`${line} — ${why.get(line)}`)}\n`).join(''))
    // A topic the index stops naming is never named again by an append (0111 row 6): say so, so it can be put back.
    const unnamed = topic === undefined ? memoryTopics(index).filter((name) => !next.includes(`topic ${name}:`)) : []
    return `memory rewritten: ${old.trim().length} → ${next.length} characters; the previous version is at ${archive}`
      + (dropped.length === 0 ? '' : `; ${dropped.length} lines retired, logged in ${log}`)
      + (unnamed.length === 0 ? '' : `; MEMORY.md no longer names topics ${unnamed.join(', ')}: add a line 'topic <name>: …' for each to keep it listed`)
  }

  /** Copy `file` to <folder>/<name>-<YYYYMMDDTHHMMSSZ>.md, never over an earlier copy: a second in one second gets -2. */
  function archiveMemory(file, folder, name) {
    mkdirSync(folder, { recursive: true })
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
    for (let n = 1; ; n++) {
      const target = join(folder, `${name}-${stamp}${n > 1 ? `-${n}` : ''}.md`)
      try {
        copyFileSync(file, target, constants.COPYFILE_EXCL)
        return target
      } catch (error) {
        if (error?.code !== 'EEXIST') throw error
      }
    }
  }

  /** Write the owner's standing rules, or remove them with an empty text (0111 rows 5, 7). */
  function setRules(project, text) {
    const file = rulesPath(project)
    if (text.trim() === '') {
      rmSync(file, { force: true })
      return `rules of ${project.id} removed`
    }
    writeAtomic(file, `${text.trim()}\n`)
    const length = text.trim().length
    const over = length <= cfg.rulesMaxChars ? '' : `; the file is ${length} characters, past rulesMaxChars (${cfg.rulesMaxChars}): sessions receive its first ${cfg.rulesMaxChars}`
    return `rules of ${project.id} saved at ${file}${over}`
  }

  /** A memory file's text, or undefined when it does not exist. */
  function readMemory(file) {
    try {
      return readFileSync(file, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }

  /** The coordinator's write half of project memory: append only, so no agent can erase it. */
  function memoryTool(project) {
    return {
      name: MEMORY_TOOL,
      description: `Append one dated line to the memory of project ${project.name}. MEMORY.md, which every new session in the project receives, keeps one short line per durable fact later threads need, not progress. Put detail under a topic: the line goes to that topic's file, which sessions read on demand with ${MEMORY_READ_TOOL}, and the first line under a new topic also adds one line naming it to MEMORY.md. Keep only what neither a spec nor the code holds: the owner's preferences, facts that span repositories, approaches tried and rejected, and lessons a passing check proved. Do not log each step of a pull request or a thread; write one line when it settles.`,
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'The fact to record, as one line; line breaks become spaces.' },
          topic: { type: 'string', description: 'A topic name (1-40 lowercase letters, digits or hyphens, not rules); leave it out for MEMORY.md.' },
          source: { type: 'string', description: "Where the fact comes from: owner, a spec row (0021#16), a thread's branch, or a commit." },
        },
        required: ['text', 'source'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args) {
        if (typeof args?.text !== 'string' || args.text.trim() === '') throw new Error('text must be a non-empty string')
        if (typeof args.source !== 'string' || args.source.trim() === '') throw new Error('source must be a non-empty string')
        return appendMemory(app.projectOf(project.id), args.text, args.topic || undefined, args.source.trim())
      },
    }
  }

  /** The coordinator's consolidation of project memory (0111 rows 9-10). */
  function memoryRewriteTool(project) {
    return {
      name: MEMORY_REWRITE_TOOL,
      description: `Replace the memory of project ${project.name}, or one topic's file, with a consolidated text. Read it with ${MEMORY_READ_TOOL} first; merge repeated facts, drop facts that later lines replace, and move detail into topics, keeping one dated line per durable fact in MEMORY.md, which must stay within ${cfg.memoryMaxChars} characters, and one 'topic <name>: …' line naming each topic. Each line of the current file is either kept as it is or listed under retired with why. The previous version is archived, never lost.`,
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'The whole new file.' },
          topic: { type: 'string', description: 'An existing topic to rewrite; leave it out for MEMORY.md.' },
          retired: {
            type: 'array',
            description: 'Each line of the current file the new text does not keep as it is, with why: what it merged into, or why it no longer holds.',
            items: {
              type: 'object',
              properties: { line: { type: 'string', description: 'The line as it is in the current file.' }, why: { type: 'string' } },
              required: ['line', 'why'],
              additionalProperties: false,
            },
          },
        },
        required: ['text'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args) {
        if (typeof args?.text !== 'string') throw new Error('text must be non-empty')
        return rewriteMemory(app.projectOf(project.id), args.text, args.topic || undefined, args.retired ?? [])
      },
    }
  }

  /**
   * Every session in a project's folder reads its memory or one topic, page by page, or searches it (0111 rows 3-4, 0175
   * rows 1-6). For a coordinator and the owner's own session a search looks through past sessions too (0176 row 2).
   */
  function memoryReadTool(project, agent) {
    return {
      name: MEMORY_READ_TOOL,
      description: `Read the memory of project ${project.name}. With no topic: MEMORY.md, including older lines your copy at the start of this session may have left out. With topic: that topic's file. A long file is given a page at a time, the newest page first; within a page the newest line is the last. To look something up, such as a pull request or a file, use search instead of reading.${app.hearsSessions(agent, project) ? ' A search without a topic also returns excerpts of what the owner and agents said about it in past sessions; an old statement may have been decided anew since.' : ''}`,
      parameters: {
        type: 'object',
        properties: {
          topic: { type: 'string', description: 'A topic name; leave it out for MEMORY.md, or to search everything.' },
          search: { type: 'string', description: 'Words to look for: returns the lines that have all of them, in every topic and the archive, or in the topic given.' },
          before: { type: 'integer', description: 'The page of lines before this line number.' },
        },
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args, exec) {
        const current = app.projectOf(project.id)
        const topic = args?.topic || undefined
        const index = memoryPath(cfg.root, current)
        const file = topic === undefined ? index : topicPath(index, topic)
        const { search, before } = args ?? {}
        if (search !== undefined && search !== null && typeof search !== 'string') throw new Error('search must be a string')
        // A model may fill an optional field with nothing: '', null and 0 are none.
        if (before && !(Number.isInteger(before) && before > 0)) throw new Error('before must be a whole number from 1')
        if (search?.trim() && before) throw new Error('give search or before, not both')
        const text = readMemory(file)
        const archived = topic === undefined ? undefined : readOlder(index, topic)
        if (search?.trim() && (topic === undefined || text !== undefined || archived !== undefined)) {
          const name = topic ?? 'MEMORY'
          const names = topic === undefined ? memoryTopics(index) : []
          // The archive first: of one day, what stands later in this list comes earlier in the reply.
          const lines = searchMemory([
            ...(topic === undefined ? memoryTopics(olderPath(index, '')) : [topic]).map((name) => ({ name: `${name}, archived`, text: readOlder(index, name) })),
            ...names.map((name) => ({ name, text: readMemory(topicPath(index, name)) })), { name, text },
          ], search)
          const sessions = topic === undefined && app.hearsSessions(agent, project) ? await app.searchSaid(current, agent.id, search, exec?.signal) : ''
          return sessions === '' ? lines : `${lines}\n\n${sessions}`
        }
        if (text?.trim()) {
          return memoryPage(text, { before: before || undefined, archived: memoryLines(archived).length })
        }
        if (topic === undefined) return `project ${current.id} has no memory yet`
        if (archived !== undefined) return `memory topic ${topic} is empty; its older lines are in the archive, find them with search`
        if (text !== undefined) return `memory topic ${topic} is empty`
        return `no memory topic ${topic}; topics: ${memoryTopics(index).join(', ') || 'none'}`
      },
    }
  }
  /** A topic's file, <topic>.md beside MEMORY.md; checked before any file is touched, and never the index itself (0111 row 4). */
  const topicPath = (index, topic) => {
    if (`${checkTopic(topic)}.md` === basename(index).toLowerCase()) throw new Error(`topic ${topic} is the memory file itself; choose another name`)
    return join(dirname(index), `${topic}.md`)
  }
  /** Where a topic's lines go when it grows too long: a folder of its own, so no topic name meets a copy or retired.md (0175 row 5). */
  const olderPath = (index, topic) => join(dirname(index), 'archive', 'older', `${topic}.md`)
  /** A topic's archived lines; one archive file that cannot be read does not take the rest of the memory with it. */
  const readOlder = (index, topic) => {
    try {
      return readMemory(olderPath(index, topic))
    } catch (error) {
      ctx.logger?.warn?.(`archived memory of topic ${topic} not read: ${error.message}`)
    }
  }
  /** The memory file and its topics as they stand, each with its text: { path, most, files: [{ name, text }] }. */
  function memoryFiles(project) {
    const index = memoryPath(cfg.root, project)
    const files = [[basename(index), index], ...memoryTopics(index).map((topic) => [`${topic}.md`, topicPath(index, topic)])]
    return { path: index, most: cfg.memoryMaxChars, files: files.map(([name, file]) => ({ name, text: readMemory(file)?.trim() })).filter(({ text }) => text) }
  }
  /** The topic files beside MEMORY.md: the folder's other .md files whose names are topics. */
  const memoryTopics = (index) => {
    try {
      return readdirSync(dirname(index)).filter((name) => name.endsWith('.md') && name.toLowerCase() !== basename(index).toLowerCase()).map((name) => name.slice(0, -3))
        .filter((name) => { try { return checkTopic(name) } catch { return false } }).sort()
    } catch (error) {
      if (error?.code === 'ENOENT') return []
      throw error
    }
  }

  /** A rule the coordinator proposes, for every thread or for every review; only the owner's Add makes it one (0140 rows 1-5, 0149 rows 1-2). */
  function proposeRuleTool(project) {
    return {
      name: PROPOSE_RULE_TOOL,
      description: `Propose a rule for project ${project.name}: a standing rule for every later session, when the reports of two or more threads show the same setup step, trap or fix; or, with for set to reviews, a question for every later review, when a review missed a defect. The owner adds or dismisses it in the panel; nothing reaches the rules until they add it.`,
      parameters: {
        type: 'object',
        properties: {
          rule: { type: 'string', description: 'The rule as a thread, or a reviewer, should read it, in one or two sentences; at most 600 characters.' },
          for: { type: 'string', enum: ['threads', 'reviews'], description: 'Who reads it: threads (the default), or reviews.' },
          threads: { type: 'array', items: { type: 'string' }, description: 'The session ids of 2 to 10 of this project\'s threads whose reports show it; for a review rule, of 1 to 10 whose review missed it.' },
          why: { type: 'string', description: 'What happened in those threads; at most 1000 characters.' },
        },
        required: ['rule', 'threads', 'why'],
        additionalProperties: false,
      },
      output: STRING_OUTPUT,
      async execute(args) {
        const stored = app.projectOf(project.id)
        const reader = args?.for ?? 'threads'
        if (reader !== 'threads' && reader !== 'reviews') throw new Error('for must be threads or reviews')
        const rule = typeof args?.rule === 'string' ? args.rule.trim() : ''
        const why = typeof args?.why === 'string' ? args.why.trim() : ''
        if (rule === '' || rule.length > 600) throw new Error('rule must be 1 to 600 characters')
        if (why === '' || why.length > 1000) throw new Error('why must be 1 to 1000 characters')
        const threads = Array.isArray(args?.threads) ? [...new Set(args.threads)] : []
        for (const id of threads) {
          const thread = typeof id === 'string' ? store.data.threads[id] : undefined
          // A removed project's threads stay in the store; they are not this project's (0140 p1#7).
          if (thread?.projectId !== project.id || thread.removedAt !== undefined) throw new Error(`${id} is not a thread of project ${stored.name}`)
        }
        if (reader === 'reviews' && threads.length === 0) throw new Error('a review rule needs a thread whose review missed it')
        if (reader === 'threads' && threads.length < 2) throw new Error('a rule needs two or more threads that show it')
        if (threads.length > 10) throw new Error('name at most 10 threads')
        const text = normalizeRule(rule)
        const key = ruleKey({ rule, for: reader })
        if (normalizeRule(reader === 'reviews' ? stored.reviewRules : readRules(stored)).includes(text)) throw new Error(`the ${reader === 'reviews' ? 'review' : 'standing'} rules already say this`)
        const pending = stored.ruleProposals ?? []
        if (pending.some((p) => ruleKey(p) === key)) throw new Error('this rule is already proposed')
        if ((stored.ruleDismissed ?? []).includes(key)) throw new Error('the owner dismissed this rule')
        if (pending.length >= 5) throw new Error('5 rules already wait for the owner')
        const id = (stored.ruleNext ?? 1)
        stored.ruleNext = id + 1
        stored.ruleProposals = [...pending, { id, rule, why, threads, at: Date.now(), by: stored.coordinatorSessionId, ...(reader === 'reviews' ? { for: reader } : {}) }]
        app.count(stored, 'rulesProposed')
        store.save()
        const next = reader === 'threads' ? 'Until then, keep giving threads what they need in their tasks.'
          : `Once added, every review brief carries it.${stored.reviewRules === undefined ? '' : ` The review rules so far:\n${stored.reviewRules}`}`
        return `Proposed rule ${id}; the owner adds or dismisses it in the panel. ${next}`
      },
    }
  }

  /** The owner's answer to a proposed rule: add appends it to rules.md, dismiss drops it for good (0140 rows 1, 9). */
  function answerRule(body) {
    const project = app.projectOf(app.projectIdRequest(body))
    const proposal = (project.ruleProposals ?? []).find((p) => p.id === body?.id)
    if (proposal === undefined) throw new Error(`no proposed rule ${body?.id}`)
    const forReviews = proposal.for === 'reviews'
    if (body.action === 'add' && forReviews) {
      const next = [project.reviewRules, proposal.rule].filter(Boolean).join('\n\n')
      if (next.length > REVIEW_RULES_MAX) throw new Error(`the review rules would pass ${REVIEW_RULES_MAX} characters; shorten them in Settings first`)
      project.reviewRules = next
      app.count(project, 'rulesAdded')
    } else if (body.action === 'add') {
      const rules = readRules(project)
      const next = rules === '' ? proposal.rule : `${rules}\n\n${proposal.rule}`
      if (next.length > cfg.rulesMaxChars) throw new Error(`the standing rules would pass ${cfg.rulesMaxChars} characters; shorten them in Settings first`)
      setRules(project, next)
      app.count(project, 'rulesAdded')
    } else if (body.action === 'dismiss') {
      project.ruleDismissed = [...(project.ruleDismissed ?? []), ruleKey(proposal)].slice(-100)
      app.count(project, 'rulesDismissed')
    } else throw new Error('action must be add or dismiss')
    project.ruleProposals = project.ruleProposals.filter((p) => p !== proposal)
    if (project.ruleProposals.length === 0) delete project.ruleProposals
    store.save()
    return `rule ${proposal.id} ${body.action === 'add' ? `added to the ${forReviews ? 'review' : 'standing'} rules` : 'dismissed'}`
  }

  Object.assign(app, {
    checkMemoryPath, polledRules, setMemory, appendMemory, setRules, memoryTool, memoryRewriteTool, memoryReadTool, proposeRuleTool,
    answerRule, giveMemory, giveAfterSummary, memoryFiles,
  })
}
