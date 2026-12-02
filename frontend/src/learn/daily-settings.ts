import type {SupabaseClient} from '@supabase/supabase-js';
import type {Language,PlanSettings,Skill} from './model';
import {learnSupabase} from './supabase-client';

export type DailyActivitySkill=Exclude<Skill,'vocabulary'|'test'>;
export interface DailyTargets {
  words:number;
  phrases:number;
  activities:number;
  modes:DailyActivitySkill[];
  preference:'new'|'review';
}

export const dailyActivitySkills:DailyActivitySkill[]=['listening','dictation','writing','reading','grammar'];
export const defaultDailyTargets:DailyTargets={words:5,phrases:3,activities:2,modes:['writing','reading','grammar'],preference:'new'};

export function dailyTargetTotal(targets:DailyTargets){return targets.words+targets.phrases+targets.activities}

export function validDailyTargets(value:unknown):value is DailyTargets {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const target=value as Record<string,unknown>;
  if(!Number.isInteger(target.words)||Number(target.words)<0||Number(target.words)>20)return false;
  if(!Number.isInteger(target.phrases)||Number(target.phrases)<0||Number(target.phrases)>20)return false;
  if(!Number.isInteger(target.activities)||Number(target.activities)<0||Number(target.activities)>10)return false;
  if(!Array.isArray(target.modes)||target.modes.length>dailyActivitySkills.length||new Set(target.modes).size!==target.modes.length||!target.modes.every(mode=>dailyActivitySkills.includes(mode as DailyActivitySkill)))return false;
  if(Number(target.activities)>0&&!target.modes.length)return false;
  if(target.preference!=='new'&&target.preference!=='review')return false;
  return dailyTargetTotal({words:Number(target.words),phrases:Number(target.phrases),activities:Number(target.activities),modes:target.modes as DailyActivitySkill[],preference:target.preference})>0;
}

export function parseCloudDailyTargets(value:unknown):DailyTargets|undefined {
  if(!value||typeof value!=='object'||Array.isArray(value))return undefined;
  const row=value as Record<string,unknown>;
  const targets={words:row.word_target,phrases:row.phrase_target,activities:row.activity_target,modes:row.activity_modes,preference:row.preference};
  return validDailyTargets(targets)?targets:undefined;
}

function cacheKey(userId:string,language:Language){return `2t-learn-daily-preferences:${userId}:${language}`}

export function readDailyTargetsCache(userId:string,language:Language):DailyTargets|undefined {
  if(!userId)return undefined;
  try{
    const raw=localStorage.getItem(cacheKey(userId,language));
    if(!raw)return undefined;
    const parsed=JSON.parse(raw) as unknown;
    return validDailyTargets(parsed)?parsed:undefined;
  }catch{return undefined}
}

export function writeDailyTargetsCache(userId:string,language:Language,targets:DailyTargets){
  if(!userId)return;
  try{localStorage.setItem(cacheKey(userId,language),JSON.stringify(targets))}catch{}
}

async function client(){return await learnSupabase() as SupabaseClient}

export async function loadCloudDailyTargets(userId:string,language:Language):Promise<DailyTargets|undefined>{
  const supabase=await client();
  const {data,error}=await supabase.from('learn_daily_preferences').select('word_target,phrase_target,activity_target,activity_modes,preference').eq('user_id',userId).eq('language',language).maybeSingle();
  if(error)throw error;
  if(!data)return undefined;
  const targets=parseCloudDailyTargets(data);
  if(!targets)throw Error('Preferências do plano fora do formato esperado.');
  return targets;
}

export async function saveCloudDailyTargets(userId:string,language:Language,targets:DailyTargets){
  const supabase=await client();
  const {error}=await supabase.from('learn_daily_preferences').upsert({
    user_id:userId,
    language,
    word_target:targets.words,
    phrase_target:targets.phrases,
    activity_target:targets.activities,
    activity_modes:targets.modes,
    preference:targets.preference,
    updated_at:new Date().toISOString(),
  },{onConflict:'user_id,language'});
  if(error)throw error;
}

export function legacySettingsForDailyTargets(language:Language,targets:DailyTargets,previous:PlanSettings):PlanSettings {
  const modes:Skill[]=[];
  if(targets.words+targets.phrases>0)modes.push('vocabulary');
  if(targets.activities>0)modes.push(...targets.modes);
  return {...previous,language,goal:dailyTargetTotal(targets),modes:modes.length?modes:['vocabulary'],preference:targets.preference};
}
