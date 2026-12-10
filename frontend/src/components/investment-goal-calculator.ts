import { html, nothing } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { LightElement, money, parseBrazilian } from '../ui';
import { apiUrl } from '../config';
import './form-field';

type InvestmentGoalResult = {
  years: number;
  monthly_contribution: number | string;
  projected_amount: number | string;
  already_reached: boolean;
  reached_without_contributions: boolean;
};

@customElement('investment-goal-calculator')
export class InvestmentGoalCalculator extends LightElement {
  @state() private values = { target: '100.000,00', current: '0,00', years: '10', annualRate: '0' };
  @state() private result?: InvestmentGoalResult;
  @state() private error = '';
  @state() private loading = false;
  @state() private stale = false;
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
    const target = parseBrazilian(this.values.target);
    const current = parseBrazilian(this.values.current);
    const years = parseBrazilian(this.values.years);
    const annualRate = parseBrazilian(this.values.annualRate);
    const hasCentPrecision = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 0.0001;

    if (!Number.isFinite(target) || target <= 0 || target > 1e9 || !hasCentPrecision(target)) {
      this.error = 'Informe uma meta entre R$ 0,01 e R$ 1 bilhão, com até duas casas decimais.';
    } else if (!Number.isFinite(current) || current < 0 || current > 1e9 || !hasCentPrecision(current)) {
      this.error = 'Informe um valor já investido entre R$ 0,00 e R$ 1 bilhão, com até duas casas decimais.';
    } else if (!Number.isInteger(years) || years < 1 || years > 50) {
      this.error = 'Informe um prazo inteiro entre 1 e 50 anos.';
    } else if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 100) {
      this.error = 'Informe um rendimento anual entre 0% e 100%.';
    }
    if (this.error) return;

    this.loading = true;
    this.controller = new AbortController();
    const timer = window.setTimeout(() => this.controller?.abort(), 30000);
    try {
      const response = await fetch(apiUrl('/api/finance/investment-goal'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: this.controller.signal,
        body: JSON.stringify({ target_amount: target, current_amount: current, years, annual_rate: annualRate }),
      });
      if (!response.ok) throw new Error(response.status === 422 ? 'Revise os valores e o prazo informados.' : 'Não foi possível calcular. Tente novamente.');
      this.result = await response.json();
      this.stale = false;
    } catch (error) {
      this.error = error instanceof Error && error.name !== 'AbortError' ? error.message : 'O serviço demorou a responder. Tente novamente.';
    } finally {
      clearTimeout(timer);
      this.loading = false;
    }
  }

  render() {
    const result = this.result;
    const explanation = result?.already_reached
      ? 'Você já possui o valor da meta.'
      : result?.reached_without_contributions
        ? 'Com o valor atual e o rendimento informado, você alcança a meta sem novos aportes.'
        : result
          ? `Invista ${money(result.monthly_contribution)} por mês durante ${result.years} anos para alcançar a meta.`
          : '';
    return html`<div class="ws-page-heading"><h1>Meta de investimento</h1></div>
      <section class="workspace-panel simulation-panel investment-goal-form" aria-label="Dados da meta de investimento">
        <form novalidate @submit=${this.calculate} @field-input=${(event: CustomEvent) => this.changed(event.detail.name, event.detail.value)}>
          <div class="form-grid investment-goal-fields">
            <form-field name="target" label="Valor da meta" unit="R$" .value=${this.values.target} .disabled=${this.loading}></form-field>
            <form-field name="current" label="Já investido" unit="R$" .value=${this.values.current} .disabled=${this.loading}></form-field>
            <form-field name="years" label="Prazo" unit="anos" .value=${this.values.years} .integer=${true} .disabled=${this.loading}></form-field>
            <form-field name="annualRate" label="Rendimento anual" unit="% a.a." .value=${this.values.annualRate} hint="Use 0% se preferir não estimar rendimentos." .disabled=${this.loading}></form-field>
          </div>
          <div class="form-bottom investment-goal-actions">
            <button class="button primary" ?disabled=${this.loading}>${this.loading ? 'Calculando…' : 'Calcular aporte mensal'}</button>
          </div>
          ${this.error ? html`<p class="message error" role="alert">${this.error}</p>` : nothing}
        </form>
      </section>
      ${result ? html`<section class="workspace-panel investment-goal-result" aria-live="polite" aria-busy=${this.loading}>
        <div class="investment-goal-result-heading">
          <span class="investment-goal-result-label">Aporte mensal necessário</span>
          ${this.stale ? html`<span class="result-status stale">Atualize o cálculo.</span>` : nothing}
        </div>
        <p class="investment-goal-amount">${money(result.monthly_contribution)}<span>/mês</span></p>
        <p class="investment-goal-explanation">${explanation}</p>
        <details class="calculator-disclosure investment-goal-assumption"><summary>Premissas</summary><p>Rendimento anual constante, aporte no fim do mês e sem impostos ou taxas.</p></details>
      </section>` : nothing}`;
  }
}
