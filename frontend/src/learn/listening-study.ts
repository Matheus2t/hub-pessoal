import {html,nothing,type PropertyValues} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {LightElement} from '../ui';
import type {Backup,Language} from './model';
import type {Curriculum} from './content';
import './audio';

type Level='A1'|'A2'|'B1';
type QuestionKind='single_choice'|'short_answer';
interface StudyQuestion {id:string;kind:QuestionKind;prompt:string;options:{id:string;label:string}[];answerId?:string;evidence:string;modelAnswer?:string;acceptedExamples?:string[]}
interface StudyUnit {id:string;language:Language;level:Exclude<Level,'A1'>;title:string;genre:string;transcript:{speaker:string;text:string}[];questions:StudyQuestion[]}
interface StudyBundle {schemaVersion:1;language:Language;levels:['A2','B1'];publicStudyOnly:true;audioSource:'browser-speech-synthesis';assessmentEnabled:false;cefrCertified:false;units:StudyUnit[]}

function parseStudyBundle(value:unknown,language:Language):StudyBundle{
 if(!value||typeof value!=='object')throw Error('Pacote de Listening indisponível.');
 const bundle=value as Partial<StudyBundle>;
 if(bundle.schemaVersion!==1||bundle.language!==language||bundle.publicStudyOnly!==true||bundle.audioSource!=='browser-speech-synthesis'||bundle.assessmentEnabled!==false||bundle.cefrCertified!==false||!Array.isArray(bundle.units)||bundle.units.length!==16)
  throw Error('Pacote de Listening incompleto ou com política inválida.');
 const ids=new Set<string>(),counts={A2:0,B1:0};
 for(const unit of bundle.units){
  if(unit.language!==language||!['A2','B1'].includes(unit.level)||ids.has(unit.id)||!unit.title?.trim()||!unit.transcript?.length||!unit.questions?.length)throw Error('Unidade de Listening inválida.');
  ids.add(unit.id);counts[unit.level]++;
  if(unit.questions.length!==(unit.level==='A2'?2:3))throw Error('Sequência de perguntas inválida.');
  for(const question of unit.questions){
   if(!question.prompt?.trim()||!question.evidence?.trim())throw Error('Pergunta sem orientação de estudo.');
   if(question.kind==='single_choice'&&(!question.answerId||question.options.length!==3||!question.options.some(option=>option.id===question.answerId)))throw Error('Conferência objetiva inválida.');
   if(question.kind==='short_answer'&&(!question.modelAnswer?.trim()||!question.acceptedExamples?.length))throw Error('Resposta de referência ausente.');
  }
 }
 if(counts.A2!==8||counts.B1!==8)throw Error('Cobertura A2/B1 incompleta.');
 return bundle as StudyBundle;
}

@customElement('learn-listening-study')
export class LearnListeningStudy extends LightElement {
 @property() language:Language='en';
 @property({attribute:false}) catalog!:Curriculum;
 @property({attribute:false}) progress!:Backup;
 @state() private level:Level='A1';
 @state() private bundle?:StudyBundle;
 @state() private loading=false;
 @state() private loadError='';
 @state() private selectedId='';
 @state() private playbackCompleted=false;
 @state() private transcriptVisible=false;
 @state() private transcriptConsulted=false;
 @state() private resultShown=false;
 @state() private answers:Record<string,string>={};
 @state() private formError='';
 private generation=0;

