# Fundação do 2T Learn: revisão A1–B1 — 10/12/2026

**Estado:** revisão em codex/learn-foundation-20261210, rebaseada sobre a main atual d5989f5.
**Publicação:** somente preview de branch após o push; nada desta branch deve ser promovido à main ou produção sem autorização explícita.
**Checkpoints:** checkpoint/learn-before-foundation-20261210 preserva a base anterior a206273; checkpoint/learn-foundation-pre-rebase-20261210 preserva a branch anterior ao rebase (e7ad1ae).

## Escopo implementado

- Camada visual comum para as páginas internas do Learn, com superfícies, larguras e espaçamentos mais uniformes. A home já era compacta e foi preservada.
- Feedback de atividade com marca circular verde ✓ para correto, vermelha × para incorreto e neutra · para incerto/não avaliado. O estado mantém texto explicativo, gabarito e acessibilidade por leitor de tela.
- Correção da avaliação para descrever desempenho naquela avaliação, sem usar “domínio” como conclusão de um teste isolado; contagem singular/plural revisada.
- Nota na trilha que explica o critério observado para “consolidada”, esclarece que não é domínio completo nem certificação CEFR e orienta como ler formas linguísticas que aparecem antes de serem ensinadas.
- Atalho de backup removido da lista de ferramentas da home. A rota, armazenamento, compatibilidade e dados antigos foram preservados; não houve exclusão ou migração de progresso.
- Listening e vozes não receberam conteúdo nem integração nova. As rotinas existentes são preservadas; o pacote de estudo já gerado pelo build foi removido do worktree depois da validação e não integra a branch.

## Estado confirmado dos conteúdos

frontend/public/learn/en.json e ru.json são os catálogos legados carregados pelo Learn. Cada idioma contém 491 registros: 162 palavras, 62 expressões, 15 leituras, 15 lições e 237 exercícios. Os exercícios estão distribuídos em A1 (136), A2 (54) e B1 (47). A progressão V12 valida 15 etapas por idioma: 4 A1, 6 A2 e 5 B1.

O percurso público de estudo continua derivado de tópicos e modalidades do catálogo; o desenho pedagógico V1 e os pilotos C1–C5 permanecem rascunhos/prévias desativadas. C1/C2 e níveis superiores não foram ativados. O catálogo usa campos de idioma próprios, e o russo mantém editor fonético e regras de resposta específicas.

### Auditoria estrutural atual

- learn:audit: estrutura dos dois catálogos válida; referências das unidades e questões conferidas; lacunas são registradas, não bloqueantes.
- learn:quality-audit: 0 grupos conhecidos de avaliação repetidos e 0/52 explicações genéricas de escrita em cada idioma.
- learn:coverage: apenas 37/491 registros EN e 36/491 RU estão vinculados a objetivos pedagógicos únicos. Os demais continuam disponíveis no Learn legado, mas não estão classificados por objetivo. O relatório não os vincula por semelhança de palavras automaticamente.
- Não foram encontrados IDs ou referências quebrados no catálogo e nas unidades examinadas.

O script de qualidade continua pedindo revisão de naturalidade, adequação contextual e dificuldade. A auditoria automatizada não certifica inglês ou russo, não comprova atualidade de uso, nível CEFR, oralidade nem resultados com estudantes.

### Desalinhamentos de currículo confirmados

**Inglês:** os pares en-grammar-01/en-reading-01, en-grammar-03/en-reading-03, en-grammar-06/en-reading-06, en-grammar-10/en-reading-10, en-v2-grammar-001/en-v2-reading-001 e en-v2-grammar-005/en-v2-reading-005 não praticam sempre o alvo principal da lição. Leituras com estruturas posteriores podem permanecer como compreensão apoiada; não devem servir como prova de que a gramática posterior já foi ensinada.

**Russo:** ru-reading-01 e ru-reading-04 em A1 contêm construções posteriores; ru-reading-08 em A2 usa genitivo/comparativo antes da sistematização registrada; ru-v2-grammar-005 não é reforçada pelo tema da leitura B1 associada. Zero marca de acento agudo foi encontrada no catálogo, o que é uma escolha didática a discutir, não erro ortográfico automático. A grafia de ё foi preservada.

