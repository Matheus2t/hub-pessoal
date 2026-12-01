import {test,expect} from '@playwright/test';

for(const width of [1366,768,390,320]) test('Renda Fixa mantém uma hierarquia clara e responsiva em '+width,async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width,height:950});
 await page.goto('/#/renda-fixa');
 const root=page.locator('fixed-income-page .rf-layout-complete');
 const form=root.locator('.rf-simulation');
 const result=root.locator('.rf-result-panel:visible');
 await expect(root.getByRole('heading',{name:'Renda Fixa',exact:true})).toBeVisible();
 await expect(root.getByText('Projeções com as taxas e os prazos que você informar.')).toBeVisible();
 await expect(form.getByRole('heading',{name:'Dados do investimento'})).toBeVisible();
 await expect(result.getByRole('heading',{name:'Resultado líquido'})).toBeVisible();
 await expect(result.locator('.rf-empty-state')).toContainText('Patrimônio líquido projetado');
 await expect(result.locator('.rf-empty-state .rf-empty')).toBeVisible();
 await expect(root.locator('fixed-income-chart')).toHaveCount(0);
 await expect(root.locator('.rf-assumptions')).not.toHaveAttribute('open','');
 await expect(root.locator('.rf-tool-drawer')).not.toHaveAttribute('open','');
 await expect(root.locator('fixed-income-tools')).not.toBeVisible();
 await expect(root.locator('.rf-comparison-section')).not.toHaveAttribute('open','');

 const fields=form.locator('fixed-income-fields');
 await expect(fields.locator('.rf-advanced-fields')).not.toHaveAttribute('open','');
 await fields.locator('.rf-advanced-fields > summary').click();
 await expect(fields.getByText('Liquidez contratada',{exact:true})).toBeVisible();
 await fields.locator('.rf-advanced-fields > summary').click();
 await fields.getByLabel('Valor aplicado').fill('10000');
 await fields.getByLabel('CDI anual').fill('12');
 await fields.getByLabel('Percentual do CDI').fill('100');
 await fields.getByLabel('Data da aplicação').fill('2027-01-01');
 await fields.getByLabel('Vencimento',{exact:true}).fill('2028-01-01');
 await expect(root.getByTestId('rf-net')).toContainText('10.990,00');
 await expect(result.getByText('Rendimento líquido')).toBeVisible();
 await expect(root.locator('fixed-income-chart .rf-chart-surface')).toBeVisible();
 await root.getByRole('button',{name:'Ver resultado'}).click();

 if(width>900){
  const a=await form.boundingBox(),b=await result.boundingBox();
  const chart=await root.locator('.rf-chart-panel').boundingBox();
  expect(a).not.toBeNull();expect(b).not.toBeNull();expect(chart).not.toBeNull();
  expect(a!.x).toBeLessThan(b!.x);
  expect(Math.abs(a!.y-b!.y)).toBeLessThanOrEqual(3);
  expect(chart!.y).toBeGreaterThanOrEqual(Math.max(a!.y+a!.height,b!.y+b!.height)-1);
 }else{
  const a=await form.boundingBox(),b=await result.boundingBox();
  expect(a).not.toBeNull();expect(b).not.toBeNull();
  expect(b!.y).toBeGreaterThanOrEqual(a!.y+a!.height-1);
 }

 await root.locator('.rf-breakdown > summary').click();
 await expect(root.locator('.rf-breakdown dl')).toBeVisible();
 await expect(root.locator('.rf-breakdown dl')).toContainText('Custos totais');
 await root.locator('fixed-income-evolution .rf-evolution > summary').click();
 await expect(root.locator('.rf-evolution .rf-table')).toBeVisible();

 await root.locator('.rf-tool-drawer > summary').click();
 await expect(root.getByRole('heading',{name:'Cenários salvos'})).toHaveCount(0);
 await expect(root.locator('.rf-tool-scenarios')).toHaveCount(0);
 await expect(root.locator('.rf-tool-equivalent')).toBeVisible();
 await root.locator('.rf-comparison-section > summary').click();
 await expect(root.locator('fixed-income-comparison')).toBeVisible();
 await expect(root.locator('.rf-utility-comparison .rf-scenarios .rf-scenario')).toHaveCount(2);
 await root.locator('.rf-tool-equivalent select').selectOption('lci');
 await root.getByRole('button',{name:'Calcular taxa equivalente'}).click();
 await expect(root.locator('.rf-equivalence-result strong')).toContainText('% do CDI');
 await expect(root.locator('.rf-equivalence-result details')).not.toHaveAttribute('open','');
 await root.locator('.rf-equivalence-result details summary').click();
 await expect(root.locator('.rf-equivalence-result details p')).toContainText('Líquidos:');
 await root.locator('.rf-assumptions > summary').click();
 await expect(root.getByRole('heading',{name:'O que considerar'})).toBeVisible();

 for (const theme of ['dark','light']) {
  await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('renda-fixa-'+theme+'.png'),animations:'disabled'});
 }
 expect(errors).toEqual([]);
});
