# joanatrio.com

Scroll-driven portfolio built with TanStack Start, Tailwind CSS v4, GSAP and Lenis.

## Getting started

```sh
pnpm install
pnpm dev
```

## Scripts

| Script             | What it does                              |
| ------------------ | ----------------------------------------- |
| `pnpm dev`         | Dev server with hot reload                |
| `pnpm build`       | Production build into `.output/`          |
| `pnpm start`       | Serves the production build               |
| `pnpm check`       | Biome lint and format check               |
| `pnpm types:check` | TypeScript check                          |

Run `pnpm check --write` to apply Biome's fixes.

## Layout

- `src/routes/`: file routes. Files prefixed with `-` sit next to the route that uses them and are ignored by the router (`-index.hero.tsx` and `-index.scenes.tsx` belong to the home page).
- `src/components/`: components shared across routes.
- `src/lib/`: site content (`site.ts`), SEO tags, the motion setup and the loader→hero handoff.
- `src/hooks/`: React hooks.
- `src/styles/app.css`: Tailwind theme tokens and the shared utilities (`pill`, `link`, `eyebrow`, `zoom`, `ghost-fill`).

Projects, pages and contact details all live in `src/lib/site.ts`. The nav, the sitemap and the project routes read from it.
