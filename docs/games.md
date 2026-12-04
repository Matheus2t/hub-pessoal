# Games — redesign e checkpoint

Atualizado em 4 de dezembro de 2026.

## Estado publicado

- PR [#304](https://github.com/Matheus2t/hub-pessoal/pull/304) foi integrada à `main` por squash no commit `f7bc84e4e59e174e0500ad46df7e2c83801fa10c`, sobre a produção anterior `b3c766055277c169c137d78b0371d44a63a8cf47`.
- O ponto de retorno anterior ao trabalho está preservado em `origin/checkpoint/games-before-publish-20261202`, commit `d410a1eff9ec014e9f68976dec49f18068f5e326`.
- Dez jogos continuam no catálogo. O filtro de categorias ganhou destaque e se reorganiza em telas estreitas; a frase introdutória do catálogo foi removida.
- Snake recebeu apresentação nova, cores, maçã e estrela de bônus com aumento temporário de velocidade, além de controles redesenhados.
- Sudoku mantém os níveis existentes e agora oferece Extremo.
- 2048 foi refeito como jogo de soltar peças por coluna, com combinações, próxima peça, pontuação e desfazer.
- Breakout agora tem fases, bônus por sequência e itens coletáveis.
- Pong conserva o modo solo com uma máquina menos perfeita e oferece convite para dois jogadores por link.
- Termo aceita escolher diretamente a posição da letra na linha atual.
- Digitação tem frases em português e inglês.
- Jogo da Velha mantém as dimensões das casas depois de uma jogada.
- Memória mostra prévia das cartas, pontuação, recorde e bônus de sequência.
- Reflexos foi mantido sem alterações.

## Arquivos da implementação

- Catálogo, cabeçalhos e componentes dos jogos: `frontend/src/components/arcade-core.ts`, `arcade-action.ts`, `arcade-puzzles.ts`, `games-page.ts`, `games-2048.ts`, `games-memory.ts` e `games-termo.ts`.
- Rotas de convite de Pong: `frontend/src/catalog.ts` e `frontend/src/components/app-shell.ts`.
- Estilos: `frontend/styles/_arcade-refinement.scss` e `frontend/styles/_games-rework.scss`.
- Sinalização de Pong: `backend/app/call_pong.py`, `backend/app/call_signaling.py` e `backend/app/call_boundary.py`.
- Cobertura de navegador e servidor: `frontend/tests/games.spec.ts` e `backend/tests/test_games_pong.py`.

## Validação

- `npm.cmd run build` — concluído com sucesso.
- Suíte de Games no Playwright — 29 testes aprovados; checagem focada dos filtros responsivos — 12 testes aprovados.
- Suíte de backend Pong/Call — 117 testes aprovados.
- `git diff --check` — sem erros de whitespace.
- Em produção, duas abas reais abriram o convite de Pong: o anfitrião criou a sala, o convidado entrou, ambos ficaram prontos, iniciaram a partida e receberam o placar final 6–7.

## Publicação confirmada

- Antes do release, `matheus2t.com.br` servia o deploy Vercel `dpl_EmmVx1npminRoEEtzWdrTcc6qA6i`, commit `b3c766055277c169c137d78b0371d44a63a8cf47`, estado `READY`.
- O deploy de produção Vercel `dpl_BEU9vZTuVNUYCZLaZCw6fviMVqDe`, commit `f7bc84e4e59e174e0500ad46df7e2c83801fa10c`, ficou `READY` e recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`.
- A configuração pública do frontend confirmou o endpoint `wss://twot-call.onrender.com/call/ws`; o convite de Pong conectou ao caminho `/games/pong/ws` durante a partida real.
- O serviço Render `2t-call` passou do deploy anterior `dep-dbmkioui0phs73c4qgfg` (commit `6adce043203baea0db376a2701df2337933b287d`) para `dep-dc9ec63m8hqs7394mlk0`, commit `f7bc84e4e59e174e0500ad46df7e2c83801fa10c`, estado `live`.
- O serviço permanece com uma instância e auto deploy desligado. A branch configurada `codex/2t-call-stage-0` foi avançada por fast-forward até o commit publicado para viabilizar o deploy manual; não foi necessário alterar a configuração do serviço.

## Retorno e próximos passos

- O checkpoint de código anterior é `checkpoint/games-before-publish-20261202` (`d410a1e`). Os deploys anteriores para referência de rollback são Vercel `dpl_EmmVx1npminRoEEtzWdrTcc6qA6i` e Render `dep-dbmkioui0phs73c4qgfg`.
- O Pong guarda salas temporárias na memória do processo e expira as salas após duas horas. A configuração atual de uma instância atende a esse desenho; escalar horizontalmente exige compartilhar o estado ou garantir afinidade entre conexões.
- O Render segue com auto deploy desligado. Próximas publicações do backend precisam atualizar a branch `codex/2t-call-stage-0` e iniciar um deploy manual; avaliar migrar essa configuração para acompanhar `main` quando o processo de releases do serviço for revisado.