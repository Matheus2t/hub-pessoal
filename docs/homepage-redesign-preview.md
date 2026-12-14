# 2T — nova proposta para a tela inicial

## Objetivo

Preparar uma proposta visual da home para revisão do Matheus em uma branch de preview da Vercel. Esta entrega altera a composição da tela inicial; os destinos e funcionalidades dos módulos existentes são mantidos.

## Decisões de design

- Após feedback, remover o bloco editorial superior inteiro: selo da 2T, título, descrição e texto lateral. Manter apenas um H1 acessível a leitores de tela, sem texto visível, para preservar a estrutura semântica.
- Dar às Calculadoras o maior painel da composição, com contagem derivada do catálogo atual e uma visualização gráfica discreta.
- Agrupar Renda Fixa e Learn como acessos principais; manter Mercado de Ações visível em faixa horizontal com gráfico inspirado no terminal de mercado existente.
- Apresentar Call, Games e Desencurtador em cartões retangulares de acesso rápido; manter “Em preparação” no Desencurtador enquanto não estiver liberado.
- Manter preto, branco e cinzas como base e usar azul moderado somente como acento da home.
- Usar cantos retos (raio zero) nos cards principais e conservar o ícone do Obsidian no rodapé como acesso visualmente reservado, mas acessível por clique e teclado.
- Preservar o cabeçalho e o rodapé da home. No menu global Times, destacar somente o link existente “Agenda dos times”; os demais destinos e funcionalidades permanecem.

## Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/src/components/team-shortcuts.ts`
- `frontend/styles/_home.scss`
- `frontend/styles/_layout.scss`
- `frontend/tests/home-portrait.spec.ts` — expectativas de geometria responsiva atualizadas para a nova composição.
- `docs/homepage-redesign-preview.md`

## Ajuste solicitado depois do primeiro preview

O bloco de abertura foi removido para deixar as áreas principais começarem logo abaixo da navegação. Não houve mudança nos cards, links, funcionalidades ou na navegação global.

## Ajuste solicitado em 11/12/2026 — cantos dos cards

Os cards principais agora têm `border-radius: 0`, com ângulos retos. Grade, dimensões, espaçamento, cores e conteúdo foram mantidos.

## Ajuste solicitado em 11/12/2026 — centralização e acessos

- Centralizar verticalmente o conjunto da home dentro da área disponível, mantendo o cabeçalho no topo e o rodapé no fim. Em telas estreitas, o conteúdo continua começando após a navegação e empilhado para rolagem.
- Transformar Call, Games e Desencurtador em cartões de acesso rápido com contorno reto, descrição e seta nos acessos ativos. O Desencurtador em preparação continua sem aparência de link ativo.
- Destacar “Agenda dos times” no dropdown Times com ícone de calendário, contorno retangular e seta; preservar o destino `#/times`.
- O azul moderado permanece restrito aos realces; o sombreado dos cards principais não foi alterado.

## Ajuste solicitado em 11/12/2026 — ilustração do Mercado de Ações

- Refinar a ilustração decorativa da home como um mini gráfico de candles, com grade discreta, pavios, candles positivos e negativos e volume na base.
- A alteração fica limitada ao SVG e aos estilos do card da home. Os gráficos e dados funcionais da área Mercado de Ações não mudam.
- A identidade mantém o azul moderado existente como acento e usa os tokens atuais de tema para se adaptar aos temas disponíveis.

## Arquivos alterados nesta revisão

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

## Validação desta revisão

`npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. A suíte Playwright não foi executada.

## Checkpoint e publicação desta revisão

- Checkpoint imediatamente anterior ao ajuste: `checkpoint/homepage-before-market-illustration-20261211`, no commit `86163578511c064c05dde930e75aec922470c62b`.
- Branch de trabalho: `codex/homepage-redesign-20261210`.
- Commit do código no preview: `a5bab643819e72ce4cd384387dc5393ccd9d8795`.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_DhtD3sMNzHZxZhZHxPy8fMN78QSh`, estado `READY`.
- Inspeção visual concluída em desktop e celular (390 px); candles, grade e barras de volume aparecem bem no card e cabem na largura móvel.
- Produção: não alterada.

## Limitações e próximos passos desta revisão

