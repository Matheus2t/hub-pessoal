import { test, expect } from '@playwright/test';

for (const width of [1366, 390]) {
  for (const [path, expected] of [['juros-simples', '1.030,00'], ['price', '1.020,07'], ['sac', '1.020,00']]) {
    test(`${path} calculates and displays schedule at ${width}`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/#/${path}`);
      const tool = page.locator('finance-calculator');
      await tool.getByLabel('Taxa informada').getByRole('button', { name: 'Mensal', exact: true }).click();
      await tool.getByLabel('Período em').getByRole('button', { name: 'Meses', exact: true }).click();
      await tool.getByLabel(path === 'juros-simples' ? 'Capital inicial' : 'Valor financiado').fill('1.000,00');
      await tool.getByLabel('Taxa mensal', { exact: true }).fill('1');
      await tool.getByLabel('Prazo', { exact: true }).fill('3');
      const response = page.waitForResponse(r => r.url().includes('/api/finance/') && r.request().method() === 'POST');
      await tool.getByRole('button', { name: 'Calcular', exact: true }).click();
      expect((await response).status()).toBe(200);
      await expect(tool.locator('metric-card').first()).toContainText(expected);
      const assumptions = tool.locator('details.calculator-disclosure');
      await expect(assumptions).not.toHaveAttribute('open', '');
      await assumptions.locator('summary').click();
      await expect(assumptions).toContainText(path === 'juros-simples' ? 'Juros simples sobre o capital inicial' : 'Primeira parcela após um mês');
      if (path === 'juros-simples') await tool.locator('results-table summary').click();
      await expect(tool.locator('tbody tr')).toHaveCount(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: info.outputPath(`${path}-${width}.png`), fullPage: true, animations: 'disabled' });
      await page.getByRole('button', { name: 'Ativar tema claro' }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: info.outputPath(`${path}-${width}-light.png`), fullPage: true, animations: 'disabled' });
    });
  }
}

test('catalog search, annual units and invalid period', async ({ page }) => {
  await page.goto('/#/calculadoras');
  await page.getByRole('searchbox', { name: 'Buscar calculadora' }).fill('SAC');
  await expect(page.locator('tool-card')).toHaveCount(1);
  await page.getByRole('link', { name: 'Abrir Financiamento SAC' }).click();
  const tool = page.locator('finance-calculator');
  await tool.getByLabel('Taxa informada').getByRole('button', { name: 'Mensal', exact: true }).click();
  await tool.getByLabel('Taxa informada').getByRole('button', { name: 'Anual', exact: true }).click();
  await tool.getByLabel('Período em').getByRole('button', { name: 'Meses', exact: true }).click();
  await tool.getByLabel('Período em').getByRole('button', { name: 'Anos', exact: true }).click();
  await tool.getByLabel('Taxa anual').fill('0');
  await tool.getByLabel('Prazo', { exact: true }).fill('51');
  await tool.getByRole('button', { name: 'Calcular', exact: true }).click();
  await expect(tool.getByRole('alert')).toContainText('50 anos');
  await tool.getByLabel('Prazo', { exact: true }).fill('1');
  await tool.getByRole('button', { name: 'Calcular', exact: true }).click();
  await expect(tool.locator('metric-card').first()).toContainText('1.000,00');
  await expect(tool.locator('tbody tr')).toHaveCount(12);
});

test('catalog search also matches the tool description',async({page})=>{
  await page.goto('/#/calculadoras');
  await page.getByRole('searchbox',{name:'Buscar calculadora'}).fill('renda futura');
  await expect(page.locator('tool-card')).toHaveCount(1);
  await expect(page.locator('tool-card')).toContainText('Aposentadoria');
});

