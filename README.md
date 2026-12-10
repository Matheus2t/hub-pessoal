# 2T

2T — Ferramentas. Plataforma de utilidades digitais com um catálogo de 12 calculadoras financeiras. Site oficial: `matheus2t.com.br`.

## Mercado de Ações V1.1

Área em `#/acoes` e detalhe em `#/acoes/ITUB4`, com busca local, Tickers e Symbol Overview oficiais do TradingView. Cotações e gráficos são exibidos exclusivamente nos widgets, com marca preservada e atraso de 15 minutos conforme a cobertura B3 anunciada pelo provedor. A 2T não extrai preços. A integração brapi permanece preservada e **bloqueada para distribuição pública**. Veja [provedores, configuração, licenciamento, manutenção e inspeção real](docs/market.md).

## Calculadoras financeiras

As 12 ferramentas pertencem à categoria `Calculadoras`, selecionada inicialmente. As categorias dos filtros são derivadas do catálogo e ordenadas automaticamente; `Todas` é sempre o último filtro e não restringe a categoria. A área das calculadoras usa cores acromáticas nos dois temas. No Mercado de Ações, os widgets oficiais preservam a marca e as cores financeiras do provedor. Os tokens da 2T estão centralizados em `_tokens.scss`.

A página inicial `#/` apresenta quatro calculadoras em destaque e o acesso ao Mercado de Ações. O cabeçalho oferece Início, Calculadoras e Ações, além do tema. `#/calculadoras` abre o catálogo completo e `#/ferramentas` redireciona ao início. As rotas individuais incluem navegação de retorno. Layout (`app-shell`), início (`home-page`), catálogo reutilizável (`calculator-catalog`) e ferramentas continuam separados. Os estilos de início estão em `_home.scss`, os de layout em `_layout.scss`, os financeiros em `_finance.scss` e o refinamento de tabelas/gráficos em `_compact.scss`.

Catálogo com busca: juros compostos (`#/calculadora`), juros simples (`#/juros-simples`), Meta de investimento (`#/meta-investimento`), financiamentos PRICE (`#/price`) e SAC (`#/sac`), Aposentadoria (`#/aposentadoria`), Aluguel x Financiamento (`#/aluguel-vs-financiamento`), Amortização (`#/amortizacao`), Custo CLT (`#/custo-clt`), CDI x Dólar (`#/cdi-vs-dolar`), IPCA e Inflação (`#/ipca`) e Empréstimo privado (`#/emprestimo-privado`). Regras financeiras e limitações estão documentadas em [docs/finance.md](docs/finance.md). Os endpoints de cálculo não exigem banco; o endpoint de juros compostos preserva a persistência opcional.

Pesquisa, diagnóstico, prioridades, fórmulas, convenções de arredondamento e limitações estão em [docs/finance.md](docs/finance.md). A fonte IBM Plex Sans é carregada pelo Google Fonts com `display=swap` e fallback local; não bloqueia o uso das ferramentas caso o serviço de fontes esteja indisponível.

## Tecnologias
Frontend: Lit, TypeScript, SCSS e esbuild. Backend: Python, FastAPI e Pydantic. Persistência: MySQL, SQLAlchemy e Alembic. Testes: Pytest e Playwright.

## Configuração
Requisitos: Node.js 20+, Python 3.11+ e Docker Desktop.

```powershell
Copy-Item backend/.env.example backend/.env
docker compose up -d db
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
alembic -c backend/alembic.ini upgrade head
```

Execute a API com `uvicorn app.main:app --app-dir backend --reload` e o frontend com `npm install` seguido de `npm run dev`. Acesse http://localhost:3000.

## Vercel

O frontend é gerado em `dist/` e a API FastAPI usa `api/index.py` como função Python. O `vercel.json` instala dependências Python e Node, executa o build existente e preserva a montagem de arquivos estáticos no FastAPI. A calculadora pública funciona sem `DATABASE_URL`. Para ativar persistência futuramente, use um MySQL externo com TLS/SSL e mantenha `PUBLIC_HISTORY_ENABLED=false`. Migrações Alembic são manuais e não são executadas pela função.

```powershell
pytest backend/tests
```

O limite de período é de 1 a 600 meses. Os aportes acontecem ao final de cada mês, depois da aplicação dos juros.

Sem `DATABASE_URL`, a API ainda calcula e retorna a simulação, mas não grava histórico. Quando `DATABASE_URL` está configurada localmente, as simulações são persistidas no MySQL. Em Vercel, o histórico compartilhado permanece desativado.

## Frontend e testes de navegador

A identidade visual usa preto, branco e cinzas neutros, com navegação horizontal, hierarquia editorial e tipografia serifada em títulos selecionados. Os resultados e as séries do gráfico se distinguem por escala, rótulos e traçado contínuo/tracejado, sem depender de cor. O tema claro usa a mesma hierarquia sobre uma base clara neutra.

