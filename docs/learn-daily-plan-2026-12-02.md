# 2T Learn — plano diário por metas

**Data:** 02/12/2026
**Estado neste registro:** PR #301 mesclado e plano publicado em produção; a conferência técnica do domínio passou. O fluxo autenticado completo e a inspeção visual no navegador não foram confirmados nesta etapa.

## Decisão de produto

O plano deixa a pessoa escolher o que quer estudar em cada idioma, sem uma meta em
minutos. Os valores iniciais são 5 palavras, 3 frases e 2 atividades; a pessoa pode
ajustar as quantidades, escolher modalidades de atividade e priorizar conteúdo novo
ou revisões pendentes. A tela explica que abrir uma etapa não registra aprendizagem
e que uma tentativa não marca o conteúdo como dominado.

O plano reúne itens do catálogo específico do idioma, tentativas e cartões de revisão
existentes. Sua seleção considera novidades, erros ainda não resolvidos e revisões
vencidas, respeitando a preferência escolhida e distribuindo as atividades pelas
modalidades selecionadas. Inglês e Russo são planejados e armazenados separadamente.
Modalidades de áudio só entram quando há gravações aprovadas no idioma.

## Persistência e segurança

- `learn_daily_preferences` guarda quantidades, modalidades e prioridade por `user_id`
  e idioma (`en`/`ru`). A migration aplicada é
  `20261202152452_learn_daily_preferences_20261202`.
- RLS está habilitada. SELECT, INSERT e UPDATE ficam disponíveis a `authenticated`
  e as políticas restringem operações ao `auth.uid()` do próprio usuário. `anon` e
  `PUBLIC` não recebem privilégios; não existe política DELETE.
- O navegador mantém cache local das preferências e as usa quando o serviço não
  responde, informando esse estado na tela. A primeira montagem do plano grava as
  escolhas na conta; preferências já existentes são recuperadas no login.
- Preferências sincronizam entre dispositivos. Instâncias de planos, tentativas,
  revisões, cartões e histórico continuam no IndexedDB deste navegador. Não há
  sincronização do progresso ou recriação automática de um plano já iniciado em
  outro dispositivo.
- A estrutura legada de `PlanSettings`, `DailyPlan`, IndexedDB e backups foi mantida.
  Os novos alvos são convertidos para o formato existente sem apagar nem reclassificar
  registros anteriores.

## Conteúdo e limites confirmados

Os catálogos ativos têm 162 palavras, 62 expressões e 237 exercícios por idioma, com
conteúdo identificado como A1, A2 ou B1. A auditoria confirmou a estrutura, mas não
uma progressão ativa até C2. Os itens não carregam época, região nem fonte de
frequência de uso; portanto esta etapa não afirma que as expressões sejam atuais em
2026. A curadoria contemporânea dos dois idiomas segue como trabalho de conteúdo,
separado da implementação da interface.

Os nomes Laboratório de Idiomas e Lilissimaa permanecem referências metodológicas
documentadas, não fontes de itens copiados. O plano usa tarefas e evidências já
existentes; esta mudança, por si só, não equivale a uma validação pedagógica, revisão
linguística independente, homologação com estudantes, avaliação oral ou garantia de
que o aluno chegará a um nível específico.

## Arquivos e validações

- Interface e persistência: `frontend/src/learn/daily.ts`,
  `frontend/src/learn/daily-settings.ts`, `frontend/src/learn/daily-planner.ts`.
- Encaminhamento da conta e apresentação: `frontend/src/learn/advanced.ts`,
  `frontend/src/learn/page.ts`, `frontend/styles/_learn.scss`.
- Banco e regressões: `supabase/migrations/20261202152452_learn_daily_preferences_20261202.sql`,
  `frontend/tests/learn-d.spec.ts`, `frontend/tests/learn-test.ts`.
- `npm run build`: passou (typecheck, JS e SCSS).
- `npx playwright test frontend/tests/learn-d.spec.ts --reporter=line`, servido em
  `http://localhost:3000`: 17/17 passaram, incluindo preferências por conta/idioma,
  retomada, backups e telas responsivas de 320 a 1920 px.
- `npm run learn:audit` e `npm run learn:validate-readiness`: passaram. O readiness
  mantém os pilotos C1–C5 desativados para estudantes.
