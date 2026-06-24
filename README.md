# Appitte

**Turn the ingredients you already have into meals you'll actually cook.**

Appitte is a food-tech consumer app. You tell it what's in your fridge and
pantry; it surfaces recipes you can make right now, lets you save favorites,
build a weekly meal plan, and export an auto-generated shopping list for the
gaps.

This repository is the v0 web app — a thin vertical slice we ship and iterate on
from real feedback.

## Live

👉 **https://tr1pl3d.github.io/appitte/**

The full flow is live: enter ingredients → see ranked recipe matches → open a
recipe → build a weekly plan → export the auto-generated shopping list.

## Stack

- **Next.js (App Router)** + **React 19** — web app framework
- **TypeScript** everywhere
- **Tailwind CSS v4** — styling
- **ESLint + Prettier** — linting and formatting

Recipes are bundled into the app (`src/lib/recipes.ts`); saved favorites and the
weekly plan persist in the browser's `localStorage`. There is no server runtime —
the whole MVP ships as a **static export**, which keeps hosting trivial and free.

## Getting started

Requires Node.js 20+.

```bash
npm install      # install dependencies
npm run dev      # start the dev server at http://localhost:3000
```

## Scripts

| Command                | What it does                             |
| ---------------------- | ---------------------------------------- |
| `npm run dev`          | Start the local dev server               |
| `npm run build`        | Production build                         |
| `npm run start`        | Serve the production build               |
| `npm run lint`         | Run ESLint                               |
| `npm run format`       | Format the codebase with Prettier        |
| `npm run format:check` | Check formatting without writing changes |

Because the app is a static export, `npm run build` emits a fully static site to
`out/`. To preview the production build locally, serve that folder with any
static server, e.g. `npx serve out`.

## Deploy

The app is a **static export** (`output: "export"` in `next.config.ts`), so it
deploys to any static host. The live site runs on **GitHub Pages**, published by
`.github/workflows/deploy.yml` on every push to `main` (build → upload → deploy).

GitHub Pages _project_ sites serve from a sub-path, so the build reads
`NEXT_PUBLIC_BASE_PATH` (e.g. `/appitte`) to prefix asset URLs; the workflow sets
it automatically from the repo name. For a root-domain host (or local dev) leave
it unset.

To deploy elsewhere (Netlify, S3/CloudFront, Cloudflare Pages): run
`npm run build` and serve the `out/` directory.

## Analytics

Privacy-respecting and cookieless (`src/lib/analytics.ts`): no cookies, no
`localStorage` tracking, no fingerprinting, and the browser's **Do Not Track**
signal is honored. It records page views and the fridge→plan→list funnel
(`fridge_submitted`, `matches_viewed`, `plan_updated`, `shopping_list_generated`).

Events are sent via `navigator.sendBeacon` to a configurable, Plausible-compatible
endpoint and are a **complete no-op until configured**, so nothing is collected by
default. To enable, set at build time:

| Env var                        | Purpose                                           |
| ------------------------------ | ------------------------------------------------- |
| `NEXT_PUBLIC_ANALYTICS_URL`    | Event ingest endpoint (e.g. a Plausible instance) |
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | Site identifier sent with each event (optional)   |
| `NEXT_PUBLIC_ANALYTICS_DEBUG`  | Set to `1` to log events to the console for QA    |

## CI

`.github/workflows/ci.yml` runs lint, format-check, and build on every push and
pull request.
