# 2T — nova proposta para a tela inicial

## Objetivo

Preparar uma proposta visual da home para revisão do Matheus em uma branch de preview da Vercel. Esta entrega altera a composição da tela inicial; os destinos e funcionalidades dos módulos existentes são mantidos.

## Decisões de design

- Após feedback, remover o bloco editorial superior inteiro: selo da 2T, título, descrição e texto lateral. Manter apenas um H1 acessível a leitores de tela, sem texto visível, para preservar a estrutura semântica.
- Dar às Calculadoras o maior painel da composição, com contagem derivada do catálogo atual e uma visualização gráfica discreta.
- Agrupar Renda Fixa e Learn como acessos principais; manter Mercado de Ações visível em faixa horizontal com gráfico inspirado no terminal de mercado existente.
- Reduzir Call, Games e Desencurtador a uma linha de links compacta, preservando a indicação de preparação quando a ferramenta não estiver liberada.
- Manter preto, branco e cinzas como base e usar azul moderado somente como acento da home.
- Reduzir cantos dos painéis e conservar o ícone do Obsidian no rodapé como acesso visualmente reservado, mas acessível por clique e teclado.
- Não alterar as demais páginas, dados, navegação global ou funcionalidades dos módulos.

## Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `frontend/tests/home-portrait.spec.ts` — expectativas de geometria responsiva atualizadas para a nova composição.
- `docs/homepage-redesign-preview.md`

## Ajuste solicitado depois do primeiro preview

O bloco de abertura foi removido para deixar as áreas principais começarem logo abaixo da navegação. Não houve mudança nos cards, links, funcionalidades ou na navegação global.

## Validação

Typecheck, build dos bundles JS/Sass e `git diff --check` passaram nesta revisão. O build de produção do Vercel (`npm run build`, incluindo geradores do Learn, typecheck e bundles) também foi concluído com sucesso. A suíte Playwright não foi executada.

O preview desta revisão foi inspecionado visualmente em desktop e celular (390 × 844). O bloco de abertura não aparece; os cards começam logo após a navegação e empilham corretamente no celular. O tablet não foi inspecionado manualmente.

## Checkpoint e publicação

- Checkpoint remoto anterior: `checkpoint/homepage-before-redesign-20261210`.
- Checkpoint do layout anterior à remoção do texto: `checkpoint/homepage-before-copy-removal-20261210`, no commit `4b4d638b0882dc4125946f7de3e0e8cdc9c7e225`.
- Base da implementação: `origin/main` em `7ac57639b74ffed08657e9d48002a2d3c3f56626`.
- Branch de trabalho: `codex/homepage-redesign-20261210`.
- Commit da implementação desta revisão: `a08fe1ac613a6c0e3d7e00cbe1ead767d46ae0f8`.
- Produção: não alterada por esta proposta.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), estado `READY`, criado com a branch de preview (sem destino de produção).
- Deploy do preview: `dpl_HpRnc7X5wVE7TR9irV1GcFdhqz5G`.

## Limitações e próximos passos

- A disposição foi desenhada para desktop, tablet e celular; a inspeção manual cobriu desktop e celular, mas não tablet.
- A composição segue aberta a ajustes de conteúdo, cor e proporção após o feedback do usuário.
- O merge e a publicação em produção ficam para depois da revisão e aprovação da proposta.
