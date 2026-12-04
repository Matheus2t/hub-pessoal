#!/usr/bin/env node
/** Build the public, ungraded A2/B1 study package from the reviewed V13 source. */
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';

const sourcePath=language=>`docs/learn-listening-v13-${language}.json`;
const outputPath=language=>`frontend/public/learn/listening-v13-study/${language}.json`;
const levels={en:{A2:8,B1:8},ru:{A2:8,B1:8}};

export function createPublicStudyBundle(source,language){
 if(!['en','ru'].includes(language)||source?.language!==language||source?.schemaVersion!==1||source.publicRelease!==false||source.cefrCertified!==false||!Array.isArray(source.units))
  throw Error(`Fonte V13 inválida ou já alterada: ${language}.`);
 const counts={A2:0,B1:0};
 const units=source.units.map(unit=>{
  if(unit.language!==language||!['A2','B1'].includes(unit.level)||unit.public!==false||!unit.transcript?.length||!unit.questions?.length)
   throw Error(`Unidade V13 inelegível para prática de estudo: ${unit.draftId||language}.`);
  counts[unit.level]++;
  return {
   id:unit.draftId,language,level:unit.level,title:unit.titlePt,genre:unit.genre,
   transcript:unit.transcript.map(line=>({speaker:line.speaker,text:line.text})),
   questions:unit.questions.map(question=>({
    id:question.id,kind:question.kind,prompt:question.promptPt,
    options:question.kind==='single_choice'?question.options.map(option=>({id:option.id,label:option.label})):[],
    ...(question.kind==='single_choice'?{answerId:question.correctOptionId,evidence:question.evidence}:{modelAnswer:question.modelPt,acceptedExamples:question.acceptedExamplesPt,evidence:question.essentialEvidence}),
   })),
  };
 });
 if(units.length!==16||counts.A2!==8||counts.B1!==8)throw Error(`Cobertura V13 pública incompleta: ${language}.`);
 return {schemaVersion:1,language,levels:['A2','B1'],publicStudyOnly:true,audioSource:'browser-speech-synthesis',assessmentEnabled:false,cefrCertified:false,units};
}

if(process.argv[1]?.replaceAll('\\','/').endsWith('/build-listening-study.mjs')){
 for(const language of ['en','ru']){
  const source=JSON.parse(readFileSync(sourcePath(language),'utf8'));
  const bundle=createPublicStudyBundle(source,language);
  mkdirSync(dirname(outputPath(language)),{recursive:true});
  writeFileSync(outputPath(language),`${JSON.stringify(bundle,null,2)}\n`);
  console.log(`${language}: ${bundle.units.length} unidades de estudo geradas.`);
 }
}
