import {html,nothing} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {LightElement,money} from '../ui';
import type {Projection} from '../fixed-income';
@customElement('fixed-income-evolution')
export class FixedIncomeEvolution extends LightElement {
  @property({attribute:false}) projection?:Projection;
  @state() private page=0;
  @state() private showDetails=false;
  protected updated(changed:Map<string,unknown>){if(changed.has('projection'))this.page=0;}
  render() {
    const r=this.projection;if(!r)return nothing;
    const pages=Math.ceil(r.series.length/24),page=Math.min(this.page,pages-1),points=r.series.slice(page*24,(page+1)*24);
    return html`<details class="rf-evolution"><summary>Evolução do investimento</summary><p class="rf-note">Projeção mensal. A composição detalhada inclui saldo bruto, IOF, IR e custos. Saldos durante a carência não estão disponíveis para resgate. IPCA+: valores pela curva, sem preço de venda.</p><button type="button" class="button button-ghost rf-table-toggle" aria-expanded=${this.showDetails} @click=${()=>this.showDetails=!this.showDetails}>${this.showDetails?'Ocultar composição':'Exibir impostos, custos e saldo bruto'}</button>${this.showDetails?html`<p class="rf-table-scroll-hint">Deslize horizontalmente para consultar todas as colunas.</p>`:nothing}<div class="rf-table-wrap" role="region" aria-label="Evolução do investimento" tabindex="0"><table class="rf-table"><thead><tr><th>Data</th>${this.showDetails?html`<th>Saldo bruto</th>`:nothing}<th>Rendimento</th>${this.showDetails?html`<th>IOF</th><th>IR hipotético</th><th>Custos</th>`:nothing}<th>Saldo líquido</th><th>Situação de resgate</th></tr></thead><tbody>${points.map(p=>html`<tr><th scope="row">${p.date.split('-').reverse().join('/')}</th>${this.showDetails?html`<td>${money(p.gross)}</td>`:nothing}<td>${money(p.profit)}</td>${this.showDetails?html`<td>${money(p.iof)}</td><td>${money(p.ir)}</td><td>${money(p.costs)}</td>`:nothing}<td class="rf-table-net">${money(p.net)}</td><td>${p.status}</td></tr>`)}</tbody></table></div>${pages>1?html`<div class="rf-pagination"><button class="button button-ghost" ?disabled=${page===0} @click=${()=>this.page=page-1}>Anterior</button><span>Página ${page+1} de ${pages}</span><button class="button button-ghost" ?disabled=${page===pages-1} @click=${()=>this.page=page+1}>Próxima</button></div>`:nothing}</details>`;
  }
}
