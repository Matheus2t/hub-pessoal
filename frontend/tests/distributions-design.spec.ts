import {test,expect} from '@playwright/test';

for(const width of [1366,768,390,320]) {
 test('Proventos redesigned: filter table and calendar at '+width,async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:900});
  await page.goto('/#/acoes/proventos');
  const listing=page.locator('distributions-page .dp-history');
  await expect(listing.getByRole('heading',{name:'Proventos',exact:true})).toBeVisible();
  await expect(listing.getByRole('heading',{name:'Filtrar proventos'})).toBeVisible();
  await expect(listing.getByRole('heading',{name:'Resultados da consulta'})).toBeVisible();
  await expect(listing.locator('.dp-results-content tbody tr')).toHaveCount(25);
  await expect(listing.locator('.dp-results-counter')).toContainText('26 registros');
  await listing.getByRole('combobox',{name:'Empresa',exact:true}).selectOption('PETR4');
  await expect(listing.locator('.dp-results-content tbody')).toContainText('PETR4');
  await listing.getByRole('button',{name:'Calendário',exact:true}).click();
  await expect(listing.locator('.distribution-month')).toBeVisible();
  for (const theme of ['dark','light']) {
   await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await page.screenshot({path:info.outputPath('proventos-'+theme+'.png'),fullPage:true,animations:'disabled'});
  }
  expect(errors).toEqual([]);
 });
}
