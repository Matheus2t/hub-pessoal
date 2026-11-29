import {html,nothing,svg} from 'lit';
import {customElement,state} from 'lit/decorators.js';
import {LightElement} from '../ui';
import {stocks} from '../market-catalog';
import {manifest,loadFinancial,eligibleAnnualSymbols,fields,formatFinancial,type FinancialData} from '../financial-data';

@customElement('financial-comparison')
export class FinancialComparison extends LightElement {
 @state() private selected=['PETR4','VALE3'];
 @state() private eligibleStocks:typeof stocks=[];
 @state() private data:FinancialData[]=[];
 @state() private error='';
 @state() private loading=false;
 @state() private period='';
 @state() private historyMetric='profit';
 @state() private normalized=false;
 @state() private activeHistoryPoint=-1;
 @state() private chartWidth=760;
 private controller?:AbortController;
 private chartObserver?:ResizeObserver;
 private chartTarget?:Element;
 private initialized=false;
 connectedCallback(){super.connectedCallback();void this.load();}
 disconnectedCallback(){this.controller?.abort();this.chartObserver?.disconnect();this.chartTarget=undefined;super.disconnectedCallback();}
 protected updated(){
  const target=this.renderRoot.querySelector('.cvm-chart-canvas');
  if(target===this.chartTarget)return;
  this.chartObserver?.disconnect();this.chartObserver=undefined;this.chartTarget=target||undefined;
  if(target&&typeof ResizeObserver!=='undefined'){
   this.chartObserver=new ResizeObserver(entries=>{const next=Math.max(220,Math.floor(entries[0]?.contentRect.width||220));if(next!==this.chartWidth)this.chartWidth=next;});
   this.chartObserver.observe(target);
  }
 }
 private async load(){
  this.controller?.abort();
  const controller=this.controller=new AbortController();
  this.loading=true;this.error='';
  try{
   const m=await manifest(controller.signal);
   const available=new Set(eligibleAnnualSymbols(m));
   const seenIssuers=new Set<string>();
   this.eligibleStocks=stocks.filter(stock=>{
    if(!available.has(stock.symbol))return false;
    const cnpj=m.companies[stock.symbol]?.cnpj;
    if(!cnpj||seenIssuers.has(cnpj))return false;
    seenIssuers.add(cnpj);
    return true;
   });
   const symbols=new Set(this.eligibleStocks.map(stock=>stock.symbol));
   if(!this.initialized){
    const initial=this.selected.filter(symbol=>symbols.has(symbol));
    for(const stock of this.eligibleStocks)if(initial.length<2&&!initial.includes(stock.symbol))initial.push(stock.symbol);
    this.selected=[...initial.slice(0,2),...Array(Math.max(0,2-initial.length)).fill('')];
    this.initialized=true;
   }else this.selected=this.selected.map(symbol=>symbols.has(symbol)?symbol:'');
   const result=await Promise.all(this.selected.filter(Boolean).map(s=>loadFinancial(m,s,controller.signal)));
   if(controller.signal.aborted)return;
   const unique=new Map<string,FinancialData>();
   for(const data of result)if(data)unique.set(data.issuer.cnpj,data);
   this.data=[...unique.values()];
   if(result.some(data=>!data))this.error='Os dados CVM selecionados deixaram de estar disponíveis. Escolha outra empresa.';
   if(this.eligibleStocks.length<2)this.error='Não há emissores com cobertura anual suficiente para comparar.';
   this.period='';
  }catch(e){
   if((e as Error).name!=='AbortError')this.error=(e as Error).message;
  }finally{
   if(!controller.signal.aborted)this.loading=false;
  }
 }
 render(){
 const common=this.data[0]?.periods.filter(p=>p.kind==='annual'&&this.data.every(d=>d.periods.some(other=>other.kind==='annual'&&other.end===p.end))).map(p=>p.end)||[];
 const date=this.period||common.at(-1);const periods=this.data.map(d=>d.periods.find(p=>p.kind==='annual'&&p.end===date));
 const mainIndicators=['profit','profit_growth','roe','equity'];
 const extraIndicators=['revenue','revenue_growth','net_margin','loans_equity'];
 const sectors=this.data.map(d=>stocks.find(stock=>stock.symbol===d.issuer.symbol)?.sector).filter(Boolean);
 const scopes=periods.map(p=>p?.document.scope).filter(Boolean);
 const contextNotes=[new Set(sectors).size>1?'Setores diferentes.': '',new Set(scopes).size>1?'Escopos contábeis diferentes.':''].filter(Boolean);
 return html`<div class="cvm-comparison">
  <header class="cvm-hero">
   <div>
    <p class="cvm-eyebrow">FUNDAMENTOS / CVM</p>
    <h1>Comparar fundamentos</h1>
    <p class="cvm-lead">Duas empresas, lado a lado. Indicadores anuais da CVM.</p>
   </div>
   <a class="market-back cvm-return" href="#/acoes">← Voltar à lista de ações</a>
  </header>
  <div class="cvm-workspace">
  <section class="cvm-panel cvm-selection" aria-labelledby="cvm-selection-title">
   <div class="cvm-panel-heading">
    <div><p class="cvm-kicker">EMPRESAS</p><h2 id="cvm-selection-title">Escolha o par</h2></div>
   </div>
   <p class="cvm-support">Empresas com dados anuais comparáveis da CVM.</p>
   <div class="financial-controls cvm-company-grid">
    ${this.selected.map((s,i)=>html`<div class="cvm-company-field"><label for=${`cvm-company-${i}`}>Empresa ${i===0?'A':'B'}</label>
     <select id=${`cvm-company-${i}`} .value=${s} @change=${(e:Event)=>{this.selected=this.selected.map((v,j)=>i===j?(e.target as HTMLSelectElement).value:v);void this.load();}}>
      ${!s?html`<option value="">Selecione uma empresa</option>`:nothing}
      ${this.eligibleStocks.filter(stock=>stock.symbol===s||!this.selected.includes(stock.symbol)).map(stock=>html`<option value=${stock.symbol} .selected=${s===stock.symbol}>${stock.symbol} · ${stock.name}</option>`)}
     </select>
    </div>`)}
   </div>
   ${common.length?html`<label class="cvm-period cvm-period-filter" for="cvm-common-period">Exercício comum
    <select id="cvm-common-period" .value=${date||''} @change=${(e:Event)=>{this.period=(e.target as HTMLSelectElement).value;}}>
     ${common.map(d=>html`<option value=${d} .selected=${d===date}>${d.split('-')[0]}</option>`)}
    </select>
   </label>`:nothing}
  </section>
  <div class="cvm-result-column">
  ${this.loading?html`<p class="cvm-status" role="status">Carregando comparação…</p>`:nothing}
  ${this.error?html`<p class="cvm-status cvm-error" role="alert">${this.error}</p>`:nothing}
  ${!this.loading&&this.data.length>=2&&common.length?html`
   <section class="cvm-panel cvm-indicators" aria-labelledby="cvm-indicators-title">
    <div class="cvm-panel-heading cvm-panel-heading-responsive">
     <div><p class="cvm-kicker">${date?.slice(0,4)} · CVM</p><h2 id="cvm-indicators-title">Principais indicadores</h2></div>
    </div>
    ${contextNotes.length?html`<p class="market-note cvm-context">${contextNotes.join(' ')} Compare com cautela.</p>`:nothing}
    <div class="financial-table-scroll cvm-table-scroll cvm-main-table-wrap" tabindex="0" role="region" aria-label="Indicadores financeiros das duas empresas">
     <table class="cvm-table cvm-main-table">
      <thead><tr><th scope="col">Indicador</th>
       ${this.data.map((d,i)=>html`<th scope="col"><span class="cvm-company-side">Empresa ${i===0?'A':'B'}</span><span class="cvm-ticker">${d.issuer.symbol}</span><span class="cvm-company-name">${d.issuer.name}</span></th>`)}
      </tr></thead>
      <tbody>${mainIndicators.map(k=>html`<tr><th scope="row"><span title=${fields[k][2]}>${fields[k][0]}</span></th>${periods.map(p=>html`<td>${formatFinancial(p?.values[k],fields[k][1])}</td>`)}</tr>`)}</tbody>
     </table>
    </div>
    <details class="cvm-secondary-details cvm-extra-indicators">
     <summary>Ver outros indicadores</summary>
     <div class="financial-table-scroll cvm-table-scroll" tabindex="0" role="region" aria-label="Outros indicadores financeiros">
      <table class="cvm-table"><thead><tr><th scope="col">Indicador</th>${this.data.map((d,i)=>html`<th scope="col"><span class="cvm-ticker">${d.issuer.symbol}</span><span class="cvm-company-name">${d.issuer.name}</span><span class="cvm-period-caption">${periods[i]?.end?.split("-").reverse().join("/") || "Não disponível"}</span></th>`)}</tr></thead>
       <tbody>${extraIndicators.map(k=>html`<tr><th scope="row"><span title=${fields[k][2]}>${fields[k][0]}</span></th>${periods.map(p=>html`<td>${formatFinancial(p?.values[k],fields[k][1])}</td>`)}</tr>`)}</tbody>
      </table>
     </div>
    </details>
    <details class="cvm-secondary-details cvm-reading-notes">
     <summary>Como interpretar</summary>
     <p>Escopos consolidados e individuais podem não ser equivalentes. ROE usa o lucro anual e o patrimônio médio; crescimento depende de base comparativa positiva. Dados contábeis não representam retorno da ação nem recomendação de investimento.</p>
    </details>
   </section>
  `:!this.loading?html`<div class="cvm-empty" role="status">Selecione duas empresas com pelo menos um exercício comum. Dados ausentes não representam zero.</div>`:nothing}
  </div>
  </div>
  <div class="cvm-supporting-grid">
   <details class="cvm-secondary-details cvm-history-details"><summary>Ver evolução histórica</summary>${this.history()}</details>
   <details class="cvm-secondary-details cvm-source-details">
    <summary>Ver fontes da CVM</summary>
    <section class="cvm-documents" aria-label="Documentos de referência"><ul>
     ${this.data.map((d,i)=>html`<li><strong>${d.issuer.symbol}</strong><span>Recebido em ${periods[i]?.document.received}</span><a href=${periods[i]?.document.url||'#'} target="_blank" rel="noopener noreferrer">Documento oficial</a></li>`)}
    </ul></section>
   </details>
  </div>
 </div>`;
 }
 private history(){
  const dates=[...new Set(this.data.flatMap(d=>d.periods.filter(p=>p.kind==='annual').map(p=>p.end)))].sort();
  const values=this.data.map(d=>dates.map(date=>{const p=d.periods.find(p=>p.kind==='annual'&&p.end===date);const peers=this.data.map(other=>other.periods.find(p=>p.kind==='annual'&&p.end===date));return p&&peers.every(other=>other&&other.start===p.start&&other.document.scope===p.document.scope)?p.values[this.historyMetric]??null:null}));
  const base=dates.findIndex((_,i)=>values.every(v=>v[i]!=null&&v[i]!>0));
  const series=values.map(v=>v.map((n,i)=>this.normalized?(base>=0&&i>=base&&n!=null?n/v[base]!*100:null):n));
  const nums=series.flat().filter((v):v is number=>v!=null),hasValues=nums.length>0,rawMin=hasValues?Math.min(...nums):0,rawMax=hasValues?Math.max(...nums):1,span=Math.max(rawMax-rawMin,Math.abs(rawMin)*.06,Math.abs(rawMax)*.06,1);
  const min=this.normalized?rawMin-span*.08:Math.min(0,rawMin-span*.03),max=this.normalized?rawMax+span*.08:Math.max(0,rawMax+span*.03);
  const width=this.chartWidth,height=width<500?270:330,left=Math.min(76,Math.max(54,width*.13)),right=width-16,top=22,bottom=height-42;
  const x=(i:number)=>left+i*(right-left)/Math.max(1,dates.length-1),y=(v:number)=>bottom-(v-min)/(max-min)*(bottom-top);
  const tickCount=width<420?3:width<700?4:6;
  const xTicks=[...new Set(Array.from({length:Math.min(dates.length,tickCount)},(_,i)=>Math.round(i*(dates.length-1)/Math.max(1,Math.min(dates.length,tickCount)-1))))];
  const activeIndex=Math.min(this.activeHistoryPoint<0?dates.length-1:this.activeHistoryPoint,dates.length-1);
  const axisValue=(v:number)=>this.normalized?v.toLocaleString('pt-BR',{maximumFractionDigits:0}):formatFinancial(v,fields[this.historyMetric][1]);
  const displayValue=(v:number|null)=>v==null?'Não disponível':this.normalized?v.toLocaleString('pt-BR',{maximumFractionDigits:2}):formatFinancial(v,fields[this.historyMetric][1]);
  const chartCompanyNames=this.data.map(d=>stocks.find(stock=>stock.symbol===d.issuer.symbol)?.name??d.issuer.name);
  const marker=(j:number,cx:number,cy:number,pointIndex:number,active:boolean)=>{
   const size=active?5:3.5,cls=`cvm-chart-point cvm-series-${j+1}${active?' is-active':''}`;
   if(j===1)return svg`<rect class=${cls} x=${cx-size} y=${cy-size} width=${size*2} height=${size*2} tabindex="0" aria-label=${`${this.data[j].issuer.symbol}, ${dates[pointIndex]}, ${displayValue(series[j][pointIndex])}`} @focus=${()=>this.activeHistoryPoint=pointIndex} @pointerenter=${()=>this.activeHistoryPoint=pointIndex}><title>${this.data[j].issuer.symbol} · ${dates[pointIndex]} · ${displayValue(series[j][pointIndex])}</title></rect>`;
   if(j===2)return svg`<path class=${cls} d=${`M${cx},${cy-size-1} L${cx+size+1},${cy} L${cx},${cy+size+1} L${cx-size-1},${cy} Z`} tabindex="0" aria-label=${`${this.data[j].issuer.symbol}, ${dates[pointIndex]}, ${displayValue(series[j][pointIndex])}`} @focus=${()=>this.activeHistoryPoint=pointIndex} @pointerenter=${()=>this.activeHistoryPoint=pointIndex}><title>${this.data[j].issuer.symbol} · ${dates[pointIndex]} · ${displayValue(series[j][pointIndex])}</title></path>`;
   if(j===3)return svg`<path class=${cls} d=${`M${cx},${cy-size-1} L${cx+size+1},${cy+size} L${cx-size-1},${cy+size} Z`} tabindex="0" aria-label=${`${this.data[j].issuer.symbol}, ${dates[pointIndex]}, ${displayValue(series[j][pointIndex])}`} @focus=${()=>this.activeHistoryPoint=pointIndex} @pointerenter=${()=>this.activeHistoryPoint=pointIndex}><title>${this.data[j].issuer.symbol} · ${dates[pointIndex]} · ${displayValue(series[j][pointIndex])}</title></path>`;
   return svg`<circle class=${cls} cx=${cx} cy=${cy} r=${size} tabindex="0" aria-label=${`${this.data[j].issuer.symbol}, ${dates[pointIndex]}, ${displayValue(series[j][pointIndex])}`} @focus=${()=>this.activeHistoryPoint=pointIndex} @pointerenter=${()=>this.activeHistoryPoint=pointIndex}><title>${this.data[j].issuer.symbol} · ${dates[pointIndex]} · ${displayValue(series[j][pointIndex])}</title></circle>`;
  };
  return html`<section class="financial-chart financial-history cvm-panel" aria-labelledby="cvm-history-title">
   <div class="cvm-panel-heading"><div><p class="cvm-kicker">03 / EVOLUÇÃO</p><h2 id="cvm-history-title">Evolução financeira comparada</h2></div></div>
   <div class="cvm-chart-toolbar">
    <label for="cvm-history-metric">Indicador histórico
     <select id="cvm-history-metric" .value=${this.historyMetric} @change=${(e:Event)=>{this.historyMetric=(e.target as HTMLSelectElement).value;this.activeHistoryPoint=-1;}}>
      ${['revenue','profit','equity','roe','roa','net_margin','cash','loans','operating_cash'].map(k=>html`<option value=${k} .selected=${k===this.historyMetric}>${fields[k][0]}</option>`)}
     </select>
    </label>
    <label class="financial-normalize"><input type="checkbox" .checked=${this.normalized} @change=${(e:Event)=>this.normalized=(e.target as HTMLInputElement).checked}> Normalizar em base 100</label>
   </div>
   <p class="market-note cvm-chart-note">Comparação limitada a períodos compatíveis; lacunas não são interpoladas. Base 100 exige valor inicial positivo e não representa retorno da ação.</p>
   <div class="cvm-chart-legend" role="list" aria-label="Empresas no gráfico">
    ${this.data.map((d,i)=>html`<div class="cvm-legend-item cvm-series-${i+1}" role="listitem"><span class="cvm-legend-mark" aria-hidden="true"></span><span class="cvm-legend-copy"><small>Empresa ${String.fromCharCode(65+i)}</small><strong>${d.issuer.symbol}</strong><span>${chartCompanyNames[i]}</span></span></div>`)}
   </div>
   <div class="cvm-chart-canvas">
    ${this.normalized&&base<0?html`<p class="cvm-empty">Sem base positiva comum para normalizar.</p>`:!hasValues?html`<p class="cvm-empty">Não há valores compatíveis para este indicador no período selecionado.</p>`:html`<svg viewBox=${`0 0 ${width} ${height}`} role="group" aria-label="Comparação histórica financeira">
      ${Array.from({length:5},(_,i)=>{const value=max-(max-min)*i/4,py=top+(bottom-top)*i/4;return svg`<g><line class="cvm-chart-gridline" x1=${left} x2=${right} y1=${py} y2=${py}></line><text class="cvm-chart-axis-label" x=${left-8} y=${py+4} text-anchor="end">${axisValue(value)}</text></g>`})}
      ${min<0&&max>0?svg`<line class="cvm-chart-zero" x1=${left} x2=${right} y1=${y(0)} y2=${y(0)}></line>`:nothing}
      <line class="cvm-chart-guide" x1=${x(activeIndex)} x2=${x(activeIndex)} y1=${top} y2=${bottom}></line>
      ${series.map((v,j)=>{const path=v.map((n,i)=>n==null?'':`${i&&v[i-1]!=null?'L':'M'}${x(i)},${y(n)}`).join(' ');return svg`<g class="cvm-series-${j+1}"><path class="stock-line" d=${path}><title>${this.data[j].issuer.symbol}</title></path>${v.map((n,i)=>n==null?nothing:marker(j,x(i),y(n),i,i===activeIndex))}</g>`})}
      ${xTicks.map(i=>svg`<text class="cvm-chart-axis-label cvm-chart-year" x=${x(i)} y=${height-12} text-anchor=${i===0?'start':i===dates.length-1?'end':'middle'} aria-label=${dates[i]}>${dates[i].slice(0,4)}</text>`)}
     </svg>`}
   </div>
   <div class="cvm-chart-readout" role="status" aria-live="polite">
    <span class="cvm-chart-readout-date">${dates[activeIndex]} <small>Exercício ${dates[activeIndex]?.slice(0,4)}</small></span>
    ${this.data.map((d,i)=>html`<span class="cvm-chart-readout-value cvm-series-${i+1}"><strong>Empresa ${String.fromCharCode(65+i)} · ${d.issuer.symbol}</strong><small>${chartCompanyNames[i]}</small><b>${displayValue(series[i][activeIndex])}</b></span>`)}
   </div>
   <label class="cvm-chart-inspector" for="cvm-history-point">Consultar exercício
    <input id="cvm-history-point" type="range" min="0" max=${dates.length-1} .value=${String(activeIndex)} aria-valuetext=${`Exercício ${dates[activeIndex]}`} @input=${(e:Event)=>this.activeHistoryPoint=Number((e.target as HTMLInputElement).value)}>
   </label>
   <div class="financial-table-scroll cvm-history-table" tabindex="0" role="region" aria-label="Tabela de evolução financeira">
    <table class="cvm-table"><caption>${fields[this.historyMetric][0]} · ${this.normalized?'Índice base 100':fields[this.historyMetric][1]}</caption><thead><tr><th scope="col">Exercício</th>${this.data.map(d=>html`<th scope="col">${d.issuer.symbol}</th>`)}</tr></thead><tbody>${dates.map((date,i)=>html`<tr><th scope="row">${date}</th>${series.map(v=>html`<td>${this.normalized?(v[i]==null?'Não disponível':v[i]!.toLocaleString('pt-BR',{maximumFractionDigits:2})):formatFinancial(v[i],fields[this.historyMetric][1])}</td>`)}</tr>`)}</tbody></table>
   </div>
  </section>`;
 }

}
