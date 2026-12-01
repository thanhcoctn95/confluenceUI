
![Confluence UI homepage](./docs/confluence-ui-homepage.png)

<p align="center">
  <a href="https://confluence-ui.vercel.app">
    <img alt="Confluence UI — React UI for AI agents" src="https://img.shields.io/badge/Confluence%20UI-React%20UI%20for%20AI%20agents-111111?style=for-the-badge">
  </a>
</p>

<p align="center">
  <a href="https://github.com/cavaldos/confluenceUI/blob/main/public/catalog/AFFECTUI-LICENSE.txt"><img alt="MIT notice" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://confluence-ui.vercel.app/docs"><img alt="shadcn registry" src="https://img.shields.io/badge/shadcn-registry-111111?style=flat-square"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111111?style=flat-square">
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind-4-111111?style=flat-square">
  <img alt="268 pieces" src="https://img.shields.io/badge/pieces-268-111111?style=flat-square">
  <img alt="75 free items" src="https://img.shields.io/badge/free%20items-75-2f6bff?style=flat-square">
  <a href="https://github.com/cavaldos/confluenceUI/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/cavaldos/confluenceUI?style=flat-square&color=111111"></a>
</p>

<p align="center">
  <a href="https://confluence-ui.vercel.app"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://confluence-ui.vercel.app/components"><b>Browse library</b></a>
  &nbsp;·&nbsp;
  <a href="https://confluence-ui.vercel.app/docs"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a>
  &nbsp;·&nbsp;
  <a href="https://confluence-ui.vercel.app/design-system"><b>Design system</b></a>
</p>

