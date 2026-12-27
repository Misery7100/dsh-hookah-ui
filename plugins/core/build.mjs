// What the settings page knows of the other plugins, so that one that is off still has a name and a switch
// (spec 0051 row 3): the `hookah` field of their package.json, and the id of their row.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fail } from '../../build/tools.mjs'

/** The plugins with a switch, in the order of their `order`. */
export const plugins = () => readdirSync('plugins').filter(name => existsSync(`plugins/${name}/package.json`)).map(name => {
  const { name: id, hookah } = JSON.parse(readFileSync(`plugins/${name}/package.json`, 'utf8'))
  if (!hookah) return fail(`plugins/${name}/package.json: no hookah field with title, about, off, icon and order`)
  const icon = readFileSync(`node_modules/lucide-static/icons/${hookah.icon}.svg`, 'utf8')
  return { id, ...hookah, icon: icon.slice(icon.indexOf('>', icon.indexOf('<svg')) + 1, icon.lastIndexOf('</svg>')).replace(/\n\s*/g, '') }
}).sort((a, b) => a.order - b.order)

export default async () => ({ define: { PLUGINS: JSON.stringify(plugins()) } })
