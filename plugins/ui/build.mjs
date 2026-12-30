// What only the look needs from the build: Lucide's icons, the smoke's worker, the page's first frame, and the copies of
// dsh packages (spec 0001 row 8): each dsh client package in FORKS is copied from the installed dsh, patched with
// patches/<pkg>.patch, rebuilt to forks/<pkg>, and swapped in by cordis.patch.yml.
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { splashRows } from '../../build/splash.mjs'
import { check, dshRoot, fail, iconOf, minify, put, stale } from '../../build/tools.mjs'

const HERE = 'plugins/ui'

// Package copies. `stubs` are imports of inlined third-party code that the
// upstream build tree-shook away; they get an empty module.
const FORKS = [
  { pkg: 'dsh-client-ui-conversation', stubs: ['@lexical/dragon'] },
  { pkg: 'dsh-client-ui-session-panel', stubs: [] },
  { pkg: 'dsh-client-ui-user-questions', stubs: [] },
  { pkg: 'dsh-client-ui-workspace', stubs: [] },
  { pkg: 'dsh-client-ui-chat', stubs: [] },
  { pkg: 'dsh-client-ui-deliverables', stubs: [] },
  { pkg: 'dsh-client-ui-model-selection', stubs: [] },
  { pkg: 'dsh-client-ui-approval', stubs: [] },
  { pkg: 'dsh-client-ui-sidebar-browser', stubs: [] },
  { pkg: 'dsh-client-ui-layout', stubs: [] },
  { pkg: 'dsh-client-ui-sidebar', stubs: [] },
  { pkg: 'dsh-client-ui-input-trigger', stubs: [] },
  { pkg: 'dsh-client-input-trigger', stubs: [] },
  { pkg: 'dsh-client-ui-plugin-manager', stubs: [] },
]
// The upstream bundles' runtime requires: the shell's shared module baseline.
const SHARED = ['react', 'react-dom', 'react/jsx-runtime', 'zod', '@deepseek-ai/cordis', '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots/client', '@deepseek-ai/dsh-client-ui-primitives/client', '@tanstack/react-virtual']
const COPIED = ['package.json', 'LICENSE', 'locale', 'src', 'lib/index.js']

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=hookah-harness', '-c', 'user.email=build@localhost', ...args],
  { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

// Lucide drawings for the icon swap (spec 0001 P9): client/icons.json maps
// each dsh glyph to a lucide-static icon ("name:fill" paints it solid, null
// keeps dsh's artwork), and client/icons-open.json holds our own drawing for some of those names; the bundle imports them as virtual:lucide.
const lucide = {
  name: 'lucide',
  setup(b) {
    b.onResolve({ filter: /^virtual:lucide$/ }, () => ({ path: 'lucide', namespace: 'lucide' }))
    b.onLoad({ filter: /.*/, namespace: 'lucide' }, () => {
      const artwork = readFileSync(join(dshRoot, 'node_modules/@deepseek-ai/dsh-client-ui-primitives/src/client/icons/artwork.ts'), 'utf8')
      const icons = {}, map = JSON.parse(readFileSync(`${HERE}/client/icons.json`, 'utf8'))
      const missing = [...artwork.matchAll(/^  '([a-z0-9-]+)': \{ size/gm)].map(([, glyph]) => glyph).filter(glyph => !(glyph in map))
      if (missing.length > 0) fail(`client/icons.json has no line for dsh's ${missing.join(', ')}: name a Lucide icon, or null to keep dsh's drawing`)
      for (const [glyph, target] of Object.entries(map)) {
        if (!artwork.includes(`\n  '${glyph}': {`)) fail(`client/icons.json: "${glyph}" is not a dsh icon glyph`)
        if (target === null) continue
        const [name, mode] = target.split(':')
        icons[glyph] = { body: iconOf(name), fill: mode === 'fill' }
      }
      return { contents: `export default ${JSON.stringify(icons)}`, loader: 'js' }
    })
  },
}

// Icons for a copy that dsh has no glyph for: virtual:lucide/<name>,<name> holds their drawings by name.
const lucideNamed = {
  name: 'lucide-named',
  setup(b) {
    b.onResolve({ filter: /^virtual:lucide\// }, ({ path }) => ({ path: path.slice(15), namespace: 'lucide-named' }))
    b.onLoad({ filter: /.*/, namespace: 'lucide-named' }, ({ path }) => ({ contents: JSON.stringify(Object.fromEntries(path.split(',').map(name => [name, iconOf(name)]))), loader: 'json' }))
  },
}

/** The smoke's drawing as a script of its own, which the client starts as a worker (spec 0049 row 3). */
const smokeWorker = async () => (await build({
  stdin: { contents: "import { drawer } from './client/smoke.js'\nconst tell = drawer()\nonmessage = ({ data }) => tell(data)\npostMessage('ready')", resolveDir: HERE },
  bundle: true, format: 'iife', platform: 'browser', target: 'es2022', minify: true, write: false,
})).outputFiles[0].text

// A copy's host half imports dsh packages (schemastery). An installed copy has
// no node_modules, so each bare import becomes an import of the running dsh's
// own ESM entry, found by host/copies.cjs (spec 0007 row 2): one instance, no
// path from the build machine.
function hostHalf(source, pkg) {
  const bare = spec => !/^(\.|\/|node:)/.test(spec)
  const imports = new Set()
  const out = source.replace(/^import\s+(.+?)\s+from\s+["']([^"']+)["'];?$/gm, (line, what, spec) => {
    if (!bare(spec)) return line
    imports.add(spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0])
    const from = `await import(dshImport(${JSON.stringify(spec)}))`
    if (what.startsWith('* as ')) return `const ${what.slice(5)} = ${from};`
    if (what.startsWith('{')) return `const ${what.replace(/\s+as\s+/g, ': ')} = ${from};`
    if (/^\w+$/.test(what)) return `const ${what} = (${from}).default;`
    fail(`${pkg}: lib/index.js imports ${what} from ${spec}, a form hostHalf does not rewrite`)
  })
  // Multi-line, side-effect and dynamic imports are not rewritten: fail rather than ship them.
  const left = [...out.matchAll(/\b(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map(m => m[1]).filter(bare)
  if (left.length) fail(`${pkg}: lib/index.js still imports ${left.join(', ')} by name`)
  const code = out === source ? out : `import { createRequire } from 'node:module'\nconst { dshImport } = createRequire(import.meta.url)('../../../host/copies.cjs')\n${out}`
  return { code, imports: [...imports] }
}

async function copies() {
  for (const { pkg, stubs } of FORKS) {
    const upstream = join(dshRoot, 'node_modules/@deepseek-ai', pkg)
    const { name, version } = JSON.parse(readFileSync(join(upstream, 'package.json'), 'utf8'))
    const work = `${HERE}/.forks/${pkg}`
    const patch = `${HERE}/patches/${pkg}.patch`
    const saved = existsSync(patch) ? readFileSync(patch, 'utf8') : ''
    // The patch text the work tree was last made from or saved to.
    const applied = `${work}/.git/hookah-ui-applied.patch`
    const base = existsSync(`${work}/.git`) ? git(work, 'log', '--format=%s', '-1').trim() : null
    const diffOf = () => { git(work, 'add', '-N', '.'); return git(work, 'diff', '--binary', 'HEAD') }

    // Work tree: a git repo whose one commit is the shipped package; edits stay
    // uncommitted and are saved to patches/<pkg>.patch on every build. It is
    // made again when dsh changed, or when the patch changed outside the build
    // (git pull, a hand edit).
    let remake = base !== `upstream ${version}`
    if (!remake && existsSync(applied) && readFileSync(applied, 'utf8') !== saved) {
      if (diffOf() !== readFileSync(applied, 'utf8')) {
        fail(`${patch} and ${work} both changed since the last build: keep one (copy your edits out, or git checkout ${patch}), delete ${work}, then run npm run build`)
      }
      remake = true
    }
    if (remake) {
      if (check) { stale.push(`${work} (dsh ${version}, ${patch})`); continue }
      if (base === `upstream ${version}`) rmSync(work, { recursive: true })
      else if (base !== null) {
        rmSync(`${work}@${base.split(' ')[1]}`, { recursive: true, force: true })
        renameSync(work, `${work}@${base.split(' ')[1]}`)
      }
      mkdirSync(work, { recursive: true })
      for (const f of COPIED) cpSync(join(upstream, f), join(work, f), { recursive: true })
      git(work, 'init', '-q')
      git(work, 'add', '-A')
      git(work, 'commit', '-qm', `upstream ${version}`)
      if (saved) {
        try { git(work, 'apply', '--reject', '--whitespace=nowarn', resolve(patch)) } catch (error) {
          if (!/\.rej\b|Rejected hunk/.test(error.stderr)) {
            rmSync(work, { recursive: true })
            fail(`${patch} does not apply to ${name} ${version}; the patch is unchanged:\n${error.stderr}`)
          }
        }
      }
    }

    // A hunk that did not apply leaves a .rej file; the patch is not rewritten until it is merged.
    const rejects = git(work, 'ls-files', '--others').split('\n').filter(f => f.endsWith('.rej'))
    if (rejects.length) {
      fail(`${patch} did not apply cleanly to ${name} ${version}. In ${work}, merge each hunk of ${rejects.join(', ')} by hand and delete the .rej file, then run npm run build. ${patch} is unchanged until then.`)
    }
    const diff = diffOf()
    if (diff !== saved) {
      if (check) stale.push(patch)
      else if (diff) { mkdirSync(`${HERE}/patches`, { recursive: true }); writeFileSync(patch, diff) } else rmSync(patch)
    }
    if (!check) writeFileSync(applied, diff)

    const bare = unstyled(work).filter(line => !BARE.has(line))
    if (bare.length) fail(`${work} uses classes its stylesheets do not have (dsh may have dropped them): ${bare.join(', ')}`)

    // Third-party code the upstream bundle inlined (lexical with dsh's patch,
    // clsx) is not installed anywhere: restore it from the shipped source map.
    const vendor = `${HERE}/.forks/.vendor/${pkg}/node_modules`
    if (!check || !existsSync(vendor)) {
      rmSync(vendor, { recursive: true, force: true })
      const map = JSON.parse(readFileSync(join(upstream, 'lib/client.js.map'), 'utf8'))
      map.sources.forEach((source, i) => {
        if (!source.includes('/node_modules/.pnpm/')) return
        const rest = source.slice(source.lastIndexOf('/node_modules/') + 14)
        const parts = rest.split('/')
        const dep = parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0]
        const file = rest.slice(dep.length + 1)
        mkdirSync(dirname(join(vendor, dep, file)), { recursive: true })
        writeFileSync(join(vendor, dep, file), map.sourcesContent[i])
        // ponytail: one entry file per inlined package (true for lexical and clsx); a multi-file package needs its real main.
        if (!existsSync(join(vendor, dep, 'package.json'))) writeFileSync(join(vendor, dep, 'package.json'), JSON.stringify({ name: dep, main: file }))
      })
      for (const dep of stubs) {
        mkdirSync(join(vendor, dep), { recursive: true })
        writeFileSync(join(vendor, dep, 'index.js'), 'module.exports = {}\n')
        writeFileSync(join(vendor, dep, 'package.json'), JSON.stringify({ name: dep, main: 'index.js' }))
      }
    }

    const copy = `${HERE}/forks/${pkg}`
    // ponytail: esbuild names CSS-module classes <file>_<class>; two copies with the same file and class would clash. Prefix per copy then.
    const result = await build({
      entryPoints: [`${work}/src/client/index.ts`],
      bundle: true,
      write: false,
      outdir: 'out',
      format: 'cjs',
      platform: 'browser',
      target: 'es2022',
      jsx: 'automatic',
      external: SHARED,
      // As dsh's own build has them, but for the commit. tab.js puts our name in the title; the version stands in a brand
      // that brand.jsx draws over.
      define: {
        'process.env.DSH_CLIENT_TITLE': '"DeepSeek Harness"', 'process.env.DSH_CLIENT_VERSION': JSON.stringify(version),
        'process.env.DSH_CLIENT_COMMIT_HASH': 'undefined', 'process.env.DSH_CLIENT_GIT_DIRTY': 'undefined',
      },
      nodePaths: [vendor, join(dshRoot, 'node_modules')],
      // ui-chat's ChatView.module.css masks with a 21 KB PNG; the copy inlines it. So are the connectors' marks, 1 to 6 KB each.
      loader: { '.module.css': 'local-css', '.png': 'dataurl', '.svg': 'dataurl' },
      plugins: [lucideNamed],
      logLevel: 'error',
    })
    // esbuild heads each module with its path; paths outside the repo name the build machine's dsh install.
    const js = result.outputFiles.find(f => f.path.endsWith('.js')).text.replace(/^[ \t]*\/\/ (?:\.\.\/)+\S*\n/gm, '')
    if (js.includes('process.env')) fail(`${pkg}: src/client reads process.env, which a browser does not have; give it dsh's value in define`)
    const css = minify(result.outputFiles.find(f => f.path.endsWith('.css'))?.text ?? '', 'css')
    const client = minify(`window.__ModuleLoader__.load({id:${JSON.stringify(name)},factory:require=>{var module={exports:{}};var exports=module.exports;
${js}
return module.exports},meta:()=>({stylesheets:{${JSON.stringify(`src/client/${pkg}.css`)}:{text:()=>${JSON.stringify(css)}}}})});
`, 'js')
    const host = hostHalf(readFileSync(join(work, 'lib/index.js'), 'utf8'), pkg)
    if (check) {
      const same = f => existsSync(join(copy, f)) && readFileSync(join(copy, f), 'utf8') === { 'lib/client.js': client, 'lib/index.js': host.code }[f]
      if (!same('lib/client.js') || !same('lib/index.js')) stale.push(copy)
      continue
    }
    rmSync(copy, { recursive: true, force: true })
    mkdirSync(join(copy, 'lib'), { recursive: true })
    for (const f of ['package.json', 'LICENSE', 'locale']) cpSync(join(work, f), join(copy, f), { recursive: true })
    writeFileSync(join(copy, 'lib/client.js'), client)
    writeFileSync(join(copy, 'lib/index.js'), host.code)
    // cordis.patch.yml runs the copy only while the running dsh has this version and the host half's imports (host/copies.cjs).
    writeFileSync(join(copy, 'upstream.json'), `${JSON.stringify({ version, imports: host.imports }, null, 2)}\n`)
  }
}

// Classes without a rule that draw nothing: dsh's own MessageItem names one, and nothing uses RunningWhaleTail with the look.
const BARE = new Set(['MessageItem.actions', 'RunningWhaleTail.runningIcon', 'RunningWhaleTail.runningWhaleAnimated', 'RunningWhaleTail.runningWhaleStill'])

/** The classes a copy takes from a CSS module that has no rule for them, as File.class: they would silently draw nothing. */
function unstyled(work) {
  const found = new Set()
  for (const file of readdirSync(`${work}/src/client`, { recursive: true }).filter(name => /\.tsx?$/.test(name))) {
    const path = join(work, 'src/client', file), code = readFileSync(path, 'utf8')
    for (const [, name, from] of code.matchAll(/^import (\w+) from '([^']+\.module\.css)'/gm)) {
      const css = readFileSync(from.startsWith('.') ? join(dirname(path), from) : join(dshRoot, 'node_modules', from), 'utf8').replace(/\/\*[^]*?\*\//g, '')
      const known = new Set([...css.matchAll(/\.([A-Za-z_][\w-]*)/g)].map(([, one]) => one))
      for (const [, one] of code.matchAll(new RegExp(`(?<![\\w'./-])${name}\\.([A-Za-z_]\\w*)`, 'g'))) {
        if (!known.has(one)) found.add(`${file.split('/').at(-1).replace(/\.tsx?$/, '')}.${one}`)
      }
    }
  }
  return [...found]
}

export default async () => ({
  define: { SMOKE_WORKER: JSON.stringify(await smokeWorker()) },
  plugins: [lucide],
  after: async () => {
    // The page's first frame, which the server half puts into dsh's page (spec 0036 row 11).
    put(`${HERE}/lib/splash.json`, `${JSON.stringify(splashRows())}\n`)
    await copies()
  },
})
