import {html,nothing,type PropertyValues} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {LightElement} from '../ui';
import {keyed} from 'lit/directives/keyed.js';
import './activity';
import './listening-study';
import './advanced';
import type {Curriculum} from './content';
import {isLearnDemoStorageMode,setLearnDemoStorageMode,snapshot} from './storage';
import {summarize} from './engine';
import {currentPlan,planAttempts} from './planning';
import {loadCurriculum} from './catalog-loader';
import type {Backup,Language} from './model';
import './progress';
import './area-card';
import './home';
import './pilot-page';
import './diagnostic-page';
import './delayed-review-page';
import './integration-page';
import './v19-local-preview';
import './listening-v13-preview';
import './bridge-v11';
import './reading-b1-v16';
import './progression-v17-page';
import './dictation-v14-page';
import {isLearnDelayedReviewPreviewEnabled,isLearnDiagnosticPreviewEnabled,isLearnIntegrationPreviewEnabled,isLearnListeningV13PreviewEnabled,isLearnPilotPreviewEnabled,isLearnProgressionPreviewEnabled,isLearnV19AudioPreviewEnabled,isLearnReadingV16PreviewEnabled,isLearnAssessmentV17PreviewEnabled,isLearnDictationV14PreviewEnabled} from './pilot-preview';
import {renderLearnFlowNav} from './flow-nav';
import './auth';
import type {LearnUser} from './auth';
import {learnSupabase} from './supabase-client';
import type {Subscription} from '@supabase/supabase-js';
declare const __2T_PUBLIC_BUILD__: boolean;
declare const __2T_LEARN_DEMO_ENABLED__: boolean;
const labels={en:{name:'Inglês',native:'English',studyName:'English'},ru:{name:'Russo',native:'Русский',studyName:'Русский'}};
@customElement('learn-page')
export class LearnPage extends LightElement {
  @property() language='';@property() activity='';
  @state() private catalog?:Curriculum;@property({type:Boolean}) invalid=false;
  @state() private data?:Backup;
  @state() private loading=true;
  @state() private storageError=false;
  @state() private contentError=false;
  @state() private user?:LearnUser;
  @state() private authLoading=true;
  @state() private authError='';
  @state() private previewDemo=false;
  private authSubscription?:Subscription;
  private generation=0;
  private previousActivity='';
  connectedCallback(){super.connectedCallback();void this.checkAuth()}
  protected updated(changes:PropertyValues){const activityChanged=changes.has('activity'),c5Activities=['integration','daily','dashboard'];const entersC5=this.isIntegrationPreviewEnabled()&&c5Activities.includes(this.activity),leavesC5=this.isIntegrationPreviewEnabled()&&c5Activities.includes(this.previousActivity);if((changes.has('language')||changes.has('invalid')||activityChanged&&(this.activity.startsWith('pilot-')||this.previousActivity.startsWith('pilot-')||this.activity==='diagnostic'||this.previousActivity==='diagnostic'||this.activity==='reviews'||this.previousActivity==='reviews'||this.activity==='listening-v13'||this.previousActivity==='listening-v13'||this.activity==='dictation-v14'||this.previousActivity==='dictation-v14'||this.activity==='progression'||this.previousActivity==='progression'||entersC5||leavesC5))&&this.user)void this.load();if(activityChanged)this.previousActivity=this.activity}
  disconnectedCallback(){this.generation++;this.authSubscription?.unsubscribe();this.authSubscription=undefined;super.disconnectedCallback()}
  private async checkAuth(){
    this.authLoading=true;this.authError='';
    if(__2T_LEARN_DEMO_ENABLED__&&isLearnDemoStorageMode()){
      this.previewDemo=true;this.user={id:'',username:'Demonstração'};this.authLoading=false;void this.load();return;
    }
    try{
      const supabase=await learnSupabase();
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(sessionError)throw sessionError;
      if(session){const {data:{user},error}=await supabase.auth.getUser();if(error)throw error;if(user)this.user={id:user.id,username:String(user.app_metadata.learn_display_username||user.app_metadata.learn_username||'')};}
      const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
        if(session?.user){this.previewDemo=false;setLearnDemoStorageMode(false);this.user={id:session.user.id,username:String(session.user.app_metadata.learn_display_username||session.user.app_metadata.learn_username||'')};}
        else {this.previewDemo=false;setLearnDemoStorageMode(false);this.user=undefined;}
      });
      this.authSubscription?.unsubscribe();this.authSubscription=subscription;
    }
    catch{this.user=undefined;this.authError='Não foi possível conectar ao serviço de contas do Learn. Tente novamente.'}
    finally{this.authLoading=false;if(this.user)void this.load()}
  }
  private authenticated(user:LearnUser){this.previewDemo=false;setLearnDemoStorageMode(false);this.user=user;this.authError='';void this.load()}
  private openPreviewDemo():boolean{if(!__2T_LEARN_DEMO_ENABLED__||!setLearnDemoStorageMode(true))return false;this.authSubscription?.unsubscribe();this.authSubscription=undefined;this.previewDemo=true;this.user={id:'',username:'Demonstração'};this.authError='';void this.load();return true}
  private async signOut(){if(this.previewDemo){setLearnDemoStorageMode(false);this.previewDemo=false;this.user=undefined;this.data=undefined;void this.checkAuth();return}try{const supabase=await learnSupabase();await supabase.auth.signOut({scope:'local'})}catch{this.authError='Não foi possível encerrar a sessão. Tente novamente.'}finally{this.user=undefined;this.data=undefined}}
  private async load(){
    const generation=++this.generation;
    this.data=undefined;this.storageError=false;this.contentError=false;this.loading=true;
    if(this.invalid){this.loading=false;return}
    if(this.activity==='diagnostic'&&this.isDiagnosticPreviewEnabled()){this.catalog=undefined;this.loading=false;return;}
    if(this.activity==='dictation-v14'){this.catalog=undefined;this.loading=false;return;}
    if((this.activity==='pilot-c1'||this.activity==='pilot-c2')&&this.isPilotPreviewEnabled()){this.catalog=undefined;this.loading=false;return;}
    if(this.activity==='reviews'&&this.isDelayedReviewPreviewEnabled()){this.catalog=undefined;this.loading=false;return;}
    if(this.activity==='listening-v13'&&isLearnListeningV13PreviewEnabled()){this.catalog=undefined;this.loading=false;return;}
    const language=this.language as Language;
    const [progress,content]=await Promise.allSettled([snapshot(),language?loadCurriculum(language):Promise.resolve()]);
    if(generation!==this.generation||!this.isConnected)return;
    if(progress.status==='fulfilled')this.data=progress.value;else this.storageError=true;
    this.catalog=content.status==='fulfilled'?(content.value||undefined):undefined;this.contentError=content.status==='rejected';this.loading=false;
  }
  private isPilotPreviewEnabled():boolean{return this.activity==='pilot-c1'?this.language==='en'&&isLearnPilotPreviewEnabled('c1'):this.activity==='pilot-c2'?this.language==='ru'&&isLearnPilotPreviewEnabled('c2'):false;}
  private isDiagnosticPreviewEnabled():boolean{return (this.language==='en'||this.language==='ru')&&isLearnDiagnosticPreviewEnabled(this.language as Language);}
  private isDelayedReviewPreviewEnabled():boolean{return (this.language==='en'||this.language==='ru')&&isLearnDelayedReviewPreviewEnabled();}
  private isIntegrationPreviewEnabled():boolean{return (this.language==='en'||this.language==='ru')&&isLearnIntegrationPreviewEnabled();}
  private pilotId(){return this.language==='ru'?'ru-pilot-directions-01':'en-pilot-introductions-01';}
  private async refreshProgress(){const generation=this.generation;try{const data=await snapshot();if(generation===this.generation&&this.isConnected)this.data=data}catch{if(generation===this.generation&&this.isConnected)this.storageError=true}}
  render(){
    if(this.authLoading)return html`<section class="learn-message" role="status"><h1>2T Learn</h1><p>Verificando seu acesso…</p></section>`;
    if(!this.user)return html`<learn-auth .externalError=${this.authError} .canUseDemo=${__2T_LEARN_DEMO_ENABLED__} .onDemo=${()=>this.openPreviewDemo()} .onSuccess=${(user:LearnUser)=>this.authenticated(user)} .onRetry=${()=>this.checkAuth()}></learn-auth>`;
    if(this.invalid)return html`<section class="learn-message"><h1>Página do Learn não encontrada</h1><p>Escolha Inglês ou Russo para continuar.</p><a class="button" href="#/learn">Selecionar idioma</a></section>`;
    if(this.activity==='pilot-c1'||this.activity==='pilot-c2')return this.isPilotPreviewEnabled()?html`<article class="learn-page learn-page--activity learn-page--pilot"><learn-pilot-player .language=${this.language as Language} .pilotId=${this.pilotId()}></learn-pilot-player></article>`:html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>Esta aula só abre em uma prévia controlada do Learn.</p><a class="button" href=${`#/learn/${this.language==='ru'?'ru':'en'}`}>Voltar ao ${this.language==='ru'?'Russo':'Inglês'}</a></section>`;
    if(this.activity==='diagnostic')return this.isDiagnosticPreviewEnabled()?html`<article class="learn-page learn-page--activity learn-page--diagnostic"><learn-diagnostic-player .language=${this.language as Language}></learn-diagnostic-player></article>`:html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>O diagnóstico só abre em localhost com a flag de prévia específica.</p><a class="button" href=${`#/learn/${this.language==='ru'?'ru':'en'}`}>Voltar ao ${this.language==='ru'?'Russo':'Inglês'}</a></section>`;
    if(this.activity==='reviews')return this.isDelayedReviewPreviewEnabled()?html`<article class="learn-page learn-page--activity learn-page--delayed"><learn-delayed-review .language=${this.language as Language}></learn-delayed-review></article>`:html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>As revisões só abrem em localhost com a flag de prévia C4.</p><a class="button" href=${`#/learn/${this.language==='ru'?'ru':'en'}`}>Voltar ao ${this.language==='ru'?'Russo':'Inglês'}</a></section>`;
    if(this.activity==='integration')return this.isIntegrationPreviewEnabled()&&this.data?html`<article class="learn-page learn-page--activity learn-page--integration"><learn-integration-hub .language=${this.language as Language} .progress=${this.data}></learn-integration-hub></article>`:html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>O percurso integrado só abre em localhost com a flag específica C5.</p><a class="button" href=${`#/learn/${this.language==='ru'?'ru':'en'}`}>Voltar ao ${this.language==='ru'?'Russo':'Inglês'}</a></section>`;
    if(this.activity==='bridges')return html`<article class="learn-page learn-page--activity learn-page--bridge-v11"><learn-bridge-v11 .language=${this.language as Language}></learn-bridge-v11></article>`;
    if(this.activity==='reading-b1')return !__2T_PUBLIC_BUILD__&&(this.language==='en'||this.language==='ru')&&isLearnReadingV16PreviewEnabled()
      ?html`<article class="learn-page learn-page--activity learn-page--reading-v16"><learn-reading-v16 .language=${this.language as Language}></learn-reading-v16></article>`
      :html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>A leitura B1 V16 ainda aguarda revisão final e não está liberada publicamente.</p><a class="button" href="#/learn">Voltar ao Learn</a></section>`;
    if(this.activity==='audio-v19')return (this.language==='en'||this.language==='ru')&&isLearnV19AudioPreviewEnabled()
      ?html`<article class="learn-page learn-page--activity learn-page--v19-preview"><learn-v19-local-preview .language=${this.language as Language}></learn-v19-local-preview></article>`
      :html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>Os novos áudios V19 só podem ser usados em uma sessão local autorizada. Não estão publicados.</p><a class="button" href="#/learn">Voltar ao Learn</a></section>`;
    if(this.activity==='listening-v13')return (this.language==='en'||this.language==='ru')&&isLearnListeningV13PreviewEnabled()
      ?html`<article class="learn-page learn-page--activity learn-page--listening-v13"><learn-listening-v13-preview .language=${this.language as Language}></learn-listening-v13-preview></article>`
      :html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>Listening V13 está restrito ao servidor local autenticado e não está publicado.</p><a class="button" href=${`#/learn/${this.language==='ru'?'ru':'en'}`}>Voltar ao Learn</a></section>`;
    if(this.activity==='progress-v17')return !__2T_PUBLIC_BUILD__&&(this.language==='en'||this.language==='ru')&&isLearnAssessmentV17PreviewEnabled()
      ?html`<article class="learn-page learn-page--activity learn-page--v17-preview"><learn-progression-v17 .language=${this.language as Language} .progress=${this.data}></learn-progression-v17></article>`
      :html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>A avaliação V17 ainda não foi liberada publicamente. O estudo e o histórico permanecem disponíveis.</p><a class="button" href="#/learn">Voltar ao Learn</a></section>`;
    if(this.activity==='dictation-v14')return (this.language==='en'||this.language==='ru')&&isLearnDictationV14PreviewEnabled()
      ?html`<article class="learn-page learn-page--activity learn-page--dictation-v14"><learn-dictation-v14 .language=${this.language as Language}></learn-dictation-v14></article>`
      :html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>Ditados V14 exigem localhost, flag específica e sessão autenticada. Nada está publicado para estudantes.</p><a class="button" href="#/learn">Voltar ao Learn</a></section>`;
    if(this.activity==='progression'&&!isLearnProgressionPreviewEnabled())return html`<section class="learn-message" role="status"><h1>Prévia indisponível</h1><p>A progressão V12 continua restrita a localhost/loopback enquanto o mapeamento pedagógico não tiver liberação pública.</p><a class="button" href=${`#/learn/${this.language==='ru'?'ru':'en'}`}>Voltar ao ${this.language==='ru'?'Russo':'Inglês'}</a></section>`;
    if(this.activity==='dashboard'&&this.isIntegrationPreviewEnabled())return !this.data||!this.catalog?html`<article class="learn-page learn-page--activity"><p role="status" class="learn-message">${this.loading?'Carregando acompanhamento local…':'O catálogo não está disponível. Seu histórico foi preservado.'}</p></article>`:html`<article class="learn-page learn-page--activity"><nav class="learn-internal"><a href=${`#/learn/${this.language}`}>Voltar às áreas de ${this.language==='ru'?'Russo':'Inglês'}</a><a href=${`#/learn/${this.language}/integration`}>Percurso integrado</a></nav>${renderLearnFlowNav(this.language as Language,'dashboard')}<learn-integration-evidence .language=${this.language as Language} .progress=${this.data}></learn-integration-evidence><learn-advanced mode="dashboard" .language=${this.language as Language} .catalog=${this.catalog} .progress=${this.data}></learn-advanced></article>`;
    const language=this.language as Language,label=labels[language];
    return html`<article class=${`learn-page ${label?"learn-page--language":"learn-page--index"} ${this.activity?"learn-page--activity":"learn-page--hub"}`}>
      <div class="learn-account" role="group" aria-label="Conta do Learn"><span>${label?html`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 7 0 0 1 16 0"></path></svg>`:'Conectado como '}<strong>${this.user.username}</strong></span><button class="button button-ghost" type="button" @click=${()=>this.signOut()}>Sair</button></div>
      ${label?html`<header class="learn-hero learn-hero--minimal">
        <div class="learn-hero__copy">
          <div class="learn-hero__identity">
            <h1 class="learn-hero__title">${label.studyName}</h1>
          </div>
        </div>
        <a class="learn-hero__switch" href="#/learn">${this.activity?html`<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h17l-4-4 M21 17H4l4 4"></path></svg>`:nothing}Trocar idioma${this.activity?nothing:html` <span aria-hidden="true">↗</span>`}</a>
      </header>`:nothing}
      ${label&&language==='en'&&this.activity===''&&isLearnPilotPreviewEnabled('c1')?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href="#/learn/en/pilot-c1">Aula-piloto de Inglês <span aria-hidden="true">↗</span></a></nav>`:nothing}
      ${label&&language==='ru'&&this.activity===''&&isLearnPilotPreviewEnabled('c2')?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href="#/learn/ru/pilot-c2">Aula-piloto de Russo <span aria-hidden="true">↗</span></a></nav>`:nothing}
      ${label&&this.activity===''&&(language==='en'||language==='ru')&&isLearnDiagnosticPreviewEnabled(language as Language)?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href=${`#/learn/${language}/diagnostic`}>Diagnóstico inicial <span aria-hidden="true">↗</span></a></nav>`:nothing}
      ${label&&this.activity===''&&isLearnDictationV14PreviewEnabled()?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href=${`#/learn/${language}/dictation-v14`}>Ditados A2/B1 V14 <span aria-hidden="true">↗</span></a></nav>`:nothing}
        ${label&&this.activity===''&&(language==='en'||language==='ru')&&isLearnDelayedReviewPreviewEnabled()?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href=${`#/learn/${language}/reviews`}>Revisões D+2 e D+7 <span aria-hidden="true">↗</span></a></nav>`:nothing}
      ${label&&this.activity===''&&isLearnListeningV13PreviewEnabled()?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href=${`#/learn/${language}/listening-v13`}>Listening A2/B1 <span aria-hidden="true">↗</span></a></nav>`:nothing}
        ${label&&this.activity===''&&(language==='en'||language==='ru')&&isLearnProgressionPreviewEnabled()?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href=${`#/learn/${language}/progression`}>Progressão guiada A1–B1 <span aria-hidden="true">↗</span></a></nav>`:nothing}
      ${label&&this.activity===''&&this.isIntegrationPreviewEnabled()?html`<nav class="learn-c1-preview-link" aria-label="Prévia interna"><a class="button" href=${`#/learn/${language}/integration`}>Percurso integrado <span aria-hidden="true">↗</span></a></nav>`:nothing}
      ${this.loading?html`<p role="status" class="learn-message">Carregando progresso local…</p>`:nothing}
      ${this.storageError?html`<div class="learn-message" role="status"><h2>Progresso local indisponível</h2><p>O navegador não permitiu acessar os dados. Nenhum progresso foi apagado. Verifique as permissões ou feche outras abas do Learn.</p><button class="button" @click=${()=>this.load()}>Tentar novamente</button></div>`:nothing}
      ${!label?html`<section class="learn-language-section" aria-labelledby="learn-select-title">
        <div class="learn-section-intro"><div><span class="learn-section-intro__index">01 / IDIOMAS</span><h1 id="learn-select-title">Escolha o idioma</h1></div><span class="learn-section-intro__aside">02 opções disponíveis</span></div>
        <div class="learn-languages" aria-label="Selecionar idioma">
          ${(["en","ru"] as Language[]).map((l,i)=>{const name=labels[l],p=this.data?summarize(l,this.data.attempts,this.data.cards):undefined;const plan=this.data?currentPlan(this.data,l):undefined;return html`<a class="learn-language" href=${`#/learn/${l}`}>
            <span class="learn-language-code" aria-hidden="true">${String(i+1).padStart(2,"0")} / ${l.toUpperCase()}</span>
            <div class="learn-language__identity"><span class="learn-language__glyph" aria-hidden="true">${l==="en"?"A":"Я"}</span><h2>${name.name}</h2><p lang=${l}>${name.native}</p></div>
            <div class="learn-language-summary">
              <div class="learn-language-detail">${this.loading?"Carregando progresso…":!p?"Progresso indisponível":p.attempts||this.data?.cards.some(c=>c.language===l)?`${p.studied} palavras estudadas · ${p.due} revisões pendentes`:"Sem histórico de estudo"}</div>
              ${p?html`<p>${p.attempts} atividades realizadas${p.history.length?` · Última: ${new Date(Math.max(...p.history.map(a=>a.at))).toLocaleDateString("pt-BR")}`:""}</p><p>${plan?`Plano diário: ${planAttempts(this.data!,plan).length}/${plan.goal} respostas`:"Plano diário ainda não configurado"}</p>`:nothing}
            </div>
            <span class="learn-language-access">Selecionar idioma <span aria-hidden="true">↗</span></span>
          </a>`})}
        </div>
      </section>`:html`
        
        ${this.contentError?html`<div class="learn-message" role="status"><h2>Não foi possível carregar o catálogo</h2><p>Seu histórico local foi preservado.</p><button class="button" @click=${()=>this.load()}>Tentar novamente</button></div>`:nothing}
        ${this.activity?html`<nav class="learn-internal learn-internal--workspace" aria-label="Navegação do Learn"><a href=${`#/learn/${language}`}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"></path></svg>Áreas de ${label.name}</a><div class="learn-internal__links"><a href=${`#/learn/${language}/path`}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19h11a4 4 0 0 0 0-8H8a3 3 0 0 1 0-6h10 M18 2l3 3-3 3"></path></svg>Trilha</a><a href=${`#/learn/${language}/daily`}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M9 15l2 2 4-4"></path></svg>Plano diário</a><a href=${`#/learn/${language}/dashboard`}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v5l4 2"></path></svg>Histórico</a></div></nav>${this.activity==='daily'&&this.isIntegrationPreviewEnabled()?renderLearnFlowNav(language,'daily'):nothing}${this.catalog&&this.data?keyed(`${language}:${this.activity}`,html`${this.activity==='listening'?html`<learn-listening-study .language=${language} .catalog=${this.catalog} .progress=${this.data} @progress-saved=${async()=>{const generation=this.generation;try{const data=await snapshot();if(generation===this.generation&&this.isConnected)this.data=data}catch{this.storageError=true}}}></learn-listening-study>`:['reading','grammar','test','errors','targeted','daily','dashboard','backup','path','progression'].includes(this.activity)?html`<learn-advanced .language=${language} .mode=${this.activity} .userId=${this.user.id} .catalog=${this.catalog} .progress=${this.data} @progress-saved=${()=>this.refreshProgress()}></learn-advanced>`:html`<learn-activity .language=${language} .mode=${this.activity} .catalog=${this.catalog} .progress=${this.data} @progress-saved=${async()=>{const generation=this.generation;try{const data=await snapshot();if(generation===this.generation&&this.isConnected)this.data=data}catch{this.storageError=true}}}></learn-activity>`}`):nothing}`:html`<learn-home .language=${language} .catalog=${this.catalog} .progress=${this.data}></learn-home>`}

      `}
      ${!label?html`<nav class="learn-grade learn-continue-links" aria-label="Continuar estudando"><a class="button" href="#/learn/en/daily">Continuar Inglês</a><a class="button" href="#/learn/ru/daily">Continuar Russo</a></nav>`:nothing}${this.activity||!label?html`<p class="learn-privacy">${this.previewDemo?'Modo demonstração: respostas e progresso ficam somente neste navegador, separados dos dados de contas e sem sincronização.':'As metas do plano diário sincronizam com sua conta quando a conexão está disponível. Tentativas, revisões e histórico continuam neste navegador.'}</p>`:nothing}
    </article>`;
  }
}