test('compound accepts annual rate and whole years', async ({ page }) => {
  await page.goto('/#/calculadora');
  const tool = page.locator('compound-calculator');
  await expect(tool.getByLabel('Taxa de juros anual', { exact: true })).toHaveValue('10,03');
  await tool.getByLabel('Taxa informada').getByRole('button', { name: 'Mensal', exact: true }).click();
  await tool.getByLabel('Taxa informada').getByRole('button', { name: 'Anual', exact: true }).click();
  await tool.getByLabel('Período em').getByRole('button', { name: 'Meses', exact: true }).click();
  await tool.getByLabel('Período em').getByRole('button', { name: 'Anos', exact: true }).click();
  await tool.getByLabel('Taxa de juros anual', { exact: true }).fill('12,682503013196972');
  await tool.getByLabel('Aporte mensal', { exact: true }).fill('0');
  await tool.getByLabel('Prazo da simulação', { exact: true }).fill('1');
  await tool.getByRole('button', { name: 'Simular investimento' }).click();
  await expect(tool.locator('metric-card').first()).toContainText('1.126,84');
});

test('fixed annual loan rate default uses at most two decimal places', async ({ page }) => {
  await page.goto('/#/price');
  const tool = page.locator('finance-calculator');
  await expect(tool.getByLabel('Taxa anual', { exact: true })).toHaveValue('12,68');
});

test('empty compound amount and rate fields are sent as zero', async ({ page }) => {
  let submitted: Record<string, unknown> | undefined;
  await page.route('**/api/calculations', async route => {
    submitted = route.request().postDataJSON() as Record<string, unknown>;
    const months = Number(submitted.months);
    await route.fulfill({
      status: 200,
      json: {
        final_amount: '0.00',
        total_invested: '0.00',
        total_interest: '0.00',
        monthly_withdrawal: '0.00',
        total_withdrawn: '0.00',
        withdrawal_shortfall: '0.00',
        evolution: Array.from({ length: months }, (_, index) => ({
          month: index + 1,
          interest: '0.00',
          deposit: '0.00',
          withdrawal: '0.00',
          balance: '0.00',
          invested: '0.00',
        })),
      },
    });
  });

  await page.goto('/#/calculadora');
  const tool = page.locator('compound-calculator');
  await tool.getByLabel('Capital inicial', { exact: true }).fill('');
  await tool.getByLabel('Aporte mensal', { exact: true }).fill('');
  await tool.getByLabel('Retirada mensal (opcional)', { exact: true }).fill('');
  await tool.getByLabel('Taxa de juros anual', { exact: true }).fill('');
  for (const label of ['Capital inicial', 'Aporte mensal', 'Retirada mensal (opcional)', 'Taxa de juros anual']) {
    await expect(tool.getByLabel(label, { exact: true })).toHaveAttribute('placeholder', '0');
  }
  await expect(tool.getByLabel('Prazo da simulação', { exact: true })).not.toHaveAttribute('placeholder', '0');
  const response = page.waitForResponse(r => r.url().endsWith('/api/calculations') && r.request().method() === 'POST');
  await tool.getByRole('button', { name: 'Simular investimento' }).click();
  expect((await response).status()).toBe(200);
  expect(submitted).toMatchObject({
    initial_capital: 0,
    monthly_contribution: 0,
    monthly_withdrawal: 0,
    monthly_rate: 0,
    months: 24,
    rate_unit: 'annual',
    period_unit: 'months',
  });
  await expect(tool.locator('metric-card').first()).toContainText('0,00');
});

test('compound years hide the maximum until exceeded and reject fractions', async ({ page }) => {
  await page.goto('/#/calculadora');
  const tool = page.locator('compound-calculator');
  const term = tool.getByLabel('Prazo da simulação', { exact: true });
  const maxNotice = tool.getByText('O máximo é 50 anos.', { exact: true });

  await expect(tool.getByRole('button', { name: 'Anual', exact: true })).toBeVisible();
  await expect(tool.getByRole('button', { name: 'Anual efetiva', exact: true })).toHaveCount(0);
  await expect(tool.getByText('Até 50 anos; frações são aceitas.', { exact: true })).toHaveCount(0);
  await expect(maxNotice).toHaveCount(0);
  await term.fill('50');
  await expect(maxNotice).toHaveCount(0);
  await term.fill('51');
  await expect(maxNotice).toBeVisible();
  await term.fill('1,5');
  await expect(tool.getByText('Informe anos inteiros ou escolha meses.', { exact: true })).toBeVisible();
});
