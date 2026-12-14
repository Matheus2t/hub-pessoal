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
          <span class="home-utility-icon" aria-hidden="true">🔗</span><strong>Links</strong>
        </span>`;

    return html`
      <h1 class="sr-only">Página inicial da 2T</h1>

      <section class="platform-areas" aria-label="Áreas principais">
        <a class="tool-card area-card area-calculators" href="#/calculadoras">
          <div class="area-card-top"><span class="area-category">Planejamento financeiro</span><span class="area-icon">${icon("calculator")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Calculadoras</h2></div>
            <svg class="area-preview calculator-preview" viewBox="0 0 240 150" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <g transform="translate(82 27) scale(.65)">
              <path class="preview-grid" d="M8 25H232M8 65H232M8 105H232M8 145H232" />
              <path class="preview-bars" d="M32 145V118M70 145V99M108 145V77M146 145V57M184 145V36M222 145V13" />
              <path class="preview-line" d="M8 131C58 128 72 111 112 96S173 54 232 18" />
              </g>
            </svg>
          </div>
          <div class="area-access"><span class="area-action">Explorar calculadoras</span></div>
        </a>

        <a class="tool-card area-card area-fixed-income" href="#/renda-fixa">
          <div class="area-card-top"><span class="area-category">Investimentos</span><span class="area-icon">${icon("wallet")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Renda Fixa</h2></div>
            <svg class="area-preview compact-preview" viewBox="0 0 200 92" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <g transform="translate(96 12) scale(.52)">
              <path class="preview-grid" d="M4 20H196M4 48H196M4 76H196" />
              <path class="fixed-income-area" d="M4 68C42 66 62 60 90 55S140 44 196 30L196 78H4Z" />
              <path class="fixed-income-bars" d="M24 78V68M58 78V65M92 78V58M126 78V49M160 78V39" />
              <path class="preview-line" d="M4 68C42 66 62 60 90 55S140 44 196 30" />
              <path class="preview-line preview-line-muted" d="M4 76C48 73 70 68 104 63S152 54 196 43" />
              <circle class="fixed-income-point" cx="90" cy="55" r="2.5" />
              <circle class="fixed-income-point" cx="196" cy="30" r="4" />
              </g>
            </svg>
          </div>
          <div class="area-access"><span class="area-action">Abrir Renda Fixa</span></div>
        </a>

        <a class="tool-card area-card area-learn" href="#/learn">
          <div class="area-card-top"><span class="area-category">Idiomas · EN / RU</span><span class="area-icon">${icon("layers")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Learn</h2></div>
            <svg class="area-preview compact-preview learn-preview" viewBox="0 0 200 92" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <g transform="translate(78 18) scale(.44)">
              <path class="preview-line" d="M12 16H78Q96 16 96 34V82Q82 71 65 71H12ZM188 16H122Q104 16 104 34V82Q118 71 135 71H188Z" />
              <path class="preview-grid" d="M24 34H70M24 47H70M24 60H58M130 34H176M130 47H176M130 60H164" />
              </g>
            </svg>
          </div>
          <div class="area-access"><span class="area-action">Continuar aprendendo</span></div>
        </a>

        <a class="tool-card area-card area-market" href="#/acoes">
          <div class="area-market-copy">
            <div class="area-card-top"><span class="area-category">Mercado · B3</span><span class="area-icon">${icon("chart")}</span></div>
            <div class="area-copy"><h2>Mercado de Ações</h2></div>
            <div class="area-access"><span class="area-action">Abrir mercado</span></div>
          </div>
          <svg class="area-preview market-preview" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path class="market-chart-grid" d="M12 24H940M12 56H940M12 88H940M12 120H940M12 152H940M12 184H940M12 216H940" />
            <path class="market-chart-grid-vertical" d="M12 16V232M175 16V232M338 16V232M501 16V232M664 16V232M827 16V232M940 16V232" />
            <path class="market-chart-volume" d="M40 232V212M96 232V204M152 232V218M208 232V196M264 232V211M320 232V201M376 232V219M432 232V194M488 232V208M544 232V198M600 232V215M656 232V189M712 232V206M768 232V196M824 232V212M880 232V184M936 232V200" />
            <path class="market-chart-area" d="M16 154L72 146L128 151L184 124L240 134L296 102L352 116L408 84L464 100L520 70L576 82L632 50L688 68L744 42L800 60L856 36L890 52L930 42L930 184L16 184Z" />
            <path class="market-chart-line" d="M16 154L72 146L128 151L184 124L240 134L296 102L352 116L408 84L464 100L520 70L576 82L632 50L688 68L744 42L800 60L856 36L890 52L930 42" />
            <path class="market-chart-guide" d="M930 42V232" />
            <circle class="market-chart-point" cx="930" cy="42" r="5" />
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
