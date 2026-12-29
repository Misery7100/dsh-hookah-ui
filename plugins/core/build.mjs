// What the settings page knows of the other plugins, so that one that is off still has a name and a switch
// (spec 0051 row 3): the `hookah` field of their package.json, and the id of their row.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fail, iconOf } from '../../build/tools.mjs'

/** The plugins with a switch, in the order of their `order`. */
export const plugins = () => readdirSync('plugins').filter(name => existsSync(`plugins/${name}/package.json`)).map(name => {
  const { name: id, hookah } = JSON.parse(readFileSync(`plugins/${name}/package.json`, 'utf8'))
  if (!hookah) return fail(`plugins/${name}/package.json: no hookah field with title, about, off, icon and order`)
  return { id, ...hookah, icon: iconOf(hookah.icon) }
}).sort((a, b) => a.order - b.order)

export default async () => ({ define: { PLUGINS: JSON.stringify(plugins()) } })
