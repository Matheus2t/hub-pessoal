# Contexto e continuidade do projeto 2T

**Revisado em:** 28/11/2026  
**Repositório consultado:** `Matheus2t/hub-pessoal`, branch `main`.  
**Propósito:** permitir que uma nova conversa continue o trabalho sem depender do histórico de chats nem confundir uma proposta antiga com o estado atual.

## Como começar uma tarefa

1. Leia este arquivo e [`AGENTS.md`](../AGENTS.md).
2. Leia o README e os documentos da área afetada indicados abaixo.
3. Confira o código e os commits recentes na branch de trabalho. Para tarefas que dependem de produção, confira também o deploy e o comportamento publicado.
4. Trabalhe em branch e mantenha a alteração dentro do escopo pedido.
5. Ao terminar, registre decisões, evidências e pendências no documento da área. Use o [modelo de handoff](templates/HANDOFF.md) ao encerrar uma etapa que continuará em outro chat.

## Publicação e checkpoint

**Preferência persistente do usuário, confirmada em 29/11/2026:** quando solicitar uma implementação no projeto 2T, o usuário autoriza que ela seja validada, incorporada à `main` e publicada sem pedir uma autorização separada para publicar cada etapa. Antes de cada publicação, preserve um checkpoint do estado anterior em uma branch `checkpoint/*` e registre na documentação o commit de base e o deploy de produção anterior. Depois, confirme o estado real do novo deploy. Se o usuário pedir apenas análise/revisão ou disser para não publicar, siga essa instrução específica.

## Regras para registrar status

Use estas palavras com o significado indicado:

- **Proposto:** existe uma ideia ou pedido, sem implementação confirmada.
- **Em andamento:** a implementação começou e ainda não foi concluída.
- **Implementado:** o código está presente na branch indicada.
- **Validado:** foram executadas verificações nomeadas, com resultado registrado.
- **Publicado:** o comportamento foi observado no ambiente público após o deploy identificado.
- **Não confirmado:** falta evidência atual para afirmar qualquer um dos estados acima.

Sempre indique branch/commit e data ao registrar resultados que possam mudar. Não deduza publicação por um PR aprovado ou build verde. Datas de auditorias, planos e documentos descrevem o momento daquela verificação; não são garantia do estado atual. A conversa pode ajudar a localizar uma decisão, mas a decisão só é atual se for confirmada neste repositório ou pelo usuário.

## Mapa da documentação existente

Os documentos abaixo já guardam especificações, decisões e evidências por área. Leia os documentos relacionados ao pedido em vez de recriar seu conteúdo em um resumo geral.

| Área | Comece por | Consulte também |
|---|---|---|
| Produto e arquitetura | [README.md](../README.md) | Stack, rotas, comandos e regras gerais do produto. |
| Calculadoras | [finance.md](finance.md) | [CDI × dólar](calculadora-cdi-dolar.md), [IPCA e inflação](calculadora-ipca-inflacao.md), [calculadoras avançadas](calculadoras-avancadas.md). |
| Renda Fixa | [fixed-income.md](fixed-income.md) | Verifique o código e a data das regras financeiras documentadas antes de alterar cálculos. |
| Mercado de Ações | [market.md](market.md) | [pipeline financeiro](financial-pipeline.md), documentos `stocks-v3-*` e inventários relacionados no diretório `docs/`. |
| Learn | [learn-handoff-codex.md](learn-handoff-codex.md) | O README e `docs/learn-*.md` registram currículo, avaliações, auditorias e versões. Confirme no código e no manifesto qual versão está ativa. |
| Call | [documentos Call](#call) | Planos e documentos por etapa abaixo; confirme a implementação nas rotas/componentes atuais. |
| Mente, arquivos e backup | [documentos Mente](#mente) | Especificações atuais em `docs/mind/`; limites e evidências de backup em [mind-production-backup.md](mind-production-backup.md). |
| UX global | [ux-ui-global-audit.md](ux-ui-global-audit.md) | Auditorias são fotografias datadas. Reproduza o problema no estado atual antes de agir. |
| Outras áreas | [árvore `docs/`](.) | Use busca por nome/termo e confira o código; se não houver documento de área, crie ou atualize um handoff curto somente quando isso facilitar a próxima manutenção. |

### Call

Há documentos de planejamento e etapas em `docs/2t-call-*.md`, além de [`docs/2t-call-v4.md`](2t-call-v4.md). Consulte os documentos pertinentes juntos com a implementação atual. Nomes de etapa não provam qual versão está publicada; confirme a branch e o deploy antes de afirmar isso.

### Mente

A documentação específica está organizada em `docs/mind/`. Para backups, leia também [`docs/mind-production-backup.md`](mind-production-backup.md), que registra escopo, limites e validação do procedimento.

## Contexto estável do produto

- Nome e domínio: **2T**, [matheus2t.com.br](https://matheus2t.com.br).
- Frontend: Lit, TypeScript, SCSS e esbuild. Backend: Python, FastAPI e Pydantic. Persistência existente: MySQL, SQLAlchemy e Alembic.
- Navegação e composição seguem as convenções do código existente; consulte o README antes de mexer em rotas ou build.
- Preferência visual do usuário: minimalista, profissional e monocromática, com leitura rápida e linguagem intuitiva.
- O usuário costuma pedir implementação direta dentro do escopo. Faça escolhas rotineiras com base no pedido e nas decisões já registradas; pergunte apenas quando uma decisão necessária não puder ser inferida.
- Propostas antigas e documentos de planejamento podem estar obsoletos. Preserve funcionalidades e decisões confirmadas, mas priorize o pedido atual do usuário quando houver conflito.

## Encerramento e transferência entre conversas

Antes de encerrar:

1. Atualize o documento da área, sem copiar a conversa inteira.
2. Resuma o objetivo, a branch/commit, o que foi alterado, as verificações realmente executadas, publicação (se verificada) e os próximos passos.
3. Marque explicitamente o que ficou **não confirmado**.
4. Não registre segredo ou credencial. Se algum material compartilhado expôs credenciais, trate isso como incidente separado: revogue/reemita as credenciais afetadas antes de apagar a única cópia do histórico.
