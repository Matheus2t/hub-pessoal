import {apiUrl} from '../config';
import {learnSupabase} from './supabase-client';
import type {Language} from './model';

const cache=new Map<string,Blob>();
const CACHE_LIMIT=16;

function cacheKey(text:string,language:Language):string {
  return language+'\u0000'+text;
}

/** Request authenticated Grok speech; the xAI key remains only on the backend. */
export async function learnGrokAudio(text:string,language:Language,signal?:AbortSignal):Promise<Blob> {
  const key=cacheKey(text,language);
  const cached=cache.get(key);
  if(cached){cache.delete(key);cache.set(key,cached);return cached;}

  const supabase=await learnSupabase();
  const {data,error}=await supabase.auth.getSession();
  const token=data.session?.access_token;
  if(error||!token)throw Error('Entre na sua conta do Learn para usar a voz Grok.');

  const response=await fetch(apiUrl('/api/learn/tts'),{
    method:'POST',
    headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json','Accept':'audio/mpeg'},
    body:JSON.stringify({text,language}),
    cache:'no-store',
    signal,
  });
  if(!response.ok){
    const payload=await response.json().catch(()=>undefined) as {detail?:unknown}|undefined;
    throw Error(typeof payload?.detail==='string'?payload.detail:'A voz Grok está indisponível neste ambiente.');
  }
  const blob=await response.blob();
  if(!blob.size||!blob.type.toLowerCase().startsWith('audio/'))throw Error('O serviço Grok não retornou um áudio reproduzível.');
  cache.set(key,blob);
  while(cache.size>CACHE_LIMIT)cache.delete(cache.keys().next().value!);
  return blob;
}

export function clearLearnGrokAudioCache():void {
  cache.clear();
}
