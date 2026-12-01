import {test,expect} from '@playwright/test';
import {equivalentCDI} from '../src/fixed-income-tools';
import {project,irRate,iofRate,type Investment} from '../src/fixed-income';
const input:Investment={product:'lci',amount:10000,start:'2026-11-02',maturity:'2028-11-02',indexation:'cdi',cdi:10,percentage:90,fixed:0,selic:0,spread:0,inflation:0,real:0,custody:0,fee:0,otherSelic:0,liquidity:'maturity',grace:0};
test('equivalence solves the same net engine; taxes, inverse, bounds and rounding',()=>{
 const result=equivalentCDI(input,{...input,product:'cdb'});expect(result.percentage).toBeGreaterThan(90);expect(Math.abs(result.difference)).toBeLessThanOrEqual(.01);
 const inverse=equivalentCDI({...input,product:'cdb',percentage:result.percentage},input);expect(Math.abs(inverse.percentage-90)).toBeLessThan(.001);
 for(const days of [1,15,29,30,180,181,360,361,720,721]){const maturity=new Date(Date.parse(input.start)+days*86400000).toISOString().slice(0,10),source={...input,product:'cdb' as const,maturity,percentage:100};const r=equivalentCDI(source,source);expect(Math.abs(r.difference)).toBeLessThanOrEqual(.01);expect(r.result.final.irRate).toBe(irRate(days));expect(project(source).final.iof).toBeCloseTo(project(source).final.profit*iofRate(days),1)}
 expect(()=>equivalentCDI({...input,cdi:1000,percentage:1000,maturity:'2076-11-02'},{...input,cdi:1000,maturity:'2076-11-02'})).toThrow('limite numérico');expect(()=>equivalentCDI(input,{...input,cdi:9})).toThrow();expect(()=>equivalentCDI({...input,cdi:0},{...input,cdi:0})).toThrow();expect(()=>equivalentCDI(input,{...input,product:'ipca'})).toThrow();
});
test('fixed income tools remove saved scenarios and keep equivalent rate',async({page})=>{
 await page.goto('/#/renda-fixa');
 const fields=page.locator('fixed-income-page [slot=form] fixed-income-fields');
 await fields.getByLabel('Valor aplicado',{exact:false}).fill('10000');
 await fields.getByLabel('CDI anual',{exact:false}).fill('10');
 await fields.getByLabel('Percentual do CDI',{exact:false}).fill('100');
 const drawer=page.locator('fixed-income-page .rf-tool-drawer');
 await drawer.locator(':scope > summary').click();
 await expect(page.getByRole('heading',{name:'Cenários salvos',exact:true})).toHaveCount(0);
 await expect(drawer.getByRole('heading',{name:'Taxa equivalente',exact:true})).toBeVisible();
 await drawer.getByLabel('Comparar com').selectOption('lci');
 await drawer.getByRole('button',{name:'Calcular taxa equivalente'}).click();
 await expect(drawer.locator('.rf-equivalence-result')).toBeVisible();
 await expect(drawer.locator('.rf-equivalence-result strong')).not.toBeEmpty();
});
for(const width of [1920,1366,768,390,320])test(`new tools visual ${width}`,async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height:1000});
 for(const route of ['learn/en/path','learn/ru/path','acoes/rankings','renda-fixa','times']){
  if(route==='times')await page.route('**/api/sports/*',r=>r.fulfill({json:{season:'',sections:{schedule:{state:'unavailable',items:[],note:'Provedor indisponível no teste',source:'fixture de teste',updated_at:''},results:{state:'empty',items:[],note:'',updated_at:''}}}}));
  await page.goto('/#/'+route);await expect(page.locator('main h1').first()).toBeVisible();if(route.includes('/path'))await expect(page.getByRole('heading',{name:'Trilha de aprendizado',exact:true})).toBeVisible();if(route.includes('rankings'))await expect(page.getByText('Carregando amostra…')).toHaveCount(0);
  for(const theme of ['dark','light']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:info.outputPath(`${route.replaceAll('/','-')}-${theme}.png`),fullPage:true,animations:'disabled'})}
 }
 expect(errors).toEqual([]);
});
