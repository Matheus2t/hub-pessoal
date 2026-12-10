# Calculadoras financeiras adicionais — 2T

Implementadas no navegador em `frontend/src/extended-finance.ts`, sem dependência de APIs externas e sem armazenar dados do usuário.

## Aposentadoria
Planejamento **privado**, não estimativa do INSS. Usa rentabilidade **efetiva anual** convertida para mensal por `(1 + taxa_anual)^(1/12) - 1`. Patrimônio aumenta com capitalização e aportes **no fim** de cada mês. A renda desejada informada é em reais de hoje e é inflacionada até a data da aposentadoria. Patrimônio-meta = renda mensal futura × 12 / taxa anual de retirada. Aporte necessário calculado por anuidade postecipada. Impostos, taxas, volatilidade, longevidade, sequências negativas de retornos e renda pública não integram o modelo; taxa de retirada é hipótese, não promessa.

## Aluguel x Financiamento
Usa PRICE ou SAC, taxa de financiamento anual efetiva e reajuste do aluguel **uma vez por ano**. Imóvel tem valorização composta mensal equivalente à taxa anual. Comparação patrimonial equitativa: quem aluga começa investindo o dinheiro que a compra exigiria para entrada e custos iniciais; em cada mês, a alternativa que gastar menos com moradia investe a diferença. Comprar = valor do imóvel − saldo devedor + carteira financeira do comprador. Alugar = carteira financeira do locatário. O custo extra de propriedade exclui despesas comuns às duas alternativas; saldos líquidos não incluem tributos, custos de venda nem manutenção indexada.

## Amortização
Calcula prestações PRICE e SAC, juros sobre saldo devedor, amortização principal e extras. Amortização única e recorrente é aplicada após a prestação regular do mês, até zerar o saldo. Em modo **redução do prazo**, mantém prestação PRICE ou quota de amortização SAC originais; em modo **redução das parcelas**, recalcula a prestação PRICE ou quota SAC para o saldo e prazo remanescentes. Compara cronogramas com e sem antecipação. Não considera indexadores (TR, IPCA), CET, seguro, mudanças contratuais ou tarifas.

## Custo CLT
Provisão anual = 12 salários + 13º + adicional de 1/3 de férias. **Não** adiciona um 13º salário referente a férias, pois a remuneração ordinária dos 30 dias já integra os 12 salários. Encargos patronais parametrizáveis (FGTS, INSS patronal, RAT/FAP efetivo, terceiros) calculados sobre remuneração anual de referência. Benefícios e outros custos não salariais adicionados por 12 meses, sem incidência automática. As alíquotas iniciais são exemplos e **não** substituem enquadramento tributário e FPAS da empresa. Simples Nacional em geral já inclui CPP no DAS, exceto Anexo IV. Cálculo exclui férias indenizadas, rescisão, SAT variável, adicionais de convenções, quotas e contribuições específicas, seguro, remuneração variável, faltas e desonerações.

Fontes de referência oficiais:
- FGTS 8%: https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/areas-de-atuacao/fgts-fundo-de-garantia-do-tempo-de-servico
- Contribuição patronal e bases: https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/tributos/contribuicoes-previdenciarias-pj
- Simples Nacional Anexo IV: https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/cobrancas-e-intimacoes/contribuicao-previdenciaria-anexo-iv-do-simples-nacional
- Incidência no 13º e terço de férias: https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/pagamentos-e-parcelamentos/emissao-e-pagamento-de-darf-das-gps-e-dae/calculo-de-contribuicoes-previdenciarias-e-emissao-de-gps/tabela-de-incidencia-de-contribuicao

## Navegação e manutenção
- `#/aposentadoria`
- `#/aluguel-vs-financiamento`
- `#/amortizacao`
- `#/custo-clt`
- Presets editáveis e avisos estão em `extended-finance-calculator.ts`.
- Testes de regressão e responsividade: `frontend/tests/extended-finance.spec.ts`.

## Clareza dos resultados e formulários — 29/11/2026

Na branch `codex/calculator-results-and-input-review` (base `main` em `0b4d5e5`), os resultados receberam uma explicação curta para contextualizar o número destacado. As tabelas mensais, composições longas e ressalvas começam recolhidas; o resumo principal permanece à vista.

Na Amortização, os campos extras e o modo de aplicação ficam agrupados em “Amortização extra (opcional)”. O campo de amortização única começa em `0`, para não ativar uma antecipação sem escolha do usuário; o resumo recolhido indica “sem valor único”. O campo do mês só é mostrado para um valor único positivo. Os cálculos permanecem inalterados.

Correção solicitada em 29/11/2026: o valor inicial da amortização única foi ajustado para zero e o teste verifica o campo e o resumo recolhido. PR #226 foi incorporado no commit `f3e5a15802fbddf4d8e639457ddac6dad188cd72`; a suíte específica passou em 38/38 testes e o deploy de produção no Vercel está `READY`, com alias `matheus2t.com.br`. Nenhuma fórmula foi alterada.