As auditorias linguísticas não confirmaram erro gramatical inequívoco nos exemplos examinados. Naturalidade fina, frequência/registro em 2026, alternativas, pragmática, pronúncia e adequação CEFR seguem **não confirmadas** sem revisão humana qualificada. Nenhuma homologação linguística foi declarada.

## Próxima sequência curricular

1. Revisar separadamente os objetivos comunicativos de inglês e russo e completar o mapa de 491 itens por idioma com evidência, contexto, suporte e critérios de resposta. Cada vínculo precisa de justificativa, não de correspondência automática por palavra-chave.
2. Para cada etapa A1–B1, conferir objetivo, pré-requisitos, conteúdo ensinado antes da leitura, tarefa comunicativa, resposta esperada, variantes, explicação, tempo aproximado de 5–10 minutos e repetição espaçada.
3. Resolver os pares de leitura/gramática listados acima. Decidir entre apoio contextual, novo exercício de transferência ou mudança de vínculo, preservando IDs e histórico quando já houver tentativas.
4. Fazer revisão específica por idioma. O inglês e o russo não compartilham uma regra pedagógica ou linguística genérica; acento lexical, ё, casos, aspecto e verbos de movimento exigem decisões próprias.
5. Validar uso recente de vocabulário com fonte e região registradas antes de rotular conteúdo como atual.
6. Só depois de fechar e revisar A1–B1, preparar B2 e depois C1/C2. Não declarar nível certificado sem instrumento apropriado e evidências compatíveis.

A cobertura de objetivos e os desalinhamentos acima impedem chamar A1–B1 de “100% concluído”. Eles agora estão explícitos para orientar a próxima rodada sem ocultar a base em funcionamento.

## Validações desta branch

Passaram: build completo acionado por npm run dev, npm run typecheck, npm run build:js, npm run build:css; learn:audit, learn:quality-audit, learn:coverage, learn:validate-pedagogy, learn:validate-readiness, learn:validate-reading, learn:validate-progression, learn:validate-diagnostics, learn:validate-curation, learn:validate-task-rubrics, learn:validate-delayed; e Playwright focado learn-mobile-ux-v22.spec.ts + learn-c.spec.ts (27/27).

learn:check-catalogs não foi executado com sucesso porque o gerador requer Python e python/python3 não estão instalados neste ambiente. Isso não altera os demais resultados.

Os testes de navegador usam a sessão mock definida no fixture; não houve autenticação real, teste com estudante, revisão humana ou deploy de produção.

## Arquivos de código nesta revisão

frontend/src/learn/assessment.ts, home.ts, path-page.ts, session.ts, frontend/styles/main.scss, novo _learn-foundation-v24.scss e testes learn-c.spec.ts / learn-mobile-ux-v22.spec.ts. O handoff atual fica em docs/learn-handoff-codex.md.
## Preview da branch e estado de publicação

- PR de revisão em modo rascunho: https://github.com/Matheus2t/hub-pessoal/pull/321
- A branch foi rebaseada sobre a main atual d5989f5. Os quatro commits entre a base antiga a206273 e a nova base alteraram somente Mind, sem arquivos do Learn.
- checkpoint/learn-foundation-pre-rebase-20261210 permite recuperar a branch anterior ao rebase; checkpoint/learn-before-foundation-20261210 preserva a base original.
- Preview final Vercel READY, target:null, deployment dpl_ELGSqPS39G7winLMWY7xFhAfJ451, buildado do SHA c35c45f5754c45292162002b2d10879bc5a70523 sobre a main atual.
- URL do deployment: https://matheus2t-421oqcw7y-matheus2ts-projects.vercel.app. Raiz, learn.js e styles.css responderam HTTP 200; os dois assets Learn contêm o marcador visual.
- A URL protegida temporária foi compartilhada nesta conversa; ela expira conforme a validade informada pelo Vercel. O token não foi copiado para a documentação.
- Os previews de commits anteriores ao rebase são snapshots antigos. O commit de documentação que registra esse estado não altera o código do site.
- Não houve merge, promoção nem deploy de produção.
