import { test, expect } from '@playwright/test';

test('empréstimo privado simula taxas mensais do contrato', async ({ page }) => {
  let body: unknown;
  await page.route('**/api/finance/private-loan', async route => {
    body = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        capital: 1000,
        periods: 3,
        final_amount: 1092.62,
        total_interest: 92.62,
        schedule: [
          { month: 1, rate: 2, interest: 20, balance: 1020 },
          { month: 2, rate: 3, interest: 30.6, balance: 1050.6 },
          { month: 3, rate: 4, interest: 42.02, balance: 1092.62 },
        ],
      }),
    });
  });

  await page.goto('/#/calculadoras');
  await page.getByRole('link', { name: 'Abrir Empréstimo privado' }).click();
  await expect(page.getByRole('heading', { name: 'Empréstimo privado', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Calcular' }).click();

  await expect.poll(() => body).toEqual({ capital: 1000, periods: 3, rates: [2, 3, 4] });
  await expect(page.getByText('Simulação concluída')).toHaveCount(0);
  await expect(page.getByText('R$ 1.092,62').first()).toBeVisible();
  const assumptions = page.locator('details.calculator-disclosure');
  await expect(assumptions).not.toHaveAttribute('open', '');
  await assumptions.locator('summary').click();
  await expect(assumptions).toContainText('Juros capitalizados mês a mês sobre o saldo anterior');
  const formBox = await page.locator('.private-loan-simulation').boundingBox();
  const resultBox = await page.locator('.private-loan-summary').boundingBox();
  expect(formBox).not.toBeNull();
  expect(resultBox).not.toBeNull();
  expect(resultBox!.y).toBeGreaterThan(formBox!.y);
  expect(Math.abs(resultBox!.width - formBox!.width)).toBeLessThan(2);
  const fieldRows = await page.locator('.private-loan-fields > *').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().y));
  expect(fieldRows).toHaveLength(3);
  expect(Math.max(...fieldRows) - Math.min(...fieldRows)).toBeLessThan(2);
  const schedule = page.locator('details.private-loan-details');
  await expect(schedule).not.toHaveAttribute('open', '');
  await schedule.locator('summary').click();
  await expect(schedule.locator('tbody tr')).toHaveCount(3);
  await expect(schedule.getByRole('cell', { name: '4%' })).toBeVisible();
});
