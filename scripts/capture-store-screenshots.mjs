// Capture vraies UI FR pour Microsoft Store (rejet 10.1.1.3).
// Usage: node scripts/capture-store-screenshots.mjs (dev server requis sur 127.0.0.1:4324)
import { chromium } from '@playwright/test';

const URL = 'http://127.0.0.1:4324';

async function shot(browser, { width, height, out, setup }) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => { if (m.type() === 'error') console.log('[console.error]', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(
    () =>
      document
        .querySelector('ag-app')
        ?.shadowRoot?.querySelector('ag-environnements')
        ?.shadowRoot?.querySelectorAll('.envTile')?.length === 4,
    null,
    { timeout: 90000 },
  );
  await page.waitForTimeout(1500);
  if (setup) await setup(page);
  await page.waitForTimeout(800);
  await page.screenshot({ path: out, animations: 'disabled' });
  const box = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  console.log(`${out}: viewport=${box.w}x${box.h}`);
  await page.close();
}

const browser = await chromium.launch();
try {
  // 1920x1080 wide : accueil 4 environnements (vrai UI FR)
  await shot(browser, {
    width: 1920,
    height: 1080,
    out: 'public/images/manifest/screenshot-1920x1080.png',
  });
  // 1366x768 : Geometrie avec segment dessine (vrai UI FR)
  await shot(browser, {
    width: 1366,
    height: 768,
    out: 'public/images/manifest/screenshot-1366x768.png',
    setup: async (page) => {
      await page.click('#Geometrie');
      await page.waitForSelector('ag-menu', { timeout: 30000 });
      await page.waitForTimeout(3000);
      const lineBtn = page.locator('ag-menu icon-button[name="createLine"]');
      await lineBtn.click({ force: true });
      const segBtn = page.locator('shape-selector icon-button[name="Segment"]');
      await segBtn.click({ force: true });
      await page.waitForTimeout(500);
      const box = await page.locator('canvas-container').boundingBox();
      if (!box) throw new Error('canvas box missing');
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.click(x, y);
      await page.waitForTimeout(300);
      await page.mouse.click(x + 120, y);
      await page.waitForTimeout(800);
    },
  });
} finally {
  await browser.close();
}
console.log('done');
