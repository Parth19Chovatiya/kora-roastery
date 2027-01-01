/**
 * Records crisp high-res screenshots of every hero state from the verified production dist/ build
 * for BOTH 16:9 Pitch (1920x1080) and 9:16 Reel (1080x1920 via 540x960 @ 2x DPR = exact 1080x1920!).
 * Using deterministic frame captures + FFmpeg Ken-Burns motion guarantees 100% crisp 30fps,
 * zero white paint flashes, zero stuttering, and exact brand typography.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const DIST_DIR = path.resolve('c:/Users/lenovo/OneDrive/Desktop/Parth/Projects/Websites/Cafe/dist');
const OUT_DIR = path.resolve('c:/Users/lenovo/OneDrive/Desktop/Parth/Projects/Websites/Cafe/promo-videos/scenes');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

(async () => {
  const { server, url } = await startServer();
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Desktop 1920x1080 scenes (exact 16:9)
    const dCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const dPage = await dCtx.newPage();
    await dPage.goto(url, { waitUntil: 'networkidle' });
    await dPage.evaluate(() => document.fonts.ready);
    await dPage.waitForTimeout(4300);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_01_hero.png') });

    // Dissolve into Slide 01
    await dPage.locator('.k-hero').click({ force: true }).catch(() => {});
    await dPage.waitForTimeout(1800);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_02_pourover.png') });

    // Slide 02 Espresso (dark)
    await dPage.locator('.k-thumb').nth(1).click();
    await dPage.waitForTimeout(1700);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_03_espresso.png') });

    // Slide 06 Burnt Basque (dark gold enso)
    await dPage.locator('.k-thumb').nth(5).click();
    await dPage.waitForTimeout(1700);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_04_basque.png') });

    // Roastery Lab (Matchmaker + Roast Curve)
    await dPage.evaluate(() => document.querySelector('#lab')?.scrollIntoView({ behavior: 'instant' }));
    await dPage.waitForTimeout(700);
    await dPage.getByRole('button', { name: 'Espresso', exact: true }).click();
    await dPage.getByRole('button', { name: 'Rich & Velvet' }).click();
    await dPage.getByRole('button', { name: '03', exact: true }).click();
    await dPage.waitForTimeout(500);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_05_lab.png') });

    // Live Crowd + Countdowns
    await dPage.evaluate(() => {
      document.querySelector('.k-crowd-panel')?.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await dPage.waitForTimeout(500);
    await dPage.getByRole('button', { name: /6p: 94%/i }).click();
    await dPage.waitForTimeout(300);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_06_crowd.png') });

    // Indian Origins + Weekend Calendar
    await dPage.evaluate(() => document.querySelector('#origins')?.scrollIntoView({ behavior: 'instant' }));
    await dPage.waitForTimeout(700);
    await dPage.getByRole('tab', { name: /Araku Valley/i }).click();
    await dPage.getByRole('button', { name: 'Hold a Spot' }).first().click();
    await dPage.waitForTimeout(400);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_07_origins.png') });

    // Editorial Menu (Veg / Eggless / Jain)
    await dPage.evaluate(() => document.querySelector('#menu')?.scrollIntoView({ behavior: 'instant' }));
    await dPage.waitForTimeout(800);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_08_menu.png') });

    // Counter Bag + UPI QR Checkout + Receipt
    await dPage.evaluate(() => document.querySelector('#lab')?.scrollIntoView({ behavior: 'instant' }));
    await dPage.waitForTimeout(300);
    await dPage.getByRole('button', { name: /Add ₹210/i }).click();
    await dPage.waitForTimeout(350);
    await dPage.getByRole('button', { name: '+ Add', exact: true }).click();
    await dPage.waitForTimeout(350);
    await dPage.getByRole('button', { name: 'Checkout via UPI QR' }).click();
    await dPage.waitForTimeout(600);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_09_bag_upi.png') });
    await dPage.keyboard.press('Escape');
    await dPage.waitForTimeout(250);

    // Owner CMS Drawer
    await dPage.getByRole('button', { name: 'Live Floor', exact: true }).click();
    await dPage.waitForTimeout(300);
    await dPage.getByRole('button', { name: 'Owner CMS' }).click();
    await dPage.waitForTimeout(450);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_10_owner_cms.png') });
    await dPage.keyboard.press('Escape');

    // About + Contact
    await dPage.evaluate(() => document.querySelector('#contact')?.scrollIntoView({ behavior: 'instant' }));
    await dPage.waitForTimeout(600);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'd_11_contact.png') });
    await dCtx.close();

    // 2. Mobile 1080x1920 crisp 2x captures (450x800 @ deviceScaleFactor 2.4 -> wait use 360x640 @ 3x = exact 1080x1920!)
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 693 },
      deviceScaleFactor: 2.76923,
    });
    const mPage = await mCtx.newPage();
    await mPage.setViewportSize({ width: 540, height: 960 });
    const mCtx2 = await browser.newContext({
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 2,
    });
    await mCtx.close();
    const mp = await mCtx2.newPage();
    await mp.goto(url, { waitUntil: 'networkidle' });
    await mp.evaluate(() => document.fonts.ready);
    await mp.waitForTimeout(4300);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_01_hero.png') });

    await mp.locator('.k-hero').click({ force: true }).catch(() => {});
    await mp.waitForTimeout(1800);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_02_pourover.png') });

    await mp.locator('.k-thumb').nth(1).click();
    await mp.waitForTimeout(1600);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_03_espresso.png') });

    await mp.locator('.k-thumb').nth(5).click();
    await mp.waitForTimeout(1600);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_04_basque.png') });

    await mp.evaluate(() => document.querySelector('#lab')?.scrollIntoView({ behavior: 'instant' }));
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_05_lab.png') });

    await mp.evaluate(() => document.querySelector('#origins')?.scrollIntoView({ behavior: 'instant' }));
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_06_origins.png') });

    await mp.evaluate(() => document.querySelector('#menu')?.scrollIntoView({ behavior: 'instant' }));
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_07_menu.png') });

    await mp.evaluate(() => document.querySelector('#visit')?.scrollIntoView({ behavior: 'instant' }));
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: path.join(OUT_DIR, 'm_08_specials.png') });

    await mCtx2.close();
    console.log('Recorded all 11 desktop + 8 mobile promo scenes.');
  } finally {
    await browser.close();
    server.close();
  }
})();
