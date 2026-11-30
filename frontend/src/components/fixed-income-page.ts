import {html,nothing} from 'lit';
import {customElement,state} from 'lit/decorators.js';
import {LightElement,money,decimal} from '../ui';
import {project,productNames,firstRedemption,type Projection} from '../fixed-income';
import {newInvestment,readInvestment,type InvestmentDraft} from '../fixed-income-form';
import './fixed-income-fields';
import './fixed-income-chart';
import './fixed-income-evolution';
import './fixed-income-comparison';
import './fixed-income-tools';
import type {Investment} from '../fixed-income';

export const fixedPercent=(n:number|null)=>n===null?'Não definida':`${decimal(n*100)}%`;
export const fixedDate=(s:string)=>s.split('-').reverse().join('/');

@customElement('fixed-income-page')
export class FixedIncomePage extends LightElement {
  @state() private draft=newInvestment();
  @state() private redemption='';
  @state() private touched=false;
  @state() private comparisonOpen=false;

  connectedCallback(){super.connectedCallback();this.classList.add('workspace-v2','fixed-workspace')}

  private result():{projection?:Projection;error?:string} {
    if(!this.touched)return {};
    try {return {projection:project(readInvestment(this.draft),this.redemption||this.draft.maturity)}}
    catch(e){return {error:(e as Error).message}}
  }

  private updateDraft(event:CustomEvent<InvestmentDraft>) {
    this.draft=event.detail;
    this.touched=true;
    if(event.detail.product==='ipca')this.redemption='';
  }

  private reset() {
    this.draft=newInvestment();
    this.redemption='';
    this.touched=false;
  }

  private focusResult() {
    this.touched=true;
    this.updateComplete.then(()=>this.querySelector<HTMLElement>(this.result().projection?'[slot="summary"]':'[slot="empty"]')?.scrollIntoView({behavior:'smooth',block:'nearest'}));
  }

