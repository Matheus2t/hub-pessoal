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

## Arquivos

- `frontend/src/learn/home.ts`: conteúdo e destinos da página do idioma.
- `frontend/src/learn/page.ts`: títulos únicos por idioma.
- `frontend/styles/_learn-workspace-v20.scss`: linhas sem cartões, métricas compactas e ajustes responsivos.
- Testes Learn de layout, navegação, idioma e segurança pública atualizados.
- Handoff atualizado em `docs/learn-handoff-codex.md`.

## Validação e limitações

**CI do commit de código `76dd4f07dc1a23b90c26b9e9edd0e825fde76698`:**

- Homologação integrada final do 2T Learn: **passou**.
- Auditoria Learn mobile/acessibilidade: **passou**.
- Segurança do Learn público: **passou**.
- Teclado fonético do Learn: **passou**.
- Build/typecheck executados antes dos testes: **passaram**. O workflow geral `Validar build 2T` terminou falhando em um teste não relacionado ao Learn: `frontend/tests/mind-cloud.spec.ts:501`, que esperava um diálogo de confirmação que não apareceu e depois encontrou 2 itens em vez de 1. A falha é na área Mente/Storage e não foi atribuída a esta mudança.
- Comparador Playwright completo baseline/candidate: **ainda em execução na última consulta**; não há contagem diferencial final confirmada.

**Prévia Vercel:** deployment `dpl_Gfo4e9XzUwCBSzvMoWgS4L7WtvgL` em estado `READY`: [abrir Learn na branch](https://matheus2t-7l1m9zkk1-matheus2ts-projects.vercel.app/#/learn). A página serviu HTTP 200. A revisão visual confirmou o modo de demonstração, as oito modalidades com navegação ativa, os títulos `English`/`Русский`, o atalho do plano diário e o resumo compacto. No Russian, viewport mobile de 390 × 844 px, não apareceu rolagem horizontal.

**Publicação:** PR #329 continua como rascunho, sem merge. Nenhuma alteração foi feita em `main` ou no deployment de produção.

Os testes automatizados e a inspeção visual não substituem avaliação pedagógica com aprendizes. Esta mudança só revisa navegação e apresentação; não valida conteúdo. A rota e os dados V11 permanecem preservados.

## Próximos passos

1. Aguardar o comparador Playwright completo e registrar seu resultado final, se concluir.
2. Revisar a prévia nos dispositivos/temas de interesse e indicar ajustes.
3. Manter a publicação condicionada à revisão do usuário; não fazer merge ou deploy de produção nesta etapa.