Os componentes Lit usam Light DOM deliberadamente: o SCSS compartilhado alcança todos os elementos, sem atravessar Shadow DOM. Tokens semânticos e temas estão em `frontend/styles/_tokens.scss`; regras por área ficam nos demais módulos SCSS. As ferramentas disponíveis estão centralizadas em `frontend/src/catalog.ts`. A navegação usa hash e preserva os caminhos de estáticos e `/api/*` do deploy.

O tema respeita a preferência do sistema quando não existe escolha salva. A escolha manual usa apenas `localStorage['2t:theme']`, aplicada antes do CSS para evitar flashes.

```powershell
npm run typecheck
npm run build
$env:PYTHONPATH='backend'
python -m pytest -q backend/tests
# Em outro terminal, para testar sem persistência:
$env:DATABASE_URL=''
$env:VERCEL='1'
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8123
# No terminal dos testes (Edge instalado):
npm run test:e2e
```

Playwright valida HTTP/MIME dos estáticos, cálculo real pela API, navegação, temas, menu móvel, ausência de overflow, gráfico, tabela, loading e falhas da API nas larguras 1920, 1366, 768, 390 e 320 px. As capturas ficam em `test-results/` (ignorado pelo Git). Para Chromium instalado pelo Playwright, defina `PW_CHANNEL=chromium`. `BASE_URL` permite validar um deploy autorizado.

## 2T Learn — documentação para o próximo incremento Codex

- [Aula-piloto: fechamento editorial interno](docs/learn-pilotos-fechamento-editorial.md)
- [Evidências e regras de avaliação consolidadas](docs/learn-evidencias-consolidadas.md)
- [Especificação técnica do próximo incremento Codex](docs/learn-codex-kickoff-v1.md)
- [Manifesto de prontidão das unidades](frontend/public/learn/pedagogy-v1/readiness-manifest.json)
- Verificações completas de handoff: `npm run learn:validate-readiness`.

**Apenas preparado para protótipo técnico desativado.** Revisão linguística independente e testes com aprendizes são obrigatórios antes de liberar aulas a usuários.

## 2T Learn — reconstrução pedagógica

A nova metodologia de Inglês/Russo segue as etapas 1–7 do plano de evolução: fundamentos, currículo, personalização, aulas-piloto, consolidação, validação e expansão.

- [Fundamentação pedagógica e critérios de avaliação](docs/learn-pedagogia-v1.md)
- [Inventário existente e proposta curricular independente por idioma](docs/learn-inventario-curricular.md)
- [Currículos de Inglês/Russo e unidades-piloto mapeadas](docs/learn-curriculo-v1.md)
- [Diagnóstico inicial por competências e critérios de avaliação](docs/learn-diagnostico-v1.md)
- [Tarefas de diagnóstico e política de feedback](docs/learn-diagnostico-feedback-v1.md)
- [Auditoria didática e melhorias das unidades-piloto](docs/learn-auditoria-didatica-v1.md)
- [Rastreabilidade do catálogo existente por competência](docs/learn-rastreabilidade-v1.md)
- [Leitura contextual e avaliação independente](docs/learn-leitura-e-avaliacao-v1.md)
- [Curadoria de materiais para as aulas-piloto](docs/learn-curadoria-pilotos-v1.md)
- [Rubricas específicas para escrita e transferência nas aulas-piloto](docs/learn-rubricas-pilotos-v1.md)
- [Protocolo de retenção e transferência com tarefas diferidas](docs/learn-retencao-transferencia-v1.md)
- [Integridade dos diagnósticos e prevenção de acertos por posição](docs/learn-integridade-diagnostico-v1.md)
- [Handoff técnico e critérios para o Codex](docs/learn-handoff-codex.md)
- Auditoria reprodutível de catálogos: `npm run learn:audit` (somente leitura).
- Validação das propostas curriculares: `npm run learn:validate-pedagogy` (somente leitura).
- Verificação das rubricas e tarefas de diagnóstico: `npm run learn:validate-diagnostics` (somente leitura).
- Auditoria de repetição de questões e feedback genérico: `npm run learn:quality-audit` (somente leitura).
- Inspeção de vínculos e itens ainda não classificados: `npm run learn:coverage` (somente leitura).
- Validação de guias de leitura e isolamento dos diagnósticos: `npm run learn:validate-reading` (somente leitura).
- Decisões editoriais sobre os materiais dos pilotos: `npm run learn:validate-curation` (somente leitura).

Não confundir exercícios completados com proficiência CEFR. Histórico, backups e funcionamento do Learn atual devem ser preservados até a validação pedagógica das unidades-piloto.

## GitHub

Repositório existente: https://github.com/Matheus2t/hub-pessoal — branch `main`, com deploy automático no projeto Vercel existente.
