import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/');
  await expect(page.locator('.card')).toHaveCount(24);
  await expect(page.getByText(/catalogo remoto/)).toBeVisible();
});
test('CRUD locale, persistenza e ripristino', async ({ page }) => {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await click('Aggiungi dispositivo');
  await page.locator('[name=nuovoNome]').fill('Test Mobile');
  await page.locator('[name=nuovoPrezzo]').fill('199');
  await page.locator('[name=nuovaQuantita]').fill('2');
  await page.locator('input[type=file]').setInputFiles('public/images/phones/iphone-17-pro.webp');
  await page.locator('.image-preview').waitFor();
  await page.locator('button[type=submit]').click();
  await expect(page.locator('.card')).toHaveCount(25);
  await page.getByRole('searchbox').fill('Test Mobile');
  await click('Gestisci');
  await click('Aumenta quantità di Test Mobile');
  await click('Modifica');
  await page.locator('[name=editPrezzo]').fill('155');
  await click('Salva');
  await click('Chiudi gestione');
  await page.reload();
  const row = page.locator('.card').filter({ hasText: 'Test Mobile' });
  await expect(row).toContainText('155,00');
  await expect(row).toContainText('3 pezzi');
  await row.locator('.manage-button').click();
  await click('Elimina');
  await click('Conferma eliminazione');
  await expect(row).toHaveCount(0);
  await page.locator('.manage-button').first().click();
  await click('Elimina');
  await click('Conferma eliminazione');
  await expect(page.locator('.card')).toHaveCount(23);
  await click('Ripristina demo');
  await click('Ripristina dati originali');
  await expect(page.locator('.card')).toHaveCount(24);
});
test('filtri, CSV, confronto e preferenze mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: 'Filtri', exact: true }).click();
  await page.getByLabel('Massimo (€)').fill('1000');
  const count = await page.locator('.card').count();
  expect(count).toBeGreaterThan(1);
  expect(count).toBeLessThan(24);
  const download = page.waitForEvent('download');
  await page.locator('.export').click();
  expect((await download).suggestedFilename()).toBe('devicehub.csv');
  for (const i of [0, 1]) await page.locator('.compare input').nth(i).check();
  await page.getByRole('button', { name: 'Confronta', exact: true }).click();
  await expect(page.locator('.choices section')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await page.getByLabel('Tabella', { exact: true }).click();
  await expect(page.locator('.app')).toHaveClass(/dark/);
  await page.getByLabel('Tema chiaro').click();
  await page.reload();
  await expect(page.getByLabel('Tema scuro')).toBeVisible();
  await expect(page.locator('.table .card')).toHaveCount(24);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('separa tablet e laptop anche dopo una modifica e un refresh', async ({ page }) => {
  const section = (name: string) =>
    page.locator('.sections button').filter({ hasText: name }).click();
  await section('Tablet');
  await expect(page.locator('.card')).toHaveCount(12);
  await page.locator('.manage-button').first().click();
  await page.getByRole('button', { name: 'Modifica', exact: true }).click();
  await page.locator('[name=editNome]').fill('Tablet test');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await page.keyboard.press('Escape');
  await section('Laptop');
  await expect(page.locator('.card')).toHaveCount(12);
  await expect(page.locator('.card').filter({ hasText: 'Tablet test' })).toHaveCount(0);
  await page.reload();
  await section('Tablet');
  await expect(page.locator('.card').filter({ hasText: 'Tablet test' })).toHaveCount(1);
});

test('il dispositivo posteriore resta stabile alla fine del ritardo di ingresso', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  for (const name of ['Smartphone', 'Tablet', 'Laptop']) {
    await page.locator('.sections button').filter({ hasText: name }).click();
    await expect(page.locator('inventory-banner h1')).toContainText(name.toLowerCase());
    const positions = await page.locator('inventory-banner .rear.ready').evaluate((img) => {
      const motion = img
        .getAnimations()
        .find((a) => a instanceof CSSAnimation && a.animationName.endsWith('float'));
      if (!motion?.effect) throw new Error('Animazione di ingresso assente');
      const delay = motion.effect.getTiming().delay;
      motion.pause();
      return [0, delay - 1, delay + 1].map((ms) => {
        motion.currentTime = ms;
        return img.getBoundingClientRect().top;
      });
    });
    expect(Math.max(...positions) - Math.min(...positions), name).toBeLessThan(0.5);
  }
});

test('attende le immagini lente prima di avviare banner e foto del catalogo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/images/**', async (route) => {
    await gate;
    await route.continue();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const images = page.locator('inventory-banner img, .card:first-child .photo img');
  try {
    await expect(images).toHaveCount(3);
    const before = await images.evaluateAll((nodes) =>
      nodes.map((el) => getComputedStyle(el).opacity),
    );
    expect(before).toEqual(['0', '0', '0']);
  } finally {
    release();
  }
  await expect(
    page.locator('inventory-banner img.ready, .card:first-child .photo img.ready'),
  ).toHaveCount(3);
  for (const img of await images.all()) await expect(img).toHaveCSS('opacity', '1');
});
