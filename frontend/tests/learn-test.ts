import {test as base,expect} from '@playwright/test';
import type {Browser,BrowserContext,Locator,Page} from '@playwright/test';

const projectUrl='https://kadkcuumcahnqrvalloz.supabase.co';
const username='Teste Learn';
const user={
  id:'11111111-1111-4111-8111-111111111111',
  aud:'authenticated',role:'authenticated',email:'teste@learn.matheus2t.com.br',
  email_confirmed_at:'2026-12-01T00:00:00.000Z',phone:'',
  app_metadata:{provider:'email',providers:['email'],learn_username:'teste',learn_display_username:username},
  user_metadata:{},identities:[],created_at:'2026-12-01T00:00:00.000Z',updated_at:'2026-12-01T00:00:00.000Z',
};

export {expect};
export type {Browser,BrowserContext,Locator,Page};
export const test=base.extend({
  context:async({context},use)=>{
    await context.addInitScript(({storedUser})=>{
      if(location.protocol!=='http:'&&location.protocol!=='https:')return;
      const authSession={
        access_token:'learn-test-access-token',refresh_token:'learn-test-refresh-token',token_type:'bearer',
        expires_in:99999999,expires_at:4102444800,user:storedUser,
      };
      localStorage.setItem('2t-learn-auth-token',JSON.stringify({
        ...authSession,
      }));
      const originalFetch=window.fetch.bind(window);
      window.fetch=async(input:RequestInfo|URL,init?:RequestInit)=>{
        const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
        if(url.includes('/auth/v1/user'))return new Response(JSON.stringify(storedUser),{status:200,headers:{'Content-Type':'application/json'}});
        if(url.includes('/auth/v1/token'))return new Response(JSON.stringify(authSession),{status:200,headers:{'Content-Type':'application/json'}});
        if(url.includes('/rest/v1/learn_daily_preferences')){
          const storeKey='__learn_test_daily_preferences';
          const saved=JSON.parse(localStorage.getItem(storeKey)||'{}') as Record<string,Record<string,unknown>>;
          if((init?.method||'GET').toUpperCase()==='GET'){
            const query=new URL(url);
            const userId=query.searchParams.get('user_id')?.replace(/^eq\./,'')||'';
            const language=query.searchParams.get('language')?.replace(/^eq\./,'')||'';
            const row=saved[`${userId}:${language}`];
            return new Response(JSON.stringify(row?[row]:[]),{status:200,headers:{'Content-Type':'application/json','Content-Range':row?'0-0/*':'*/*'}});
          }
          if((init?.method||'').toUpperCase()==='POST'){
            const body=typeof init?.body==='string'?JSON.parse(init.body):{};
            for(const row of Array.isArray(body)?body:[body])saved[`${String(row.user_id)}:${String(row.language)}`]=row;
            localStorage.setItem(storeKey,JSON.stringify(saved));
            return new Response(null,{status:204});
          }
        }
        return originalFetch(input,init);
      };
    },{storedUser:user});
    await context.route('**/api/learn/auth-config',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({url:projectUrl,publishableKey:'sb_publishable_learn_test'})}));
    await use(context);
  },
});