**UI for AI agents — and the rest of your app.** Confluence UI is a catalog of hand-designed React components, screens, blocks, illustrations and motion effects for AI products. Every Free item is **one TSX file with its Tailwind CSS file beside it**: copy it or install it with the shadcn CLI, and the code is yours. Pro entries link to their upstream pages on [Affect UI](https://www.affectui.com); their source is not distributed here. The catalog currently holds **268 pieces**: 162 components, 51 screens, 16 blocks, 31 illustrations and 8 motion effects.


## Showcase

Short recordings of the React demos in this repository, not the upstream Pro source. Select a preview to try it on the website.

<table>
<tr>
<td width="50%" valign="top">
<a href="https://confluence-ui.vercel.app/components/agent-fleet"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/agent-fleet-dark.webp">
<img alt="Agent Fleet live demo" src="./.github/assets/showcase/agent-fleet-light.webp" width="100%">
</picture></a><br>
<a href="https://confluence-ui.vercel.app/components/agent-fleet"><b>Agent Fleet</b></a> · <a href="./src/catalog/code/components/agent-fleet/">Source</a><br>
<sub>Inspect agents and their sub-agents side by side.</sub>
</td>
<td width="50%" valign="top">
<a href="https://confluence-ui.vercel.app/components/agent-metro-map"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/agent-metro-map-dark.webp">
<img alt="Agent Metro Map live demo" src="./.github/assets/showcase/agent-metro-map-light.webp" width="100%">
</picture></a><br>
<a href="https://confluence-ui.vercel.app/components/agent-metro-map"><b>Agent Metro Map</b></a> · <a href="./src/catalog/code/components/agent-metro-map/">Source</a><br>
<sub>Follow a run: each agent is a line, each step a station.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://confluence-ui.vercel.app/components/context-window"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/context-window-dark.webp">
<img alt="Context Window live demo" src="./.github/assets/showcase/context-window-light.webp" width="100%">
</picture></a><br>
<a href="https://confluence-ui.vercel.app/components/context-window"><b>Context Window</b></a> · <a href="./src/catalog/code/components/context-window/">Source</a><br>
<sub>See what fills the context window and free up tokens.</sub>
</td>
<td width="50%" valign="top">
<a href="https://confluence-ui.vercel.app/components/agent-cursors"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/agent-cursors-dark.webp">
<img alt="Agent Cursors live demo" src="./.github/assets/showcase/agent-cursors-light.webp" width="100%">
</picture></a><br>
<a href="https://confluence-ui.vercel.app/components/agent-cursors"><b>Agent Cursors</b></a> · <a href="./src/catalog/code/components/agent-cursors/">Source</a><br>
<sub>Follow agent cursors, suggestions, and comments in a shared doc.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://confluence-ui.vercel.app/components/data-table"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/data-table-dark.webp">
<img alt="Data Table live demo" src="./.github/assets/showcase/data-table-light.webp" width="100%">
</picture></a><br>
<a href="https://confluence-ui.vercel.app/components/data-table"><b>Data Table</b></a> · <a href="./src/catalog/code/components/data-table/">Source</a><br>
<sub>Select, edit, and sort cells like a spreadsheet.</sub>
</td>
<td width="50%" valign="top">
<a href="https://confluence-ui.vercel.app/components/diff-timeline"><picture>
<source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/diff-timeline-dark.webp">
<img alt="Diff Timeline live demo" src="./.github/assets/showcase/diff-timeline-light.webp" width="100%">
</picture></a><br>
<a href="https://confluence-ui.vercel.app/components/diff-timeline"><b>Diff Timeline</b></a> · <a href="./src/catalog/code/components/diff-timeline/">Source</a><br>
<sub>See what an agent changed in a pull request, edit by edit.</sub>
</td>
</tr>
</table>

See the [local demos](#local-demos) table for the full set of source files.

## Contents

- [Why Confluence UI](#why-confluence-ui)
- [Choose the UI for your workflow](#choose-the-ui-for-your-workflow)
- [Install](#install)
- [Usage](#usage)
- [Use it with AI tools](#use-it-with-ai-tools)
- [Components](#components)
- [Blocks, illustrations and motion](#blocks-illustrations-and-motion)
- [Local demos](#local-demos)
- [Pro items](#pro-items)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)
- [Star History](#star-history)

## Why Confluence UI

- **Made for agents.** Runs, tool calls, approvals, handoffs, context windows, traces and the ordinary UI around them: inputs, menus, tables, charts and screens.
- **Real previews.** Ready items run as actual React in the catalog, not as images. The theme switch shows both light and dark modes.
- **One file per piece.** Free items ship a `.tsx` file and one Tailwind CSS file. No animation library and no extra UI dependency.
- **Agent-ready installs.** A shadcn registry plus MCP setup let Claude Code, Cursor, VS Code or Codex find and add items for you.
- **Code you own.** Copy the source from the Code tab, change a color or a radius, and keep everything else.
- **Accessible by default.** Real buttons, labels, keyboard support and reduced-motion handling.

## Choose the UI for your workflow

Confluence UI is the presentation layer of an AI product. Your app supplies runtime data, wires up tools and enforces permissions; the pieces render that state and expose callbacks for your actions.

- **Agent UI:** task plans, run progress, decisions and outcomes for delegated work. Start with the [Agent Fleet](https://confluence-ui.vercel.app/components/agent-fleet) or [Agent Lanes](https://confluence-ui.vercel.app/components/agent-lanes) preview.
- **AI chat UI:** composers, streaming answers, citations and reply actions. See [AI Answer](https://confluence-ui.vercel.app/components/ai-answer) and [Cited Answer](https://confluence-ui.vercel.app/components/cited-answer).
- **Human in the loop:** review a proposed action and its target before the backend runs it. See [Approval Gates](https://confluence-ui.vercel.app/components/approval-gates).
- **Tool-call and run UI:** make tool activity, results and failures readable. See [Agent Monitor](https://confluence-ui.vercel.app/components/agent-monitor) and [Agent Flame Graph](https://confluence-ui.vercel.app/components/agent-flame-graph).
- **Screens and blocks:** drop a whole chat, CRM or analytics screen into an app and adapt it. Browse the [library](https://confluence-ui.vercel.app/components).

The [docs](https://confluence-ui.vercel.app/docs) cover the library, installation and MCP; the [design system](https://confluence-ui.vercel.app/design-system) documents the color, type, spacing and motion tokens.

## Install

### Requirements

- **React 19**, with or without TypeScript
- **Tailwind CSS v4** in the host project
- Any React setup: Next.js, Vite, Remix or plain React
- The `@/*` import alias if you use the shadcn CLI (Next.js and shadcn set it up by default)

### With the shadcn CLI

Each Free item has its own registry URL. Run `npx shadcn@latest init` first if you don't already have a `components.json`, then add the namespace to it:

```json
{
  "registries": {
    "@confluence": "https://confluence-ui.vercel.app/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @confluence/badge
```

The TSX and CSS files land in `components/ui/confluence/`, together with the MIT notice. You can also use the full URL without a namespace:

```bash
npx shadcn@latest add https://confluence-ui.vercel.app/r/badge.json
```

### Copy and paste

Open a Free item, switch to the **Code** tab and copy the TSX and CSS files into the same folder. Import the stylesheet after `@import "tailwindcss";` in your Tailwind v4 entry point, then import the component. Keep the [Affect UI MIT notice](public/catalog/AFFECTUI-LICENSE.txt).

For local demos, copy every file listed in the Code tab into one folder — several of them have a demo, data or icon file alongside the component.

### Run the catalog locally

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. On the same Wi-Fi or LAN, use `http://<dev-machine-ip>:3000`; the dev server automatically allows the machine's IPv4 addresses for hot reload. For custom LAN hostnames, add `NEXT_ALLOWED_DEV_ORIGINS=confluence.local,ui.lan` to `.env.local` and restart — hostnames only, without a scheme or port. Keep the server on trusted networks and don't forward its port to the internet.

Sidebar badges show the workflow statuses from [`.status-overrides.json`](.status-overrides.json) in both dev and production. New items without an entry show **Waiting**. To enable `/manager` and the status editing controls locally, copy [`.env.example`](.env.example) to `.env`, set `NEXT_PUBLIC_CATALOG_MODE=dev`, and restart `npm run dev`. Leaving the variable blank or setting it to `prod` keeps the badges read-only, as does every production build. Dev edits are saved directly to the JSON file; commit its diff to share those changes.

Tailwind is wired through the Turbopack loader in [`next.config.ts`](next.config.ts) and the import in [`src/app/globals.css`](src/app/globals.css). [`public/catalog/components.json`](public/catalog/components.json) maps entries to their source files; live examples are wired in [`src/app/catalog-examples.tsx`](src/app/catalog-examples.tsx). Anything under `public/` is downloadable, so don't put secrets there.

## Usage

```tsx
import { Badge } from "@/components/ui/confluence/badge";

export function RunStatus({ state }: { state: string }) {
  return <Badge tone="success" dot>{state}</Badge>;
}
```

Props, keyboard notes and live states for every item are on its catalog page, for example [Badge](https://confluence-ui.vercel.app/components/badge). If you copy files by hand, add `@import "./badge.css";` after your Tailwind import.

## Use it with AI tools

Confluence publishes its Free items as a shadcn registry; Pro items are not distributed. Set up the official shadcn MCP server for your editor (choose one):

```sh
npx shadcn@latest mcp init --client cursor
npx shadcn@latest mcp init --client claude
npx shadcn@latest mcp init --client vscode
```

Enable the shadcn server in Cursor, approve it in Claude Code if prompted, or start it from `.vscode/mcp.json` in VS Code. If MCP is already configured, just add the `@confluence` namespace from [Install](#with-the-shadcn-cli). Try asking your agent: "Find Badge in `@confluence` and add it to this project."

To test against a local deployment, use `http://localhost:3000/r/{name}.json` in `components.json` and run `node scripts/smoke-registry.mjs` while Next.js is running.

## Components

75 Free items install from the registry. The tables link to their live previews; Pro components are listed under [Pro items](#pro-items).

| Name | What it is | Install |
| --- | --- | --- |
| [Thinking Loader](https://confluence-ui.vercel.app/components/thinking-loader) | A small working pill for AI replies | `npx shadcn@latest add @confluence/thinking-loader` |
| [Badge](https://confluence-ui.vercel.app/components/badge) | A small status label that carries the color | `npx shadcn@latest add @confluence/badge` |
| [Avatar](https://confluence-ui.vercel.app/components/avatar) | A person's picture or initials on a soft color of their own | `npx shadcn@latest add @confluence/avatar` |
| [Breadcrumb](https://confluence-ui.vercel.app/components/breadcrumb) | Where a page sits and the way back up | `npx shadcn@latest add @confluence/breadcrumb` |
| [Card](https://confluence-ui.vercel.app/components/card) | The card every screen is built from | `npx shadcn@latest add @confluence/card` |
| [Checkbox](https://confluence-ui.vercel.app/components/checkbox) | A real checkbox with a label and a second line, a some-of-them state for Select all, an error and a card row | `npx shadcn@latest add @confluence/checkbox` |
| [Color Picker](https://confluence-ui.vercel.app/components/color-picker) | A swatch button that opens a color card | `npx shadcn@latest add @confluence/color-picker` |
| [Date Picker](https://confluence-ui.vercel.app/components/date-picker) | Pick one day in the Text Field's look | `npx shadcn@latest add @confluence/date-picker` |
| [Dropdown Menu](https://confluence-ui.vercel.app/components/dropdown-menu) | Actions and choices behind any trigger | `npx shadcn@latest add @confluence/dropdown-menu` |
| [Pagination](https://confluence-ui.vercel.app/components/pagination) | Pages of a long list | `npx shadcn@latest add @confluence/pagination` |
| [Popover](https://confluence-ui.vercel.app/components/popover) | A small floating card attached to its trigger | `npx shadcn@latest add @confluence/popover` |
| [Rating](https://confluence-ui.vercel.app/components/rating) | Stars or thumbs up and down for an AI answer | `npx shadcn@latest add @confluence/rating` |
| [Select](https://confluence-ui.vercel.app/components/select) | Pick one option in the Text Field's look | `npx shadcn@latest add @confluence/select` |
| [Switch](https://confluence-ui.vercel.app/components/switch) | On or off for things that apply right away | `npx shadcn@latest add @confluence/switch` |
| [Tag Input](https://confluence-ui.vercel.app/components/tag-input) | Several values in one field as chips | `npx shadcn@latest add @confluence/tag-input` |
| [Text Area](https://confluence-ui.vercel.app/components/text-area) | The multi-line twin of the Text Field | `npx shadcn@latest add @confluence/text-area` |
| [Text Field](https://confluence-ui.vercel.app/components/text-field) | One input for every form | `npx shadcn@latest add @confluence/text-field` |
| [Time Picker](https://confluence-ui.vercel.app/components/time-picker) | A time of day you type or pick | `npx shadcn@latest add @confluence/time-picker` |
| [Context Menu](https://confluence-ui.vercel.app/components/context-menu) | The menu a right-click opens, right at the pointer | `npx shadcn@latest add @confluence/context-menu` |
| [Hover Card](https://confluence-ui.vercel.app/components/hover-card) | A preview of what a link or name points to | `npx shadcn@latest add @confluence/hover-card` |
| [OTP Input](https://confluence-ui.vercel.app/components/otp-input) | The verification code field done right | `npx shadcn@latest add @confluence/otp-input` |
| [Segmented Control](https://confluence-ui.vercel.app/components/segmented-control) | Switch between two to six options | `npx shadcn@latest add @confluence/segmented-control` |
| [Code Block](https://confluence-ui.vercel.app/components/code-block) | Code to read and copy | `npx shadcn@latest add @confluence/code-block` |
| [Dialog](https://confluence-ui.vercel.app/components/dialog) | A modal window on a dimmed backdrop | `npx shadcn@latest add @confluence/dialog` |
| [Form Field](https://confluence-ui.vercel.app/components/form-field) | The frame around any control | `npx shadcn@latest add @confluence/form-field` |
| [Message Actions](https://confluence-ui.vercel.app/components/message-actions) | The quiet bar under an AI message | `npx shadcn@latest add @confluence/message-actions` |
| [Number Input](https://confluence-ui.vercel.app/components/number-input) | A field for one number | `npx shadcn@latest add @confluence/number-input` |
| [Profile Menu](https://confluence-ui.vercel.app/components/profile-menu) | Account card with the signed-in user, menu actions and profile setup progress | `npx shadcn@latest add @confluence/profile-menu` |
| [Tips Panel](https://confluence-ui.vercel.app/components/tips-panel) | Grid of short tips with one action each | `npx shadcn@latest add @confluence/tips-panel` |
| [Tool Call Card](https://confluence-ui.vercel.app/components/tool-call-card) | An agent's tool call in one line | `npx shadcn@latest add @confluence/tool-call-card` |
| [Tooltip](https://confluence-ui.vercel.app/components/tooltip) | A small dark label for one control | `npx shadcn@latest add @confluence/tooltip` |
| [Button](https://confluence-ui.vercel.app/components/button) | Primary, secondary, ghost and destructive buttons with icons, sizes and a shimmering loading state | `npx shadcn@latest add @confluence/button` |
| [Filter Menu](https://confluence-ui.vercel.app/components/filter-menu) | Grouped filters with removable chips, collapsible checkbox groups, Clear all and full keyboard control | `npx shadcn@latest add @confluence/filter-menu` |
| [Reaction Bar](https://confluence-ui.vercel.app/components/reaction-bar) | Like, comment, repost and share in one pill | `npx shadcn@latest add @confluence/reaction-bar` |
| [Skeleton](https://confluence-ui.vercel.app/components/skeleton) | Gray shapes in the exact size of the content they stand in for | `npx shadcn@latest add @confluence/skeleton` |
| [Smart Recommendation](https://confluence-ui.vercel.app/components/smart-recommendation) | Suggestion card with a confidence signal, alternatives to switch to and accept with undo | `npx shadcn@latest add @confluence/smart-recommendation` |
| [Spinner](https://confluence-ui.vercel.app/components/spinner) | A small turning arc for work that runs right now | `npx shadcn@latest add @confluence/spinner` |
| [Change Summary](https://confluence-ui.vercel.app/components/change-summary) | What moved since last time | `npx shadcn@latest add @confluence/change-summary` |
| [Email Draft](https://confluence-ui.vercel.app/components/email-draft) | Agent-written email for review | `npx shadcn@latest add @confluence/email-draft` |
| [Icon Button](https://confluence-ui.vercel.app/components/icon-button) | A square button that is only an icon | `npx shadcn@latest add @confluence/icon-button` |
| [Progress Tracker](https://confluence-ui.vercel.app/components/progress-tracker) | Onboarding checklist with an animated progress bar, ticks that draw themselves and auto play | `npx shadcn@latest add @confluence/progress-tracker` |
| [Tree View](https://confluence-ui.vercel.app/components/tree-view) | A nested list of folders and files or any hierarchy | `npx shadcn@latest add @confluence/tree-view` |
| [Comment Thread](https://confluence-ui.vercel.app/components/comment-thread) | One comment with replies | `npx shadcn@latest add @confluence/comment-thread` |
| [Separator](https://confluence-ui.vercel.app/components/separator) | A thin line between groups | `npx shadcn@latest add @confluence/separator` |
| [Toggle Group](https://confluence-ui.vercel.app/components/toggle-group) | A row of toggle buttons | `npx shadcn@latest add @confluence/toggle-group` |
| [Decision Inbox](https://confluence-ui.vercel.app/components/decision-inbox) | Open decisions with two quick answers each | `npx shadcn@latest add @confluence/decision-inbox` |
| [Kbd](https://confluence-ui.vercel.app/components/kbd) | A key chip for shortcuts | `npx shadcn@latest add @confluence/kbd` |
| [Scroll Area](https://confluence-ui.vercel.app/components/scroll-area) | A box that scrolls the browser's own way with a slim scrollbar of its own | `npx shadcn@latest add @confluence/scroll-area` |
| [Notification Stack](https://confluence-ui.vercel.app/components/notification-stack) | Notice cards stacked behind each other | `npx shadcn@latest add @confluence/notification-stack` |
| [Resizable](https://confluence-ui.vercel.app/components/resizable) | Panes side by side or stacked with a line between them you can drag | `npx shadcn@latest add @confluence/resizable` |
| [Empty State](https://confluence-ui.vercel.app/components/empty-state) | What a list, table or panel shows while it has nothing yet | `npx shadcn@latest add @confluence/empty-state` |

## Blocks, illustrations and motion

| Name | What it is | Install |
| --- | --- | --- |
| [Logo Marquee](https://confluence-ui.vercel.app/components/logo-marquee) | The endless “Trusted by” strip | `npx shadcn@latest add @confluence/logo-marquee` |
| [Testimonial Wall](https://confluence-ui.vercel.app/components/testimonial-wall) | The landing-page wall of quotes | `npx shadcn@latest add @confluence/testimonial-wall` |

| Name | What it is | Install |
| --- | --- | --- |
| [Cover Flow](https://confluence-ui.vercel.app/components/cover-flow) | Browse covers in 3D | `npx shadcn@latest add @confluence/cover-flow` |
| [Frost Cloud](https://confluence-ui.vercel.app/components/frost-cloud) | A frosted white cloud with eyes cut out of it, on a blue or red-orange sky | `npx shadcn@latest add @confluence/frost-cloud` |
| [Glow Cloud](https://confluence-ui.vercel.app/components/glow-cloud) | A glowing cloud with eyes in red-orange or blue | `npx shadcn@latest add @confluence/glow-cloud` |
| [Integration Beam](https://confluence-ui.vercel.app/components/integration-beam) | Your product between the tools it connects | `npx shadcn@latest add @confluence/integration-beam` |
| [Logo Cluster](https://confluence-ui.vercel.app/components/logo-cluster) | Your mark on a white disc in the middle | `npx shadcn@latest add @confluence/logo-cluster` |
| [Model Orbit](https://confluence-ui.vercel.app/components/model-orbit) | AI model makers evenly around a slanted track | `npx shadcn@latest add @confluence/model-orbit` |
| [Model Wheel](https://confluence-ui.vercel.app/components/model-wheel) | AI model names on a turning drum | `npx shadcn@latest add @confluence/model-wheel` |
| [DACH Region](https://confluence-ui.vercel.app/components/region-dach) | DACH map with fading neighbours and a pastel band along the border, switchable to the US, China, India, Brazil or Japan | `npx shadcn@latest add @confluence/region-dach` |
| [Empty Calendar](https://confluence-ui.vercel.app/components/empty-calendar) | Stack of calendar cards marked empty, fanning out on hover | `npx shadcn@latest add @confluence/empty-calendar` |
| [Tab Overload](https://confluence-ui.vercel.app/components/tab-overload) | Overlapping browser windows where the highlight follows the hovered tab | `npx shadcn@latest add @confluence/tab-overload` |
| [Ghosted Chat](https://confluence-ui.vercel.app/components/ghosted-chat) | Unanswered chat messages marked as read, with a thumbs-down reply on hover | `npx shadcn@latest add @confluence/ghosted-chat` |
| [Lead Sourcing](https://confluence-ui.vercel.app/components/lead-sourcing) | ChatGPT tile linked to Gmail and Grok, with a shine running along the connection | `npx shadcn@latest add @confluence/lead-sourcing` |
| [Enrichment Orbit](https://confluence-ui.vercel.app/components/enrichment-orbit) | Grok tile inside two rings with comets and data nodes orbiting around it | `npx shadcn@latest add @confluence/enrichment-orbit` |
| [Side Folder](https://confluence-ui.vercel.app/components/side-folder) | Glassy blue folder on its side, documents sliding out to the right as the pocket swings open on hover | `npx shadcn@latest add @confluence/side-folder` |
| [Team Invite](https://confluence-ui.vercel.app/components/team-invite) | Connected teammates | `npx shadcn@latest add @confluence/team-invite` |
| [Layer Stack](https://confluence-ui.vercel.app/components/layer-stack) | Isometric stack of five layers with a list beside it | `npx shadcn@latest add @confluence/layer-stack` |
| [Agent Team](https://confluence-ui.vercel.app/components/agent-team) | A prompt types itself and branches out into three agents, each with a role and overlapping tool logos | `npx shadcn@latest add @confluence/agent-team` |
| [Integration Grid](https://confluence-ui.vercel.app/components/integration-grid) | Honeycomb-like wall of integration logos around a bright centre tile with your product mark, fading out toward the edges | `npx shadcn@latest add @confluence/integration-grid` |

| Name | What it is | Install |
| --- | --- | --- |
| [Grid Background](https://confluence-ui.vercel.app/components/grid-background) | A fine line grid that drifts slowly behind your content and fades out towards the edges | `npx shadcn@latest add @confluence/grid-background` |
| [Number Ticker](https://confluence-ui.vercel.app/components/number-ticker) | Odometer-style numbers | `npx shadcn@latest add @confluence/number-ticker` |
| [Shimmer Loader](https://confluence-ui.vercel.app/components/shimmer-loader) | Skeleton blocks that share one soft light sweep, plus shimmering text for “Thinking…” states | `npx shadcn@latest add @confluence/shimmer-loader` |
| [Text Reveal](https://confluence-ui.vercel.app/components/text-reveal) | Text that arrives word by word or letter by letter | `npx shadcn@latest add @confluence/text-reveal` |

## Local demos

These 53 Pro-labeled entries have previews and source built in this repository. Most are ported or reconstructed from Affect UI's public demo bundles; they are not the upstream Pro source and are not in the registry. Open the Code tab on an item to see every file it needs. Some other Pro entries have a live preview without downloadable source.

| Name | What it is | Source |
| --- | --- | --- |
| [Agent Checkpoints](https://confluence-ui.vercel.app/components/agent-checkpoints) | — | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-checkpoints/index.tsx) |
| [Agent Crew](https://confluence-ui.vercel.app/components/agent-crew) | — | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-crew/index.tsx) |
| [Agent Cursors](https://confluence-ui.vercel.app/components/agent-cursors) | Agents working in a document like teammates in a multiplayer editor – live pointers with names, suggestions typed letter by letter and comments beside the page. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-cursors/index.tsx) |
| [Agent Finder](https://confluence-ui.vercel.app/components/agent-finder) | A multi-agent run as a macOS Finder window – every agent a folder, every tool call a document, with Quick Look for what was sent and what came back. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-finder/index.tsx) |
| [Agent Flame Graph](https://confluence-ui.vercel.app/components/agent-flame-graph) | A multi-agent run's call stack as a flame graph – the orchestrator on top, then subagents and their LLM and tool calls, every block as wide as it took. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-flame-graph/index.tsx) |
| [Agent Fleet](https://confluence-ui.vercel.app/components/agent-fleet) | Several agents side by side – each card sums up its sub-agents, and a click opens its tree to the right while the last one folds back into its card. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-fleet/index.tsx) |
| [Agent Graph](https://confluence-ui.vercel.app/components/agent-graph) | Agents and the tools they call as a living network – a pulse along the link for every call and its answer, and agents that turn amber when they need you. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-graph/index.tsx) |
| [Agent Handoff](https://confluence-ui.vercel.app/components/agent-handoff) | A task passed from agent to agent like a relay – at every handoff what went along to the next one, and what got lost on the way. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-handoff/index.tsx) |
| [Agent Lanes](https://confluence-ui.vercel.app/components/agent-lanes) | Where every agent is right now – a live timeline with a lane per agent, tasks growing into “now”, hand-offs drawn between agents and approvals right on the block. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-lanes/index.tsx) |
| [Agent Loop](https://confluence-ui.vercel.app/components/agent-loop) | A run of agents working in steps – Plan, Build, QA, Review, Security – as a row of cards, with every time the run went back drawn as a counted arc underneath. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-loop/index.tsx) |
| [Agent Metro Map](https://confluence-ui.vercel.app/components/agent-metro-map) | A multi-agent run drawn as a metro map – every agent a line, every step a station, lines meeting at an interchange where work is handed over, a train riding each one. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-metro-map/index.tsx) |
| [Agent Monitor](https://confluence-ui.vercel.app/components/agent-monitor) | One agent at work, as a card – its current step with a clock and the bill so far, the finished steps with each tool's logo, and the exact command when it needs your OK. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-monitor/index.tsx) |
| [Agent Queue](https://confluence-ui.vercel.app/components/agent-queue) | The work waiting for your agents, and how fast it moves – jobs glide into worker slots and land in Done or Failed, while a depth chart shows the backlog build up and drain. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-queue/index.tsx) |
| [Agent Recap](https://confluence-ui.vercel.app/components/agent-recap) | What the agents did while you were away – the night as a small chart with a peak per event, then a board of what needs you, what failed and what's done, acted on right on the card | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-recap/index.tsx) |
| [Agent Router](https://confluence-ui.vercel.app/components/agent-router) | A router agent sorting incoming requests to the agents that handle them – a light runs to the chosen agent with a confidence, and unsure requests go to a person | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-router/index.tsx) |
| [Agent Sequence](https://confluence-ui.vercel.app/components/agent-sequence) | One agent run as a sequence diagram – a lifeline for you, every agent and every tool, with calls solid, replies dashed and parallel or retried messages in frames. | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-sequence/index.tsx) |
| [Agent State Machine](https://confluence-ui.vercel.app/components/agent-state-machine) | One agent as a state diagram – every state a card, every transition a line with a count of how often the run took it, retries as loops and the current state glowing | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-state-machine/index.tsx) |
| [Agent Steering](https://confluence-ui.vercel.app/components/agent-steering) | Steer an agent while it works – queue a note for the next step and watch it glide into the plan when the agent picks it up, or interrupt right away | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-steering/index.tsx) |
| [Agent Time Split](https://confluence-ui.vercel.app/components/agent-time-split) | Where an agent's time went – working, tool calls, waiting on you and idle – as a strip of thin ticks under the total, with every part's time and share below | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-time-split/index.tsx) |
| [Agent Timing](https://confluence-ui.vercel.app/components/agent-timing) | An agent run as a timing diagram – a signal line per agent that steps up when it thinks or calls a tool, with hand-offs drawn straight between rows | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-timing/index.tsx) |
| [Agent Trail](https://confluence-ui.vercel.app/components/agent-trail) | The steps an agent works through, as one quiet trail – done steps with their time, the current one branching into live sub-steps, approvals waiting with a dashed ring | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-trail/index.tsx) |
| [Agent Tree](https://confluence-ui.vercel.app/components/agent-tree) | Who started whom – an orchestrator and its sub-agents as a live tree, with status, cost and time on every card, costs rolling up each branch, and branches that fold to one line | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-tree/index.tsx) |
| [Agent Workbench](https://confluence-ui.vercel.app/components/agent-workbench) | One agent at work: the person who asked, the agent with a work area, the files it was given and its tools as cards, joined by soft connectors with a light on the one in use | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/agent-workbench/index.tsx) |
| [Approval Card](https://confluence-ui.vercel.app/components/approval-card) | An agent asks before it acts – risk badge, preview, Approve and Deny with shortcuts, a pausing countdown, and a smooth morph into a resolved row | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/approval-card/index.tsx) |
| [Approval Gates](https://confluence-ui.vercel.app/components/approval-gates) | The approval requests of an agent run as a stack of cards – the one to decide now on top with the diff or arguments, approve, reject or change it, then the next rises | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/approval-gates/index.tsx) |
| [Autonomy Dial](https://confluence-ui.vercel.app/components/autonomy-dial) | How much an agent may do on its own – a three-stop dial, and its real actions gliding between “Runs on its own” and “Asks you first”, with a lock for what always asks | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/autonomy-dial/index.tsx) |
| [Away Summary](https://confluence-ui.vercel.app/components/away-summary) | The “While you were away” card for a chat thread – how long you were gone, what needs you, what failed and what's done, with one action per row | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/away-summary/index.tsx) |
| [Billing Schedule](https://confluence-ui.vercel.app/components/billing-schedule) | Build a billing phase – start date, duration, products with repeats and timing, discount, minimum and live totals | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/billing-schedule/index.tsx) |
| [Breakdown Chart](https://confluence-ui.vercel.app/components/breakdown-chart) | Stacked bar chart with measure, slice and segment pickers, a hover breakdown and a linked table | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/breakdown-chart/index.tsx) |
| [Cited Answer](https://confluence-ui.vercel.app/components/cited-answer) | An AI answer wired to its sources – point at a citation to light up its sentence and source, click to unfold the quoted passage with the matching words marked | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/cited-answer/index.tsx) |
| [Collaboration Stream](https://confluence-ui.vercel.app/components/collaboration-stream) | What agents actually say to each other – a quiet chat showing who each message is from and for, handoffs and questions for you tagged, files as chips and a composer with @ | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/collaboration-stream/index.tsx) |
| [Combobox](https://confluence-ui.vercel.app/components/combobox) | Pick one or many from a searchable, grouped list – chips with avatars, highlighted matches, create-on-the-fly and full keyboard support | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/combobox/index.tsx) |
| [Command Menu](https://confluence-ui.vercel.app/components/command-menu) | Search and run anything from one field – tool actions with logos and ⌘1–⌘5, everyday commands with icons | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/command-menu/index.tsx) |
| [Comments Panel](https://confluence-ui.vercel.app/components/comments-panel) | Comment feed with filters, runnable /edit commands, resolve and a composer | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/comments-panel/index.tsx) |
| [Commit Trail](https://confluence-ui.vercel.app/components/commit-trail) | One line per commit on a blue trail – message, a colored tag for the kind of change and how long ago, open for who wrote it, and merges that fold the commits they brought in | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/commit-trail/index.tsx) |
| [Compact Breakdown](https://confluence-ui.vercel.app/components/compact-breakdown) | A total split into its parts in one small card – numbers roll, the bar glides and the ranked rows trade places when the period changes | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/compact-breakdown/index.tsx) |
| [Conflict Radar](https://confluence-ui.vercel.app/components/conflict-radar) | Agents on their own branches at once, and where they collide – a row per file, a column per agent, each one's way in a sentence to pick from, and Merge once all are settled | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/conflict-radar/index.tsx) |
| [Context Compaction](https://confluence-ui.vercel.app/components/context-compaction) | An agent's context window filling up and being compacted – a bar of slices as wide as their tokens, folding into one summary row, or by hand with Compact now | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/context-compaction/index.tsx) |
| [Context Map](https://confluence-ui.vercel.app/components/context-map) | What fills an agent's context window, as a living treemap – system prompt, tools, memory, files and chat as tiles that glide as it grows, and compaction squeezing old turns | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/context-map/index.tsx) |
| [Context Window](https://confluence-ui.vercel.app/components/context-window) | What fills the model's context, as a field of cells – hover a part to light it up, remove files, and compact the conversation while its cells shimmer and clear | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/context-window/index.tsx) |
| [Cost Waterfall](https://confluence-ui.vercel.app/components/cost-waterfall) | Where the money and tokens of an agent run go – every LLM call, tool call and sub-agent as a waterfall step, the most expensive on top, with a switch between cost and tokens | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/cost-waterfall/index.tsx) |
| [Critical Path](https://confluence-ui.vercel.app/components/critical-path) | An agent run's spans on a timeline, one lane per agent – the critical path that decides when the run ends in full tint, and drag a span to see a what-if | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/critical-path/index.tsx) |
| [Data Table](https://confluence-ui.vercel.app/components/data-table) | Spreadsheet-style table: select cells and ranges, edit in place, copy and paste, undo and sort | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/data-table/index.tsx) |
| [Date Range Picker](https://confluence-ui.vercel.app/components/date-range-picker) | Presets and two calendars with a hover preview, comparison with the previous period or year, full keyboard control | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/date-range-picker/index.tsx) |
| [Decision Card](https://confluence-ui.vercel.app/components/decision-card) | An agent's question, asked the way Claude asks one – its own card above the chat composer with numbered options, Approve / Decline, previews and a row for your own words | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/decision-card/index.tsx) |
| [Decision Table](https://confluence-ui.vercel.app/components/decision-table) | An agent deciding by a DMN decision table – the request on top, rules below checked row by row until the matching rule lights up with its outputs | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/decision-table/index.tsx) |
| [Decision Tree](https://confluence-ui.vercel.app/components/decision-tree) | An agent stuck on a decision lays out its options as a tree – consequences of each branch, risky ones marked, its pick highlighted – and you choose a path or write your own | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/decision-tree/index.tsx) |
| [Deep Research Progress](https://confluence-ui.vercel.app/components/deep-research-progress) | An agent researching a question – the sources it finds on the left, the report taking shape section by section on the right, a line running from each source to the section it feeds | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/deep-research-progress/index.tsx) |
| [Delegate Board](https://confluence-ui.vercel.app/components/delegate-board) | Hand work to your agents by dragging it onto them – each agent previews its new “busy until” time, or switch to Auto and every new task goes to whoever is free first | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/delegate-board/index.tsx) |
| [Diff Timeline](https://confluence-ui.vercel.app/components/diff-timeline) | What an agent changed in a pull request, edit by edit – lines added and removed as two lines laid over each other, a diff bar per file, and every edit's diff on hover | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/diff-timeline/index.tsx) |
| [Experiment Card](https://confluence-ui.vercel.app/components/experiment-card) | An A/B test in two lines that quietly unfolds on hover – variants linked to a tiny chart, a metric switch with rolling numbers, and a winner you pick with a click | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/experiment-card/index.tsx) |
| [Fallback Chain](https://confluence-ui.vercel.app/components/fallback-chain) | One request finding a model that answers, as a flow diagram – it branches to each model in fallback order, failed branches break red, the one that answers runs on to the response | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/fallback-chain/index.tsx) |
| [Fan-out Grid](https://confluence-ui.vercel.app/components/fan-out-grid) | One agent hands a big job to many workers – every task a cell on a live grid that fills in as they get through it, with retries, failures, cost and the time left | [index.tsx](https://github.com/cavaldos/confluenceUI/blob/main/src/catalog/code/components/fan-out-grid/index.tsx) |

## Pro items

193 entries are marked Pro. Their catalog pages link to the original component on [Affect UI](https://www.affectui.com); their source is not in this repository and they are not installable from the Confluence registry.

## Documentation

Project documentation lives in the [`docs/`](docs/) folder, including the [contributing guide](docs/CONTRIBUTING.md).

## Contributing

Found a broken preview, a missing item or a bad install? [Open an issue](https://github.com/cavaldos/confluenceUI/issues/new/choose). See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and the meaning of each status badge. With the dev server running and `agent-browser` installed, run `bash scripts/smoke-ui.sh` to check the manifest and catalog; `node scripts/smoke-registry.mjs` checks every installable Free item.

## License

Free items are adapted from Affect UI's public [MIT-licensed registry](https://github.com/flohoeller/affectui/blob/main/LICENSE); keep the [MIT notice](public/catalog/AFFECTUI-LICENSE.txt) when you copy them. Local demos carry the source headers used in their files. Logos shown in previews belong to their owners and are sample content only.

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=cavaldos/confluenceUI&type=Date)](https://star-history.com/#cavaldos/confluenceUI&Date)

---

<div align="center">

If Confluence UI saves you time, a ⭐ on [GitHub](https://github.com/cavaldos/confluenceUI) helps others find it.

</div>
