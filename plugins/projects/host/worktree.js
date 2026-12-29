/**
 * dsh's own worktree plugin under a name of ours. dsh's forge bundle brings the same row; with one name in both, dsh
 * took forge's for ours after switching this package off, and refused to update or remove it ("still uses this
 * bundle's components"). The id stays the same, so that one of the two runs.
 */
import { createRequire } from 'node:module'

const { dshImport } = createRequire(import.meta.url)('../../ui/host/copies.cjs')

export default (await import(dshImport('@deepseek-ai/dsh-experimental-worktree'))).default
