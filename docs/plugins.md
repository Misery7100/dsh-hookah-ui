# Adding a plugin

Hookah Harness is one npm package with several plugins in it. A plugin is a folder in
`plugins/`. The build and the settings page find it by themselves; only two lists in the
root `package.json` have to name it, and a test says so if they do not.

| Folder | What it is |
|---|---|
| `plugins/core` | the settings page with the switches; always on |
| `plugins/ui` | the look |
| `plugins/projects` | Projects |
| `plugins/providers` | Providers: what is left, and the prices Projects counts with |
| `kit/` | what the plugins' pages share: buttons, dialogs, rows of settings |
| `build/` | the build of all of them |

The steps below make a plugin `hello` with one line on the settings page.

## 1. Describe it

`plugins/hello/package.json`. The `hookah` part is what the settings page shows, also while
the plugin is off. `icon` is a name from [Lucide](https://lucide.dev), `order` its place in
the list. With `"reloads": true` the page loads again when the plugin is switched.

```json
{
  "name": "hookah-hello",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "exports": { ".": "./host/index.js", "./client": "./lib/client.js" },
  "dsh": { "client": { "platform": "web", "inject": [], "immediately": false } },
  "hookah": {
    "title": "Hello",
    "about": "Says hello.",
    "off": "Nobody says hello.",
    "icon": "hand",
    "order": 4
  }
}
```

`plugins/hello/cordis.patch.yml`. The row has the plugin's name as its id: the switch goes by it.
With `disabled: true` in the row, as in Providers, the plugin is off until it is switched on.

```yaml
- insert:
    - id: hookah-hello
      name: ./host/index.js
```

## 2. The server half

`plugins/hello/host/index.js` runs in dsh. It is needed even when it does nothing. It ships
as it is, so it may import only Node and its own files.

```js
export const name = 'hookah-hello'
export function apply(ctx) {}
```

Data belongs in `~/.dsh/hookah-harness/hello`: give the row a `config` with
`root: !!js dshHomePath('hookah-harness', 'hello')`, as Projects does.

## 3. The browser half

`plugins/hello/client/index.jsx`. The slot `hookah.settings.module` puts the plugin's
settings on its own page; the title and the switch are there already. A plugin without a
browser half has no `client/`, and then also no `./client` and no `dsh` in its
`package.json`, and no `lib/` in step 4.

```jsx
import kitCss from '../../../kit/kit.css'
import { Group, Row, wear } from '../../../kit/kit.jsx'

const NS = 'hookah-hello'
const Settings = () => <Group><Row title="Hello" hint="There is nothing to set yet." /></Group>

export const inject = ['slots']
export function apply(ctx) {
  ctx.effect(() => wear(NS, kitCss), 'hookah-hello: styles')
  ctx.slots.inject('hookah.settings.module', () => ctx.slots.register({ name: 'hookah.settings.module', id: NS }, Settings))
}
```

- Take controls from `@deepseek-ai/dsh-client-ui-primitives/client`, then from `kit/`; draw
  one only if neither has it.
- Use dsh's colours (`--dsw-alias-…`), so that the page is right with the look on and off,
  light and dark.
- Give classes a prefix of the plugin's own, such as `hui-hello-`.
- Neither half imports from another plugin. It asks dsh for a service and does without it
  when it is not there, as Projects does with the prices of Providers.
- A plugin with sessions of its own can be a mode in the look's sidebar: register it with the
  service `hookahModes` (its fields are in `plugins/ui/client/modes.js`), put its list into the
  slot `hookah.mode` under the same id, and name its sessions with `sessionOwners`, so that Code
  leaves them out. Projects does all three. A mode whose sessions are those of a workspace of
  its own needs neither slot nor owners: it says so with `keeps`, `start`, `home` and `lists`,
  as Chat does in `plugins/ui/client/chat.jsx`.
- What only this plugin needs from the build goes into `plugins/hello/build.mjs`.

## 4. Put it into the package

In the root `package.json`, add `"./plugins/hello/cordis.patch.yml"` to `dsh.bundle.patch`
and these to `files`:

```json
"plugins/hello/package.json",
"plugins/hello/cordis.patch.yml",
"plugins/hello/host/",
"plugins/hello/lib/"
```

## 5. Build, test, try

The build needs dsh installed (`npm i -g @deepseek-ai/dsh`) in the version that `config.dsh`
in the root `package.json` names, or its folder in `DSH_ROOT`.

```sh
npm ci
npm run build
npm test
npm pack
dsh plugin --profile <profile> add file:<path to the .tgz>
```

`npm run build` writes `plugins/hello/lib/client.js`; commit it. Tests go into
`plugins/hello/test/` and are found by themselves. Restart dsh after installing.
