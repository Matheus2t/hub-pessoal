import {test,expect} from '@playwright/test';
import {incomeTaxCdbRate,simulateCdiDollar,type CdiDollarInput} from '../src/cdi-dollar';

const base:CdiDollarInput={
 principal:10000,cdiAnnualPercent:12,cdiParticipation:100,
 days:365,initialFx:5,finalFx:5.6,taxMode:'taxable'
};

test('tax brackets stay correct for custom day periods',()=>{
 expect(incomeTaxCdbRate(180)).toBe(.225);
 expect(incomeTaxCdbRate(181)).toBe(.20);
 expect(incomeTaxCdbRate(360)).toBe(.20);
 expect(incomeTaxCdbRate(361)).toBe(.175);
 expect(incomeTaxCdbRate(720)).toBe(.175);
 expect(incomeTaxCdbRate(721)).toBe(.15);
});

test('breakeven and dollar return use net CDI, independent of the selected timeframe UI',()=>{
 const r=simulateCdiDollar(base);
 expect(r.irRate).toBe(.175);
 expect(r.grossBRL).toBeGreaterThan(11000);
 expect(r.netBRL).toBeLessThan(r.grossBRL);
 expect(r.fxBreakeven).toBeCloseTo(5*r.netBRL/10000,10);
 expect(r.fxBreakevenAppreciation).toBeCloseTo(r.nominalNetReturn,10);
 expect(r.netDollarReturn).toBeCloseTo((r.netBRL/5.6)/(10000/5)*100-100,10);
 expect(r.rows[0].cdiNetBRL).toBe(10000);
 expect(r.rows.at(-1)!.elapsedDays).toBe(365);
 const equality=simulateCdiDollar({...base,finalFx:r.fxBreakeven});
 expect(equality.cdiDifferenceBRL).toBeCloseTo(0,8);
});

test('multi-year simulations respect final calendar days and IR at redemption',()=>{
 for(const [days,expectedYears] of [[365,1],[730,2],[1095,3],[1825,5],[3650,10]]){
  const out=simulateCdiDollar({...base,days});
  expect(out.rows.at(-1)!.elapsedDays).toBe(days);
  expect(out.rows.length-1).toBe(expectedYears*12);
  expect(out.irRate).toBe(days<=720?.175:.15);
 }
});

test('horizon can reach 60 years and rejects more than 60 years',()=>{
 const out=simulateCdiDollar({...base,days:60*365});
 expect(out.rows.at(-1)!.elapsedDays).toBe(60*365);
 expect(out.rows.length-1).toBe(720);
 expect(out.irRate).toBe(.15);
 expect(()=>simulateCdiDollar({...base,days:61*365})).toThrow();
});

test('IR is only on gains, exemption helps and zero CDI does not protect against USD inflation',()=>{
 const exempt=simulateCdiDollar({...base,taxMode:'exempt'});
 const taxable=simulateCdiDollar(base);
 expect(exempt.irAmount).toBe(0);
 expect(exempt.netBRL).toBeGreaterThan(taxable.netBRL);
 const zero=simulateCdiDollar({...base,cdiAnnualPercent:0,finalFx:6});
 expect(zero.netBRL).toBe(10000);
 expect(zero.irAmount).toBe(0);
 expect(zero.fxBreakeven).toBe(5);
 expect(zero.netDollarReturn).toBeCloseTo(-16.66666666666667,9);
});

test('invalid period and negative values are rejected',()=>{
 for(const override of [
  {principal:0},{initialFx:0},{finalFx:0},{days:29},{days:21901},
  {cdiAnnualPercent:-1},{cdiParticipation:301},{days:180.5}
 ])expect(()=>simulateCdiDollar({...base,...override})).toThrow();
});

