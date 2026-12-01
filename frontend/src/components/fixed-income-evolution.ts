import {html,nothing} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {LightElement,money} from '../ui';
import type {Projection} from '../fixed-income';
import './year-navigation';
@customElement('fixed-income-evolution')
export class FixedIncomeEvolution extends LightElement {
  @property({attribute:false}) projection?:Projection;
  @state() private page=0;
  @state() private showDetails=false;
  protected updated(changed:Map<string,unknown>){if(changed.has('projection'))this.page=0;}
  render() {
    const r=this.projection;if(!r)return nothing;
    type Point=Projection['series'][number];
    const application=r.series[0];
    const applicationYear=application?Number(application.date.slice(0,4)):undefined;
    const monthsByYear=new Map<number,Map<string,Point>>();
    for(const point of r.series.slice(1)){
      const year=Number(point.date.slice(0,4));
      const month=point.date.slice(5,7);
      let months=monthsByYear.get(year);
      if(!months){months=new Map<string,Point>();monthsByYear.set(year,months);}
      months.set(month,point);
    }
    if(applicationYear!==undefined&&!monthsByYear.has(applicationYear))monthsByYear.set(applicationYear,new Map<string,Point>());
    const years=[...monthsByYear.keys()].sort((a,b)=>a-b);
    const pages=Math.max(1,years.length),page=Math.min(this.page,pages-1),year=years[page]??0;
    const points=[
      ...(application&&applicationYear===year?[application]:[]),
      ...(monthsByYear.get(year)?.values()??[])
    ].sort((a,b)=>a.date.localeCompare(b.date));
    const monthCount=new Set(r.series.slice(1).map(point=>point.date.slice(0,7))).size;
    return html`<details class="rf-evolution results-details">
      <summary><span class="summary-title">Ver evolução ano a ano</span><span class="summary-count">${monthCount} ${monthCount===1?'mês':'meses'}</span></summary>
      <div class="rf-evolution-content">
        <header class="rf-evolution-heading"><h2>Evolução do investimento</h2><span>Ano-calendário ${year}</span></header>
        <p class="rf-note">Até 12 meses por ano-calendário; anos parciais mostram apenas os meses disponíveis.</p>
        <button type="button" class="button button-ghost rf-table-toggle" aria-expanded=${this.showDetails} @click=${()=>this.showDetails=!this.showDetails}>${this.showDetails?'Ocultar composição':'Exibir impostos, custos e saldo bruto'}</button>
        <p class="rf-table-scroll-hint">Deslize horizontalmente para consultar todas as colunas.</p>
        <div class="rf-table-wrap" role="region" aria-label=${`Evolução mensal no ano ${year}`} tabindex="0">
          <table class="rf-table">
            <thead><tr><th>Data</th>${this.showDetails?html`<th>Saldo bruto</th>`:nothing}<th>Rendimento</th>${this.showDetails?html`<th>IOF</th><th>IR hipotético</th><th>Custos</th>`:nothing}<th>Saldo líquido</th><th>Situação de resgate</th></tr></thead>
            <tbody>${points.map(p=>html`<tr><th scope="row">${p.date.split('-').reverse().join('/')}</th>${this.showDetails?html`<td>${money(p.gross)}</td>`:nothing}<td>${money(p.profit)}</td>${this.showDetails?html`<td>${money(p.iof)}</td><td>${money(p.ir)}</td><td>${money(p.costs)}</td>`:nothing}<td class="rf-table-net">${money(p.net)}</td><td>${p.status}</td></tr>`)}</tbody>
          </table>
        </div>
        ${pages>1?html`<year-navigation .year=${page+1} .years=${pages} @year-change=${(event:CustomEvent<number>)=>this.page=event.detail-1}></year-navigation>`:nothing}
      </div>
    </details>`;
  }
}
