# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Projects:** on dsh 0.4 a coordinator's memory search also finds what was said in the project's past sessions, not only what was written to memory. The excerpts go to the coordinator's own model, also when the old session ran with another provider.

- **Projects:** a tester joins the first review of a change. It writes its own tests from the thread's criteria before it reads the change, and the thread gets the ones that fail together with what to fix. It is on for every project and uses the reviewer's model; Settings, Projects, Tester turns it off.

- **Providers:** Settings, Models has a new page. It shows every model once under its usual name, with everyone who sells it, what 100M tokens cost there in your own mix of work, and how fast it is. For AI Exchange it lists the sellers inside, and marks the ones your key does not allow.

- **Providers:** lanes find out how fast a cheap seller is. When nobody has timed one and it costs at most half of the others, one session an hour gets it, and stays there if it is quick enough.

- **Providers:** add a provider in one dialog: pick one dsh knows or type an address. Hookah finds its models with their prices. Where no list says how hard a model can think, Find out asks the model itself.

- **Providers:** one provider can serve each model in the format that suits it: Claude in Claude's, so its thinking and cached tokens show, GPT and the others in OpenAI's. Hookah finds the formats itself, and the provider's line shows them.

- **Providers:** some of a provider's models can be asked at another address with the same key: Add an address, under Formats. GPT models are asked in OpenAI's Responses there where it is served, which shows a summary of their thinking.

- **Providers:** Add a model finds any model your providers have, by its name, and adds it at all of them that are not dearer than its maker. Each provider is asked for its list at most once a day.

- **Providers:** a model that a provider sells but does not list can be added by its name. Hookah asks the providers you choose for one word with it, and adds it where the answer is yes.

- **Providers:** the page of a model says what it is: context, inputs, release date and, for models Artificial Analysis has scored, how far it is from your best one.

- **Providers:** on the page of a model each seller shows its prices of this hour, and until when they are half or full. The menu at its end measures its speed, changes its price, hides it, or removes the model from it.

- **Providers:** sessions now choose their seller by a lane: Fast takes the quickest one under your price limit, Cheap the cheapest that is not too slow. Settings, Models, Lanes says which work takes which. In the menu of a session's model you can take the other lane, or one seller only.

- **Providers:** when a seller stops answering or its answer cannot be read, the session goes on with the next one of its lane, and a line in the chat says so. Before, the turn failed.

- **Providers:** Measure speed asks a seller for three made-up steps and shows how fast it was. The menu says beforehand what that costs.

- **Providers:** Cost and speed count your calls of the last seven days from the first start on. They are read once from the sessions dsh keeps, only times and token counts.

- **Providers:** prices of unused.market, when you add it to dsh as a provider of your own: what buyers there paid on average in seven days, or the cheapest offer for a model that is rarely sold. What is left there cannot be read with an API key.

- **Providers:** Claude 4.6 and later get the thinking level they need at any provider, so the level counts and you can read a summary. A switch keeps Claude's cache for an hour instead of five minutes.

- **Providers:** balance and prices of MartLLM, AI Exchange and Wokey, when you add one of them to dsh as a provider of your own. At the first two prices are what calls there cost lately, because sellers bid. The balance needs no extra sign-in.

- **Providers:** balance and prices of ICE (icodeeasy.ai), when you add it to dsh as a provider of your own. Its yuan prices are shown in dollars at the European Central Bank's current rate.

- **Providers:** a balance in yuan, at ICE or DeepSeek, is shown in dollars at the same rate, read once a day. Open the provider's line to see the yuan. Without a rate the yuan stay.

- **Providers:** MartLLM, Wokey, AI Exchange, unused.market and ICE stand in the list of Add a provider beside those dsh knows. They need only a key, no address.

### Changed

- **Providers:** its page moved from Settings, Hookah Harness to Settings, Models, in the place of dsh's own page. That one is still there under Advanced, and comes back when you switch Providers off.

- **Providers:** the models and prices of a provider are no longer listed under it. They are on the tab Models, which can be searched and shown for one provider.

- **Projects:** four reviewers read a change the first time instead of one, each with an eye for something else. In a test on three past changes they found 86% of the known defects, one reviewer 36%. Reviewers in Settings makes it fewer.

- **Projects:** what the reviewers found reaches the coordinator as one list. Each problem is marked must or minor, and only the must ones go back to the thread, in one message. The minor ones are kept in a file.

- **Projects:** a later review checks what the last one left to fix and what changed since, no longer the whole change. When a rework rewrote at least half of the change, the reviewers of a first review read it all again.

- **Projects:** a reviewer stopped by an error, such as a provider's limit, is started again up to twice before the review counts as not run.

- **Projects:** a thread is summarized as soon as its context passes the limit, also in the middle of its work, and goes on by itself. The limit is 120,000 tokens unless you have saved your own.

- **Projects:** a thread stopped by the limit on model calls goes on by itself the first time. Its coordinator hears of it only when it happens again before the thread's next report.

- **Projects:** a criterion that speaks for any input has to name what really produces that input, or the thread does not start. A reviewer tries only such inputs, and only mentions the others.

- **Projects:** when the same kind of defect comes back, the coordinator first asks whether a smaller requirement would do. If it comes back again, the question to you starts with that choice.

- **Projects:** a thread that has used 30 million tokens stops and waits for you in Needs you. Go on allows it as much again, and no agent can. Subagents and the threads it was escalated from count too; Settings has the limit, 0 for never.

- **Projects:** every report tells the coordinator what the task has taken so far: tokens, cost, turns, reviews and the size of the change. Pull requests do not show it.

- **Projects:** a project's memory can be searched, over all topics at once and older lines too. A long topic is read a page at a time, the newest first, and says what it left out. Until now dsh cut the middle out of a long topic.

- **Projects:** a memory topic past 24,000 characters moves its oldest lines to an archive file by itself. Nothing is deleted, and search still finds them.

### Fixed

- The line under a running answer no longer says Writing while a model says nothing. After five silent seconds it waits for the model and counts the time, as with GPT models that write a sentence and then think for minutes.

- **Providers:** prices of MartLLM, Wokey, AI Exchange, unused.market and ICE are read every hour. Before, a price that changed within the day was shown a day late.

- **Providers:** when a seller fails at once, small jobs such as naming a session go on with the next one of their lane. Before, they failed.

- The speed in the session card counts thinking a provider does not show. Before, such a model looked up to thirty times as fast as it was, for example 4784 tok/s in place of 128.

- The to-do card no longer says that something is in progress after the agent has stopped. It then shows how many of the to-dos were completed, because agents often finish without updating their list.

- **Projects:** tokens and cost now include what the summaries of threads and coordinators take. Summaries made before this version stay uncounted.

- **Projects:** after a session is summarized it gets the project's rules and memory again, and a thread its criteria. Until now they were gone from its context.

