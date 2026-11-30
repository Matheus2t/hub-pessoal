# Mercado de Ações V1.2 — Catálogo e pesquisa

## V2 — Análise Financeira 2T

Camada própria offline baseada exclusivamente na CVM, inicialmente ITUB4, PETR4, VALE3, WEGE3 e TOTS3. A análise abre nas páginas individuais, com visão financeira, resultados, balanço, fluxo e indicadores; gráficos acessíveis usam os JSON oficiais normalizados, sem valores dos widgets. Comparação em `#/acoes/comparar`, com exercício comum e deduplicação de emissor. Cobertura/limitações e recebimento/versão do documento são exibidos. Não há múltiplos de mercado nem dívida líquida estimada. Pipeline, fórmulas, licença, amostras de conferência e atualização semanal para revisão em [financial-pipeline.md](financial-pipeline.md). As integrações existentes permanecem preservadas.

## Etapas 2 e 3 — panorama, análise e empresas

Panorama sob demanda em `#/acoes`: Market Overview oficial, com `BMFBOVESPA:IBOV` (índice, fora do catálogo) e grupos Bancos, Energia e commodities, Indústria e consumo. São nove instrumentos selecionados, não rankings da bolsa. O formato atual oferece modo market-movers com padrão US, mas não foi confirmada cobertura B3 para rankings: nenhuma lista de altas/baixas/volume foi publicada.

