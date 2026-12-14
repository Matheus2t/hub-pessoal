# Pesquisa e decisões — evolução financeira 2T

## Referências consultadas em 30/10/2026

Análise das páginas públicas e seus formulários/documentação; não representa teste manual completo dessas plataformas em dispositivos reais.

| Referência | Observação | Decisão para a 2T |
|---|---|---|
| [Mobills](https://www.mobills.com.br/calculadoras/) | Catálogo amplo, incluindo juros e PRICE | Catálogo com acesso direto e busca |
| [iDinheiro](https://www.idinheiro.com.br/calculadoras/calculadora-juros-compostos/) | Taxas mensais/anuais e prazo em meses/anos | Unidades explícitas no formulário |
| [Investidor10](https://investidor10.com.br/calculadoras/) | Ferramentas agrupadas por necessidades financeiras | Nomes claros e descrições curtas |
| [Banco Central](https://www.bcb.gov.br/pec/calculo/calc_financiamento/Default.asp?frame=1) | Quatro variáveis e exemplos de prestações fixas | Conferência independente e premissas de pagamento claras |
| [Omni](https://www.omnicalculator.com/finance/amortization) | Separa saldo, principal e juros; documenta fórmulas | Tabela de amortização e resumo separado |
| [Calculator.net](https://www.calculator.net/finance-calculator.html) | Frequências explícitas e cronograma | Taxas equivalentes e detalhamento mensal |
| [NerdWallet](https://www.nerdwallet.com/banking/calculators) | Catálogo orientado a objetivos | Acesso simples, sem exigir conta |
| [Bankrate](https://www.bankrate.com/mortgages/amortization-calculator/) | Distingue principal e juros na amortização | Exibir custo total e primeira/última parcela |

Não foram copiados código, textos, marcas ou layouts. A análise responsiva das referências é limitada ao conteúdo acessível; a 2T recebe testes reais de desktop e mobile.

## Diagnóstico e prioridades

O catálogo tinha uma ferramenta e links com nomes acessíveis repetidos; faltavam seletores de unidades. Os componentes financeiros, gráfico com mouse/toque/teclado e tabela paginada já eram reutilizáveis. A fonte presente era Helvetica/Arial, sem IBM Plex Sans nem detalhe ciano descrito no briefing.

Durante a integração, foram encontrados oito commits mais recentes no GitHub. Eles já introduziam IBM Plex Sans, detalhes ciano e inspeção independente das três séries do gráfico. Essas implementações remotas foram preservadas integralmente; o diagnóstico de fonte acima se refere apenas à cópia local inicial desatualizada. A entrega amplia o catálogo e reutiliza o gráfico mais recente.

Ordem: preservar juros compostos; introduzir unidades; entregar juros simples, PRICE e SAC com validação; ampliar catálogo com busca; ajustar densidade/identidade; validar e publicar. Porcentagem, rentabilidade, inflação e CDI ficam para entregas seguintes, com critérios e testes próprios. Nenhuma taxa de mercado é fornecida automaticamente.

## Convenções matemáticas

Taxas são percentuais informados pelo usuário; mês é o período de cálculo. Anos inteiros correspondem a 12 meses. Limite: 600 meses. Simulações nominais, sem IOF, seguros, tarifas, impostos, inflação ou CET; não são ofertas ou garantias.

- Juros compostos existente: B_t = arredondar(B_(t−1) × (1+i)) + aporte; aporte ao fim do mês. Juros arredondados mensalmente em centavos, ROUND_HALF_UP, preservando o contrato existente.
- Taxa efetiva anual para mensal: i_m = (1+i_a)^(1/12) − 1. Não dividir uma taxa composta anual por 12.
- Juros simples: J_t = C × i × t, M_t = C + J_t. Taxa simples anual proporcional: i_m = i_a/12. Sem aportes. Juros mensais da tabela são a diferença entre juros acumulados arredondados.
- PRICE: P = C × i / (1−(1+i)^−n); para taxa zero P=C/n. J_t = saldo anterior × i; A_t=P−J_t.
- SAC: A=C/n; J_t=saldo anterior × i; P_t=A+J_t.
- Financiamentos: primeira parcela após um mês, sem entrada; capital representa o valor já financiado. Juros e pagamentos em centavos ROUND_HALF_UP. Na última parcela ajusta-se a amortização ao saldo remanescente, encerrando em zero. PRICE pode ter pequeno ajuste final de centavos. Totais somam a tabela, não parcelas teóricas.

Exemplos independentes: simples C=1000, i=1% a.m., n=3 → J=30, M=1030. PRICE C=1000, i=1%, n=3 → parcelas 340,02 / 340,02 / 340,03; total 1020,07. SAC nas mesmas condições → 343,33 / 340,00 / 336,67; total 1020,00. Taxa zero deve devolver apenas o principal, com ajuste final de centavos.

## Clareza dos resultados e revisão por uso — 29/11/2026

**Decisão confirmada pelo usuário:** priorizar resultados com um valor principal destacado e uma explicação curta; manter detalhes e cenários recolhidos quando forem complementares. Revisar os formulários existentes por clareza e densidade antes de planejar novas calculadoras.

### Revisão da interface existente

- **Juros compostos, simples, PRICE e SAC:** o valor final/total já recebe destaque visual. Faltava explicar em uma frase a composição do resultado. As tabelas de juros compostos e simples já usam `<details>` recolhido. O cronograma de PRICE/SAC era exibido aberto e foi recolhido.
- **Amortização:** os campos de extras e a opção de reduzir prazo ou parcelas estavam misturados aos parâmetros principais. Foram agrupados em “Amortização extra (opcional)”; o resumo da seção mostra os valores ativos, o mês da amortização única só aparece quando há valor único, e a escolha entre reduzir prazo ou parcelas fica no mesmo grupo.
- **Aposentadoria, Aluguel x Financiamento e Custo CLT:** os modos e parâmetros avançados existentes foram mantidos. Os resultados receberam uma explicação curta; as composições longas, ressalvas e tabelas mensais agora começam recolhidas.
- **CDI × Dólar e IPCA/Inflação:** já apresentam resultado principal e divulgação progressiva para cálculo/detalhamento. Não foram alterados nesta etapa.

### Alterações desta etapa

Implementadas na branch `codex/calculator-results-and-input-review`, criada sobre `main` em `0b4d5e5`:

- Explicação breve adicionada aos resultados das quatro calculadoras principais e às quatro calculadoras avançadas; o destaque numérico existente foi preservado.
- Cronogramas extensos de PRICE/SAC e tabelas mensais das calculadoras avançadas passaram a começar recolhidos. Nas calculadoras avançadas, composições longas e ressalvas também ficam em seções recolhidas.
- Campos de amortização extra foram organizados como opcionais; o campo de amortização única agora começa em `0`, sem antecipação ativa por padrão. A seção indica os valores ativos.
- Nenhuma fórmula ou regra financeira foi alterada.

**Validações:** `npm run typecheck`, `npm run build:css` e `npm run build:js` aprovados; workflow específico de calculadoras passou em 38/38 testes Playwright. A comparação geral concluiu com 62 falhas na base e 68 na versão proposta; as 6 adicionais eram do `calculator-panel-alignment.spec.ts`, que esperava cronogramas recolhidos visíveis e usava o título antigo do comparador. Os seletores desses testes foram atualizados no commit `df16b9d`; a suíte geral ainda não foi executada novamente. A tentativa local da especificação de alinhamento não iniciou porque o binário Chromium do Playwright não está disponível neste ambiente. Não houve revisão manual visual em navegador.

**Publicado:** sim. PR #225 incorporado no commit `20cd909` e publicado em produção no Vercel. Próximos passos: rerodar a comparação completa com os testes alinhados à interface e revisar as calculadoras existentes pelo uso real antes de planejar ferramentas novas.


**Correção publicada em 29/11/2026:** PR #226 incorporado no commit `f3e5a15802fbddf4d8e639457ddac6dad188cd72`. O campo opcional de amortização única inicia em zero; o resumo informa “sem valor único”. O Vercel concluiu o deploy de produção como `READY`, com alias `matheus2t.com.br`. A suíte específica da calculadora passou em 38/38 testes; as fórmulas não mudaram.

## Revisão dos formulários e padrão de unidades — 29/11/2026

**Estado desta etapa:** implementado e publicado pelo PR #227. O commit de produção é `452ada37ee5539b56dd5597322e136628eb3da35`; o deploy Vercel `dpl_HrUTBTfkB8DXiCK723L381JjVZdR` está `READY`, com alias `matheus2t.com.br`.

- Juros compostos, juros simples, PRICE e SAC passam a iniciar com taxa anual e prazo em anos. Os seletores foram reorganizados em controles compactos. Ao alternar unidades, o valor é convertido para preservar a taxa equivalente e o mesmo prazo; juros simples usam conversão proporcional e os demais usam taxa anual efetiva. O prazo visual pode conter fração de ano, convertido para parcelas mensais inteiras. As fórmulas de cálculo não mudaram.
- Os presets iniciais foram ajustados para manter aproximadamente os cenários anteriores: juros compostos, 0,80% a.m. e 24 meses; juros simples, 1% a.m. e 12 meses; PRICE/SAC, 1% a.m. e 12 parcelas.
- O gráfico da Aposentadoria foi retirado; resumo e evolução mensal recolhida continuam disponíveis. No Custo CLT, o gráfico também foi retirado conforme o pedido de simplificação, mas há um comentário posterior elogiando-o; a decisão de mantê-lo ou restaurá-lo permanece aberta. Layout de Aluguel x Financiamento foi deixado para a etapa seguinte, conforme orientação do usuário.
- Na Amortização, o prazo começa em anos e permite alternar para meses. A seção opcional agora trata apenas de antecipações; sem antecipações, resultado e tabela mostram a amortização regular do saldo.
- Custo CLT ganhou explicações recolhidas dos encargos e uma explicação por regime, inclusive sobre a CPP fora do DAS no Anexo IV. As alíquotas e fórmulas existentes não foram alteradas; a interface esclarece que não estima o DAS.
- CDI × Dólar e IPCA/Inflação receberam borda externa destacada nas tabelas mês a mês, alinhada ao acabamento dos painéis financeiros.
- A revisão de clareza foi qualitativa, baseada nos formulários, nos rótulos atuais e nos problemas apontados pelo usuário. Não há medição de uso por telemetria registrada nesta etapa.

**Validações executadas:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` concluíram com sucesso. Testes automatizados não foram executados e a revisão visual manual da interface não foi concluída. O build de produção do Vercel concluiu em 19 segundos, ficou `READY` e `matheus2t.com.br` respondeu HTTP 200.

**Próximos passos:** decidir se o gráfico da calculadora CLT deve permanecer (o pedido mencionou removê-lo e também elogiou esse gráfico); revisar o layout inicial de Aluguel x Financiamento; concluir a revisão visual manual e seguir a revisão das calculadoras pelo uso real.

## Seletor de unidades — 29/11/2026

O controle de “Taxa informada”/“Período em” deixou de usar o `<select>` nativo e passou a exibir opções como botões segmentados. Removemos a borda destacada e o fundo em volta de todo o bloco do rótulo; a borda sutil agora fica apenas no conjunto clicável, sem abrir a lista branca do navegador. Aplica-se a Juros Compostos, Juros Simples, PRICE, SAC e Amortização. Conversões e cálculos não mudaram.

**Validação:** typecheck, builds de JavaScript/CSS e `git diff --check` aprovados. Testes automatizados e revisão visual manual não foram executados. Publicado pelo PR #229 no commit `a4fc594f37f5724c0f95a547d9693c671db033f3`; deploy Vercel `dpl_7v6w5Z6hq64wAZLuL6EN97Pog2CU` ficou `READY`. A página, o CSS e o JavaScript responderam HTTP 200, e os assets publicados contêm o controle segmentado.

## Retiradas mensais e evolução — 29/11/2026

**Pedido confirmado pelo usuário:** destacar com borda clara o painel de evolução mês a mês, seguindo a imagem enviada, e permitir retiradas mensais em Juros Compostos e Juros Simples.

### Regra da simulação

- O campo **Retirada mensal** começa em zero. Quando informado, o valor é retirado ao fim de cada mês, após o cálculo dos juros. A retirada efetiva nunca excede o saldo disponível; o resultado informa o total solicitado que não pôde ser retirado.
- Em **Juros Compostos**, os juros incidem sobre o saldo do início do mês; aporte e retirada são aplicados no fim do mês. A tabela registra a retirada efetiva. O total investido permanece sendo a soma bruta do capital inicial e dos aportes, enquanto “Juros gerados” soma os juros do período, mesmo quando parte deles é retirada.
- Em **Juros Simples**, não há aportes. A cada mês, os juros incidem sobre o capital ainda aplicado, sem capitalização dos juros acumulados. A retirada usa primeiro os juros acumulados e depois reduz o capital. Essa convenção deixa explícito como uma retirada afeta os juros simples dos meses seguintes.
- Os gráficos passam a calcular a série de juros pela soma dos juros mensais, para continuar representando o total gerado quando há retiradas.
- A borda clara usa o token monocromático de texto e fica no contorno do painel de evolução mensal; os seletores de taxa e prazo permanecem sem alteração.
- O histórico SQLAlchemy registra também a retirada mensal. A migration Alembic `002_add_monthly_withdrawal` adiciona a coluna com zero para registros existentes. Ambientes com `DATABASE_URL` precisam executar `alembic -c backend/alembic.ini upgrade head` manualmente antes de gravar novas simulações; a implantação Vercel não executa migrations e mantém histórico público desativado.

**Implementação e publicação:** branch `codex/calculator-monthly-withdrawals`, PR [#231](https://github.com/Matheus2t/hub-pessoal/pull/231), integrado à `main` em 29/11/2026 no commit `272772d4a50259f9c612dc2b0bec57f3f2146b24`. Publicado no deploy Vercel `dpl_7ZzXJGCAiCeBumWELZWGeKXtDN6g`, estado `READY`, associado ao domínio `matheus2t.com.br`.

**Validações:** typecheck, builds de JavaScript/CSS, compilação Python e `git diff --check` passaram localmente. A conferência da árvore Alembic não foi possível porque o pacote não estava instalado no runtime. No CI automático do PR, testes do backend, regressão de cópia e build geral passaram. A suíte estendida de calculadoras terminou em 35/38: as três falhas são expectativas antigas em Amortização, Custo CLT e gráfico de Aluguel x Financiamento, fora das duas calculadoras alteradas. Em produção, a página e o bundle responderam HTTP 200; o bundle publicado contém o campo de retirada e o controle para mostrar/ocultar o gráfico. Não executei testes localmente nem fiz revisão visual manual.

**Próximos passos:** revisar visualmente as duas telas em produção e atualizar os seletores antigos da suíte estendida.

## Gráfico opcional em Juros Compostos e Simples — 29/11/2026

**Pedido confirmado pelo usuário:** oferecer a opção de retirar o gráfico para tornar as duas calculadoras mais minimalistas. **Interpretação aplicada:** o gráfico começa oculto, com uma ação para exibi-lo quando for útil.

**Implementação:** depois de calcular, o botão alterna entre “Mostrar gráfico” e “Ocultar gráfico”. O gráfico começa oculto; resumo, retiradas e tabela mensal continuam disponíveis. A preferência vale para a simulação atual e não altera o cálculo. Aplica-se somente a Juros Compostos e Juros Simples.

**Publicação e validação:** incluído no PR #231 e publicado no deploy Vercel `dpl_7ZzXJGCAiCeBumWELZWGeKXtDN6g`. O bundle servido em `matheus2t.com.br` inclui os textos do controle alternável. As validações de build e CI estão registradas na seção anterior; a falha de CI da suíte estendida ocorre em expectativas antigas de outras telas. Revisão visual manual ainda pendente.

**Próximos passos:** confirmar em uso se o gráfico oculto inicialmente atende à preferência minimalista e fazer a revisão visual.

## Resumo compacto sem gráfico — 29/11/2026

**Pedido confirmado pelo usuário:** quando o gráfico estiver oculto nas calculadoras de Juros Compostos e Juros Simples, remover o grande espaço escuro vazio e reorganizar o resultado para continuar limpo e informativo.

**Implementação e publicação:** no estado sem gráfico, o painel de resultados deixa de esticar até a altura do formulário e passa a ocupar somente a altura do conteúdo. O botão “Mostrar gráfico” foi movido para a linha do título/status, junto às ações do resumo. A composição com o gráfico aberto permanece no layout anterior. Alterados `compound-calculator.ts`, `finance-calculator.ts` e `_workspace.scss` na branch `codex/calculator-summary-without-chart`. PR #232 foi integrado em 29/11/2026 no commit `fcec5a7bd5d60c14dead11292c4aa923fa1daa14`; publicado no deploy Vercel `dpl_mTKruyEo7WiVBChNqEKEw2Kh2xTv`, estado `READY`, associado a `matheus2t.com.br`.

**Validações:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram localmente. No CI do PR, o build e a regressão de cópia passaram; a suíte estendida ficou em 35/38 por três expectativas antigas em Amortização, Custo CLT e gráfico de Aluguel x Financiamento, sem relação com as duas calculadoras alteradas. Não executei testes localmente nem revisão visual em navegador. Em produção, página, bundle e CSS responderam HTTP 200; o bundle contém as ações de resultado e o CSS contém o estado compacto sem gráfico.

**Estado:** implementado, validado e publicado.

**Próximos passos:** revisar visualmente as duas calculadoras em produção e, em outra etapa, atualizar os três seletores antigos da suíte estendida.

## Simulação horizontal em Juros Simples e Compostos — 29/11/2026

**Pedido confirmado pelo usuário:** aproximar a simulação do arranjo horizontal da tela inicial e reduzir a largura dos campos monetários para os parâmetros caberem na mesma linha em telas largas.

**Implementação e publicação:** nas telas iniciais e no estado sem gráfico após a simulação, a simulação ocupa uma faixa de largura total; o resumo fica logo abaixo. Em telas largas, os cinco campos de Juros Compostos e os quatro de Juros Simples cabem em uma linha; em telas menores, a grade se adapta. Ao exibir o gráfico, o layout anterior dos resultados é mantido. Arquivos: `compound-calculator.ts` e `_workspace.scss`, branch `codex/calculator-horizontal-simulation`, implementação no commit `724163a5851ceaffa7f5b72f1e97bcc4d8de8c6b`. PR #233 integrado à `main` em 29/11/2026 no commit `0a118e10e077b31abcedf9d01dc5e07397f0ebcf`. Publicado no deploy Vercel `dpl_67KHytthHMGGUWRJ5nGJ5MTLGiSB`, estado `READY`, associado ao domínio `matheus2t.com.br`.

**Validações:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram localmente. No CI do PR, build e regressão de cópia passaram; a comparação automatizada do Desencurtador ainda estava em andamento na última consulta. Não executei testes localmente nem fiz revisão visual em navegador. Em produção, a página, o bundle e o CSS responderam HTTP 200; o bundle e o CSS contêm os seletores para o formulário horizontal e o estado sem gráfico.

**Estado:** implementado, validado e publicado.

**Próximos passos:** revisar visualmente as duas telas em desktop e celular e ajustar se a proporção dos campos precisar de refinamento.

## Cabeçalho da evolução mensal — 29/11/2026

**Pedido confirmado pelo usuário:** apresentar a evolução mensal de Juros Compostos e Juros Simples no padrão visual do cronograma de financiamento, com a faixa de abertura mais clara e compacta.

**Implementação:** o detalhe mensal já começava recolhido. O cabeçalho agora diz “Ver evolução mês a mês”, informa a quantidade total de meses da simulação e mantém a seta de expansão. O contorno claro existente foi preservado; a contagem usa tipografia secundária e números tabulares. A tabela, paginação, retiradas e cálculos não mudaram. O componente é usado somente nas telas de Juros Compostos e Juros Simples.

**Validações locais:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. Revisão visual manual não foi executada.

**CI do PR:** o build geral, typecheck e browser smoke passaram; o workflow ficou vermelho por um teste independente da Mente (13/14 passou). A suíte estendida de calculadoras passou em 35/38: as três falhas foram expectativas antigas fora desta alteração, em Amortização, Custo CLT e exibição inicial do gráfico. A comparação de regressão do Desencurtador ainda estava em andamento no momento da publicação; não é relacionada a esta mudança.

**Publicação:** PR #234 incorporado em 29/11/2026 no commit `4340220969354c48a1b0f907ab4714ec719ccf50`. Deploy Vercel `dpl_5JuGGF5iK6U7ktRuDRs6YxPBHxeb` ficou `READY` em produção e associado a `matheus2t.com.br`.

**Checkpoint para desfazer:** branch `checkpoint/calculators-monthly-evolution-before-2026-11-29` aponta para `ca09f05b1087993f92330798f0f391ae3b2ff6b3`, o estado anterior à mudança. O deploy de produção anterior foi `dpl_67KHytthHMGGUWRJ5nGJ5MTLGiSB`. Não houve rollback.

**Próximos passos:** revisar a aparência da faixa em desktop e celular; se precisar desfazer, restaurar o deploy anterior ou reverter o commit de publicação.

## Visual da evolução mensal em Juros Compostos e Simples — 29/11/2026

**Pedido confirmado pelo usuário:** igualar a evolução mensal das duas calculadoras ao painel aberto de financiamento mostrado nas imagens, com contorno claro e conteúdo organizado.

**Implementado:** ao expandir o mês a mês, Juros Compostos e Juros Simples mostram um painel interno com título “Evolução do investimento”, resumo do período visível, tabela com moldura própria e paginação. O resumo apresenta aportes, juros, total investido ou retiradas e saldo final, conforme o cenário. Os números são agregados a partir das linhas já calculadas e visíveis na página atual. Fórmulas, dados mensais, retirada, cálculo e navegação foram preservados. Arquivos: `frontend/src/components/results-table.ts` e `frontend/styles/_finance.scss`.

**Validações locais:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. Testes automatizados não foram executados localmente. No CI do PR, o build/typecheck/browser smoke passou; a suíte estendida de calculadoras terminou em 35/38, com três falhas de expectativas antigas em Amortização, Custo CLT e gráfico de Aluguel x Financiamento, fora desta alteração.

**Conferência visual em produção:** abri a evolução e conferi o painel nas telas de Juros Compostos e Juros Simples em `https://matheus2t.com.br`; a moldura, os resumos, a tabela e a paginação aparecem nas duas. Verifiquei Juros Compostos no tema claro e Juros Simples no tema escuro.

**Publicado:** PR [#235](https://github.com/Matheus2t/hub-pessoal/pull/235), merge commit `6605e4dc428c3dc648a930a1585b132a4f3d52a7`. Deploy Vercel `dpl_4UA1NBNwMesTsYuzsuWHnDoYuypD` confirmado `READY` em produção, com alias `matheus2t.com.br`.

**Checkpoint para desfazer a mudança de interface:** branch `checkpoint/interest-ledger-before-2026-11-29`, no commit `0e3758da9e5cf92140b934d9373e508411452078`. O deploy de produção anterior era `dpl_5JuGGF5iK6U7ktRuDRs6YxPBHxeb`. Não houve rollback.

## Contorno da faixa recolhida do mês a mês — 29/11/2026

**Pedido confirmado:** a segunda imagem enviada mostra o estado atual, sem borda na faixa fechada; a primeira imagem é a referência. A faixa “Ver evolução mês a mês”, em Juros Compostos e Juros Simples, deve ficar contornada dentro do cartão externo, como “Ver parcelas e saldo devedor” nos financiamentos.

**Alteração:** removida a classe redundante `panel` do elemento de detalhes em `frontend/src/components/results-table.ts`. O seletor `.workspace-panel .panel` zerava borda, fundo e espaçamento de painéis aninhados; sem essa classe, o estilo de `.results-details` mantém a borda interna clara. A mudança no componente compartilhado vale para as duas calculadoras. Nenhuma fórmula ou dado foi alterado.

**Validação:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram localmente. A suíte estendida do CI ficou em 35/38, com falhas preexistentes em Amortização (timeout ao preencher campo), Custo CLT (seletor de resumo duplicado) e gráfico de Aluguel x Financiamento (expectativa de gráfico visível). Os checks de build e saúde de produção passaram. Em produção, após simular ambas as calculadoras, confirmei visualmente a borda da faixa fechada nas duas telas.

**Publicação:** PR [#237](https://github.com/Matheus2t/hub-pessoal/pull/237), commit `0f9f319ad7839a2d2b8e2b8421102ecf8e00abfe`. Deploy de produção Vercel `dpl_Coo5rJ3YCeh7WT9SMXqPnvMvS2m1` terminou `READY`, com alias `matheus2t.com.br`.

**Checkpoint para desfazer:** branch `checkpoint/interest-ledger-collapsed-before-2026-11-29`, commit `51f4432abe1290a78c2467f864acd73c538a75d1`, que preserva o estado anterior a esta borda. O deploy anterior era `dpl_4UA1NBNwMesTsYuzsuWHnDoYuypD`. Não houve rollback.

**Próximos passos:** nenhuma alteração visual pendente nesta solicitação. Corrigir as três expectativas antigas do CI em uma etapa separada.

## Empréstimo privado — 29/11/2026

**Pedido confirmado:** adicionar uma calculadora simples para simular empréstimos entre pessoas particulares. O nome da ferramenta é **Empréstimo privado**. A tela trata somente da projeção financeira do contrato: não inclui cobrança, multas, penalidades nem pagamentos intermediários.

**Regras confirmadas:** informar valor emprestado, prazo em meses e taxas mensais. Uma taxa única é repetida durante todo o prazo; para variar, o usuário informa uma taxa por mês, separada por ponto e vírgula (por exemplo, `2; 3; 4`). Uma sequência variável precisa ter exatamente o mesmo número de taxas que o prazo. Cada taxa incide sobre o saldo atualizado do mês anterior, e os juros são capitalizados mensalmente e arredondados para centavos. O prazo máximo é 600 meses e a taxa mensal aceita vai de 0% a 100%.

**Implementação:** a ferramenta aparece no catálogo e usa a mesma estrutura de painel das calculadoras financeiras. O resultado destaca saldo projetado, valor emprestado e juros do contrato; a evolução mensal começa recolhida e mostra taxa, juros e saldo em páginas de até 12 meses. A API calcula a simulação sem persistir os dados.

**Arquivos alterados:** `frontend/src/catalog.ts`, `frontend/src/components/app-shell.ts`, `frontend/src/components/sidebar.ts`, novo `frontend/src/components/private-loan-calculator.ts`, `frontend/styles/_finance.scss`, `frontend/styles/_workspace.scss`, `frontend/tests/private-loan.spec.ts`, expectativas do catálogo em `frontend/tests/navigation.spec.ts`, `frontend/tests/monochrome.spec.ts`, `frontend/tests/cdi-dollar.spec.ts`, `frontend/tests/extended-finance.spec.ts` e `frontend/tests/ipca.spec.ts`, `.github/workflows/extended-finance-validation.yml`, `backend/app/finance.py`, `backend/tests/test_finance.py` e esta documentação.

**Validação local:** `npm run build` passou, incluindo typecheck e builds de JavaScript/CSS. `PYTHONPATH=backend python -m pytest backend/tests/test_finance.py -q` passou (30 testes). `git diff --check` passou. O teste Playwright foi criado e adicionado ao workflow de calculadoras, mas não pôde ser executado neste runtime: o download do Chromium foi bloqueado (HTTP 403). CI e revisão visual ainda estão pendentes.

**Publicação inicial:** PR [#246](https://github.com/Matheus2t/hub-pessoal/pull/246), incorporado em 29/11/2026 no commit `17f9d6391a1f88847d097ffe8a861a381b229734`. Deploy Vercel `dpl_BXExzcai9RuiL21B8U3eUbGAVj74` ficou `READY`, associado a `matheus2t.com.br`. O checkpoint anterior à inclusão da calculadora é `checkpoint/private-loan-calculator-before-2026-11-29`, commit `6f143f3f3ea26022d48d6c64f88678b8f0b597ed`.

**CI inicial:** build, typecheck, backend nas plataformas Ubuntu e Windows, smoke visual e regressão de cópia passaram. O novo teste Playwright confirmou o envio da sequência `2; 3; 4`, o saldo final e a tabela recolhida. A suíte extensa ficou em 36/39; as três falhas são expectativas antigas em Amortização, CLT e exibição do gráfico de financiamento, já registradas como pendências anteriores em `docs/finance.md`.

**Estado final:** implementação publicada e conferida em produção. As correções visuais e seus registros finais estão na seção “Composição horizontal do Empréstimo privado”.

## Composição horizontal do Empréstimo privado — 29/11/2026

**Pedido confirmado:** deixar a calculadora no padrão horizontal das demais, sem uma coluna vazia ao lado. O usuário prefere uma tela enxuta, mantendo a tabela mensal recolhida.

**Alterações concluídas:** formulário e resultado ocupam linhas completas; em telas largas, valor, prazo e taxas permanecem na mesma linha tanto antes quanto depois do cálculo. Em telas estreitas os campos se empilham. O resumo fica abaixo do formulário, os três valores aparecem juntos e a evolução mensal pode ser aberta. Nenhuma regra financeira mudou.

**Publicação:** PR #249 integrado no commit `bf8950162fa55db9add594829e1a824dd0f76def`, deploy Vercel `dpl_G3pftqCRm3zPyeG5muCSpFU8oZ72` (`READY`). Após revisão ao vivo, a segunda correção foi integrada pelo PR #250 no commit `abbf3b0605015e35ff0717afadb17ba8de9ae529` e publicada no deploy `dpl_3xwdboJfL2R9iZDwWz551fqbqwzA` (`READY`), com alias `matheus2t.com.br`.

**Validações:** build de produção e regressão de cópia passaram; o teste Playwright da calculadora passou incluindo a posição horizontal dos campos após calcular. A suíte estendida registrou 36 aprovados e três falhas antigas, fora do Empréstimo privado: timeout em Amortização, seletor ambíguo em CLT e gráfico de financiamento recolhido. Na revisão visual manual da versão final, o cenário de R$ 1.000,00 por 3 meses a 2%, 3% e 4% apresentou saldo de R$ 1.092,62 e juros de R$ 92,62; a tabela mostrou os três meses corretamente.

**Checkpoints:** `checkpoint/private-loan-fields-before-2026-11-29` retorna à produção imediatamente anterior ao ajuste final (commit `bf8950162fa55db9add594829e1a824dd0f76def`, deploy `dpl_G3pftqCRm3zPyeG5muCSpFU8oZ72`). `checkpoint/private-loan-layout-before-2026-11-29` retorna ao estado antes da primeira correção visual (commit `17f9d6391a1f88847d097ffe8a861a381b229734`, deploy `dpl_BXExzcai9RuiL21B8U3eUbGAVj74`). O checkpoint anterior à criação da calculadora permanece em `checkpoint/private-loan-calculator-before-2026-11-29`.

**Próximos passos:** nenhum ajuste pendente dentro do escopo confirmado.

## Meta de investimento — 02/12/2026

**Decisão confirmada:** adicionar uma calculadora chamada **Meta de investimento**, logo após Juros Simples no catálogo. A experiência deve ser direta e minimalista.

**Implementação:** a tela pede valor da meta, valor já investido, prazo em anos e rendimento anual estimado. O rendimento começa em 0%, para não pressupor retorno. O único resultado em destaque é o aporte mensal necessário; o resultado aparece somente depois do cálculo, sem gráfico, tabela ou painel vazio. Se o saldo atual já alcançar a meta no prazo informado, o aporte calculado é R$ 0,00 e a explicação informa isso.

**Regra de cálculo:** o rendimento anual é convertido em uma taxa mensal efetiva equivalente. Os juros são arredondados a centavos em cada mês e o aporte é considerado no fim do mês. A calculadora procura o menor aporte em centavos que atinge a meta no prazo. Não estima impostos ou tarifas. O prazo aceito é de 1 a 50 anos; o rendimento de 0% a 100% ao ano.

**Arquivos:** `backend/app/finance.py`, `backend/tests/test_finance.py`, `frontend/src/catalog.ts`, novo `frontend/src/components/investment-goal-calculator.ts`, `frontend/src/components/app-shell.ts`, `frontend/src/components/sidebar.ts`, `frontend/styles/_workspace.scss`, `frontend/tests/extended-finance.spec.ts`, expectativas atualizadas do catálogo em `frontend/tests/navigation.spec.ts`, `frontend/tests/monochrome.spec.ts`, `frontend/tests/cdi-dollar.spec.ts` e `frontend/tests/ipca.spec.ts`, além do workflow `.github/workflows/extended-finance-validation.yml`.

**Validações:** `npm run build` e `git diff --check` passaram localmente. O workflow GitHub `2T extended calculators validation` passou, incluindo typecheck, build e jornada em Chromium; `Backend Python tests` também passou. A checagem mais ampla `Calculator copy regression` falhou em testes antigos de Renda Fixa que ainda esperam painéis de comparação e uma tabela de 24 linhas, removidos/alterados no commit #299; não aponta falhas na nova calculadora. O pytest e Playwright locais não puderam ser executados por dependências ausentes no runtime (SQLAlchemy e Microsoft Edge).

**Publicação:** PR #300 integrado à `main` no commit `c00cad7b95de289a242e8259f5b9ebc562ca1286`. Deploy Vercel `dpl_8VooPjXvi9fEHHSLkLpXtguYTb9r` concluído (`READY`) com o domínio `matheus2t.com.br`, conferido no commit correto. A calculadora está disponível em `https://matheus2t.com.br/#/meta-investimento`.

**Checkpoint para desfazer:** branch `checkpoint/investment-goal-main-before-2026-12-02`, no commit `bebb8f786228ab6af58b08aef84b1eb4ae06ad88`, que preserva a `main` antes da calculadora e os dois commits mais recentes incorporados antes dela. O checkpoint inicial `checkpoint/investment-goal-before-2026-12-02` em `fde72b497872470cd77f615e9a02593bd341ebf8` também permanece intacto. O deploy anterior à mudança era `dpl_9bbkqaCsK5rucrZWCEBpkXr7AP5L`.

**Estado:** concluída e publicada.

**Próximos passos:** nenhum ajuste pendente no escopo da Meta de investimento. Revisar em separado os testes antigos de Renda Fixa apontados pela regressão mais ampla.

## Revisão minimalista das 12 calculadoras — 10/12/2026

**Pedido confirmado:** reduzir texto e ruído visual nas 12 ferramentas do catálogo, mantendo suas funcionalidades e regras de cálculo. O trabalho foi isolado na branch `codex/calculators-minimalist-preview`, baseada no `origin/main` de 09/12/2026. A solicitação é para avaliação em localhost; não criar PR, integrar à `main` nem publicar.

**Alterações de interface:** mensagens genéricas de “simulação concluída” foram removidas; estados desatualizados continuam visíveis, em mensagens mais curtas. Instruções repetidas nos campos foram cortadas, textos de vazio padronizados e premissas de cálculo movidas para seções recolhidas. A composição detalhada do CLT e das alternativas de moradia, a memória de CDI x Dólar, metodologia e fonte do IPCA, tabelas, gráficos e demais opções continuam acessíveis. O resumo de CDI x Dólar comunica a diferença em uma única frase. Nenhuma fórmula, unidade, arredondamento, validação, valor padrão, chamada de API ou controle funcional foi alterado.

**Arquivos da interface:** componentes das 12 calculadoras em `frontend/src/components/`, estilos em `frontend/styles/_calculator.scss`, `_cdi-dollar.scss` e `_ipca-calculator.scss`; descrição do catálogo em `README.md`. As regressões Playwright atualizadas estão em `frontend/tests/`.

**Validação:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. A suíte Playwright selecionada passou em **77/77 testes** no preview local. O teste que espera frontend, assets e API em uma única porta foi excluído porque o ambiente local serve frontend em `localhost:3000` e API em `localhost:8000`. Revisão visual no navegador confirmou o exemplo de R$ 1.000,00, aporte de R$ 100,00, taxa de 1% a.m. por 3 meses: patrimônio final de R$ 1.333,31, total investido de R$ 1.300,00 e juros de R$ 33,31; a fórmula está recolhida e o status genérico não aparece.

**Prévia local:** frontend no worktree isolado em `http://localhost:3000/#/calculadora`, com a API local em `localhost:8000`. A mudança está **não publicada** e não foi integrada à `main`; a branch `codex/calculators-minimalist-preview` serve para revisão do usuário.

**Próximo passo:** revisão do usuário pela prévia local antes de decidir novos ajustes ou publicação.

### Ajuste inicial de Juros Compostos — 10/12/2026

Campos de capital inicial, aporte mensal, retirada e taxa vazios são enviados como `0`. O prazo continua exigindo no mínimo um ano ou um mês. Em anos, aceita apenas valores inteiros de 1 a 50; o limite só aparece como aviso quando ultrapassado. Valores fracionários convertidos ao alternar de meses para anos não são arredondados: a tela pede anos inteiros ou o retorno para meses. A opção de taxa passa a se chamar **Anual**; a conversão efetiva da taxa permanece igual.

**Validação local:** `npm run typecheck`, `npm run build:js`, `git diff --check` e `npm run test:e2e -- frontend/tests/finance.spec.ts` passaram; a suíte de formulários concluiu em 11/11. A prévia e o código continuam sem publicação.

### Campos e gráfico de Aluguel x Financiamento — 10/12/2026

**Pedido confirmado:** exibir `0` nos campos de valor e taxa vazios de Juros Compostos, limitar a duas casas decimais os defaults de taxa com precisão excessiva, permitir recolher o gráfico de Aluguel x Financiamento e iniciar o rendimento anual dos investimentos em 12%.

**Implementação:** Juros Compostos mostra `0` como placeholder nos campos em que vazio já é calculado como zero; o prazo continua sem esse placeholder porque exige pelo menos um período. Os defaults anuais de Juros Compostos e PRICE/SAC passam de `10,0339` para `10,03` e de `12,68250301` para `12,68`; taxas digitadas e conversões de unidade não foram arredondadas. Aluguel x Financiamento começa com rendimento dos investimentos em `12% a.a.`. Depois da comparação, o gráfico continua visível inicialmente e pode ser ocultado ou reexibido pelo botão no resumo; ocultá-lo não altera a simulação.

**Validação final:** `npm run build` e `git diff --check` passaram após o rebase sobre a `main` atualizada. A regressão Playwright selecionada das calculadoras concluiu em **70/70 testes**, incluindo os placeholders vazios, defaults de taxa, gráfico de Aluguel x Financiamento e responsividade. A validação de produção repetiu um cálculo com capital inicial e taxa vazios, aporte de R$ 100 por mês durante 1 ano: patrimônio final de R$ 1.200,00, total investido de R$ 1.200,00 e juros de R$ 0,00. Na mesma revisão ao vivo, Aluguel x Financiamento iniciou com rendimento de 12% a.a.; o gráfico foi ocultado e o resumo permaneceu visível. Não houve erros de console na página de Juros Compostos.

**CI do GitHub:** `Validar build 2T`, `2T extended calculators validation` e `Verificar 2T Learn em produção` passaram para o commit integrado. `Calculator copy regression` falhou em 17 casos antigos de Renda Fixa que esperam painéis ausentes no estado atual; nenhum arquivo de Renda Fixa foi alterado nesta revisão e a pendência já aparecia nas notas anteriores. A comparação Playwright completa concluiu no GitHub: a base teve 154 falhas e a candidata 132; foram 0 falhas novas e 22 falhas resolvidas. O workflow compara o resultado com a `main` e mantém explícitas as falhas preexistentes.

**Publicação confirmada:** PR [#322](https://github.com/Matheus2t/hub-pessoal/pull/322) integrada à `main` em 10/12/2026 no commit `cd6d3996f9cbb75ce974aff8d7a0950b835ffd0c`. Deploy Vercel [`dpl_4K2m2Waki1uDY4K7zFanVY3LCNGT`](https://vercel.com/matheus2ts-projects/matheus2t/dpl_4K2m2Waki1uDY4K7zFanVY3LCNGT) ficou `READY`, associado ao mesmo SHA e com alias `matheus2t.com.br`. A área de Calculadoras foi conferida no domínio público: [Juros Compostos](https://matheus2t.com.br/#/calculadora) e [Aluguel x Financiamento](https://matheus2t.com.br/#/aluguel-vs-financiamento).

**Checkpoints remotos:** `checkpoint-calculators-main-before-20261210` preserva a `main` anterior à revisão, commit `d5989f51764012118d868e434503cf1fb7cdba5e`; `checkpoint/calculators-minimalist-ready-2026-12-10` preserva o release candidate validado, commit `d51ad0a246dd671b3020ce88110a589d64b7a3fc`.

**Limitações e próximos passos:** a prévia local não tem banco configurado, então o histórico opcional responde 503; os cálculos continuam respondendo. A pendência de testes antigos de Renda Fixa deve ser revisada separadamente. As alterações de calculadoras estão publicadas e não há próximo passo pendente dentro do escopo desta revisão.

### Renegociação do aluguel e despesas de quem aluga — 11/12/2026

**Pedido:** representar um possível desconto negociado no aluguel a cada três anos e custos adicionais que existam apenas no cenário de aluguel.

**Implementação na branch de preview:** os parâmetros avançados incluem **Desconto no aluguel a cada 3 anos** (0% por padrão) e **Despesas extras de quem aluga, por mês** (R$ 0 por padrão). O desconto é aplicado no início do 4º, 7º ano e seguintes, após os reajustes anuais configurados. As despesas extras entram no custo mensal do cenário alugado e podem receber uma média anual dividida por 12. A tabela mensal separa aluguel e extras. Móveis e eletrodomésticos comuns às duas opções não são custos exclusivos do aluguel.

**Fórmula:** aluguel mensal = aluguel inicial × (1 + aumento anual) elevado aos reajustes anuais × (1 − desconto de renovação) elevado ao número de renovações de três anos. O fluxo mensal compara aluguel mais extras com parcela mais despesas de quem compra; a opção de menor custo investe a diferença à taxa mensal equivalente do rendimento anual. Ambos os parâmetros começam em zero, preservando os resultados anteriores.

**Validação anterior à publicação:** npm run typecheck, npm run build e git diff --check passaram; com o servidor local ativo, a suíte frontend/tests/extended-finance.spec.ts passou em 14/14 testes. A nova branch será validada pelo build do Vercel.

**Publicação:** branch codex/aluguel-financiamento-preview-20261211 publicada no GitHub. Preview Vercel da branch em [Abrir Aluguel x Financiamento](https://matheus2t-git-codex-aluguel-financia-cbab3b-matheus2ts-projects.vercel.app/#/aluguel-vs-financiamento). O endereço acompanha a versão mais recente da branch; main e produção permanecem intactas.


### Catálogo de Calculadoras — cards compactos e acento azul — 11/12/2026

**Pedido:** reduzir os cantos arredondados da área de Calculadoras, usar o azul da proposta da home e retirar as descrições secundárias exibidas nos cards.

**Implementação:** os cards agora são horizontais e compactos, com ícone, nome e seta de acesso; descrições e a categoria repetida foram removidas da apresentação. Os cards e os ícones usam cantos retos. O azul segue os valores do preview da home: #8db7ef no tema escuro e #35689f no claro, com fundos e contornos correspondentes. A busca, os 12 destinos e os dados de descrição usados pela busca foram preservados; cálculos e formulários não foram alterados.

**Arquivos:** frontend/src/components/calculator-catalog.ts, frontend/styles/_home.scss, frontend/tests/navigation.spec.ts e frontend/tests/monochrome.spec.ts.

**Validação:** npm run typecheck e npm run build passaram. As suítes frontend/tests/navigation.spec.ts e frontend/tests/monochrome.spec.ts passaram em 9/9 testes; a navegação foi conferida em 1920, 1366, 768, 390 e 320 px, nos dois temas. git diff --check também passou.

**Preview:** a alteração fica na branch codex/aluguel-financiamento-preview-20261211. O alias [Abrir Calculadoras](https://matheus2t-git-codex-aluguel-financia-cbab3b-matheus2ts-projects.vercel.app/#/calculadoras) acompanha a versão mais recente da branch. A main e a produção não foram alteradas.


### Revisão do Catálogo — identidade monocromática e hierarquia — 11/12/2026

**Pedido:** revisar o catálogo após a primeira proposta de cards compactos com acento azul.

**Implementação:** removido o azul específico do catálogo; os cards voltam a usar a paleta monocromática do projeto, com contornos discretamente arredondados. Foram mantidos compactos, agora exibindo a categoria “Calculadoras”, o nome da ferramenta e a ação “Abrir calculadora”. A subdescrição não aparece nos cards; permanece disponível à busca. Busca, ordem, destinos e cálculos continuam iguais.

**Arquivos:** frontend/src/components/calculator-catalog.ts, frontend/styles/_home.scss, frontend/tests/navigation.spec.ts e frontend/tests/monochrome.spec.ts.

**Validação:** npm run typecheck, npm run build e git diff --check passaram. As suítes frontend/tests/navigation.spec.ts e frontend/tests/monochrome.spec.ts passaram em 9/9 testes, com navegação conferida em 1920, 1366, 768, 390 e 320 px, nos temas claro e escuro.

**Publicação:** preview Vercel da branch codex/aluguel-financiamento-preview-20261211 em READY; alias [Abrir Calculadoras](https://matheus2t-git-codex-aluguel-financia-cbab3b-matheus2ts-projects.vercel.app/#/calculadoras). Main e produção não foram alteradas.


### Rodapé do Catálogo de Calculadoras — 13/12/2026

**Pedido:** corrigir o espaço sobrando abaixo do rodapé na tela de Calculadoras.

**Implementação:** somente no catálogo, a página distribui a altura livre da janela entre a lista e o rodapé. Com espaço suficiente, o rodapé termina a 24 px do fim da janela; se o conteúdo for mais alto que a janela, ele continua após os cards e a página rola normalmente. As demais áreas não mudam.

**Arquivos:** `frontend/styles/_layout.scss` e `frontend/tests/navigation.spec.ts`.

**Validação:** `npm run build` já havia passado com essa regra de layout; inspeção local em janela de 720 px confirmou 24 px entre o fim do rodapé e o fim da janela. A suíte Playwright foi tentada, mas o Edge headless encerrou antes de executar os casos; a primeira tentativa também esbarrou na pasta temporária padrão e foi redirecionada para a pasta de trabalho.

**Preview confirmado:** deployment Vercel `dpl_5jfS2aeSxeZpzmguzPRWBBLZcTEB` ficou `READY` no commit `3966baeab26f420c106c6c5a3c426d2fc80ad130`; o alias [Abrir Calculadoras](https://matheus2t-git-codex-aluguel-financia-cbab3b-matheus2ts-projects.vercel.app/#/calculadoras) respondeu HTTP 200 e abriu o catálogo com 12 cards. Main e produção não foram alteradas.


### Busca mais retangular no Catálogo — 13/12/2026

**Pedido:** deixar a barra de pesquisa do catálogo menos arredondada.

**Implementação:** o raio dos cantos passou de 8 px para 6 px, combinando com o contorno dos cards. Tamanho, posição, busca e demais telas permanecem iguais.

**Validação:** `npm run build` e `git diff --check` passaram. A inspeção do preview confirmou `border-radius: 6px` e 12 cards. O Playwright local não iniciou: o Edge headless encerrou antes dos testes; foi adicionada uma expectativa de 6 px em `frontend/tests/navigation.spec.ts` para execução futura.

**Preview confirmado:** deployment Vercel `dpl_HvMsDEPaXpNcY8QYksC9Etc99VRU` ficou `READY` no commit `621cbf58452debe3cb092c712dd09f8913911bd4`. O alias [Abrir Calculadoras](https://matheus2t-git-codex-aluguel-financia-cbab3b-matheus2ts-projects.vercel.app/#/calculadoras) abriu o catálogo atualizado. Main e produção não foram alteradas.


### Ajustes de hierarquia e busca no Catálogo — 13/12/2026

**Pedido:** aplicar cinco refinamentos visuais ao catálogo sem alterar as calculadoras.

**Implementação:** grade com três colunas entre 1001 e 1199 px; pesquisa alinhada ao título, com lupa e botão acessível para limpar e manter o foco; cartões com contorno mais visível no hover e foco do teclado; rótulo de categoria menor e mais leve. A busca segue filtrando pelos mesmos dados e os 12 destinos foram preservados.

**Arquivos:** `frontend/src/components/calculator-catalog.ts`, `frontend/src/ui.ts`, `frontend/styles/_home.scss` e `frontend/tests/navigation.spec.ts`.

**Validação:** `npm run build` passou, incluindo typecheck e geração de CSS/JS; `git diff --check` passou. No preview, foram conferidos os 12 cards, lupa, raio de 6 px, rótulo menor, filtro “sac” (1 resultado) e botão limpar (12 resultados novamente, foco devolvido à busca). A suíte Playwright local não foi executada: não há navegador instalado no runtime; `npx playwright install --list` falhou ao acessar o diretório `.links` do sandbox.

**Preview confirmado:** deployment Vercel `dpl_HRKBkFWEJPu9L6SUPJbGLYW8pGbL` ficou `READY` no commit `2f0c0161980565edf29c860d23233df91d3aec1d`. O alias [Abrir Calculadoras](https://matheus2t-git-codex-aluguel-financia-cbab3b-matheus2ts-projects.vercel.app/#/calculadoras) abriu a versão atualizada. Main e produção não foram alteradas.
