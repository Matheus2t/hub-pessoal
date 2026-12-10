# CDI x Dólar — hipóteses da calculadora 2T

Ferramenta `#/cdi-vs-dolar` (sem API, sem cotação automática). Compara duas alternativas de referência:

- **CDI:** investimento em BRL remunerado por um percentual da taxa CDI anual **constante e informada manualmente**. Capitalização estimada pelo fator diário equivalente ao CDI anual, com 252 dias úteis teóricos por ano e conversão `252 * dias_corridos/365,25`. Não usa fixações históricas reais, feriados nem curva futura.
- **Dólar:** comprar dólares no início com o mesmo montante em reais e manter a quantidade em USD, sem juros. A cotação final é **hipotética** e definida pelo usuário. A trajetória no gráfico é interpolada geometricamente entre cotação inicial e final.
- **Tributação:** se selecionado CDB/RDB com IR, alíquota aplicada **somente sobre lucro** no resgate simulado (22,5% até 180 dias; 20% de 181–360; 17,5% de 361–720; 15% acima de 720). Alternativa isenta supõe rendimento sem IR; o usuário precisa ajustar o percentual do CDI ao produto. Prazo limitado de 30 a 3.650 dias para excluir IOF.
- **Dólar de equilíbrio:** `cambio_inicial * (saldo_CDI_liquido / capital_inicial)`. É o preço hipotético de USD no vencimento em que as duas alternativas têm o mesmo valor em BRL.
- **Retorno em USD:** `(saldo_CDI_liquido/cambio_final)/(capital_inicial/cambio_inicial)-1`.

**Limitações importantes:** não há hedge garantido, proteção bancária cambial, spread de câmbio, IOF-câmbio, ganhos cambiais tributáveis, taxas de custódia, dividendos, investimento em moeda estrangeira, novas aplicações/aportes ou risco de crédito. A taxa DI real varia diariamente.

Referências:
- B3 — metodologia da Taxa DI: https://www.b3.com.br/pt_br/market-data-e-indices/indices/indices-de-segmentos-e-setoriais/di/metodologia-de-calcudo-acumulado-de-di/
- Receita Federal — tributação 2026: https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026
- CAIXA — CDB pós-fixado e incidência de IR/IOF: https://www.caixa.gov.br/voce/poupanca-e-investimentos/cdb/cdb-flex/paginas/default.aspx

## Interface simplificada (2026-11)

O prazo padrão pode ser escolhido diretamente: **6 meses, 1, 2, 3, 5 ou 10 anos** (anos tratados como 365 dias corridos neste modelo) ou **personalizado em dias**. A escolha usa o mesmo campo `days` do motor, sem mudar a fórmula financeira. Os quatro campos principais ficam visíveis; percentual do CDI e tributação foram movidos para **Opções avançadas**. Resultados destacam o câmbio de equilíbrio, diferença entre CDI e dólar, enquanto a memória de cálculo e a tabela mensal ficam acessíveis por expansão. O detalhamento mensal continua permitindo salto por ano.

## Refinamento da tabela mensal — 29/11/2026

No commit `bdc3154`, o contêiner rolável da evolução mês a mês recebeu uma borda externa destacada e cantos arredondados, usando o token visual `--border-highlight`. Cálculos e dados da tabela não mudaram. Publicado pelo PR #227 no commit `452ada37ee5539b56dd5597322e136628eb3da35`; deploy Vercel `dpl_HrUTBTfkB8DXiCK723L381JjVZdR` ficou `READY` e `matheus2t.com.br` respondeu HTTP 200. Builds JS/CSS e typecheck passaram; testes automatizados e revisão visual manual não foram executados/concluídos.

## Prazo flexível e leitura do resultado — 04/12/2026

O prazo da interface agora aceita qualquer número inteiro de **1 a 60 anos**. O motor recebe esse período como `anos * 365 dias`, seguindo a convenção já usada pela calculadora; o detalhamento continua mensal e pode alcançar 720 meses. O limite do motor foi ampliado de 3.650 para 21.900 dias. As fórmulas financeiras e hipóteses não mudaram.

O resumo agora mostra, em valores numéricos:

- saldo final líquido do CDI e saldo dos dólares convertidos para reais;
- ganho ou perda de cada alternativa em relação ao capital inicial;
- qual alternativa terminou à frente e por quanto;
- cotação futura de equilíbrio do dólar, exibida com até quatro casas decimais, na qual os saldos ficam iguais.

Os detalhes de cálculo/impostos e o gráfico continuam recolhidos inicialmente. A cotação do dólar é uma hipótese inserida pelo usuário, não uma previsão nem cotação ao vivo.

Arquivos alterados: `frontend/src/components/cdi-dollar-calculator.ts`, `frontend/src/cdi-dollar.ts`, `frontend/styles/_cdi-dollar.scss` e `frontend/tests/cdi-dollar.spec.ts`.

Checkpoint anterior à implementação: `checkpoint/cdi-dollar-before-2026-12-04`, criado em `630b81fe958acc354f52bf630a99712874439001`. A branch de trabalho atual parte da versão `eaeb8a321e2789866c0ebf466e9a4357ff01a069`, que inclui documentação mais recente do leitor de livros e não altera a calculadora CDI x Dólar.

Validações realizadas:

- O build de prévia do Vercel ficou `READY` no commit `0e1c43308a5dbc2808f061bb181a304626afaddd`.
- Na prévia, a interface mostrou saldos, ganhos, vantagem e cotação de equilíbrio; com 60 anos, o detalhamento informou 720 meses.
- O workflow GitHub Actions não retornou execução para esse PR; portanto, a suíte Playwright incluída no workflow não foi confirmada como executada.

Publicação e verificação em produção:

- PR [#309](https://github.com/Matheus2t/hub-pessoal/pull/309) mesclado no commit `2b737d6f4e94ccb13c9c73a338c1707c45252f3e`.
- Deployment Vercel `dpl_6Gm4Ukww8myAppwkVAVjTzSkYHgq` ficou `READY`, associado a `matheus2t.com.br`.
- Na página publicada, com R$ 10.000, CDI estimado em 12% a.a., prazo de 10 anos e dólar de R$ 5,00 para R$ 5,60, o CDI líquido terminou em R$ 27.879,24, os dólares em R$ 11.200,00 e a vantagem do CDI foi R$ 16.679,24. A cotação de equilíbrio exibida foi R$ 13,9396 por US$ 1.
- A conferência publicada também confirmou que o prazo de 60 anos gera 720 meses.

Próximos passos: acompanhar o uso da calculadora e incorporar ajustes com base em casos reais de comparação.

## Resumo compacto — 10/12/2026

No preview local da branch `codex/calculators-minimalist-preview`, a vantagem entre CDI e dólar foi condensada em uma frase; os dois saldos finais, ganhos/perdas e cotação de equilíbrio continuam destacados. A memória de cálculo, impostos e premissas de câmbio ficam em detalhes recolhidos. A fórmula, o limite de 60 anos e as demais opções foram preservados. Não publicado.
