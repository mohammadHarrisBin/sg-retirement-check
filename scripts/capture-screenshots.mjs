// Capture the README screenshots from the deployed site.
// Needs Playwright and cwebp:
//   npm install --no-save playwright && npx playwright install chromium --with-deps
//   sudo apt-get install -y webp
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const url = process.env.APP_URL || 'https://mohammadharrisbin.github.io/sg-retirement-check/';
const browser = await chromium.launch();
mkdirSync('assets', { recursive: true });

async function capture(name, viewport, quality) {
  const context = await browser.newContext({ viewport, colorScheme: 'light', deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => {
    const el = document.getElementById('verdict-word');
    return el && /Yes|Not yet/.test(el.textContent);
  });
  await page.evaluate(() => document.fonts.ready);
  const png = `/tmp/${name}.png`;
  await page.screenshot({ path: png });
  execFileSync('cwebp', ['-quiet', '-q', String(quality), png, '-o', `assets/${name}.webp`]);
  await context.close();
}

await capture('screenshot-desktop', { width: 960, height: 718 }, 60);
await capture('screenshot-mobile', { width: 320, height: 692 }, 70);
await browser.close();
console.log('Saved assets/screenshot-desktop.webp and assets/screenshot-mobile.webp');
