import { html, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import { LightElement, decimal, icon, money, parseBrazilian } from "../ui";
import { apiUrl } from "../config";
import { convertPeriod, convertRate, formatUnitNumber, periodAsMonths } from "../calculator-units";
import type {
  CalculationInput,
  CalculationResult,
  HistoryItem,
} from "../types";
import "./form-field";
import "./metric-card";
import "./evolution-chart";
import "./results-table";
import "./unit-select";

type Field = keyof CalculationInput;
const fieldDefinitions: {
  name: Field;
  label: string;
  unit: string;
  hint: string;
}[] = [
  {
    name: "initial_capital",
    label: "Capital inicial",
    unit: "R$",
    hint: "",
  },
  {
    name: "monthly_contribution",
    label: "Aporte mensal",
    unit: "R$",
    hint: "",
  },
  {
    name: "monthly_withdrawal",
    label: "Retirada mensal (opcional)",
    unit: "R$",
    hint: "Fim do mês; limitada ao saldo disponível.",
  },
  {
    name: "monthly_rate",
    label: "Taxa de juros mensal",
    unit: "% a.m.",
    hint: "",
  },
  {
    name: "months",
    label: "Prazo da simulação",
    unit: "meses",
    hint: "De 1 a 600 meses.",
  },
];
@customElement("compound-calculator")
export class CompoundCalculator extends LightElement {
  @state() private rateUnit = 'annual';
  @state() private periodUnit = 'years';
  @state() private values: Record<Field, string> = {
    initial_capital: "1.000,00",
    monthly_contribution: "300,00",
    monthly_withdrawal: "0,00",
    monthly_rate: "10,03",
    months: "2",
  };
  @state() private errors: Partial<Record<Field, string>> = {};
  @state() private result?: CalculationResult;
  @state() private history: HistoryItem[] = [];
  @state() private loading = false;
  @state() private error = "";
  @state() private stale = false;
  @state() private showChart = false;
  private controller?: AbortController;
  connectedCallback() { super.connectedCallback(); this.classList.add("workspace-v2", "calculator-workspace"); }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.controller?.abort();
  }
  private change(event: CustomEvent<{ name: Field; value: string }>) {
    const { name, value } = event.detail;
    this.values = { ...this.values, [name]: value };
    this.errors = {
      ...this.errors,
      [name]: name === "months" && this.periodUnit === "years"
        ? this.yearPeriodError(parseBrazilian(value))
        : "",
    };
    if (this.result) this.stale = true;
  }
  private changeUnit(event: CustomEvent<{ name: string; value: string }>) {
    if (event.detail.name === 'rate') {
      const next = event.detail.value as 'monthly' | 'annual';
      const current = parseBrazilian(this.values.monthly_rate);
      if (Number.isFinite(current)) this.values = {
        ...this.values,
        monthly_rate: formatUnitNumber(convertRate(current, this.rateUnit as 'monthly' | 'annual', next)),
      };
      this.rateUnit = next;
    } else {
      const next = event.detail.value as 'months' | 'years';
      const current = parseBrazilian(this.values.months);
      if (Number.isFinite(current)) this.values = {
        ...this.values,
        months: formatUnitNumber(convertPeriod(current, this.periodUnit as 'months' | 'years', next), 4),
      };
      this.periodUnit = next;
      this.errors = {
        ...this.errors,
        months: next === 'years' ? this.yearPeriodError(parseBrazilian(this.values.months)) : "",
      };
    }
    if (this.result) this.stale = true;
  }
  private yearPeriodError(years: number): string {
    if (!Number.isFinite(years)) return "";
    if (years > 50) return "O máximo é 50 anos.";
    if (years >= 1 && !Number.isInteger(years)) return "Informe anos inteiros ou escolha meses.";
    if (years >= 0 && years < 1) return "Informe um prazo de pelo menos 1 ano.";
    return "";
  }
  private format(event: CustomEvent<Field>) {
    const name = event.detail;
    const value = parseBrazilian(this.values[name]);
    if (name !== "months" && Number.isFinite(value) && value >= 0)
      this.values = {
        ...this.values,
        [name]:
          name === "monthly_rate"
            ? this.values[name].replace(".", ",")
            : decimal(value),
      };
  }
  private async loadHistory() {
    try {
      const r = await fetch(apiUrl("/api/calculations/history"));
      if (r.ok) this.history = await r.json();
    } catch {
      /* History is optional and disabled publicly. */
    }
  }
  private async calculate(event: SubmitEvent) {
    event.preventDefault();
    if (this.loading) return;
    this.errors = {};
    this.error = "";
    const body = Object.fromEntries(
      Object.entries(this.values).map(([key, value]) => [
        key,
        value.trim() === "" ? 0 : parseBrazilian(value),
      ]),
    ) as unknown as CalculationInput;
    for (const { name } of fieldDefinitions) {
      const value = body[name];
      if (!Number.isFinite(value) || value < 0)
        this.errors[name] = "Informe um número válido, maior ou igual a zero.";
    }
    const months = periodAsMonths(body.months, this.periodUnit as 'months' | 'years');
    if (Number.isFinite(body.months)) {
      if (this.periodUnit === 'years') {
        const periodError = this.yearPeriodError(body.months);
        if (periodError) this.errors.months = periodError;
      } else if (!Number.isInteger(body.months) || body.months < 1 || body.months > 600)
        this.errors.months = "Informe um prazo inteiro entre 1 e 600 meses.";
    }
    if (Object.keys(this.errors).length) {
      this.errors = { ...this.errors };
      await this.updateComplete;
      await Promise.all(
        Array.from(this.querySelectorAll("form-field")).map(
          (el) => (el as unknown as LightElement).updateComplete,
        ),
      );
      this.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    body.months = months;
    this.loading = true;
    this.controller = new AbortController();
    const timer = window.setTimeout(() => this.controller?.abort(), 30000);
    try {
      const response = await fetch(apiUrl("/api/calculations"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, rate_unit: this.rateUnit, period_unit: 'months' }),
        signal: this.controller.signal,
      });
      if (!response.ok) {
        this.error =
          response.status === 422
            ? "Revise os valores informados e tente novamente."
            : "Não foi possível concluir a simulação. Tente novamente em instantes.";
        return;
      }
      this.result = await response.json();
      this.stale = false;
      void this.loadHistory();
    } catch {
      this.error =
        "Não foi possível acessar o serviço de cálculo. Confira sua conexão e tente novamente.";
    } finally {
      clearTimeout(timer);
      this.loading = false;
    }
  }
  private clear() {
    this.values = {
      initial_capital: "",
      monthly_contribution: "",
      monthly_withdrawal: "",
      monthly_rate: "",
      months: "",
    };
    this.result = undefined;
    this.errors = {};
    this.error = "";
    this.stale = false;
  }
  render() {
    return html`<div class="ws-page-heading"><div><h1>Calculadora de juros compostos</h1></div></div>
      <panel-workspace fixed-layout area="calculator-compound" .panels=${[
        {id:'form',title:'Simulação',required:true,essential:true,size:'small',resizable:false,role:'form'},
        {id:'empty',title:'Resultados',required:true,available:!this.result,size:'medium',resizable:false,rowSpan:2},
        {id:'summary',title:'Resumo financeiro',essential:true,available:!!this.result,size:'medium'},
        {id:'chart',title:'Gráfico de evolução',essential:true,available:!!this.result && this.showChart,size:'medium'},
        {id:'table',title:'Tabela mensal',available:!!this.result,size:'large'},
        {id:'history',title:'Histórico de simulações',available:!!this.history.length,size:'large',hint:'Disponível apenas com histórico local habilitado'}
      ]}>
      <section
        slot="form" class="workspace-panel simulation-panel interest-simulation"
        aria-labelledby="simulation-title"
      >
        <div class="panel-heading">
          <div>
            <span class="section-index">01</span>
            <h2 id="simulation-title">Simulação</h2>
          </div>
        </div>
        <form
          novalidate
          @submit=${this.calculate}
          @field-input=${this.change}
          @field-blur=${this.format}
        >
          <div class="unit-controls" @unit-change=${this.changeUnit}>
            <unit-select label="Taxa informada" name="rate" .value=${this.rateUnit} .disabled=${this.loading} .options=${[['monthly', 'Mensal'], ['annual', 'Anual']]}></unit-select>
            <unit-select label="Período em" name="period" .value=${this.periodUnit} .disabled=${this.loading} .options=${[['months', 'Meses'], ['years', 'Anos']]}></unit-select>
          </div>
          <div class="form-grid">
            ${fieldDefinitions.map(
              (f) =>
                html`<form-field
                  .name=${f.name}
                  .label=${f.name === 'monthly_rate' && this.rateUnit === 'annual' ? 'Taxa de juros anual' : f.label}
                  .unit=${f.name === 'monthly_rate' && this.rateUnit === 'annual' ? '% a.a.' : f.name === 'months' && this.periodUnit === 'years' ? 'anos' : f.unit}
                  .hint=${f.name === 'months' && this.periodUnit === 'years' ? '' : f.hint}
                  .value=${this.values[f.name]}
                  .placeholder=${f.name === 'months' ? '' : '0'}
                  .error=${this.errors[f.name] || ""}
                  .integer=${f.name === "months"}
                  .disabled=${this.loading}
                ></form-field>`,
            )}
          </div>
          <div class="form-bottom">
            <div class="form-actions">
              <button
                type="button"
                class="button secondary"
                @click=${this.clear}
                ?disabled=${this.loading}
              >
                Limpar</button
              ><button
                type="submit"
                class="button primary"
                ?disabled=${this.loading}
              >
                ${this.loading
                  ? html`<span class="spinner"></span>Calculando…`
                  : html`Simular investimento ${icon("arrow")}`}
              </button>
            </div>
          </div>
          ${this.error
            ? html`<div class="message error" role="alert">
                ${icon("info")}<span>${this.error}</span>
              </div>`
            : nothing}
        </form>
      </section>
      <section slot="empty" class="workspace-panel calculator-empty" aria-live="polite"><div><h2>Resultados</h2><p>${this.loading?'Calculando…':'Calcule para ver os resultados.'}</p></div></section>
      <section slot="summary" class="workspace-panel interest-summary" aria-live="polite" aria-busy=${this.loading}>
        ${this.result ? html`<div class="section-heading result-heading">
                <h2>Resultados</h2>
                <div class="result-actions">${this.stale ? html`<span class="result-status stale">${icon("info")}Atualize a simulação.</span>` : nothing}
                  <button type="button" class="button secondary chart-toggle" aria-controls="compound-evolution-chart" aria-expanded=${this.showChart} @click=${() => this.showChart = !this.showChart}>${this.showChart ? 'Ocultar gráfico' : 'Mostrar gráfico'}</button>
                </div>
              </div>
              <div class="metrics-grid">
                <metric-card
                  label="Patrimônio final"
                  .value=${this.result.final_amount}
                  detail=""
                  tone="accent"
                  glyph="chart"
                ></metric-card
                ><metric-card
                  .label=${Number(this.result.monthly_withdrawal) > 0 ? "Total retirado" : "Total investido"}
                  .value=${Number(this.result.monthly_withdrawal) > 0 ? this.result.total_withdrawn : this.result.total_invested}
                  detail=""
                  glyph="wallet"
                ></metric-card
                ><metric-card
                  label="Juros gerados"
                  .value=${this.result.total_interest}
                  detail=""
                  tone="positive"
                  glyph="layers"
                ></metric-card>
              </div>
              <details class="calculator-disclosure"><summary>Sobre o cálculo</summary><p>${Number(this.result.monthly_withdrawal) > 0
                ? 'Saldo final = capital + aportes + juros gerados − retiradas. A retirada ocorre ao fim do mês, depois dos juros, e é limitada ao saldo disponível.'
                : 'Patrimônio final = capital inicial + aportes realizados + juros gerados.'}</p></details>
              ${Number(this.result.withdrawal_shortfall) > 0 ? html`<p class="message" role="status">Ficou faltando, no total, ${money(this.result.withdrawal_shortfall)} para atender às retiradas; cada uma foi limitada ao saldo disponível.</p>` : nothing}
` : nothing}
      </section>
      <section id="compound-evolution-chart" slot="chart" class="workspace-panel">${this.result?html`<evolution-chart .rows=${this.result.evolution}></evolution-chart>`:nothing}</section>
      <section slot="table" class="workspace-panel">${this.result?html`<results-table .rows=${this.result.evolution} .showWithdrawals=${Number(this.result.monthly_withdrawal) > 0}></results-table>`:nothing}</section>
      <div slot="history">      ${this.history.length
        ? html`<section class="panel history-panel">
            <div class="panel-heading"><h2>Histórico de simulações</h2></div>
            <div class="history-list">
              ${this.history.map(
                (item) =>
                  html`<div>
                    <time
                      >${new Date(item.created_at).toLocaleDateString(
                        "pt-BR",
                      )}</time
                    ><span>${item.months} meses</span
                    ><strong>${money(item.final_amount)}</strong>
                  </div>`,
              )}
            </div>
          </section>`
        : nothing}</div>
      </panel-workspace>`;
  }
}