- Verificação do Supabase após migration: RLS ativa e três políticas próprias; os
  privilégios da tabela aparecem somente para `authenticated`. A auditoria de
  segurança não reportou problema nesta nova tabela; os avisos globais anteriores
  de proteção contra senhas vazadas e de tabelas internas do login continuam fora
  deste escopo.

## Publicação e próximos passos

O checkpoint pré-mudança é `checkpoint/learn-daily-plan-before-20261202`, baseado em
`fde72b4`. O PR [#301](https://github.com/Matheus2t/hub-pessoal/pull/301) foi
mesclado em `main` pelo commit `41de464cbcfaf9ee740f2daea8d0c0796b6468a5`.

- Deployment Vercel `dpl_FdUc16aVFqfTCZ3YjGc6WdujtUUp`: `READY`, target
  `production`, source `41de464`; domínio `https://matheus2t.com.br/#/learn`.
- Na checagem de 02/12/2026, a raiz com hash de Learn respondeu `200 text/html`;
  `/bundle.js` e `/learn.js` responderam `200`, e o bundle `learn.js` contém
  os rótulos dos alvos do plano diário.
- Isso comprova o deployment e a entrega dos assets, não a interação visual nem
  a jornada autenticada. O browser desktop não pôde ser inspecionado: a automação
  falhou com `GetCursorPos: access denied`. Nenhuma conta real foi criada ou usada.
- Build, auditoria/readiness e os testes direcionados de Learn passaram; os checks
  CI de build, gates/currículo, mobile/acessibilidade e teclado fonético ficaram
  verdes. O workflow de comparação ampla `46916890632` terminou `failure`: 154
  falhas na base, 152 no candidato, 3 identificadas como novas e 5 resolvidas. O
  candidato usou o branch antigo `55d332b`; o baseline `8c63377` e o merge
  publicado `41de464` têm a mesma versão de `extended-finance.spec.ts`, diferente
  da cópia antiga no candidato. O PR #301 não altera arquivos financeiros. Os três
  cenários correspondentes, executados com os testes da revisão publicada contra
  produção, passaram 3/3. Portanto o gate comparativo falhou, mas não confirma
  regressão de Finanças no código publicado.

Próximos passos:

1. Confirmar a jornada autenticada com conta de teste controlada, sem usar nem
   alterar dados reais de alunos.
2. Planejar sincronização do progresso em etapa separada, com migração, consentimento
   e compatibilidade cuidadosamente definidos.
3. Curar vocabulário e frases atuais por idioma, com fontes, região e datas verificáveis.
4. Projetar expansão curricular B2–C2 e revisar o plano com especialistas e
   aprendizes antes de qualquer alegação de resultado.

## Refinamento visual (03/12/2026)

A tela do plano diário recebeu um ajuste de apresentação: texto introdutório mais curto, metas em controles compactos, modalidades e prioridade agrupadas, e largura alinhada para o configurador, progresso e etapas. Um teste mobile revelou que o estilo global expandia os radios; a regra por tipo de controle foi corrigida para manter o conteúdo dentro da viewport. A captura local com a conta de teste simulada foi conferida.

O escopo foi apenas visual em `frontend/src/learn/daily.ts` e `frontend/styles/_learn.scss`. Montagem do plano, metas, sincronização, progresso, tentativas, conteúdo e dados permaneceram iguais.

- Checkpoint anterior: `checkpoint/learn-daily-layout-before-2026-12-03`, base `d57733799e577d258df19092737fe81e718bbb0c`.
- PR [#306](https://github.com/Matheus2t/hub-pessoal/pull/306): mesclado em `69cedcc02568fa8159fc25001fdf15d5a112c2ac`.
- Deployment Vercel `dpl_33GXeBeC8Y8Ap6QZ26JbvNxBPaQE`: `READY`, target `production`, source `69cedcc`; o alias `matheus2t.com.br` está associado ao deployment.
- Verificação no domínio: `/`, `/learn.js` e `/styles.css` responderam `200`; o bundle traz o novo texto de introdução e o CSS inclui a regra de tamanho fixo dos radios.
- A captura mobile local foi revisada com conta simulada e os testes autenticados usaram fixture. Nenhuma conta real foi usada; a tela autenticada não foi inspecionada manualmente em produção.
- `npm run build`: passou.
- `npx playwright test frontend/tests/learn-d.spec.ts frontend/tests/learn-mobile-ux-v22.spec.ts`: 27/27 passaram, incluindo larguras de 320 a 1920 px.
- `git diff --check`: passou.
