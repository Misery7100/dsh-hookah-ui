<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Misery7100/hookah-harness/main/.github/assets/banner-dark.svg">
    <img src="https://raw.githubusercontent.com/Misery7100/hookah-harness/main/.github/assets/banner-light.svg" alt="Hookah Harness">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/Misery7100/hookah-harness/actions/workflows/ci.yml"><img src="https://github.com/Misery7100/hookah-harness/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://www.npmjs.com/package/hookah-harness"><img src="https://img.shields.io/npm/v/hookah-harness?color=c4633f" alt="npm version"></a>
  <a href="#compatibility"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FMisery7100%2Fhookah-harness%2Fmain%2Fpackage.json&amp;query=%24.config.dsh&amp;label=dsh&amp;color=c4633f" alt="dsh version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-green" alt="Licence: MIT"></a>
</p>

A calm dark and light look for the [dsh](https://www.npmjs.com/package/@deepseek-ai/dsh)
web client, on desktop and phone. Unofficial; not made by or affiliated with DeepSeek.

- **Mr. Coal**, a block of hookah coal on the input field, shows how your sessions
  are: he glows at work, hops when one waits for you and falls asleep when all is done.
- **A start screen** that lists what waits for you and what has ended.
- **A quieter chat**: a one-line composer, a two-line sidebar, and files and jobs in a
  panel beside the conversation.
- **Replies you can use**: charts, tables and forms inside the chat, and
  [Open Artifacts](https://www.npmjs.com/package/dsh-open-artifacts) beside it.
- **Chat, Code and Projects**: a switch in the sidebar. Chat is for talk without a workspace,
  Code has your workspaces as before, Projects those that a coordinator leads.
- **Projects**: register one, and a session of its own hands work to threads in git
  worktrees, reads their reports and keeps the project's memory. It does nothing until you
  add a project.
- **Providers**: what is left at DeepSeek, Anthropic, MartLLM, Wokey, AI Exchange and ICE and
  in a Qwen token plan, also in the model menu, and what each model costs, there and at
  unused.market, peak hours and night discounts included. Settings, Models shows every model
  once with all who sell it, their cost and speed, adds providers, asks each model in the
  format that suits it, and lets sessions choose a
  fast or a cheap seller by themselves. Off until you switch it on.

## Install

```sh
dsh plugin --profile <profile> add hookah-harness
```

Restart dsh for that profile. The look, Projects and Providers each have a switch in
Settings, Hookah Harness, and the look and Projects their settings; those of Providers
are in Settings, Models. To turn off everything, use the switch on dsh's Plugins page,
or run the same command with `remove`. Use one theme per profile: it does not combine
with others, such as dsh-dream-skin.

To open artifacts from another device under a domain of yours, see
[Artifacts from another device](https://github.com/Misery7100/hookah-harness/blob/main/docs/artifacts.md).
For a project's checks and two dsh at the same time, see
[Projects](https://github.com/Misery7100/hookah-harness/blob/main/plugins/projects/README.md).
For how the repository is built and how a part is added, see
[Adding a plugin](https://github.com/Misery7100/hookah-harness/blob/main/docs/plugins.md).

## Compatibility

Works with dsh 0.4.0-rc.2 up to, not including, 0.5.0. Some parts, such as the composer,
sidebar and session panel, are patched copies of dsh's own packages and run only on the
dsh a release was built for, now 0.4.0-rc.2. On another version those parts look like
stock dsh, and dsh says so at startup.

For dsh 0.3, stay on `hookah-harness@0.9.0`. dsh 0.4 changes how it stores workspaces and
schedules, and dsh 0.3 cannot read them any more: copy your dsh home, `~/.dsh`, before you
move to 0.4.

## Licence

MIT. Third-party code is listed in [THIRD_PARTY_NOTICES.md](https://github.com/Misery7100/hookah-harness/blob/main/THIRD_PARTY_NOTICES.md).
