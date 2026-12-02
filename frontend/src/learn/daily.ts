import {html,nothing,type PropertyValues} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {keyed} from 'lit/directives/keyed.js';
import {LightElement} from '../ui';
import type {Backup,Language,PlanItem,PlanSettings,Word} from './model';
import type {Curriculum,Exercise} from './content';
import {audioAvailabilityFor,loadLearnAudioManifest} from './audio-assets';
import {currentPlan,currentSettings,defaultSettings,hasPlannableAudio,planAttempts,planKey,planExercise,zone} from './planning';
import {makeTargetedPlan,categoryForDailyItem} from './daily-planner';
import {dailyActivitySkills,defaultDailyTargets,dailyTargetTotal,legacySettingsForDailyTargets,loadCloudDailyTargets,readDailyTargetsCache,saveCloudDailyTargets,validDailyTargets,writeDailyTargetsCache,type DailyActivitySkill,type DailyTargets} from './daily-settings';
import {savePlanning,snapshot} from './storage';
import {isLearnIntegrationPreviewEnabled} from './pilot-preview';
import {summarizeLearnIntegration} from './integration';
import './session';

const activityLabels:Record<DailyActivitySkill,string>={
  listening:'Compreensão oral',
  dictation:'Ditado',
  writing:'Escrita',
  reading:'Leitura',
  grammar:'Gramática',
};
const cloneTargets=(targets:DailyTargets):DailyTargets=>({...targets,modes:[...targets.modes]});

@customElement('learn-daily')
export class LearnDaily extends LightElement {
  @property() language:Language='en';
  @property() userId='';
  @property({attribute:false}) catalog!:Curriculum;
  @property({attribute:false}) progress!:Backup;
  @state() private settings:PlanSettings=defaultSettings('en');
  @state() private targets:DailyTargets=cloneTargets(defaultDailyTargets);
  @state() private selected?:PlanItem;
  @state() private questions:Exercise[]=[];
  @state() private words:Word[]=[];
  @state() private busy=false;
  @state() private error='';
  @state() private audioAvailable={listening:false,dictation:false};
  @state() private preferenceStatus:'loading'|'ready'|'syncing'|'synced'|'device'='loading';
  @state() private preferenceDirty=false;
  private generation=0;
  private preferenceGeneration=0;
  private audioGeneration=0;
  private currentKey='';
  private resumeChecked=false;
  private timer?:ReturnType<typeof setInterval>;
  private refresh=()=>this.requestUpdate();

  connectedCallback(){super.connectedCallback();this.timer=setInterval(this.refresh,30000)}
  disconnectedCallback(){this.generation++;this.preferenceGeneration++;this.audioGeneration++;clearInterval(this.timer);super.disconnectedCallback()}

  protected updated(changes:PropertyValues){
    if(changes.has('language'))void this.refreshAudioAvailability(this.language);
    if(changes.has('language')||changes.has('userId')){
      this.generation++;
      this.busy=false;
      this.settings={...currentSettings(this.progress,this.language)};
      this.selected=undefined;
      void this.loadDailyTargets();
    }
    const key=planKey(this.language);
    if(this.currentKey!==key){this.currentKey=key;this.selected=undefined;this.resumeChecked=false;}
    const plan=currentPlan(this.progress,this.language);
    if(plan&&!this.resumeChecked){
      this.resumeChecked=true;
      if(!this.selected&&plan.activeItemId&&!planAttempts(this.progress,plan).some(attempt=>attempt.itemId===plan.activeItemId)){
        const item=plan.items.find(entry=>entry.itemId===plan.activeItemId);
        if(item)this.prepare(item);
      }
    }
  }

  private async loadDailyTargets(){
    const token=++this.preferenceGeneration;
    const userId=this.userId;
    const language=this.language;
    const cached=userId?readDailyTargetsCache(userId,language):undefined;
    this.targets=cached?cloneTargets(cached):cloneTargets(defaultDailyTargets);
    this.preferenceDirty=false;
    this.preferenceStatus=userId?'loading':'device';
    if(!userId)return;
    try{
      const remote=await loadCloudDailyTargets(userId,language);
      if(token!==this.preferenceGeneration||!this.isConnected||userId!==this.userId||language!==this.language)return;
      if(remote){
        this.targets=cloneTargets(remote);
        writeDailyTargetsCache(userId,language,remote);
        this.preferenceStatus='synced';
      }else if(cached){
        await saveCloudDailyTargets(userId,language,cached);
        if(token!==this.preferenceGeneration||!this.isConnected)return;
        this.preferenceStatus='synced';
      }else this.preferenceStatus='ready';
    }catch{
      if(token===this.preferenceGeneration&&this.isConnected){
        this.targets=cached?cloneTargets(cached):cloneTargets(defaultDailyTargets);
        this.preferenceStatus='device';
      }
    }
  }

