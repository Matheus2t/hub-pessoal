import type {Backup,DailyPlan,Language,PlanItem,PlanSettings} from './model';
import type {Curriculum,Exercise} from './content';
import {errorItems,findExercise} from './recovery';
import {hasPlannableAudio,planAttempts,planDay,type AudioAvailability} from './planning';
import type {DailyTargets} from './daily-settings';

export type DailyItemCategory='words'|'phrases'|'activities';

export function categoryForDailyItem(catalog:Curriculum,itemId:string):DailyItemCategory {
  if(catalog.words.some(item=>item.id===itemId))return 'words';
  if((catalog.phrases||[]).some(item=>item.id===itemId))return 'phrases';
  return 'activities';
}

const hash=(value:string)=>[...value].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
type Candidate={itemId:string;mode:PlanItem['mode'];topic:string;priority:number;reason:string;skill:string};

export function makeTargetedPlan(
  catalog:Curriculum,
  data:Backup,
  settings:PlanSettings,
  targets:DailyTargets,
  audioAvailable:AudioAvailability,
  now=Date.now(),
  timezone='UTC',
  previous?:DailyPlan,
):DailyPlan {
  const language=settings.language;
  const history=data.attempts.filter(attempt=>attempt.language===language);
  const mistakes=errorItems(language,history).filter(group=>!group.resolved);
  const day=planDay(now,timezone);
  const id=previous?.id||crypto.randomUUID();
  const counts=new Map<string,number>();
  const topics=new Map<string,number>();
  for(const attempt of history){
    counts.set(attempt.itemId,(counts.get(attempt.itemId)||0)+1);
    topics.set(attempt.topic,(topics.get(attempt.topic)||0)+1);
  }

  const makeCandidate=(item:{id:string;topic:string},mode:PlanItem['mode'],skill:string):Candidate=>{
    const card=data.cards.find(record=>record.language===language&&record.itemId===item.id);
    const due=!!card&&card.due<=now;
    const error=mistakes.find(group=>group.latest.itemId===item.id);
    const isNew=!counts.has(item.id);
    const priority=due?(settings.preference==='review'?0:2):error?1:isNew?(settings.preference==='new'?0:3):4;
    return {itemId:item.id,mode,topic:item.topic,priority,skill,reason:due?'Revisão vencida':error?'Erro anterior':isNew?'Conteúdo novo':'Prática adicional'};
  };
  const compare=(a:Candidate,b:Candidate)=>a.priority-b.priority
    ||(topics.get(a.topic)||0)-(topics.get(b.topic)||0)
    ||(counts.get(a.itemId)||0)-(counts.get(b.itemId)||0)
    ||hash(`${day}:${a.itemId}`)-hash(`${day}:${b.itemId}`);

  const wordCandidates=catalog.words.map(item=>makeCandidate(item,'flashcards','vocabulary'));
  const phraseCandidates=(catalog.phrases||[]).map(item=>makeCandidate(item,'flashcards','vocabulary'));
  const activityCandidates:Candidate[]=catalog.exercises
    .filter((exercise:Exercise)=>targets.modes.includes(exercise.skill as DailyTargets['modes'][number]))
    .filter(exercise=>hasPlannableAudio(audioAvailable,exercise.skill))
    .map(exercise=>makeCandidate(exercise,'exercise',exercise.skill));

  const previousAttempts=previous?planAttempts(data,previous):[];
  const completed:PlanItem[]=previousAttempts.map(attempt=>({
    attemptId:attempt.id,
    itemId:attempt.itemId,
    mode:previous?.items.find(item=>item.itemId===attempt.itemId)?.mode||'exercise',
    reason:'Resposta registrada',
  }));
  const chosen=[...completed];
  const selectedIds=new Set(chosen.map(item=>item.itemId));
  const completedIn=(category:DailyItemCategory)=>completed.filter(item=>categoryForDailyItem(catalog,item.itemId)===category).length;

  const fill=(category:DailyItemCategory,candidates:Candidate[],target:number)=>{
    const amount=Math.max(0,target-completedIn(category));
    for(const candidate of [...candidates].sort(compare)){
      if(chosen.filter(item=>categoryForDailyItem(catalog,item.itemId)===category).length>=target)break;
      if(selectedIds.has(candidate.itemId))continue;
      selectedIds.add(candidate.itemId);
      chosen.push({itemId:candidate.itemId,mode:candidate.mode,reason:candidate.reason,attemptId:`${id}-${candidate.itemId}`});
      if(category==='activities'){
        const used=chosen.filter(item=>item.mode==='exercise').length;
        if(used>=completed.length+amount)break;
      }
    }
  };

  fill('words',wordCandidates,targets.words);
  fill('phrases',phraseCandidates,targets.phrases);

  const activityAmount=Math.max(0,targets.activities-completedIn('activities'));
  const usedSkills=new Map<string,number>();
  for(const item of completed){
    const exercise=findExercise(catalog,item.itemId);
    if(exercise)usedSkills.set(exercise.skill,(usedSkills.get(exercise.skill)||0)+1);
  }
  const remainingActivities=[...activityCandidates];
  for(let i=0;i<activityAmount;i++){
    const candidate=remainingActivities.filter(item=>!selectedIds.has(item.itemId)).sort((a,b)=>
      a.priority-b.priority
      ||(usedSkills.get(a.skill)||0)-(usedSkills.get(b.skill)||0)
      ||(topics.get(a.topic)||0)-(topics.get(b.topic)||0)
      ||(counts.get(a.itemId)||0)-(counts.get(b.itemId)||0)
      ||hash(`${day}:${a.itemId}`)-hash(`${day}:${b.itemId}`),
    )[0];
    if(!candidate)break;
    selectedIds.add(candidate.itemId);
    chosen.push({itemId:candidate.itemId,mode:candidate.mode,reason:candidate.reason,attemptId:`${id}-${candidate.itemId}`});
    usedSkills.set(candidate.skill,(usedSkills.get(candidate.skill)||0)+1);
  }

  const items=chosen;
  return {id,language,day,timezone,createdAt:previous?.createdAt||now,goal:items.length,minutes:settings.minutes,items};
}
