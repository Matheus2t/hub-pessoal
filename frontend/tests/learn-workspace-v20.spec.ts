import {expect,test} from './learn-test';

const viewportWidths=[320,390,768,1366] as const;

for(const language of ['en','ru'] as const){
  test(`Learn V20.1 minimal study grid and navigation — ${language}`,async({page})=>{
    await page.goto(`/#/learn/${language}`);
    const home=page.locator('learn-home');
    await expect(home).toBeVisible();
    await expect(home.getByRole('heading',{name:'Estudar'})).toBeVisible();
    await expect(home.locator('.learn-course__level')).toHaveCount(0);
    await expect(home.locator('.learn-study__tile')).toHaveCount(8);
    await expect(home.locator('.learn-more nav')).toBeHidden();
    await expect(home.locator('.learn-summary')).toContainText('Respostas');
    await expect(home.locator('.learn-curriculum,.learn-level-map,.learn-workspace,.learn-home-progress')).toHaveCount(0);
    await expect(home.locator('a[href$="/progression"]')).toHaveCount(0);
    await expect(home.locator('a[href$="/path"]')).toHaveCount(1);
    await home.locator(`.learn-study__tile[href="#/learn/${language}/dictation"]`).click();
    await expect(page.locator('.learn-practice-setup__header')).toContainText('Ditado');
    await expect(page.getByRole('navigation',{name:'Navegação do Learn'})).toBeVisible();
    await page.getByRole('navigation',{name:'Navegação do Learn'}).getByRole('link',{name:'Plano diário'}).click();
    await expect(page).toHaveURL(new RegExp(`#/learn/${language}/daily$`));
  });
}

test('Learn V20.1 stays within viewport in dark and light mode; no unreleased curriculum exposed',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const width of viewportWidths){
    await page.setViewportSize({width,height:920});
    for(const theme of ['dark','light'] as const){
      await page.goto('/#/learn/ru');
      await expect(page.locator('learn-home .learn-study__tile')).toHaveCount(8);
      await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
      const checks=await page.evaluate(()=>({
        horizontalOverflow:document.documentElement.scrollWidth>window.innerWidth,
        hiddenMain:!document.querySelector('learn-home .learn-study'),
        leakedDraft:document.body.textContent?.includes('ru-listen-v13-01')||false,
      }));
      expect(checks,{width,theme}).toEqual({horizontalOverflow:false,hiddenMain:false,leakedDraft:false});
    }
  }
  expect(errors).toEqual([]);
});

