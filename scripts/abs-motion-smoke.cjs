const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
fs.mkdirSync('artifacts/abs-motion', { recursive: true });
(async () => {
 const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH });
 try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  let calls = 0; await context.route('**/api/**', route => { calls++; return route.abort(); });
  await context.addInitScript(() => localStorage.setItem('gym-tracker.avatar-sandbox.private-device.v1', '1'));
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  const click = name => page.getByRole('button', { name, exact: true }).click();
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:4189/');
  await page.getByRole('complementary', { name: 'Sandbox neste PC' }).waitFor();
  await page.evaluate(async () => {
   const { createInitialState } = await import('/src/data.ts');
   const { selectRoutinePlan } = await import('/src/routinePlans.ts');
   const { database } = await import('/src/storage.ts');
   const state = selectRoutinePlan(createInitialState(), 'ivan');
   delete state.ivanMachineAbsRevision;
   state.workouts[2].exercises = state.workouts[2].exercises.filter(e => e.id !== 'machine-ab-crunch');
   await database.state.put({ id: 'main', value: state });
  });
  await page.reload(); await page.locator('.workout-tile[data-workout="c"]').click();
  const row = page.locator('.exercise-row').filter({ has: page.getByRole('heading', { name: 'Abdominal na máquina', exact: true }) });
  await row.scrollIntoViewIfNeeded(); assert.equal(await row.locator('.set-button').count(), 4);
  assert.match(await row.innerText(), /8–12/);
  await row.locator('[data-motion="machine-ab-crunch"] img').evaluate(img => img.decode());
  const first = await row.locator('[data-motion]').getAttribute('data-position');
  await page.waitForFunction(first => document.querySelector('[data-motion="machine-ab-crunch"]')?.dataset.position !== first, first, { timeout: 6000 });
  await page.screenshot({ path: 'artifacts/abs-motion/ivan-legs.png' });
  await click('Treinos'); await page.locator('.workout-tile[data-workout="e"]').click();
  assert.equal(await page.getByRole('heading', { name: 'Abdominal na máquina', exact: true }).count(), 0);
  await click('Abrir ajustes');
  await page.getByRole('button', { name: /^Editar Legs/ }).click();
  await click('Adicionar exercício'); await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('rodinha');
  const option = page.getByRole('button', { name: 'Selecionar: Abdominal com rodinha', exact: true });
  await option.locator('img').evaluate(img => img.decode()); assert.match(await option.innerText(), /3 séries/);
  await option.click();
  assert.equal(await page.locator('.editor-exercise').last().getByLabel('Séries', { exact: true }).inputValue(), '3');
  await click('Cancelar');
  // Verify catalog additions can be selected for Bruno with three-series defaults.
  await page.evaluate(async () => {
   const { database } = await import('/src/storage.ts');
   const { selectRoutinePlan } = await import('/src/routinePlans.ts');
   const row = await database.state.get('main');
   await database.state.put({ id: 'main', value: selectRoutinePlan(row.value, 'original') });
  });
  await page.reload(); await click('Abrir ajustes'); await page.getByRole('button', { name: /^Editar / }).first().click();
  await click('Adicionar exercício'); await page.getByRole('searchbox', { name: 'Buscar exercício' }).fill('abdominal na maquina');
  await page.getByRole('button', { name: 'Selecionar: Abdominal na máquina', exact: true }).click();
  const last = page.locator('.editor-exercise').last();
  assert.equal(await last.getByLabel('Séries', { exact: true }).inputValue(), '3');
  assert.equal(await last.getByLabel('Meta', { exact: true }).inputValue(), '8–12');
  await click('Salvar alterações'); await click('Treinos'); await page.locator('.workout-tile').first().click();
  const machine = page.locator('[data-motion="machine-ab-crunch"]'); await machine.scrollIntoViewIfNeeded();
  await machine.locator('img').evaluate(img => img.decode());
  assert.equal(await page.locator('.exercise-row').filter({ has: machine }).locator('.set-button').count(), 3);
  for (const width of [320, 390, 768]) {
   await page.setViewportSize({ width, height: 844 });
   assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  assert.equal(calls, 0); assert.deepEqual(errors, []);
  console.log('PASS: saved Ivan Legs migrated to 4×8–12; Lower unchanged; both catalog presets 3 sets; shared animation loads/loops for Bruno and Ivan; mobile layout; no cloud writes.');
 } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
