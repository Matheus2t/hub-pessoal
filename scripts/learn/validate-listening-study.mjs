#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPublicStudyBundle} from './build-listening-study.mjs';

for(const language of ['en','ru']){
 const source=JSON.parse(readFileSync(`docs/learn-listening-v13-${language}.json`,'utf8'));
 const actual=JSON.parse(readFileSync(`frontend/public/learn/listening-v13-study/${language}.json`,'utf8'));
 const expected=createPublicStudyBundle(source,language);
 assert.deepEqual(actual,expected,`Pacote público ${language} diverge da fonte aprovada para estudo.`);
 assert.equal(actual.assessmentEnabled,false);
 assert.equal(actual.cefrCertified,false);
 assert.equal(actual.publicStudyOnly,true);
 assert.equal(actual.units.filter(unit=>unit.level==='A2').length,8);
 assert.equal(actual.units.filter(unit=>unit.level==='B1').length,8);
 for(const unit of actual.units){
  assert.equal(unit.language,language);
  assert.ok(unit.transcript.length>0);
  assert.ok(unit.questions.every(question=>question.prompt&&question.id.startsWith(`${unit.id}-q`)));
  assert.ok(!JSON.stringify(unit).match(/scoring|reviewStatus|ownerReview|assetUrl|technicalStatus|publicRelease/));
 }
}
console.log('Listening Study OK: 32 unidades A2/B1, idiomas separados, sem avaliação ou áudio privado.');
