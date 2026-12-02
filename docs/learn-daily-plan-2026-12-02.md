# 2T Learn — plano diário por metas

**Data:** 02/12/2026
**Estado neste registro:** implementação validada localmente; publicação web ainda pendente.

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
`fde72b4`. A branch `codex/learn-daily-plan-20261202` ainda precisa ser revisada,
integrada e observada em um deployment de produção antes de declarar a interface
publicada.

1. Concluir PR/CI e confirmar deployment e fluxo autenticado no domínio oficial.
2. Planejar a sincronização do progresso, somente em etapa separada com migração,
   consentimento e compatibilidade cuidadosamente definidos.
3. Curar vocabulário e frases atuais por idioma, com fontes e datas verificáveis.
4. Projetar expansão curricular B2–C2 e revisar o plano com especialistas e
   aprendizes antes de qualquer alegação de resultado.
