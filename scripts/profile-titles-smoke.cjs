const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function run() {
  const appUrl = new URL(process.env.APP_URL || 'http://127.0.0.1:4196/');
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block',
    });
    await context.route('**/*', route => new URL(route.request().url()).origin === appUrl.origin
      ? route.continue()
      : route.abort());

    const page = await context.newPage();
    await page.goto(appUrl.href);
    await page.getByRole('button', { name: 'Perfil', exact: true }).click();
    assert.equal(await page.locator('.avatar-sandbox-control').count(), 0);

    const titles = page.getByRole('button', { name: /^Títulos de perfil/ });
    await titles.first().scrollIntoViewIfNeeded();
    await page.clock.fastForward(2_000);
    assert.equal(await titles.count(), 1, 'Uma atualização da página deve manter um único botão de títulos');

    await titles.click();
    const category = page.getByRole('combobox', { name: 'Categoria' });
    await category.waitFor();
    assert.ok(await page.locator('.profile-title-list > li').count() > 0);
    await titles.click();
    assert.equal(await category.count(), 0);

    const backgrounds = page.getByRole('button', { name: 'Trocar fundo', exact: true });
    for (let visit = 0; visit < 3; visit++) {
      await backgrounds.click();
      await page.locator('.avatar-editor[open]').getByRole('button', { name: 'Fechar personalização', exact: true }).click();
      await page.clock.fastForward(2_000);
      assert.equal(await titles.count(), 1, 'Voltar dos fundos deve manter um único botão de títulos');
    }
    console.log('PASS: one profile-title button in the mobile layout, including repeated updates and background-shop visits.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