test('Learn V20.1 progression keeps V12 gates, honest activity counts and collapsible details',async({page})=>{
  await page.goto('/#/learn/en/progression');
  await expect(page.getByRole('heading',{name:'Prévia indisponível'})).toBeVisible();
  await expect(page.locator('.learn-progression-stage')).toHaveCount(0);

  await page.goto('/?learn-preview=progression-v12#/learn/en/progression');
  await expect(page.getByRole('heading',{name:'Progressão de estudo'})).toBeVisible();
  const stages=page.locator('.learn-progression-stage');
  await expect(stages).toHaveCount(15);
  await expect(page.locator('.learn-progression-bar')).toHaveCount(15);
  await expect(stages.first().locator('[role="progressbar"]')).toHaveAttribute('aria-valuenow','0');
  const details=stages.first().locator('details.learn-progression-caveat');
  await expect(details).toBeVisible();
  await expect(details).not.toHaveAttribute('open','');
  await details.locator('summary').click();
  await expect(details).toHaveAttribute('open','');
  await expect(page.getByText('Atividades-ponte V11 disponíveis para prática')).toBeVisible();
  await expect(page.getByRole('link',{name:'Abrir atividades-ponte'})).toHaveAttribute('href', /#\/learn\/(en|ru)\/bridges/);
  for(const width of viewportWidths){
    await page.setViewportSize({width,height:900});
    for(const theme of ['dark','light'] as const){
      await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
      const overflow=await page.evaluate(()=>({
        doc:document.documentElement.scrollWidth,
        viewport:window.innerWidth,
        offenders:[...document.querySelectorAll<HTMLElement>('.learn-page *')]
          .filter(el=>el.getBoundingClientRect().right>window.innerWidth+1)
          .slice(0,8).map(el=>({tag:el.tagName,klass:el.className?.toString().slice(0,60),right:Math.round(el.getBoundingClientRect().right)})),
      }));
      expect(overflow.doc<=overflow.viewport,JSON.stringify({width,theme,overflow})).toBe(true);
    }
  }
});

test('Learn V20.1 keeps landing, eight activities and local-language isolation',async({page})=>{
  await page.goto('/#/learn');
  await expect(page.getByRole('heading',{name:'Escolha o idioma'})).toBeVisible();
  await expect(page.locator('.learn-language')).toHaveCount(2);
  await page.locator('.learn-language[href="#/learn/en"]').click();
  await expect(page.locator('learn-home .learn-study__tile')).toHaveCount(8);
  await page.getByRole('link',{name:'Trocar idioma'}).click();
  await page.locator('.learn-language[href="#/learn/ru"]').click();
  await expect(page.locator('learn-home .learn-study__tile')).toHaveCount(8);
  await expect(page.locator('.learn-hero__title')).toHaveText('Русский');
});

test('Learn V20.1 keeps extra tools collapsed and opens every existing route',async({page})=>{
 await page.goto('/#/learn/ru');
 const extra=page.locator('learn-home details.learn-more');
 await expect(extra).not.toHaveAttribute('open','');
 await expect(extra.locator('nav')).toBeHidden();
 await extra.locator('summary').click();
 await expect(extra).toHaveAttribute('open','');
 await expect(extra.locator('nav a')).toHaveCount(5);
 for(const route of ['path','dashboard','errors','targeted','backup']){
   await expect(extra.locator(`a[href="#/learn/ru/${route}"]`)).toHaveCount(1);
 }
 await extra.locator('summary').click();
 await expect(extra.locator('nav')).toBeHidden();
 await expect(page.locator('learn-home .learn-study__tile')).toHaveCount(8);
 await expect(page.locator('.learn-hero__title')).toHaveText('Русский');
 await expect(page.locator('.learn-hero')).toHaveCount(1);
});

test('Learn V21 language hub keeps one clear title, direct practice and quiet secondary details',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [language,title] of [['en','English'],['ru','Русский']] as const){
    for(const width of [320,390,768,1366]){
      await page.setViewportSize({width,height:920});
      for(const theme of ['dark','light'] as const){
        await page.goto('/#/learn/'+language);
        const home=page.locator('learn-home');
        await expect(home).toBeVisible();
        await expect(page.locator('.learn-hero__title')).toHaveText(title);
        await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
        const expectedAccent=theme==='dark'?'#8db7ef':'#35689f';
        const expectedColor=theme==='dark'?'rgb(141, 183, 239)':'rgb(53, 104, 159)';
        await expect.poll(()=>page.evaluate(()=>{
          const activePage=[...document.querySelectorAll<HTMLElement>('.learn-page--language')]
            .find(element=>element.getClientRects().length>0);
          const action=activePage?.querySelector<HTMLElement>('.learn-study__heading a');
          return action?getComputedStyle(action).color:null;
        })).toBe(expectedColor);
        const palette=await page.evaluate(()=>{
          const activePage=[...document.querySelectorAll<HTMLElement>('.learn-page--language')]
            .find(element=>element.getClientRects().length>0);
          if(!activePage) throw new Error('Visible Learn language hub was not rendered');
          return {
            accent:getComputedStyle(activePage).getPropertyValue('--learn-accent').trim().toLowerCase(),
            title:getComputedStyle(activePage.querySelector<HTMLElement>('.learn-hero__title')!).color,
            action:getComputedStyle(activePage.querySelector<HTMLElement>('.learn-study__heading a')!).color,
          };
        });
        expect(palette.accent).toBe(expectedAccent);
        expect(palette.title).toBe(expectedColor);
        expect(palette.action).toBe(expectedColor);
        await expect(page.locator('.learn-hero__title')).toHaveText(title);
        await expect(page.locator('.learn-hero__topline,.learn-hero__native')).toHaveCount(0);
        await expect(home.getByRole('heading',{name:'Estudar'})).toBeVisible();
        await expect(home.locator('.learn-study__tile')).toHaveCount(8);
        await expect(home.locator('.learn-course')).toHaveCount(0);
        await expect(home.locator('a[href$="/bridges"]')).toHaveCount(0);
        await expect(home.locator('details.learn-more a[href$="/path"]')).toBeHidden();
        await expect(home.locator('.learn-summary dl div')).toHaveCount(3);
        await expect(home.getByRole('link',{name:/Plano diário/})).toHaveAttribute('href','#/learn/'+language+'/daily');
        const layout=await page.evaluate(()=>({
          documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,
          columns:getComputedStyle(document.querySelector<HTMLElement>('.learn-study__grid')!).gridTemplateColumns.split(' ').length,
          tileRadius:parseFloat(getComputedStyle(document.querySelector<HTMLElement>('.learn-study__tile')!).borderTopLeftRadius),
          tileHeight:document.querySelector<HTMLElement>('.learn-study__tile')!.getBoundingClientRect().height,
        }));
        expect(layout.documentWidth,JSON.stringify({width,theme,layout})).toBeLessThanOrEqual(layout.viewportWidth);
        expect(layout.columns).toBe(width<=620?1:2);
        expect(layout.tileRadius).toBeLessThanOrEqual(4);
        expect(layout.tileHeight).toBeGreaterThanOrEqual(70);
      }
    }
    await page.goto('/#/learn/'+language);
    const home=page.locator('learn-home');
    const more=home.locator('details.learn-more');
    await more.locator('summary').click();
    await expect(more.getByRole('link',{name:'Trilha de estudo'})).toBeVisible();
    await expect(home.locator('a[href$="/bridges"]')).toHaveCount(0);
    await more.locator('summary').click();
    await expect(more).not.toHaveAttribute('open','');
    await home.getByRole('link',{name:/Plano diário/}).click();
    await expect(page).toHaveURL(new RegExp('#/learn/'+language+'/daily$'));
  }
  expect(errors).toEqual([]);
});

