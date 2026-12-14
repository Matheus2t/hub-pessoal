# 2T Learn V21 — simplificação da página do idioma

**Data:** 11/12/2026  
**Branch:** `codex/learn-home-layout-v21-20261211`  
**Base:** `main` em `86093f6cd523c732580bda7f11be1c2a349c3ef5`  
**Estado:** implementado na branch; sem merge ou publicação.

## Escopo e decisões

Reduzir ruído na página inicial de Inglês e Russo sem mudar conteúdo, regras linguísticas, avaliação, armazenamento ou progresso.

- O título da área selecionada mostra somente **English** ou **Русский**. A seleção de idioma continua em português e preserva o nome local junto ao idioma escolhido.
- As oito modalidades existentes continuam como destinos principais; os cartões foram substituídos por linhas simples com descrição e foco visível.
- **Plano diário** virou um atalho discreto no cabeçalho da área e mantém o estado atual da meta quando configurada.
- As três métricas existentes permanecem em uma única faixa compacta.
- O bloco visual A1–B1 e o link de trilha saíram da primeira tela; a rota da trilha fica em **Mais ferramentas**.
- O atalho **Atividades-ponte** saiu da página inicial. A rota e os dados V11 permanecem inalterados e acessíveis por URL direta.
- A conta e a ação de sair permanecem no cabeçalho.
- Acento azul exclusivo do Learn: `#8DB7EF` no tema escuro e `#35689F` no claro; usado em títulos, controles principais, links de ação, foco, interação das modalidades e métricas.

## Arquivos

- `frontend/src/learn/home.ts`: conteúdo e destinos da página do idioma.
- `frontend/src/learn/page.ts`: títulos únicos por idioma.
- `frontend/styles/_learn-workspace-v20.scss`: linhas sem cartões, métricas compactas e ajustes responsivos.
- Testes Learn de layout, navegação, idioma e segurança pública atualizados.
- Handoff atualizado em `docs/learn-handoff-codex.md`.

## Validação e limitações

**Estado antes da paleta:** no commit `037b10a6aeba20e48df85f760eca300ffd70f7c4`, todos os checks, incluindo o comparador Playwright completo, passaram. A prévia visual anterior foi aberta nos dois idiomas.

**Paleta V21:** aguardando CI e uma nova prévia da branch. Os testes agora verificam os dois valores por tema e a aplicação em títulos e no atalho do plano diário.

**Checks da branch após estabilização do teste (`f2f3bba9071773bf7759566c86440ec7717d9128`):** build geral, homologação integrada do Learn, auditoria mobile/acessibilidade, segurança pública e teclado fonético passaram. O teste V21 fecha “Mais ferramentas” antes de navegar ao próximo idioma, evitando carregar o estado aberto da SPA entre idiomas. A rodada mobile anterior havia falhado porque o próprio teste deixava o disclosure aberto; após corrigir a sequência, a auditoria passou.

Uma execução anterior do build geral falhou uma vez em `frontend/tests/mind-cloud.spec.ts:501` por ausência inesperada de diálogo de confirmação na área Mente/Storage. O build/typecheck tinham passado nessa execução e o erro não se reproduziu no build mais recente.

**Comparador anterior baseline/candidate:** passou no commit anterior à paleta (`037b10a6`). A rodada da paleta ainda está pendente.  
**Prévia Vercel:** deployment `dpl_Gfo4e9XzUwCBSzvMoWgS4L7WtvgL`, estado `READY`, código do commit `76dd4f07`: [abrir Learn na branch](https://matheus2t-7l1m9zkk1-matheus2ts-projects.vercel.app/#/learn). A página serviu HTTP 200. A revisão visual confirmou modo de demonstração, oito modalidades ativas, títulos `English`/`Русский`, plano diário e resumo. Em viewport mobile 390 × 844 px, não apareceu rolagem horizontal.

**Publicação:** PR #329 permanece rascunho e sem merge. `main` e produção não foram alteradas.

Os checks e a inspeção visual não substituem avaliação pedagógica com aprendizes. Esta mudança trata apenas de navegação e apresentação; não altera nem valida conteúdo. A rota e os dados V11 continuam preservados.

## Próximos passos

1. Aguardar o comparador Playwright completo e registrar seu resultado final, se concluir.
2. Revisar a prévia nos dispositivos e temas de interesse e indicar ajustes.
3. Manter merge/publicação condicionados à revisão do usuário.
