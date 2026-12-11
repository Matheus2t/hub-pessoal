import { test, expect } from '@playwright/test';
import { compareHousing } from '../src/extended-finance';

test('catalog lists all twelve calculators and routes stay reachable', async ({ page }) => {
  await page.goto('/#/calculadoras');
  await expect(page.locator('tool-card')).toHaveCount(12);
  const cards = await page.locator('tool-card').allTextContents();
  expect(cards.findIndex(text => text.includes('Meta de investimento'))).toBe(cards.findIndex(text => text.includes('Juros simples')) + 1);
  for (const [route, title] of [
    ['aposentadoria','Aposentadoria'],['aluguel-vs-financiamento','Aluguel x Financiamento'],
    ['amortizacao','Calculadora de amortização'],['custo-clt','Custo de funcionário CLT']
  ]) {
    await page.goto(`/#/${route}`);
    await expect(page.locator('extended-finance-calculator h1')).toHaveText(title);
    await expect(page.locator('extended-finance-calculator panel-workspace')).toHaveAttribute('fixed-layout','');
  }
});

test('investment goal keeps the form short and shows one monthly result', async ({ page }) => {
  let submitted: Record<string, number> | undefined;
  await page.route('**/api/finance/investment-goal', async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({status:200,json:{years:10,monthly_contribution:'321.50',projected_amount:'50010.00',already_reached:false,reached_without_contributions:false}});
  });
  await page.goto('/#/meta-investimento');
  const tool = page.locator('investment-goal-calculator');
  await expect(tool.getByRole('heading',{name:'Meta de investimento'})).toBeVisible();
  await expect(tool.locator('.investment-goal-result')).toHaveCount(0);
  await tool.getByLabel('Valor da meta').fill('50.000,00');
  await tool.getByLabel('Já investido').fill('5.000,00');
  await tool.getByLabel('Prazo').fill('10');
  await tool.getByLabel('Rendimento anual').fill('8,5');
  await tool.getByRole('button',{name:'Calcular aporte mensal'}).click();
  await expect(tool.locator('.investment-goal-amount')).toContainText('R$ 321,50');
  await expect(tool.locator('.investment-goal-result')).toContainText('Aporte mensal necessário');
  const assumptions = tool.locator('details.calculator-disclosure');
  await expect(assumptions).not.toHaveAttribute('open', '');
  await assumptions.locator('summary').click();
  await expect(assumptions).toContainText('aporte no fim do mês');
  expect(submitted).toEqual({target_amount:50000,current_amount:5000,years:10,annual_rate:8.5});
});

test('retirement requires a future age and keeps monthly detail', async ({ page }) => {
  await page.goto('/#/aposentadoria');
  const tool = page.locator('extended-finance-calculator');
  await tool.getByLabel('Idade atual').fill('30');
  await tool.getByLabel('Idade de aposentadoria').fill('30');
  await tool.getByRole('button',{name:'Projetar aposentadoria'}).click();
  await expect(tool.getByText('Precisa ser maior que a idade atual.')).toBeVisible();
  await tool.getByLabel('Idade de aposentadoria').fill('31');
  await tool.getByRole('button',{name:'Projetar aposentadoria'}).click();
  await expect(tool.locator('.metric-card').first()).toContainText('Aporte mensal necessário');
  await tool.locator('details.extended-schedule-details summary').click();
  await expect(tool.locator('.extended-table tbody tr')).toHaveCount(12);
  await tool.getByRole('button',{name:'Quero testar um aporte'}).click();
  await expect(tool.getByLabel('Aporte mensal que pretendo investir')).toBeVisible();
});