test('Learn V20.2 secondary tools stay keyboard navigable without altering routes',async({page})=>{
  await page.goto('/#/learn/en');
  const disclosure=page.locator('learn-home details.learn-more');
  const summary=disclosure.locator('summary');
  await expect(disclosure.locator('nav')).toBeHidden();
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(disclosure).toHaveAttribute('open','');
  await expect(disclosure.locator('nav a')).toHaveCount(5);
  await page.keyboard.press('Enter');
  await expect(disclosure).not.toHaveAttribute('open','');
});

test('Learn V20.3: cards retos e links com alvo confortável em mobile e desktop',async({page})=>{
  for(const width of [320,390,768,1366]){
    await page.setViewportSize({width,height:900});
    for(const theme of ['dark','light'] as const){
      await page.goto('/#/learn/ru');
      await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
      await expect(page.locator('learn-home .learn-study__tile')).toHaveCount(8);
      const measured=await page.evaluate(()=>{
        const sel=['.learn-study__tile','.learn-summary','.learn-more','.learn-hero__switch','.learn-study__heading a','.learn-more > summary'];
        return {
          width:document.documentElement.scrollWidth,
          viewport:window.innerWidth,
          controls:sel.map(q=>{
            const element=document.querySelector<HTMLElement>(q)!;
            const style=getComputedStyle(element);
            return {selector:q,radius:parseFloat(style.borderTopLeftRadius),height:element.getBoundingClientRect().height,
              border:parseFloat(style.borderTopWidth),cursor:style.cursor};
          }),
        };
      });
      expect(measured.width<=measured.viewport,JSON.stringify({width,theme,measured})).toBe(true);
      for(const c of measured.controls){
        expect(c.radius,JSON.stringify({width,theme,c})).toBeLessThanOrEqual(4);
        if(/switch|heading a|summary > a|more > summary/.test(c.selector)){
          expect(c.height,JSON.stringify({width,theme,c})).toBeGreaterThanOrEqual(43.5);
          expect(c.cursor).toBe('pointer');
        }
      }
    }
  }
});

