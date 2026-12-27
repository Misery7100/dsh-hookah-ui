// Bundles src/client to CJS and wraps it in the dsh ModuleLoader envelope,
// then builds the package copies (spec 0001 row 8): each dsh client package in
// FORKS is copied from the installed dsh, patched with patches/<pkg>.patch,
// rebuilt to forks/<pkg>, and swapped in by cordis.patch.yml.
import { build, transformSync } from 'esbuild'
import { compile } from './css.mjs'
import { splashRows } from './splash.mjs'
import { execFileSync, execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const check = process.argv.includes('--check')
/** The fonts a stylesheet names, put into it: it is there before the first text is drawn, and so are they. */
const withFonts = (css, dir) => css.replace(/url\("?(\.\/fonts\/[\w-]+\.woff2)"?\)/g, (_, file) => `url(data:font/woff2;base64,${readFileSync(join(dir, file), 'base64')})`)
const stale = []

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
]
// The upstream bundles' runtime requires: the shell's shared module baseline.
const SHARED = ['react', 'react-dom', 'react/jsx-runtime', 'zod', '@deepseek-ai/cordis', '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots/client', '@deepseek-ai/dsh-client-ui-primitives/client', '@tanstack/react-virtual']
const COPIED = ['package.json', 'LICENSE', 'locale', 'src', 'lib/index.js']

const dshRoot = process.env.DSH_ROOT ?? join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh')
const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=hookah-harness', '-c', 'user.email=build@localhost', ...args],
  { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

// A third less to send, parse and keep (spec 0036 row 8). The finished bundle, not esbuild's own minify: that would also
// shorten the CSS modules' class names, whose endings styles.css goes by.
const minify = (code, loader) => transformSync(code, { loader, minify: true, target: loader === 'js' ? 'es2022' : undefined, legalComments: 'inline' }).code

const fail = message => { console.error(message); process.exit(1) }

// package.json config.dsh is the dsh the copies are built for; CI installs it (spec 0008 row 1).
const pinned = JSON.parse(readFileSync(new URL('package.json', import.meta.url), 'utf8')).config.dsh
const installed = JSON.parse(readFileSync(join(dshRoot, 'package.json'), 'utf8')).version
if (installed !== pinned) fail(`package.json config.dsh is ${pinned}, but dsh ${installed} is installed: install dsh ${pinned}, or set config.dsh to ${installed} after a dsh update.`)

// Lucide drawings for the icon swap (spec 0001 P9): src/client/icons.json maps
// each dsh glyph to a lucide-static icon ("name:fill" paints it solid, null
// keeps dsh's artwork); the bundle imports them as virtual:lucide.
const lucide = {
  name: 'lucide',
  setup(b) {
    b.onResolve({ filter: /^virtual:lucide$/ }, () => ({ path: 'lucide', namespace: 'lucide' }))
    b.onLoad({ filter: /.*/, namespace: 'lucide' }, () => {
      const artwork = readFileSync(join(dshRoot, 'node_modules/@deepseek-ai/dsh-client-ui-primitives/src/client/icons/artwork.ts'), 'utf8')
      const icons = {}
      for (const [glyph, target] of Object.entries(JSON.parse(readFileSync('src/client/icons.json', 'utf8')))) {
        if (!artwork.includes(`\n  '${glyph}': {`)) fail(`src/client/icons.json: "${glyph}" is not a dsh icon glyph`)
        if (target === null) continue
        const [name, mode] = target.split(':')
        const file = `node_modules/lucide-static/icons/${name}.svg`
        if (!existsSync(file)) fail(`src/client/icons.json: "${name}" is not a Lucide icon (${file})`)
        const svg = readFileSync(file, 'utf8')
        const body = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')).replace(/\n\s*/g, '')
        icons[glyph] = { body, fill: mode === 'fill' }
      }
      return { contents: `export default ${JSON.stringify(icons)}`, loader: 'js' }
    })
  },
}

const css = {
  name: 'css',
  setup(b) { b.onLoad({ filter: /\.css$/ }, ({ path }) => ({ contents: withFonts(compile(readFileSync(path, 'utf8')), dirname(path)), loader: 'text' })) },
}

// The smoke's drawing as a script of its own, which the client starts as a worker (spec 0049 row 3).
const smokeWorker = (await build({
  stdin: { contents: "import { drawer } from './src/client/smoke.js'\nconst tell = drawer()\nonmessage = ({ data }) => tell(data)\npostMessage('ready')", resolveDir: '.' },
  bundle: true, format: 'iife', platform: 'browser', target: 'es2022', minify: true, write: false,
})).outputFiles[0].text

const { outputFiles } = await build({
  define: { SMOKE_WORKER: JSON.stringify(smokeWorker) },
  entryPoints: ['src/client/index.jsx'],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', '@deepseek-ai/*/client'],
  write: false,
  loader: { '.svg': 'dataurl' },
  plugins: [lucide, css],
})

const body = outputFiles[0].text
const out = minify(`window.__ModuleLoader__.load({
  id: 'hookah-harness',
  factory: require => {
    var module = { exports: {} }, exports = module.exports;
${body}
    return module.exports
  },
})
`, 'js')

if (!check) writeFileSync('lib/client.js', out)
else if (readFileSync('lib/client.js', 'utf8') !== out) stale.push('lib/client.js')

// The page's first frame, which the server half puts into dsh's page (spec 0036 row 11).
const splash = `${JSON.stringify(splashRows())}\n`
if (!check) writeFileSync('lib/splash.json', splash)
else if (!existsSync('lib/splash.json') || readFileSync('lib/splash.json', 'utf8') !== splash) stale.push('lib/splash.json')


// A copy's host half imports dsh packages (schemastery). An installed copy has
// no node_modules, so each bare import becomes an import of the running dsh's
// own ESM entry, found by lib/copies.cjs (spec 0007 row 2): one instance, no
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
  const code = out === source ? out : `import { createRequire } from 'node:module'\nconst { dshImport } = createRequire(import.meta.url)('../../../lib/copies.cjs')\n${out}`
  return { code, imports: [...imports] }
}

for (const { pkg, stubs } of FORKS) {
  const upstream = join(dshRoot, 'node_modules/@deepseek-ai', pkg)
  const { name, version } = JSON.parse(readFileSync(join(upstream, 'package.json'), 'utf8'))
  const work = `.forks/${pkg}`
  const patch = `patches/${pkg}.patch`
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
    else if (diff) { mkdirSync('patches', { recursive: true }); writeFileSync(patch, diff) } else rmSync(patch)
  }
  if (!check) writeFileSync(applied, diff)

  // Third-party code the upstream bundle inlined (lexical with dsh's patch,
  // clsx) is not installed anywhere: restore it from the shipped source map.
  const vendor = `.forks/.vendor/${pkg}/node_modules`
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

  const copy = `forks/${pkg}`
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
    // ui-chat's ChatView.module.css masks with a 21 KB PNG; the copy inlines it.
    loader: { '.module.css': 'local-css', '.png': 'dataurl' },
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
  // cordis.patch.yml runs the copy only while the running dsh has this version and the host half's imports (lib/copies.cjs).
  writeFileSync(join(copy, 'upstream.json'), `${JSON.stringify({ version, imports: host.imports }, null, 2)}\n`)
}

if (stale.length) {
  console.error(`stale: ${stale.join(', ')}: run npm run build`)
  process.exit(1)
}
