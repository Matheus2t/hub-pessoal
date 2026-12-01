# Refinamento de layout da Renda Fixa

Este registro complementa [docs/fixed-income.md](fixed-income.md) com a publicação do refinamento visual.

**Data:** 30/11/2026  
**PR de implementação:** [#273](https://github.com/Matheus2t/hub-pessoal/pull/273)  
**Commit publicado:** `f338d605fa60d16c5743056867dc6a12816861c5`

## O que mudou

- Formulário e resultado líquido ficam lado a lado no desktop e empilhados em telas menores.
- O formulário usa rótulos mais diretos; resultado destaca o patrimônio líquido e seus indicadores.
- Evolução, impostos e custos aparecem depois do resultado.
- Ferramentas, comparação e premissas ficam recolhidas até serem abertas.
- Fórmulas e componentes de cálculo existentes foram preservados.

Arquivos: `frontend/src/components/fixed-income-page.ts`, `frontend/styles/_fixed-income-minimal.scss`, `frontend/styles/_workspace.scss` e `frontend/tests/fixed-income-layout.spec.ts`.

## Validação

- Build de produção aprovado.
- Preview Vercel do commit corrigido ficou `READY`; a rota também foi conferida em produção.
- Comparação Playwright: 119 testes com falha no baseline, 118 no candidato, **0 falhas novas** e **1 resolvida**. O check comparativo passou.
- O job financeiro separado aprovou 36 testes e registrou 3 falhas fora do escopo da Renda Fixa: seletor de parcelas na amortização, seletor ambíguo em Custo CLT e gráfico de Juros Compostos oculto.

## Publicação e retorno

- Deployment Vercel: `dpl_5d9Ae8LK1D5PmTzfnaTKTJvYbA9M`, estado `READY`, domínio `matheus2t.com.br`.
- Rota: [Renda Fixa](https://matheus2t.com.br/#/renda-fixa).
- `checkpoint/fixed-income-layout-prepublish-2026-11-30` preserva o deployment anterior no commit `00325311e3c91a0d96bce11d29d14f06192d76d3`.
- `checkpoint/fixed-income-layout-postpublish-2026-11-30` aponta para o commit publicado.
