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

**Paleta V21 (código no commit `4f48cc7917e6298a546e480d8f1359b6aecb81f1`):** build geral, auditoria mobile/acessibilidade, homologação integrada do Learn, segurança pública e teclado fonético passaram. O comparador Playwright completo baseline/candidate (`49191265554`) ainda está em execução na última consulta. A verificação de tema espera a transição de cor terminar; aplica e confere os valores em inglês e russo, quatro larguras. A revisão visual desta prévia conferiu inglês escuro/claro e russo claro.

**Checks da branch após estabilização do teste (`f2f3bba9071773bf7759566c86440ec7717d9128`):** build geral, homologação integrada do Learn, auditoria mobile/acessibilidade, segurança pública e teclado fonético passaram. O teste V21 fecha “Mais ferramentas” antes de navegar ao próximo idioma, evitando carregar o estado aberto da SPA entre idiomas. A rodada mobile anterior havia falhado porque o próprio teste deixava o disclosure aberto; após corrigir a sequência, a auditoria passou.

Uma execução anterior do build geral falhou uma vez em `frontend/tests/mind-cloud.spec.ts:501` por ausência inesperada de diálogo de confirmação na área Mente/Storage. O build/typecheck tinham passado nessa execução e o erro não se reproduziu no build mais recente.

**Comparador Playwright baseline/candidate:** a execução iniciada para o commit de código `4f48cc79` foi cancelada pelo GitHub ao avançar a branch para registrar o handoff. A comparação completa ainda não tem resultado; o workflow foi iniciado novamente para a branch atual. Os checks específicos acima passaram no SHA de código.  
**Prévia Vercel:** deployment `dpl_8wsFp2DVtRrk54ZxV8Ye7QbR96Vi`, `READY`, `target: null`, branch `codex/learn-home-layout-v21-20261211`, commit `4f48cc7917e6298a546e480d8f1359b6aecb81f1`: [abrir Learn em inglês](https://matheus2t-craix91gp-matheus2ts-projects.vercel.app/#/learn/en). O modo de demonstração foi usado; o acesso não é uma conta nem sincroniza progresso. Na tela, títulos e plano diário foram conferidos nos dois idiomas/temas indicados acima.

**Publicação:** PR #329 permanece rascunho e sem merge. `main` e produção não foram alteradas.

Os checks e a inspeção visual não substituem avaliação pedagógica com aprendizes. Esta mudança trata apenas de navegação e apresentação; não altera nem valida conteúdo. A rota e os dados V11 continuam preservados.

## Próximos passos

1. Aguardar o comparador Playwright completo e registrar seu resultado final, se concluir.
2. Revisar a prévia nos dispositivos e temas de interesse e indicar ajustes.
3. Manter merge/publicação condicionados à revisão do usuário.