Integração atual: módulos oficiais `/w/br/tv-market-overview.js`, `/w/br/tv-advanced-chart.js` e `/w/br/tv-company-profile.js` em widgets.tradingview-widget.com. Configuração por atributos públicos: `symbol-sectors` com sectionName/symbols, `symbol`, `theme`, `show-drawing-toolbar`, `show-date-ranges`, `interval`. Consulte [panorama](https://www.tradingview.com/widget-docs/widgets/watchlists/market-overview/), [Advanced Chart](https://www.tradingview.com/widget-docs/widgets/charts/advanced-chart/) e [perfil](https://www.tradingview.com/widget-docs/widgets/symbol-details/company-profile/). Gráfico simples continua padrão; avançado tem candles, volume, indicadores, desenho e períodos do fornecedor. Apenas um gráfico fica montado. Nenhum conteúdo interno é modificado.

Sobre a empresa e Fundamentos abrem sob demanda, um por vez, com links externos para ausência de cobertura. Fundamental Data usa o [iframe oficial](https://www.tradingview.com/widget-docs/widgets/symbol-details/fundamental-data/) via embed-widget-financials.js, locale br. Em telas estreitas o painel possui rolagem interna para preservar os nomes dos indicadores. Perfil usa altura do conteúdo. Até quatro empresas relacionadas vêm exclusivamente do mesmo setor local, excluindo o ativo atual; são links de navegação.

Cobertura visual real verificada em ITUB4, PETR4, VALE3, WEGE3 e TOTS3: identificação, descrição e setor/indústria, demonstrativos e indicadores. Foram vistos valor de mercado, P/VP (P/B), receita, margens, fluxo de caixa e ROE. P/L aparece em vários ativos, mas estava ausente em WEGE3. Existem outros campos ausentes por empresa; dividend yield e endividamento não são prometidos. Períodos AF/TTM/trimestrais permanecem identificados pelo widget, sem normalização própria. Perfil de TOTS3 apresentou descrição em inglês apesar do locale br. Não há promessa de cobertura integral para as 52 empresas.

Scripts dos módulos carregam uma vez por documento. Componentes são descartados ao fechar/trocar seção, ticker ou gráfico; montagens obsoletas são ignoradas. Tema recria a incorporação. Panorama recolhido evita carga inicial; perfil/fundamentos não carregam antes da interação. A montagem estrutural não comprova dados: a validação inclui capturas reais. CSP existente cobre os novos hosts oficiais sem ampliação de origens. brapi continua bloqueada, sem alterações de backend, chaves ou custos; atribuições e aviso de atraso são preservados.

Validação: typecheck/build, 47 testes Python, testes Playwright de regressão e montagem sob demanda, capturas reais dos cinco ativos, Ibovespa e Advanced Chart; inspeção de desktop, tablet e celular e dos dois temas. Revalidar cobertura e traduções ao atualizar os widgets. Não copiar dados dos iframes nem apresentar campos ausentes como zero.

## Etapa 1 — catálogo local

52 ações (48 adicionadas), em 13 setores. Cada entrada de `frontend/src/market-catalog.ts` contém ticker, empresa, setor e símbolo BMFBOVESPA. A busca ignora caixa/acentos e combina setor e ordenação por ticker ou empresa. Sugestões limitadas a oito itens; setas selecionam, Enter abre e Escape fecha. A lista completa reflete os filtros e informa a quantidade encontrada. Limpar remove a pesquisa e preserva o setor.

Códigos e identidades revisados em 30/10/2026 nas listagens oficiais [ações brasileiras](https://www.tradingview.com/markets/stocks-brazil/market-movers-all-stocks/) e [maiores empresas](https://www.tradingview.com/markets/stocks-brazil/market-movers-large-cap/). Foram usados códigos atuais, como AXIA3 e EMBJ3, em vez de ELET3 e EMBR3. Setores são agrupamentos editoriais locais, não uma taxonomia oficial da B3. Para manutenção, revisar listagem, mudanças de ticker e o widget incorporado antes de alterar o catálogo; a cobertura externa pode mudar.

O Tickers mantém somente os quatro destaques originais via `featuredStocks`, evitando carregar 52 cotações na página. Todas as entradas usam a página individual existente e o mesmo Symbol Overview. Não há pesquisa remota, novos widgets ou alterações no backend/brapi.

## Interface pública e provedores separados

`#/acoes` usa busca local por código/nome e o **Tickers** oficial; `#/acoes/ITUB4` (e os demais códigos do catálogo) usa **Symbol Overview**, sempre com prefixo `BMFBOVESPA:`. Para ampliar, acrescente a identidade e confirme a cobertura real antes de publicar. Códigos desconhecidos recebem mensagem local; a ausência no catálogo não significa que a empresa não existe na bolsa.

Nenhum valor de mercado é lido, extraído, armazenado ou replicado pela 2T. Preço, variação, períodos, tooltip e histórico pertencem ao widget e são exibidos por ele. Os cards de navegação mostram apenas ticker/nome. A interface não chama `/api/market/*`, nem precisa de token, banco ou plano pago.

### Incorporação oficial

- [Tickers](https://www.tradingview.com/widget-docs/widgets/tickers/tickers/): Web Component `tv-tickers`, módulo oficial `https://widgets.tradingview-widget.com/w/br/tv-tickers.js`, carregado uma vez por documento, somente ao entrar na área. Orientação vertical em telas estreitas, horizontal nas demais. Links de símbolos usam `symbol-url` e o evento documentado `tv-link-open`; as marcas e atribuições mantêm seus destinos.
- [Symbol Overview](https://www.tradingview.com/widget-docs/widgets/charts/symbol-overview/): script oficial `https://s3.tradingview.com/external-embedding/embed-widget-symbol-overview.js`, com configuração JSON e iframe gerado pelo TradingView. São oferecidos 1 dia, 1 mês, 3 meses, 1 ano, 5 anos e todo o histórico disponível, respeitando o que a fonte entregar. Locale `br`; dimensões relativas dentro de um contêiner com altura definida. Fundo e tema configurados pelas opções oficiais, sem alterações dentro do iframe.
- `tradingview-widget.ts` encapsula os dois formatos: observa tema e largura, limpa iframe, observers, eventos e timers ao sair, descarta montagens assíncronas antigas e apresenta fallback/repetição em falhas de script/timeout. A definição do módulo Tickers fica compartilhada; os dados/conexões pertencem ao provedor. O tema recria o Overview para seguir sua API de incorporação.
- A marca interna e a atribuição externa são preservadas. Não há overlays que cubram o gráfico, filtros CSS que alterem logos ou manipulação de shadow roots. São usados apenas os tokens CSS públicos de tipografia/cores e opções documentadas.

### Dados, atraso e condições

O [anúncio oficial da B3 nos widgets](https://www.tradingview.com/blog/en/b3-data-available-in-tradingview-widgets-41743/) informa disponibilidade gratuita com atraso de **15 minutos**. A [cobertura atual](https://www.tradingview.com/widget-docs/markets/mexico-south-america/) confirma B3 atrasada. A interface informa esse atraso e não promete tempo real, disponibilidade contínua ou precisão garantida. A informação exibida pelo próprio widget prevalece se o provedor mudar a cobertura. Planos pagos pessoais não liberam dados diferentes para embeds.

Widgets são [gratuitos com a marca padrão](https://www.tradingview.com/widget/), sujeitos aos [termos do TradingView](https://www.tradingview.com/policies/). Isso não autoriza criar um proxy/API de preços, extrair dados ou remover a atribuição. O [FAQ de dados](https://www.tradingview.com/widget-docs/faq/data/) explica que alguns símbolos podem ser exclusivos do site TradingView. Há aviso e link de consulta externa para esse caso; a 2T não tenta contornar restrições nem substituir dados por números fictícios. Bloqueadores, rede corporativa e indisponibilidade externa podem impedir a incorporação.

### CSP e manutenção

A CSP em `frontend/index.html` limita scripts/frames ao próprio site e aos hosts oficiais usados: `s3.tradingview.com`, `widgets.tradingview-widget.com` e `www.tradingview-widget.com`. Logos usam `s3-symbol-logo.tradingview.com`; Google Fonts continua autorizado para IBM Plex Sans. O connect-src inclui localhost:8000 apenas para o desenvolvimento já existente. Os documentos externos dos widgets mantêm suas próprias políticas. Não são liberados curingas de domínios, unsafe-eval ou scripts inline genéricos; o bootstrap de tema existente tem hash SHA-256 específico (recalcular se seu conteúdo mudar). Estilos inline são necessários ao embed oficial e aos componentes existentes.

Testes de adapter usam stubs sem valores de mercado; não comprovam dados reais. Para inspeção externa sem mocks: com o servidor local ativo em 8123, execute `$env:TV_LIVE='1'; npm run test:e2e -- frontend/tests/tradingview-live.spec.ts`. Para o domínio publicado, defina também `$env:BASE_URL='https://matheus2t.com.br'`. Esse teste captura os quatro símbolos, três meses e mobile/tema claro, verifica console, estrutura e ausência de chamadas à brapi. **Revise também as capturas:** iframe ou canvas existente, isoladamente, não prova exibição de cotação. O teste não lê preços de dentro dos widgets. Remova `TV_LIVE` para a suíte padrão, que não depende da disponibilidade do serviço externo.

## Integração brapi preservada (V1)

O backend, token, cache, validações e testes Python da V1 permanecem preservados. `MARKET_DATA_PUBLIC_ENABLED` continua **false**, independentemente da integração TradingView. O componente antigo foi guardado em `brapi-market-page.ts`, sem importação no bundle público ou rota pública; `stock-chart.ts` também foi mantido. As instruções abaixo referem-se à API brapi legada em desenvolvimento. Sua liberação pública continua condicionada a licenciamento separado; os widgets não a autorizam.

## Publicação condicionada ao licenciamento

Em 30/10/2026 foram consultados os [termos da brapi](https://brapi.dev/legal/terms-of-use), a [FAQ comercial](https://brapi.dev/faq/posso-usar-a-brapi-para-construir-um-app-comercial-ou-para-minha-empresa), os [termos da B3](https://www.b3.com.br/pt_br/termos-de-uso-e-protecao-de-dados/termos-de-uso/) e a [política de consumo de Market Data](https://www.b3.com.br/data/files/0D/97/1F/B7/4CCFF91094DCD8F9AC094EA8/Politica%20de%20Consumo%20de%20Market%20Data%20B3%20V1.1.pdf).

Os termos da brapi restringem redistribuição e wrappers públicos. A FAQ admite integração respeitando termos, mas não constitui autorização inequívoca para distribuir cotações neste site. As regras da B3 também exigem avaliar a licença correspondente. Portanto **a distribuição pública fica desativada**. É necessário obter confirmação escrita da brapi e esclarecer a cobertura/licença B3 antes de habilitá-la. Não foi contratado serviço nem enviada solicitação em nome do usuário.

No Vercel (`VERCEL=1`), `MARKET_DATA_PUBLIC_ENABLED` tem padrão `false`; endpoints brapi de busca/cotação/histórico retornam 503 sem chamar a fonte. A interface antiga da brapi foi preservada sem rota pública; a V1.1 usa TradingView. A existência de token não remove o bloqueio da brapi. A variável deve ser ativada somente após a autorização correspondente. O código e testes completos da API ficam disponíveis localmente.

## Desenvolvimento

Para testar a API brapi preservada, use o backend com `PUBLIC_HISTORY_ENABLED=false`, `DATABASE_URL` vazio e **sem** `VERCEL=1`. Inicie `python -m uvicorn app.main:app --app-dir backend --port 8123`; consulte localmente `/api/market/quote/ITUB4` e `/api/market/history/ITUB4?range=3mo`. A rota `#/acoes` agora usa exclusivamente TradingView, inclusive em desenvolvimento.

`BRAPI_API_KEY` é opcional, apenas no backend, lida como SecretStr e enviada em Authorization Bearer. Nunca usar prefixos de frontend, query string, `.env` versionado ou logs. Sem token: ITUB4, PETR4, VALE3, MGLU3. Com token: outros códigos podem ser consultados individualmente, sujeitos à cobertura e ao plano; busca por nome/sugestões limita-se à lista conhecida de quatro empresas.

No PowerShell, use `$env:BRAPI_API_KEY='SUA_CHAVE'` somente se tiver uma chave gratuita. A configuração existente lê variáveis do processo e `.env` no diretório de execução; iniciar pela raiz não carrega automaticamente `backend/.env`. Para desenvolvimento, remova uma marca antiga de Vercel com `Remove-Item Env:VERCEL -ErrorAction SilentlyContinue`. Não grave o valor real da chave nos comandos versionados ou em capturas de tela. Nenhuma variável foi configurada remotamente nesta entrega.

## Contratos e limitações

[Cotação e histórico v2](https://brapi.dev/docs/acoes): `GET /api/v2/stocks/quote?symbols=TICKER`; `GET /api/v2/stocks/historical?symbols=TICKER&range=7d|1mo|3mo&interval=1d&sortOrder=asc`. Envelope `results[].data`, identidade `symbol`. Os contratos foram conferidos com consultas reais sem token de ITUB4. Não se utiliza o endpoint legado como fallback. Períodos 7d, 1mo e 3mo podem conter somente pregões disponíveis, não um número fixo de pontos.

Campos ausentes permanecem null e são apresentados como Não disponível. Horário de cotação vem de `regularMarketTime`, não do relógio de consulta; fetched_at é separado. Gráfico usa close informado pela fonte; não calcula preço ajustado ou dados faltantes. Não se apresentam cotações como tempo real. Os limites e atrasos devem ser reconferidos no plano vigente; o projeto não garante um atraso fixo nem 15 mil consultas para qualquer conta.

Cache LRU em memória por instância, 256 entradas e TTL de 1800s para cotação/histórico, com exclusão mútua para requisições simultâneas. Não é cache global: cold starts, múltiplas instâncias e regiões podem repetir consultas e consumir cota. Sem polling nem tentativas automáticas. Erros não viram cotação, dados expirados não são servidos como atuais. Não existe contratação ou upgrade automático. Para alto tráfego, será necessário avaliar controle global de cota antes da liberação pública.

Timeout na fonte, resposta limitada a 2 MB, origem fixa, validação de ticker e allowlist de períodos; erros 400/401/403/404/429/conexão tratados sem repassar payloads ou credenciais. Cache-Control no-store no navegador preserva a decisão de bloqueio por licenciamento. O proxy não aceita URLs arbitrárias e não acessa MySQL.

## Layout do Mercado de Ações (novembro de 2026)

A página `#/acoes` utiliza o layout fixo do `panel-workspace`, sem alternância Essencial/Completo/Personalizado nem personalização persistida. O gráfico avançado do Ibovespa permanece com sua configuração TradingView anterior. Cotações em destaque ocupam a coluna direita da linha principal; o panorama secundário, quando expandido, utiliza a largura total abaixo. Ele continua sob demanda.

O catálogo fica recolhido inicialmente em um botão acessível com `aria-expanded` e estado de abertura controlado pela página. Ao abrir **Empresas**, aparecem busca por ticker/nome, filtro de setor, ordenação e os resultados. A listagem possui, além de identidade e setor, lucro e ROE anual quando disponíveis. O build gera `/financials/directory-summary.json` localmente a partir dos snapshots CVM completos e do resumo suplementar de lucro documentado abaixo; o navegador não solicita JSON por empresa nem consulta fontes externas para essas métricas. Ausência de dados é mostrada como indisponibilidade (travessão), nunca zero presumido. Esses valores pertencem ao emissor e não a cada classe de ação.

Testes de navegação, catálogo recolhível, busca, indicador anual, responsividade e regressão de layout fixo ficam em `frontend/tests/market-directory.spec.ts` e nos testes adaptados da área. Mudanças nos snapshots passam a refletir nos valores do resumo no próximo build.

## Ajustes da interface — 29/11/2026

Estado confirmado na `main` `6e37555914667219a3409cad030b1ef145d73c97`: a página inicial tinha um iframe TradingView de 320 px para quatro ativos (`ITUB4`, `PETR4`, `VALE3` e `MGLU3`), atalhos de ferramentas no mesmo painel e o cálculo manual de DY disponível em `/acoes/dy`. Proventos e o simulador de anúncios são áreas separadas e permanecem ativos.

Alterações nesta etapa:

- Aumentada para 430 px a área do iframe de cotações acompanhadas, para mostrar a lista vertical completa e remover a rolagem interna observada no widget. A exibição final precisa ser conferida no site publicado, pois o conteúdo pertence ao TradingView.
- Atalhos de Comparar empresas, Rankings por setor, Simulador de aportes e Proventos movidos para uma seção própria, em largura total, acima do painel do mercado. A seção adapta a grade para telas menores.
- Removidos o formulário, cálculo, helper, estilos e atalhos de DY manual. O endereço antigo `#/acoes/dy` agora abre Proventos para preservar links salvos. A lista/calendário de Proventos e o simulador de anúncios continuam ativos.
- Arquivos principais: `frontend/src/components/market-page.ts`, `frontend/src/components/app-shell.ts`, `frontend/src/components/distributions-page.ts`, `frontend/src/distributions.ts` e `frontend/styles/_market.scss`. Os testes existentes da área foram ajustados para as rotas e ferramentas atuais.

Validações executadas: `npm ci`, `npm run typecheck`, `npm run build` e `git diff --check` concluíram sem erro. Playwright não foi executado nesta etapa.

Checkpoint criado antes das alterações: `checkpoint/acoes-scroll-tools-dy-before-2026-11-29`, no commit-base acima. Na inspeção, a produção estava READY no deploy `dpl_Coo5rJ3YCeh7WT9SMXqPnvMvS2m1`, commit `0f9f319ad7839a2d2b8e2b8421102ecf8e00abfe`.

A primeira tentativa de publicação, após o PR #239, falhou no Sass (`BUILD_UTILS_SPAWN_65`, `Invalid UTF-8` em `_market.scss`): a transferência do arquivo pelo conector criou um blob incorreto, apesar de o checkout local estar válido. O conteúdo em UTF-8 foi restaurado e conferido pelo hash Git no PR #240. O deploy anterior, `dpl_5vKYmEYEjCgmabbgXwRR4y6FHxu1`, terminou em ERROR; não recebeu alias de produção.

Publicação confirmada: PR #240 integrado no commit `6043076e0c3790d9a59d5da43d8422960dffaccc`; deploy `dpl_8iMLrNaRZktwjA8rTA1SrmZzkgcQ` READY, com alias `matheus2t.com.br`. A inspeção direta da página publicada confirmou os quatro símbolos visíveis no painel de cotações sem rolagem interna, as quatro ferramentas em faixa própria acima do painel, ausência de link para DY manual e redirecionamento de `#/acoes/dy` para Proventos. Nenhuma pendência desta etapa.

## Expansão do catálogo brasileiro — 29/11/2026

O catálogo contém agora **150 tickers**. A seleção documentada em [`market-universe-2026-11.json`](market-universe-2026-11.json) parte das 120 empresas distintas mais valiosas da classificação consultada, usando um ticker representante por empresa, e inclui todos os 76 papéis da composição do Ibovespa válida de 08/09/2026 a 31/12/2026. Os símbolos que já existiam no catálogo foram preservados. A fonte de classificação é secundária e estava atualizada em 27/11/2026; a B3 é a fonte da composição do índice. Nenhum valor de capitalização foi copiado para o site.

As novas entradas usam a mesma página de empresa e o mesmo widget oficial `BMFBOVESPA:` já usados pelo catálogo. O gráfico externo continua responsável por cotação e histórico; os períodos de 1 ano e 5 anos já existem. Não foi adicionado YTD, nem se promete disponibilidade individual de todos os símbolos no fornecedor. Os quatro destaques da página inicial não foram ampliados.

A coluna de lucro líquido usa o último exercício anual já presente nas demonstrações completas ou o snapshot suplementar de DFP 2025 da CVM. O resultado compilado contém lucro para **146 dos 150 tickers**; classes diferentes do mesmo emissor recebem o mesmo valor societário. Quatro ficam sem lucro confiável e são mostrados como indisponíveis: MBRF3, EQPA3, SMTO3 e BPAC11. A base suplementar contém 129 registros para 130 emissores reconciliados; as lacunas são explicadas em `financial-pipeline.md`. A coluna ROE permanece indisponível para empresas cobertas apenas pelo snapshot resumido, que não calcula nem simula esse indicador.

A expansão limita-se ao catálogo, páginas individuais e lucro resumido. Comparador, rankings, proventos, simulador e análise financeira completa mantêm suas regras de elegibilidade e cobertura existentes. A reconciliação CVM produziu 130 emissores associados e deixou cinco tickers sem identidade única no FCA mais recente; alguns ainda têm snapshot individual completo anterior. O registro gerado em `docs/stocks-v3-issuers.json` não transforma essas identidades em cobertura contábil.

Validação desta etapa: `npm run build` (inclui typecheck e build JS/CSS), conferência programática de 150 símbolos únicos, cobertura de todos os 120 representantes e dos 76 papéis do Ibovespa, cobertura de lucro do resumo gerado e `git diff --check`. Os testes Playwright/Python não foram executados. Não foi feita inspeção ao vivo dos 150 embeds; cotação e histórico continuam sujeitos à cobertura do TradingView.

Checkpoint anterior à expansão: branch `checkpoint/acoes-universo-top120-before-2026-11-29`, commit-base `ac9a63609f6deeea699e2b056daa3abe87488089`. A produção anterior estava READY no deploy `dpl_8iMLrNaRZktwjA8rTA1SrmZzkgcQ`, commit `6043076e0c3790d9a59d5da43d8422960dffaccc`.

Publicação confirmada em 29/11/2026: PR #242 integrado na `main`, commit `6bb616e91e1691262cb2a37d13177819b23c1b18`. Deploy Vercel `dpl_72uAt1CbsnjfuSEojcUXuyAqxcN6` ficou READY e recebeu o alias `matheus2t.com.br`. A verificação direta do domínio e do artefato `/financials/directory-summary.json` retornou HTTP 200; o resumo público tem 146 entradas com lucro, enquanto o catálogo de navegação contém os 150 tickers.

O build de produção executou typecheck e `npm run build` sem erro. Playwright e testes Python não foram executados. A inspeção ao vivo de todos os 150 embeds do TradingView continua pendente; isso não bloqueia a expansão, pois a integração mantém aviso/link externo para símbolos sem cobertura e não fabrica cotações.

Checkpoint criado para o registro pós-publicação: branch `checkpoint/acoes-universo-top120-after-release-before-docs-2026-11-29`, commit `6bb616e91e1691262cb2a37d13177819b23c1b18`.

## Refino da seção de empresas do mesmo setor — 29/11/2026

Nas páginas individuais de ações, “Empresas do mesmo setor” passa de uma faixa de links sublinhados para uma grade compacta com ticker, nome e seta discreta. Os links ficam alinhados em duas colunas e usam uma coluna em telas estreitas; a seção recebe uma divisória leve. O link externo do TradingView mantém o sublinhado. Até quatro empresas relacionadas são exibidas, sem incluir a ação atual.

Arquivos: `frontend/src/components/company-sections.ts` e `frontend/styles/_market.scss`. Publicado em 29/11/2026 pelo PR #244, integrado à `main` no commit `6f143f3f3ea26022d48d6c64f88678b8f0b597ed`. O deploy Vercel `dpl_87YT82DbDJeMTFMD1dvijU6SM15M` ficou READY e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`; a consulta ao domínio retornou HTTP 200. O build de produção foi concluído. Testes Playwright/Python não foram executados. Checkpoint antes da publicação: branch `checkpoint/acoes-related-companies-before-2026-11-29`, commit-base `44a5cab11cd6241bee757c96b165af1bebb06d00`.

## Comparador de fundamentos em duas empresas — 29/11/2026

A tela compara exatamente duas empresas com emissores distintos. A leitura inicial exibe quatro indicadores anuais da CVM: lucro líquido, crescimento do lucro, ROE e patrimônio líquido. Receita, crescimento da receita, margem líquida e empréstimos/PL ficam recolhidos em “Ver outros indicadores”; histórico gráfico/tabela, interpretação e documentos CVM também ficam em seções recolhidas. O título esclarece que a ferramenta compara fundamentos contábeis, não cotação nem retorno da ação. O exercício comum e os avisos de cobertura continuam visíveis.

Arquivos: `frontend/src/components/financial-comparison.ts`, `frontend/src/components/market-page.ts` e `frontend/styles/_market.scss`. Publicado em 29/11/2026 pelo PR #245, integrado à `main` no commit `2c02eb24333a71850e70dbf474e159e64c4b1092`. O deploy Vercel `dpl_8zyC19fvy6QbwAE62TGqCh1bNS4t` ficou READY e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`. Domínio, bundle JS e stylesheet retornaram HTTP 200; os arquivos públicos contêm os textos da nova interface. `npm run build`, typecheck e `git diff --check` passaram localmente. Playwright e testes Python não foram executados. Checkpoint antes da publicação: branch `checkpoint/stock-comparison-two-companies-before-2026-11-29`, commit-base `34b359e3bffe2858cc90a270afba99fa7ab4d92a`. Produção anterior: deploy `dpl_87YT82DbDJeMTFMD1dvijU6SM15M`, READY em `matheus2t.com.br`, commit `6f143f3f3ea26022d48d6c64f88678b8f0b597ed`.

## Refinamento visual completo do comparador — 29/11/2026

A página organiza os controles de duas empresas e do exercício em um painel lateral e coloca a tabela comparativa ao lado, com identificação A/B. Em telas até 980 px, os blocos se empilham; em celular, os campos também ficam em coluna única. Hierarquia, espaços, rótulos e tabela foram ajustados para leitura mais rápida. Os quatro indicadores principais, a elegibilidade CVM, os cálculos, o histórico e as fontes foram preservados; histórico e fontes continuam recolhidos inicialmente.

Publicado em 29/11/2026 pelo PR #247, integrado à `main` no commit `e2cb1618c230dd216bbe0076030e5b5201e69c5f`. O deploy Vercel `dpl_CnKY2qoEtyPC6E7Rejw1LUoMqepB` ficou READY e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`; a página publicada foi conferida visualmente no comparador. `npm run build` (com typecheck) e `git diff --check` passaram localmente. Playwright e testes Python não foram executados. Checkpoint antes da publicação: branch `checkpoint/stock-comparison-layout-before-2026-11-29`, commit-base `856febb73b0d094a6ad4b9c4c6a58c6ef0f9b062`. Produção anterior: deploy `dpl_8zyC19fvy6QbwAE62TGqCh1bNS4t`, READY em `matheus2t.com.br`, commit `2c02eb24333a71850e70dbf474e159e64c4b1092`.

## Ajuste do comparador em largura total — 29/11/2026

A comparação passa a ocupar a largura completa abaixo da faixa de controles. Empresa A, Empresa B e exercício comum ficam alinhados no desktop; em telas estreitas, os campos se empilham. O ajuste evita comprimir a tabela ao lado da seleção e mantém os indicadores, cálculos, dados e detalhes recolhidos.

Arquivo: `frontend/styles/_market.scss`. Publicado pelo PR #248, integrado na `main` no commit `a05a37797807ccbca046787805674a75d455d452`. Deploy Vercel `dpl_HfyisyoXNeKhWeE259Vkw7EtJxty` ficou READY e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`; a página publicada foi conferida visualmente em desktop. `npm run build` (inclui typecheck) e `git diff --check` passaram localmente. Playwright, testes Python e inspeção visual em celular não foram executados. Checkpoint pré-alteração: branch `checkpoint/stock-comparison-responsive-prod-before-2026-11-29`, commit-base `17f9d6391a1f88847d097ffe8a861a381b229734` (produção anterior). Produção anterior: deploy `dpl_BXExzcai9RuiL21B8U3eUbGAVj74`, READY em `matheus2t.com.br`, commit `17f9d6391a1f88847d097ffe8a861a381b229734`.


## Gráficos do comparador — 29/11/2026

A evolução histórica identifica cada série por Empresa A/B, ticker e nome da companhia; linha, marcador e cartão de leitura usam a mesma cor. Foram ajustados contraste e legibilidade nos temas claro e escuro. Dados, cálculos, controles, tabela e demais áreas do comparador permaneceram inalterados.

Arquivos: `frontend/src/components/financial-comparison.ts` e `frontend/styles/_market.scss`. Publicado pelo PR #251, integrado em `main` no commit `2f34488bbeaaa504b98907c7f7b4c22fa7335b08`. Deploy Vercel `dpl_6jzQLySHbvNAiVvSX99vCupkQqoz` ficou READY e recebeu `matheus2t.com.br` e `matheus2t.vercel.app`; o comparador foi conferido visualmente no domínio de produção. `npm run build` (inclui typecheck) passou. Playwright e testes Python não foram executados. Checkpoint anterior: `checkpoint/comparison-charts-before-2026-11-29`, commit-base `abbf3b0605015e35ff0717afadb17ba8de9ae529`.


## Refinamento visual de Rankings, Aportes e Proventos — 29/11/2026

As três ferramentas de ações receberam uma hierarquia mais simples, alinhada ao comparador. Rankings mostram barras horizontais com escala própria por setor e escopo contábil, preservando a ordenação, valores e links das fontes CVM. O simulador de aportes usa cores e rótulos com as taxas de cada cenário em gráficos, cartões e histórico; os eixos do gráfico agora são renderizados como SVG e ficam visíveis. Os cálculos não foram alterados. Proventos deixa os filtros de uso frequente visíveis e agrupa os filtros avançados; a lista combina datas e bases de valores de modo mais legível e se reorganiza em cartões em telas estreitas. Dividendos e JCP agora têm cores consistentes na série gráfica. Dados, filtros, fórmulas e limitações da fonte foram preservados.

O checkpoint anterior está na branch `checkpoint/market-tools-before-2026-11-29`. Validação local: `npm run build` (inclui typecheck) e `git diff --check` aprovados. Playwright e testes Python não foram executados.

## Cobertura e navegação dos Rankings por setor — 29/11/2026

O filtro de exercício mostra somente os anos 2021–2025. Os resultados ficam agrupados em 14 setores recolhidos inicialmente; cada grupo pode ser aberto de forma independente e separa os escopos consolidado e individual. A paleta aprovada e a escala própria com referência zero para cada grupo foram mantidas.

O indicador “Lucro líquido anual” usa a base CVM compilada do diretório para 2025 e inclui 146 dos 150 tickers. Como o resultado pertence ao emissor, o mesmo valor pode aparecer em classes diferentes de ação. Os outros indicadores continuam usando as demonstrações completas, com cobertura por empresa, exercício e campo. Valores ausentes seguem fora do ranking e não são tratados como zero. `scripts/copy-financials.cjs` passa a incluir CNPJ, versão e URL da fonte em `directory-summary.json`, consumido pela página.

Publicado em 29/11/2026 pelo PR #253, integrado no commit `33e232be4d2c09726bf6ec3a3515d02e8e39635a`; o arquivo SCSS foi restaurado no PR #254, commit `806dff51f1198f8b99245b41488629ac5b7cfee5`. O deploy Vercel `dpl_8Sat9FVnXh4qUXKffUz5bQCFCo8N` ficou READY no ambiente de produção e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`; a página foi conferida no domínio de produção com o lucro líquido anual selecionado, 146 ações e os grupos recolhidos. O build de produção concluiu; `npm run build`, typecheck e `git diff --check` passaram na implementação, e `npm run build:css` passou na correção do stylesheet. Playwright e testes Python não foram executados. Checkpoint antes da alteração: `checkpoint/rankings-sector-before-2026-11-29`, commit-base `c340bbc257e644f8aa7266d50850a6947a80f137`. Checkpoint antes da correção do deploy: `checkpoint/rankings-sector-deploy-fix-before-2026-11-29`, no commit `33e232be4d2c09726bf6ec3a3515d02e8e39635a`. Produção anterior: deploy `dpl_7KwZnNgsJBRM1teSaUuC7h5TuSjU`, commit `c340bbc257e644f8aa7266d50850a6947a80f137`.


## Cobertura padrão e alinhamento dos Rankings — 29/11/2026

A página agora abre no indicador **Lucro líquido anual**, exercício 2025, usando o resumo CVM do diretório: 146 dos 150 tickers, distribuídos em 14 setores. Isso corrige a impressão de que o catálogo continuava limitado a 56 ações quando a página carregava por padrão. Os demais indicadores continuam dependentes de dados completos por empresa, exercício e campo; a cobertura de 146 não se aplica a eles. Os cabeçalhos dos grupos usam uma grade explícita para alinhar título, contagens/escopo e controle de expansão; em telas estreitas, título e controle ficam na primeira linha e os totais na seguinte.

Arquivos: `frontend/src/components/market-tools.ts` e `frontend/styles/_market.scss`. PR #257 integrado à `main` no commit `f9155050812845e5662fdeb00273dad39c72ba00`. A página publicada foi conferida diretamente: 146 ações no indicador padrão, 14 grupos recolhidos e título/contagens/controle alinhados na grade. A inspeção de geometria ao vivo foi feita em desktop; a composição para telas estreitas foi implementada no CSS responsivo, mas não foi verificada visualmente em um viewport móvel nesta etapa.

Validação: `npm run build` (inclui typecheck e build JS/CSS) e `git diff --check` passaram. Playwright e testes Python não foram executados. Checkpoint antes da alteração: branch `checkpoint/rankings-coverage-layout-before-2026-11-30`, commit-base `3b12a36e8771af4bcf9c7facd72bc1a3356f1d35`. Produção anterior: deploy `dpl_8Sat9FVnXh4qUXKffUz5bQCFCo8N`, commit `806dff51f1198f8b99245b41488629ac5b7cfee5`. Publicação confirmada pelo deploy Vercel `dpl_9MTLdg3tvxHCEKPuHPj27ihjEbTo`, estado READY, com alias `matheus2t.com.br`.


## Resumo vertical dos Rankings — 30/11/2026

Os cabeçalhos dos setores agora mostram o nome e, logo abaixo, uma linha para o total de ações e uma linha por tipo de demonstração. “Consolidado” passou a “Empresa + controladas”, e “Individual” a “Só a empresa”; os mesmos termos aparecem nos gráficos abertos e na explicação do método. Cobertura, valores e elegibilidade dos indicadores não mudaram.

Arquivos: `frontend/src/components/market-tools.ts` e `frontend/styles/_market.scss`. PR #259 integrado à `main` no commit `1f70fdda12176667c3ae169bf5e15d893ebfd3c5`. A página foi conferida ao vivo em produção: os totais aparecem empilhados sob o setor e os novos rótulos estão visíveis. A inspeção visual foi feita em viewport desktop; não foi feita uma conferência específica em viewport estreito nesta etapa.

Validação: `npm run build` (typecheck, build JS e CSS) e `git diff --check` passaram. Playwright e testes Python não foram executados. Checkpoint anterior: branch `checkpoint/rankings-summary-stack-before-2026-11-30`, commit-base `17885bbb9faffcb66a7df654c26d10369b5ec001`. Produção anterior: deploy Vercel `dpl_9MTLdg3tvxHCEKPuHPj27ihjEbTo`, commit `f9155050812845e5662fdeb00273dad39c72ba00`. Publicação confirmada pelo deploy Vercel `dpl_Cmb7hyGN4N5jrnPyMnhqfjniz3RX`, estado READY, com os aliases `matheus2t.com.br` e `matheus2t.vercel.app`.


## Vocabulário dos escopos nos Rankings — 30/11/2026

O rótulo “Empresa + controladas” foi simplificado para “Empresa e subsidiárias”; “Só a empresa” permanece para demonstrativos individuais. A descrição de metodologia usa a mesma linguagem. A lista vertical sob cada setor, valores, cobertura e critérios do ranking não mudaram.

Arquivo: `frontend/src/components/market-tools.ts`. PR #261 integrado à `main` no commit `1a14a7f4267569d74bbc6003e26e9582820d9dd1`. `npm run build` (typecheck, build JS e CSS) e `git diff --check` passaram. Playwright e testes Python não foram executados. Checkpoint pré-alteração: branch `checkpoint/rankings-scope-labels-before-2026-11-30`, commit-base `5e859eac2896b7fd06082383fe0a3e0b7d194209`. Produção anterior: deploy Vercel `dpl_Cmb7hyGN4N5jrnPyMnhqfjniz3RX`, commit `1f70fdda12176667c3ae169bf5e15d893ebfd3c5`. Publicação confirmada pelo deploy `dpl_6jNaCb5AkRbw1DRJQx2RLRm6SBFK`, READY, com aliases de produção; a rota foi conferida diretamente com 146 ações e os novos rótulos. A inspeção visual foi feita em desktop, sem conferência específica em viewport estreito.

## Alinhamento dos resumos à direita nos Rankings — 30/11/2026

Os nomes dos setores permanecem à esquerda. O total de ações e os indicadores de escopo ficam novamente à direita, empilhados; os valores numéricos ocupam a mesma coluna. Os rótulos permanecem “Empresa e subsidiárias” e “Só a empresa”. Em telas estreitas, os resumos vão para a linha abaixo e continuam alinhados à direita.

Arquivos: `frontend/src/components/market-tools.ts` e `frontend/styles/_market.scss`. PR #263 integrado à `main` no commit `47d217b1b0945a87ec25c23bdd306158a2f6426a`. A página publicada foi conferida visualmente no tema escuro e claro em viewport desktop; a hierarquia esquerda/direita e o alinhamento das contagens estão visíveis. A regra responsiva para telas estreitas foi mantida, mas não houve inspeção visual em viewport móvel.

Validação local: `npm run build` (typecheck, JS e CSS) e `git diff --check` passaram. Playwright e testes Python não foram executados. Checkpoint anterior: branch `checkpoint/rankings-meta-right-aligned-before-2026-11-30`, baseado em `3662976be1561a305589a8b61404231c31f0faf3`. Produção anterior: deploy Vercel `dpl_6jNaCb5AkRbw1DRJQx2RLRm6SBFK`, READY. Publicação confirmada pelo deploy `dpl_A66BzoFoXKcJaKyomw1h4AoVUtvY`, READY, com alias `matheus2t.com.br`.


## Remoção do Simulador de aportes e Proventos — 30/11/2026

O Simulador de aportes e Proventos foram retirados da navegação, das páginas individuais das ações e do build público. Os endereços antigos dessas telas redirecionam para #/acoes, onde permanecem Comparar ações e Rankings por setor. Os componentes, estilos e testes de interface exclusivos foram removidos. Os arquivos e scripts históricos da CVM seguem no repositório para auditoria, mas os datasets financials/distributions e financials/distributions-unit e o módulo distributions.js não são enviados no pacote público.

PR #265 integrado à main no commit 5a10d35c7c30dff6520567cdc878d9661307747e. Checkpoint anterior: branch checkpoint/remove-action-tools-before-2026-11-30, criado antes da mudança sobre a main em 5fe510db47a18c29a5e5bd62bf28643eb76a51fc. Produção anterior: deploy dpl_A66BzoFoXKcJaKyomw1h4AoVUtvY, commit 47d217b1b0945a87ec25c23bdd306158a2f6426a. Publicação nova confirmada pelo Vercel: deploy dpl_DourCExWQJ6iBNnpeh9VtKK4VwdK, estado READY, commit 5a10d35c7c30dff6520567cdc878d9661307747e, com aliases matheus2t.com.br e matheus2t.vercel.app.

Validação local e no build Vercel: npm run build (typecheck e build JS/CSS) aprovado; git diff --check aprovado; confirmado que os artefatos públicos não incluem os dois conjuntos de dados nem distributions.js. Playwright e testes Python não foram executados.


## Contorno do Catálogo e dos grupos dos Rankings — 30/11/2026

O contorno de alto contraste do Catálogo foi movido para dentro do cartão, ao redor do acordeão “Catálogo de empresas”, como na referência da evolução mês a mês. O cartão externo mantém a borda discreta. Nos Rankings, a borda clara continua contornando cada grupo recolhível. A cor usa `var(--text)`, acompanhando os temas escuro e claro.

Alteração em `frontend/styles/_market.scss`. Checkpoint criado antes da correção: branch `checkpoint/market-inset-outline-before-2026-11-30`, baseada no commit `0a543f3be925d6b08bac996abcf7054d92c8a38a`. PR #269 integrado à `main` no commit `b11b65f63fd008405050ada287ae1d9589c2d1bd`.

A prévia Vercel `dpl_7ZGy7Xen6g5GCYtgqFPCgBQdPCcC` ficou READY. O build de produção `dpl_wiC4zZHqEgSvjs8oZpxoNpVEYinj` ficou READY e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`. A página e o CSS do domínio retornaram HTTP 200; a folha de estilos confirma o contorno interno do Catálogo e a borda em cada `.rk-group`.

Playwright e testes Python não foram executados.


## Refinamento da Análise Financeira 2T — 30/11/2026

A área foi reorganizada com cabeçalho e dados do emissor mais claros, frequência e referência agrupadas, abas compactas e fonte CVM separada. Os seis indicadores agora formam três colunas em telas largas, duas em telas menores e uma em celulares estreitos. No gráfico, rótulos dos eixos, anos, linhas de grade, guia e leitura do período usam contraste visível nos temas escuro e claro. Os dados, fórmulas, navegação, abas e controles existentes foram preservados.

Arquivos: `frontend/src/components/financial-analysis.ts`, `frontend/styles/_financial-analysis-refinement.scss` e `frontend/styles/main.scss`. PR #271 integrado por squash na `main`, commit `00325311e3c91a0d96bce11d29d14f06192d76d3`. Checkpoint anterior: branch `checkpoint/financial-analysis-layout-before-2026-11-30`, baseado no commit `0fb50ffa8069e6153fb48813c83c4ee919ede266`.

A prévia Vercel `dpl_oAQzQ5TDAVQq7Tb5niSo7yA9yT1B` ficou READY e foi inspecionada na análise de MGLU3. Build/typecheck e geração de JS/CSS passaram; inspeção visual manual feita em tema claro e escuro. Playwright e testes Python não foram executados. A publicação de produção `dpl_HdZ6zxR6trKbPnU512jdKu3jhgWP` ficou READY para o commit acima, com os aliases `matheus2t.com.br` e `matheus2t.vercel.app`. A página e `/styles.css` no domínio de produção retornaram HTTP 200; o CSS servido confirma os ajustes de contraste e a grade responsiva dos indicadores.
