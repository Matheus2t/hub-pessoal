# 2T — nova proposta para a tela inicial

## Objetivo

Preparar uma proposta visual da home para revisão do Matheus em uma branch de preview da Vercel. Esta entrega altera a composição da tela inicial; os destinos e funcionalidades dos módulos existentes são mantidos.

## Decisões de design

- Após feedback, remover o bloco editorial superior inteiro: selo da 2T, título, descrição e texto lateral. Manter apenas um H1 acessível a leitores de tela, sem texto visível, para preservar a estrutura semântica.
- Dar às Calculadoras o maior painel da composição, com contagem derivada do catálogo atual e uma visualização gráfica discreta.
- Agrupar Renda Fixa e Learn como acessos principais; manter Mercado de Ações visível em faixa horizontal com gráfico inspirado no terminal de mercado existente.
- Reduzir Call, Games e Desencurtador a uma linha de links compacta, preservando a indicação de preparação quando a ferramenta não estiver liberada.
- Manter preto, branco e cinzas como base e usar azul moderado somente como acento da home.
- Usar cantos retos (raio zero) nos cards principais e conservar o ícone do Obsidian no rodapé como acesso visualmente reservado, mas acessível por clique e teclado.
- Não alterar as demais páginas, dados, navegação global ou funcionalidades dos módulos.

## Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `frontend/tests/home-portrait.spec.ts` — expectativas de geometria responsiva atualizadas para a nova composição.
- `docs/homepage-redesign-preview.md`

## Ajuste solicitado depois do primeiro preview

O bloco de abertura foi removido para deixar as áreas principais começarem logo abaixo da navegação. Não houve mudança nos cards, links, funcionalidades ou na navegação global.

## Ajuste solicitado em 11/12/2026 — cantos dos cards

Os cards principais agora têm `border-radius: 0`, com ângulos retos. Grade, dimensões, espaçamento, cores e conteúdo foram mantidos.

## Validação

`npm run build:css` e `git diff --check` passaram para o ajuste de cantos. O deploy Vercel chegou a `READY`. A suíte Playwright não foi executada.

O preview do ajuste foi inspecionado visualmente em desktop e os cantos retos estão visíveis. A revisão anterior foi conferida em celular; esta mudança altera apenas o raio dos cards e o mobile não foi rechecado após ela. O tablet não foi inspecionado manualmente.

## Checkpoint e publicação

- Checkpoint remoto anterior: `checkpoint/homepage-before-redesign-20261210`.
- Checkpoint do layout anterior à remoção do texto: `checkpoint/homepage-before-copy-removal-20261210`, no commit `4b4d638b0882dc4125946f7de3e0e8cdc9c7e225`.
- Checkpoint imediatamente anterior aos cantos retos: `checkpoint/homepage-before-square-cards-20261211`, no commit `709dd98e7a83e67653e4dceaadd90629a0714488`.
- Base da implementação: `origin/main` em `7ac57639b74ffed08657e9d48002a2d3c3f56626`.
- Branch de trabalho: `codex/homepage-redesign-20261210`.
- Commit da implementação desta revisão: `4081381bab55eb3862ae6c63438aa4e9bfdd21d9`.
- Produção: não alterada por esta proposta.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), estado `READY`, criado com a branch de preview (sem destino de produção).
- Deploy do preview: `dpl_DMLBD5SVdYezhDP6add3NWH9MBSx`.

## Limitações e próximos passos

- A disposição foi desenhada para desktop, tablet e celular; a inspeção manual cobriu desktop e celular, mas não tablet.
- A composição segue aberta a ajustes de conteúdo, cor e proporção após o feedback do usuário.
- O merge e a publicação em produção ficam para depois da revisão e aprovação da proposta.
