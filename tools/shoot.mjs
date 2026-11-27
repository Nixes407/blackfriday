// Render the four hand-in screenshots from the site's own code.
// One fresh page per capture: a hash-only route change never reloads the document,
// so reusing a page composites each shot onto the previous page's stale DOM.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const base = 'http://localhost:8099';
const outDir = '/home/user/blackfriday/screenshots';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();

async function shoot(file, { width, height, path, route, prep }) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  // ?cap=<file> makes the URL unique so a full document load is guaranteed.
  await page.goto(`${base}/${route}?cap=${encodeURIComponent(file)}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  if (path) await page.evaluate((p) => { location.hash = p; }, path);
  await page.waitForTimeout(900);
  if (prep) await prep(page);
  await page.waitForTimeout(700);
  if (!file.startsWith('4-')) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${outDir}/${file}`, type: 'jpeg', quality: 84 });
  await context.close();
  console.log('wrote', file);
}

// 1. board cover — the full deal grid with the filter bar
await shoot('1-board.jpg', { width: 1440, height: 900, route: '', path: '#/' });

// 2. single-deal page — the evidence trail
await shoot('2-verdict.jpg', { width: 1440, height: 900, route: '', path: '#/deal/roomba-105' });

// 3. board filtered to one verdict, showing the live count change
await shoot('3-filtered.jpg', {
  width: 1440, height: 900, route: '', path: '#/',
  prep: async (page) => {
    await page.selectOption('#f-verdict', 'NEW_LOW');
    await page.waitForTimeout(600);
  },
});

// 4. phone view, scrolled so the deal cards fill the frame (a hero shot of copy sells nothing)
await shoot('4-phone.jpg', {
  width: 390, height: 844, route: '', path: '#/',
  prep: async (page) => {
    await page.evaluate(() => {
      const cards = document.querySelectorAll('article, .deal-card, .card');
      const first = cards[0];
      if (first) {
        const top = first.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo(0, top);
      }
    });
    await page.waitForTimeout(700);
  },
});

await browser.close();
