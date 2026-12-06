# Architecture

Data flows one way, through pure functions, entirely in the browser:

```
CSV file ─▶ decode ─▶ parseSncfCsv ─▶ buildTripDataset ─▶ computeWrappedStats ─▶ buildWrappedView ─▶ React components
(File API)  encoding   trips section     stations + km        numbers, one period     texts + screens      mockup port
```

`importSncfCsv(file)` in `src/lib/parsing/index.ts` runs the first three steps; `App.tsx` runs the rest.

## Modules

| Path | Role |
| --- | --- |
| `src/lib/parsing/decode.ts` | UTF-8 strict, falling back to Windows-1252 (the real export encoding) |
| `src/lib/parsing/parseSncfCsv.ts` | Finds the trips section by its columns, groups tickets into trips |
| `src/lib/parsing/stations.ts`, `data/gares.json` | Station label → city + GPS (SNCF Open Data, ODbL — see `data/README.md`) |
| `src/lib/parsing/dataset.ts` | Attaches stations/distances to trips, drops upcoming departures, lists periods |
| `src/lib/parsing/computeWrappedStats.ts` | Every number the screens show, for one period |
| `src/lib/parsing/ranking.ts` | Adaptive top-N (`rankTop`): never more rows than distinct items |
| `src/lib/wrapped/` | Display model: texts, which screens exist, star/map geometry (`buildWrappedView`) |
| `src/lib/routes.ts` | Public pages' URLs, titles and descriptions; link and history helpers |
| `src/lib/css.ts` | Turns the mockup's inline CSS strings into React `style` objects |
| `src/components/wrapped/` | The wrapped: `Wrapped.tsx` runs its 8 screens as stops on the landing's engine (`useStops`), `parts.tsx` (a stop, sticker placement), `reveal.ts` (numbers and bars, played when the visitor rests on a stop), `ShareCard.tsx`, `PeriodSheet.tsx` |
| `src/components/landing/`, `data/`, `legal/` | Landing + import sheet, the "get your data" (GDPR e-mail) page and the legal page. The landing is five full-screen "stops" along a train line: `stops.ts` (pure motion math, tested), `useStops.ts` (scroll-driven rendering, gentle wheel/keyboard glide, `goTo`), `StopsLine.tsx` (the line, its stations and the "next stop" display, shared with the wrapped), `LandingDemo.tsx` (coded wrapped example with fictional data). Styles: `src/styles/landing.css` (stops), `wrapped.css`, `pages.css` (sheets, pages, error screen) |
| `src/components/Stickers.tsx` | Hand-drawn stickers (landing, wrapped, pages): one die-cut SVG filter whose edge is scaled to the displayed width |
| `src/components/Logo.tsx` | The brand mark (landing hero, shareable card); its line draws itself once, on the landing's first appearance |
| `src/components/debug/` | Calculation panel, reachable with `?debug` |
| `public/` | Copied as-is into `dist/`: the favicon set (`favicon.svg`, the same drawing as `Logo.tsx`, plus PNG fallbacks). Never user data |
| `scripts/` | `build-stations.mjs` (referential), `inspect-csv.ts` (console), `make-sample-csv.ts` (fictional exports), `prerender.tsx` (public pages → static HTML, see below) |

## Decisions (validated with the owner, 2026-09-19)

Details of the CSV side are in `csv-format.md`.

- **Options excluded.** "Option posée" rows are unpaid holds. `parseSncfCsv(text, { includeOptions: true })` exists for comparison only.
- **A trip = one departure + origin + destination.** Ticket lines sharing them are merged and their amounts summed (a TER + TGV journey, or an exchange).
- **Round-trip ticket = 2 trips** (the return date is not in the file; both legs are attributed to the outbound month).
- **Distances are estimates**: great-circle between stations × `RAIL_DETOUR_FACTOR` (1.2, `geo.ts`). The UI says so. No duration exists in the file, so nothing shows "hours on board".
- **Home city ("hub")** = city with the most departures + arrivals in the period. It is excluded from the destinations ranking, and comes first in route labels.
- **Cities** group stations of one commune (INSEE code) and take the common name prefix ("Lyon Part Dieu" → "Lyon"). Known limit: a single-station city keeps its full name ("Bordeaux Saint-Jean"); accepted.
- **Adaptive screens**: a screen without data is removed and the others renumbered; rankings shrink; headings switch to singular/tie wording. All in `buildWrappedView`.
- **Map**: `projectToFranceMap` is an exact affine fit of the mockup's schematic map. The frame zooms when all cities are close; the France outline is only drawn at moderate zoom. A route reaching a foreign city (real coordinates — see `data/README.md`) is drawn as if it truly reached that position, then cut and faded (gradient) exactly where it crosses the outline actually on screen (the region's when zoomed on one, France's otherwise) — see `foreignCut` in `mapModel.ts`. `regionOf` (a point matching no bundled French region) is how a foreign city is told apart from a domestic one.

