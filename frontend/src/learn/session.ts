import {html,nothing,type PropertyValues} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {LightElement} from '../ui';
import type {Attempt,AttemptOutcome,Card,Grade,Language,Word} from './model';
import {answerLanguage,type Exercise} from './content';
import {attemptOutcome,evaluateExerciseAnswer,matchAnswer,newCard,schedule,type AnswerMatch} from './engine';
import {evaluateDictation,evaluateListeningChoice,evaluateListeningOpenAnswer} from './audio-assessment';
import {canPlayLearnAudio,findLearnAudioAsset,loadLearnAudioManifest,type LearnAudioAsset,type LearnAudioPolicy} from './audio-assets';
import {recordAttempt,snapshot} from './storage';
import './audio';
import './recording-player';
import './phonetic-editor';
import type {Curriculum} from './content';
@customElement('learn-session')
export class LearnSession extends LightElement {
 @property() language:Language='en';@property() mode='writing';
 @property() audioPurpose:'study'|'assessment'='study';
 @property({attribute:false}) words:Word[]=[];@property({attribute:false}) exercises:Exercise[]=[];
 @property({attribute:false}) catalog?:Curriculum;
 @property() attemptKey='';
 @state() private index=0;@state() private answer='';@state() private selectedOptionId='';@state() private revealed=false;@state() private saved=false;@state() private busy=false;@state() private error='';@state() private heard=false;@state() private heardValidated=false;@state() private heardSource:'recording'|'browser-synthesis'='browser-synthesis';@state() private heardAssetId='';@state() private transcriptViewedBeforeAttempt=false;@state() private audioAsset?:LearnAudioAsset;@state() private audioPolicy:LearnAudioPolicy={audioAssessmentEnabled:false,validatedRecordings:0,generatedAtPlaybackIsDraft:true};@state() private audioLoading=false;@state() private audioStudyMode=false;@state() private audioPlaybackFailed=false;
 @state() private results:AttemptOutcome[]=[];
 @state() private duplicate=false;
 @state() private savedGrade?:Grade;
 private lastAnswerMatch:AnswerMatch='none';
 private attemptId='';private started=0;private generation=0;private elapsed=0;private lastTick=0;
 private tick=()=>{const now=performance.now();if(this.lastTick&&!document.hidden)this.elapsed+=Math.min(2,(now-this.lastTick)/1000);this.lastTick=now};
 private timer?:ReturnType<typeof setInterval>;
 connectedCallback(){super.connectedCallback();this.timer=setInterval(this.tick,1000)}
 disconnectedCallback(){this.generation++;this.audioGeneration++;clearInterval(this.timer);super.disconnectedCallback()}
 protected updated(c:PropertyValues){
  if(c.has('words')||c.has('exercises')||c.has('mode')||c.has('language')){
   this.generation++;this.index=0;this.results=[];this.reset();
   void this.loadAudioAsset();
   void this.focusCurrentStep(this.generation);
  }else if(c.has('index'))void this.loadAudioAsset();
 }
 private reset(){this.attemptId=this.attemptKey||crypto.randomUUID();this.answer='';this.selectedOptionId='';this.revealed=false;this.saved=false;this.busy=false;this.heard=false;this.heardValidated=false;this.heardSource='browser-synthesis';this.heardAssetId='';this.transcriptViewedBeforeAttempt=false;this.audioStudyMode=false;this.audioPlaybackFailed=false;this.error='';this.duplicate=false;this.savedGrade=undefined;this.lastAnswerMatch='none';this.started=Date.now();this.elapsed=0;this.lastTick=performance.now()}
 /** Keep keyboard and screen-reader users oriented after each question changes. */
 private async focusCurrentStep(token:number){
  await this.updateComplete;
  if(!this.isConnected||token!==this.generation)return;
  const target=this.querySelector<HTMLElement>('.learn-question,.learn-session-complete__title');
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'nearest',behavior:'auto'});
 }
 /** Feedback often appears below the soft keyboard on narrow phones. */
 private async focusFeedback(token:number){
  await this.updateComplete;
  if(!this.isConnected||token!==this.generation||!this.saved)return;
  const target=this.querySelector<HTMLElement>('.learn-feedback');
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'nearest',behavior:'auto'});
 }
 private audioGeneration=0;
 private async loadAudioAsset(){
   const token=++this.audioGeneration,exercise=this.exercises[this.index];this.audioAsset=undefined;this.audioPolicy={audioAssessmentEnabled:false,validatedRecordings:0,generatedAtPlaybackIsDraft:true};
   const audioTask=!!exercise&&['listening','dictation'].includes(exercise.skill);this.audioLoading=audioTask;this.audioPlaybackFailed=false;
   if(!audioTask){this.audioLoading=false;return;}
  try{const manifest=await loadLearnAudioManifest();if(token!==this.audioGeneration||!this.isConnected)return;this.audioPolicy=manifest.policy;this.audioAsset=findLearnAudioAsset(manifest,this.language,exercise.skill as 'listening'|'dictation',exercise.audioAssetId||exercise.id);}
  catch{if(token===this.audioGeneration&&this.isConnected)this.audioAsset=undefined;}
   finally{if(token===this.audioGeneration&&this.isConnected){this.audioLoading=false;if(exercise.skill==='listening'&&!canPlayLearnAudio(this.audioAsset,this.audioPolicy))this.audioPlaybackFailed=true;}}
 }
 private onAudioHeard(event:CustomEvent<{source:string;assetId?:string;validated?:boolean;assessmentEligible?:boolean}>){const detail=event.detail;this.heard=true;this.heardValidated=detail.source==='recording'&&detail.validated===true&&detail.assessmentEligible===true;this.heardSource=detail.source==='recording'?'recording':'browser-synthesis';this.heardAssetId=detail.assetId||''}
  private enterAudioStudyMode(){this.audioStudyMode=true;this.transcriptViewedBeforeAttempt=true;this.audioPlaybackFailed=false;this.error=''}
  private onAudioUnavailable(){this.audioPlaybackFailed=true;}
  private next(){this.generation++;this.index++;this.reset();void this.focusCurrentStep(this.generation)}
 private noteTranscript(event:Event){if((event.target as HTMLDetailsElement).open&&!this.saved)this.transcriptViewedBeforeAttempt=true}
 private async submit(grade?:Grade){
  if(this.busy||this.saved)return;
  const flash=this.mode==='flashcards',word=this.words[this.index],exercise=this.exercises[this.index];
  if(flash&&!this.revealed)return;
  const singleChoice=!flash&&exercise.questionType==='singleChoice',response=singleChoice?this.selectedOptionId:this.answer.trim();
  if(!flash&&!response.trim()){this.error=singleChoice?'Escolha uma alternativa.':'Digite uma resposta.';return}
  const audioTask=!flash&&['listening','dictation'].includes(exercise.skill);
   if(audioTask&&!this.heard&&!this.audioStudyMode){this.error='Ouça o áudio até o fim ou escolha o modo de estudo com transcrição.';return}
  const expected=flash?word.translation:singleChoice?exercise.options?.find(option=>option.id===exercise.correctOptionId)?.label||exercise.answers[0]:exercise.answers[0];
  let outcome:AttemptOutcome;
  if(flash)outcome=grade===0?'incorrect':'correct';
  else if(audioTask){
   const eligible=this.heardValidated&&!this.transcriptViewedBeforeAttempt;
   const result=exercise.skill==='listening'?singleChoice?evaluateListeningChoice(this.selectedOptionId,exercise.correctOptionId||'',this.heard,eligible):evaluateListeningOpenAnswer(this.heard,eligible):evaluateDictation(response,{language:this.language,canonicalTranscript:exercise.answers[0],acceptedFullTranscriptVariants:exercise.answers.slice(1)},this.heard,eligible);
   outcome=result==='notAssessed'?'uncertain':result;
  }else outcome=evaluateExerciseAnswer(response,exercise);
  const correct=outcome==='correct';
   const event:Attempt={id:this.attemptId,language:this.language,itemId:flash?word.id:exercise.id,skill:flash||this.mode==='vocabulary'?'vocabulary':exercise.skill,topic:flash?word.topic:exercise.topic,answer:flash?['Esqueci','Difícil','Bom','Fácil'][grade!]:response,expected,correct,at:Date.now(),seconds:Math.min(600,Math.round(this.elapsed)),...(outcome==='uncertain'?{assessmentOutcome:'uncertain' as const}:{}),...(audioTask&&this.heard?{audioEvidence:{source:this.heardSource, ...(this.heardAssetId?{recordingId:this.heardAssetId}:{}),validated:this.heardValidated,transcriptViewedBeforeAttempt:this.transcriptViewedBeforeAttempt}}:{}),...(flash?{grade}: {})};
  const token=this.generation;this.busy=true;this.error='';
  try{const inserted=await recordAttempt(event,flash?(previous:Card|undefined)=>schedule(previous||newCard(event.language,word.id),grade!):undefined);const stored=inserted?event:(await snapshot()).attempts.find(a=>a.id===event.id);if(!stored)throw Error('Tentativa indisponível.');if(token!==this.generation||!this.isConnected)return;this.lastAnswerMatch=flash||audioTask?'none':matchAnswer(stored.answer,exercise.answers,exercise.acceptYoAsE);this.saved=true;this.duplicate=!inserted;this.savedGrade=flash?stored.grade:undefined;this.results=[...this.results,attemptOutcome(stored)];this.dispatchEvent(new CustomEvent('progress-saved',{bubbles:true}));void this.focusFeedback(token);}
  catch{if(token===this.generation&&this.isConnected)this.error='Não foi possível salvar. Sua resposta não foi concluída. Tente novamente.'}
  finally{if(token===this.generation&&this.isConnected)this.busy=false}
 }
  render(){const flash=this.mode==='flashcards',total=flash?this.words.length:this.exercises.length,word=this.words[this.index],exercise=this.exercises[this.index],isWriting=exercise?.skill==='writing',audioTask=!flash&&!!exercise&&['listening','dictation'].includes(exercise.skill),recordingPlayable=audioTask&&canPlayLearnAudio(this.audioAsset,this.audioPolicy),recordingRequired=audioTask&&(exercise.skill==='listening'||!!exercise.audioAssetId),recordingUnavailable=recordingRequired&&!this.audioLoading&&!recordingPlayable&&!this.audioStudyMode,lastOutcome=this.results.at(-1);
  if(!total)return html`<p class="learn-empty">Nenhum item disponível nesta sessão.</p>`;
  if(this.index>=total){const correct=this.results.filter(result=>result==='correct').length,incorrect=this.results.filter(result=>result==='incorrect').length,uncertain=this.results.filter(result=>result==='uncertain').length;return html`<section class="learn-message"><h2 class="learn-session-complete__title" tabindex="-1">Sessão concluída</h2><p>${this.results.length} respostas salvas · ${correct} ${flash?'lembradas':this.mode==='writing'?'reconhecidas':'corretas'}${incorrect?html` · ${incorrect} para revisar`:nothing}${uncertain?html` · ${uncertain} incertas (não contadas como erro)`:nothing}.</p><a class="button" href=${`#/learn/${this.language}`}>Voltar ao idioma</a></section>`;}
  const unit=exercise?.unitId?[...(this.catalog?.readings||[]),...(this.catalog?.lessons||[])].find(u=>u.id===exercise.unitId):undefined;
  return html`<section class=${`learn-session ${flash?'learn-session--flashcard':'learn-session--exercise'}`}><header><h2>${flash?'Flashcards':this.mode==='vocabulary'?'Prática de vocabulário':this.mode==='listening'?'Listening':this.mode==='dictation'?'Ditado':this.mode==='reading'?'Compreensão':this.mode==='grammar'?'Prática de gramática':this.mode==='recovery'?'Revisão de erros':'Escrita'}</h2><span class="learn-session-count">${this.index+1} de ${total}</span><a class="learn-session-exit" href=${`#/learn/${this.language}`}>Encerrar sessão</a></header>
   <div class="learn-session__track" role="progressbar" aria-label="Questões concluídas nesta sessão" aria-valuemin="0" aria-valuemax=${total} aria-valuenow=${this.index}><span style=${`width:${total?this.index/total*100:0}%`}></span></div>
   ${unit&&'text'in unit?html`<details class="learn-prose"><summary>Consultar texto: ${unit.title}</summary><p lang=${this.language}>${unit.text}</p></details>`:nothing}
   ${flash?html`<h3 lang=${this.language} class="learn-question" tabindex="-1">${word.word}</h3>${this.revealed?html`<p>${word.translation}</p><p lang=${this.language}>${word.example}</p><p>${word.exampleTranslation}</p><learn-audio .text=${word.word} .language=${this.language} @audio-unavailable=${()=>this.onAudioUnavailable()} @playback-error=${()=>this.onAudioUnavailable()}></learn-audio>`:html`<button class="button" @click=${()=>this.revealed=true}>Revelar resposta</button>`}`:html`<h3 class="learn-question" tabindex="-1">${exercise.prompt}</h3>${audioTask&&this.audioLoading?html`<p class="learn-audio-unavailable" role="status">Carregando áudio…</p>`:audioTask&&recordingPlayable&&!this.audioStudyMode?html`<learn-recording-player .asset=${this.audioAsset} .policy=${this.audioPolicy} @heard=${(event:CustomEvent)=>this.onAudioHeard(event)} @playback-error=${()=>this.onAudioUnavailable()}></learn-recording-player>`:audioTask&&recordingRequired&&!this.audioStudyMode?html`<p class="learn-audio-unavailable" role=${this.audioPlaybackFailed?'alert':'status'}>${this.audioPlaybackFailed?'O áudio não está disponível agora. Tente novamente ou continue em modo de estudo.':'O áudio aprovado está indisponível agora. Você pode tentar novamente mais tarde ou estudar com a transcrição.'}</p>`:audioTask&&!this.audioStudyMode?html`<learn-audio .text=${exercise.audio||''} .language=${this.language} @heard=${(event:CustomEvent)=>this.onAudioHeard(event)} @audio-unavailable=${()=>this.onAudioUnavailable()} @playback-error=${()=>this.onAudioUnavailable()}></learn-audio>`:nothing}
    ${audioTask&&this.audioStudyMode&&exercise.audio?html`<section class="learn-audio-transcript learn-audio-transcript--study" role="note"><strong>Modo de estudo · sem avaliação auditiva</strong><p lang=${this.language}>${exercise.audio}</p></section>`:nothing}
    ${audioTask&&!this.audioStudyMode&&(recordingUnavailable||this.audioPlaybackFailed)?html`<div class="learn-audio-recovery"><button class="button" type="button" @click=${()=>this.enterAudioStudyMode()}>Estudar com a transcrição</button><button class="button" type="button" @click=${()=>this.next()}>Pular atividade</button></div>`:nothing}
    ${audioTask&&this.audioPurpose==='study'&&exercise.audio&&!recordingUnavailable&&!this.audioStudyMode?html`<details class="learn-audio-transcript" @toggle=${(event:Event)=>this.noteTranscript(event)}><summary>Consultar transcrição (apoio de estudo)</summary><p lang=${this.language}>${exercise.audio}</p></details>`:nothing}
    ${recordingUnavailable?nothing:html`<form @submit=${(e:Event)=>{e.preventDefault();void this.submit()}}>${exercise.questionType==='singleChoice'?html`<fieldset class="learn-audio-options"><legend>Escolha uma resposta</legend>${exercise.options?.map(option=>html`<label><input type="radio" name=${`audio-answer-${exercise.id}`} value=${option.id} .checked=${this.selectedOptionId===option.id} ?disabled=${this.saved||this.busy} @change=${()=>this.selectedOptionId=option.id} /><span>${option.label}</span></label>`)}</fieldset>`:this.language==='ru'&&answerLanguage(exercise)==='ru'?html`<learn-phonetic-editor .value=${this.answer} .disabled=${this.saved||this.busy} @answer-changed=${(e:CustomEvent<string>)=>this.answer=e.detail}></learn-phonetic-editor>`:html`<label>Sua resposta<textarea lang=${answerLanguage(exercise)} .value=${this.answer} maxlength="2000" ?disabled=${this.saved||this.busy} @input=${(e:Event)=>this.answer=(e.target as HTMLTextAreaElement).value}></textarea></label>`}<button class="button primary" ?disabled=${this.saved||this.busy||(audioTask&&!this.heard&&!this.audioStudyMode)||exercise.questionType==='singleChoice'&&!this.selectedOptionId}>Verificar resposta</button></form>`}`}
   ${flash&&this.revealed?html`<div class="learn-grade">${(['Esqueci','Difícil','Bom','Fácil'] as const).map((label,grade)=>html`<button class="button" ?disabled=${this.saved||this.busy} @click=${()=>this.submit(grade as Grade)}>${label}</button>`)}</div>`:nothing}
   ${this.error?html`<p role="alert">${this.error}</p>`:nothing}
    ${this.saved?html`<div role="status" class=${`learn-feedback learn-feedback--${lastOutcome ?? "uncertain"}`} data-outcome=${lastOutcome ?? "uncertain"} tabindex="-1"><strong>${!flash&&lastOutcome==='correct'?html`<span class="learn-feedback__icon learn-feedback__icon--correct" aria-hidden="true">✓</span>`:!flash&&lastOutcome==='incorrect'?html`<span class="learn-feedback__icon learn-feedback__icon--incorrect" aria-hidden="true">×</span>`:nothing}${this.duplicate?'Tentativa já registrada · resultado preservado':audioTask&&this.audioStudyMode?'Resposta salva · modo de estudo; sem avaliação auditiva':audioTask&&this.transcriptViewedBeforeAttempt?'Resposta salva · transcrição consultada; não é evidência independente':audioTask&&!this.heardValidated?'Resposta salva · não avaliada (gravação sem homologação auditiva)':lastOutcome==='uncertain'?'Resposta registrada · resultado incerto':flash&&this.savedGrade===0?'Resposta registrada · vamos revisar novamente':lastOutcome==='correct'&&this.lastAnswerMatch==='typo'?'Resposta aceita com pequeno erro de digitação':isWriting?'Resposta registrada · encontrada nas opções cadastradas':lastOutcome==='correct'?'Resposta registrada · correto':'Resposta registrada · incorreta'}</strong>${!flash?html`<p lang=${answerLanguage(exercise)}>Forma esperada: ${exercise.answers[0]}</p>${exercise.answers.length>1?html`<p>Variantes aceitas: ${exercise.answers.slice(1).join(' · ')}</p>`:nothing}${exercise.audio?html`<p lang=${this.language}>Texto de referência: ${exercise.audio}</p>`:nothing}<p>${exercise.explanation}</p>${lastOutcome==='uncertain'&&!audioTask?html`<p>Não encontramos essa formulação entre as variantes revisadas. Ela pode ser válida; não foi marcada como erro.</p>`:nothing}${audioTask&&!this.heardValidated?html`<p>Esta tentativa não recebeu pontuação de listening; o áudio não está homologado para avaliação auditiva.</p>`:nothing}`:this.savedGrade===0?html`<p>Este item voltará para revisão em breve.</p>`:html`<p>Próxima revisão calculada conforme sua avaliação.</p>`}<button class="button" @click=${()=>this.next()}>Continuar</button></div>`:nothing}
  </section>`;
 }
}
