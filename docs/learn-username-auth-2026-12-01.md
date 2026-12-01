# 2T Learn — acesso por username e senha

**Data:** 01/12/2026
**Estado:** implementação e infraestrutura Supabase prontas; publicação do site pendente.

## Escopo confirmado

Ao abrir qualquer rota do Learn, a pessoa precisa entrar com username e senha ou
criar uma conta. Não há campo de e-mail nem login social. Inglês e Russo continuam
com seus próprios currículos e regras. O login não altera o progresso legado.

As credenciais usam o Supabase Auth já existente do projeto `2T'Site`. O username
é normalizado para minúsculas e deve ter de 3 a 32 caracteres entre letras ASCII,
números, hífen e sublinhado. A senha aceita de 8 a 128 caracteres. O endereço de
e-mail técnico usado internamente pelo Supabase é derivado do username e não é
exibido nem solicitado à pessoa.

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
- A conta autentica a pessoa, mas **não sincroniza ainda** idioma, plano diário,
  progresso ou backups. Esses dados continuam no IndexedDB local. Esta etapa não
  marca progresso histórico como dominado nem altera avaliações ou currículos.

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

- `npm run typecheck`: aprovado.
- `npm run build` e build com `LEARN_PUBLIC_BUILD=1`: aprovados.
- `uv run --python 3.12 --with-requirements ../requirements.txt --with pytest
  --no-project python -m pytest -q tests/test_api.py` (em `backend/`): 7/7.
- Playwright: os quatro fluxos de acesso passaram. A suíte local ampla teve 219
  aprovações no primeiro ciclo; 14 falhas eram fixtures que não serviam a nova
  configuração de autenticação. Depois da correção, os grupos afetados passaram
  (31 testes aprovados, 1 ignorado por fixture privada de áudio ausente). Os três
  testes de build público/segurança passaram separadamente.
- `npm audit` durante a instalação da dependência do Supabase: 0 vulnerabilidades.
- O smoke test da Edge Function não criou conta nem gravou tentativa de cadastro.

Automação não equivale a revisão pedagógica, homologação com aprendizes ou
validação de recuperação de conta.

## Checkpoint e publicação

- Checkpoint remoto anterior à mudança: `checkpoint/learn-username-before-supabase-main-20261201`,
  commit `07e62b6fa48ddeef80ee19ab0fce60ee980c7143`.
- Implementação em `codex/learn-username-mainline`, baseada nesse mesmo `main`.
- PR/deploy de produção: pendentes. Depois do merge, confirmar o build Vercel,
  verificar `/api/learn/auth-config` sem exibir a chave, abrir a tela pública e
  conferir que Inglês/Russo seguem atrás do login. Não criar conta de teste real.