- **Projects:** a reviewer's finding with a note beside its first word, such as `defect (minor): …`, is counted and reaches the coordinator. Until now it was left out of the report.

## [0.10.0] - 2026-12-30

### Added

- The switch of modes shows a blue dot when something in Chat, Code or Projects ended and you have not read it, and an amber one when something waits for you. The mode that is open has no dot beside its own list.

- In the sidebar a project whose coordinator ended a turn you have not read says Unread and has a blue dot, once nothing of the project works any more.

- The "/" menu has a row Effort under Model, and the command /effort opens the levels of the model in use.

- A project takes repositories, not only folders. Type a name, paste an address or pick one of your GitHub repositories, and Hookah clones it and keeps it up to date. The project opens at once, and threads for the repository start when it is there.

- A repository on its way shows its progress and Stop in the project. One that could not be cloned says why, waits under Needs you and has Try again.

- Removing a repository from a project can delete its clone too. That is refused while something in it exists nowhere else, such as a changed file or a commit its origin lacks.

### Changed

- **Breaking:** Hookah Harness needs dsh 0.4.0-rc.2 or later. On dsh 0.3 stay on 0.9.0. Copy your dsh home before you move, because dsh 0.3 cannot read what dsh 0.4 has stored.

- On the start screen of Projects you can write to a coordinator at work: the message is queued or steers it, by dsh's setting for Enter. The Stop button is gone there, and Escape twice stops nothing.

- Figures, bars, meters, rings and charts have one style in Projects, Providers, interactive replies, the context card and Context Insights: numbers of one size, rounded bars on one grey track, one blue.

- Projects: the start screen shows its four figures as numbers only. The week's bars stay in the Project view and in the list of projects.

- Projects: in the last eight first-try checks a pass is a tall mark, a failure a short one and no check a dot, so that they differ without their colours.

- Interactive replies: a step is one line, with the number of done steps and a small strip beside the title. An option's explanation stands beside its name, and titles, table heads and form labels have one size.

### Fixed

- The "+" menu opens at its full height. Before, it jumped up a moment later when a plugin such as Tersio drew its row late.

- In the "/" menu the word Model is no longer cut; a long model name is.

- A row on the start screen of Projects has its icon, cost and button on one line again. Before, only the button stood at its middle.

## [0.9.0] - 2026-12-30

### Added

- Plugins starts with a tab All: your plugins, the connectors and the most downloaded plugins of your catalog on one page, with one search over all three. It needs dsh's Connectors or Custom plugin indexes to be on.

- While neither is on, the Plugins page offers each with a button that turns it on.

- You can hide any mode: Settings, Hookah Harness, Modes has a switch each for Chat, Code and Projects. One always stays on, and alone it needs no switch in the sidebar. The switch of Projects is the plugin's own.

- Hidden, Code keeps its sessions, and the search still finds them. Settings of a mode that is off are disabled and keep their values.

- Providers shows what is left of your prepaid credits at Anthropic, and when the next of them expire, beside the other balances and in the model menu.

- To see it, you paste a request copied from the Claude Console's Billing page. Its sign-in part and your organization's id stay with dsh's keys, where dsh runs, and go to platform.claude.com only. Anthropic has no official way to ask, so this can stop working.

### Changed

- On the Plugins page the tabs, the search and the Add button are flat and of one height. Add opens a menu with both ways to add a plugin. The filter by category keeps its place on every tab and works on Discover.

- A plugin's page has its text at the left and facts at the right: version, category, downloads, stars, where it is from. Below stand others of its category that you can add. Uninstall is in the menu of three dots.

- A plugin of the catalog opens such a page too, with its versions and what dsh says about trust. A long text shows its beginning first.

- The Plugins page lists plugins in two columns of plain rows, with Added by you and Part of dsh as headings. Check for updates and the catalog's sources are in the menu beside the title.

- Discover lists the most downloaded plugins first. Its categories are in a filter menu with the number of plugins in each, and give each plugin its icon. A plugin that does not fit your dsh says which version it needs.

- On the start screen of Projects, Cache hit and First-try passes show a dash while there is nothing to count.

- The view Project of a coordinator's session has the whole pane; the input field is hidden there. Threads stand at the left, each with a bar of four steps: work, check, review, merge. At the right stand spend, the coordinator and first-try passes, or the thread you click.

- In the view Project, Done is grouped by day, shows the newest nine and can be searched. A pull request of a listed thread is on that thread's row and no longer a second time below.

- What the coordinator asks stands on top of the view Project, with a button to answer it in Chat.

- A project in the sidebar is no longer "Idle" while its coordinator waits for something: it says "2 threads working", "1 subagent working" or "1 background job running". "Working" is the coordinator's own turn.

- New threads work on branches named `hookah/<project>-<n>`, and coordinators use that prefix for new remote branches too. Branches you have keep their names.

- The dot of a change request in the session panel is as small as a session's, and pulses while checks run.

- A review by a subagent of the coordinator is recorded when that subagent finishes. Before, the coordinator had to record it with a call of its own, and reviewers looked for a tool they did not have.

- On the dark theme the input field and the cards in its place have a brighter outline.

- The tools of a coordinator are counted by what is on, as "21 of 76 are on", with an estimate of the tokens they add to each request, in all and for each group.

- The hover card of a change request says how many checks have passed while they run, also when the row shows something else. The icon of a request that was closed without a merge is red.

- The dot on the session panel's button is grey, like every dot of running work. An answered question has the same space above and below.

- Providers lists plans first, then balances, on its page and in the card at the ring.

### Fixed

- A message you send while the agent works shows its time and copy button only under the pointer, also while it waits to be taken in. Before, they stayed until then.

- Mr. Coal no longer stands over the buttons of a waiting message.

- A rule that a coordinator proposes stands under "Needs you" on the start screen of Projects, where you can read why and add or dismiss it. Before, only the sidebar counted it.

- Buttons on an opened or hovered row of Projects stand out from the row again.

- An answered question keeps its place above the reply when you open the turn's work. Before, it moved into the middle of the steps.

- What a plugin's control in the "+" menu opens, such as Tersio's modes, stands beside the menu, on a phone over it. Before, the menu cut it off.

- In dialogs a text field takes the whole width and the hint under it keeps its distance, as when you rename a provider or add a project.

- A Qwen Cloud sign-in that was refused once and connected again is used again. Before, it counted as signed out until dsh started anew.

- The start screen of Projects lists threads "In review": those Hookah reviews, and those with an open pull request, also one the coordinator had opened. Before, such a thread was on no list.

- The start screen of Code no longer lists sessions of projects and chats, unless Settings shows project sessions in Code.

- The session panel's line about running work counts threads in words: "1 thread, 1 subagent working", not "Threads 1, 1 subagent working".

- Hookah Harness can be updated and uninstalled on dsh's Plugins page while dsh's Forge plugins are on. Before, dsh said that other configuration still uses its components, and left Hookah Harness switched off. From 0.7.0 or 0.8.0 it takes the terminal once: `dsh plugin remove`, then `add`.

