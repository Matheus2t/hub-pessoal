import { test, expect } from '@playwright/test';

const calculators: Array<[string, string]> = [
  ['calculadora', 'compound-calculator'],
  ['juros-simples', 'finance-calculator'],
  ['meta-investimento', 'investment-goal-calculator'],
  ['price', 'finance-calculator'],
  ['sac', 'finance-calculator'],
  ['aposentadoria', 'extended-finance-calculator'],
  ['aluguel-vs-financiamento', 'extended-finance-calculator'],
  ['amortizacao', 'extended-finance-calculator'],
  ['custo-clt', 'extended-finance-calculator'],
  ['cdi-vs-dolar', 'cdi-dollar-calculator'],
  ['ipca', 'ipca-inflation-calculator'],
  ['emprestimo-privado', 'private-loan-calculator'],
];

test('all twelve calculators keep the initial view concise', async ({ page }) => {
  for (const [route, selector] of calculators) {
    await page.goto(`/#/${route}`);
    const tool = page.locator(selector);
    await expect(tool.locator('form'), route).toBeVisible();
    await expect(tool.getByText('Simulação concluída', { exact: true }), route).toHaveCount(0);
    await expect(tool.locator('details[open]'), route).toHaveCount(0);
  }
});

test('compound calculation notes stay available behind a closed disclosure', async ({ page }) => {
  await page.route('**/api/calculations', route => route.fulfill({status:200,json:{
    final_amount:'1000.00',total_invested:'1000.00',total_interest:'0.00',
    monthly_withdrawal:'0.00',total_withdrawn:'0.00',withdrawal_shortfall:'0.00',
    evolution:[{month:1,deposit:'0.00',interest:'0.00',invested:'1000.00',balance:'1000.00'}],
  }}));
  await page.goto('/#/calculadora');
  const tool = page.locator('compound-calculator');
  await tool.getByRole('button', {name:'Simular investimento'}).click();
  const notes = tool.locator('details.calculator-disclosure');
  await expect(notes).not.toHaveAttribute('open','');
  await notes.locator('summary').click();
  await expect(notes).toContainText('Patrimônio final = capital inicial + aportes realizados + juros gerados.');
});