  private openScenario(event:CustomEvent<Investment>) {
    const input=event.detail;
    this.draft=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,typeof value==='number'?String(value).replace('.',','):value])) as unknown as InvestmentDraft;
    this.redemption='';
    this.touched=true;
  }

  render() {
    const {projection:r,error}=this.result(),p=r?.final;
    return html`<article class="rf-page rf-minimal rf-layout-complete">
      <header class="ws-page-heading rf-page-heading">
        <div><p class="ws-context">Simulação de investimentos</p><h1>Renda Fixa</h1></div>
        <p class="rf-page-description">Projeções com as taxas e os prazos que você informar.</p>
      </header>

      <panel-workspace fixed-layout class="rf-results" area="fixed-income-simulator" .panels=${[
        {id:'form',title:'Dados do investimento',required:true,essential:true,size:'medium',resizable:false,role:'form'},
        {id:'empty',title:'Resultado',required:true,available:!r,size:'medium',resizable:false},
        {id:'summary',title:'Resultado líquido',essential:true,available:!!r,size:'medium'},
        {id:'chart',title:'Evolução do investimento',essential:true,available:!!r,size:'large',role:'chart'},
        {id:'taxes',title:'Impostos e custos',available:!!r,size:'large'},
        {id:'table',title:'Evolução mensal',available:!!r,size:'large'},
        {id:'tools',title:'Ferramentas',size:'large'},
        {id:'comparison',title:'Comparar investimentos',size:'large'}
      ]}>
        <section slot="form" class="workspace-panel rf-card rf-simulation" aria-labelledby="rf-simulation">
          <header class="rf-section-header"><div><span class="rf-eyebrow">SIMULAR</span><h2 id="rf-simulation">Dados do investimento</h2></div></header>
          <fixed-income-fields .compact=${true} .draft=${this.draft} @draft-change=${(event:CustomEvent<InvestmentDraft>)=>this.updateDraft(event)}></fixed-income-fields>
          ${this.draft.product!=='ipca'?html`<details class="rf-cost-inputs"><summary>Consultar antes do vencimento</summary><label class="rf-field rf-date-field"><span>Data pretendida de resgate</span><input type="date" .value=${this.redemption} @input=${(event:Event)=>{this.redemption=(event.target as HTMLInputElement).value;this.touched=true}} /><small>Em branco: projeção até o vencimento, sujeita à liquidez contratada.</small></label></details>`:nothing}
          <div class="rf-simulation-actions"><button type="button" class="button button-ghost rf-reset" @click=${()=>this.reset()}>Limpar</button><button type="button" class="button rf-primary-action" @click=${()=>this.focusResult()}>Ver resultado <span aria-hidden="true">↗</span></button></div>
        </section>

        <section slot="empty" class="workspace-panel rf-card rf-result-panel rf-result-empty" aria-labelledby="rf-results-title" aria-live="polite">
          <header class="rf-section-header"><div><span class="rf-eyebrow">RESULTADO</span><h2 id="rf-results-title">Resultado líquido</h2></div></header>
          <div class="rf-empty-state"><div class="rf-balance-result"><span>Patrimônio líquido projetado</span><strong aria-hidden="true">—</strong></div>${error?html`<p class="rf-alert" role="status">${error}</p>`:html`<p class="rf-empty">Preencha valor, taxa e prazo para ver a estimativa.</p>`}</div>
        </section>

        <section slot="summary" class="workspace-panel rf-card rf-result-panel" aria-labelledby="rf-results-title" aria-live="polite">
          <header class="rf-section-header"><div><span class="rf-eyebrow">RESULTADO</span><h2 id="rf-results-title">Resultado líquido</h2></div></header>
          ${r&&p?html`<p class="rf-result-meta">${productNames[r.input.product]} · ${p.days} dias · ${fixedDate(p.date)}${r.maturedBefore?' · Vence antes da data consultada; sem reinvestimento.':''}</p>
            <div class="rf-balance-result"><span>Patrimônio líquido projetado</span><strong data-testid="rf-net">${money(p.net)}</strong></div>
            <dl class="rf-metrics"><div><dt>Rendimento líquido</dt><dd>${money(p.netProfit)}</dd></div><div><dt>Rentabilidade líquida</dt><dd>${fixedPercent(p.netReturn)}</dd></div><div><dt>Líquida anualizada</dt><dd>${fixedPercent(p.annualized)}</dd></div></dl>
            <p class="rf-rescue" data-testid="rf-redemption">${p.status}${!p.redeemable&&r.input.product!=='ipca'?` · Primeira data possível: ${fixedDate(r.input.liquidity==='maturity'?r.input.maturity:firstRedemption(r.input))}`:''}</p>
            ${r.input.product==='ipca'?html`<dl class="rf-real-metrics"><div><dt>Poder de compra na data inicial</dt><dd>${money(p.purchasingPower)}</dd></div><div><dt>Rentabilidade real líquida</dt><dd>${fixedPercent(p.realReturn)}</dd></div></dl>`:nothing}
          `:html`<div class="rf-empty-state"><div class="rf-balance-result"><span>Patrimônio líquido projetado</span><strong aria-hidden="true">—</strong></div>${error?html`<p class="rf-alert" role="status">${error}</p>`:html`<p class="rf-empty">Preencha valor, taxa e prazo para ver a estimativa.</p>`}</div>`}
        </section>

        <section slot="chart" class="workspace-panel rf-card rf-chart-panel" aria-label="Evolução do investimento">
      ${r?html`
        <fixed-income-chart label="Evolução do investimento" .series=${[{name:'Capital inicial',points:r.series.map(point=>({date:point.date,value:r.input.amount}))},{name:'Patrimônio bruto',points:r.series.map(point=>({date:point.date,value:point.gross}))},{name:'Patrimônio líquido estimado',points:r.series.map(point=>({date:point.date,value:point.net}))}]}></fixed-income-chart>
        <p class="rf-chart-caption">Valores intermediários são estimativas de resgate. IPCA+ usa curva projetada, não preço de venda.</p>
      `:nothing}
        </section>

        <section slot="taxes" class="workspace-panel rf-card rf-projection-details" aria-labelledby="rf-details-title">
          ${r&&p?html`<header class="rf-subsection-header"><div><span class="rf-eyebrow">DETALHES</span><h2 id="rf-details-title">Impostos e custos</h2></div></header><div class="rf-disclosure-list"><details class="rf-breakdown"><summary>Impostos e custos</summary><dl><div><dt>Valor aplicado</dt><dd>${money(r.input.amount)}</dd></div><div><dt>Valor bruto projetado</dt><dd>${money(p.gross)}</dd></div><div><dt>Rendimento bruto</dt><dd>${money(p.profit)}</dd></div><div><dt>IOF estimado</dt><dd>${money(p.iof)}</dd></div><div><dt>IR estimado (${fixedPercent(p.irRate)})</dt><dd>${money(p.ir)}</dd></div><div><dt>Custódia B3 acumulada</dt><dd>${money(p.custody)}</dd></div><div><dt>Taxa da instituição acumulada</dt><dd>${money(p.fee)}</dd></div><div><dt>Custos totais</dt><dd>${money(p.costs)}</dd></div></dl></details></div>`:nothing}
        </section>

        <section slot="table" class="workspace-panel rf-card rf-evolution-panel" aria-label="Evolução mensal">
          ${r?html`<fixed-income-evolution .projection=${r}></fixed-income-evolution>`:nothing}
        </section>

        <section slot="tools" class="workspace-panel rf-card rf-extra-tools" aria-labelledby="rf-tools-title">
          <header class="rf-subsection-header"><div><span class="rf-eyebrow">MAIS OPÇÕES</span><h2 id="rf-tools-title">Ferramentas</h2></div></header>
          <div class="rf-disclosure-list rf-utility-list"><div class="rf-refined rf-utility-tools"><details class="rf-tool-drawer"><summary><span><strong>Cenários salvos e taxa equivalente</strong><small>Reutilize simulações ou descubra uma taxa CDI equivalente.</small></span><span aria-hidden="true" class="rf-chevron">⌄</span></summary><fixed-income-tools .draft=${this.draft} @open-scenario=${(event:CustomEvent<Investment>)=>this.openScenario(event)}></fixed-income-tools></details></div></div>
        </section>

        <section slot="comparison" class="workspace-panel rf-card rf-utility-comparison">
          <div class="rf-disclosure-list rf-utility-list"><div class="rf-refined rf-utility-comparison"><details class="rf-comparison-section" @toggle=${(event:Event)=>this.comparisonOpen=(event.currentTarget as HTMLDetailsElement).open}><summary><span><strong>Comparar investimentos</strong><small>Compare de dois a quatro investimentos com o mesmo capital e horizonte.</small></span><span aria-hidden="true" class="rf-chevron">⌄</span></summary>${this.comparisonOpen?html`<fixed-income-comparison></fixed-income-comparison>`:nothing}</details></div></div>
        </section>
      </panel-workspace>

      <details class="rf-assumptions" aria-label="Premissas da simulação"><summary><span><strong>Regras, condições e fontes</strong><small>Informações técnicas e limitações da simulação</small></span><span class="rf-chevron" aria-hidden="true">⌄</span></summary><div class="rf-assumptions-content"><h2>O que considerar</h2><p>${this.draft.product==='ipca'?'Tesouro IPCA+ sem juros semestrais: projeção de carregamento até o vencimento. A venda antecipada depende do preço de mercado e não é calculada nesta V1.':this.draft.product==='selic'?'Tesouro Selic: projeção simplificada pela composição dos fatores Selic e adicional, não pelo preço de negociação da LFT. Venda antecipada pode divergir da curva.':'CDI: taxa diária equivalente em base 252, com dias úteis aproximados por dias corridos × 252/365. Sem calendário de feriados. LCI e LCA: apenas CDI ou prefixadas, sem indexação a preços.'}</p>
        <p>${['selic','ipca'].includes(this.draft.product)?'Tesouro Direto não tem cobertura do FGC. Custódia e taxa da instituição são estimadas dia a dia em base 365 sobre o saldo bruto projetado; não reduzem a base do IR. Sem preços de mercado ou calendário de liquidação. No Selic, a isenção de R$ 10 mil considera o estoque informado do CPF.':'CDB, LCI e LCA podem ter cobertura do FGC: até R$ 250 mil por CPF e instituição ou conglomerado, com teto global de R$ 1 milhão em quatro anos, conforme as regras aplicáveis ao emissor. Não é cobertura ilimitada.'}</p>
        <p>Projeções, sem garantia de retorno ou recomendação. Regras verificadas em 31/10/2026, mantidas constantes; mudanças legais futuras não são antecipadas.</p>
        <details class="rf-sources"><summary>Fontes das regras</summary><ul><li><a href="https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=67494" target="_blank" rel="noopener noreferrer">Receita Federal · IR e isenções</a></li><li><a href="https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm" target="_blank" rel="noopener noreferrer">Decreto 6.306 · IOF</a></li><li><a href="https://www.bcb.gov.br/estabilidadefinanceira/exibenormativo?numero=5215&tipo=Resolu%C3%A7%C3%A3o+CMN" target="_blank" rel="noopener noreferrer">CMN 5.215 · Prazos de LCI/LCA</a></li><li><a href="https://www.tesourodireto.com.br/sobre-o-tesouro/regras-e-regulamento" target="_blank" rel="noopener noreferrer">Tesouro Direto · Custos e tributação</a></li><li><a href="https://www.fgc.org.br/" target="_blank" rel="noopener noreferrer">FGC · Coberturas e limites</a></li></ul></details></div></details>
    </article>`;
  }
}