  private async syncTargets(userId:string,language:Language,targets:DailyTargets){
    try{
      await saveCloudDailyTargets(userId,language,targets);
      if(this.isConnected&&this.userId===userId&&this.language===language)this.preferenceStatus='synced';
    }catch{
      if(this.isConnected&&this.userId===userId&&this.language===language)this.preferenceStatus='device';
    }
  }

  private changeCount(key:'words'|'phrases'|'activities',event:Event){
    this.targets={...this.targets,[key]:Number((event.target as HTMLInputElement).value)};
    this.preferenceDirty=true;
    this.error='';
  }

  private changeMode(mode:DailyActivitySkill,event:Event){
    const checked=(event.target as HTMLInputElement).checked;
    const modes=checked?[...this.targets.modes,mode]:this.targets.modes.filter(item=>item!==mode);
    this.targets={...this.targets,modes};
    this.preferenceDirty=true;
    this.error='';
  }

  private changePreference(event:Event){
    this.targets={...this.targets,preference:(event.target as HTMLInputElement).value as DailyTargets['preference']};
    this.preferenceDirty=true;
    this.error='';
  }

  private async refreshAudioAvailability(language:Language){
    const token=++this.audioGeneration;
    try{
      const manifest=await loadLearnAudioManifest();
      const ready=audioAvailabilityFor(manifest,language);
      if(token===this.audioGeneration&&this.isConnected&&language===this.language)this.audioAvailable=ready;
    }catch{
      if(token===this.audioGeneration&&this.isConnected)this.audioAvailable={listening:false,dictation:false};
    }
  }

  private prepare(item:PlanItem){
    const word=[...this.catalog.words,...(this.catalog.phrases||[])].find(entry=>entry.id===item.itemId);
    const exercise=planExercise(this.catalog,item.itemId);
    if(item.mode==='flashcards'&&!word||item.mode==='exercise'&&!exercise){
      this.error='Conteúdo indisponível. Atualize o plano; o histórico foi preservado.';
      return;
    }
    this.selected=item;
    this.words=word?[word]:[];
    this.questions=exercise?[exercise]:[];
  }

  private async save(){
    if(this.busy)return;
    const targetValue:unknown=this.targets;
    if(!validDailyTargets(targetValue)){
      const invalid=targetValue as Record<string,unknown>;
      this.error=Number(invalid.activities)>0&&Array.isArray(invalid.modes)&&!invalid.modes.length
        ?'Escolha uma modalidade para as atividades ou defina a quantidade de atividades como zero.'
        :'Escolha ao menos uma palavra, frase ou atividade; use números inteiros dentro dos limites.';
      return;
    }
    const targets=cloneTargets(targetValue);
    this.busy=true;
    this.error='';
    const token=++this.generation;
    const language=this.language;
    const userId=this.userId;
    const catalog=this.catalog;
    const now=Date.now();
    const timezone=zone();
    try{
      const settings=legacySettingsForDailyTargets(language,targets,this.settings);
      await savePlanning({key:`settings:${language}`,kind:'settings',language,settings});
      const data=await snapshot();
      const previous=currentPlan(data,language,now,timezone);
      let audioAvailable={listening:false,dictation:false};
      try{audioAvailable=audioAvailabilityFor(await loadLearnAudioManifest(),language)}catch{}
      const plan=makeTargetedPlan(catalog,data,settings,targets,audioAvailable,now,timezone,previous);
      if(!plan.items.length)throw Error('Não há conteúdo disponível para estas escolhas neste idioma. Ajuste as quantidades ou modalidades.');
      await savePlanning({key:planKey(language,now,timezone),kind:'plan',language,plan});
      if(token!==this.generation||!this.isConnected)return;
      this.settings=settings;
      this.audioAvailable=audioAvailable;
      this.selected=undefined;
      this.preferenceDirty=false;
      writeDailyTargetsCache(userId,language,targets);
      this.preferenceStatus=userId?'syncing':'device';
      this.dispatchEvent(new CustomEvent('progress-saved',{bubbles:true}));
      if(userId)void this.syncTargets(userId,language,targets);
    }catch(error){
      if(token===this.generation&&this.isConnected)this.error=error instanceof Error&&error.message.startsWith('Não há conteúdo')?error.message:'Não foi possível salvar o plano neste dispositivo. Seu histórico não foi alterado.';
    }finally{
      if(token===this.generation&&this.isConnected)this.busy=false;
    }
  }

