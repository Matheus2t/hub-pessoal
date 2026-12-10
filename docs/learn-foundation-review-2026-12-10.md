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
- Branch de revisão: `codex/learn-foundation-20261210`, baseada na main `d5989f5`; commit de código mais recente: `2071c88c7da115bb6c0c8d6489fbca7c2ba5a3f0`.
- Checkpoint remoto imediatamente anterior ao incremento: `checkpoint/learn-selfcheck-before-20261210` → `167e9c3e30c8002794a62815e709fc21da8450b8`. Os checkpoints anteriores permanecem.
- Preview Vercel `READY`, `target:null`, deployment `dpl_u9Pt3y8Q7eTZFrFUJK4BNeUVZnq4`, construído do commit de código `2071c88c7da115bb6c0c8d6489fbca7c2ba5a3f0`. URL: https://matheus2t-9b33d972m-matheus2ts-projects.vercel.app.
- Raiz, bundle, estilos e manifesto V12 responderam HTTP 200; a rota do Learn também carrega no navegador. `/api/learn/auth-config` retorna HTTP 503 (`Login do Learn indisponível neste ambiente`), então o acesso para na tela de login e a tarefa não pôde ser inspecionada autenticada. O link compartilhável temporário foi enviado nesta conversa; o token não fica neste documento.
- Os previews de commits anteriores ao rebase são snapshots antigos. O commit de documentação que registra esse estado não altera o código do site.
- Não houve merge, promoção nem deploy de produção.

## Continuação — tarefa curta como ponto de entrada (10/12/2026)

- A tela V12 agora apresenta a tarefa sugerida no início de cada etapa. Há 15 tarefas de inglês e 15 de russo, revisadas separadamente e mantidas como rascunhos; cada cartão mostra uma estimativa de 5–10 minutos.
- A tarefa é uma proposta de prática, sem nota e sem persistência própria. A barra e o status continuam contando somente as seis questões de apoio respondidas; não convertem a tarefa em domínio nem reclassificam tentativas antigas.
- A V12 fica acessível no host Vercel apenas no build Preview da branch exata e com `?learn-preview=progression-v12`. O build de produção não inclui `progression-v12.json`; a checagem de assets passou com `learnFoundationBranchPreview:false`.
- Arquivos deste incremento: `docs/learn-progressao-a1-b1-v10.json`, `frontend/public/learn/progression-v12.json`, `frontend/src/learn/{page,pilot-preview,progression-page}.ts`, `frontend/styles/_learn-workspace-v20.scss`, `frontend/tests/learn-progression-v12.spec.ts` e os scripts de build/auditoria em `scripts/learn/` e `scripts/`.
- O controle automatizado continua estrutural: 30 etapas, 180 IDs de questões únicos e 474 exercícios legados preservados. `learn:coverage` mapeia 37/491 IDs EN e 36/491 RU ao mapa pedagógico V1; isso não é percentual de conclusão do curso.
- Naturalidade, frequência contemporânea, adequação CEFR, alinhamento integral de leituras e tarefas e resposta de alunos continuam sem validação independente. As tarefas não foram homologadas. O tempo de 5–10 minutos é uma estimativa, não uma medida com estudantes.
- Próximo: revisar cada etapa de inglês e russo com fontes próprias, completar o mapa de objetivos com justificativa e evidências, resolver os pareamentos de leitura documentados na auditoria de 13/11 e criar critérios de resposta para as tarefas antes de registrá-las como progresso. Listening e vozes não receberam conteúdo novo neste incremento.

### Validações desta continuação

