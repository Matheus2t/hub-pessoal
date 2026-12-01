# Renda Fixa V1

Rota: `#/renda-fixa`. Lit/TypeScript/SCSS/esbuild existentes. CÃ¡lculos puros em
`frontend/src/fixed-income.ts`, executados exclusivamente no navegador. Sem API,
login, histÃ³rico remoto, banco adicional ou dependÃªncia nova. Todas as taxas sÃ£o
hipÃ³teses manuais constantes. Nenhum valor Ã© apresentado como taxa de mercado.

## Escopo e referÃªncia normativa

VerificaÃ§Ã£o: **31/10/2026**. Pessoa fÃ­sica residente no Brasil, aplicaÃ§Ã£o Ãºnica,
sem aportes, sem cupons. Regras congeladas na data de referÃªncia, inclusive em
projeÃ§Ãµes futuras; nÃ£o reproduz mudanÃ§as legislativas nem apura o IRPF global.

Fontes oficiais consultadas:

- [Receita: rendimentos do capital](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/preenchimento/manual-mir/rendimentos/rendimentos-do-capital).
- [IN RFB 1.585/2015](https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=67494), tributaÃ§Ã£o regressiva e isenÃ§Ãµes de LCI/LCA para PF.
- [Decreto 6.306/2007](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm), art. 32 e anexo do IOF.
- [CMN 5.215/2025](https://www.bcb.gov.br/estabilidadefinanceira/exibenormativo?numero=5215&tipo=Resolu%C3%A7%C3%A3o+CMN).
- [B3: prazo mÃ­nimo LCI/LCA](https://www.b3.com.br/data/files/63/43/8C/0B/43FF69106B8BCB69AC094EA8/CE%20016-2025-VPC%20PLATAFORMA%20NOME%20BALCAO%20B3_LCA_LCI.pdf).
- [Tesouro: regras e regulamento](https://www.tesourodireto.com.br/sobre-o-tesouro/regras-e-regulamento), impostos, custÃ³dia, isenÃ§Ã£o Selic e marcaÃ§Ã£o a mercado.
- [FGC: material oficial](https://www.fgc.org.br/documents/d/guest/fgc_material-de-apoio-ao-atendimento), limites de cobertura.

## Taxas, capitalizaÃ§Ã£o e datas

Datas ISO em UTC, sem efeitos de fuso ou horÃ¡rio de verÃ£o. Prazo fiscal em dias
corridos exatos, excluÃ­da a data inicial. Meses de calendÃ¡rio preservam o dia
inicial quando possÃ­vel, limitando ao Ãºltimo dia do mÃªs. Limite de 600 meses.

- CDB e LCI/LCA CDI: `d = expm1(log1p(CDI/100)/252)`,
  `G(t) = P * (1 + d * percentualCDI/100)^(t*252/365)`.
  Dias Ãºteis aproximados proporcionalmente: **DU = DC Ã— 252/365**; nÃ£o conta
  fins de semana ou feriados individualmente. NÃ£o multiplica a taxa anual pelo
  percentual do CDI. HipÃ³tese de CDI constante.
- LCI/LCA prefixadas: `G(t) = P * (1 + taxa/100)^(t/365)`.
- Selic: `G(t) = P * [(1+Selic/100)*(1+adicional/100)]^(t/365)`.
  ComposiÃ§Ã£o aproximada dos fatores anuais; nÃ£o soma taxas. NÃ£o precifica Ã¡gio,
  desÃ¡gio, VNA, spreads de negociaÃ§Ã£o ou preÃ§o de uma LFT.
- IPCA+ sem cupons: fator anual `(1+IPCA/100)*(1+real/100)`; acumulaÃ§Ã£o em `t/365`.
  InflaÃ§Ã£o constante, sem modelar defasagens do Ã­ndice ou preÃ§o unitÃ¡rio oficial.
- Retorno acumulado lÃ­quido: `L/P - 1`. AnualizaÃ§Ã£o: `(L/P)^(365/DC)-1`.
  Se `L <= 0`, anualizaÃ§Ã£o nÃ£o Ã© definida e assim aparece na interface.
- Poder de compra IPCA+: `L/(1+IPCA/100)^(DC/365)`, em reais da data inicial.
  Retorno real lÃ­quido: `poderDeCompra/P - 1` (depois de custos e impostos).

Usa log1p/expm1 e IEEE-754 sem arredondar saldos diÃ¡rios. Moeda arredondada apenas
na apresentaÃ§Ã£o, em centavos. ProjeÃ§Ãµes acima de `MAX_SAFE_INTEGER/100` sÃ£o
recusadas para preservar precisÃ£o monetÃ¡ria. NÃ£o Ã© extrato fiscal de uma corretora.

## Impostos e custos

IR sobre `max(rendimento positivo âˆ’ IOF, 0)`, nunca sobre o principal. Faixas em
dias: atÃ© 180: 22,5%; 181â€“360: 20%; 361â€“720: 17,5%; a partir de 721: 15%.
LCI/LCA: isentas para a PF contemplada na V1; nÃ£o extrapola a isenÃ§Ã£o para PJ.

IOF dos dias 1â€“30, em % do rendimento: 96, 93, 90, 86, 83, 80, 76, 73, 70, 66,
63, 60, 56, 53, 50, 46, 43, 40, 36, 33, 30, 26, 23, 20, 16, 13, 10, 6, 3, 0.
Somente CDB e Tesouro, se o resgate estiver permitido; nÃ£o aplica em LCI/LCA.
Perdas e rendimento nulo nÃ£o geram IR/IOF. Custos nÃ£o abatem a base do IR.

CustÃ³dia padrÃ£o: 0,20% a.a., editÃ¡vel. Taxa da instituiÃ§Ã£o: hipÃ³tese inicial zero,
editÃ¡vel. ProvisÃ£o diÃ¡ria estimada: `baseDoDia * taxaAnual/100/365`, somada atÃ© a
data consultada e descontada no resgate projetado. Base: saldo bruto ao fim do
dia; nÃ£o desconta custos diariamente da capitalizaÃ§Ã£o. Estimativa ACT/365, sem
calendÃ¡rio de liquidaÃ§Ã£o D+1 ou preÃ§os de mercado: pode diferir da cobranÃ§a real.

Selic: base incremental = `max(0, saldo âˆ’ max(0, 10000 âˆ’ outrosSelic))`. O estoque
de outros tÃ­tulos informado permanece constante e nÃ£o Ã© somado ao resultado da
aplicaÃ§Ã£o simulada. Zero/em branco: **cenÃ¡rio isolado**, nÃ£o uma declaraÃ§Ã£o de
isenÃ§Ã£o de todo o patrimÃ´nio do CPF. A instituiÃ§Ã£o cobra sobre todo o saldo;
a isenÃ§Ã£o aplica-se somente Ã  custÃ³dia B3. IPCA+: custÃ³dia sobre todo o saldo.

## Liquidez, limites e garantias

LCI/LCA suportam somente CDI ou prefixadas, sem indexaÃ§Ã£o a preÃ§os. Vencimento
e primeira data possÃ­vel de resgate respeitam seis meses de calendÃ¡rio. CarÃªncia
contratual pode ser maior; nÃ£o pode ultrapassar o vencimento. Esta regra Ã© usada
para aplicaÃ§Ãµes a partir de 23/05/2025; datas anteriores sÃ£o recusadas.

ProjeÃ§Ã£o pode ser consultada durante a carÃªncia, mas Ã© marcada indisponÃ­vel para
resgate. Liquidez diÃ¡ria significa possibilidade contratual apÃ³s carÃªncia, sujeita
a dias de operaÃ§Ã£o, liquidaÃ§Ã£o e regras do emissor; nÃ£o Ã© promessa de caixa imediato.
Tesouro IPCA+ antes do vencimento: **curva, sem estimativa de venda**. A V1 nÃ£o
precifica venda antecipada. Selic tambÃ©m Ã© projeÃ§Ã£o de curva, nÃ£o preÃ§o garantido.

CDB/LCI/LCA podem ter FGC conforme emissor/regras: atÃ© R$ 250 mil por CPF/CNPJ por
instituiÃ§Ã£o/conglomerado e teto global de R$ 1 milhÃ£o em quatro anos. NÃ£o analisa
risco ou elegibilidade de emissores. Tesouro Direto nÃ£o possui cobertura FGC.


## Comparação e evolução

Dois a quatro cenários usam exatamente `project`, como a simulação individual.
Valor, data inicial e horizonte são comuns; índices também são comuns quando usados.
O vencimento acompanha o horizonte por padrão e pode ser editado individualmente.
Não há ranking ou recomendação automática. Cada linha identifica a comparabilidade.

Se o vencimento ocorrer antes do horizonte, a série termina no vencimento, mostra
a data efetiva e não presume reinvestimento ou continuidade de remuneração. Se o
resgate estiver bloqueado na data comum, o cenário não é considerado comparável
como caixa. IPCA+ anterior ao vencimento é curva, nunca valor de venda estimado.

Séries incluem a aplicação, aniversários mensais e a data final exata; máximo de
600 meses, com até 601 pontos incluindo o inicial. Custos são provisionados dia
a dia, e IR/IOF são recalculados para o prazo de cada ponto; não se repete o imposto
final na série inteira. Resgates não permitidos são identificados. Tabela expansível
com paginação de 24 linhas; gráficos próprios, sem dependências, com seleção por
ponteiro, toque ou controle de data acessível por teclado. As séries do comparador
terminam no vencimento de cada produto. Não se interpolam retornos ausentes.


## Validação da V1

- `npm run typecheck` e `npm run build`: aprovados.
- `python -m pytest -q backend/tests`: 101 testes aprovados.
- `npm run test:e2e`: 89 aprovados, 1 teste live optativo TradingView desativado.
- Renda Fixa: 27 testes matemáticos + 8 de interface, também reexecutados isoladamente.
- Oráculos independentes: Python Decimal com precisão 60 para CDI e multiplicador
  diário; fórmulas fechadas independentes para somas de custódia; identidades de
  composição e deflação para IPCA+. Não usa screenshots para provar matemática.
- Cobertura: R$ 1.000/10.000/100.000, taxas zero e negativas, 100%/110%/90% CDI,
  LCA prefixada, IOF de 15/30 dias e tabela completa, todas as fronteiras de IR,
  custódia Selic com estoque adicional e cruzamento da isenção, IPCA+, carência,
  comparação de 2–4 cenários e vencimentos distintos, datas inválidas, anos
  bissextos, fins de mês, limite de 600 meses, paginação e controles por teclado.
- Layouts 1920, 1366, 768, 390 e 320 px; temas claro/escuro; inspeção visual;
  nenhuma rolagem horizontal da página (tabelas possuem rolagem própria).
- Regressão: quatro calculadoras, navegação, catálogo das 52 ações, CVM, widgets,
  proteções da brapi e Times incluídos na suíte existente.
- A interface de Renda Fixa não faz POST nem consulta APIs externas de taxas.

Não requer novas chaves, dependências, banco ou serviço pago. Histórico opcional
não foi incluído: os dados são mantidos em memória durante a navegação na área.
Limpar/recarregar/sair descarta os cenários. O tema usa a preferência já existente.

Exemplos usados **somente em testes**, não taxas correntes:

| Hipótese | Resultado líquido independente |
| --- | ---: |
| R$ 1.000, CDI 12%, CDB 100%, 365 dias | R$ 1.099,00 |
| R$ 10.000, CDI 12%, CDB 110%, 730 dias | R$ 12.406,77 |
| R$ 10.000, CDI 12%, CDB 100%, 15 dias | R$ 10.018,09 |
| R$ 10.000, IPCA 4% e real 6%, 365 dias, custos zero | R$ 10.844,80 |


## Refinamento de layout — 30/11/2026

- **Realizado:** a tela agora prioriza os dados da simulação e o resultado líquido em painéis alinhados no desktop e empilhados em telas menores. Gráfico e evolução mensal aparecem após o resultado; ferramentas, comparação e premissas ficam recolhidas até serem abertas.
- **Arquivos:** `frontend/src/components/fixed-income-page.ts`, `frontend/styles/_fixed-income-minimal.scss`, `frontend/styles/_workspace.scss` e `frontend/tests/fixed-income-layout.spec.ts`.
- **Comportamento preservado:** fórmulas e componentes de cálculo existentes.
- **Validação:** build de produção passou. A comparação Playwright registrou 119 falhas na main e 118 no candidato, **zero falhas novas** e uma resolvida; o check comparativo passou. Um job financeiro separado marcou três falhas de interface fora da Renda Fixa (amortização, Custo CLT e gráfico de Juros Compostos), além de 36 testes aprovados.
- **Publicado:** Vercel `dpl_5d9Ae8LK1D5PmTzfnaTKTJvYbA9M`, commit `f338d605fa60d16c5743056867dc6a12816861c5`, estado `READY`; rota `https://matheus2t.com.br/#/renda-fixa`.
- **Retorno:** `checkpoint/fixed-income-layout-prepublish-2026-11-30` preserva a produção anterior (`00325311e3c91a0d96bce11d29d14f06192d76d3`); `checkpoint/fixed-income-layout-postpublish-2026-11-30` aponta para a versão publicada.