- A ilustração é decorativa e não representa cotações nem dados de mercado em tempo real.
- Conferir o preview em desktop e celular e compartilhar para receber feedback antes de qualquer merge ou publicação em produção.

## Ajuste solicitado em 11/12/2026 — textos e atalhos da home

- Remover as frases descritivas de Calculadoras, Renda Fixa, Learn e Mercado de Ações; preservar títulos, categorias e ações de navegação.
- Substituir “Mais da 2T” por “Atalhos”. Call, Games e Links passam a usar emoji e rótulo em cartões compactos, sem subtítulos nem setas.
- Manter Links sem clique enquanto o desencurtador estiver em preparação, com estado acessível e indicação visual discreta.

## Ajuste solicitado em 11/12/2026 — gráfico da home

- Trocar os candles anteriores por um gráfico de linha com preenchimento suave, grade e barras de volume, dentro de uma moldura mais parecida com um painel de mercado.
- Redimensionar o card para acomodar o gráfico e usar a largura total no tablet e no celular.
- O gráfico é ilustrativo: não contém valores nem cotações ao vivo. O módulo funcional `#/acoes` não foi alterado.

## Arquivos desta revisão

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

## Validação desta revisão

`npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. A suíte Playwright não foi executada.

## Checkpoint e publicação desta revisão

- Checkpoint remoto: `checkpoint/homepage-before-compact-home-20261211`, criado antes das alterações a partir do estado da branch de preview.
- Branch de implementação: `codex/homepage-redesign-20261210`.
- Commit com a implementação visual: `06285d30985ce2e3b1b55ce86ca891e225f45182`.
- Preview Vercel: [abrir a home atualizada](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_GRfk8ixLXXDgkxUcVrXC3UBJvU9W`, estado `READY`.
- Inspeção visual concluída no preview em desktop e celular (390 px): o gráfico e os três atalhos ficam alinhados; o atalho Links segue sem clique enquanto estiver em preparação.
- Produção: não alterada.

## Limitações e próximos passos desta revisão

- A aparência dos emojis pode variar um pouco entre sistemas e fontes.
- O cartão Links continua em preparação e só se torna clicável quando o sinalizador existente liberar o desencurtador.
- Revisar o preview em desktop e celular antes de considerar qualquer merge ou publicação em produção.

## Correção solicitada em 11/12/2026 — gráfico ocupando o card

- Trocar a linha ondulada por segmentos retos, mantendo uma curva de mercado ilustrativa e as barras de volume.
- Estender o gráfico de ponta a ponta e por toda a altura do card Mercado de Ações; retirar a moldura estreita que o limitava à metade direita.
- Manter o título sobre um degradê escuro e a ação numa faixa sólida do card para preservar contraste sem colidir com o volume. O gráfico continua decorativo, sem valores ou cotações reais.

## Arquivos desta correção

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

## Validação desta correção

`npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. A suíte Playwright não foi executada.

## Checkpoint e publicação desta correção

- Checkpoint remoto anterior: `checkpoint/homepage-before-fullwidth-market-chart-20261211`, baseado no commit `bc8a4ce5e1f40d4dc6a790d597af9649681507ee`.
- Branch de implementação: `codex/homepage-redesign-20261210`.
- O preview será atualizado e inspecionado visualmente após o commit. Produção não foi alterada.

## Validação

`npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram para esta revisão. O deploy Vercel chegou a `READY`. A suíte Playwright não foi executada.

O preview atual foi inspecionado visualmente em desktop e celular (390 px), incluindo o menu Times aberto. A home ficou visualmente centralizada; os cartões de acesso empilham no celular; “Agenda dos times” aparece como ação contornada. O tablet não foi inspecionado manualmente.

## Checkpoint e publicação

