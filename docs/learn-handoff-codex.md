

# 2T Learn — Preparação técnica para o Codex (handoff, não é um prompt)

## Última continuação da revisão A1–B1 (10/12/2026)

Branch codex/learn-foundation-20261210. A V12 inclui resposta-modelo bilíngue em cada uma das 30 etapas e um modo de demonstração restrito à prévia/localhost para inspecionar a trilha quando o endpoint de login está indisponível. O acesso padrão matheus/matheus só ativa a demonstração sintética; não cria conta, não chama Supabase e não sincroniza progresso. Checkpoint antes desta mudança: checkpoint/learn-preview-login-before-20261210 em 9d6aeec. Typecheck/build Preview passaram; Playwright V12 passou 11/11 e regressão de login/cadastro 5/5; build público de controle confirmou flag desabilitada. Preview READY, target null: dpl_FTRN7DgozewTWbho8EXzarGJdgGR, commit 3370204985a61e1bd5255fcfd89b909d400d3f7f. A jornada entrou na trilha com o acesso padrão. Nenhuma alteração em main ou produção.

Checkpoint anterior ao incremento: checkpoint/learn-worked-examples-before-20261210 (58019aed0b8b7dca5e3c8650be9d6b76dbd9ebac). Ver limitações linguísticas e o histórico detalhado em learn-foundation-review-2026-12-10.md.

## Revisão da fundação A1–B1 em branch (10/12/2026)

Branch codex/learn-foundation-20261210, rebaseada sobre main d5989f5; checkpoint anterior
checkpoint/learn-before-foundation-20261210 e checkpoint/learn-foundation-pre-rebase-20261210. A revisão padroniza visual interno,
marcadores de resposta (verde ✓, vermelho ×, neutro ·), explicação de progresso e
remove o atalho de backup da home sem excluir rota ou dados. A avaliação não
chama um resultado isolado de domínio. Listening, catálogo, vozes e experiência
publicada não foram alterados intencionalmente.

Build completo e validações pedagógicas/estruturais passaram; Playwright focado
passou 27/27. learn:check-catalogs permanece indisponível neste ambiente porque
Python não está instalado. Cobertura de objetivos ainda é 37/491 EN e 36/491 RU,
com problemas de pareamento documentados; não considerar A1–B1 concluído ou
certificado. Não houve revisão linguística humana nem teste com estudantes.

Detalhes, achados EN/RU, limites e checklist da próxima fase:
[learn-foundation-review-2026-12-10.md](learn-foundation-review-2026-12-10.md).

PR #321 permanece em rascunho. Preview Vercel READY (target:null), deployment dpl_ELGSqPS39G7winLMWY7xFhAfJ451, baseado em c35c45f sobre main d5989f5. A raiz e os assets Learn responderam HTTP 200; o URL temporário foi compartilhado nesta conversa. Nenhum merge ou deploy de produção ocorreu.



## Listening EN/RU A1–B1 publicado (04/12/2026)

