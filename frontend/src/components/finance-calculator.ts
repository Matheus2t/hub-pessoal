import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LightElement, icon, money, parseBrazilian } from '../ui';
import { apiUrl } from '../config';
import { convertPeriod, convertRate, formatUnitNumber, periodAsMonths } from '../calculator-units';
import type { CalculationResult } from '../types';
import './unit-select';
import './form-field';
import './metric-card';
import './evolution-chart';
import './results-table';
import './year-navigation';

type LoanRow = { month: number; payment: string; amortization: string; interest: string; balance: string };
type LoanResult = { total_paid: string; total_interest: string; first_payment: string; last_payment: string; schedule: LoanRow[] };
@customElement('finance-calculator')
export class FinanceCalculator extends LightElement {
  @property() kind: 'simple' | 'price' | 'sac' = 'simple';
  @state() private values = { capital: '1.000,00', rate: '12', periods: '1', monthly_withdrawal: '0,00' };
  @state() private periodUnit = 'years';
  @state() private rateUnit = 'annual';
  @state() private error = '';
  @state() private loading = false;
  @state() private stale = false;
  @state() private showChart = false;
  @state() private result?: CalculationResult | LoanResult;
  @state() private tablePage = 0;
  private controller?: AbortController;
  connectedCallback() { super.connectedCallback(); this.classList.add('workspace-v2', 'calculator-workspace'); }
  disconnectedCallback() { super.disconnectedCallback(); this.controller?.abort(); }
  protected willUpdate(changes: Map<PropertyKey, unknown>) {
    if (changes.has('kind')) {
      this.controller?.abort(); this.result = undefined; this.error = ''; this.stale = false; this.showChart = false; this.tablePage = 0;
      this.values = { capital: '1.000,00', rate: this.kind === 'simple' ? '12' : '12,68250301', periods: '1', monthly_withdrawal: '0,00' };
      this.periodUnit = 'years'; this.rateUnit = 'annual';
    }
  }
  private changed() { this.stale = !!this.result; this.error = ''; }
  private changeUnit(event: CustomEvent<{ name: string; value: string }>) {
    if (event.detail.name === 'period') {
      const next = event.detail.value as 'months' | 'years';
      const current = parseBrazilian(this.values.periods);
      if (Number.isFinite(current)) this.values = {
        ...this.values,
        periods: formatUnitNumber(convertPeriod(current, this.periodUnit as 'months' | 'years', next), 4),
      };
      this.periodUnit = next;
    } else {
      const next = event.detail.value as 'monthly' | 'annual';
      const current = parseBrazilian(this.values.rate);
      if (Number.isFinite(current)) this.values = {
        ...this.values,
        rate: formatUnitNumber(convertRate(current, this.rateUnit as 'monthly' | 'annual', next, this.kind === 'simple')),
      };
      this.rateUnit = next;
    }
    this.changed();
  }
  private async calculate(event: Event) {
    event.preventDefault();
    if (this.loading) return;
    const capital = parseBrazilian(this.values.capital), rate = parseBrazilian(this.values.rate), periods = parseBrazilian(this.values.periods);
    const months = periodAsMonths(periods, this.periodUnit as 'months' | 'years');
    const monthlyWithdrawal = parseBrazilian(this.values.monthly_withdrawal);
    if (!Number.isFinite(capital) || capital <= 0 || capital > 1e9 || Math.abs(capital * 100 - Math.round(capital * 100)) > 0.0001) this.error = 'Informe um capital entre R$ 0,01 e R$ 1 bilhão, com até duas casas decimais.';
    else if (!Number.isFinite(rate) || rate < 0 || rate > 100) this.error = 'Informe uma taxa entre 0% e 100%.';
    else if (!Number.isFinite(monthlyWithdrawal) || monthlyWithdrawal < 0 || monthlyWithdrawal > 1e9 || Math.abs(monthlyWithdrawal * 100 - Math.round(monthlyWithdrawal * 100)) > 0.0001) this.error = 'Informe uma retirada mensal entre R$ 0,00 e R$ 1 bilhão, com até duas casas decimais.';
    else if (!Number.isInteger(months) || months < 1 || months > 600) this.error = this.periodUnit === 'years' ? 'Informe um prazo de até 50 anos; frações representam meses.' : 'Informe um prazo inteiro entre 1 e 600 meses.';
    else this.error = '';
    if (this.error) return;
    this.loading = true;
    this.controller = new AbortController();
    const timer = setTimeout(() => this.controller?.abort(), 30000);
    try {
      const response = await fetch(apiUrl(`/api/finance/${this.kind}`), { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: this.controller.signal,
        body: JSON.stringify({ capital, rate, periods: months, period_unit: 'months', rate_unit: this.rateUnit, monthly_withdrawal: this.kind === 'simple' ? monthlyWithdrawal : 0 }) });
      if (!response.ok) throw new Error(response.status === 422 ? 'Revise os valores informados.' : 'Não foi possível calcular. Tente novamente.');
      this.result = await response.json(); this.stale = false; this.tablePage = 0;
    } catch (error) { this.error = error instanceof Error && error.name !== 'AbortError' ? error.message : 'O serviço demorou a responder. Tente novamente.'; }
    finally { clearTimeout(timer); this.loading = false; }
  }
  render() {
    const simple = this.kind === 'simple';
    const title = simple ? 'Juros simples' : `Financiamento ${this.kind.toUpperCase()}`;
    const result = this.result;
    const loan = result && 'schedule' in result ? result : undefined;
    const investment = result && 'evolution' in result ? result : undefined;
    const yearRows = loan?.schedule.slice(this.tablePage * 12, (this.tablePage + 1) * 12) ?? [];
    const yearInterest = yearRows.reduce((sum, row) => sum + Number(row.interest), 0);
    const yearAmortized = yearRows.reduce((sum, row) => sum + Number(row.amortization), 0);
    const yearPaid = yearRows.reduce((sum, row) => sum + Number(row.payment), 0);
    const endingBalance = yearRows.at(-1)?.balance ?? '0';
    const years = loan ? Math.ceil(loan.schedule.length / 12) : 0;
    return html`<div class="ws-page-heading"><h1>${title}</h1></div>
      <panel-workspace fixed-layout .area=${`calculator-${this.kind}`} .panels=${[
        {id:'form',title:'Simulação',required:true,essential:true,size:'small',resizable:false,role:'form'},
        {id:'empty',title:'Resultados',required:true,available:!result,size:'medium',resizable:false},
        {id:'summary',title:'Resumo financeiro',essential:true,available:!!result,size:'medium'},
        {id:'chart',title:'Gráfico de evolução',essential:true,available:!!investment && this.showChart,size:'medium',hint:'Disponível em juros simples'},
        {id:'table',title:simple?'Tabela mensal':'Parcelas e saldo devedor',available:!!result,size:'large'}
      ]}>
      <section slot="form" class="workspace-panel simulation-panel ${simple ? 'investment-simulation' : 'loan-simulation'}" aria-label="Simulação">
        <div class="panel-heading"><h2>Simulação</h2></div>
        <form novalidate @submit=${this.calculate} @field-input=${(event: CustomEvent) => { this.values = { ...this.values, [event.detail.name]: event.detail.value }; this.changed(); }}>
          <div class="unit-controls" @unit-change=${this.changeUnit}>
            <unit-select label="Taxa informada" name="rate" .value=${this.rateUnit} .disabled=${this.loading} .options=${[['monthly', 'Mensal'], ['annual', 'Anual']]}></unit-select>
            <unit-select label="Período em" name="period" .value=${this.periodUnit} .disabled=${this.loading} .options=${[['months', 'Meses'], ['years', 'Anos']]}></unit-select>
          </div>
          <div class="form-grid finance-fields">
            <form-field name="capital" .label=${simple ? 'Capital inicial' : 'Valor financiado'} unit="R$" .value=${this.values.capital} .disabled=${this.loading}></form-field>
            <form-field name="rate" .label=${this.rateUnit === 'monthly' ? 'Taxa mensal' : 'Taxa anual'} unit="%" .value=${this.values.rate} .disabled=${this.loading}></form-field>
            <form-field name="periods" label="Prazo" .unit=${this.periodUnit === 'years' ? 'anos' : 'meses'} .hint=${this.periodUnit === 'years' ? 'Frações de ano representam meses (1,5 ano = 18 meses).' : 'Informe um prazo entre 1 e 600 meses.'} .integer=${this.periodUnit === 'months'} .value=${this.values.periods} .disabled=${this.loading}></form-field>
            ${simple ? html`<form-field name="monthly_withdrawal" label="Retirada mensal (opcional)" unit="R$" hint="Feita ao fim do mês, limitada ao saldo disponível." .value=${this.values.monthly_withdrawal} .disabled=${this.loading}></form-field>` : nothing}
          </div>
          <div class="form-bottom"><p class="form-note">${simple ? 'Sem aportes. Retiradas opcionais ao fim do mês.' : 'Primeira parcela após um mês. Sem tarifas, seguros ou IOF.'}</p><button class="button primary" ?disabled=${this.loading}>${this.loading ? 'Calculando…' : 'Calcular'}</button></div>
          ${this.error ? html`<p class="message error" role="alert">${this.error}</p>` : nothing}
        </form>
      </section>

      <section slot="empty" class="workspace-panel calculator-empty" aria-live="polite"><div><h2>Resultados</h2><p>${this.loading?'Calculando…':'Preencha os campos e calcule.'}</p></div></section>
      <section slot="summary" class="workspace-panel ${simple ? 'investment-summary' : 'loan-summary'}" aria-live="polite" aria-busy=${this.loading}>${result?html`<div class="section-heading result-heading"><h2>Resultados</h2><div class="result-actions"><span class="result-status">${this.stale ? 'Valores alterados. Calcule novamente.' : 'Simulação concluída'}</span>${simple ? html`<button type="button" class="button secondary chart-toggle" aria-controls="simple-evolution-chart" aria-expanded=${this.showChart} @click=${() => this.showChart = !this.showChart}>${this.showChart ? 'Ocultar gráfico' : 'Mostrar gráfico'}</button>` : nothing}</div></div>
          <div class="metrics-grid">
            <metric-card tone="accent" .label=${simple ? 'Valor final' : 'Total a pagar'} .value=${investment?.final_amount ?? loan?.total_paid}></metric-card>
            <metric-card .label=${simple && Number(investment?.monthly_withdrawal) > 0 ? 'Total retirado' : simple ? 'Capital inicial' : 'Primeira parcela'} .value=${simple && Number(investment?.monthly_withdrawal) > 0 ? investment?.total_withdrawn : investment?.total_invested ?? loan?.first_payment}></metric-card>
            <metric-card .label=${simple ? 'Juros gerados' : 'Juros totais'} .value=${result.total_interest}></metric-card>
          </div>
          <p class="result-explanation">${simple
            ? Number(investment?.monthly_withdrawal) > 0
              ? 'As retiradas ocorrem após os juros do mês; usam primeiro os juros acumulados e depois reduzem o capital. Os juros simples incidem sobre o capital ainda aplicado.'
              : 'Juros simples são calculados sobre o capital inicial, sem aportes. Uma retirada pode ser informada para cada mês.'
            : `Total a pagar = soma das parcelas calculadas pelo sistema ${this.kind.toUpperCase()}.`}</p>
          ${investment && Number(investment.withdrawal_shortfall) > 0 ? html`<p class="message" role="status">Ficou faltando, no total, ${money(investment.withdrawal_shortfall)} para atender às retiradas; cada uma foi limitada ao saldo disponível.</p>` : nothing}
`:nothing}</section>
      <section id="simple-evolution-chart" slot="chart" class="workspace-panel">${investment?html`<evolution-chart .rows=${investment.evolution}></evolution-chart>`:nothing}</section>
      <section slot="table" class="workspace-panel">
        ${investment?html`<results-table .rows=${investment.evolution} .showWithdrawals=${simple && Number(investment.monthly_withdrawal) > 0}></results-table>`:nothing}
          ${loan ? html`<details class="results-details loan-schedule-details">
            <summary><span class="summary-title">Ver parcelas e saldo devedor</span><span>${loan.schedule.length} parcelas</span><span class="details-chevron">${icon('chevron')}</span></summary>
            <section class="loan-ledger" aria-label="Parcelas e saldo devedor">
            <header class="loan-ledger-header">
              <h2>Evolução do financiamento</h2>
            </header>
            <div class="loan-ledger-metrics" aria-label=${`Resumo financeiro do ano ${this.tablePage+1}`}>
              <div><span>Pago no ano</span><strong>${money(yearPaid)}</strong></div>
              <div><span>Juros no ano</span><strong>${money(yearInterest)}</strong></div>
              <div><span>Amortizado no ano</span><strong>${money(yearAmortized)}</strong></div>
              <div><span>Saldo ao fim do ano</span><strong>${money(endingBalance)}</strong></div>
            </div>
            <div class="loan-ledger-scroll table-scroll" tabindex="0" role="region" aria-label="Parcelas mensais do financiamento">
              <table><caption class="sr-only">Demonstrativo de parcelas e evolução do saldo devedor</caption>
                <thead><tr><th scope="col">Mês</th><th scope="col">Parcela paga</th><th scope="col">Juros</th><th scope="col">Amortização</th><th scope="col">Saldo devedor</th></tr></thead>
                <tbody>${yearRows.map(row=>html`<tr>
                  <th scope="row">${row.month}</th><td>${money(row.payment)}</td><td>${money(row.interest)}</td>
                  <td>${money(row.amortization)}</td><td class="loan-ledger-balance">${money(row.balance)}</td>
                </tr>`)}</tbody>
                <tfoot><tr><th scope="row">Total do período</th><td>${money(yearPaid)}</td><td>${money(yearInterest)}</td><td>${money(yearAmortized)}</td><td>${money(endingBalance)}</td></tr></tfoot>
              </table>
            </div>
            <year-navigation .year=${this.tablePage+1} .years=${years}
              @year-change=${(event:CustomEvent<number>)=>this.tablePage=event.detail-1}></year-navigation>
            <p class="loan-ledger-caption">Última parcela do contrato: ${money(loan.last_payment)}. A cobrança real pode incluir tarifas, seguros e tributos não simulados.</p>
            </section>
          </details>` : nothing}

      </section></panel-workspace>`;
  }
}