## [0.8.0] - 2026-12-29

### Added

- A switch beside the name in the sidebar has Chat, Code and Projects. Projects lists your projects, each with who waits for you and what works; a click opens its coordinator. The switch follows the session you open and has an amber dot while something waits for you.

- Chat is for talk without a workspace: its chats stand in one list, and the page has the messages and the input field alone. Their files go to one folder, which Settings, Hookah Harness, Modes shows and lets you change. Chat can be switched off there.

- New chats run in dsh's Chat mode: they talk and look on the web, without files or commands. "Files and commands in chats" in Settings, Hookah Harness, Modes gives new ones both. Chats you already have stay as they are.

- The start screen of Projects has an input field that writes to the coordinator of the project you choose under it. Below stand what needs you, what works now and four figures.

- A project without a coordinator opens with its own input field, and your first message starts the coordinator. A thread can be started there without one.

- A coordinator's session lists its project's threads in the session panel, one line each with its state and the icons of subagents, the resolved ones folded. A click opens the thread beside the coordinator.

- A coordinator's session has a view Project beside Chat and Trajectory: a line with spend and context, then what needs you, what is in progress, pull requests and what is done, in sections that fold. The input field stays below.

- A gear at the top of a coordinator's session opens its project's settings, from any view.

- A project in the sidebar has a menu, behind three dots or a right click: its settings, its overview, Roll over now, Pause, Archive resolved threads, Archive and Delete. An entry that cannot act is not there. While a coordinator rolls over, its row says so.

- A project's settings show what it remembers: the memory file with its size, and each topic, to read. A project can be renamed there.

- The coordinator's tools are switched on and off in named groups, such as Read GitHub or Artifacts. Before, their names were typed into a text field.

### Changed

- When a coordinator on screen rolls over, the new coordinator's session takes its place, in the same view and with what you had typed. Before, dsh went back to a start screen.

- Coordinators are no longer pinned, since Projects lists them. One that is pinned now stays so until it is archived.

- On a phone the menus of a row, such as a session's or a project's, have words only, as on a computer.

- Projects follow the values in Settings, Hookah Harness, Projects, also when you change them later, until a project has its own. Before, a new project copied them once. Existing projects keep what they had; the old store stays beside the new one as `store.before-0165.json`.

- A coordinator's preset can be changed while it runs. It takes effect at the next rollover, which "Roll over now" beside it starts at once.

- A project's settings have the pages General, Coordinator, Threads, Checks and review, Rules and Memory. A value that follows all projects is grey; one of the project's own is not and has an arrow back.

- Every limit, budget and the list of models for failed threads can be set for one project. The page Projects in Settings has the same groups, saves as you go and names the projects with a value of their own.

- Rules are a list: add, change or remove one at a time. They are stored as before, with a blank line between them.

- The menu of models in a project's settings has the names dsh shows, a tag on dsh's default model, and always the effort.

- Where a project's memory file lies can no longer be changed in its settings, only seen.

- Settings, dialogs, menus and cards have fainter edges, and settings have a line between the menu and the page. Text fields and secondary buttons are filled and have no outline.

- The page Hookah Harness in Settings lists its plugins as the rows of General, with smaller titles and plain icons. A project's window is titled "Project settings".

- In Code the sidebar has no rows for coordinators and threads, nor for a workspace with nothing else in it; the menu that picks a workspace leaves those out too. "Show project sessions in Code" in Settings, Hookah Harness brings them back as plain rows. The search finds them either way.

- With the look on, Projects is in the switch and not in the sidebar's list. The badge HARNESS beside the name is gone.

- A project you add starts its coordinator by itself.

- Nineteen icons, Code review, Context Insights and the dock have air inside: what stands in a frame no longer touches it, as in the icons of the side panel, the archive, plugins, a branch and a copy.

- Projects has a new icon, a stack of cards.

- The menu of projects on the start screen of Projects is that of workspaces in Code: a search, an icon for each, and New project at its end.

- Under the input field a project's session names the project, not its folder.

- Chat, Code and Projects each come back to where you left them: the session, or the start screen, also after a reload. Press Projects again for the overview.

- The input field on the start screen of Projects is as wide as in Chat and Code, and so are the figures below it.

- The input field is the same in Chat, Code and Projects, and holds only what you write. The row under it has the model and the context at its right end. The context is a ring now, no longer a bar, and shows in a started session only.

- No loader flashes beside the model's name while a new model or effort is saved; the chosen row in the menu has it.

- The session panel no longer has the section Environment, whose folder, branch and changes stand under the input field. A docked panel with nothing in it takes no room until something comes. Settings, Hookah Harness, Look brings the section back.

- The card over a change request has a line for each fact, with its own icon: the review, the checks, the branch. "Review required" stands there only where the repository's rules ask for a review.

- Icons and names in the sidebar start 2px further left.

- A finished turn says "Completed · 5s", as the other lines of its kind do. Opened, it shows the steps at once where one group of them is all there is, without a second line to open or a rule at its left.

- The session panel's headings are smaller and lighter. Merged and closed change requests, once shown, stand under the open ones.

- The card of a subagent says what it cost, after its tokens, while Providers is on and knows the price. Its name, such as "reviewer-2", is no longer there.

- New chat, New session and New project have the same plus icon, and a workspace's own button for a new session has it too. In English Code says "New session", no longer "New Session".

- "+" has a switch, Dock, that hides the row under the input field. Chat, Code and Projects each keep it apart for the start screen and for sessions, and Settings, Look shows all six; they count for that browser. "/" still leads to the model, access and compact.

- The row under the field also shows what the mode needs. Code has the workspace, the branch and the changed files, which open dsh's changes; a coordinator has its project and how many threads need you or work; Chat has nothing more. On a phone it no longer comes and goes with the keyboard.

- Plugins has an electric plug for its icon.

- The figures in Projects stand without lines between them, under shorter names: Cache hit and First-try passes.

- The mark in the sidebar's top row folds the sidebar, as it already unfolds it; the button at the other end of the row is gone. The name beside it opens the start screen of Chat, Code or Projects, whichever is on.

- In Projects a thread that rests has a dash before its name, and one that is done a check and the word Done.

- "+" in the input field opens a small card: add a file, goal, plan mode as a switch, commands and skills, access, and the controls of your plugins. Access and plugins are no longer in the session card.

- "/" opens a short list: three skills, model, access, compact and goal, with all skills and all commands one step further. What you type finds commands and skills in one list, and what a command does stands beside its row.

- The lists of models and access levels that open from "/" are as narrow and close as that card. With Providers on, the list of models has your names for the providers and what is left, as the model menu does.

- In the lists of models, rows fade out under the provider's name that stays at the top, and at the lower edge while the list goes on.

