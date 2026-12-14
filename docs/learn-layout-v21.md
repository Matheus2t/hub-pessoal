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

**Checks do commit de código `76dd4f07dc1a23b90c26b9e9edd0e825fde76698`:** homologação integrada do Learn, mobile/acessibilidade, segurança pública e teclado fonético passaram. A prévia visual foi aberta nos dois idiomas.

**Checks da branch após estabilização do teste (`f2f3bba9071773bf7759566c86440ec7717d9128`):** build geral, homologação integrada do Learn, auditoria mobile/acessibilidade, segurança pública e teclado fonético passaram. O teste V21 fecha “Mais ferramentas” antes de navegar ao próximo idioma, evitando carregar o estado aberto da SPA entre idiomas. A rodada mobile anterior havia falhado porque o próprio teste deixava o disclosure aberto; após corrigir a sequência, a auditoria passou.

Uma execução anterior do build geral falhou uma vez em `frontend/tests/mind-cloud.spec.ts:501` por ausência inesperada de diálogo de confirmação na área Mente/Storage. O build/typecheck tinham passado nessa execução e o erro não se reproduziu no build mais recente.

**Comparador Playwright completo baseline/candidate:** ainda em execução na última consulta; sem contagem diferencial final.  
**Prévia Vercel:** deployment `dpl_Gfo4e9XzUwCBSzvMoWgS4L7WtvgL`, estado `READY`, código do commit `76dd4f07`: [abrir Learn na branch](https://matheus2t-7l1m9zkk1-matheus2ts-projects.vercel.app/#/learn). A página serviu HTTP 200. A revisão visual confirmou modo de demonstração, oito modalidades ativas, títulos `English`/`Русский`, plano diário e resumo. Em viewport mobile 390 × 844 px, não apareceu rolagem horizontal.

**Publicação:** PR #329 permanece rascunho e sem merge. `main` e produção não foram alteradas.

Os checks e a inspeção visual não substituem avaliação pedagógica com aprendizes. Esta mudança trata apenas de navegação e apresentação; não altera nem valida conteúdo. A rota e os dados V11 continuam preservados.

## Próximos passos

1. Aguardar o comparador Playwright completo e registrar seu resultado final, se concluir.
2. Revisar a prévia nos dispositivos e temas de interesse e indicar ajustes.
3. Manter merge/publicação condicionados à revisão do usuário.

## Revisão do catálogo por idioma em 13/12/2026

Checkpoint 88dc1db1 do PR #329. Em frontend/src/learn/home.ts e frontend/styles/_learn-workspace-v20.scss, o catálogo monocromático passa a usar desenhos SVG decorativos e quatro colunas a partir de 1000 px, duas no tablet e uma até 620 px. Conta e idioma dividem o cabeçalho em telas largas. Plano diário em destaque e métricas abaixo. As descrições e os destinos continuam iguais. frontend/tests/learn-workspace-v20.spec.ts verifica ícones e colunas nos dois idiomas e temas. Conferir CI e prévia do PR antes de decidir sobre publicação. Apenas branch de revisão.

## Ritmo e atalhos

Checkpoint 0f31eab7. O componente home.ts usa localDay e o histórico do idioma para mostrar sete dias até hoje. O sinal indica tentativa, independente do resultado. Sem tentativas nem revisões, os totais ficam ocultos. Cinco links diretos substituem Mais ferramentas. Estilos em _learn-workspace-v20.scss. As especificações learn-ui e learn-workspace-v20 cobrem isolamento, estado vazio e navegação. Conferência do filtro por idioma em engine.ts concluída. Validação automática no PR #329 e revisão visual da prévia pendentes no momento do commit. Sem publicação em produção.

### Atalhos do catálogo

Após 70ddea2a, removido o link Backup em home.ts para os dois idiomas e o alinhamento isolado do último link em _learn-workspace-v20.scss. Rota e dados preservados. learn-workspace-v20.spec.ts verifica a ausência do link e os quatro destinos restantes. Prévia de branch, sem publicação em produção.

Em 14/12, a prévia 86666dc7 passou build, segurança e mobile/acessibilidade. Ajustadas em learn-b e learn-c as verificações de isolamento para esperar a mensagem de início e ausência dos totais. Revalidar no PR. O comparador também apontou três diferenças em monochrome.spec.ts, causa não confirmada.

## Ações da página de idioma em 14/12/2026

Base a6192dd0. home.ts e _learn-workspace-v20.scss apresentam quatro links com ícones, mantendo as rotas, e calendário sem fundo sólido. page.ts simplifica a identificação da conta só no hub. learn-workspace-v20.spec.ts verifica Minha trilha e alvo de toque. Prévia no PR #329, validações pendentes no commit. Sem publicação em produção.

## Vocabulário e Flashcards em 14/12/2026

Checkpoint 7827de51. Em activity.ts e _learn-workspace-v20.scss, cabeçalho com ícone, filtros responsivos, hierarquia de exemplos, paginação com total e foco na palavra revelada. Preservados seleção, avaliação, áudio e transliteração russa. learn-workspace-v20.spec.ts cobre os filtros e ícones. Validar na prévia do PR #329. Sem publicação em produção.

### Áudio no Vocabulário

Checkpoint 06e24090. Em activity.ts, audio.ts e _learn-workspace-v20.scss, o modo compacto mantém Ouvir e agrupa velocidade e volume em Ajustes. Pausa e parada aparecem durante a reprodução. Erros e indisponibilidade permanecem visíveis. Conferir em EN/RU na prévia, incluindo tela estreita. Sem alteração de produção.


### Controles compactos nas atividades do Learn

Em 14/12/2026, extendemos o padrão de áudio de Vocabulário a Flashcards, Listening e Ditado. Ouvir permanece acessível, pausa/parada aparecem durante a reprodução, e velocidade/volume ficam em Ajustes. O player de gravação preserva progresso, repetição, estado de validação e erros. Falta de suporte do navegador continua informada. Nas sessões, objetivo e busca ficam à vista, enquanto filtros secundários e preferências ficam recolhidos. Os filtros da avaliação permanecem visíveis porque são apenas dois. Alterações em activity.ts, audio.ts, session.ts, listening-study.ts, recording-player.ts, assessment.ts e _learn-workspace-v20.scss. Publicar somente após aprovação do usuário.

### Cabeçalho e preparação das oito atividades

Checkpoint bce1f6f2. Em page.ts e _learn-workspace-v20.scss, conta alinhada ao idioma e atalhos com ícones. Em activity.ts, filtros visíveis sem painel externo. Em listening-study.ts, título único e níveis em abas. Cartões de palavras preservados e mais espaço entre título e lista em Leitura e Gramática. Avaliação mantém assunto e nível visíveis. Validar nos dois temas e idiomas na prévia do PR 329. Produção pendente de aprovação.

### Plano diário

Checkpoint cb4e47aa. Em daily.ts e _learn-workspace-v20.scss, a prática existente vem antes do editor. Começar e Continuar abrem a primeira etapa disponível sem tentativa. As quantidades têm digitação e botões de ajuste, com resumo da meta ao lado no desktop. A lista reflete o plano montado. A sincronização continua limitada às preferências. Prévia no PR 329, sem publicação em produção. Conferir build, auditoria mobile e fluxo de retomada EN/RU.