  private async open(item:PlanItem){
    const plan=currentPlan(this.progress,this.language);
    if(!plan||this.busy)return;
    const token=this.generation;
    this.busy=true;
    try{
      await savePlanning({key:`plan:${plan.language}:${plan.day}:${plan.timezone}`,kind:'plan',language:this.language,plan:{...plan,activeItemId:item.itemId}});
      if(token===this.generation&&this.isConnected){this.prepare(item);this.dispatchEvent(new CustomEvent('progress-saved',{bubbles:true}))}
    }catch{
      if(token===this.generation&&this.isConnected)this.error='Não foi possível guardar a retomada. Tente novamente.';
    }finally{
      if(token===this.generation&&this.isConnected)this.busy=false;
    }
  }

  private preferenceMessage(){
    if(this.preferenceDirty)return 'Alterações ainda não salvas.';
    if(this.preferenceStatus==='loading')return 'Carregando suas metas salvas…';
    if(this.preferenceStatus==='syncing')return 'Sincronizando suas metas com a conta…';
    if(this.preferenceStatus==='synced')return 'Metas sincronizadas com sua conta.';
    if(this.preferenceStatus==='device')return 'A conta não respondeu. As metas ficam neste dispositivo até a sincronização voltar.';
    return 'Estas metas serão salvas na sua conta ao montar o plano.';
  }

  private itemLabel(item:PlanItem,word?:Word,exercise?:Exercise){
    const category=categoryForDailyItem(this.catalog,item.itemId);
    if(category==='words')return `Palavra · ${word?.level||''}`;
    if(category==='phrases')return `Frase · ${word?.level||''}`;
    return `${exercise?activityLabels[exercise.skill as DailyActivitySkill]||'Atividade':'Atividade'}${exercise?` · ${exercise.level}`:''}`;
  }

