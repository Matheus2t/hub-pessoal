import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {apiUrl} from '../config';

let clientPromise:Promise<SupabaseClient>|undefined;

export async function learnSupabase():Promise<SupabaseClient>{
  if(!clientPromise){
    clientPromise=fetch(apiUrl('/api/learn/auth-config'),{cache:'no-store'}).then(async response=>{
      const config=await response.json().catch(()=>undefined);
      if(!response.ok||!config?.url||!config?.publishableKey)throw Error(config?.detail||'Não foi possível conectar ao serviço de contas do Learn.');
      return createClient(config.url,config.publishableKey,{auth:{storageKey:'2t-learn-auth-token',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
    }).catch(error=>{clientPromise=undefined;throw error});
  }
  return clientPromise;
}

export function usernameEmail(username:string){return `${username.trim().toLowerCase()}@learn.matheus2t.com.br`}
