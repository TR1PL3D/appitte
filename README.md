# Appitte

**Turn the ingredients you already have into meals you'll actually cook.**

Appitte is a food-tech consumer app. You tell it what's in your fridge and
pantry; it surfaces recipes you can make right now, lets you save favorites,
build a weekly meal plan, and export an auto-generated shopping list for the
gaps.

This repository is the v0 web app — a thin vertical slice we ship and iterate on
from real feedback.

## Stack

- **Next.js (App Router)** + **React 19** — web app framework
- **TypeScript** everywhere
- **Tailwind CSS v4** — styling
- **ESLint + Prettier** — linting and formatting

The data layer (recipes, saved meals, plans) lands in a later milestone; the M0
slice is the scaffold and a placeholder landing page.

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

## CI

`.github/workflows/ci.yml` runs lint, format-check, and build on every push and
pull request. The workflow is committed ahead of a remote so checks are ready
the moment the repo is pushed to GitHub.