- Checkpoint remoto anterior: `checkpoint/homepage-before-redesign-20261210`.
- Checkpoint do layout anterior à remoção do texto: `checkpoint/homepage-before-copy-removal-20261210`, no commit `4b4d638b0882dc4125946f7de3e0e8cdc9c7e225`.
- Checkpoint imediatamente anterior aos cantos retos: `checkpoint/homepage-before-square-cards-20261211`, no commit `709dd98e7a83e67653e4dceaadd90629a0714488`.
- Checkpoint imediatamente anterior à centralização e aos acessos: `checkpoint/homepage-before-centering-quick-access-20261211`, no commit `f54599372a7ab140e6bee09b609f99d406c3464a`.
- Base da implementação: `origin/main` em `7ac57639b74ffed08657e9d48002a2d3c3f56626`.
- Branch de trabalho: `codex/homepage-redesign-20261210`.
- Commit do código publicado nesta revisão: `0bf9d3d909a955f08b52e7b0510b4b3fcc3d1ca7`.
- Produção: não alterada por esta proposta.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), estado `READY`, criado com a branch de preview (sem destino de produção).
- Deploy do preview: `dpl_82P4kQgzxu4aXCyuR75yGP4BmnYR`.

## Limitações e próximos passos

- A disposição foi desenhada para desktop, tablet e celular; a inspeção manual cobriu desktop e celular, mas não tablet.
- A composição segue aberta a ajustes de conteúdo, cor e proporção após o feedback do usuário.
- O merge e a publicação em produção ficam para depois da revisão e aprovação da proposta.

## Estado vigente em 11/12/2026 — gráfico reto ocupando o card

- A linha do Mercado de Ações usa segmentos retos, sem ondulações, e o SVG preenche o card inteiro como gráfico de fundo.
- No celular, o degradê preserva o contraste do título e deixa o traçado visível à direita; a ação “Abrir mercado” fica acima do desenho numa faixa própria.
- Revisão visual concluída no preview em desktop e em viewport móvel de 390 px. O conteúdo do card e o botão permanecem legíveis.
- O gráfico é decorativo: não representa cotações ou dados reais. A área funcional `#/acoes` não foi alterada.

### Arquivos desta correção

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Validação e publicação

- `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram; Playwright não foi executado.
- Branch: `codex/homepage-redesign-20261210`; commit do código: `5ba3e9c24605eaf625b0156cd8a7b69f9409422a`.
- Preview Vercel: [abrir a home da branch](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_7aG7mippwa3cqLajiAV3MwJoLUuu`, estado `READY`, destino `preview` (`target: null`).
- Checkpoint anterior à mudança do gráfico: `checkpoint/homepage-before-fullwidth-market-chart-20261211`, no commit `bc8a4ce5e1f40d4dc6a790d597af9649681507ee`.
- Produção e `main` não foram alteradas.

### Próximos passos

- Revisar este preview e indicar novos ajustes visuais. A proposta permanece na branch até a decisão de merge; nada foi publicado em produção.

## Estado vigente em 11/12/2026 — ilustrações ocupando os cards

- Ampliar os SVGs de Calculadoras, Renda Fixa e Learn para preencherem toda a largura e altura dos respectivos cards, como fundos decorativos.
- Manter o gráfico do Mercado de Ações ocupando o card inteiro, com segmentos retos.
- Sobrepor os textos e ações aos SVGs e aplicar degradês discretos para preservar contraste. A inspeção visual confirmou a leitura em desktop e celular (390 px).
- As ilustrações são conceituais e não mostram dados ao vivo. Os módulos e destinos não foram alterados.

### Arquivos desta revisão

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Validação, checkpoint e publicação

- `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. Playwright não foi executado.
- Branch: `codex/homepage-redesign-20261210`; commit do código: `0d96a28edb4fc7a970343e3b295ff16800496f3a`.
- Preview Vercel: [abrir a home da branch](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_53XcAhoAMs9U32NaJxpqzcrT98HU`, estado `READY`, destino `preview` (`target: null`).
- Checkpoint criado antes desta alteração: `checkpoint/homepage-before-full-card-illustrations-20261211`, no commit `505518eb16f8890a16e1197c8cb6e44bb55a10c9`.
- `main` e produção não foram alteradas. A revisão e eventual merge continuam pendentes do feedback do usuário.

## Estado vigente em 11/12/2026 — ícones, ações e escala das artes

- Alinhar os ícones de categoria no extremo direito do topo dos quatro cards.
- Alinhar “Explorar calculadoras”, “Abrir Renda Fixa”, “Continuar aprendendo” e “Abrir mercado” ao canto inferior direito de cada card.
- Manter o SVG como camada do card completo, reduzir as artes de Calculadoras, Renda Fixa e Learn e posicioná-las na área direita. O gráfico do Mercado de Ações permanece de ponta a ponta e com segmentos retos.
- Revisão visual concluída em desktop e celular (390 px); textos, ícones e links permanecem legíveis.

