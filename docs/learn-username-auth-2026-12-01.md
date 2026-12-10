# 2T Learn — acesso por username e senha

**Data:** 01/12/2026
**Estado:** publicado e verificado em produção em 01/12/2026.

## Escopo confirmado

Ao abrir qualquer rota do Learn, a pessoa precisa entrar com username e senha ou
criar uma conta. Não há campo de e-mail nem login social. Inglês e Russo continuam
com seus próprios currículos e regras. O login não altera o progresso legado.

As credenciais usam o Supabase Auth já existente do projeto `2T'Site`. O username
é normalizado para minúsculas e deve ter de 3 a 32 caracteres entre letras ASCII,
números, hífen e sublinhado. A senha aceita de 8 a 128 caracteres. O endereço de
e-mail técnico usado internamente pelo Supabase é derivado do username e não é
exibido nem solicitado à pessoa.

## Refinamento visual (01/12/2026)

Após revisar a tela publicada, removi o fundo, a borda e a sombra do cartão,
reduzi a largura máxima do formulário para 360 px, tirei a apresentação e o
rodapé repetidos e transformei a troca para cadastro em uma ação textual. As
instruções de username e senha aparecem junto aos campos somente no cadastro.
Labels, foco visível, feedback de erro e fluxo de autenticação foram preservados.

Arquivos: `frontend/src/learn/auth.ts`, `frontend/styles/_learn.scss` e
`frontend/tests/learn-auth.spec.ts`.

## Proteções e limites

- O frontend nunca recebe a chave administrativa. `/api/learn/auth-config` só
  entrega URL e chave publicável quando `MIND_CLOUD_ENABLED=true`; isso evita que
  prévias Vercel com a flag desligada usem o Supabase de produção.
- A sessão do Learn usa `2t-learn-auth-token`, separada da sessão da Mente.
- `learn-register` reserva usernames sem diferenciar maiúsculas/minúsculas,
  cria a identidade pelo Supabase Auth e rejeita duplicatas. O endpoint verifica
  a chave publicável, limita cadastros por fingerprint HMAC de IP e não retorna
  detalhes administrativos.
- `learn_usernames` e `learn_signup_limits` têm RLS ativada; `anon` e
  `authenticated` não têm leitura direta. A Edge Function usa `service_role`.
- O Supabase Auth armazena e verifica as senhas; a aplicação não as grava em
  texto puro. Nenhum cadastro real foi criado nos testes desta implementação.
- Segurança absoluta não pode ser garantida. Como não há e-mail, recuperação de
  senha ainda não está disponível. A proteção global contra senhas vazadas no
  projeto Supabase está desativada e é compartilhada com a Mente; deve ser
  avaliada separadamente para não alterar autenticações fora do Learn.
- A conta agora sincroniza somente as metas do plano diário (quantidades,
  modalidades e prioridade por idioma), conforme a etapa de 02/12/2026 documentada
  em [`learn-daily-plan-2026-12-02.md`](learn-daily-plan-2026-12-02.md). Idioma
  escolhido, planos montados, progresso, revisões, tentativas, histórico e backups
  continuam locais. Esta integração não marca progresso histórico como dominado
  nem altera avaliações ou currículos.

## Infraestrutura Supabase

- Projeto: `kadkcuumcahnqrvalloz` (`2T'Site`, região São Paulo).
- Migração aplicada: `20261201230000_learn_username_auth.sql`.
- Edge Function `learn-register`: versão 2, estado `ACTIVE`, `verify_jwt=false`.
  A função autentica a chave publicável no próprio handler antes de processar
  qualquer cadastro; o JWT é dispensado porque a criação de conta ocorre antes
  de existir sessão.
- Smoke test pós-deploy da função: preflight CORS de `www.matheus2t.com.br` →
  204; POST com chave inválida → 401, antes de acessar tabelas de cadastro.
- Consulta de permissões confirmou RLS nas duas tabelas e ausência de `SELECT`
  para `anon` e `authenticated`.

## Arquivos

- `frontend/src/learn/auth.ts`, `frontend/src/learn/supabase-client.ts` e
  `frontend/src/learn/page.ts`: formulário, sessão e bloqueio de acesso.
- `frontend/styles/_learn.scss`: cartão responsivo, foco visível e estados da conta.
- `backend/app/main.py`, `backend/app/config.py` e exemplos `.env`: endpoint
  público com cache desativado e flag explícita por ambiente.
