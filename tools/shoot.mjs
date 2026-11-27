// Render the four hand-in screenshots from the site's own code.
// A fresh context and direct navigation to the final route avoid stale DOM from hash-only navigation.
import { chromium } from 'playwright';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const base = process.env.CAPTURE_URL ?? 'http://localhost:8099';
const outDir = new URL('../screenshots/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const filters = '#app > form.controls';
const detail = '#app > article.deal-page';
const cards = '#app #results > ul.board > li.card';
const browser = await chromium.launch();

async function shoot(file, { width, height, hash = '#/', phone = false, prep }) {
  const context = await browser.newContext({ viewport: { width, height } });
  try {
    const page = await context.newPage();
    const url = new URL('/', base);
    url.searchParams.set('cap', randomUUID());
    url.hash = hash;
    await page.goto(url.href, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__shotReady === true);
    const isDetail = hash.startsWith('#/deal/');
    await page.locator(isDetail ? detail : filters).waitFor({ state: 'visible' });
    await page.locator(isDetail ? filters : detail).waitFor({ state: 'detached' });
    if (prep) await prep(page);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    if (phone) {
      // Start the phone frame at the first board card, not the stacked filters.
      await page.locator(cards).first().evaluate((card) => card.scrollIntoView({ block: 'start' }));
    }
    await page.waitForTimeout(800);
    const jpeg = await page.screenshot({ path: fileURLToPath(new URL(file, outDir)), type: 'jpeg', quality: 84 });
    const pageHeight = await page.evaluate(() => document.scrollingElement.scrollHeight);
    const maxHeight = phone ? 20_000 : 6_000;
    if (!(pageHeight >= height && pageHeight < maxHeight)) {
      console.warn(`Warning: ${file} document height ${pageHeight}px is outside [${height}, ${maxHeight})px`);
      process.exitCode = 1;
    }
    console.log(`wrote ${file}: ${jpeg.length} bytes (document height ${pageHeight}px)`);
  } finally {
    await context.close();
  }
}

try {
  // 1. board cover — the deal grid with the filter bar
  await shoot('1-board.jpg', { width: 1440, height: 900 });

  // 2. single-deal page — the evidence trail
  await shoot('2-verdict.jpg', { width: 1440, height: 900, hash: '#/deal/roomba-105' });

  // 3. board filtered to one verdict, showing the live count change
  await shoot('3-filtered.jpg', {
    width: 1440, height: 900,
    prep: async (page) => {
      await page.selectOption('#f-verdict', 'NEW_LOW');
      await page.locator(`${cards} .verdict-band.v-newlow`).first().waitFor();
      await page.locator(`${cards} .verdict-band:not(.v-newlow)`).first().waitFor({ state: 'detached' });
    },
  });

  // 4. phone view — deal cards fill the frame
  await shoot('4-phone.jpg', { width: 390, height: 844, phone: true });
} finally {
  await browser.close();
}
