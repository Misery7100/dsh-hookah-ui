// Builds the browser half of every plugin that has a client/index.jsx: src to CJS, in the envelope of dsh's ModuleLoader.
// What only one plugin needs is in its own build.mjs, which may give esbuild options and an `after` step.
import { build } from 'esbuild'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { css, dshRoot, fail, minify, put, stale } from './tools.mjs'

process.chdir(new URL('..', import.meta.url).pathname)

// package.json config.dsh is the dsh the copies are built for; CI installs it (spec 0008 row 1).
const pinned = JSON.parse(readFileSync('package.json', 'utf8')).config.dsh
const installed = JSON.parse(readFileSync(join(dshRoot, 'package.json'), 'utf8')).version
if (installed !== pinned) fail(`package.json config.dsh is ${pinned}, but dsh ${installed} is installed: install dsh ${pinned}, or set config.dsh to ${installed} after a dsh update.`)

for (const plugin of readdirSync('plugins')) {
  const dir = `plugins/${plugin}`
  const own = existsSync(`${dir}/build.mjs`) ? await (await import(`../${dir}/build.mjs`)).default() : {}
  if (existsSync(`${dir}/client/index.jsx`)) {
    // As dsh finds it: the nearest package.json. A plugin without one is the row of the package itself.
    const { name } = JSON.parse(readFileSync(existsSync(`${dir}/package.json`) ? `${dir}/package.json` : 'package.json', 'utf8'))
    const { outputFiles } = await build({
      entryPoints: [`${dir}/client/index.jsx`],
      bundle: true,
      format: 'cjs',
      platform: 'browser',
      target: 'es2022',
      jsx: 'automatic',
      external: ['react', 'react/jsx-runtime', '@deepseek-ai/*/client'],
      write: false,
      loader: { '.svg': 'dataurl' },
      define: own.define,
      plugins: [...own.plugins ?? [], css],
    })
    put(`${dir}/lib/client.js`, minify(`window.__ModuleLoader__.load({
  id: ${JSON.stringify(name)},
  factory: require => {
    var module = { exports: {} }, exports = module.exports;
${outputFiles[0].text}
    return module.exports
  },
})
`, 'js'))
  }
  await own.after?.()
}

if (stale.length) {
  console.error(`stale: ${stale.join(', ')}: run npm run build`)
  process.exit(1)
}
