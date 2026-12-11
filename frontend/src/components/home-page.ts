import { html } from "lit";
import { customElement } from "lit/decorators.js";
import { LightElement, icon } from "../ui";
import { linkResolverPreviewEnabled } from "../utilities/flags";

@customElement("home-page")
export class HomePage extends LightElement {
  render() {
    const resolverAvailable = linkResolverPreviewEnabled();
    const resolver = resolverAvailable
      ? html`<a class="home-call home-utility-card home-resolver-entry" href="#/utilitarios/desencurtador" aria-label="Desencurtador de links">
          <span class="home-utility-icon" aria-hidden="true">🔗</span><strong>Links</strong>
        </a>`
      : html`<span class="home-call home-utility-card home-resolver-entry home-resolver-entry--pending" aria-label="Links, em preparação">
          <span class="home-utility-icon" aria-hidden="true">🔗</span><strong>Links</strong><span class="home-utility-status">Em breve</span>
        </span>`;

    return html`
      <h1 class="sr-only">Página inicial da 2T</h1>

      <section class="platform-areas" aria-label="Áreas principais">
        <a class="tool-card area-card area-calculators" href="#/calculadoras">
          <div class="area-card-top"><span class="area-category">Planejamento financeiro</span><span class="area-icon">${icon("calculator")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Calculadoras</h2></div>
            <svg class="area-preview calculator-preview" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
              <path class="preview-grid" d="M8 25H232M8 65H232M8 105H232M8 145H232" />
              <path class="preview-bars" d="M32 145V118M70 145V99M108 145V77M146 145V57M184 145V36M222 145V13" />
              <path class="preview-line" d="M8 131C58 128 72 111 112 96S173 54 232 18" />
            </svg>
          </div>
          <div class="area-access"><span class="area-action">Explorar calculadoras</span></div>
        </a>

        <a class="tool-card area-card area-fixed-income" href="#/renda-fixa">
          <div class="area-card-top"><span class="area-category">Investimentos</span><span class="area-icon">${icon("wallet")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Renda Fixa</h2><p>Compare CDB, LCI, LCA e Tesouro em cenários claros.</p></div>
            <svg class="area-preview compact-preview" viewBox="0 0 200 92" aria-hidden="true" focusable="false">
              <path class="preview-grid" d="M4 20H196M4 48H196M4 76H196" />
              <path class="preview-line" d="M4 72C42 68 56 62 84 58S130 44 196 16" />
              <path class="preview-line preview-line-muted" d="M4 76C48 72 68 67 96 64S143 53 196 37" />
            </svg>
          </div>
          <div class="area-access"><span class="area-action">Abrir Renda Fixa</span></div>
        </a>

        <a class="tool-card area-card area-learn" href="#/learn">
          <div class="area-card-top"><span class="area-category">Idiomas · EN / RU</span><span class="area-icon">${icon("layers")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Learn</h2></div>
            <svg class="area-preview compact-preview learn-preview" viewBox="0 0 200 92" aria-hidden="true" focusable="false">
              <path class="preview-line" d="M12 16H78Q96 16 96 34V82Q82 71 65 71H12ZM188 16H122Q104 16 104 34V82Q118 71 135 71H188Z" />
              <path class="preview-grid" d="M24 34H70M24 47H70M24 60H58M130 34H176M130 47H176M130 60H164" />
            </svg>
          </div>
          <div class="area-access"><span>Inglês e russo</span><span class="area-action">Continuar aprendendo</span></div>
        </a>

        <a class="tool-card area-card area-market" href="#/acoes">
          <div class="area-market-copy">
            <div class="area-card-top"><span class="area-category">Mercado · B3</span><span class="area-icon">${icon("chart")}</span></div>
            <div class="area-copy"><h2>Mercado de Ações</h2></div>
            <div class="area-access"><span class="area-action">Abrir mercado</span></div>
          </div>
          <svg class="area-preview market-preview" viewBox="0 0 480 170" aria-hidden="true" focusable="false">
            <rect class="market-chart-surface" x="0.5" y="0.5" width="479" height="169" />
            <path class="market-chart-grid" d="M36 25H464M36 52H464M36 79H464M36 106H464M36 133H464" />
            <path class="market-chart-grid-vertical" d="M36 20V133M143 20V133M250 20V133M357 20V133M464 20V133" />
            <path class="market-chart-volume" d="M58 160V145M88 160V138M118 160V150M148 160V132M178 160V143M208 160V136M238 160V147M268 160V130M298 160V141M328 160V134M358 160V145M388 160V128M418 160V137M448 160V124" />
            <path class="market-chart-area" d="M38 100C54 99 62 87 78 89S102 99 118 78S142 64 158 73S182 83 198 65S222 52 238 58S262 71 278 50S302 39 318 46S342 58 358 39S382 30 398 37S430 43 462 23V133H38Z" />
            <path class="market-chart-line" d="M38 100C54 99 62 87 78 89S102 99 118 78S142 64 158 73S182 83 198 65S222 52 238 58S262 71 278 50S302 39 318 46S342 58 358 39S382 30 398 37S430 43 462 23" />
            <path class="market-chart-guide" d="M462 20V133" />
            <circle class="market-chart-point" cx="462" cy="23" r="4" />
          </svg>
        </a>
      </section>

      <section class="home-utilities" aria-label="Atalhos">
        <h2>Atalhos</h2>
        <nav class="home-utility-links" aria-label="Atalhos rápidos">
          <a class="home-call home-utility-card" href="#/call" aria-label="Call">
            <span class="home-utility-icon" aria-hidden="true">💬</span><strong>Call</strong>
          </a>
          <a class="home-call home-utility-card home-games-entry" href="#/games" aria-label="Games">
            <span class="home-utility-icon" aria-hidden="true">🎮</span><strong>Games</strong>
          </a>
          ${resolver}
        </nav>
      </section>`;
  }
}