- `supabase/migrations/20261201230000_learn_username_auth.sql` e
  `supabase/functions/learn-register/index.ts`: unicidade, RLS, limite de cadastro
  e criação de conta.
- `frontend/tests/learn-auth.spec.ts` e `frontend/tests/learn-test.ts`, além da
  adaptação dos fixtures Learn existentes para autenticar cenários de regressão.

## Validações executadas

- `npm run typecheck` e `npm run build` na branch rebaseada: aprovados. O build
  com `LEARN_PUBLIC_BUILD=1` também havia passado antes do rebase.
- Pytest local: 7/7 antes do rebase. A repetição local depois do rebase não
  iniciou porque o ambiente não conseguiu baixar Python 3.12 por falta de rede.
  O workflow GitHub `Backend Python tests` passou em Ubuntu e Windows.
- Playwright: os quatro fluxos de acesso passaram. A suíte local ampla teve 219
  aprovações no primeiro ciclo; 14 falhas eram fixtures que não serviam a nova
  configuração de autenticação. Depois da correção, os grupos afetados passaram
  (31 testes aprovados, 1 ignorado por fixture privada de áudio ausente). Os três
  testes de build público/segurança passaram separadamente.
- No domínio de produção, os quatro fluxos da tela passaram com Supabase
  interceptado por mocks; nenhum usuário real foi criado. `/api/learn/auth-config`
  respondeu 200 com `Cache-Control: no-store`, a página respondeu 200 e um POST
  de cadastro com username inválido foi rejeitado com 422 antes de gravar conta.
- Depois do refinamento, Playwright passou 5/5 localmente e 5/5 no domínio de
  produção com a autenticação simulada. A verificação em 320 px cobre login e
  cadastro; capturas desktop/mobile foram inspecionadas visualmente.
- Workflows Learn no GitHub passaram: homologação integrada, segurança pública,
  mobile/acessibilidade, teclado fonético, auditoria dos 474 exercícios,
  avaliação V17 e conciliação documental V18. O workflow geral de build também
  passou na repetição. No PR visual, homologação integrada, teclado fonético e
  auditoria mobile passaram; o build geral passou depois de repetir um teste
  flakey de diálogo da Mente. O comparativo completo de navegador
  baseline/candidate ainda estava em execução quando este handoff foi preparado.
  A auditoria de calculadoras estendidas continuou falhando
  em três casos financeiros (timeout, seletor ambíguo e gráfico não visível), em
  arquivos fora do escopo desta mudança.
- `npm audit` durante a instalação da dependência do Supabase: 0 vulnerabilidades.
- O smoke test da Edge Function não criou conta nem gravou tentativa de cadastro.

Automação não equivale a revisão pedagógica, homologação com aprendizes ou
validação de recuperação de conta.

## Checkpoint e publicação

### Correção do espaço abaixo do rodapé (02/12/2026)

- PR #292 foi integrado por squash no commit `e34e3eb563dcc09a1d0370afc0c1abd4cac40094`.
- Checkpoint remoto imediatamente anterior: `checkpoint/learn-auth-footer-before-fix-20261201`,
  commit `618cf9a72582c92ee74eeedddc6a80e678b3597a`.
- O CSS torna flexível apenas o layout que contém `<learn-auth>` e empurra o rodapé
  para o fim da janela. Não altera sessão, cadastro, conteúdo nem progresso.
- Deployment de produção `dpl_5fG34gPjrKgPeooMEnPmjFE8Lyp3`: `READY`, alias
  `https://matheus2t.com.br`, fonte no commit `e34e3eb`. O deployment anterior,
  `dpl_5TRAvWrJTEhrF5TKvHgbYotP7vHg` (commit `ba7f60f`), permanece como rollback.
- `npm run build:css` passou; `frontend/tests/learn-auth.spec.ts` passou 5/5
  contra o build local. A asserção mede até 32 px abaixo do rodapé em 1440×995 e
  320×740. As capturas local e de produção em 1911×995 mediram 24 px.
- Os checks Learn, mobile, frontend e Russo passaram no GitHub. O comparativo da
  suíte completa registrou 152 falhas na baseline e 153 no candidate, com uma
  diferença nova em `learn-d.spec.ts` (“daily rollover preserves the previous date
  and does not fabricate attempts”; esperava 2 planos, recebeu 1). O mesmo teste
  passou isoladamente em Chromium 1/1; a causa da diferença na suíte completa não
  foi determinada. Não registrar o comparativo como aprovado.