test('catalog, reduced form and concise summary match 2T layout',async({page})=>{
 await page.goto('/#/calculadoras');
 await expect(page.locator('tool-card')).toHaveCount(12);
 await page.getByRole('link',{name:'Abrir CDI x Dólar'}).click();
 const tool=page.locator('cdi-dollar-calculator');
 await expect(tool.getByRole('heading',{name:'CDI x Dólar'})).toBeVisible();
 await expect(tool.locator('panel-workspace')).toHaveAttribute('fixed-layout','');
 await expect(tool.getByLabel('CDI estimado por ano')).toBeVisible();
 await expect(tool.getByLabel('Dólar inicial')).toBeVisible();
 await expect(tool.getByLabel('Prazo')).toHaveValue('10');
 await expect(tool.locator('.cdi-dollar-advanced')).not.toHaveAttribute('open','');
 await tool.getByRole('button',{name:'Comparar'}).click();
 await expect(tool.locator('.cdi-dollar-hero')).toContainText('Cotação de equilíbrio');
 await expect(tool.locator('.cdi-dollar-verdict')).toContainText('CDI líquido ficou à frente');
 await expect(tool.locator('.cdi-dollar-verdict')).toContainText('Vantagem do CDI');
 await expect(tool.locator('.cdi-dollar-compare')).toContainText('Saldo final no CDI líquido');
 await expect(tool.locator('.cdi-dollar-compare')).toContainText('Ganho vs. valor inicial');
 await expect(tool.locator('.cdi-dollar-compare')).toContainText('Saldo final dos dólares em reais');
 await expect(tool.locator('.cdi-dollar-details')).not.toHaveAttribute('open','');
 await expect(tool.locator('.cdi-dollar-table-details')).not.toHaveAttribute('open','');
 await expect(tool.locator('.cdi-dollar-evolution')).not.toHaveAttribute('open','');
 await tool.locator('.cdi-dollar-evolution summary').click();
 await expect(tool.getByRole('slider',{name:'Mês exibido no gráfico'})).toBeVisible();
 await tool.getByRole('slider',{name:'Mês exibido no gráfico'}).focus();
 await page.keyboard.press('Home');
 await expect(tool.locator('.cdi-dollar-chart-top')).toContainText('Início');
});

test('year input accepts arbitrary terms up to 60 years and monthly detail navigates through year 60',async({page})=>{
 await page.goto('/#/cdi-vs-dolar');
 const tool=page.locator('cdi-dollar-calculator');
 const term=tool.getByLabel('Prazo');
 await expect(term).toHaveValue('10');
 for(const [years,months] of [['1','12'],['2','24'],['5','60'],['10','120'],['30','360'],['60','720']]){
  await term.fill(years);
  await tool.getByRole('button',{name:'Comparar'}).click();
  await expect(tool.locator('.cdi-dollar-table-details summary')).toContainText(`${months} meses`);
 }
 await tool.locator('.cdi-dollar-table-details summary').click();
 const nav=tool.locator('year-navigation');
 await nav.getByRole('button',{name:'Ano 60'}).click();
 await expect(nav.getByRole('button',{name:'Ano 60'})).toHaveAttribute('aria-current','page');
 await expect(tool.locator('.cdi-dollar-table tbody tr').first().locator('th')).toHaveText('709');
 await expect(tool.locator('.cdi-dollar-table tbody tr').last().locator('th')).toHaveText('720');
});
test('year term rejects values outside 1 to 60',async({page})=>{
 await page.goto('/#/cdi-vs-dolar');
 const tool=page.locator('cdi-dollar-calculator');
 const term=tool.getByLabel('Prazo');
 for(const value of ['0','61']){
  await term.fill(value);
  await tool.getByRole('button',{name:'Comparar'}).click();
  await expect(tool.getByRole('alert')).toContainText('Revise os campos');
  await expect(term).toHaveAttribute('aria-invalid','true');
 }
 await term.fill('30');
 await tool.getByRole('button',{name:'Comparar'}).click();
 await expect(tool.locator('.cdi-dollar-table-details summary')).toContainText('360 meses');
});
test('advanced IR and CDI percentage remain editable, technical content stays available',async({page})=>{
 await page.goto('/#/cdi-vs-dolar');
 const tool=page.locator('cdi-dollar-calculator');
 const advanced=tool.locator('.cdi-dollar-advanced');
 await advanced.locator('summary').click();
 await tool.getByLabel('Quanto rende em relação ao CDI?').fill('110');
 await tool.getByLabel('Tributação do investimento').selectOption('exempt');
 await tool.getByRole('button',{name:'Comparar'}).click();
 const details=tool.locator('.cdi-dollar-details');
 await expect(details).not.toHaveAttribute('open','');
 await details.locator('summary').click();
 await expect(details).toContainText('IR estimado (0,00%)');
 await expect(details).toContainText('Retorno do CDI medido em dólares');
 await tool.getByLabel('Dólar ao final').fill('5,05');
 await expect(tool.locator('.cdi-dollar-stale')).toContainText('resultados abaixo são anteriores');
 await tool.getByRole('button',{name:'Comparar'}).click();
 await expect(tool.locator('.cdi-dollar-stale')).toHaveCount(0);
 await expect(tool.locator('.cdi-dollar-verdict')).toContainText('CDI líquido ficou à frente');
});

for(const width of [390,768,1366]){
 test('compact layout does not overflow in '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:900});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/#/cdi-vs-dolar');
  const tool=page.locator('cdi-dollar-calculator');
  await tool.getByRole('button',{name:'Comparar'}).click();
  for(const theme of ['light','dark']){
   await page.evaluate(value=>{document.documentElement.dataset.theme=value},theme);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
 });
}
