// The icon of Projects in the sidebar: the one its row on the settings page has.
import { plugins } from '../core/build.mjs'

export default async () => ({ define: { ICON: JSON.stringify(plugins().find(({ id }) => id === 'hookah-projects').icon) } })
