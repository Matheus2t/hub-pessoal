import { html, nothing } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { LightElement, icon, money, parseBrazilian } from '../ui';
import { apiUrl } from '../config';
import './form-field';
import './metric-card';
import './panel-workspace';

type PrivateLoanRow = { month: number; rate: string; interest: string; balance: string };
type PrivateLoanResult = {
  capital: string;
  periods: number;
  final_amount: string;
  total_interest: string;
  schedule: PrivateLoanRow[];
};

@customElement('private-loan-calculator')
export class PrivateLoanCalculator extends LightElement {
  @state() private values = { capital: '1.000,00', periods: '3', rates: '2; 3; 4' };
  @state() private result?: PrivateLoanResult;
  @state() private error = '';
  @state() private loading = false;
  @state() private stale = false;
  @state() private page = 0;
  private controller?: AbortController;

  connectedCallback() {
    super.connectedCallback();
    this.classList.add('workspace-v2', 'calculator-workspace');
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.controller?.abort();
  }

  private changed(name: string, value: string) {
    this.values = { ...this.values, [name]: value };
    this.error = '';
    this.stale = !!this.result;
  }

  private async calculate(event: Event) {
    event.preventDefault();
    if (this.loading) return;
    const capital = parseBrazilian(this.values.capital);
    const periods = parseBrazilian(this.values.periods);
    const rates = this.values.rates.split(';').map(value => parseBrazilian(value.trim().replace(/%$/, '').trim()));
    if (!Number.isFinite(capital) || capital <= 0 || capital > 1e9 || Math.abs(capital * 100 - Math.round(capital * 100)) > 0.0001) {
      this.error = 'Informe um valor entre R$ 0,01 e R$ 1 bilhão, com até duas casas decimais.';
    } else if (!Number.isInteger(periods) || periods < 1 || periods > 600) {
      this.error = 'Informe um prazo inteiro entre 1 e 600 meses.';
    } else if (!rates.length || rates.some(rate => !Number.isFinite(rate) || rate < 0 || rate > 100)) {
      this.error = 'Informe taxas mensais entre 0% e 100%, separadas por ponto e vírgula.';
    } else if (rates.length !== 1 && rates.length !== periods) {
      this.error = `Informe uma taxa para todos os ${periods} meses ou apenas uma taxa para repetir no contrato.`;
    } else {
      this.error = '';
    }
    if (this.error) return;

    this.loading = true;
    this.controller = new AbortController();
    const timer = window.setTimeout(() => this.controller?.abort(), 30000);
    try {
      const response = await fetch(apiUrl('/api/finance/private-loan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: this.controller.signal,
        body: JSON.stringify({ capital, periods, rates }),
      });
      if (!response.ok) throw new Error(response.status === 422 ? 'Revise o prazo e as taxas mensais informadas.' : 'Não foi possível calcular. Tente novamente.');
      this.result = await response.json();
      this.stale = false;
      this.page = 0;
    } catch (error) {
      this.error = error instanceof Error && error.name !== 'AbortError' ? error.message : 'O serviço demorou a responder. Tente novamente.';
    } finally {
      clearTimeout(timer);
      this.loading = false;
    }
  }