O PR [#313](https://github.com/Matheus2t/hub-pessoal/pull/313) foi integrado ao
`main` no commit `cd9027fda90498ccc0dfc048b6575194dc8db997`. O deployment de produção Vercel está `READY` e serve o alias
`matheus2t.com.br`. A raiz e os pacotes
`/learn/listening-v13-study/en.json` e `ru.json` responderam HTTP 200 no domínio;
cada pacote tem 16 unidades e declara explicitamente `assessmentEnabled:false`
e `cefrCertified:false`.

A tela mantém as 30 gravações públicas A1 por idioma. Em A2/B1, disponibiliza
16 roteiros por idioma (32 no total) com Web Speech do dispositivo e opção
explícita de consultar a transcrição. A voz varia por navegador/sistema. Esta
prática não registra progresso ou histórico, não certifica nível e não produz
evidência de compreensão auditiva; a conferência de respostas é apoio de estudo.
Áudios privados V19 continuam fora do build público. O pacote editorial continua
com `publicRelease:false`, separado da prática pública sem avaliação.

Validação local: typecheck, builds padrão e Vercel, validadores de Listening,
áudio, progressão e bundle público passaram; Playwright focado: 19 aprovados e
1 ignorado devido ao inventário privado V19 ausente. CI do PR: 15 checks passaram,
incluindo o comparador Playwright baseline/candidate e a execução candidata
completa. Nenhum teste com alunos ou revisão auditiva humana foi realizado.
O checkpoint de rollback é
`checkpoint/learn-listening-before-2026-12-04` (produção anterior
`b036bc38cca136990d539da12b580f11cc3b56b0`).

**Escopo:** preparar as etapas 3–5 do cronograma. O motor pode começar como **protótipo desativado** com os pilotos revisados internamente; **não habilitar publicamente antes da validação linguística e com aprendizes reais**. O trabalho está dividido para economizar a cota semanal do Codex.

## Atualização de acesso (01–02/12/2026)

O gate de username/senha usando o Supabase existente e seu refinamento visual
minimalista foram publicados e verificados em `https://matheus2t.com.br/#/learn`
pelos PRs #287 e #289 (`4238db5`). O rodapé da tela sem sessão foi ajustado no
PR #292 (`e34e3eb`): o deployment `dpl_5fG34gPjrKgPeooMEnPmjFE8Lyp3` está
`READY` no domínio de produção. O checkpoint anterior ao ajuste é
`checkpoint/learn-auth-footer-before-fix-20261201` (`618cf9a`). O login nesta etapa não sincroniza plano,
idioma escolhido nem progresso: esses dados seguem no IndexedDB. As flags e
restrições pedagógicas de C1–C5 não mudaram. Consulte
[`learn-username-auth-2026-12-01.md`](learn-username-auth-2026-12-01.md) para
checkpoint, modelo de segurança, validações de produção, limitações e próximos passos.

## Atualização do plano diário (02/12/2026)

O PR #301 foi mesclado em `main` pelo commit `41de464`. O deployment de produção
`dpl_FdUc16aVFqfTCZ3YjGc6WdujtUUp` está `READY` no domínio oficial
`matheus2t.com.br`. A raiz serviu `200 text/html`; `bundle.js` e `learn.js`
serviram `200`, e o asset Learn contém os rótulos dos novos alvos. As metas por
palavras, frases e atividades, modalidades e prioridade de novidade/revisão estão
no build publicado. A migration
`20261202152452_learn_daily_preferences_20261202` já está aplicada no Supabase e
restringe preferências à conta autenticada. Planos montados, tentativas e histórico
continuam no IndexedDB local.

CI de build, conteúdo/readiness, integração local, mobile/acessibilidade e
teclado fonético passou. O comparativo amplo `46916890632` terminou `failure`:
154 falhas na base, 152 no candidato, 3 novas e 5 resolvidas. O candidato estava no
branch antigo `55d332b`; seu `extended-finance.spec.ts` divergia da revisão base
`8c63377` e do merge `41de464`. O PR #301 não alterou arquivos de Finanças. Os três
cenários com a versão atual dos testes, executados no domínio de produção, passaram
3/3. Registre o gate como falho por incompatibilidade de revisão do candidato, sem
classificá-lo como regressão confirmada no código publicado. Os testes locais
direcionados do Learn passaram: `learn-d` 17/17, mobile + E 14/14 e C5 4/4, além de
build, auditoria e readiness.

A checagem de assets em produção não substitui teste visual ou jornada autenticada.
A automação de navegador falhou com `GetCursorPos: access denied`; nenhum login
real foi criado ou usado. O histórico da validação anterior de auth/regressão está
registrado em [`learn-development.md`](learn-development.md).

Limites de atualidade e progressão seguem em
[`learn-daily-plan-2026-12-02.md`](learn-daily-plan-2026-12-02.md).

## Refinamento visual do plano diário (03/12/2026)

O PR [#306](https://github.com/Matheus2t/hub-pessoal/pull/306) foi mesclado em `69cedcc02568fa8159fc25001fdf15d5a112c2ac`. O deployment de produção `dpl_33GXeBeC8Y8Ap6QZ26JbvNxBPaQE` está `READY` e tem o alias `matheus2t.com.br`; a raiz, `/learn.js` e `/styles.css` responderam `200` e contêm os recursos atualizados. O checkpoint prévio é `checkpoint/learn-daily-layout-before-2026-12-03` (base `d57733799e577d258df19092737fe81e718bbb0c`). Build e 27 testes passaram. A captura mobile foi revisada localmente com conta simulada; nenhuma conta real foi usada e a tela autenticada não foi inspecionada manualmente em produção.

## A. O que já foi decidido e não deve ser rediscutido em código

1. O currículo será organizado por tarefas comunicativas e evidências, não apenas por sequência de questões.
2. Os idiomas têm currículos independentes; `en` e `ru` não compartilham regras de pronúncia, escrita ou gramática.
3. Feedback é parte da aprendizagem, não apenas "correto/incorreto".
4. O histórico atual é verdadeiro e não pode ser reclassificado retroativamente como "dominado" sem evidências.
5. Não medir produção oral até existir instrumento que realmente a avalie.
6. Sem React/Vite/Tailwind/Django. Preservar Lit + TypeScript + SCSS + esbuild e backend FastAPI existente.
7. Qualquer mudança deve ser incremental, reversível, coberta por testes e publicada com verificação real no domínio.

**Fontes de decisão:** `docs/learn-pedagogia-v1.md` e `docs/learn-inventario-curricular.md`.

## B. Dependências: o que precisa estar pronto antes do trabalho pesado

O ChatGPT prepara e revisa:
- objetivo mensurável e descrição contextual de cada unidade-piloto;
- texto/diálogo de entrada, atividades e respostas aceitáveis (com revisão humana para casos duvidosos);
- matriz `existingItemIds` com conteúdo legado reutilizável/adaptável;
- critério de avaliação da compreensão, da produção e da transferência;
- estratégia de apoio e revisão posterior.

**Os cinco materiais já foram preparados para a primeira implementação.** Não gerar dezenas de atividades nem construir um "modelo de domínio" em pontuações arbitrárias.

## C. Trabalho apropriado para Codex, em ordem

### C1 — Motor de unidades orientadas por tarefas (etapa 4.1/4.2)

Criar suporte a uma unidade pedagógica formada por objetivo, input, prática, aplicação e feedback, com tarefas opcionais/ordem flexível. Reusar componentes atuais sem copiar `learn-session` e `learn-assessment` inteiros.

Entradas propostas (refinar nomes com o código real):
- metadados estáveis da unidade; `language`, `objective`, `scenario`;
- referências a IDs legados e a conteúdos novos versionados;
- sequência declarativa de atividades e rubricas com suporte a ajuda;
- regra explícita de "o que conta como concluído".

Saídas:
- aula retomável sem perder texto digitado;
- tentativas e evidências duráveis, separadas de eventos legados;
- histórico capaz de distinguir compreensão, produção e transferência;
- navegação acessível e responsiva; nenhuma perda da interface atual.

### C2 — Persistência e compatibilidade (etapas 3 e 7)

**Invariantes obrigatórias:**
- não alterar ou excluir `Attempt`, `Card`, `PlanSettings`, `DailyPlan` e seus IDs antigos;
- manter exportação/importação de backups existentes (v1/v2) compatíveis;
- qualquer extensão de backup exige versão nova, importação das versões antigas, checagem de integridade e rollback consistente;
- separar "evidências novas" de tentativas antigas; jamais inferir oralidade, retenção ou transferência a partir de um acerto isolado;
- dados sensíveis continuam no navegador por padrão; não introduzir endpoint externo sem avaliação de privacidade;
- duas abas, reload, falha de IndexedDB e navegação interrompida precisam de comportamento determinístico.

### C3 — Diagnóstico e recomendação (etapa 3)

Motor baseado em:
- competências que o currículo expressamente consegue avaliar;
- resultados por contexto e grau de ajuda;
- prazo da última evidência e necessidade de revisão;
- lacunas de pré-requisitos; preferências do estudante;
- tarefa futura mais útil, não simplesmente atividade com mais erros.

No início, **regras transparentes e determinísticas**, não uma pontuação opaca inventada. Se a evidência for insuficiente, indicar "não avaliado".

### C4 — Feedback didático e avaliação (etapas 4.3 e 5)

- Resposta fechada: validação determinística do conteúdo verificado.
- Resposta aberta: rubrica por significado/adequação; aceitar alternativas conhecidas, sinalizar incerteza e permitir reformulação.
- Explicar pontos fortes, erro prioritário, pista adequada e nova tentativa.
- Não confundir erros de teclado com erros conceituais.
- Registrar pistas usadas e tipos de evidência. Não fingir diagnóstico de pronúncia.
- Modelos generativos ou APIs de terceiros são opcionais e dependem de autorização, testes, custo e privacidade.

### C5 — Testes integrados e deploy (etapas 6 e 7)

Aproveitar `frontend/tests/learn-*.spec.ts` e o fluxo CI existente. Testar:
- jornada completa de cada unidade-piloto em Inglês e Russo;
- ajudas, erro, nova tentativa, transferência e revisão em dia diferente;
- persistência/recarga/duas abas, restauração de backups antigos;
- isolamento dos idiomas e do teclado fonético;
- níveis de ajuda e evidências não superestimados;
- telas 320/390/768/1366 px, tema escuro/claro, teclado e leitor de tela quando possível;
- ausência de regressão de aulas legadas;
- `main` publicada e checada em `matheus2t.com.br`.

## D. O que não delegar ao Codex neste primeiro ciclo

- Decidir sozinho quais capacidades constituem "fluência".
- Inventar respostas linguísticas, descritores CEFR ou conteúdo cultural sem revisão.
- Criar ranking de aprendizagem sem critérios.
- Expandir o catálogo em massa.
- Reescrever a aplicação inteira, criar um banco paralelo ou migrar dados em massa.
- Mudar a identidade visual, a home ou os módulos fora de Learn.
- Criar novos projetos Vercel em vez de publicar no existente.

## E. Definition of Done do primeiro incremento de engenharia

Um único piloto end-to-end, depois o segundo idioma, comprovando que:
1. O objetivo e a tarefa são claros e contextualizados.
2. O conteúdo aprovado renderiza sem depender de nuvem.
3. As atividades registram evidência com tipo e ajuda utilizada.
4. A revisão de resposta oferece explicação e oportunidade de corrigir.
5. Os registros antigos continuam acessíveis e o backup funciona.
6. CI de build, regressão Learn e nova jornada está verde.
7. A publicação existente na Vercel é verificada por acesso ao domínio real.
8. Não há afirmação de proficiência ou oralidade sem evidência.

## F. Comandos e pontos de entrada para o Codex

```bash
node scripts/audit-learn-curriculum.mjs --check
npm ci
npm run typecheck
npm run build
PW_CHANNEL=chromium npx playwright test frontend/tests/learn-*.spec.ts
```

Arquivos principais: `frontend/src/learn/content.ts`, `model.ts`, `storage.ts`, `backup.ts`, `path.ts`, `selection.ts`, `planning.ts`, `units.ts`, `session.ts`, `assessment.ts`.

**Observação:** este documento é um contrato e backlog técnico de referência, não um pedido para executar tudo de uma vez. Os incrementos devem caber em revisão e teste independentes.


---

## Atualização da etapa 2.2/2.3 — 10/11/2026

Currículos independentes, vínculos a IDs legados e roteiros originais das duas unidades-piloto foram preparados em `frontend/public/learn/pedagogy-v1/`. Consulte `docs/learn-curriculo-v1.md` para a matriz de competências, limites, critérios editoriais e integração. Execute `npm run learn:validate-pedagogy` para conferir integridade antes de iniciar engenharia. **Estado: rascunho validado estruturalmente; não publicado como experiência de estudo, sem aprovação linguística definitiva.**


## Complemento etapa 3.1 — diagnóstico pedagógico

O contrato de diagnóstico e seus cenários de teste foram definido em `docs/learn-diagnostico-v1.md`. **Antes de implementar um diagnóstico automático**, preservar o estado `não avaliado` para lacunas de evidência, rubricas que não podem ser corrigidas com segurança e produção oral. Não derivar percentuais de fluência de tentativas de tradução; manter recomendações explicáveis e não bloqueantes.


---

## Continuação pedagógica — tarefas diagnósticas e feedback (10/11/2026)

Foram preparados `en-diagnostic.json` e `ru-diagnostic.json`, com tarefas graduadas por competências, e o contrato `evaluation-policy.json` com rubricas e resultados incertos. O banco `feedback-casebook.json` contém exemplos e contraexemplos editoriais de respostas. Todos ficam em `frontend/public/learn/pedagogy-v1/` e permanecem **desativados em produção**, pendentes de revisão linguística e implementação. Consulte `docs/learn-diagnostico-feedback-v1.md` e execute `npm run learn:validate-diagnostics`.


---

## Auditoria didática incremental — novembro de 2026

A revisão documentada em `docs/learn-auditoria-didatica-v1.md` confirmou **10 grupos de perguntas repetidas** (5 por idioma) e **80 explicações genéricas de escrita** (40 por idioma). Os roteiros `en-pilot.json` e `ru-pilot.json` agora possuem justificativa por etapa, microexplicações, feedback específico para alternativas erradas e regras explícitas de apoio. O arquivo `quality-baseline.json` e o comando `npm run learn:quality-audit` acompanham possíveis regressões sem modificar o catálogo histórico. A revisão linguística independente e o teste com estudante continuam pendentes; **nenhum piloto foi ativado**.


---

## Rastreabilidade completa do material legado — novembro de 2026

O relatório `scripts/report-learn-coverage.mjs` identifica todos os 491 IDs por idioma, inclui referências a objetivos e marca os ainda não classificados. Consulte `docs/learn-rastreabilidade-v1.md` e execute `npm run learn:coverage` ou `node scripts/report-learn-coverage.mjs --json` para revisar a cobertura por modalidade. **Não transformar associação a um objetivo em evidência de competência. Não mapear conteúdo automaticamente pela presença de palavras-chave.**


---

## Leitura guiada e independência diagnóstica — 11/11/2026

Foram preparados `en-reading-guide.json` e `ru-reading-guide.json` para os textos existentes de rotina (`en-reading-01`, `ru-reading-01`). Eles usam trechos exatos dos textos, ajuda sob demanda e tarefas de compreensão e aplicação em novo contexto. O diagnóstico foi separado dos cenários do piloto para reduzir repetição da avaliação. Consulte `docs/learn-leitura-e-avaliacao-v1.md` e execute `npm run learn:validate-reading`. **Todos os guias e diagnósticos permanecem inativos; teste com aprendiz e revisão linguística independente ainda pendentes.**


---

## Curadoria por ID dos primeiros pilotos — 11/11/2026

Foi revisada uma amostra de 40 itens reais (20 por idioma) e registrada a decisão `reuse`, `support_only`, `needs_revision` ou `defer` em `frontend/public/learn/pedagogy-v1/pilot-asset-curation.json`. Cinco novos vínculos de apoio foram incluídos nos objetivos dos pilotos e uma referência fora de escopo foi retirada do objetivo inicial de Inglês; todos os itens históricos permanecem disponíveis. Consulte `docs/learn-curadoria-pilotos-v1.md` e execute `npm run learn:validate-curation`. **O parecer é editorial preliminar, não validação linguística independente; não ativar os pilotos nem derivar competências de traduções ou lacunas.**


---

## Revisão diferida dos pilotos — continuação da etapa 5

Quatro eventos de prática diferida em `frontend/public/learn/pedagogy-v1/pilot-delayed-probes.json` (D+2 e D+7 de cada idioma) incluem compreensão de texto novo e produção escrita em contexto diferente, com rubrica e exemplos ocultos até a tentativa. O projeto está especificado em `docs/learn-retencao-transferencia-v1.md` e verificado por `npm run learn:validate-delayed`. **Não existem lembretes, avaliações de retenção em produção ou intervalos validados.** O Codex deve preservar essa distinção e registrar pista lexical quando uma palavra russa nova é fornecida.


---

## Proteção da integridade do diagnóstico — revisão posterior

A revisão em `docs/learn-integridade-diagnostico-v1.md` redistribuiu as alternativas corretas (2 por posição em cada idioma), vinculou uma resposta canônica a cada índice e substituiu uma questão artificial de cirílico por sinalização funcional. As respostas de exemplo das tarefas abertas exigem visualização **somente após a tentativa**. Palavras russas fornecidas no enunciado são pistas lexicais que precisam ser registradas como assistência. O Codex deve interpretar esses contratos de dados, impedir reutilização de ID depois de existirem tentativas reais e evitar deduzir proficiência de reconhecimento ou da posição de um gabarito.

---

## Feedback provisório da escrita no Learn legado

A apresentação do resultado dos exercícios de escrita foi ajustada para descrever **correspondência com respostas cadastradas**, e não uma avaliação semântica definitiva. Uma resposta não reconhecida mostra que o gabarito atual tem limites e que outras formulações podem ser válidas.

**Invariantes mantidas nesta mudança:** `evaluateAnswer`, `Attempt.correct`, persistência, históricos, backups, SRS e outros modos de prática não foram alterados. Assim, estatísticas antigas continuam baseadas no verificador determinístico — não constituem uma medição validada de produção livre.

**Pendência para o Codex:** quando o motor de rubricas estiver pronto, separar explicitamente `matchedRegisteredVariant` de `communicativeEvidence` no esquema novo, sem reclassificar automaticamente as tentativas anteriores nem recalcular proficiência a partir de correspondências literais. Registrar ajuda e resultado incerto.


---

## Marco definitivo de handoff — preparação encerrada

O documento autoritativo do **próximo incremento Codex** é `docs/learn-codex-kickoff-v1.md`. Use `frontend/public/learn/pedagogy-v1/readiness-manifest.json` para identificar o piloto EN, as fontes de dados, IDs, versão de conteúdo e portões de aprovação; `evidence-contract.json` define como registrar ajuda, resultados e incerteza. A revisão editorial interna está em `docs/learn-pilotos-fechamento-editorial.md`.

**Decisão então tomada, agora superada:** iniciar o piloto técnico C1 (motor declarativo + persistência/backup em prévia fechada). Em 10/12/2026, o usuário redirecionou a prioridade para revisar a experiência A1–B1 primeiro e manter listening/vozes em pausa. Não iniciar esse piloto nem os níveis CEFR B2, C1 e C2 até fechar esse ciclo e confirmar o próximo escopo.

## Handoff atual — fundação A1–B1 (10/12/2026)

- Branch: `codex/learn-foundation-20261210`; PR #321 continua em rascunho. Não fazer merge nem deploy de produção.
- Checkpoint remoto imediatamente anterior ao incremento: `checkpoint/learn-selfcheck-before-20261210` em `167e9c3e30c8002794a62815e709fc21da8450b8`; checkpoints anteriores permanecem.
- Último Preview Vercel de código: `READY`, deployment `dpl_u9Pt3y8Q7eTZFrFUJK4BNeUVZnq4`, commit `2071c88c7da115bb6c0c8d6489fbca7c2ba5a3f0`, `target:null`. URL base: https://matheus2t-9b33d972m-matheus2ts-projects.vercel.app; a V12 usa `?learn-preview=progression-v12` e o token temporário está na conversa.
- Uma tarefa de prática de 5–10 minutos agora aparece em cada uma das 30 etapas. Os textos são sugestões editoriais sem nota ou registro próprio; progresso continua vindo das questões de apoio e não significa domínio.
- Verificações passaram: build Preview e build de controle sem V12, auditoria dos 474 exercícios e 180 vínculos, typecheck e Playwright V12 (9/9). Ver detalhes e limitações em `docs/learn-foundation-review-2026-12-10.md`.
- Limitação central: a cobertura `learn:coverage` continua em 37/491 IDs EN e 36/491 RU para o mapa pedagógico V1; ela não representa todo o curso. Leitura/gramática ainda têm pareamentos com ressalvas, e revisão linguística independente, atualidade lexical e piloto com alunos não foram feitos.
- Próximo incremento: trabalhar as lacunas A1–B1 por idioma, sem misturar regras, completar rastreabilidade objetivo → conteúdo → tarefa → critério de resposta e resolver os pareamentos anotados em `docs/learn-a1-b1-curricular-audit-2026-11-13.md`. Preservar IDs/histórico. Listening e vozes seguem fora do escopo.


## Continuação atual — tarefas A1–B1 com auto-revisão (10/12/2026)

- Trabalhar na branch codex/learn-foundation-20261210; PR #321 é rascunho. main e produção não foram alteradas.
- Checkpoint remoto antes do incremento: checkpoint/learn-selfcheck-before-20261210 → 167e9c3e30c8002794a62815e709fc21da8450b8.
- Fonte V10 e manifesto V12 receberam dois critérios de auto-revisão para cada etapa, respeitando regras próprias de inglês e russo. O painel é acessível por teclado e recolhido por padrão. Gerador/validador verificam os dados. IDs e histórico foram preservados.
- Limite explícito: é uma guia de revisão, sem captura de resposta, feedback automático, pontuação, registro de tarefa ou sincronização. A barra só conta as seis questões de apoio existentes.
- Revisões EN/RU confirmaram problemas de alinhamento registrados em docs/learn-foundation-review-2026-12-10.md. Antes de expor as tarefas como evidência, completar resposta-modelo, alternativas válidas, feedback, persistência por usuário e revisão independente. Não usar V17 no estudante: os rascunhos seguem public:false.
- Sincronização: learn_daily_preferences guarda apenas metas por conta/idioma; plano do dia e histórico ficam no IndexedDB global 2t-learn. Não associar tentativas locais antigas à conta atual. A conta local ainda precisa de isolamento por usuário e uma estratégia de conflito antes de sincronização de evidências. Nenhuma alteração de esquema Supabase foi feita nesta etapa.
- Testes concluídos: typecheck, build de branch Preview, validador V12, auditorias estruturais e de qualidade; Playwright V12 9/9.
- Próximo: alinhar as leituras EN das etapas 01/03/06/10/11/15 e fechar o escopo/ensino de movimento russo na 15; depois tratar a falta de preposicional russo e tarefas V17 01/03/04 sem alterar histórico. Iniciar leitura de frequência/registro contemporâneo com fontes datadas.
- Preview entregue e conferido no navegador até o gate de login. A API de configuração retorna HTTP 503 porque a autenticação Learn está desativada neste ambiente Preview; a tela mostra “Não foi possível conectar ao serviço de contas do Learn”. Não habilitar a flag apontando para o Supabase compartilhado: não existe branch de desenvolvimento isolada disponível. A revisão autenticada da tarefa segue pendente até configurar um ambiente de contas isolado. Produção permanece sem publicação.
