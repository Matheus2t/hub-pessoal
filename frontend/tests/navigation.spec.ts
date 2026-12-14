import {test,expect} from '@playwright/test';
import {stocks} from '../src/market-catalog';
for(const width of [1920,1366,1100,768,390,320]) test(`platform areas at ${width}`,async({page},info)=>{
 await page.setViewportSize({width,height:900});await page.goto('/#/');
 await expect(page.locator('home-page .tool-card')).toHaveCount(4);
 await expect(page.getByRole('heading',{name:'Início',exact:true})).toBeVisible();
 await expect(page.locator('home-page .platform-lead')).toHaveCount(0);
 await expect(page.locator('.platform-name, .area-index, .area-tag')).toHaveCount(0);
 await expect(page.locator('tool-card, .category-filters, .catalog-search, tradingview-widget')).toHaveCount(0);
 const navigation=page.getByRole('navigation',{name:'Navegação principal'});
 await expect(navigation.getByRole('link')).toHaveCount(2);
 await expect(navigation.getByRole('link',{name:'Início',exact:true})).toBeVisible();
 await expect(navigation.locator('.areas-menu summary')).toHaveText('Áreas');
 await expect(navigation.getByRole('link',{name:'Call',exact:true})).toHaveCount(0);
 await navigation.locator('.areas-menu summary').click();
 for(const area of ['Call','Calculadoras','Mercado de Ações','Renda Fixa','Learn / Изучать'])
   await expect(navigation.getByRole('link',{name:area,exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(navigation.locator('.areas-menu')).not.toHaveAttribute('open','');
 await navigation.locator('.teams-menu summary').click();
 const teamsMenu=navigation.locator('.teams-menu');
 for(const team of ['Philadelphia 76ers','São Paulo Futebol Clube','FC Barcelona']){
   const link=teamsMenu.getByRole('link',{name:team,exact:true});
   await expect(link).toBeVisible();
   await expect.poll(()=>link.locator('img').evaluate(img=>(img as HTMLImageElement).complete&&(img as HTMLImageElement).naturalWidth>0)).toBe(true);
 }
 await page.keyboard.press('Escape');
 await expect(page.locator('home-page a.home-call[href="#/call"]')).toBeVisible();
 if(width<=600){
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await expect(navigation.locator('.nav-team-icons')).toHaveCount(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight+1 || document.querySelector('.page-footer')!.getBoundingClientRect().bottom>=innerHeight-50)).toBe(true);
 await page.screenshot({path:info.outputPath('home-dark.png'),fullPage:true,animations:'disabled'});
 await page.getByRole('button',{name:'Ativar tema claro'}).click();
 await page.screenshot({path:info.outputPath('home-light.png'),fullPage:true,animations:'disabled'});
 await page.locator('home-page').getByRole('link',{name:/Calculadoras/}).focus();
 await page.keyboard.press('Enter');
 await expect(page.getByRole('heading',{name:'Calculadoras',exact:true})).toBeVisible();
 const catalog=page.locator('calculator-catalog');
 const searchRadius=await catalog.locator('.catalog-search input').evaluate(el=>getComputedStyle(el).borderRadius);
 expect(searchRadius).toBe('6px');
 await expect(catalog.locator('.catalog-search-icon svg')).toHaveCount(1);
 await expect(catalog.getByRole('searchbox')).toHaveAccessibleName('Buscar calculadora');
 await expect(catalog.getByRole('button',{name:'Limpar busca'})).toBeHidden();
 await expect(catalog.locator('tool-card')).toHaveCount(12);await expect(catalog.locator('.category-filters')).toHaveCount(0);
 const calculatorCards=catalog.locator('.tool-collection .tool-card');
 await expect(calculatorCards.locator('.tool-card-icon')).toHaveCount(12);
 await expect(calculatorCards.locator('.tool-card p')).toHaveCount(0);
 await expect(calculatorCards.locator('.tool-card-category')).toHaveCount(12);
 await expect(calculatorCards.locator('.tool-card-footer')).toHaveCount(12);
 await expect(calculatorCards.first().locator('.tool-card-category')).toHaveText('Calculadoras');
 const categoryStyle=await calculatorCards.first().locator('.tool-card-category').evaluate(el=>({fontSize:getComputedStyle(el).fontSize,fontWeight:getComputedStyle(el).fontWeight}));
 expect(categoryStyle).toEqual({fontSize:'9px',fontWeight:'500'});
 await expect(calculatorCards.first().locator('.tool-card-footer')).toContainText('Abrir calculadora');
 if(width===1366){
   const footerGap=await page.locator('.page-footer').evaluate(el=>innerHeight-el.getBoundingClientRect().bottom);
   expect(footerGap).toBeGreaterThanOrEqual(22);
   expect(footerGap).toBeLessThanOrEqual(26);
 }
 const cardCorners=await calculatorCards.first().evaluate(el=>({card:getComputedStyle(el).borderRadius,icon:getComputedStyle(el.querySelector('.tool-card-icon')!).borderRadius}));
 expect(cardCorners).toEqual({card:'6px',icon:'4px'});
 const cardNames=await calculatorCards.allTextContents();
 expect(cardNames.findIndex(name=>name.includes('Meta de investimento'))).toBe(cardNames.findIndex(name=>name.includes('Juros simples'))+1);
 const calculatorBoxes=await calculatorCards.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}));
 const cols=width>=1200?4:width>=1001?3:width<=700?1:2;
 expect(Math.abs(calculatorBoxes[0].y-calculatorBoxes[cols-1].y)).toBeLessThan(2);
 for(let i=0;i<calculatorBoxes.length;i++){
   expect(calculatorBoxes[i].w).toBeGreaterThan(0);
   expect(calculatorBoxes[i].h).toBeGreaterThanOrEqual(width<=700?108:112);
   if(i%cols>0)expect(calculatorBoxes[i].x).toBeGreaterThan(calculatorBoxes[i-1].x);
 }
 if(width===1366||width===390)await page.screenshot({path:info.outputPath(`calculators-${width}.png`),fullPage:true,animations:'disabled'});
 const search=catalog.getByRole('searchbox');const clearSearch=catalog.getByRole('button',{name:'Limpar busca'});
 await search.fill('sac');await expect(catalog.locator('tool-card')).toHaveCount(1);await expect(clearSearch).toBeVisible();
 await clearSearch.click();await expect(search).toHaveValue('');await expect(search).toBeFocused();await expect(catalog.locator('tool-card')).toHaveCount(12);
 await search.fill('sac');await expect(catalog.locator('tool-card')).toHaveCount(1);
 await page.getByRole('link',{name:'Abrir Financiamento SAC'}).focus();await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/#\/sac$/);
 await page.getByRole('navigation',{name:'Caminho da página'}).getByRole('link',{name:'Calculadoras',exact:true}).click();
 await expect(page.locator('calculator-catalog tool-card')).toHaveCount(12);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await navigation.getByRole('link',{name:'Início',exact:true}).click();
 await page.locator('home-page').getByRole('link',{name:/Mercado de Ações/}).click();
 await page.locator('.market-directory-toggle').click();
 await expect(page.locator('.stock-item')).toHaveCount(stocks.length);
});
test('legacy routes and calculator breadcrumbs',async({page})=>{
 await page.goto('/#/ferramentas');await expect(page).toHaveURL(/#\/calculadoras$/);
 for(const route of ['calculadora','juros-simples','price','sac']){
 await page.goto('/#/'+route);const crumbs=page.getByRole('navigation',{name:'Caminho da página'});
 await expect(crumbs.getByRole('link')).toHaveCount(2);
 await crumbs.getByRole('link',{name:'Calculadoras',exact:true}).click();await expect(page.locator('calculator-catalog tool-card')).toHaveCount(12);
 }
});