- An approved change request has the green circled check in the sidebar and in a session's hover card too, as in the session panel.

- In the card of usage and balance, what is used of a plan stands out as a balance does, and "See all" is grey until you point at it.

- Mr. Coal stays in sight while a menu is open over the input field, unless the menu reaches him.

- Toasts are cards of one width. Those of the sidebar, such as the one after archiving a session, have a title, details under it, actions in a row of their own and a cross. The time left stands beside the first action and stops while you point at one of them.

- Up to three toasts of the sidebar stand at once, so archiving several sessions in a row keeps each Undo within reach. Before, the next one took the place of the last.

- On a phone's home screen the icon is the logo in one colour, dark on white, or light on near-black when the phone is in dark mode as you add the page. A page saved there before keeps the old icon until it is added again.

- The light theme is brighter and crisper: a white input field with a clear outline and a faint shadow, a lighter sidebar and lighter messages, thinner lines, and darker text. The loading screen follows it.

- Toasts and cards have a softer shadow, most of all in the light theme. Menus have a deeper one than those, so that their edge shows over the input field.

- With the look on, a project has no page of its own beside its coordinator's session: a click opens the session, and the way back from a thread leads there too. Without the look the list and the page stay in the panel.

- A project's threads stand in one column without tabs: needs you, in progress, pull requests and done, each with a heading that folds it. The Setup part is gone, as Settings holds the same.

- "Needs you" in Projects lists only what waits for you. What a thread reports is the coordinator's to answer while the project has one, and the row says so. A coordinator that asks you something has a row there.

- A new coordinator is told which threads waited while the project had none, and asks them again. One archived in dsh counts as none.

- Threads in Projects stand in one table: titles are cut to fit, and states, ages and costs line up. In a project a thread is one line, and the rest shows when you open it. Copy and Archive are in its "…" menu, and no spend reads $0.00.

- Marks in Projects look as those of the sidebar: a dot, a green check, a red cross. Rings and bars are blue, amber near a limit and red at it.

- A project's settings are a window like dsh's own and save as you go. Archive and Delete are rows that say what they do.

- One menu holds a model and its effort in the settings of Projects. The models stand under their provider, with your name for it and what is left when Providers is on.

- A project's check is a script with line numbers. "Run it now" tries it in a fresh copy of the last commit and says whether it passed.

- Toasts slide in and out, and only fade where reduced motion is asked for.

### Fixed

- The time of a turn that has nothing to open, as one you stopped, no longer lights up under the pointer.

- On a first visit, or after the window changed its size, the page no longer starts with a wider input field that then shrinks.

- On the start screen, a list's title and "Mark all read" are in line with its rows.

- A menu opened with a right click no longer grows for a moment while it closes.

- The menu over the input field no longer has a dark band at its lower edge.

- A list of models, commands or files no longer scrolls to its end by itself while the pointer rests at its lower edge.

## [0.7.0] - 2026-12-28

### Added

- Projects, a new page: register a project, and a session of its own hands work to threads in git worktrees, reads their reports and keeps the project's memory. It does nothing until you add a project.

- A project's coordinator has the change requests of its open threads on its own list, with their checks and states. A request leaves the list when its last thread is archived.

- Two dsh on different profiles do not write to the same projects: the second one says on the page who has them, and opens them once that one stops. To use projects in both, set `root` of the row `hookah-projects` in one profile's `cordis.patch.yml`.

- Providers, off until you switch it on in Settings, Hookah Harness: what is left at DeepSeek and in a Qwen token plan, on its page and beside the provider's name in the model menu. For other providers it says that it cannot tell.

- Providers keeps the prices Projects counts spend with, from models.dev once a day or typed in by you. A plan's models have their list price. A new price leaves earlier spend as it was; the first price of a model counts for its earlier calls too.

- With Providers on, a ring at the end of the account row in the sidebar fills with what is used of a plan: amber from 85%, red from 95%. With balances only it is a wallet. Pressing it opens every window, balance and reset time.

- A provider can be renamed on the Providers page; the ring's card and the model menu use the name too. One that dsh knows by its id only, like `qwen-token-plan-individual`, has a proper name from the start.

- Hours in which a model costs more or less come by themselves: DeepSeek's peak hours, and in a Qwen Token Plan Individual the night discount and DeepSeek's off-peak one. Chinese public holidays count as off-peak. They are read once a day with the prices; hours you type win.

- To see what is left of a Qwen token plan, you paste a request copied from Qwen Cloud's page. Its sign-in part stays with dsh's keys, where dsh runs, and goes to qwencloud.com only. Qwen has no official way to ask, so this can stop working.

- Settings have one page for the package, Hookah Harness. The look, Projects and Providers each have a switch there and a page with their own settings. Switched off, the look gives way to dsh's own at once, and Projects keeps its data.

- Settings, Hookah Harness, Look: a switch each for Change requests, Context Insights and Open Artifacts. Switched off, that plugin has its own look again. The sidebar's order stays, and ended requests stay held back.

### Changed

- **Breaking:** the look is a plugin of its own inside the package. Settings saved before are not read until the `name:` line is removed from the rows `hookah-ui`, `ui-chat-copy` and `ui-conversation-copy` in the profile's `cordis.patch.yml`.

- Mr. Coal is a proper block, seen from a little lower, and sits on the edge of the input field with the middle of his base. The logo, the icons and the small coals have the same shape.

- Mr. Coal comes sooner after the page has loaded, and stays where he is when you choose another workspace. When he fails, his crack glows in the same red as the rest of him.

- While the command menu is open Mr. Coal stands behind it. Before, his feet stuck out between the menu and the input field.

- Right-click menus have words only, and all menus have closer rows. On the dark theme menus, hover cards and toasts are a little lighter.

- On the light theme Mr. Coal is a lighter stone, and his glow and his shadow on the field are softer.

- A change request in the session panel is two lines: its title, then the number, the changed lines and how its checks stand. An approved one has a green check as its icon.

- Change requests in the session panel no longer open in place. A press opens the changes page, with checks, reviewers and branch, and Merge is in the row's menu.

- "Since you were here" always shows the workspace beside a session's name. How the session stands is at the end of the row: when it ended, "still working", or "failed" in red.

- The setting "Interactive replies" moved from General to Hookah Harness, Look.

## [0.6.0] - 2026-12-27

### Added

- Smoke beside the words shows what the agent does, drawn in Mr. Coal's style: a slow breath while it thinks, rings while a command runs, lines while it reads, loops while it writes, an amber question mark while it asks you.

- While subagents work, two small coals come up and a third jumps onto them. All these signs are small and quiet, and keep moving while the page is busy.

- Sending a message is a pull: Mr. Coal shuts his eyes and breathes in, and a thin bright glow climbs his crack. It goes all the way up only after ten minutes without work.

- A small grey dot beside Plugins says that an installed plugin has an update. It goes away once you open that page, and comes back only for a still newer version. The registry is asked once a day.

