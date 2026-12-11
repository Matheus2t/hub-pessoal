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

O bloco de abertura foi removido para deixar as áreas principais começarem logo abaixo da navegação. Não houve mudança nos cards, links, funcionalidades ou na navegação global. O novo preview desta revisão será registrado após o deploy.

## Validação

Typecheck, build dos bundles JS/Sass e `git diff --check` passaram. `npm run build` também passou antes do último ajuste de tipografia; após esse ajuste, typecheck e os dois builds de bundle foram repetidos. A suíte Playwright não foi executada.

O preview publicado foi inspecionado visualmente em desktop (viewport padrão) e celular (390 × 844). Em ambos, os quatro destinos principais e os acessos compactos aparecem; no celular, os painéis empilham sem cortar os textos ou ações. O tablet não foi inspecionado manualmente.

## Checkpoint e publicação

- Checkpoint remoto anterior: `checkpoint/homepage-before-redesign-20261210`.
- Base da implementação: `origin/main` em `7ac57639b74ffed08657e9d48002a2d3c3f56626`.
- Branch de trabalho: `codex/homepage-redesign-20261210`.
- Commit da implementação visual: `f4782f591a41c00a30b5598673d478662cc61859`.
- Produção: não alterada por esta proposta.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), estado `READY`, criado com a branch de preview (sem destino de produção).
- Deploy do preview: `dpl_6N8756mFy56E79SFtaHkJw7hHkp6`.

## Limitações e próximos passos

- A disposição foi desenhada para desktop, tablet e celular; a inspeção manual cobriu desktop e celular, mas não tablet.
- A composição segue aberta a ajustes de conteúdo, cor e proporção após o feedback do usuário.
- O merge e a publicação em produção ficam para depois da revisão e aprovação da proposta.
