import {expect,test,type Page} from '@playwright/test';

const supabase='https://kadkcuumcahnqrvalloz.supabase.co';
const publicUser={id:'22222222-2222-4222-8222-222222222222',aud:'authenticated',role:'authenticated',email:'matheus@learn.matheus2t.com.br',email_confirmed_at:'2026-12-01T00:00:00.000Z',phone:'',app_metadata:{provider:'email',providers:['email'],learn_username:'matheus',learn_display_username:'Matheus'},user_metadata:{},identities:[],created_at:'2026-12-01T00:00:00.000Z',updated_at:'2026-12-01T00:00:00.000Z'};
const session={access_token:'mock-access-token',refresh_token:'mock-refresh-token',expires_in:3600,expires_at:4102444800,token_type:'bearer',user:publicUser};

async function config(page:Page){
 await page.route('**/api/learn/auth-config',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({url:supabase,publishableKey:'sb_publishable_learn_test'})}));
}

async function mockSupabase(page:Page,registrationStatus=201){
 await page.addInitScript(({projectUrl,account,authSession,status})=>{
  (window as any).__learnRequests=[];
  const originalFetch=window.fetch.bind(window);
  window.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
   const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
   const body=typeof init?.body==='string'?JSON.parse(init.body):{};
   if(url.includes('/functions/v1/learn-register')){
    (window as any).__learnRequests.push({url,body});
    return new Response(JSON.stringify(status===201?{username:body.username}:{error:'Esse username já está em uso.'}),{status,headers:{'Content-Type':'application/json'}});
   }
   if(url.includes('/auth/v1/token')){
    (window as any).__learnRequests.push({url,body});
    return new Response(JSON.stringify(authSession),{status:200,headers:{'Content-Type':'application/json'}});
   }
   if(url.includes('/auth/v1/user'))return new Response(JSON.stringify(account),{status:200,headers:{'Content-Type':'application/json'}});
   return originalFetch(input,init);
  };
 },{projectUrl:supabase,account:publicUser,authSession:session,status:registrationStatus});
}