- The start screen lists what waits for you, what ended since you were here, and what comes next: change requests that need you and the automation of the next 24 hours. A session that ended unread stays there while it goes on, marked "still working".

- A simple question can be answered there with one press: one question, two or three short options. Everything else has an Open button, approvals of commands included.

- Mr. Coal, a block of hookah coal, sits on the start screen's input field and shows how your sessions are. He glows while one works, hops when one waits for you, turns pale with ash when one has finished, and falls apart when one failed.

- When nothing is asked of him for a while he falls asleep: he breathes slowly, and three thin letters z float up now and then.

- When a session fails while another one waits for you, Mr. Coal falls apart once, the ash is flicked away, and a fresh coal goes on asking. If the page is opened later, his ash lies there first.

- His glow, the light in his crack and his eyes have the colours of the dots beside your sessions: amber when he asks you, blue when he has finished, red when he fails. After a finish blue climbs from his foot and pushes the orange out.

- At work the heat rises in him every few seconds, a spark or two comes loose, and his light falls on the field, wider and weaker the higher he jumps. When he climbs onto the field hot, he strikes a few sparks.

- In a session he looks over the input field's edge while the agent works or rests, his heat glowing low under his eyes, and climbs up for a question, a finish or a failure. He hides while you read further up, only his ash stays, and on a phone a question takes his place with the field's.

- He jumps out from behind the field when the start screen opens, and comes up behind it in a session. After a failure his ash is flicked away when new work starts, in a session also when you write.

- His eyes tell the moment. They narrow at work, one grows big when he asks you, a smile and a wink follow a finish, and a click startles him. After five minutes of work he nods off now and then.

- He opens his eyes once he has arrived, and blinks while he watches you write, delete, paste or attach a file. When you wake him so, or with a click, after a finish, he shakes the ash off his head; new work flicks it off.

- A click right after a finish takes only the ash: he keeps smiling and cools on, and new ash gathers. Ash comes as slowly as on real coal, a pale powder that spreads from his edges over about four minutes after the finish.

- Once he has slept for half an hour he is not woken any more: tongs come up behind the field and pull him down, and a fresh coal jumps out. The same happens when you come back to the window after five minutes or more.

- Subagents sit beside him in a session as small coals, two at most. One glows weaker than he does at work, hops when it asks you, smiles and sinks when it has finished, and falls apart when it failed.

### Changed

- The package is now called `hookah-harness`; it was `dsh-hookah-ui`. Remove the old one from your profile and add this one. Settings stay, but paths to the old package in a profile's `cordis.patch.yml` need the new name, and a browser forgets its panel width and folded sessions once.

- The logo is Mr. Coal in one colour, in the sidebar, the browser tab, the list of plugins and the first frame while dsh loads.

- On a phone's home screen the icon is Mr. Coal himself. A page saved there before keeps the old icon until it is added again.

- On the start screen the input field glides to the top when the first row comes, and back to the middle when nothing is listed any more.

- A turn you stopped says so once, in a plain line where it ended, and the line above it says how long it worked. The small "Stopped" badge is gone.

- After a restart of dsh the line reads "Stopped · dsh was restarted". If dsh was killed or crashed it is amber, and an arrow opens the long explanation. Either has a Continue button while it is the last turn.

- The session panel's button in the header stays one icon and gets a small dot while subagents or background jobs run. Its tooltip says how many run. The border with the light going round is gone.

- The same button works on the other pages of a session: it goes to the chat and opens the panel there.

- Subagents and Background jobs have no total beside their title any more, which read as if the finished ones came on top. A folded section says how many run, failed or finished.

- A single finished subagent or background job folds away too, behind "Show 1 finished". It took two before.

- Merged and closed change requests in the session panel stand behind one line, "Show 2 merged, 1 closed", and open ones always show. One that ends while you look stays until you close the panel. The number beside the title is gone.

- The cards over the session panel's rows have the form of the session card: one icon and one text per line, wide enough for a state with its age. They leave out a subagent's mode, and how a job was stopped where somebody gave a reason.

- A link to an artifact of Open Artifacts that stands alone in its line is a card with its icon, name and kind. Inside a sentence it has the artifact's icon in place of the globe, and a bare address reads as the artifact's name.

- An opened command has the whole width of its block, starts with $ and stands over its output. Its folder is named only when it is not the session's, and the exit code only in the row above. Copy and Inspect are icons in one corner.

- Files the agent delivers have the same card, one line each, with larger words for what they are. A long name keeps its end, where the date and the extension are. The line about a host without a desktop is gone.

- The square in the stop button is a little larger, 12px.

- A session whose run failed says "Run failed" in red, without the time, as one that waits for you does in amber.

- The start screen asks "Which flavor today?", and its "Choose workspace" is as grey as the buttons beside it.

- A long question no longer scrolls inside its card: the card is as tall as it needs, and the chat scrolls. What led to the question is grey and the question itself stands out.

- The "Update" mark of Open Artifacts is a small grey dot.

- The input field of the start screen is narrower, 640px at most, and so are the rows below it.

- A pinned session's pin stands at the start of its second line and stays there, whatever else the row shows.

### Removed

- The hookah of dots on the start screen. Mr. Coal has taken its place.

### Fixed

- A question or a plan to review in a short conversation stands right under the last message. It stood at the bottom of the window, far from what it belongs to.

- The line between the conversation and the session panel is whole at every zoom of the browser. At 110% and 125% it could fade out beside the input field.

- Scrollbars inside the chat, in a step group's card, the edited files, a queued message, an interactive reply and the usage lists, are the thin dark one of the page instead of the browser's own.

- A toast stands in the bottom right corner where there is room beside the input field, and else right above the field. It used to float 92px above the edge, and over the last lines of a long draft.

- A plugin unpinned from the sidebar, or a view unpinned from the header's menu, stays so after a reload, and in every browser: what you unpin on the desktop is unpinned on the phone. dsh keeps these choices in memory only.

- A session whose folded messages leave the screen empty loads earlier ones by itself until it is full. It used to wait behind a "Load earlier" button.

- After a turn that failed there is as much room before your next message, and above the input field, as after a reply.

- "More" in the sidebar has one highlight, whether pointed at or open. In its menu the pin no longer lies on the "Update" mark or on the check of the open page.

- A message sent while the agent works no longer touches the line above it, and it does not move when the agent takes it in.

## [0.5.0] - 2026-12-25

### Added

- Outputs in the session panel: every file the agent delivered in the session and every artifact it made with Artifact Studio, the newest first, however old the turn. A click opens it on the right.

- Sources in the session panel: the files and pictures you attached, the connectors the agent called, and the web pages it read. A file that cannot be previewed, like a zip, leads to the message it came with.

