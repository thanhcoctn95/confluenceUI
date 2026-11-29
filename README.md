# Confluence UI

A React and Tailwind CSS v4 catalog inspired by [Affect UI](https://www.affectui.com/components). Open [`/components`](http://localhost:3000/components) to browse 268 entries across Components (162), Screens (51), Blocks (16), Illustrations (31), and Motion (8). Use the **Free** filter to see 75 items adapted from Affect UI’s public [MIT-licensed registry](https://github.com/flohoeller/affectui/blob/main/LICENSE). Pro entries link upstream; the four labeled **Local demo** are independently built Tailwind previews, not the Pro source.

## Run locally

```sh
npm ci
npm run dev
```

On the same Wi-Fi or LAN, open `http://<dev-machine-ip>:3000`. The dev server automatically allows the machine’s IPv4 addresses for hot reload. For custom LAN hostnames, add `NEXT_ALLOWED_DEV_ORIGINS=confluence.local,ui.lan` to `.env.local` and restart. Use hostnames only, without a scheme or port. Keep the dev server on trusted networks; don’t forward its port to the internet.

Tailwind is already configured through the Turbopack loader in `next.config.ts` and the import in `app/globals.css`.

## Use a component

1. Open a free item, such as [Badge](http://localhost:3000/components/badge), and choose **Code**. Copy the TSX and Tailwind CSS files.
2. Import the stylesheet after `@import "tailwindcss";` in your Tailwind v4 entry point, then import the component in React. Keep the [Affect UI MIT notice](public/catalog/AFFECTUI-LICENSE.txt).

[`public/catalog/components.json`](public/catalog/components.json) maps entries to their source files. Live examples are wired in [`app/catalog-examples.tsx`](app/catalog-examples.tsx). Anything in `public/` is downloadable; do not put secrets there.

With the site running and `agent-browser` installed, run `bash scripts/smoke-ui.sh` to check the manifest and catalog.
