import {html,nothing} from 'lit';
import {customElement,property} from 'lit/decorators.js';
import {LightElement} from '../ui';
import {studyAreas} from './area-card';
import type {Curriculum} from './content';
import type {Backup,Language} from './model';
import {localDay,summarize} from './engine';
import {currentPlan,planAttempts} from './planning';
import {isLearnProgressionPreviewEnabled,isLearnReadingV16PreviewEnabled,isLearnAssessmentV17PreviewEnabled,isLearnDictationV14PreviewEnabled} from './pilot-preview';
declare const __2T_PUBLIC_BUILD__: boolean;

const modes = ['vocabulary','flashcards','listening','dictation','writing','reading','grammar','test'] as const;
// Line drawings in studyAreas order. The link already names each activity.
const illustrations = [
  'M3 5h18v22H3z M8 21l4-11 4 11 M10 17h4 M25 9h4v18h-4',
  'M3 10h22v17H3z M7 6h22v17 M9 16h10 M9 21h6',
  'M3 14v4 M8 9v14 M13 4v24 M18 11v10 M23 7v18 M28 13v6',
  'M11 7a5 5 0 0 1 10 0v9a5 5 0 0 1-10 0z M6 15a10 10 0 0 0 20 0 M16 25v5 M12 30h8',
  'M4 25l2-7L22 2l6 6-16 16-8 1z M18 6l6 6 M6 18l6 6 M16 28h13',
  'M16 9Q10 5 2 6v19q8-1 14 3 6-4 14-3V6q-8-1-14 3v19 M6 12l6 1 M20 13l6-1',
  'M10 4H5v24h5 M22 4h5v24h-5 M11 12h10 M16 12v9 M13 21h6',
  'M10 6H5v23h22V6h-5 M11 3h10v6H11z M10 18l4 4 8-9',
] as const;
const descriptions = [
  'Palavras por tema','Revisão de palavras','Listening A1–B1','Ouvir e escrever',
  'Formar frases','Textos e perguntas','Regras e exercícios','Questões do curso',
] as const;
const tools = [
  {route:'path',name:'Minha trilha',icon:'M5 6h11a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h12 M17 15l3 3-3 3 M5 4a2 2 0 1 0 0 4 2 2 0 1 0 0-4'},
  {route:'dashboard',name:'Meu progresso',icon:'M4 20h16 M6 16v-4 M12 16V8 M18 16V4'},
  {route:'errors',name:'Revisar erros',icon:'M4 10a8 8 0 1 1 1 7 M4 5v5h5 M10 10l5 5 M15 10l-5 5'},
  {route:'targeted',name:'Prática focada',icon:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 12h.1'},
] as const;

/**
 * V21 — a quiet study hub: eight direct study actions, one daily-plan shortcut,
 * compact progress and secondary tools kept out of the first view.
 * Existing routes and learning records remain unchanged.
 */
@customElement('learn-home')
export class LearnHome extends LightElement {
  @property() language:Language='en';
  @property({attribute:false}) catalog?:Curriculum;
  @property({attribute:false}) progress?:Backup;

  render(){
    const lang=this.language;
    const stats=this.progress?summarize(lang,this.progress.attempts,this.progress.cards):undefined;
    const days=new Set(stats?.history.map(attempt=>localDay(attempt.at)));
    const week=Array.from({length:7},(_,i)=>{
      const date=new Date();
      date.setDate(date.getDate()-6+i);
      return {date,active:days.has(localDay(+date))};
    });
    const plan=this.progress?currentPlan(this.progress,lang):undefined;
    const planCount=plan&&this.progress?planAttempts(this.progress,plan).length:0;
    return html`
      <section class="learn-study" aria-labelledby="learn-study-title">
        <div class="learn-study__heading">
          <h2 id="learn-study-title">Estudar</h2>
          <a href=${'#/learn/'+lang+'/daily'}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M9 15l2 2 4-4"></path></svg>Plano diário${plan?html` · ${planCount}/${plan.goal}`:nothing}</a>
        </div>
        <div class="learn-study__grid">
          ${studyAreas.map(([heading,description],index)=>this.catalog?html`
            <a class="learn-study__tile" href=${'#/learn/'+lang+'/'+modes[index]} aria-label=${heading+': '+descriptions[index]}>
              <svg class="learn-study__art" aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d=${illustrations[index]}></path></svg>
              <span class="learn-study__copy"><strong>${heading}</strong><span>${descriptions[index]}</span></span>
              <span class="learn-study__arrow" aria-hidden="true">↗</span>
            </a>`:html`<learn-area-card .heading=${heading} .description=${description}></learn-area-card>`)}
        </div>
      </section>

      ${isLearnProgressionPreviewEnabled()||(!__2T_PUBLIC_BUILD__&&(isLearnReadingV16PreviewEnabled()||isLearnAssessmentV17PreviewEnabled()))||isLearnDictationV14PreviewEnabled()?html`
        <nav class="learn-preview-tools" aria-label="Prévia interna">
          ${isLearnProgressionPreviewEnabled()?html`<a href=${'#/learn/'+lang+'/progression'}>Progressão guiada A1–B1</a>`:nothing}
          ${!__2T_PUBLIC_BUILD__&&isLearnReadingV16PreviewEnabled()?html`<a href=${'#/learn/'+lang+'/reading-b1'}>Leitura B1 V16 · prévia</a>`:nothing}
          ${!__2T_PUBLIC_BUILD__&&isLearnAssessmentV17PreviewEnabled()?html`<a href=${'#/learn/'+lang+'/progress-v17'}>Progressão V17 · revisão</a>`:nothing}
          ${isLearnDictationV14PreviewEnabled()?html`<a href=${'#/learn/'+lang+'/dictation-v14'}>Ditados A2/B1 V14 · prévia local</a>`:nothing}
        </nav>`:nothing}

      <section class="learn-summary" aria-label="Resumo do estudo">
        <div class="learn-week">
          <div>
            <h2>Seu ritmo</h2>
            <p>${!stats?'Carregando…':!stats.attempts?'Escolha uma atividade acima para começar.':'Últimos 7 dias'}</p>
          </div>
          ${stats?html`<ol aria-label="Últimos 7 dias">
            ${week.map(({date,active},i)=>html`<li class=${active?'studied':''} aria-current=${i===6?'date':nothing}
              aria-label=${date.toLocaleDateString('pt-BR')+(active?' com estudo':' sem registro')}>
              <span>${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][date.getDay()]}</span>
              <b>${active?'✓':date.getDate()}</b>
            </li>`)}
          </ol>`:nothing}
        </div>
        ${stats&&(stats.attempts||stats.due)?html`<dl>
          <div><dt>Respostas</dt><dd>${stats.attempts}</dd></div>
          <div><dt>Revisões pendentes</dt><dd>${stats.due}</dd></div>
          <div><dt>Palavras estudadas</dt><dd>${stats.studied}</dd></div>
        </dl>`:nothing}
      </section>
      <nav class="learn-shortcuts" aria-label="Ferramentas adicionais de estudo">
        ${tools.map(tool=>html`<a href=${'#/learn/'+lang+'/'+tool.route}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d=${tool.icon}></path></svg>${tool.name}<span aria-hidden="true">↗</span></a>`)}
      </nav>
    `;
  }
}