- With the plugin [Open Artifacts](https://www.npmjs.com/package/dsh-open-artifacts) installed, its canvases, slides and documents open in the right sidebar beside the chat, under their own names and without a browser's address bar. Outputs lists those of the session, and they take Hookah Harness's colours.

- Those pages come through dsh's own port, so a forwarded dsh needs no second one. Links to them in the chat open beside it.

- They can be opened from a phone or another computer as well, when dsh has a web address, for example over Tailscale. That takes names below a domain of yours, set up once; the README says how.

- A background job opens as a page beside the chat, with its command in colour and the output as it comes. In the narrow panel most lines broke in two.

- A session that has others folded under it shows when the change request of one of them needs you: red for failed checks, amber for a conflict or requested changes. A session linked only to requests its parent is linked to as well adds no second icon.

- When the connection to dsh is gone, a line above the input field says so on a phone and beside the folded sidebar, with a button to try again. dsh said nothing there.

### Changed

- Files have one set of quiet line icons instead of coloured ones: on the files the agent hands over and those you attach, in the lists of files and in the file viewer.

- Code blocks in replies and messages are a thin line around the text, in four calm colours, a little larger, and without a title row or the button for wrapping. While you scroll a long one, only its copy button stays at the top.

- The text is set in [Allo](https://github.com/joshpuckett/allo), in Latin and Russian letters. It comes with the plugin, so dsh looks the same on every computer. A font chosen in dsh's settings still wins.

- Links are blue and underlined. The "New" line above what you have not read takes the accent colour instead.

- The row under the start screen's input field is the one of a session: the access level and what plugins add are behind the button at its end.

- Corners are true circles, in the input field, cards, messages, menus, rows and buttons. dsh draws them a little squarer, which made them look tighter than they are.

- A question with several answers has check boxes, and the card says how many are chosen. It used to look like a question with one answer.

- The cards that wait for you are lower, with smaller buttons, except on touch screens. A main button that does nothing yet is a quiet grey everywhere, and chosen check boxes are blue like the switches.

- Under the pointer everything takes the same step: lighter in the dark theme, darker in the light one. Some buttons used to go the other way, others did not react at all. Disabled ones stay still.

- The send button is a deeper orange that lights up under the pointer in the dark theme and darkens in the light one. Main buttons and switches follow the same rule.

- The agent asks for decisions with dsh's question card, not with a choice inside an interactive reply. Only the card marks the session as waiting for you. Choices in earlier replies still work.

- Subagents and background jobs that have ended are one line in the session panel, such as "Show 7 finished", below the ones that run. Failed ones are counted in red.

- Background jobs in the session panel are called what the agent called them, instead of the start of their command. The card that comes up when you point at one says how and why it ended.

- Change requests in the session panel are quieter: no lines between them, the sidebar's icons, the facts as plain lines of text, and Merge as a small main button.

- "Show more" and "Show less" look the same everywhere: words only, in quiet grey.

- The row at the foot of the sidebar says which dsh this is: the computer's name and the profile. It said "Signed in to DeepSeek" when DeepSeek did not tell your name; a name it does tell comes first.

- "Disconnected", "Reconnecting" and "Connected" stand in that row for as long as they last, without a coloured box beside it that cut the name.

- New Session scrolls away with the other rows of the sidebar. It used to stay in place, with the rows below sliding under it. In Safari a swipe on the session list now moves those rows away first, as in other browsers.

- The lists of the sidebar and the session panel have three text sizes: names, a step smaller for headings, workspaces, times and "Show more", and the smallest for second lines. On a phone each is a little larger.

- On a phone the input field has fully round ends and stands as far from the sides as the text. The model is at the left of the row below it, the context at the right.

- The line "Inherited history above" in a forked session is a grey wave, like the one that marks what is new.

- Artifacts in the session panel say what they are, such as Design, Slides or Document, at the end of the row, where a long name no longer pushes it out.

### Fixed

- dsh on a phone's home screen has Hookah Harness's icon and name. It used to be dsh's own; remove the old icon and add it again.

- On an iPhone with round corners, the input field, the account bar and menus end above the line at the bottom of the screen, clear of the corners. This is for dsh opened from the home screen.

- An iPhone no longer blurs the title bar and the top of the sidebar, as iOS does from version 26 on.

- On a phone, opening the sidebar or the on-screen keyboard no longer makes Safari restyle the whole chat, which held both up in a long one.

- A menu on a phone slides in without a grey block over the page. What you press lights up or dims for that moment only, and iOS lays no grey box over it. The account row stands in the middle of its bar.

- The start screen's field shows its whole hint on most phones. On narrower ones it ends in "…" and no longer in half a letter.

- When the open session is archived, in this window or elsewhere, the window goes to a new session in the same workspace. It used to forget the workspace.

- The start screen without a workspace has no dashed frame any more, which did not fit the input field.

- Background jobs in the session panel, and the panel's button, show what runs in the background only. dsh lists every shell command there while the agent waits for it, so short ones flashed by.

- The button that goes to the newest message comes up from 200 pixels above the end. It used to cover the last line as soon as you scrolled a little.

## [0.4.0] - 2026-12-23

### Added

- Interactive replies: the agent can put charts, tables you sort and filter, comparisons, steps, facts, tabs and notes into a reply. They draw line by line while it writes.

- Choices and forms inside a reply. A press is sent at once and shows like an answered question, and the part keeps your choice marked.

- A setting for them in Settings, General, Chat experience: "Interactive replies" is "When useful" by default, or "When I ask", or "Off". Unless it is off, it adds about 600 tokens to the instructions of a session you talk to.

- Other plugins can say which session another one belongs under, and the sidebar nests it there: `ctx.inject(['sessionOwners'], c => c.effect(() => c.sessionOwners.set('my-plugin', { childId: ownerId })))`. It runs only where this plugin's sidebar does.

### Changed

- Calmer working animations in one size, that of the text: a glowing ember while the agent thinks, and one of its own for writing. The words of a tool's line and of the lines while no tool runs start at the same place.

- While no tool runs the conversation says what it waits for: "Waiting for the model", "Writing" or "Finishing up", with the time once it takes more than ten seconds.

- The line about background work has no loader any more: its moving gradient says that something runs, and its words start where the text does.

- Status dots in the sidebar are 6px, a little smaller.

- Lines about the conversation itself, such as a compaction, a slash command, a repeated request or a failed turn, look like "Completed in": grey words in the text's size, without an icon. "Context compacted" says how much and opens the summary; while it runs, the line carries the working animation.

- A reply that was cut off by the output limit has a "Continue" button, and a turn that failed on the connection a "Try again" button. Before, you had to write "continue", or find the round arrow on the send button.

- Toasts stand at the bottom right and look like the menus, with their actions as buttons. In a session they stand above the level of the input field, so they never cover the send button; on a phone they stay at the top, under the header.

- One amber sign says that something waits for you, and the words beside it say what: "Waiting for your answer", "your review" or "your approval".

- Questions, plan reviews, command approvals and computer-use approvals share one card: what is asked, what you need to know, then the buttons. The amber strips and headers are gone.

- A command approval is as wide as the conversation and shows the command as code, with its line breaks and colours. A tag names the access it asks for, and the agent's reason stands under the title. A script over ten lines scrolls in its block, which says how many lines it has.

- A question card takes the conversation's width once a question or an option needs more than three lines. A question over eight lines scrolls by itself, so the answers stay in view. File names and code in it show as code.

- The hookah has a new hose: an S that passes behind the flask, with the mouthpiece pointing up at the left. The logo, the plugin's icon, the README banners and the start screen share it, and the smoke rings leave from the new mouthpiece.

- The row under the input field is quiet: folder, model and context bar. The access choice moved into the card behind the bar and returns to the row, in amber for full access, whenever it is not "Workspace Write".

- Everything plugins add around the input field, buttons included, is a named row of that card. A button such as Artifact Studio's used to stay in the row as a small icon.

- The card shows how much of the context window messages, tools and system prompt take, what is free, and has a "Compact now" button. With "Performance & usage" on "Compact" it shows plain rows too, not badges.

- Long sessions stay quick. A reply is written at 57 frames a second with a history of 160 turns loaded, where dsh without the plugin reaches 14; typing, scrolling and opening steps there are three to five times faster than before.

- A session opens in less than half the time, faster than without the plugin: its last messages are drawn first, the older ones right after.

- The page starts with the window itself: sidebar, logo and input field stand where you left them, and the rest fades in. dsh's start screen in the middle shows only when something fails.

- While a session opens, the shape of a conversation stands where its messages will be. Older messages show the same grey lines above the first one instead of a button, and your place does not move.

- The file list, a file's changes and your balance load with the same grey shapes. They come after a fifth of a second, so what is quick does not flicker.

- The page starts about as fast as without the plugin. The scripts are a third smaller, and the hookah on the start screen is drawn once everything else is there.

### Fixed

- Chat settings are used and kept: "Performance & usage", "Work details", when details collapse, where links open, and what Enter does while the agent works. Saved values were ignored, and a change was lost with the next start.

- A picture or file attached to a message stands on a row above the text. It used to push the plus button and the text to its right while the draft was one line.

- The cross that removes an attachment is a quiet round button on the corner, not a white disc over the picture.

- Older messages that arrive while you hold the scrollbar go in when you let go. dsh kept them back until "Load earlier" was pressed.

- The reason a command or a compaction failed is shown whole. It used to be cut off at the end of the line.

- The line about background work stays one line. A job whose command is a script used to spill it over the conversation; the line now shows the agent's own description of the command.

- A command the agent is waiting on no longer counts as background work when a hook rewrote it.

- No stray border above the working animation while a turn finishes.

- Coming back to a session you left in the middle shows the place you were reading. It could land thousands of pixels away, or at the end.

- A session you leave no longer stays in memory.

## [0.3.0] - 2026-12-23

### Added

- dsh's Plugins page shows the plugin as Hookah Harness, with a description and a hookah icon, instead of the package name and dsh's stock icon.

### Changed

- Windows from 480 to 767 px wide have the plugin's look now: one title bar, the one-line input field with its row, and the sidebar as a drawer over the chat. Settings fill such a window, with their pages in a row at the top.

- Phones have their own layout: one title bar whose title opens the views, files and the session's actions, and a one-line input field with permission, model and context under it while you type. On every touch screen a tap on a message shows its buttons.

- On phones every menu, the session card and the session panel slide up from the bottom, with rows a finger can hit. A tap beside one or a drag down closes it. The model and its effort are chosen in one sheet.

- On phones the session list has the two-line rows of the wide sidebar, and opened work details put each step's kind above its text. A question takes the input field's place with large answers, the start screen has its field at the bottom, and settings rows are taller.

- When a turn edited several files, its "Edited N files" line opens a list of them under it, where it used to open the comparison of the first file. Pressing a file opens its own comparison.

- Quieter lines: cards and dividers are close to the page, half-pixel lines part the sidebar, header and session panel, and only things you type in or press have a stronger outline. The main text in dark is a little brighter.

- Settings are wider and quieter: every page is a plain list of rows, with dropdowns that show only their value and a small switch for the theme. Agent presets are a list, and "Open configuration file" is at the foot of the menu. The screens that open from settings follow the same look.

- The row under the input field keeps the workspace, the permission, the model and a context bar, and no longer cuts text. The bar's tooltip has the numbers; a click opens one card with the context, the session's counters and the chips other plugins add.

- A session's pull request shows as one icon beside its title, in GitHub's shapes: green when its checks passed, amber when it needs you, violet when merged, grey for drafts, running checks and closed ones. Failed checks put a red cross in its place.

- The card on hovering a session is shorter: title, state with its age, then the pull request. The folder path shows only when the list is not grouped by workspace. Session and workspace cards look like the menus and follow the light theme.

- Messages waiting in the queue are grey until you point at one or open it.

- Switches are blue with a white knob, in settings and everywhere else, so the orange accent stays with running work.

- The faintest text in the light theme now has enough contrast to read, and Context Insights is white there like every other page. The open page looks like the open session in the sidebar.

- The account bar at the foot of the sidebar is a third shorter, with a line from edge to edge and an arrow that shows it opens a menu. The header and the one-line input field have the same height, 44px instead of 48.

- Less empty room above and below your messages: the buttons that show on hover use that room instead of adding to it.

- Chevrons in a turn's work share one quiet grey, and tags on the Plugins page are grey.

- Each theme has one red for deleted lines, failures and Uninstall. Dark had a pale one and a strong one.

- Code in steps is 12px throughout and follows dsh's code size setting, and the session panel's Context section has no text smaller than 12px.

- The browser tab says Hookah Harness, after the session's title, and shows the hookah icon.

- Session titles and status lines that don't fit fade out just before the row's icon instead of ending in an ellipsis, and an answered question stands further from its answer.

- A message of yours longer than 12 lines shows its first 10 with "Show more", and "Show less" once it is open.

- Queued messages take one line each, with their buttons on that line, and open on a click. Up to three show, then the number of the others. A plugin that draws message text as Markdown no longer makes a queued message fill the space above the input field.

- The working animation is larger beside its text, most of all while the agent thinks, where it no longer fades out between two curls.

### Fixed

- A long session title is cut before the view menu instead of running under it.

- On touch screens the Sessions header shows its buttons, and a session's dot and its ··· menu no longer overlap: the menu stands in the open session's row.

- The outline of menus, dialogs and toasts no longer lets the text behind it show through.

- Sessions open several times faster: a test session went from 1.3 s to 0.2 s, against 0.14 s on stock dsh. Moving the pointer and opening turns or steps cost about as little as on stock dsh again.

- Streaming no longer slows down with the number of turns one message of yours set off.

- The chevron of the "Edited N files" line sits right after the counts, not at the far end of the conversation.

- The buttons under a reply show while the pointer is on any turn your message set off, not only the last one, and stay on the way from the text to them.

- A click on the first line of an opened thought closes it, as on every other row. Only its chevron did when the text was longer than one line.

## [0.2.0] - 2026-12-22

### Added

- Opening a session that finished work while you were away draws a blue wavy "New" line above the first part you haven't read, however many turns ran. It uses the read position dsh already keeps, so it works in every browser.

- More room between the end of the conversation and the composer on wide screens: 48px instead of 16px.

- A hookah identity in place of dsh's whale: a hookah mark and "hookah" beside the HARNESS badge in the sidebar, and a faint dot-matrix hookah behind the new-session screen. Click empty space there for bubbles and smoke rings; every other click draws it in code. The "Preview" badge is gone.

- The working animation shows what the turn is doing: a swirl while it thinks, smoke rings while it reads or searches, bubbles while it edits or runs commands, and a hopping hookah while subagents work. Each one stays at least a second and swaps with a short fade. With Reduce Motion on, each is a still frame.

- While work runs in the background, the conversation ends with a line that says what, like "1 subagent working, 2 background jobs running", and which one when it is a single item. Commands the agent is waiting on don't count. With the session panel hidden, clicking the line opens it.

### Changed

- A turn's work reads in three levels: replies stay bright, step-group titles and turn lines are grey, and an opened group is one outlined card with a row per step (its kind, then the detail). Group titles count the work, like "Ran 2 commands, wrote a file, and 2 more".

- Steps show in the same cards in every work-details mode, where dsh lists bare rows on Verbose and for a running turn on Detailed. Detailed's running cards are open and follow the newest step; Verbose's are always open, at full height; Compact leaves thoughts out.

- A turn woken by a notice opens with one line, like "Background task updated · 2s", whose chevron opens the notice text and the turn's work together. Footer times read "3 min ago", with the full date on hover, and footer icons are smaller.

- With "Replies After Collapse" on All replies, a folded turn's line folds only the work before its first reply. Work after a middle reply shows where it happened, as its own group line between the replies.

- Edit counts in steps stay green and red, and paths underline only on hover. What an opened turn or notice line shows starts right under it, an answered question card included.

- An opened step card has no lines between steps, starts what a step opens under the detail column, and fills blocks without outlines. Step kinds are one word, like Context, Subagent or Tool. A Think row that fits on its line has no chevron; a longer one opens from that line, its chevron in place.

- Opening part of a turn grows it downward, so closing it puts the text back where it was. What an opened turn line reveals sits indented behind a thin line, the step kinds line up in one column, and boxes that scroll fade at their edges.

- Only the last turn with a reply before your next message has a footer. Its Copy takes every reply since your message, and Usage adds those turns up and lists each one. Footers, the latest included, show while you hover their message.

- Text sits 16px apart and trace lines get 24px around them. Edited files are one grey line that opens the review, and your messages' footers match the agent's: buttons, then "3 min ago".

- The jump-to-latest button sits in the middle of the conversation, away from send, and uses the send arrow pointing down. While a turn runs it shows the working animation in an accent ring (hover shows the arrow). While a question waits it reads "Needs your input" and replaces the separate chip above the composer.

- The composer is 16px wider than the conversation on each side again. Send is a plain grey arrow until there is something to send, + is larger and white, and stop is a white square without the accent.

- On wide screens the composer hides complete Markdown markers: `> `, `# ` and `- ` make a quote, heading or bullet, and `**bold**` hides its asterisks until the caret touches it. Backspace at a line's start removes the marker. You send exactly what you typed.

- Lists in the composer continue on Shift+Enter (`- `, or the next number), and Shift+Enter on an empty item ends the list. A draft with a list, heading, quote or code block puts + and send under the text.

- Code blocks in the composer: type a fence like ` ```js ` and press Shift+Enter to open a block with dsh's syntax colours (a bare fence opens as `plaintext`). Shift+Enter adds a line inside the block; ArrowDown leaves it. Backspace in an empty block removes it.

- Pressing "N sessions" while one of those nested sessions is open takes you to the parent session and folds them.

- The dsh-context plugin's Insights, Context and Fleet views take the theme: a toned-down palette, no bold text, flat sections, larger donuts, and soft tiles for what you click. dsh's change-requests card in the session panel sits flat, with colour only on its status icons and diff counts.

- On wide screens the question card shows the question in the body size and all text in full, with no fold-away chevrons. A chosen option keeps its letter and gets a blue check at the right; Skip is in the text colour. There is no close button: Esc does what it did.

- Your answers to a question card show on the agent's side, in a quiet outlined card of each question over its answer, without the short header labels, a time or a copy button.

- In the session panel's lists, a running item is a dot in a turning ring. Completed, failed, stopped and idle items are a plain tick, cross or dash with no circle around them.

- When a turn ends and its work folds, the reply stays where it is and the rows above slide into place, where dsh leaves empty space below the reply. New steps in a running card grow in instead of jumping.

- A new session appears in the sidebar once you send its first message, not while its new-session screen is open.

- Your messages take up to four fifths of the chat's width, with a little more room above and below the text.

### Fixed

- A second press on + closes the menu the first press opened.

- The docked session panel's right padding matches its left, and its header button no longer animates while the panel is open.

- The changed-files card and the session panel's context percentage are no longer bold.

- The Trajectory view sits on the page background, like the header and the chat, instead of a raised grey that read as a layer above the conversation.

- A question card no longer slips under the composer when the next question is shorter, and after the last answer the conversation follows the agent's reply. Scrolling away yourself still leaves the card where you put it.

## [0.1.0] - 2026-12-20

### Added

- A neutral dark and light theme for the dsh web client, with system fonts and Lucide icons. Below 768 px dsh keeps its own layout.

- A session sidebar of two-line rows with status dots and corner pins, and child sessions nested one level under their parent.

- A one-row conversation header, a narrower transcript, your own messages rendered as Markdown, and a question card inside the conversation.

- A composer that stays one line until the draft wraps, shows Markdown as you type it, and keeps its chips on a row underneath.

- The session panel docks as a column beside the transcript and can be resized.

- The composer, session panel, question card and sidebar come from copies of dsh's packages built for dsh 0.3.0-rc.2. On another dsh they show stock dsh and dsh prints a warning at startup.

[unreleased]: https://github.com/Misery7100/hookah-harness/compare/v0.9.0...HEAD
[0.10.0]: https://github.com/Misery7100/hookah-harness/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/Misery7100/hookah-harness/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/Misery7100/hookah-harness/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/Misery7100/hookah-harness/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/Misery7100/hookah-harness/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/Misery7100/hookah-harness/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/Misery7100/hookah-harness/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/Misery7100/hookah-harness/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Misery7100/hookah-harness/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Misery7100/hookah-harness/releases/tag/v0.1.0
