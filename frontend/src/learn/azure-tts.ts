import {apiUrl} from '../config';
import {learnSupabase} from './supabase-client';
import type {Language} from './model';

const cache=new Map<string,Blob>();
const CACHE_LIMIT=16;

function cacheKey(text:string,language:Language):string {
  return language+'\u0000'+text;
}

/** Request authenticated Azure Speech audio; its key stays on the backend. */
export async function learnAzureAudio(text:string,language:Language,signal?:AbortSignal):Promise<Blob> {
  const key=cacheKey(text,language);
  const cached=cache.get(key);
  if(cached){cache.delete(key);cache.set(key,cached);return cached;}

  const supabase=await learnSupabase();
  const {data,error}=await supabase.auth.getSession();
  const token=data.session?.access_token;
  if(error||!token)throw Error('Entre na sua conta do Learn para usar a voz.');

  const response=await fetch(apiUrl('/api/learn/tts'),{
    method:'POST',
    headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json','Accept':'audio/mpeg'},
    body:JSON.stringify({text,language}),
    cache:'no-store',
    signal,
  });
  if(!response.ok){
    const payload=await response.json().catch(()=>undefined) as {detail?:unknown}|undefined;
    throw Error(typeof payload?.detail==='string'?payload.detail:'A voz Azure Speech está indisponível neste ambiente.');
  }
  const blob=await response.blob();
  if(!blob.size||!blob.type.toLowerCase().startsWith('audio/'))throw Error('Azure Speech não retornou um áudio reproduzível.');
  cache.set(key,blob);
  while(cache.size>CACHE_LIMIT)cache.delete(cache.keys().next().value!);
  return blob;
}

export function clearLearnAzureAudioCache():void {
  cache.clear();
}
