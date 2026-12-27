// Finds the running dsh's packages without a path recorded at build time
// (spec 0007 rows 1-2). CommonJS, so cordis.patch.yml's !!js guards can
// require it synchronously.
const { existsSync, readFileSync, realpathSync } = require('node:fs')
const { dirname, join } = require('node:path')
const { pathToFileURL } = require('node:url')

/** Folder of dsh package `name` (e.g. '@deepseek-ai/schemastery') in the running dsh's tree, or null. */
function dshPackage(name, from = process.argv[1]) {
  let dir
  try { dir = dirname(realpathSync(from)) } catch { return null }
  for (;;) {
    const folder = join(dir, 'node_modules', name)
    if (existsSync(join(folder, 'package.json'))) return folder
    if (dirname(dir) === dir) return null
    dir = dirname(dir)
  }
}

const version = folder => JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')).version

/** The installed version of @deepseek-ai/<pkg> in the running dsh, or null. */
function installed(pkg, from) {
  const folder = dshPackage(`@deepseek-ai/${pkg}`, from)
  try { return folder && version(folder) } catch { return null }
}

const upstream = pkg => JSON.parse(readFileSync(join(__dirname, '../forks', pkg, 'upstream.json'), 'utf8'))

/** The dsh version forks/<pkg> was built for, or null when it is not built. */
function built(pkg) {
  try { return upstream(pkg).version } catch { return null }
}

/**
 * Whether forks/<pkg> was built for the running dsh and its host half's
 * imports are in dsh's tree: cordis.patch.yml swaps it in only then, so any
 * miss keeps the stock row (spec 0007 row 1).
 */
function matches(pkg, from) {
  let u
  try { u = upstream(pkg) } catch { return false }
  return u.version === installed(pkg, from) && (u.imports ?? []).every(name => dshPackage(name, from) !== null)
}

/** Whether package `name` is installed in the profile at `baseUrl` (its cordis.patch.yml's), beside this plugin. */
function beside(baseUrl, name) {
  try { return existsSync(new URL(`node_modules/${name}/package.json`, baseUrl)) } catch { return false }
}

/**
 * Whether the row hookah-ui is on, for a guard of another row in the same tree. Asked of the rows as dsh has put them
 * together from every patch file, which stand in the tree before the first of them starts; whether the row itself runs
 * could not be told then. The entry of a row is on its context under dsh's own symbol.
 * @param {object} ctx - what a `!!js` expression is evaluated with.
 */
function uiOn(ctx) {
  const find = rows => rows.reduce((found, row) => row?.id === 'hookah-ui' ? row : found ?? (row?.group && Array.isArray(row.config) ? find(row.config) : undefined), undefined)
  return find(ctx[Symbol.for('cordis.entry')]?.parent?.tree?.root?.data ?? [])?.disabled !== true
}

/** File URL of the ESM entry of a package in the running dsh's tree, for a copy's host half. */
function dshImport(name) {
  const folder = dshPackage(name)
  if (!folder) throw new Error(`hookah-harness: ${name} is not in the running dsh's tree`)
  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
  let entry = manifest.exports?.['.'] ?? manifest.exports
  while (entry && typeof entry === 'object') entry = entry.import ?? entry.default
  return pathToFileURL(join(folder, entry ?? manifest.module ?? manifest.main ?? 'index.js')).href
}

module.exports = { dshPackage, installed, built, matches, beside, uiOn, dshImport }