test('amortization saves interest and allows payment versus term', async ({ page }) => {
  await page.goto('/#/amortizacao');
  const tool = page.locator('extended-finance-calculator');
  await tool.getByLabel('Saldo devedor inicial').fill('1.200');
  await tool.getByLabel('Taxa efetiva anual').fill('0');
  await tool.getByRole('group',{name:'Prazo informado em'}).getByRole('button',{name:'Meses',exact:true}).click();
  await tool.getByLabel('Prazo restante').fill('12');
  const optionalSummary = tool.locator('details.extended-advanced summary');
  await expect(optionalSummary).toContainText('nenhum pagamento único');
  await optionalSummary.click();
  await expect(tool.getByLabel('Pagamento único para antecipar', {exact:true})).toHaveValue('0');
  await tool.getByLabel('Pagamento único para antecipar', {exact:true}).fill('600');
  await tool.getByLabel('Mês da amortização única').fill('1');
  await tool.getByRole('button',{name:'Simular amortização'}).click();
  await expect(tool.locator('.metric-card').nth(1)).toContainText('6 meses');
  await tool.getByLabel('Usar antecipação para').selectOption('payment');
  await tool.getByRole('button',{name:'Simular amortização'}).click();
  await expect(tool.locator('.metric-card').nth(1)).toContainText('0 meses');
});

test('CLT shows annual provisions once and switches tax regime', async ({ page }) => {
  await page.goto('/#/custo-clt');
  const tool = page.locator('extended-finance-calculator');
  await tool.locator('details.extended-advanced summary').click();
  await tool.getByLabel('FGTS', {exact:true}).fill('7,5');
  await expect(tool.locator('details.extended-advanced')).toHaveAttribute('open','');
  await tool.getByLabel('Salário bruto mensal').fill('3.000');
  await tool.getByLabel('Benefícios mensais').fill('0');
  await tool.getByLabel('Vale-transporte — custo da empresa').fill('0');
  await tool.getByLabel('Regime tributário').selectOption('simples');
  await tool.getByRole('button',{name:'Calcular custo CLT'}).click();
  await expect(tool.locator('.metric-card').first()).toContainText('3.600,00');
  await expect(tool.locator('.metric-card').nth(1)).toContainText('43.200,00');
  await expect(tool.locator('.extended-table tbody tr')).toHaveCount(12);
});

test('housing compare uses same capital and monthly cashflow', async ({ page }) => {
  await page.goto('/#/aluguel-vs-financiamento');
  const tool = page.locator('extended-finance-calculator');
  await tool.getByLabel('Por quantos anos comparar?').fill('2');
  await tool.getByRole('button',{name:'Comparar cenários'}).click();
  await expect(tool.locator('.metric-card')).toHaveCount(3);
  await tool.locator('details.extended-schedule-details summary').click();
  await expect(tool.locator('.extended-table tbody tr')).toHaveCount(12);
  await tool.locator('year-navigation').getByRole('button',{name:'Ano 2',exact:true}).click();
  await expect(tool.locator('.extended-table tbody tr').first()).toContainText('13');
  await expect(tool.locator('svg[role=img]')).toBeVisible();
});

test('housing uses a 12% annual investment return by default and allows hiding the chart', async ({ page }) => {
  await page.goto('/#/aluguel-vs-financiamento');
  const tool = page.locator('extended-finance-calculator');
  await tool.locator('details.extended-advanced summary').click();
  await expect(tool.getByLabel('Rendimento dos investimentos por ano')).toHaveValue('12');
  await tool.getByRole('button', { name: 'Comparar cenários' }).click();

  const chartPanel = tool.locator('[data-panel="chart"]');
  await expect(chartPanel).toBeVisible();
  await expect(tool.locator('.extended-chart-terminal')).toBeVisible();
  await tool.getByRole('button', { name: 'Ocultar gráfico' }).click();
  await expect(chartPanel).toBeHidden();
  await expect(tool.locator('.extended-chart-terminal')).toHaveCount(0);
  await expect(tool.locator('panel-workspace')).toHaveAttribute('data-calculator-state', 'results-summary');

  await tool.getByRole('button', { name: 'Mostrar gráfico' }).click();
  await expect(chartPanel).toBeVisible();
  await expect(tool.locator('.extended-chart-terminal')).toBeVisible();
  await expect(tool.locator('panel-workspace')).toHaveAttribute('data-calculator-state', 'results-chart');
});