Validações: `npm run typecheck`, `npm run build:css` e `npm run build:js` aprovados; 38/38 testes da suíte específica de calculadoras passaram no GitHub Actions. A comparação geral encontrou 6 falhas adicionais nos testes de alinhamento, todos por expectativas antigas de cronogramas abertos e do título do comparador; os testes foram atualizados no commit `df16b9d`, sem alterar a interface. A comparação completa ainda não foi repetida. A tentativa local da especificação de alinhamento não iniciou porque o binário Chromium do Playwright não está disponível neste ambiente. Não houve revisão manual visual em navegador. PR #225 foi incorporado no commit `20cd909` e publicado em produção pelo Vercel. Próximos passos: rerodar a comparação completa e revisar o uso real antes de planejar novas calculadoras.

## Revisão visual e clareza dos campos — 29/11/2026

**Estado desta etapa:** implementado e publicado pelo PR #227. O commit de produção é `452ada37ee5539b56dd5597322e136628eb3da35`; o deploy Vercel `dpl_HrUTBTfkB8DXiCK723L381JjVZdR` está `READY`, com alias `matheus2t.com.br`.

- **Aposentadoria:** gráfico removido para reduzir informação na tela inicial; resumo, explicação curta e tabela mensal recolhida permanecem.
- **Aluguel x Financiamento:** o usuário considera o layout inicial confuso e pediu para simplificá-lo. Redesign adiado para a próxima etapa, conforme “depois a gente arruma”.
- **Amortização:** prazo começa em anos (20 anos no preset), com conversão para meses se selecionada. A tela esclarece que cada parcela normal já amortiza o saldo; a área recolhida agora é chamada “Pagamentos antecipados (opcional)” e contém somente valores adicionais. Sem antecipação, o resultado mostra juros previstos, primeira parcela e prazo, e a tabela exibe parcela, juros, amortização e saldo. A comparação e o gráfico só aparecem se houver antecipação. Fórmulas permanecem iguais.
- **Custo CLT:** adicionados texto por regime e um dicionário recolhido para CPP/INSS patronal, RAT/FAP, terceiros, FGTS e descontos do trabalhador. A tela informa que o simulador estima a folha, não calcula o DAS, e que no Anexo IV a CPP fica fora do DAS. Valores e regras de cálculo não foram alterados. A remoção do gráfico foi aplicada ao pedido de simplificação; há uma observação conflitante do usuário elogiando esse mesmo gráfico, então a decisão de mantê-lo ou restaurá-lo segue aberta.

Fontes oficiais consultadas para o texto explicativo: Receita Federal, [contribuição previdenciária no Anexo IV do Simples Nacional](https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/cobrancas-e-intimacoes/contribuicao-previdenciaria-anexo-iv-do-simples-nacional) e [Perguntas e Respostas do Simples Nacional](https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/PerguntaoSN.pdf). O texto da interface não substitui o enquadramento fiscal da empresa.

**Validações executadas:** `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. Testes automatizados não foram executados e a inspeção visual manual da interface não foi concluída. O build de produção do Vercel concluiu em 19 segundos, ficou `READY` e o domínio `matheus2t.com.br` respondeu HTTP 200.

**Próximos passos:** esclarecer se o gráfico de custo CLT deve voltar; revisar o layout de Aluguel x Financiamento; fazer a revisão visual manual e continuar a revisão das calculadoras pelo uso real.

## Textos mais enxutos — 10/12/2026

Na branch local `codex/calculators-minimalist-preview`, os textos auxiliares longos de Aposentadoria, Aluguel x Financiamento, Amortização e Custo CLT começam recolhidos em **Premissas** ou nos detalhes do resultado. A comparação de moradia conserva a decomposição dos dois patrimônios e a trilha de parcelas; a explicação fiscal do CLT permanece em **Regras e encargos**. A mensagem de resultado desatualizado continua visível. Esta revisão só altera apresentação e texto; fórmulas, valores padrão e controles permanecem iguais. Ainda não publicada; disponível para revisão local.

## Seletor de prazo da Amortização — 29/11/2026

O seletor de prazo em “Meses/Anos” passou a usar o mesmo controle segmentado dos juros e financiamentos. A caixa nativa com lista do navegador foi removida; a borda sutil envolve apenas as opções clicáveis, sem borda no contêiner do rótulo. A conversão de prazo e os cálculos permanecem iguais.

**Validação e publicação:** typecheck, builds JS/CSS e `git diff --check` aprovados. Testes automatizados e revisão visual manual não foram executados. PR #229 integrado no commit `a4fc594f37f5724c0f95a547d9693c671db033f3`; deploy Vercel `dpl_7v6w5Z6hq64wAZLuL6EN97Pog2CU` está `READY`, com alias `matheus2t.com.br`. Página e assets CSS/JS responderam HTTP 200 e incluem a nova unidade segmentada.