- No domínio público, desktop e mobile passaram. A suíte com fixtures de autenticação
  ficou 4/5: o caso de username duplicado mostrou erro genérico em duas execuções da
  suíte; executado isoladamente, passou 1/1 e a fixture direta no bundle público
  mostrou a mensagem específica. Nenhuma conta real foi criada. É uma limitação de
  verificação a acompanhar, não uma homologação do cadastro real.

- Checkpoint remoto anterior à mudança: `checkpoint/learn-username-before-supabase-main-20261201`,
  commit `07e62b6fa48ddeef80ee19ab0fce60ee980c7143`.
- PR #287 foi integrado por squash no commit `b81cef0d7c817de388ad7e6df7634845374f3ac6`.
- Deployment Vercel `dpl_EyBzRKPvGuGhXMwiiccCbe2vtwWK`: `READY`, domínio
  `https://matheus2t.com.br/#/learn`, fonte no commit integrado acima.
- Checkpoint anterior ao refinamento: `checkpoint/learn-login-before-minimal-20261201`,
  commit `600437dfbb8a28781fc4ecd5085764260d232166`.
- PR #289 foi integrado por squash no commit `4238db5503bc0ce3557573203a583d0328200d3d`.
  Deployment Vercel `dpl_AFYrG8qXFXMzhWsC2fyau74AgERs`: `READY`, com alias
  `matheus2t.com.br` e fonte no commit integrado.
- O deployment público anterior ao login era `dpl_EBas3ChKSZbHmgeiEq6a1N4VM3B5`,
  commit `b817ed986f6880def05d5af71a92638dabafd150`. A branch checkpoint continua
  preservada para referência; rollback deve ser feito pelo deployment anterior
  ou por um PR de reversão, sem mover/forçar a `main`.
- A comparação completa terminou com uma falha nova documentada acima; não há
  homologação com alunos nem alegação de avaliação pedagógica nesta mudança.

## Próximos passos confirmados

- Planejar recuperação e troca de senha compatíveis com conta sem e-mail.
- Avaliar separadamente a sincronização do idioma escolhido e do progresso; metas
  do plano já são associadas à conta, mas planos montados, tentativas, revisões,
  histórico e backups continuam somente no IndexedDB deste dispositivo.
- Revisar separadamente a proteção global contra senhas vazadas com impacto na
  Mente antes de alterar a configuração compartilhada do Supabase.

## Acesso de demonstração no Preview (10/12/2026)

No commit `2c482e9` da branch `codex/learn-demo-login-20261210`, baseada em
`d5989f5`, foi preparado um acesso de demonstração para que o proprietário
consiga revisar a interface quando a API de configuração de contas não estiver disponível no Preview. A
flag é compilada somente em deploys Vercel Preview (`VERCEL_ENV=preview`); em
produção ela fica desativada. A demonstração não cria usuário no Supabase, não
autentica contra o serviço, usa identidade sem `userId` para impedir sincronização
das metas do plano e grava em `2t-learn-demo`, separado do banco normal
`2t-learn`. O modo da sessão permanece na aba para recarga e é removido ao sair.

Validação local: `npm run typecheck`, build completo via `npm run dev`, builds JS
e CSS e `frontend/tests/learn-auth.spec.ts` (7/7) passaram. A suíte inclui erro de
senha, ausência de tráfego Supabase, banco separado, plano diário sem identidade
de conta, persistência ao recarregar e saída da demonstração. Um build JavaScript
com `VERCEL=1` e `VERCEL_ENV=production` também passou; o bundle compilou os
valores de demonstração como strings vazias. Nenhuma conta real foi criada.

**Estado de publicação:** Preview remoto verificado em 10/12/2026; não publicado
em produção. O deployment `dpl_3nDsgYTtXgNUajhV9eY9xvibXCX8` ficou `READY`, com
`target:null`, no endereço
`https://matheus2t-bhwuxrvtv-matheus2ts-projects.vercel.app/`, fonte no commit
`2e97ce0a22f6e8b668d3823099d6f0752d16302b`. No navegador, a tela de login
mostrou os campos de demonstração preenchidos e o envio abriu a seleção de
idioma com o aviso de progresso local. O link temporário de acesso ao Preview
expira em 11/12/2026; seu token não é registrado aqui. Checkpoint criado e
enviado ao GitHub antes do envio do
feature branch: `checkpoint/learn-demo-login-before-20261210`, baseada no commit
`d5989f51764012118d868e434503cf1fb7cdba5e`. A `main` e o deployment de produção
não foram alterados.
