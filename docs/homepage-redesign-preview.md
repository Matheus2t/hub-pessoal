# 2T — nova proposta para a tela inicial

## Objetivo

Preparar uma proposta visual da home para revisão do Matheus em uma branch de preview da Vercel. Esta entrega altera a composição da tela inicial; os destinos e funcionalidades dos módulos existentes são mantidos.

## Decisões de design

- Substituir o título genérico “Início” por uma abertura editorial: “Planeje. Analise. Aprenda.”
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

## Validação

Typecheck, build dos bundles JS/Sass e `git diff --check` passaram. `npm run build` também passou antes do último ajuste de tipografia; após esse ajuste, typecheck e os dois builds de bundle foram repetidos. A suíte Playwright não foi executada. A inspeção visual do preview será registrada após a publicação.

## Checkpoint e publicação

- Checkpoint remoto anterior: `checkpoint/homepage-before-redesign-20261210`.
- Base da implementação: `origin/main` em `7ac57639b74ffed08657e9d48002a2d3c3f56626`.
- Branch de trabalho: `codex/homepage-redesign-20261210`.
- Produção: não alterada por esta proposta.
- Preview da Vercel: pendente.

## Limitações e próximos passos

- A disposição foi desenhada para desktop, tablet e celular; a conferência visual real desses tamanhos será registrada antes de pedir feedback.
- A composição segue aberta a ajustes de conteúdo, cor e proporção após o feedback do usuário.
- O merge e a publicação em produção ficam para depois da revisão e aprovação da proposta.
