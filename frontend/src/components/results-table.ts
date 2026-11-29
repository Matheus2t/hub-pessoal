import { html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { LightElement, money, icon } from "../ui";
import type { EvolutionRow } from "../types";
import "./year-navigation";
@customElement("results-table")
export class ResultsTable extends LightElement {
  @property({ attribute: false }) rows: EvolutionRow[] = [];
  @property({ attribute: false }) showWithdrawals = false;
  @state() private page = 0;
  protected willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has("rows")) this.page = 0;
  }
  render() {
    const count = 12,
      pages = Math.ceil(this.rows.length / count),
      rows = this.rows.slice(this.page * count, (this.page + 1) * count),
      showWithdrawals = this.showWithdrawals || this.rows.some((row) => Number(row.withdrawal ?? 0) > 0);
    return html`<details class="panel results-details">
      <summary>
        <span class="summary-title">Ver evolução mês a mês</span>
        <span class="summary-count">${this.rows.length} ${this.rows.length === 1 ? "mês" : "meses"}</span>
        <span class="details-chevron">${icon("chevron")}</span>
      </summary>
      <div
        class="table-scroll"
        tabindex="0"
        role="region"
        aria-label="Evolução mensal, role horizontalmente para ver todas as colunas"
      >
        <table>
          <caption class="sr-only">
            Evolução mensal do investimento em reais
          </caption>
          <thead>
            <tr>
              <th scope="col">Mês</th>
              <th scope="col">Aporte</th>
              ${showWithdrawals ? html`<th scope="col">Retirada</th>` : nothing}
              <th scope="col">Juros do período</th>
              <th scope="col">Total investido</th>
              <th scope="col">Saldo acumulado</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(
              (row) =>
                html`<tr>
                  <th scope="row">${String(row.month).padStart(2, "0")}</th>
                  <td>${money(row.deposit)}</td>
                  ${showWithdrawals ? html`<td>${money(row.withdrawal ?? 0)}</td>` : nothing}
                  <td class="positive-text">${money(row.interest)}</td>
                  <td>${money(row.invested)}</td>
                  <td class="balance-cell">${money(row.balance)}</td>
                </tr>`,
            )}
          </tbody>
        </table>
      </div>
      <year-navigation .year=${this.page + 1} .years=${Math.max(1, pages)}
        @year-change=${(event: CustomEvent<number>) => this.page = event.detail - 1}></year-navigation>
    </details>`;
  }
}
