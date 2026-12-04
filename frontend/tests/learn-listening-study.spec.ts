import {test,expect} from './learn-test';
import {readFileSync} from 'node:fs';
import {serveBuiltSite} from './helpers/serve-built-site';

const bundle=(language:'en'|'ru')=>JSON.parse(readFileSync(`frontend/public/learn/listening-v13-study/${language}.json`,'utf8'));

test('public Listening study package keeps EN/RU separate and offers A2/B1 without assessment',async({page})=>{
 const en=bundle('en'),ru=bundle('ru');
 expect(en.units).toHaveLength(16);expect(ru.units).toHaveLength(16);
 expect(en.units.every((unit:any)=>unit.language==='en')).toBe(true);
 expect(ru.units.every((unit:any)=>unit.language==='ru')).toBe(true);
 for(const data of [en,ru])expect(data).toMatchObject({publicStudyOnly:true,assessmentEnabled:false,cefrCertified:false,audioSource:'browser-speech-synthesis'});
 await serveBuiltSite(page);
 await page.addInitScript(()=>{
  class Utterance {lang='';rate=1;volume=1;voice:any=null;onend:any=null;onerror:any=null;constructor(readonly text:string){}}
  const voices=[{name:'English test',lang:'en-US',localService:true,default:true,voiceURI:'en-US'},{name:'Russian test',lang:'ru-RU',localService:true,default:true,voiceURI:'ru-RU'}];
  const synth={getVoices:()=>voices,speak:(utterance:Utterance)=>{(window as any).__learnSpeechLanguage=utterance.lang;setTimeout(()=>utterance.onend?.({}),0);},cancel:()=>{},pause:()=>{},resume:()=>{},addEventListener:()=>{},removeEventListener:()=>{}};
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:synth});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:Utterance});
 });
 for(const language of ['en','ru'] as const){
  await page.setViewportSize({width:320,height:900});
  await page.goto(`/#/learn/${language}/listening`);
  const study=page.locator('learn-listening-study');
  await expect(study.getByRole('heading',{name:'Listening'})).toBeVisible();
  await expect(study.locator('learn-activity .learn-practice-setup')).toBeVisible();
  const mobile=await page.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,offenders:[...document.querySelectorAll<HTMLElement>('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,10).map(el=>({tag:el.tagName,cls:typeof el.className==='string'?el.className:'',right:Math.round(el.getBoundingClientRect().right)}))}));
  expect(mobile.scrollWidth,`${language} A1 Listening at 320px: ${JSON.stringify(mobile)}`).toBeLessThanOrEqual(320);
  await expect(study.getByRole('button',{name:/A1/})).toBeVisible();
  await study.getByRole('button',{name:/A2/}).click();
  await expect(study.getByLabel('Situação')).toBeVisible();
  const unit=bundle(language).units.find((item:any)=>item.level==='A2');
  await expect(study.getByRole('heading',{name:unit.title})).toBeVisible();
  const firstLine=unit.transcript[0].text;
  await expect(study.getByText(firstLine,{exact:true})).toHaveCount(0);
  await study.getByRole('button',{name:'Ouvir / repetir'}).click();
  await expect(study.getByText(unit.questions[0].prompt)).toBeVisible();
  expect(await page.evaluate(()=>((window as any).__learnSpeechLanguage))).toBe(language==='en'?'en-US':'ru-RU');
  const choice=unit.questions.find((question:any)=>question.kind==='single_choice');
  const open=unit.questions.find((question:any)=>question.kind==='short_answer');
  await study.getByLabel(choice.options.find((option:any)=>option.id===choice.answerId).label).check();
  await study.getByLabel('Sua resposta').fill(open.modelAnswer);
  await study.getByRole('button',{name:'Conferir para estudar'}).click();
  await expect(study.getByText(/Sua escolha corresponde à resposta de referência/)).toBeVisible();
  await expect(study.getByText(open.modelAnswer,{exact:false})).toBeVisible();
  await expect(study.getByText(/sem nota/)).toBeVisible();
  await page.setViewportSize({width:320,height:800});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 }
});

test('Listening study can use the transcript as an explicit alternative when speech is unavailable',async({page})=>{
 await serveBuiltSite(page);await page.goto('/#/learn/ru/listening');
 const study=page.locator('learn-listening-study');await study.getByRole('button',{name:/B1/}).click();
 await expect(study.getByLabel('Situação')).toBeVisible();
 await study.getByRole('button',{name:'Consultar roteiro'}).click();
 await expect(study.getByRole('button',{name:'Conferir para estudar'})).toBeVisible();
 const unit=bundle('ru').units.find((item:any)=>item.level==='B1');
 for(const question of unit.questions){
  if(question.kind==='single_choice')await study.getByLabel(question.options[0].label).check();
  else await study.getByLabel('Sua resposta').fill('Resposta livre para conferência.');
 }
 await study.getByRole('button',{name:'Conferir para estudar'}).click();
 await expect(study.getByText(/Você consultou o roteiro antes de responder/)).toBeVisible();
 await expect(study.getByText(/Sua resposta não é corrigida por correspondência literal/)).toBeVisible();
});