  render() {
    const result = this.result;
    const pageSize = 12;
    const pages = result ? Math.ceil(result.schedule.length / pageSize) : 0;
    const rows = result?.schedule.slice(this.page * pageSize, (this.page + 1) * pageSize) ?? [];
    const rateText = (rate: string) => `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 8 }).format(Number(rate))}%`;
    return html`<div class="ws-page-heading"><h1>Empréstimo privado</h1></div>
      <panel-workspace fixed-layout .area=${'calculator-private-loan'} .panels=${[
        { id: 'form', title: 'Simulação', required: true, essential: true, size: 'small', resizable: false, role: 'form' },
        { id: 'empty', title: 'Resultados', required: true, available: !result, size: 'medium', resizable: false },
        { id: 'summary', title: 'Resumo do contrato', essential: true, available: !!result, size: 'medium' },
        { id: 'table', title: 'Evolução mês a mês', available: !!result, size: 'large' },
      ]}>
        <section slot="form" class="workspace-panel simulation-panel private-loan-simulation" aria-label="Dados do empréstimo privado">
          <div class="panel-heading"><h2>Dados do contrato</h2></div>
          <form novalidate @submit=${this.calculate} @field-input=${(event: CustomEvent) => this.changed(event.detail.name, event.detail.value)}>
            <div class="form-grid private-loan-fields">
              <form-field name="capital" label="Valor emprestado" unit="R$" .value=${this.values.capital} .disabled=${this.loading}></form-field>
              <form-field name="periods" label="Prazo do contrato" unit="meses" .value=${this.values.periods} .integer=${true} hint="Informe de 1 a 600 meses." .disabled=${this.loading}></form-field>
              <div class="form-field private-loan-rates">
                <label for="private-loan-rates">Taxas mensais do contrato</label>
                <div class="field-input"><input id="private-loan-rates" name="rates" type="text" inputmode="text" autocomplete="off" .value=${this.values.rates} ?disabled=${this.loading}
                  aria-describedby="private-loan-rates-hint" @input=${(event: Event) => this.changed('rates', (event.target as HTMLInputElement).value)} />
                  <span class="field-suffix">% a.m.</span></div>
                <p id="private-loan-rates-hint" class="field-hint">Uma taxa se repete no contrato. Para variar, informe uma por mês: 2; 3; 4.</p>
              </div>
            </div>
            <div class="form-bottom"><p class="form-note">Juros calculados sobre o saldo de cada mês. Sem parcelas intermediárias ou multa.</p><button class="button primary" ?disabled=${this.loading}>${this.loading ? 'Calculando…' : 'Calcular'}</button></div>
            ${this.error ? html`<p class="message error" role="alert">${this.error}</p>` : nothing}
          </form>
        </section>

        <section slot="empty" class="workspace-panel calculator-empty" aria-live="polite"><div><h2>Resultado do contrato</h2><p>${this.loading ? 'Calculando…' : 'Informe o valor, o prazo e as taxas mensais.'}</p></div></section>

        <section slot="summary" class="workspace-panel private-loan-summary" aria-live="polite" aria-busy=${this.loading}>
          ${result ? html`<div class="section-heading result-heading"><h2>Resultado do contrato</h2><span class="result-status">${this.stale ? 'Valores alterados. Calcule novamente.' : 'Simulação concluída'}</span></div>
            <div class="metrics-grid">
              <metric-card tone="accent" label="Saldo projetado" .value=${result.final_amount}></metric-card>
              <metric-card label="Valor emprestado" .value=${result.capital}></metric-card>
              <metric-card label="Juros do contrato" .value=${result.total_interest}></metric-card>
            </div>
            <p class="result-explanation">Saldo projetado = valor emprestado + juros de cada mês. Cada taxa mensal incide sobre o saldo atualizado do mês anterior.</p>` : nothing}
        </section>

        <section slot="table" class="workspace-panel private-loan-table">
          ${result ? html`<details class="results-details private-loan-details">
            <summary><span class="summary-title">Ver evolução mês a mês</span><span class="summary-count">${result.periods} meses</span><span class="details-chevron">${icon('chevron')}</span></summary>
            <section class="loan-ledger" aria-label="Evolução mensal do empréstimo">
              <header class="loan-ledger-header"><h2>Evolução do contrato</h2></header>
              <div class="loan-ledger-scroll table-scroll" tabindex="0" role="region" aria-label="Taxas, juros e saldo mês a mês">
                <table><caption class="sr-only">Evolução mensal das taxas e do saldo projetado</caption>
                  <thead><tr><th scope="col">Mês</th><th scope="col">Taxa do contrato</th><th scope="col">Juros do mês</th><th scope="col">Saldo projetado</th></tr></thead>
                  <tbody>${rows.map(row => html`<tr><th scope="row">${row.month}</th><td>${rateText(row.rate)}</td><td>${money(row.interest)}</td><td class="loan-ledger-balance">${money(row.balance)}</td></tr>`)}</tbody>
                </table>
              </div>
              ${pages > 1 ? html`<nav class="year-navigation" aria-label="Navegação por páginas da evolução mensal"><div class="year-navigation-pages">
                <button type="button" class="year-page-button year-page-arrow" aria-label="Página anterior" ?disabled=${this.page === 0} @click=${() => this.page--}>←</button>
                <span class="year-page-button" aria-current="page" aria-label=${`Página ${this.page + 1} de ${pages}`}>${this.page + 1} / ${pages}</span>
                <button type="button" class="year-page-button year-page-arrow" aria-label="Próxima página" ?disabled=${this.page >= pages - 1} @click=${() => this.page++}>→</button>
              </div></nav>` : nothing}
              <p class="loan-ledger-caption">Projeção dos valores previstos no contrato, sem considerar pagamentos antes do prazo ou outros encargos.</p>
            </section>
          </details>` : nothing}
        </section>
      </panel-workspace>`;
  }
}