 connectedCallback(){super.connectedCallback();if(this.level!=='A1')void this.load();}
 protected updated(changes:PropertyValues){if(changes.has('language')){this.bundle=undefined;this.reset();if(this.level!=='A1')void this.load();}}
 private reset(){this.generation++;this.selectedId='';this.playbackCompleted=false;this.transcriptVisible=false;this.transcriptConsulted=false;this.resultShown=false;this.answers={};this.formError='';}
 private async load(){
  const token=++this.generation;this.loading=true;this.loadError='';
  try{const response=await fetch(`/learn/listening-v13-study/${this.language}.json`,{credentials:'same-origin'});if(!response.ok)throw Error('Não foi possível carregar as atividades.');const bundle=parseStudyBundle(await response.json(),this.language);if(token!==this.generation||!this.isConnected)return;this.bundle=bundle;if(!bundle.units.some(unit=>unit.id===this.selectedId&&unit.level===this.level))this.selectedId=bundle.units.find(unit=>unit.level===this.level)?.id||'';}
  catch(error){if(token===this.generation&&this.isConnected)this.loadError=error instanceof Error?error.message:'Falha ao carregar Listening.';}
  finally{if(token===this.generation&&this.isConnected)this.loading=false;}
 }
 private get units(){return (this.bundle?.units||[]).filter(unit=>unit.level===this.level);}
 private get active(){return this.units.find(unit=>unit.id===this.selectedId)||this.units[0];}
 private setLevel(level:Level){this.level=level;this.reset();if(level!=='A1')void this.load();}
 private select(id:string){this.selectedId=id;this.reset();}
 private move(delta:number){const index=this.units.findIndex(unit=>unit.id===this.active?.id);const next=this.units[index+delta];if(next)this.select(next.id);}
 private onHeard(){this.playbackCompleted=true;}
 private toggleTranscript(){this.transcriptVisible=!this.transcriptVisible;if(this.transcriptVisible)this.transcriptConsulted=true;this.resultShown=false;}
 private setAnswer(id:string,value:string){this.answers={...this.answers,[id]:value};this.resultShown=false;}
 private submit(){
  if(!this.active||!this.active.questions.every(question=>Boolean(this.answers[question.id]?.trim()))){this.formError='Responda às perguntas para abrir a conferência e a resposta de referência.';return;}
  this.formError='';this.resultShown=true;
 }
 render(){
  const unit=this.active,index=this.units.findIndex(item=>item.id===unit?.id),total=this.units.length,canAnswer=this.playbackCompleted||this.transcriptConsulted;
  return html`<section class="learn-listening-study" aria-labelledby="learn-listening-study-title">
   <header class="learn-listening-study__head"><div><span class="learn-section-intro__index">COMPREENSÃO ORAL / ${this.language.toUpperCase()}</span><h2 id="learn-listening-study-title">Listening</h2><p>Escolha um nível e pratique com uma situação curta.</p></div></header>
   <nav class="learn-listening-study__levels" aria-label="Nível de Listening">${(['A1','A2','B1'] as Level[]).map(level=>html`<button class="button" type="button" aria-pressed=${this.level===level} @click=${()=>this.setLevel(level)}>${level}<span>${level==='A1'?'30 atividades':level==='A2'?'8 situações':'8 situações'}</span></button>`)}</nav>
   ${this.level==='A1'?html`<p class="learn-listening-study__note">As atividades A1 usam gravações públicas de estudo e permanecem sem nota de compreensão auditiva.</p><learn-activity .language=${this.language} mode="listening" .catalog=${this.catalog} .progress=${this.progress} @progress-saved=${()=>this.dispatchEvent(new CustomEvent('progress-saved',{bubbles:true,composed:true}))}></learn-activity>`:html`
    <p class="learn-listening-study__note" role="note">A2/B1 usa voz sintetizada disponível no navegador. As respostas têm conferência para estudo; não há nota, avaliação de proficiência nem gravação de progresso nesta prática.</p>
    ${this.loading?html`<p role="status">Carregando atividades…</p>`:nothing}
    ${this.loadError?html`<p class="learn-message" role="alert">${this.loadError}<button class="button" type="button" @click=${()=>void this.load()}>Tentar novamente</button></p>`:nothing}
    ${!this.loading&&!this.loadError&&unit?html`
     <div class="learn-listening-study__picker"><label for="learn-listening-unit">Situação</label><select id="learn-listening-unit" .value=${unit.id} @change=${(event:Event)=>this.select((event.target as HTMLSelectElement).value)}>${this.units.map(item=>html`<option value=${item.id}>${item.title}</option>`)}</select><span>${String(index+1).padStart(2,'0')} / ${String(total).padStart(2,'0')}</span></div>
     <article class="learn-listening-study__unit" aria-label="Prática de compreensão oral">
      <div class="learn-listening-study__meta"><span>${unit.level} · ${unit.genre==='announcement'?'Comunicado':'Diálogo'}</span><span>${unit.language==='ru'?'Русский':'English'}</span></div>
      <h3>${unit.title}</h3>
      <learn-audio compact .text=${unit.transcript.map(line=>line.text).join(' ')} .language=${this.language} @heard=${()=>this.onHeard()}></learn-audio>
      ${!canAnswer?html`<p class="learn-listening-study__instruction" role="status">Ouça o áudio para abrir as perguntas. Se a voz do idioma não estiver disponível, consulte o roteiro para fazer uma revisão com texto.</p>`:nothing}
      ${canAnswer&&!this.resultShown?html`<div class="learn-listening-study__questions">${unit.questions.map((question,i)=>html`<fieldset ?disabled=${this.resultShown}><legend><span>${String(i+1).padStart(2,'0')}</span>${question.prompt}</legend>
       ${question.kind==='single_choice'?question.options.map(option=>html`<label><input type="radio" name=${question.id} value=${option.id} .checked=${this.answers[question.id]===option.id} @change=${()=>this.setAnswer(question.id,option.id)}><span>${option.label}</span></label>`):html`<label class="learn-listening-study__answer" for=${question.id}>Sua resposta<textarea id=${question.id} rows="2" maxlength="600" .value=${this.answers[question.id]||''} @input=${(event:Event)=>this.setAnswer(question.id,(event.target as HTMLTextAreaElement).value)}></textarea></label>`}</fieldset>`)}</div>`:nothing}
      ${this.formError?html`<p role="alert">${this.formError}</p>`:nothing}
      ${canAnswer&&!this.resultShown?html`<button class="button primary learn-listening-study__check" type="button" @click=${()=>this.submit()}>Conferir para estudar</button>`:nothing}
      ${this.resultShown?html`<section class="learn-listening-study__feedback" role="status"><strong>Conferência de estudo · sem nota</strong>${this.transcriptConsulted?html`<p>Você consultou o roteiro antes de responder; use as referências abaixo para revisar o sentido.</p>`:nothing}${unit.questions.map(question=>question.kind==='single_choice'?html`<article><h4>${question.prompt}</h4><p>${this.answers[question.id]===question.answerId?'Sua escolha corresponde à resposta de referência.':'Compare sua escolha com a resposta de referência.'} ${question.evidence}</p></article>`:html`<article><h4>${question.prompt}</h4><p>Resposta de referência: <strong>${question.modelAnswer}</strong></p><p>A evidência principal é: <span lang=${this.language}>${question.evidence}</span>. Sua resposta não é corrigida por correspondência literal.</p></article>`)}</section>`:nothing}
      <button class="button learn-listening-study__transcript" type="button" aria-expanded=${this.transcriptVisible} @click=${()=>this.toggleTranscript()}>${this.transcriptVisible?'Ocultar roteiro':this.transcriptConsulted?'Consultar roteiro novamente':'Consultar roteiro'}</button>
      ${this.transcriptVisible?html`<div class="learn-listening-study__transcript" lang=${this.language}>${unit.transcript.map(line=>html`<p><strong>${line.speaker}</strong><span>${line.text}</span></p>`)}</div>`:nothing}
      <nav class="learn-listening-study__pager" aria-label="Outras situações"><button class="button" type="button" ?disabled=${index<=0} @click=${()=>this.move(-1)}>Anterior</button><button class="button" type="button" ?disabled=${index<0||index>=total-1} @click=${()=>this.move(1)}>Próxima</button></nav>
     </article>`:nothing}
    `}
  </section>`;
 }
}
