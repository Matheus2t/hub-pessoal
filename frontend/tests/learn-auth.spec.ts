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
 await config(page);await page.goto('/#/learn');
 await expect(page.getByRole('heading',{name:'Entrar no Learn'})).toBeVisible();
 await expect(page.getByLabel('Username')).toBeVisible();await expect(page.getByLabel('Senha')).toBeVisible();
 await expect(page.locator('.learn-languages')).toHaveCount(0);
 await expect(page.getByText('Sem Gmail ou login social')).toBeVisible();
});

test('existing usernames receive a clear registration conflict',async({page})=>{
 await config(page);await mockSupabase(page,409);await page.goto('/#/learn');
 await page.getByRole('button',{name:'Ainda não tenho conta'}).click();
 await page.getByLabel('Username').fill('Matheus');await page.getByLabel('Senha').fill('senha-segura-123');await page.getByRole('button',{name:'Criar conta'}).click();
 await expect(page.getByRole('alert')).toContainText('Esse username já está em uso.');
 const requests=await page.evaluate(()=>((window as any).__learnRequests||[]));
 expect(requests.find((request:any)=>request.url.includes('/learn-register'))?.body).toMatchObject({username:'Matheus',password:'senha-segura-123'});
});

test('registration creates the username identity and signs in without exposing an email field',async({page})=>{
 await config(page);await mockSupabase(page);await page.goto('/#/learn');
 await page.getByRole('button',{name:'Ainda não tenho conta'}).click();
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