test('Learn V20.3: ações explícitas continuam navegando para destinos existentes',async({page})=>{
  await page.goto('/#/learn/en');
  const area=page.locator('learn-home');
  const activity=area.locator('.learn-study__tile').first();
  await activity.hover();
  await expect(activity).toHaveCSS('cursor','pointer');
  await activity.click();
  await expect(page).toHaveURL(/#\/learn\/en\/vocabulary$/);
  await page.goto('/#/learn/en');
  const more=area.locator('details.learn-more');await more.locator('summary').click();await more.getByRole('link',{name:'Trilha de estudo'}).click();
  await expect(page).toHaveURL(/#\/learn\/en\/path$/);
  await page.goto('/#/learn/en');
  await area.getByRole('link',{name:/Plano diário/}).click();
  await expect(page).toHaveURL(/#\/learn\/en\/daily$/);
});


test('Learn V20.4 assessment: labels, filters, explanation and CTA have room to breathe',async({page})=>{
  for(const width of [320,390,768,1366]){
    await page.setViewportSize({width,height:920});
    for(const theme of ['dark','light'] as const){
      await page.goto('/#/learn/en/test');
      await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
      const panel=page.locator('learn-assessment > .learn-session');
      await expect(panel.getByRole('heading',{name:'Avaliação'})).toBeVisible();
      await expect(panel.getByRole('button',{name:'Iniciar avaliação'})).toBeEnabled();
      const metrics=await page.evaluate(()=>{
        const card=document.querySelector<HTMLElement>('learn-assessment > .learn-session')!;
        const h=card.querySelector<HTMLElement>('h2')!;
        const filters=card.querySelector<HTMLElement>('.learn-filters')!;
        const labels=[...filters.querySelectorAll<HTMLElement>('label')];
        const selects=[...filters.querySelectorAll<HTMLElement>('select')];
        const explanation=filters.nextElementSibling as HTMLElement;
        const action=explanation.nextElementSibling as HTMLElement;
        const footer=document.querySelector<HTMLElement>('.learn-page--activity > .learn-privacy')!;
        const rect=(e:HTMLElement)=>e.getBoundingClientRect();
        return {
          scrollWidth:document.documentElement.scrollWidth,
          viewport:innerWidth,
          cardMinHeight:getComputedStyle(card).minHeight,
          titleToFilters:rect(filters).top-rect(h).bottom,
          filtersToText:rect(explanation).top-rect(filters).bottom,
          textToAction:rect(action).top-rect(explanation).bottom,
          footerGap:rect(footer).top-rect(card).bottom,
          columns:getComputedStyle(filters).gridTemplateColumns.split(' ').length,
          labelCount:labels.length,
          selectMinHeight:Math.min(...selects.map(e=>rect(e).height)),
          actionHeight:rect(action).height,
          padding:parseFloat(getComputedStyle(card).paddingLeft)
        };
      });
      expect(metrics.scrollWidth<=metrics.viewport,JSON.stringify({width,theme,metrics})).toBe(true);
      expect(metrics.cardMinHeight).toBe('0px');
      expect(metrics.titleToFilters).toBeGreaterThanOrEqual(19);
      expect(metrics.filtersToText).toBeGreaterThanOrEqual(19);
      expect(metrics.textToAction).toBeGreaterThanOrEqual(17);
      expect(metrics.footerGap).toBeGreaterThanOrEqual(27);
      expect(metrics.columns).toBe(width<=650?1:2);
      expect(metrics.labelCount).toBe(2);
      expect(metrics.selectMinHeight).toBeGreaterThanOrEqual(45);
      expect(metrics.actionHeight).toBeGreaterThanOrEqual(47);
      expect(metrics.padding).toBeGreaterThanOrEqual(20);
    }
  }
});

test('Learn V20.4 session preparation has spacious responsive filters without changing behavior',async({page})=>{
  for(const width of [320,390,768,1366]){
    await page.setViewportSize({width,height:920});
    for(const mode of ['vocabulary','listening','dictation','flashcards']){
      await page.goto(`/#/learn/ru/${mode}`);
      const setup=page.locator('learn-activity .learn-practice-setup');
      await expect(setup).toBeVisible();
      await expect(setup.getByRole('button',{name:'Iniciar prática'})).toBeVisible();
      const m=await page.evaluate(()=>{
        const filters=document.querySelector<HTMLElement>('learn-activity .learn-practice-setup .learn-filters')!;
        const labels=[...filters.querySelectorAll<HTMLElement>('label')];
        const fields=[...filters.querySelectorAll<HTMLElement>('select,input[type="search"]')];
        return {
          columns:getComputedStyle(filters).gridTemplateColumns.split(' ').length,
          gap:parseFloat(getComputedStyle(filters).rowGap),
          minHeight:Math.min(...fields.map(el=>el.getBoundingClientRect().height)),
          labels:labels.length,
          overflow:document.documentElement.scrollWidth>innerWidth,
          documentWidth:document.documentElement.scrollWidth,
          viewportWidth:innerWidth,
          overflowCandidates:[...document.querySelectorAll<HTMLElement>('body *')].map(el=>{const r=el.getBoundingClientRect();const style=getComputedStyle(el);return {tag:el.tagName,cls:typeof el.className==='string'?el.className:'',right:Math.round(r.right),position:style.position,width:Math.round(r.width)}}).filter(el=>el.right>innerWidth+1).slice(0,16)
        };
      });
      expect(m.overflow,JSON.stringify({width,mode,m})).toBe(false);
      expect(m.columns,JSON.stringify({width,mode,m})).toBe(width<=650?1:width<=900?2:3);
      expect(m.gap).toBeGreaterThanOrEqual(17);
      expect(m.minHeight).toBeGreaterThanOrEqual(45);
      expect(m.labels).toBeGreaterThanOrEqual(4);
    }
  }
});
