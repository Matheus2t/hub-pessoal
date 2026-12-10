#!/usr/bin/env node
/** Keep private Learn assets out of production; allow only the named branch preview manifest. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {existsSync,readFileSync,readdirSync,lstatSync} from 'node:fs';
import {resolve,relative,join,sep} from 'node:path';
const require=createRequire(import.meta.url);
const isLearnFoundationBranchPreview=require('./foundation-preview-env.cjs');

const ROOT=resolve('dist');
const root=resolve(ROOT,'learn');
const foundationPreviewBuild=isLearnFoundationBranchPreview();
const allowed=new Set(['en.json','ru.json','pedagogy-v1/audio-assets.json','listening-v13-study/en.json','listening-v13-study/ru.json',...(foundationPreviewBuild?['progression-v12.json']:[])]);
const privatePatterns=[
 /(?:^|\/)en-(?:pilot|diagnostic|reading-guide)\.json$/i,
 /(?:^|\/)ru-(?:pilot|diagnostic|reading-guide)\.json$/i,
 /(?:^|\/)readiness-manifest\.json$/i,
 ...(foundationPreviewBuild?[]:[/(?:^|\/)progression-v12\.json$/i]),
 /(?:^|\/)pilot-task-rubrics\.json$/i,
 /(?:^|\/)evaluation-policy\.json$/i,
 /(?:^|\/)evidence-contract\.json$/i,
 /(?:^|\/)feedback-casebook\.json$/i,
];
function paths(folder){
 if(!existsSync(folder))return [];
 return readdirSync(folder,{withFileTypes:true}).flatMap(item=>{
  const full=join(folder,item.name);
  if(item.isSymbolicLink())throw Error(`Link simbólico no Learn público: ${full}`);
  return item.isDirectory()?paths(full):[full];
 });
}
export function verifyLearnPublicAssets(rootFolder=ROOT){
 const learnDir=resolve(rootFolder,'learn');
 assert.ok(existsSync(learnDir),'dist/learn ausente');
 const names=paths(learnDir).map(p=>relative(learnDir,p).split(sep).join('/')).sort();
 const manifest=JSON.parse(readFileSync(resolve(learnDir,'pedagogy-v1/audio-assets.json'),'utf8'));
 assert.equal(manifest.schemaVersion,1);
 assert.equal(manifest.policy.audioAssessmentEnabled,false,'Avaliação auditiva deve estar desativada');
 assert.equal(manifest.policy.validatedRecordings,0);
 assert.ok(manifest.assets.length>0);
 if(foundationPreviewBuild){
  const progression=JSON.parse(readFileSync(resolve(learnDir,'progression-v12.json'),'utf8'));
  assert.equal(progression.publicRelease,false,'A prévia de currículo não pode virar liberação pública.');
  assert.equal(progression.cefrCertified,false,'A prévia de currículo não pode alegar certificação CEFR.');
  for(const language of ['en','ru'])assert.equal(progression.languageTracks?.[language]?.stages?.length,15,'Trilha '+language+' incompleta no preview de branch.');
 }
 const studyAudio=manifest.assets.filter(asset=>asset.releaseType==='public-study-only');
 assert.equal(studyAudio.length,60);
 assert.equal(studyAudio.filter(asset=>asset.language==='en').length,30);
 assert.equal(studyAudio.filter(asset=>asset.language==='ru').length,30);
 const expected=new Set([...allowed,...studyAudio.map(asset=>asset.assetUrl.slice('/learn/'.length))]);
 assert.deepEqual(names,[...expected].sort(),`Publicação indevida de arquivos Learn em dist/learn: ${names.join(', ')}`);
 for(const p of names){
  assert.ok(!privatePatterns.some(pattern=>pattern.test(p)),`Conteúdo privado em assets: ${p}`);
  if(/\.(?:mp3|wav|m4a|ogg|flac|webm)$/i.test(p))assert.ok(expected.has(p),`Áudio fora da allowlist pública: ${p}`);
 }
 for(const asset of manifest.assets){
  if(asset.releaseType==='public-study-only'){
   assert.equal(asset.skill,'listening');assert.equal(asset.validationStatus,'technical-passed-study-only');
   assert.equal(asset.assessmentEnabled,false);assert.match(asset.sha256,/^[a-f0-9]{64}$/i);
   const file=resolve(learnDir,asset.assetUrl.slice('/learn/'.length));
   assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),asset.sha256,`SHA divergente ${asset.id}`);
  }else assert.equal(asset.assetUrl,null,`Gravação privada não autorizada em manifesto público: ${asset.id}`);
  assert.equal(asset.assessmentEnabled,false,`Avaliação auditiva habilitada: ${asset.id}`);
 }
 for(const [name,language] of [['en.json','en'],['ru.json','ru']]){
  const catalog=JSON.parse(readFileSync(resolve(learnDir,name),'utf8'));
  assert.equal(catalog.language,language);
  assert.equal(catalog.exercises.length,237,`Catálogo legado ${language} alterado`);
 }
 for(const language of ['en','ru']){
  const study=JSON.parse(readFileSync(resolve(learnDir,`listening-v13-study/${language}.json`),'utf8'));
  assert.equal(study.language,language);assert.equal(study.publicStudyOnly,true);
  assert.equal(study.audioSource,'browser-speech-synthesis');assert.equal(study.assessmentEnabled,false);assert.equal(study.cefrCertified,false);
  assert.equal(study.units.length,16);assert.equal(study.units.filter(unit=>unit.level==='A2').length,8);assert.equal(study.units.filter(unit=>unit.level==='B1').length,8);
  for(const unit of study.units){
   assert.equal(unit.language,language);
   assert.ok(!JSON.stringify(unit).match(/assetUrl|technicalStatus|ownerReview|reviewStatus|scoring/),`Metadado privado no pacote de estudo ${unit.id}`);
  }
 }
 for(const forbidden of ['learn/v13/preview.json','learn/v19/preview.json','learn-listening-v13-en.json','learn-listening-v13-ru.json','private/learn-audio-v19','private/learn-audio-public']){
  assert.ok(!existsSync(resolve(rootFolder,forbidden)),`Arquivo privado incluído na distribuição: ${forbidden}`);
 }
 const learnBundle=resolve(rootFolder,'learn.js');
 assert.ok(existsSync(learnBundle),'Bundle principal do Learn ausente');
 const bundle=readFileSync(learnBundle,'utf8');
 // V16/V17 proposals are preview-only and must not ship in public JavaScript.
 const publicBundleEditorialData={
  v16:bundle.includes('en-reading-b1-v16-01')||bundle.includes('ru-reading-b1-v16-01'),
  v17:bundle.includes('en-progress-v17-01')||bundle.includes('ru-progress-v17-01'),
 };
 assert.equal(publicBundleEditorialData.v16,false,'Propostas V16 de acesso local não podem estar no bundle público.');
 assert.equal(publicBundleEditorialData.v17,false,'Propostas V17 de acesso local não podem estar no bundle público.');
 return {ok:true,files:names,catalogExercises:474,recordingsPublished:60,publicListeningUnits:32,publicBundleEditorialData,learnFoundationBranchPreview:foundationPreviewBuild};
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/audit-learn-public-build.mjs')){
 try{console.log(JSON.stringify(verifyLearnPublicAssets(),null,2));}
 catch(error){console.error(error?.stack||error);process.exitCode=1;}
}
