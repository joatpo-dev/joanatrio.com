# joanatrio.com

Joan Atrio's scroll-driven personal website, built with TanStack Start, Tailwind CSS v4, GSAP, Lenis and WebGL.

## Getting started

```sh
pnpm install
pnpm dev
```

## Scripts

| Script             | What it does                              |
| ------------------ | ----------------------------------------- |
| `pnpm dev`         | Dev server with hot reload                |
| `pnpm build`       | Production build into `.cloudflare/`      |
| `pnpm preview`     | Serves the build in Cloudflare's runtime  |
| `pnpm run deploy`  | Builds and publishes to joanatrio.com     |
| `pnpm check`       | Biome lint and format check               |
| `pnpm types:check` | TypeScript check                          |

Run `pnpm check --write` to apply Biome's fixes.

## Layout

The site is one page.

- `src/routes/`: file routes. Files prefixed with `-` belong to the route next to them and are ignored by the router. The home page is `-index.loader.tsx` (the loading screen), `-index.film.tsx`, `-index.story.tsx` and `-index.ending.tsx` (the links and the footer), with the scroll positions they share in `-index.timeline.ts`.
- `src/lib/`: content (`site.ts`, `story.ts`), SEO tags, and the drawings: the spiral (`ribbon.ts`), the bone band (`band.ts`) and the footer's character that wears it (`figure.ts`).
- `src/hooks/`, `src/components/`: shared React parts.
- `src/lib/gsap.ts`: import GSAP from here, so its plugins are registered.
- `src/styles/app.css`: colours, spacing and the `stacked` (portrait) and `short` (landscape phone) variants.
- `public/story/`: the spiral's photos and clips. Each clip needs a `.webp` with the same name, its first frame.

## Look

- **Colours:** bone on dark brown, with taupe for the footer alone. They live in `@theme` in `src/styles/app.css`. No other colours: only the photos and clips bring some. A change there also goes in `ribbon.ts`, `band.ts`, `favicon.svg`, `site.webmanifest` and the `theme-color` tag.
- **Backgrounds** are plain: no patterns, letters or pictures behind the content.
- **The bone bar** is the site's one gesture. On slow connections it opens the site as the band that closes while everything loads and unrolls into the film's frame. At the end it marks a link, then becomes the band around the eyes of the footer's character. No effects that appear in only one place.

## Motion

- **Loading:** the page opens once the film can play without stopping and every photo and the lettering have arrived, or after 10 seconds. The band only shows when that takes over 1.5 seconds. A film that isn't ready by then stays a still picture until it can play. The spiral's clips load after that, behind their photos.
- **Scroll:** a section's animation is a GSAP timeline passed to `followScroll`, where one second is one screen of scroll. Lenis smooths the wheel, and `-index.checkpoints.ts` decides where scrolling rests.
- **Set-up:** `useMotion` runs it, again when the visitor changes their "reduce motion" setting, and undoes it.
- **First positions** of animated elements are `.set()` steps in the timeline. GSAP loses those of nested `from()` steps when the window is resized.

## Changing the content

- **Texts, links and email:** `src/lib/site.ts` and `src/lib/story.ts`. Search engines get Joan's job, employer, city and app from `site.ts`: they must say the same as the story. The texts stay general: the role and the tech stack belong in a CV.
- **Icon and social card:** bone on brown in the lettering of the name, like the site. `og.jpg` is the home screen as a card. `favicon.svg` has its letters as shapes, so no font is needed, plus PNG copies of it for Google, phones and the manifest: `icon-96.png`, `icon-192.png`, `icon-512.png` and `apple-touch-icon.png` (180 px, square corners).
- **A photo or clip on the spiral:** add the file to `public/story/` and its line to a theme in `src/lib/story.ts`.

## Hosting

The site runs on Cloudflare Workers. `cloudflare.config.ts` holds the Worker's name, account and domains.

- **By hand:** sign in once with `pnpm cf auth login`, then `pnpm run deploy`. `pnpm cf deploy --dry-run` checks everything without publishing.
- **Server code** loads in Cloudflare's runtime, which forbids timers and random values while a module loads. `pnpm dev` and `pnpm preview` use the same runtime, so such errors show up there.
- **Videos:** Safari only plays them in byte ranges, which Cloudflare's static files don't support, so `src/server.ts` serves the clips. A new folder with clips goes in `runWorkerFirst` in the config.