### Arquivos desta revisão

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Validação, checkpoint e publicação

- `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. Playwright não foi executado.
- Branch: `codex/homepage-redesign-20261210`; commit do código: `29d56d5f2f00fd7cf4f2930d4df689398e50c727`.
- Preview Vercel: [abrir a home da branch](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_AWHCm4QaS3u9SRiskm6LsMxoLHPQ`, estado `READY`, destino `preview` (`target: null`).
- Checkpoint criado antes desta solicitação: `checkpoint/homepage-before-card-art-and-actions-20261211`, no commit `5cc1769b83c5f9481111e17a888f684785b5a51f`.
- `main` e produção não foram alteradas. O próximo passo é receber o feedback visual desta versão antes de qualquer merge.

## Estado vigente em 11/12/2026 — refino de Renda Fixa, Learn e Mercado

- Manter a ilustração de Calculadoras como aprovada.
- Tornar a curva de Renda Fixa mais suave, menos inclinada e mais compacta, alinhada à direita.
- Reduzir o livro do Learn e reposicioná-lo à direita, com espaço em torno da ação inferior.
- Colocar o ícone do Mercado numa superfície sólida para separá-lo do traçado do gráfico. A linha reta do gráfico segue de ponta a ponta.
- Revisão visual concluída em desktop e celular (390 px); ícones e ações permanecem visíveis.

### Arquivos desta revisão

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Validação, checkpoint e publicação

- `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram. Playwright não foi executado.
- Branch: `codex/homepage-redesign-20261210`; commit do código: `cac112a07d34dc3329194c1b8b0279303431abb6`.
- Preview Vercel: [abrir a home da branch](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_AVLPe4diwBd4K2xoqsfzF8navbWQ`, estado `READY`, destino `preview` (`target: null`).
- Checkpoint anterior à solicitação: `checkpoint/homepage-before-investments-learn-market-art-20261211`, no commit `7f0511e9dc3f2b0a865d5977293604144d62e5fc`.
- `main` e produção não foram alteradas. A proposta continua na branch para feedback.

## Estado vigente em 13/12/2026 — refinamento das ilustrações

- Reduzir e centralizar o livro do Learn no card.
- Refinar Renda Fixa com uma área preenchida, barras discretas e marcadores para dar mais personalidade à ilustração; manter Calculadoras sem mudanças.
- Encerrar o traçado e a guia do gráfico do Mercado antes do ícone de categoria, evitando que a arte passe por baixo dele.
- Conferência visual concluída no preview em desktop. A inspeção manual móvel não foi repetida nesta revisão; os builds e o typecheck da implementação passaram. Playwright não foi executado.

### Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Validação, checkpoint e publicação