## Prerendering (SEO/GEO)

`npm run build` ends with `scripts/prerender.tsx`: for each public page of `src/lib/routes.ts` (landing, `obtenir-mes-donnees/`, `mentions-legales/`) it renders `<App route=… />` with `react-dom/server` into its own `dist/<path>/index.html`, with that page's `<title>`, description, canonical and inline JSON-LD (`src/lib/structuredData.ts`: `WebApplication` on the landing, `HowTo` plus `FAQPage` on the data-request page, whose steps and FAQ it shares with `DataRequestPage` so markup and visible text can't drift), so crawlers that don't run JS (Bing, AI crawlers) read each page's text. GitHub Pages has no rewrites; one file per URL (rather than a `404.html` fallback) keeps HTTP 200. `main.tsx` then hydrates it (`hydrateRoot`) when `#root`'s `data-route` matches the URL; otherwise (`?debug`, or a server answering with another page's file) it starts from an empty root. Only data-free states are rendered, with no file imported.

The same script writes `dist/sitemap.xml` from `ROUTES`, so it can't drift from the prerendered pages. `public/robots.txt` (copied as-is by Vite) allows crawling and points to it.

Navigation between pages uses `<a href>` (crawlable, and a modified click still opens a new tab) intercepted by `linkClick` for in-place `history.pushState`; `App` listens to `popstate` for back/forward. The wrapped view has no URL (it holds the user's data): it gets its own history entry at the landing's URL, so "back" leaves it, and it is never restored after a reload. Rules for anything these pages render:

- No `window`/`document`/`matchMedia` during render (effects are fine): the build has no DOM, and the client's first render must produce the same markup. Viewer-dependent choices go in CSS (e.g. `prefers-reduced-motion` for the logo intro).
- Without scripting, the landing's stops fall back to a plain stacked page (`@media (scripting: none)` in `landing.css`).

## Porting the mockup

The mockup (`SNCF Wrapped v3.dc.html`, outside the repo) was converted to JSX by a script instead of retyped, then edited:

The 2026-12 redesign (the "stops" mockup, also outside the repo) replaced the scroll-revealed wrapped with stops along a line, like the landing:

- Styles live in class-based sheets (`landing.css`, `wrapped.css`, `pages.css`). The shareable card (`ShareCard.tsx`) keeps inline `css(...)` strings, so its PNG export (html-to-image) matches the preview.
- The period's accent colour is the CSS variable `--ac` (and `--rail`, the travelled line), set by `Wrapped` (`accentFor`); each screen keeps its own pastel (`SECTION_ACCENTS`).
- `useStops` writes the stops' motion straight to the DOM every frame (`[data-item]`, `[data-pop]` stickers, the terminus line to `[data-endcta]`), so keep those properties out of the JSX `style` props. `reveal.ts` plays a stop's `[data-roll]` numbers and `[data-bar]` bars when the visitor rests on it, and resets the others.
- Stickers: phones show a stop's main sticker; from 761px wide, a collage of up to 3 placed around the headline (`placed()` in `parts.tsx`).
- Reduced motion (`prefers-reduced-motion: reduce`): stops cross-fade with everything in place, bars switch instantly, rolling numbers show their final value and the map shows the whole period (`prefersReducedMotion()` in `animation.ts`, read when an animation starts). A rolling number's animated text is `aria-hidden`; a `.sr-only` copy carries its real value(s).

## Privacy design

Nothing derived from the user's data leaves the browser: no `fetch`/XHR, no third-party fonts (Schibsted Grotesk is self-hosted), no `localStorage`; the imported data lives in React state only. The stations referential is a static chunk loaded with a dynamic `import()`. `privacy.test.ts` fails if a network API or tracker appears in application code under `src/`.

The one exception is page-view analytics: a GoatCounter `<script>` in `index.html` (outside `src/`, so outside the test's scan), a self-hosted-friendly, cookie-less counter. It only sees anonymous page views — it has no access to the CSV or anything computed from it, which live entirely in React state and never reach `index.html`'s scope.

An `ErrorBoundary` shows an "Incident voyageur" screen (and discards the file from memory) instead of a blank page.

## Testing

`npm run check` = lint (oxlint) + typecheck + Vitest + build. Besides unit tests, `src/lib/wrapped/invariants.test.ts` pushes hundreds of random fictional exports through the whole chain and checks invariants (no `NaN`, adaptive rankings, consistent totals, screen numbering). More seeds: `FUZZ_SEEDS=2500 npm test -- invariants`. UI is checked by hand with fictional profiles (`npm run sample`, see `self-improvement.md`).
