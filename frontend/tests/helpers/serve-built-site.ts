import {existsSync,readFileSync} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
import type {Page} from '@playwright/test';

/** Serves dist through Playwright routes so browser tests need no local listening socket. */
export async function serveBuiltSite(page:Page,fixtureResponse?:{status:number;contentType:string;body:string|Buffer},origin=process.env.BASE_URL||'http://127.0.0.1:8123'){
  const root=resolve('dist'),types:Record<string,string>={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.mp3':'audio/mpeg'};
  await page.route(`${origin}/**`,async route=>{
    const pathname=decodeURIComponent(new URL(route.request().url()).pathname);
    if(pathname==='/api/learn/auth-config')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({url:'https://kadkcuumcahnqrvalloz.supabase.co',publishableKey:'sb_publishable_learn_test'})});
    if(pathname==='/learn/audio/fixture-tone.wav'&&fixtureResponse)return route.fulfill(fixtureResponse);
    const file=resolve(root,pathname==='/'?'index.html':pathname.slice(1));
    if(!file.toLowerCase().startsWith(`${root.toLowerCase()}${sep}`)||!existsSync(file))return route.fulfill({status:404,body:'Not found'});
    return route.fulfill({status:200,contentType:types[extname(file)]||'application/octet-stream',body:readFileSync(file)});
  });
}