- Branch: `codex/homepage-redesign-20261210`.
- Commit do código: `129913d53758783f0d80e225ef77959a3e9bae1d`.
- Preview Vercel: [abrir a home da branch](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_7kxDVFsnYkUXzsLco5ifFwLZAQdE`, estado `READY`, destino preview.
- Checkpoint criado antes desta revisão: `checkpoint/homepage-before-learn-investments-market-final-20261213`, no commit `d06655a8611889e2f776950ca19b464f348c3111`.
- `main` e produção não foram alteradas.

### Limitações e próximos passos

- As ilustrações continuam decorativas; não exibem cotação real.
- O próximo passo é receber feedback sobre o preview antes de integrar a proposta à produção.
## Estado vigente em 13/12/2026 — redesenho das artes de Renda Fixa e Mercado

- Manter as ilustrações de Calculadoras e Learn como estavam.
- Substituir a curva genérica de Renda Fixa por um certificado de título com linha de vencimentos; a arte fica no centro visual do card, sem competir com título, categoria e ação.
- Substituir o gráfico largo do Mercado por um painel compacto com linhas de índice, ações e volume; centralizá-lo no card e separar a arte do ícone do cabeçalho.
- A composição desktop foi conferida no deploy de preview. Há posições específicas para celular, mas não houve inspeção manual móvel nesta revisão.
- Typecheck, build de JavaScript, build de CSS e `git diff --check` passaram. Playwright não foi executado.

### Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Checkpoint, branch e publicação

- Checkpoint anterior à implementação: `checkpoint/homepage-before-redo-fixed-income-market-art-20261213`, baseado no commit `2c596b0061951729724dce68bb508fd9fdff02c6`.
- Branch de preview: `codex/homepage-redesign-20261210`.
- Commit final do código: `b4030091d08f56c4c91282cc840e9d2a6fc265f4`.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_EmFfCQqxdrkwKpSzKDd3kKFNij82`, estado `READY`, destino preview (`target: null`).
- `main` e produção não foram alteradas.

### Limitações e próximos passos

- As artes são ilustrativas e não mostram cotações ou dados reais.
- Revisar esta versão e compartilhar os próximos ajustes visuais; não integrar à produção até concluir a revisão da proposta.
## Estado vigente em 13/12/2026 — nova arte do Mercado e centralização de Renda Fixa

- Trocar o painel em linhas da revisão anterior por uma composição central de candles isolados, volumes discretos e marca B3; não há linha de tendência nem dados de cotação.
- Deslocar a ilustração de Renda Fixa um pouco em direção ao centro do card. Calculadoras e Learn permanecem como estavam.
- O preview foi inspecionado visualmente em desktop. A inspeção manual em celular não foi repetida.
- Typecheck, build de JavaScript, build de CSS e `git diff --check` passaram. Playwright não foi executado.

### Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Checkpoint, branch e publicação

- Checkpoint anterior a esta solicitação: `checkpoint/homepage-before-market-art-swap-income-centering-20261213`, baseado no commit `2c4f8204a55bce5c420a58eb7f193523ce3620c5`.
- Branch de preview: `codex/homepage-redesign-20261210`.
- Commit do código: `dd79f8605fdf9567fe2de2aec008b7a621767b3f`.
- Preview Vercel: [abrir a home de revisão](https://matheus2t-git-codex-homepage-redesig-6d27ee-matheus2ts-projects.vercel.app/), deploy `dpl_2z1RjBdBD1ehkHVbA3e9hkHv1W8k`, estado `READY`, destino preview (`target: null`).
- `main` e produção não foram alteradas.

### Limitações e próximos passos

- As artes são ilustrativas e não exibem dados de mercado reais.
- Revisar esta versão e indicar os próximos ajustes visuais antes de qualquer integração com produção.

## Ajuste solicitado em 13/12/2026 — hover da Renda Fixa e largura do Mercado

- Corrigir o hover de Renda Fixa para manter a ilustração centralizada; a regra genérica de hover estava anulando o deslocamento de centralização e fazendo a arte sair do card.
- Ampliar a arte do Mercado de Ações para acompanhar melhor a largura do retângulo: viewBox de 640 × 140, candles distribuídos pela composição e largura desktop de até 800 px.
- Calculadoras e Learn permanecem como estavam.

### Arquivos alterados

- `frontend/src/components/home-page.ts`
- `frontend/styles/_home.scss`
- `docs/homepage-redesign-preview.md`

### Validações e publicação

- `npm run typecheck`, `npm run build:js`, `npm run build:css` e `git diff --check` passaram.
- A inspeção visual foi concluída no preview em desktop: no hover, a ilustração da Renda Fixa permanece inteira e centralizada; o gráfico do Mercado se estende mais pelo card. A inspeção móvel manual não foi repetida.
- Branch de preview: `codex/homepage-redesign-20261210`.
- Commit do código: `b818c595ee8bf86b91963e4777b007ec67b5fb37`.
- Deploy Vercel: [abrir o preview atualizado](https://matheus2t-levqm48k5-matheus2ts-projects.vercel.app/), `dpl_Afs6VbEYYrVVwxUbf5378GP1sGbG`, estado `READY`, destino preview (`target: null`).
- Checkpoint anterior ao ajuste: `checkpoint/homepage-before-market-stretch-hover-income-20261213`, baseado em `e2eec05b5f98c979b2b56d7e49187228f0c719e1`.
- `main` e produção não foram alteradas.

### Limitações e próximos passos

- As ilustrações são decorativas e não mostram cotações reais.
- Conferir o hover no preview e indicar se a largura da arte do Mercado ficou proporcional ao card.
