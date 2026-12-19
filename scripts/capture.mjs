// Outil local optionnel : `npm install --no-save playwright-core` puis `node scripts/capture.mjs`
// Chrome doit être disponible. Ce n’est pas une dépendance du jeu.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const out = new URL('../docs/screenshots/', import.meta.url);
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/usr/local/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

async function ready(page) {
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
}

async function createCharacter(page, mobile) {
  await page.getByTestId('new-game').click();
  await page.getByTestId('name').fill('Abla');
  await page.getByTestId('gender-femme').click();
  await page.getByTestId('bg-quartier').click();
  if (mobile) await page.getByTestId('next').click();
  await page.getByTestId('hair-tresses').click();
}

async function enterGame(page, mobile) {
  await createCharacter(page, mobile);
  if (mobile) await page.getByTestId('next').click();
  await page.getByTestId('start-game').click();
  await page.getByTestId('skip-tutorial').click();
  const close = page.getByRole('button', { name: 'Fermer le message' });
  if (await close.count()) await close.click();
}

async function shot(page, name) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: new URL(name, out).pathname, fullPage: false });
}

const mobile = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };

for (const [label, viewport] of [
  ['mobile', mobile],
  ['desktop', desktop],
]) {
  const phone = label === 'mobile';
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });

  await ready(page);
  await createCharacter(page, phone);
  await shot(page, `${label}-creation.png`);

  await page.goto('about:blank');
  await ready(page);
  await enterGame(page, phone);
  if (phone) await page.getByTestId('tab-carte').click();
  await shot(page, `${label}-carte.png`);

  if (phone) await page.getByTestId('tab-quartier').click();
  await page.getByTestId('apply-zemidjan').click();
  await page.getByTestId('work').click();
  const event = page.getByTestId('event-modal');
  if (await event.count()) await page.getByTestId('event-choice-last').click();
  await page.getByTestId('job-card').scrollIntoViewIfNeeded();
  await shot(page, `${label}-travail.png`);

  await page.getByTestId('meet-kossi').click();
  await page.getByTestId('dialogue').waitFor();
  await shot(page, `${label}-social.png`);

  await page.close();
}

await browser.close();
console.log('captures ok');
