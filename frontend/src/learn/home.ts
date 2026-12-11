import {html,nothing} from 'lit';
import {customElement,property} from 'lit/decorators.js';
import {LightElement} from '../ui';
import {studyAreas} from './area-card';
import type {Curriculum} from './content';
import type {Backup,Language} from './model';
import {summarize} from './engine';
import {currentPlan,planAttempts} from './planning';
import {isLearnProgressionPreviewEnabled,isLearnReadingV16PreviewEnabled,isLearnAssessmentV17PreviewEnabled,isLearnDictationV14PreviewEnabled} from './pilot-preview';
declare const __2T_PUBLIC_BUILD__: boolean;

const modes = ['vocabulary','flashcards','listening','dictation','writing','reading','grammar','test'] as const;
const descriptions = [
  'Palavras por tema','Revisão de palavras','Listening A1–B1','Ouvir e escrever',
  'Formar frases','Textos e perguntas','Regras e exercícios','Questões do curso',
] as const;
const tools = [
  {route:'path',name:'Trilha de estudo'},
  {route:'dashboard',name:'Acompanhamento'},
  {route:'errors',name:'Caderno de erros'},
  {route:'targeted',name:'Treino direcionado'},
  {route:'backup',name:'Backup'},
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
    const plan=this.progress?currentPlan(this.progress,lang):undefined;
    const planCount=plan&&this.progress?planAttempts(this.progress,plan).length:0;
    return html`
      <section class="learn-study" aria-labelledby="learn-study-title">
        <div class="learn-study__heading">
          <h2 id="learn-study-title">Estudar</h2>
          <a href=${'#/learn/'+lang+'/daily'}>Plano diário${plan?html` · ${planCount}/${plan.goal}`:nothing}<span aria-hidden="true">↗</span></a>
        </div>
        <div class="learn-study__grid">
          ${studyAreas.map(([heading,description],index)=>this.catalog?html`
            <a class="learn-study__tile" href=${'#/learn/'+lang+'/'+modes[index]} aria-label=${heading+': '+descriptions[index]}>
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
        <dl>
          <div><dt>Respostas</dt><dd>${stats?stats.attempts:'—'}</dd></div>
          <div><dt>Revisões pendentes</dt><dd>${stats?stats.due:'—'}</dd></div>
          <div><dt>Palavras estudadas</dt><dd>${stats?stats.studied:'—'}</dd></div>
        </dl>
      </section>

      <details class="learn-more">
        <summary>Mais ferramentas <span class="learn-more__chevron" aria-hidden="true"></span></summary>
        <nav aria-label="Ferramentas adicionais de estudo">
          ${tools.map(tool=>html`<a href=${'#/learn/'+lang+'/'+tool.route}>${tool.name}<span aria-hidden="true">↗</span></a>`)}
        </nav>
      </details>
    `;
  }
}