- `npm run build` com `VERCEL=1`, `VERCEL_ENV=preview` e a branch exata: passou; `node scripts/learn/audit-learn-public-build.mjs` confirmou `learnFoundationBranchPreview:true` e incluiu a V12.
- Build de controle com `LEARN_PUBLIC_BUILD=1` e sem variáveis Vercel: passou; a auditoria confirmou `learnFoundationBranchPreview:false` e ausência da V12.
- `npm run typecheck`, `npm run learn:audit`, `npm run learn:quality-audit`, `npm run learn:coverage`, `npm run learn:validate-progression`, `node scripts/learn/validate-curriculum-a1-b1-v20.mjs` e `node --test scripts/learn/foundation-preview-env.test.mjs`: passaram.
- `npx playwright test frontend/tests/learn-progression-v12.spec.ts`: 9/9. Inclui viewport 320/390/768/1366, temas claro/escuro, separação de idiomas, persistência das respostas antigas e tarefa sem pontuação própria.
- Prévia remota: HTML, manifesto, `learn.js` e `styles.css` responderam HTTP 200; a implantação Vercel está `READY` e `target:null`.


## Continuação — auto-revisão e auditoria por idioma (10/12/2026)

- Cada uma das 30 tarefas V12 ganhou dois critérios de auto-revisão, próprios ao objetivo de cada etapa. Inglês e russo continuam com critérios separados. O painel é recolhido por padrão para preservar o layout compacto; ele pode ser aberto por teclado.
- O gerador e o validador da V12 agora preservam e exigem esses critérios. Nenhum ID de exercício, tentativa antiga ou contagem de progresso foi alterado. A auto-revisão continua sem nota, resposta coletada, persistência ou sincronização. Não é correção automática nem homologação.
- A auditoria independente de leitura confirmou seis desalinhamentos EN entre leitura e alvo gramatical: etapas 01, 03, 06, 10, 11 e 15. As ressalvas continuam visíveis; as leituras podem servir como compreensão apoiada, mas não como evidência do alvo gramatical.
- A auditoria RU confirmou: (1) os rascunhos V17 01, 03 e 04 pedem significados/formas que precisam de glossário ou ensino prévio; (2) a rota A1–B1 não tem objetivo explícito para o preposicional apesar de formas de localização nas leituras; (3) a tarefa V12 da etapa 15 pede contrastes de movimento que os três exercícios ligados não cobrem por completo. Os rascunhos V17 seguem privados e aguardando validação independente.
- A checagem Supabase confirmou que learn_daily_preferences sincroniza somente as metas por conta e idioma. O plano montado, as tentativas e o histórico Learn continuam no IndexedDB 2t-learn. Nenhuma migração ou escrita no banco foi feita: a conta local e o histórico legado ainda não têm isolamento de proprietário que permita associar os registros antigos com segurança. A lista do projeto não contém branch de desenvolvimento; a prévia de aplicação não recebeu conexão a banco isolado.
- Revisões de frequência e registro lexical em 2026, avaliação linguística humana, piloto com estudantes e certificação CEFR não foram executados.

### Validação desta continuação

- npm run typecheck: passou.
- npm run build com as variáveis Vercel Preview da branch: passou.
- npm run learn:validate-progression: passou; 30 etapas e 474 exercícios legados preservados.
- npm run learn:audit e npm run learn:quality-audit: passaram; lacunas editoriais permanecem registradas.
- npx playwright test frontend/tests/learn-progression-v12.spec.ts: 9/9; conferiu os critérios em EN/RU, expansão por teclado, responsividade e contagem de progresso inalterada.
- Checkpoint anterior ao código deste incremento: branch checkpoint/learn-selfcheck-before-20261210, no commit 167e9c3e30c8002794a62815e709fc21da8450b8.
- O commit de código e a nova implantação Preview ainda serão registrados após push; nenhuma publicação em produção foi feita.


## Continuação — respostas-modelo e acesso de demonstração (10/12/2026)

