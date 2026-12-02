/*
 * Regenerates public/og.png, the static link-preview image (Open Graph / Twitter Card), from the landing's
 * first stop, so the preview always matches the site's current design.
 * Generic on purpose: the landing only shows fictional figures, never anything from a user's export
 * (CLAUDE.md constraint #1).
 *
 * Usage: start the site (`npm run dev`), then `npm run og` (or `npm run og -- http://localhost:4173/`).
 * Needs Playwright with a Chromium (`npx playwright install chromium` if it isn't on the machine).
 */
import { createRequire } from 'node:module'

// Not a project dependency: resolved like `require` (so a global install found through NODE_PATH works too).
const { chromium } = createRequire(import.meta.url)('playwright')

const url = process.argv[2] ?? 'http://localhost:5173/'

// The page as a picture: no button to click, no "next stop" display, a bigger title for a small thumbnail.
const POSTER_CSS = `
  .stops-btn, .pn-fine, .stops-display, .stops-names { display: none !important; }
  .pn-eyebrow { font-size: 22px !important; gap: 12px !important; }
  .pn-eyebrow svg { width: 32px !important; height: 32px !important; }
  .pn-title.is-hero { font-size: 72px !important; }
  .pn-lead { font-size: 24px !important; }
`

const browser = await chromium.launch()
try {
  // Reduced motion: every element is in its final place, with no entrance animation half-way through.
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: POSTER_CSS })
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'public/og.png' })
  console.log('public/og.png written from', url)
} finally {
  await browser.close()
}