test('entering Learn requires a username and password before showing language selection',async({page})=>{
 await page.setViewportSize({width:1440,height:995});
 await config(page);await page.goto('/#/learn');
 await expect(page.getByRole('heading',{name:'Entrar'})).toBeVisible();
 await expect(page.getByLabel('Username')).toBeVisible();await expect(page.getByLabel('Senha')).toBeVisible();
 await expect(page.locator('.learn-languages')).toHaveCount(0);
 await expect(page.locator('input[type="email"]')).toHaveCount(0);
 await expect(page.locator('.learn-auth-intro,.learn-privacy')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Criar conta'})).toBeVisible();
 const footer=await page.locator('.page-footer').boundingBox();
 expect(footer).not.toBeNull();
 expect(995-(footer!.y+footer!.height)).toBeLessThanOrEqual(32);
});

test('minimal access form fits a narrow mobile viewport',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 await config(page);await page.goto('/#/learn');
 const form=page.locator('.learn-auth');
 await expect(form).toBeVisible();
 const bounds=await form.boundingBox();
 expect(bounds).not.toBeNull();
 expect(bounds!.x).toBeGreaterThanOrEqual(0);
 expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320);
 const footer=await page.locator('.page-footer').boundingBox();
 expect(footer).not.toBeNull();
 expect(740-(footer!.y+footer!.height)).toBeLessThanOrEqual(32);
 await expect(page.getByRole('button',{name:'Entrar'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Criar conta'})).toBeVisible();
 await page.getByRole('button',{name:'Criar conta'}).click();
 await expect(page.getByRole('heading',{name:'Criar conta'})).toBeVisible();
 await expect(page.getByText('3–32 caracteres · a–z, 0–9, _ ou -')).toBeVisible();
 await expect(page.getByText('Mínimo de 8 caracteres.')).toBeVisible();
});

test('existing usernames receive a clear registration conflict',async({page})=>{
 await config(page);await mockSupabase(page,409);await page.goto('/#/learn');
 await page.getByRole('button',{name:'Criar conta'}).click();
 await page.getByLabel('Username').fill('Matheus');await page.getByLabel('Senha').fill('senha-segura-123');await page.getByRole('button',{name:'Criar conta'}).click();
 await expect(page.getByText('3–32 caracteres · a–z, 0–9, _ ou -')).toBeVisible();
 await expect(page.getByText('Mínimo de 8 caracteres.')).toBeVisible();
 await expect(page.getByRole('alert')).toContainText('Esse username já está em uso.');
 const requests=await page.evaluate(()=>((window as any).__learnRequests||[]));
 expect(requests.find((request:any)=>request.url.includes('/learn-register'))?.body).toMatchObject({username:'Matheus',password:'senha-segura-123'});
});

test('registration creates the username identity and signs in without exposing an email field',async({page})=>{
 await config(page);await mockSupabase(page);await page.goto('/#/learn');
 await page.getByRole('button',{name:'Criar conta'}).click();
 await page.getByLabel('Username').fill('Matheus');await page.getByLabel('Senha').fill('senha-segura-123');await page.getByRole('button',{name:'Criar conta'}).click();
 await expect(page.locator('.learn-languages')).toBeVisible();await expect(page.locator('.learn-account')).toContainText('Matheus');
 const requests=await page.evaluate(()=>((window as any).__learnRequests||[]));
 expect(requests.find((request:any)=>request.url.includes('/learn-register'))?.body).toMatchObject({username:'Matheus',password:'senha-segura-123'});
 expect(requests.find((request:any)=>request.url.includes('/auth/v1/token'))?.body).toMatchObject({email:'matheus@learn.matheus2t.com.br',password:'senha-segura-123'});
});

test('login maps username to the private Supabase identity and keeps the Learn session separate',async({page})=>{
 await config(page);await mockSupabase(page);await page.goto('/#/learn');
 await page.getByLabel('Username').fill('Matheus');await page.getByLabel('Senha').fill('senha-segura-123');await page.getByRole('button',{name:'Entrar'}).click();
 await expect(page.locator('.learn-languages')).toBeVisible();await expect(page.locator('.learn-account')).toContainText('Matheus');
 const requests=await page.evaluate(()=>((window as any).__learnRequests||[]));
 expect(requests.find((request:any)=>request.url.includes('/auth/v1/token'))?.body).toMatchObject({email:'matheus@learn.matheus2t.com.br',password:'senha-segura-123'});
});

test('demo credentials open isolated local progress without a Supabase session when auth is unavailable',async({page})=>{
 await page.route('**/api/learn/auth-config',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({detail:'Login indisponível no preview.'})}));
 let supabaseRequests=0;
 await page.route(`${supabase}/**`,route=>{supabaseRequests++;return route.abort()});
 await page.goto('/#/learn');
 await expect(page.getByLabel('Username')).toHaveValue('matheus');
 await expect(page.getByLabel('Senha')).toHaveValue('matheus');
 await expect(page.locator('.learn-auth-preview')).toContainText('Não é uma conta, não sincroniza');
 await page.getByLabel('Senha').fill('senha-errada');
 await page.getByRole('button',{name:'Entrar'}).click();
 await expect(page.locator('.learn-auth-error')).toContainText('username matheus e senha matheus');
 expect(await page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name))).toEqual([]);
 await page.getByLabel('Senha').fill('matheus');
 await page.getByRole('button',{name:'Entrar'}).click();
 await expect(page.locator('.learn-account')).toContainText('Demonstração');
 await expect(page.locator('.learn-languages')).toBeVisible();
 await expect.poll(async()=>page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name)),{timeout:10000}).toContain('2t-learn-demo');
 const databases=await page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name));
 expect(databases).not.toContain('2t-learn');
 expect(supabaseRequests).toBe(0);
 await page.goto('/#/learn/en/daily');
 await expect(page.locator('learn-daily')).toBeVisible();
 expect(await page.locator('learn-daily').evaluate((element:any)=>element.userId)).toBe('');
 await page.reload();
 await expect(page.locator('.learn-account')).toContainText('Demonstração');
 await expect(page.locator('learn-daily')).toBeVisible();
 expect(supabaseRequests).toBe(0);
 await page.getByRole('button',{name:'Sair'}).click();
 await expect(page.getByRole('heading',{name:'Entrar'})).toBeVisible();
 await expect(page.getByLabel('Username')).toHaveValue('matheus');
});

test('public login offers a local demo while keeping normal account login available',async({page})=>{
 await config(page);
 let supabaseRequests=0;
 await page.route(`${supabase}/**`,route=>{supabaseRequests++;return route.abort()});
 await page.goto('/#/learn');
 await expect(page.getByRole('button',{name:'Usar demonstração local'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Criar conta'})).toBeVisible();
 await page.getByRole('button',{name:'Usar demonstração local'}).click();
 await expect(page.getByLabel('Username')).toHaveValue('matheus');
 await expect(page.getByLabel('Senha')).toHaveValue('matheus');
 await page.getByRole('button',{name:'Entrar'}).click();
 await expect(page.locator('.learn-account')).toContainText('Demonstração');
 await expect.poll(async()=>page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name)),{timeout:10000}).toContain('2t-learn-demo');
 const databases=await page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name));
 expect(databases).toContain('2t-learn-demo');
 expect(databases).not.toContain('2t-learn');
 expect(supabaseRequests).toBe(0);
});

test('preview demo refuses to fall back to account storage when sessionStorage is blocked',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw Error('blocked')}}));
 await page.route('**/api/learn/auth-config',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({detail:'Login indisponível no preview.'})}));
 let supabaseRequests=0;
 await page.route(`${supabase}/**`,route=>{supabaseRequests++;return route.abort()});
 await page.goto('/#/learn');
 await page.getByRole('button',{name:'Entrar'}).click();
 await expect(page.locator('.learn-auth-error')).toContainText('Não foi possível iniciar a demonstração');
 await expect(page.locator('.learn-account')).toHaveCount(0);
 expect(await page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name))).toEqual([]);
 expect(supabaseRequests).toBe(0);
});
