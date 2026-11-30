import {html,nothing,svg} from 'lit';
import {customElement,state} from 'lit/decorators.js';
import {LightElement,money} from '../ui';
import {manifest,loadFinancial,formatFinancial,hasFinancialValue,fields,type FinancialData} from '../financial-data';
import {stocks} from '../market-catalog';

@customElement('market-rankings')
export class MarketRankings extends LightElement {
 @state() private data:FinancialData[]=[];
 @state() private directory:DirectorySummary={companies:{},coverage:{availableTickers:0,catalogTickers:stocks.length}};
 @state() private loading=true;
 @state() private error='';
 @state() private sector='';
 @state() private metric='profit';
 @state() private date='';
 @state() private processed='';
 @state() private completeCoverage=0;
 private controller=new AbortController();
 connectedCallback(){super.connectedCallback();void this.load()}
 disconnectedCallback(){this.controller.abort();super.disconnectedCallback()}
 private async load(){
  try{
   const m=await manifest(this.controller.signal);
   this.processed=m.processed_at;
   const [result,directory]=await Promise.all([
    Promise.all(Object.keys(m.companies).map(s=>loadFinancial(m,s,this.controller.signal))),
    fetch('/financials/directory-summary.json',{signal:this.controller.signal}).then(async r=>r.ok?await r.json() as DirectorySummary:null).catch(()=>null),
   ]);
   if(!this.isConnected)return;
   this.data=[...new Map(result.filter((r):r is FinancialData=>!!r).map(d=>[d.issuer.cnpj,d])).values()];
   this.completeCoverage=new Set(Object.values(m.companies).map(c=>c.cnpj)).size;
   if(directory?.companies)this.directory=directory;
  }catch{
   if(this.isConnected)this.error='Não foi possível carregar os dados financeiros da CVM.';
  }finally{
   if(this.isConnected)this.loading=false;
  }
 }
 render(){
  const dates=[...new Set(this.data.flatMap(d=>d.periods.filter(p=>p.kind==='annual'&&/^\d{4}-12-31$/.test(p.end)).map(p=>p.end)))].sort();
  const date=this.date||dates.at(-1);
  const year=date?.slice(0,4)||'';
  const sectors=[...new Set(stocks.map(s=>s.sector))].sort();
  const unit=fields[this.metric][1];
  const detailedByCnpj=new Map(this.data.map(d=>[d.issuer.cnpj,d]));
  const detailedBySymbol=new Map(this.data.map(d=>[d.issuer.symbol,d]));
  const candidates:RankingRow[]=[];
  if(this.metric==='profit'&&year==='2025'){
   for(const stock of stocks){
    const summary=this.directory.companies[stock.symbol];
    const detail=summary?detailedByCnpj.get(summary.cnpj):detailedBySymbol.get(stock.symbol);
    const period=detail?.periods.find(p=>p.kind==='annual'&&p.end===date);
    if(!summary&&!period)continue;
    const completeValue=period?.values.profit;
    const summaryValue=summary?.year==='2025'?summary.profit:null;
    const useComplete=hasFinancialValue(completeValue);
    const value=useComplete?completeValue:summaryValue;
    candidates.push({
     symbol:stock.symbol,name:detail?.issuer.name||summary?.name||stock.name,
     cnpj:summary?.cnpj||detail?.issuer.cnpj||stock.symbol,sector:stock.sector,
     value:hasFinancialValue(value)?value:null,scope:period?.document.scope||summary?.scope||'con',end:date||`${year}-12-31`,
     version:useComplete?period!.document.version:summary?.version||1,
     sourceUrl:useComplete?period!.document.url:summary?.sourceUrl||'https://dados.cvm.gov.br/dataset/cia_aberta-doc-dfp',
     sourceLabel:useComplete?`${year} · CVM v${period!.document.version}`:`DFP ${year} · CVM`,
    });
   }
  }else{
   for(const detail of this.data){
    const period=detail.periods.find(p=>p.kind==='annual'&&p.end===date);
    const stock=stocks.find(s=>s.symbol===detail.issuer.symbol);
    if(!period||!stock)continue;
    const value=period.values[this.metric];
    candidates.push({symbol:stock.symbol,name:detail.issuer.name,cnpj:detail.issuer.cnpj,sector:stock.sector,
     value:hasFinancialValue(value)?value:null,scope:period.document.scope,end:period.end,version:period.document.version,
     sourceUrl:period.document.url,sourceLabel:`${year} · CVM v${period.document.version}`});
   }
  }
  const sectorCandidates=candidates.filter(r=>!this.sector||r.sector===this.sector);
  const rows=sectorCandidates.filter((r):r is RankingRow&{value:number}=>hasFinancialValue(r.value))
   .sort((a,b)=>a.sector.localeCompare(b.sector)||a.scope.localeCompare(b.scope)||(b.value-a.value));
  const scopeOrder=['con','ind'];
  const groups=[...new Set(rows.map(r=>r.sector))].sort().map(sector=>{
   const items=rows.filter(r=>r.sector===sector);
   return {sector,items,scopes:scopeOrder.map(scope=>({scope,items:items.filter(r=>r.scope===scope)})).filter(group=>group.items.length)};
  });
  const formattedDate=year||'—';
  const coverage=this.directory.coverage||{availableTickers:0,catalogTickers:stocks.length};
  return html`<div class="rk-page">
   <header class="rk-hero">
    <div>
     <p class="rk-eyebrow">DADOS CVM / ANÁLISE SETORIAL</p>
     <h1>Rankings por setor</h1>
     <p class="rk-lead">Veja os indicadores disponíveis por setor. Abra apenas os grupos que quiser analisar.</p>
    </div>
    <a class="rk-back" href="#/acoes">← Voltar à lista de ações</a>
   </header>
   <section class="rk-panel rk-filters" aria-labelledby="rk-filters-title">
    <div class="rk-section-heading">
     <div><p class="rk-kicker">01 / FILTROS</p><h2 id="rk-filters-title">Explorar indicadores</h2></div>
     <span class="rk-source-tag">Fonte: CVM</span>
    </div>
    <div class="rk-filter-grid">
     <div class="rk-field"><label for="rk-sector">Setor</label>
      <select id="rk-sector" .value=${this.sector} @change=${(e:Event)=>this.sector=(e.target as HTMLSelectElement).value}>
       <option value="">Todos (agrupados)</option>
       ${sectors.map(s=>html`<option>${s}</option>`)}
      </select>
     </div>
     <div class="rk-field"><label for="rk-metric">Indicador</label>
      <select id="rk-metric" .value=${this.metric} @change=${(e:Event)=>this.metric=(e.target as HTMLSelectElement).value}>
       <option value="profit">Maior lucro líquido anual</option>
       <option value="roe">Maior ROE</option>
       <option value="net_margin">Maior margem líquida</option>
       <option value="roa">Maior ROA</option>
       <option value="operating_margin">Maior margem operacional</option>
       <option value="revenue_growth">Maior crescimento de receita</option>
       <option value="profit_growth">Maior crescimento de lucro</option>
      </select>
     </div>
     <div class="rk-field"><label for="rk-date">Exercício</label>
      <select id="rk-date" .value=${date||''} @change=${(e:Event)=>this.date=(e.target as HTMLSelectElement).value}>
       ${dates.map(d=>html`<option value=${d} .selected=${d===date}>${d.slice(0,4)}</option>`)}
      </select>
     </div>
    </div>
    <p class="rk-coverage-note">Lucro líquido em 2025: ${coverage.availableTickers} de ${coverage.catalogTickers} ações. Nos demais indicadores e exercícios, a cobertura varia conforme as demonstrações completas.</p>
   </section>
   ${this.loading?html`<p class="rk-status" role="status">Carregando dados CVM…</p>`:nothing}
   ${this.error?html`<p class="rk-status" role="alert">${this.error}</p>`:nothing}
   <div class="rk-summary" aria-label="Resumo dos rankings">
    <div><span>Ações no ranking</span><strong>${rows.length}</strong></div>
    <div><span>Setores exibidos</span><strong>${groups.length}</strong></div>
    <div><span>Exercício selecionado</span><strong class="rk-summary-date">${formattedDate}</strong></div>
   </div>
   <details class="rk-method">
    <summary>Sobre os dados e a metodologia</summary>
    <div>
     <p>O ranking considera os ativos do catálogo 2T com valor publicado para o indicador e exercício selecionados. O lucro líquido de 2025 tem cobertura para ${coverage.availableTickers} de ${coverage.catalogTickers} tickers; nos demais indicadores e exercícios, a cobertura depende das demonstrações completas de ${this.completeCoverage} emissores. Classes diferentes podem repetir o lucro da mesma companhia. Ausência não significa zero.</p>
     <p>${this.metric==='profit'&&year==='2025'?'DFP 2025: prioriza os dados da empresa e de suas subsidiárias; quando indisponíveis, usa os dados apenas da própria empresa.':fields[this.metric][2]}</p>
     <p>Processamento: demonstrações ${this.processed}; lucro suplementar ${this.directory.profit_processed_at||this.processed}. Preço, P/L, P/VP, DY e proventos históricos próprios não têm cobertura validada nesta fonte.</p>
    </div>
   </details>
   <section class="rk-results" aria-labelledby="rk-results-title">
    <div class="rk-section-heading rk-results-heading">
     <div><p class="rk-kicker">02 / CLASSIFICAÇÃO</p><h2 id="rk-results-title">Resultados por setor</h2></div>
     <span class="rk-results-meta">${groups.length} setores · ${fields[this.metric][0]} · escala por escopo</span>
    </div>
    ${groups.map((group,index)=>html`<details class="rk-group">
     <summary class="rk-group-header">
      <div class="rk-group-title"><span class="rk-group-index">GRUPO ${String(index+1).padStart(2,'0')}</span><h3>${group.sector}</h3></div>
      <div class="rk-group-meta"><span class="rk-group-total">${group.items.length} ${group.items.length===1?'ação':'ações'}</span>${group.scopes.map(s=>html`<span class="rk-scope"><span>${s.scope==='con'?'Empresa e subsidiárias':'Só a empresa'}</span><strong>${s.items.length}</strong></span>`)}</div>
     </summary>
     <div class="rk-group-content">
      ${group.scopes.map(scopeGroup=>{
       const values=scopeGroup.items.map(r=>r.value);
       const minimum=Math.min(0,...values),maximum=Math.max(0,...values),range=maximum-minimum||1;
       const zero=((0-minimum)/range)*100;
       const scopeLabel=scopeGroup.scope==='con'?'Empresa e subsidiárias':'Só a empresa';
       return html`<section class="rk-scope-section" aria-label=${`${group.sector} — ${scopeLabel}`}>
        <header class="rk-scope-heading"><h4>${scopeLabel}</h4><span>${scopeGroup.items.length} ${scopeGroup.items.length===1?'ação':'ações'}</span></header>
        <div class="rk-chart" role="list" aria-label=${`Ranking visual de ${group.sector}, ${scopeLabel}`}>
         <div class="rk-chart-axis" aria-hidden="true"><span>${formatFinancial(minimum,unit)}</span>${minimum<0&&maximum>0?html`<span style=${`left:${zero}%`}>0</span>`:nothing}<span>${formatFinancial(maximum,unit)}</span></div>
         ${scopeGroup.items.map((r,i)=>{
          const value=r.value,position=((value-minimum)/range)*100,start=Math.min(zero,position),width=Math.abs(position-zero);
          const direction=value<0?'negative':'positive';
          return html`<div class=${`rk-chart-row ${i===0?'is-leading':''}`} role="listitem">
           <span class="rk-rank">${String(i+1).padStart(2,'0')}</span>
           <div class="rk-chart-company"><a class="rk-company-link" href=${`#/acoes/${r.symbol}`}>${r.symbol}</a><span class="rk-company-name" title=${r.name}>${r.name}</span>
            <div class="rk-bar-track" role="img" aria-label=${`${r.symbol}: ${formatFinancial(value,unit)}`}><i class=${`rk-bar rk-bar-${direction}`} style=${`left:${Math.max(0,start)}%;width:${Math.max(0,width)}%`}></i><b class="rk-zero" style=${`left:${zero}%`}></b></div>
            <a class="rk-source" href=${r.sourceUrl} target="_blank" rel="noopener noreferrer">${r.sourceLabel}</a>
           </div>
           <strong class="rk-value">${formatFinancial(value,unit)}</strong>
          </div>`;
         })}
        </div>
       </section>`;
      })}
     </div>
    </details>`
    )}
    ${!this.loading&&!rows.length?html`<p class="rk-status">Nenhum dado comparável neste filtro.</p>`:nothing}
   </section>
  </div>`;
 }
}

interface DirectorySummaryCompany {year:string;profit:number|null;roe:number|null;scope:string;cnpj:string;name:string;cvm?:number;version?:number;sourceUrl?:string}
interface DirectorySummary {companies:Record<string,DirectorySummaryCompany>;coverage?:{availableTickers:number;catalogTickers:number};profit_processed_at?:string}
interface RankingRow {symbol:string;name:string;cnpj:string;sector:string;value:number|null;scope:string;end:string;version:number;sourceUrl:string;sourceLabel:string}
