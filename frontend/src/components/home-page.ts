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
            <svg class="area-preview compact-preview fixed-income-preview" viewBox="0 0 140 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
              <g class="fixed-income-art" transform="translate(0 1)">
                <path class="fixed-income-note-back" d="M44 19H106V68H44Z" />
                <path class="fixed-income-note" d="M32 14H94V63H32Z" />
                <path class="fixed-income-note-heading" d="M32 14H94V26H32Z" />
                <text class="fixed-income-note-caption" x="39" y="22">TÍTULO</text>
                <text class="fixed-income-note-code" x="40" y="41">CDB</text>
                <path class="fixed-income-note-rule" d="M40 48H67M40 54H61" />
                <circle class="fixed-income-seal" cx="81" cy="43" r="8" />
                <path class="fixed-income-seal-mark" d="M78 43H84M81 40V46" />
                <path class="fixed-income-timeline" d="M20 82H120" />
                <path class="fixed-income-coupon-stem" d="M24 75V82M54 75V82M84 75V82M116 70V82" />
                <circle class="fixed-income-coupon" cx="24" cy="82" r="3" />
                <circle class="fixed-income-coupon" cx="54" cy="82" r="3" />
                <circle class="fixed-income-coupon" cx="84" cy="82" r="3" />
                <circle class="fixed-income-coupon fixed-income-coupon--maturity" cx="116" cy="82" r="5" />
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
          <svg class="area-preview market-preview" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
            <g class="market-candles">
              <text class="market-candle-mark" x="160" y="18" text-anchor="middle">B3</text>
              <path class="market-candle-grid" d="M28 40H292M28 74H292M28 108H292" />
              <path class="market-candle-wick" d="M52 43V82M88 31V70M124 51V94M160 36V78M196 28V64M232 46V89M268 34V73" />
              <path class="market-candle-body" d="M46 54H58V69H46ZM82 43H94V58H82ZM118 63H130V82H118ZM154 48H166V66H154ZM190 38H202V54H190ZM226 59H238V76H226ZM262 45H274V62H262Z" />
              <path class="market-candle-body--solid" d="M46 54H58V69H46ZM118 63H130V82H118ZM190 38H202V54H190ZM262 45H274V62H262Z" />
              <path class="market-candle-volume" d="M52 130V120M88 130V116M124 130V123M160 130V112M196 130V118M232 130V114M268 130V121" />
            </g>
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

