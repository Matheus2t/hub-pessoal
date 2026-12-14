import { html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { LightElement, icon } from "../ui";
import { filterTools, getCategories, type Tool } from "../catalog";

@customElement("tool-card")
export class ToolCard extends LightElement {
  @property({ attribute: false }) tool!: Tool;
  render() {
    const tool = this.tool;
    return html`<a class="tool-card" href=${tool.href} aria-label=${tool.id === 'compound' ? 'Abrir calculadora' : `Abrir ${tool.name}`}>
      <span class="tool-card-icon" aria-hidden="true">${icon(tool.icon)}</span>
      <span class="tool-card-content">
        <span class="tool-card-category">${tool.category}</span>
        <h2>${tool.name}</h2>
      </span>
      <span class="tool-card-footer"><span>Abrir calculadora</span><span class="tool-arrow" aria-hidden="true">${icon("arrow")}</span></span>
    </a>`;
  }
}
@customElement("calculator-catalog")
export class CalculatorCatalog extends LightElement {
  @property() title = 'Calculadoras';
  @state() private search = '';
  @state() private category = 'Calculadoras';
  private clearSearch = () => {
    this.search = '';
    void this.updateComplete.then(() => this.querySelector<HTMLInputElement>("#calculator-search")?.focus());
  };
  render() {
    const found = filterTools(this.category, this.search);
    const categories = getCategories();
    return html`<section class="home-intro"><h1>${this.title}</h1><div class="catalog-search"><label class="sr-only" for="calculator-search">Buscar calculadora</label><div class="catalog-search-field"><span class="catalog-search-icon" aria-hidden="true">${icon("search")}</span><input id="calculator-search" type="search" placeholder="Nome, categoria ou descrição" .value=${this.search} @input=${(event: Event) => this.search = (event.target as HTMLInputElement).value}><button type="button" class="catalog-search-clear" aria-label="Limpar busca" ?hidden=${!this.search} @click=${this.clearSearch}>${icon("close")}</button></div></div></section>
      ${categories.length > 2 ? html`<div class="category-filters" role="group" aria-label="Filtrar por categoria">${categories.map(category => html`<button type="button" class="button secondary" aria-pressed=${this.category === category} @click=${() => this.category = category}>${category}</button>`)}</div>` : ''}
      <section class="tool-collection" aria-label="Calculadoras disponíveis">
        ${found.map(
          (tool) =>
            html`<tool-card .tool=${tool}></tool-card>`,
        )}
        ${found.length ? '' : html`<p role="status">Nenhuma calculadora encontrada.</p>`}
      </section> `;
  }
}
