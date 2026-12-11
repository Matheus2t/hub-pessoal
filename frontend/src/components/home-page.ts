import { html } from "lit";
import { customElement } from "lit/decorators.js";
import { LightElement, icon } from "../ui";
import { tools } from "../catalog";
import { linkResolverPreviewEnabled } from "../utilities/flags";

@customElement("home-page")
export class HomePage extends LightElement {
  render() {
    const resolverAvailable = linkResolverPreviewEnabled();
    const calculatorCount = tools.filter((tool) => tool.category === "Calculadoras").length;
    const resolver = resolverAvailable
      ? html`<a class="home-call home-utility-card home-resolver-entry" href="#/utilitarios/desencurtador">
          <span class="home-utility-copy"><strong>Desencurtador de Links</strong><span>Acessar ferramenta de links</span></span>
          <span class="home-utility-arrow">${icon("arrow")}</span>
        </a>`
      : html`<span class="home-call home-utility-card home-resolver-entry home-resolver-entry--pending" aria-label="Desencurtador de Links em preparação">
          <span class="home-utility-copy"><strong>Desencurtador de Links</strong><span>Em preparação</span></span>
        </span>`;

    return html`
      <h1 class="sr-only">Página inicial da 2T</h1>

      <section class="platform-areas" aria-label="Áreas principais">
        <a class="tool-card area-card area-calculators" href="#/calculadoras">
          <div class="area-card-top"><span class="area-category">Planejamento financeiro</span><span class="area-icon">${icon("calculator")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Calculadoras</h2><p>Explore juros, parcelas, metas e cenários para decidir com mais clareza.</p></div>
            <svg class="area-preview calculator-preview" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
              <path class="preview-grid" d="M8 25H232M8 65H232M8 105H232M8 145H232" />
              <path class="preview-bars" d="M32 145V118M70 145V99M108 145V77M146 145V57M184 145V36M222 145V13" />
              <path class="preview-line" d="M8 131C58 128 72 111 112 96S173 54 232 18" />
            </svg>
          </div>
          <div class="area-access"><span>${calculatorCount} ferramentas disponíveis</span><span class="area-action">Explorar calculadoras</span></div>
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
          <div class="area-access"><span>Projeções líquidas e comparação</span><span class="area-action">Abrir Renda Fixa</span></div>
        </a>

        <a class="tool-card area-card area-learn" href="#/learn">
          <div class="area-card-top"><span class="area-category">Idiomas · EN / RU</span><span class="area-icon">${icon("layers")}</span></div>
          <div class="area-content">
            <div class="area-copy"><h2>Learn</h2><p>Vocabulário, leitura e prática para avançar no seu ritmo.</p></div>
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
            <div class="area-copy"><h2>Mercado de Ações</h2><p>Empresas, indicadores e gráficos em uma visão organizada.</p></div>
            <div class="area-access"><span>Explore empresas e dados</span><span class="area-action">Abrir mercado</span></div>
          </div>
          <svg class="area-preview market-preview" viewBox="0 0 400 140" aria-hidden="true" focusable="false">
            <path class="preview-grid" d="M4 18H396M4 46H396M4 74H396M4 102H396M4 130H396" />
            <path class="preview-grid-vertical" d="M62 14V130M108 14V130M154 14V130M200 14V130M246 14V130M292 14V130M338 14V130" />
            <path class="preview-volume" d="M32 130V116M78 130V108M124 130V120M170 130V104M216 130V113M262 130V109M308 130V118M354 130V106" />
            <path class="preview-wicks" d="M32 26V82M78 20V68M124 38V91M170 24V76M216 15V64M262 20V58M308 10V61M354 7V45" />
            <rect class="preview-candle-positive" x="27" y="39" width="10" height="25" />
            <rect class="preview-candle-negative" x="73" y="30" width="10" height="20" />
            <rect class="preview-candle-positive" x="119" y="52" width="10" height="24" />
            <rect class="preview-candle-positive" x="165" y="36" width="10" height="23" />
            <rect class="preview-candle-negative" x="211" y="24" width="10" height="20" />
            <rect class="preview-candle-positive" x="257" y="29" width="10" height="17" />
            <rect class="preview-candle-positive" x="303" y="19" width="10" height="23" />
            <rect class="preview-candle-positive" x="349" y="15" width="10" height="16" />
          </svg>
        </a>
      </section>

      <section class="home-utilities" aria-label="Outras ferramentas da 2T">
        <h2>Mais da 2T</h2>
        <nav class="home-utility-links" aria-label="Acessos rápidos">
          <a class="home-call home-utility-card" href="#/call">
            <span class="home-utility-copy"><strong>Call</strong><span>Salas e chamadas</span></span>
            <span class="home-utility-arrow">${icon("arrow")}</span>
          </a>
          <a class="home-call home-utility-card home-games-entry" href="#/games">
            <span class="home-utility-copy"><strong>Games</strong><span>Jogos e desafios</span></span>
            <span class="home-utility-arrow">${icon("arrow")}</span>
          </a>
          ${resolver}
        </nav>
      </section>`;
  }
}