  render(){
    const plan=currentPlan(this.progress,this.language);
    const completed=plan?planAttempts(this.progress,plan):[];
    const audio=this.audioAvailable.listening||this.audioAvailable.dictation;
    const integrated=isLearnIntegrationPreviewEnabled()?summarizeLearnIntegration(this.progress,this.language):undefined;
    const total=dailyTargetTotal(this.targets);
    const activitySelected=this.targets.activities>0;
    const syncMessage=this.preferenceMessage();

    return html`
      <h2>Plano diário</h2>
      ${integrated?html`
        <section class="learn-c5-panel" aria-labelledby="learn-daily-integrated-title">
          <div class="learn-section-intro"><div><span class="learn-section-intro__index">PRÉVIA LOCAL C5</span><h3 id="learn-daily-integrated-title">Pendências do percurso</h3></div><a class="button" href=${`#/learn/${this.language}/integration`}>Visão integrada</a></div>
          <p>As sugestões do percurso aparecem separadas das metas que você escolheu para hoje.</p>
          <ul class="learn-integration__list">${integrated.suggestions.filter(item=>item.kind!=='daily').map(item=>html`<li><div><strong>${item.title}</strong><p>${item.reason}</p></div><a class="button" href=${item.href}>Abrir</a></li>`)}</ul>
        </section>`:nothing}
      ${this.error?html`<p role="alert" class="learn-message">${this.error}</p>`:nothing}

      <section class="learn-daily-builder" aria-labelledby="learn-daily-builder-title">
        <div class="learn-daily-builder__intro">
          <span class="learn-section-intro__index">SUAS METAS</span>
          <h3 id="learn-daily-builder-title">O que você quer estudar?</h3>
          <p>Escolha uma quantidade de conteúdo. O plano combina novidades e revisões sem definir horas.</p>
        </div>
        <div class="learn-daily-targets">
          <label class="learn-daily-target"><span>Palavras</span><small>Vocabulário do curso</small><input aria-label="Quantidade de palavras" type="number" min="0" max="20" step="1" inputmode="numeric" .value=${String(this.targets.words)} ?disabled=${this.busy||this.preferenceStatus==='loading'} @input=${(event:Event)=>this.changeCount('words',event)}></label>
          <label class="learn-daily-target"><span>Frases</span><small>Frases do curso</small><input aria-label="Quantidade de frases" type="number" min="0" max="20" step="1" inputmode="numeric" .value=${String(this.targets.phrases)} ?disabled=${this.busy||this.preferenceStatus==='loading'} @input=${(event:Event)=>this.changeCount('phrases',event)}></label>
          <label class="learn-daily-target"><span>Atividades</span><small>Prática guiada</small><input aria-label="Quantidade de atividades" type="number" min="0" max="10" step="1" inputmode="numeric" .value=${String(this.targets.activities)} ?disabled=${this.busy||this.preferenceStatus==='loading'} @input=${(event:Event)=>this.changeCount('activities',event)}></label>
        </div>

        <fieldset class="learn-daily-modes">
          <legend>Nas atividades, quero praticar</legend>
          <div class="learn-daily-modes__options">${dailyActivitySkills.map(mode=>{
            const available=hasPlannableAudio(this.audioAvailable,mode);
            const checked=this.targets.modes.includes(mode);
            return html`<label><input type="checkbox" .checked=${checked} ?disabled=${this.busy||this.preferenceStatus==='loading'||!available&&!checked} @change=${(event:Event)=>this.changeMode(mode,event)}>${activityLabels[mode]}${!available&&(['listening','dictation'] as string[]).includes(mode)?html` <span class="learn-daily-unavailable">(sem gravação aprovada)</span>`:nothing}</label>`;
          })}</div>
        </fieldset>

        <fieldset class="learn-daily-priority">
          <legend>Priorizar na seleção</legend>
          <label><input type="radio" name="learn-daily-preference" value="new" .checked=${this.targets.preference==='new'} ?disabled=${this.busy||this.preferenceStatus==='loading'} @change=${(event:Event)=>this.changePreference(event)}>Conteúdo novo</label>
          <label><input type="radio" name="learn-daily-preference" value="review" .checked=${this.targets.preference==='review'} ?disabled=${this.busy||this.preferenceStatus==='loading'} @change=${(event:Event)=>this.changePreference(event)}>Revisões pendentes</label>
        </fieldset>
        ${!audio?html`<p class="learn-muted">Sem gravações licenciadas e homologadas neste idioma, listening e ditado ficam fora do plano. A síntese do navegador não conta como evidência.</p>`:nothing}
        <p class="learn-daily-catalog-note">As frases vêm do catálogo deste idioma; o catálogo ainda não registra época, região ou frequência de uso.</p>
        <div class="learn-daily-builder__footer">
          <p role="status" class="learn-daily-sync">${syncMessage}</p>
          <button class="button primary" ?disabled=${this.busy||this.preferenceStatus==='loading'} @click=${()=>this.save()}>${this.busy?'Montando…':plan?'Atualizar plano de hoje':'Montar plano de hoje'} <span aria-hidden="true">· ${total} itens</span></button>
        </div>
      </section>

      ${plan?html`
        <section class="learn-message learn-daily-progress" aria-labelledby="learn-daily-progress-title">
          <h3 id="learn-daily-progress-title">Seu plano · ${plan.day.split('-').reverse().join('/')}</h3>
          <p>${completed.length} de ${plan.items.length} passos praticados</p>
          <progress max=${Math.max(plan.items.length,1)} value=${Math.min(completed.length,plan.items.length)} aria-label="Passos praticados no plano diário"></progress>
          <ul class="learn-daily-counts"><li>${plan.items.filter(item=>categoryForDailyItem(this.catalog,item.itemId)==='words').length} palavras</li><li>${plan.items.filter(item=>categoryForDailyItem(this.catalog,item.itemId)==='phrases').length} frases</li><li>${plan.items.filter(item=>categoryForDailyItem(this.catalog,item.itemId)==='activities').length} atividades</li></ul>
          <p>${completed.length>=plan.items.length?'Etapas de hoje praticadas.':'Continue pelas etapas pendentes.'}</p>
          <p class="learn-muted">Uma etapa registra uma tentativa; isso não marca o conteúdo como dominado.</p>
        </section>
        ${this.selected?html`<button class="button" @click=${()=>this.selected=undefined}>Voltar ao plano</button>${keyed(this.selected.attemptId,html`<learn-session .language=${this.language} .mode=${this.selected.mode==='flashcards'?'flashcards':this.questions[0]?.skill||'writing'} .attemptKey=${this.selected.attemptId} .words=${this.words} .exercises=${this.questions} .catalog=${this.catalog}></learn-session>`)}`:nothing}
        <ol class="learn-plan-list">${plan.items.map(item=>{
          const done=completed.some(attempt=>attempt.id===item.attemptId);
          const exercise=planExercise(this.catalog,item.itemId);
          const word=[...this.catalog.words,...(this.catalog.phrases||[])].find(entry=>entry.id===item.itemId);
          const audioReady=!!exercise&&hasPlannableAudio(this.audioAvailable,exercise.skill);
          return html`<li><div><strong>${item.mode==='flashcards'?word?.word:exercise?.prompt||item.itemId}</strong><small>${this.itemLabel(item,word,exercise)} · ${item.reason} · ${done?'Tentativa registrada':exercise||word?'Pendente':'Conteúdo indisponível'}${exercise&&['listening','dictation'].includes(exercise.skill)&&!audioReady?' · sem gravação homologada':''}</small></div><button class="button" ?disabled=${done||this.busy||!(exercise||word)||!!exercise&&['listening','dictation'].includes(exercise.skill)&&!audioReady} @click=${()=>this.open(item)}>Estudar</button></li>`;
        })}</ol>
        ${!plan.items.length?html`<p class="learn-empty">Nenhuma etapa foi montada. Ajuste as metas ou escolha outra modalidade.</p>`:nothing}`:html`<p class="learn-empty">Monte seu plano. Abrir uma atividade não conta como tentativa.</p>`}
    `;
  }
}