for (const width of [390,1366]) {
  test(`extended financial panels responsive ${width}`, async ({ page }) => {
    await page.setViewportSize({width,height:850});
    for (const route of ['aposentadoria','aluguel-vs-financiamento','amortizacao','custo-clt']) {
      await page.goto(`/#/${route}`);
      await page.locator('extended-finance-calculator form button[type=submit]').click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.evaluate(() => document.documentElement.dataset.theme='light');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}


test('interest chart remains interactive and retirement results stay minimal',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:860});
 // O servidor estático do CI não executa o FastAPI de juros simples.
 await page.route('**/api/finance/simple',route=>route.fulfill({
   status:200,contentType:'application/json',
   body:JSON.stringify({final_amount:'1120.00',total_invested:'1000.00',total_interest:'120.00',
     evolution:Array.from({length:12},(_,i)=>({
       month:i+1,deposit:'0',invested:'1000.00',balance:String(1010+10*i),interest:String(10*(i+1))
     }))
   })
 }));
 await page.goto('/#/juros-simples');
 const finance=page.locator('finance-calculator');
 await finance.getByRole('button',{name:'Calcular'}).click();
 await finance.getByRole('button',{name:'Mostrar gráfico'}).click();
 const evolution=finance.locator('evolution-chart');
 await expect(evolution.locator('.chart-plot')).toBeVisible();
 await expect(evolution.locator('.chart-window-buttons')).toBeVisible();
 await evolution.getByRole('slider',{name:'Mês exibido no gráfico'}).focus();
 await page.keyboard.press('Home');
 await expect(evolution.locator('.chart-readout')).toContainText('Mês 0');
 await page.goto('/#/aposentadoria');
 const calculator=page.locator('extended-finance-calculator');
 await calculator.getByRole('button',{name:'Projetar aposentadoria'}).click();
 await expect(calculator.locator('.metric-card').first()).toBeVisible();
 await expect(calculator.locator('.extended-chart-terminal')).toHaveCount(0);
 for (const theme of ['dark','light']) {
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});


test('housing labels explain entry, equity, initial cash and who actually wins', async ({ page }) => {
  await page.goto('/#/aluguel-vs-financiamento');
  const tool = page.locator('extended-finance-calculator');
  await expect(tool.getByLabel('Por quantos anos comparar?')).toBeVisible();
  await expect(tool.getByLabel('Anos para quitar o financiamento')).toBeVisible();
  await tool.getByRole('button',{name:'Comparar cenários'}).click();
  await expect(tool.locator('.metric-card').first()).toContainText('Patrimônio comprando');
  await expect(tool.locator('.metric-card').nth(1)).toContainText('Patrimônio alugando');
  await tool.getByText('Ver composição dos cenários',{exact:true}).click();
  const explainer = tool.locator('.housing-explainer');
  await expect(explainer).toContainText('Entrada (vira parte do imóvel)');
  await expect(explainer).toContainText('R$ 80.000,00');
  await expect(explainer).toContainText('R$ 16.000,00');
  await expect(explainer).toContainText('R$ 96.000,00');
  await expect(explainer).toContainText('não é dinheiro disponível na conta');
  await explainer.getByText('Como chegamos ao total de quem compra?').click();
  await expect(explainer).toContainText('Menos: dívida restante com o banco');
  await expect(explainer).toContainText('Mais: investimentos acumulados pelo comprador');
  await tool.locator('details.extended-schedule-details summary').click();
  await expect(tool.locator('.extended-table thead')).toContainText('Dívida ainda a pagar');
  await expect(tool.locator('.housing-chart-explanation')).toBeVisible();
  await tool.getByLabel('Aluguel por mês (hoje)').fill('3100');
  await expect(tool.locator('.housing-stale-warning')).toContainText('simulação anterior');
  await tool.getByRole('button',{name:'Comparar cenários'}).click();
  await expect(tool.locator('.housing-stale-warning')).toHaveCount(0);
});

test('housing comparison never labels a negative difference as buying advantage', async ({ page }) => {
  await page.goto('/#/aluguel-vs-financiamento');
  const tool = page.locator('extended-finance-calculator');
  await tool.getByLabel('Por quantos anos comparar?').fill('1');
  await tool.locator('details.extended-advanced summary').click();
  await tool.getByLabel('Valorização do imóvel por ano').fill('0');
  await tool.getByLabel('Rendimento dos investimentos por ano').fill('30');
  await tool.getByRole('button',{name:'Comparar cenários'}).click();
  await expect(tool.locator('.metric-card').nth(2)).toContainText('Alugar à frente');
  await expect(tool.locator('.metric-card').nth(2).locator('strong')).not.toContainText('-');
});


test('housing model applies the three-year rent reduction and renter-only monthly costs', () => {
  const input = {
    propertyPrice: 100000, downPercent: 100, closingPercent: 0, mortgageRate: 0,
    mortgageYears: 1, horizonYears: 4, rent: 1000, rentGrowth: 0,
    propertyGrowth: 0, investmentReturn: 0, ownerMonthlyCosts: 0,
    renterMonthlyCosts: 100, system: 'sac' as const,
  };
  const renegotiated = compareHousing({ ...input, rentNegotiationReduction: 10 });
  expect(renegotiated.monthlyRows[35].rentMonthly).toBe(1000);
  expect(renegotiated.monthlyRows[36].rentMonthly).toBe(900);
  expect(renegotiated.monthlyRows[36].renterMonthlyCosts).toBe(100);
  expect(renegotiated.buyersInvestments).toBe(51600);
  expect(compareHousing(input).buyersInvestments).toBe(52800);
});

test('housing exposes rent review and renter expenses in advanced settings and monthly details', async ({ page }) => {
  await page.goto('/#/aluguel-vs-financiamento');
  const tool = page.locator('extended-finance-calculator');
  await tool.locator('details.extended-advanced summary').click();
  await expect(tool.getByLabel('Desconto no aluguel a cada 3 anos')).toHaveValue('0');
  await expect(tool.getByLabel('Despesas extras de quem aluga, por mês')).toHaveValue('0');
  await tool.getByLabel('Preço do imóvel').fill('100000');
  await tool.getByLabel('Entrada do imóvel').fill('100');
  await tool.getByLabel('Aluguel por mês (hoje)').fill('1000');
  await tool.getByLabel('Juros do financiamento por ano').fill('0');
  await tool.getByLabel('Anos para quitar o financiamento').fill('1');
  await tool.getByLabel('Por quantos anos comparar?').fill('4');
  await tool.getByLabel('Documentação e taxas da compra').fill('0');
  await tool.getByLabel('Aumento do aluguel por ano').fill('0');
  await tool.getByLabel('Desconto no aluguel a cada 3 anos').fill('10');
  await tool.getByLabel('Valorização do imóvel por ano').fill('0');
  await tool.getByLabel('Rendimento dos investimentos por ano').fill('0');
  await tool.getByLabel('Despesas extras de quem compra, por mês').fill('0');
  await tool.getByLabel('Despesas extras de quem aluga, por mês').fill('100');
  await tool.getByRole('button', { name: 'Comparar cenários' }).click();
  await tool.locator('details.extended-schedule-details summary').click();
  await expect(tool.locator('.extended-table thead')).toContainText('Extras ao alugar');
  await tool.locator('year-navigation').getByRole('button', { name: 'Ano 4', exact: true }).click();
  const firstMonthOfYear4 = tool.locator('.extended-table tbody tr').first();
  await expect(firstMonthOfYear4).toContainText('37');
  await expect(firstMonthOfYear4).toContainText('R$ 900,00');
  await expect(firstMonthOfYear4).toContainText('R$ 100,00');
});
