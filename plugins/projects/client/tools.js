// The tools a coordinator can do without, in groups with a name (0165 row 12).

const GITHUB = 'mcp__github__', reads = /^mcp__github__((get|list|search|ui)_|.*_(read|get|list)$)/
/** By the first that takes a tool's name; its words are toolGroup_<id> and toolAbout_<id>. */
const GROUPS = [
  ['readGithub', name => reads.test(name)], ['changeGithub', name => name.startsWith(GITHUB)], ['artifacts', name => name.startsWith('Artifact')],
  ['dsh', name => /^(dsh_daemon|plugin|cordis)_/.test(name)], ['worktrees', name => name.endsWith('_worktree')], ['agents', name => /^(subagent_fork|summon_experts?)$/.test(name)],
  ['goals', name => /_goal$|^todo_/.test(name)], ['pictures', name => name === 'present' || name === 'read_image'], ['resources', name => name.includes('mcp_resource')],
]

/**
 * `names` that belong to a group, then other servers' tools by server, then what the owner hid by another name. Any
 * other tool is one a coordinator works with, and is not listed. `ours` are the groups that have words.
 * `listed` were hidden as the page opened: one switched on since stays, to be switched off again.
 */
export function toolGroups(names, hidden, listed = hidden) {
  const groups = new Map(GROUPS.map(([id]) => [id, []]))
  for (const name of [...new Set([...names, ...hidden, ...listed])].sort()) {
    const id = GROUPS.find(([, takes]) => takes(name))?.[0] ?? (/^mcp__(.+?)__/.exec(name)?.[1] ?? (hidden.includes(name) || listed.includes(name) ? 'others' : undefined))
    if (id !== undefined) groups.set(id, [...groups.get(id) ?? [], name])
  }
  return [...groups].filter(([, tools]) => tools.length > 0).map(([id, tools]) => ({ id, tools, ours: id === 'others' || GROUPS.some(([one]) => one === id) }))
}
