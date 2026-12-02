# Contributing

## Getting started

```sh
npm ci
cp .env.example .env
# set NEXT_PUBLIC_CATALOG_MODE=dev in .env
npm run dev
```

Status badges on the sidebar and detail pages, as well as the **Manager** (`/manager`), only appear in `dev` mode. Leave the variable empty or set it to `prod` for the default production behavior: badges and Manager are hidden and status changes are blocked. Restart `npm run dev` after editing `.env`.

## Component statuses

| Badge | Value in the file | Meaning | Who may set it |
| --- | --- | --- | --- |
| Waiting | `waiting` | Not implemented yet | Whoever picks up the item (items without an entry default to this) |
| Pending | `pending` | Work in progress, including agent work | The person working on it |
| Ready | `ready` | Code complete, awaiting review | The contributor — **this is the last tag you may set** |
| Free | `done` | Reviewed and accepted by a maintainer | **Maintainers only** |

**Contributors may only change a status up to `Ready`.** Once your component is done, set it to `Ready` and open a PR; a maintainer will review it and change it to `Free`. Do not set `Free` on your own work, even if it looks perfect. `Free` here is a catalog review state, not the Free/Pro access level of an item.

## Changing a status

In dev mode, change the tag on a component's detail page or in `/manager`. Every change is written directly to [`.status-overrides.json`](.status-overrides.json). That file is tracked by Git, so commit the change alongside your PR. Keys look like `"components/agent-fleet"`; a component without a key displays as `Waiting`.

## Packaging a component

1. Pick a `Waiting` item from the catalog and switch it to `Pending` before you start.
2. Put the source in `src/catalog/code/<section>/<id>/` (usually `index.tsx` + `index.css`, optionally `demo.tsx`).
3. Register the item in [`public/catalog/components.json`](public/catalog/components.json) and wire up its preview in [`src/app/catalog-examples.tsx`](src/app/catalog-examples.tsx) if it needs a live demo.
4. Check the component in light and dark modes, then run:

   ```sh
   npm run lint
   node --test tests
   ```

   With the dev server running: `bash scripts/smoke-ui.sh` (requires `agent-browser`) and `node scripts/smoke-registry.mjs` for items installable from the registry.
5. Set the status to `Ready`, commit it together with `.status-overrides.json`, and open a PR with a short description of your work. A maintainer will review it and move it to `Free`.

Report broken previews, missing items, or bad installs via [GitHub issues](https://github.com/cavaldos/confluenceUI/issues/new/choose).