- As 30 etapas da V12 agora mostram, quando solicitado, uma resposta-modelo no idioma de estudo e a tradução em português: 15 EN e 15 RU. A nota explica que é uma possibilidade, não um gabarito único. Os modelos não pontuam nem criam progresso por si só. O catálogo de 474 exercícios e seus IDs permaneceram iguais.
- Para inspecionar a trilha na prévia mesmo quando o serviço de login retorna 503, a tela oferece “Abrir demonstração A1–B1” somente com a flag da V12 em localhost ou no host Vercel Preview autorizado pela branch. A demonstração usa um identificador sintético, não cria conta e não autentica no Supabase. O progresso da demonstração fica no armazenamento local daquela origem; não sincroniza com uma conta.
- No acesso de demonstração, os campos ficam preenchidos com username matheus e senha matheus. O envio só abre o modo sintético quando o gate da prévia está ativo; as credenciais não são enviadas ao Supabase nem autenticam uma conta. O atalho sem senha continua disponível.
- Em produção, o build de controle continuou sem o asset V12 e sem a habilitação da demonstração. A flag de URL não substitui autenticação nem libera a demonstração no domínio publicado.
- Validações desta continuação: typecheck passou; validação V12 passou com 30 etapas e 474 exercícios preservados; validação de currículo passou com 30 etapas, 180 vínculos únicos e 474 exercícios; Playwright V12 passou 10/10, incluindo idioma RU e demonstração sem conta; regressão de login passou 5/5; build Preview passou e a auditoria reportou learnFoundationBranchPreview=true; build de controle público passou e a auditoria reportou learnFoundationBranchPreview=false, sem progression-v12.json.
- A resposta do endpoint de configuração de login no preview segue HTTP 503. O novo caminho permite visualizar a trilha, mas não valida login real, sincronização entre dispositivos nem persistência associada a conta.
- Naturalidade e adequação linguística dos 30 modelos, frequência contemporânea, correspondência integral com os objetivos e revisão por docente continuam sem validação independente. Não declarar homologação nem conclusão total de A1–B1.
- Checkpoint anterior ao código: checkpoint/learn-worked-examples-before-20261210 em 58019aed0b8b7dca5e3c8650be9d6b76dbd9ebac. Após push, a Vercel gerou o deployment dpl_8midnf6WwR6m6vLxVzAP4LnZAFMu, estado READY e target null, do commit de código 388dd38b0fc21e4595eb8282ba8f192ed5e6eba7. URL-base: https://matheus2t-onrropfhh-matheus2ts-projects.vercel.app. A V12 respondeu HTTP 200; /api/learn/auth-config continua em HTTP 503 por configuração indisponível neste ambiente. Nenhum merge ou deploy de produção ocorreu.


## Continuação — credencial sintética para demonstração (10/12/2026)

- Quando o endpoint de configuração falha e a rota/host da demonstração V12 passa pelo gate de Preview, o formulário vem preenchido com username matheus e senha matheus. Enviar essa combinação abre a demonstração local; credenciais diferentes mostram erro. Nenhuma chamada ao Supabase é feita por esse fluxo, e nenhuma conta é criada.
- A rota fora da flag V12 continua bloqueada. O build público de controle reportou learnFoundationBranchPreview=false e não incluiu progression-v12.json. Não é um login padrão de usuário e não deve ser usado ou descrito como autenticação de produção.
- Validação desta mudança: typecheck/build Preview passaram; Playwright da V12 passou 11/11, incluindo credencial correta/incorreta e zero requests Supabase; regressão existente de login/cadastro passou 5/5; build público de controle e auditoria passaram com learnFoundationBranchPreview=false.
- Checkpoint antes da mudança: checkpoint/learn-preview-login-before-20261210 em 9d6aeec. Vercel Preview dpl_FTRN7DgozewTWbho8EXzarGJdgGR está READY, target null, do commit 3370204985a61e1bd5255fcfd89b909d400d3f7f; URL-base: https://matheus2t-nb00yemwn-matheus2ts-projects.vercel.app. A jornada foi aberta no navegador com o acesso padrão e chegou à trilha EN. Link de compartilhamento temporário válido até 11/12/2026; o token não é armazenado neste documento. Produção e main permanecem intactas.
