# Games — redesign e checkpoint

Atualizado em 2 de dezembro de 2026.

## Estado

- Implementação isolada na branch `codex/games-redesign-20261202`, commit atual `28798eaae9f3f0007a754e8dfb2e58e65c760b73`, reaplicada sobre `main` em `41de464cbcfaf9ee740f2daea8d0c0796b6468a5`.
- Antes da integração, o commit validado `d410a1eff9ec014e9f68976dec49f18068f5e326` foi preservado e enviado para `origin/checkpoint/games-before-publish-20261202`.
- Dez jogos continuam listados no catálogo. O filtro de categorias ganhou destaque e se reorganiza em telas estreitas; a frase introdutória do catálogo foi removida.
- Snake recebeu uma apresentação nova, cores, maçã e estrela de bônus com aumento temporário de velocidade, além de controles redesenhados.
- Sudoku mantém os níveis existentes e agora oferece Extremo.
- 2048 foi refeito como jogo de soltar peças por coluna, com combinações, próxima peça, pontuação e desfazer.
- Breakout agora tem fases, bônus por sequência e itens coletáveis.
- Pong conserva o modo solo com uma máquina menos perfeita e oferece convite para dois jogadores por link.
- Termo aceita escolher diretamente a posição da letra na linha atual.
- Digitação tem frases em português e inglês.
- Jogo da Velha mantém as dimensões das casas depois de uma jogada.
- Memória mostra prévia das cartas, pontuação, recorde e bônus de sequência.
- Reflexos foi mantido sem alterações.

## Arquivos desta etapa

- Catálogo, cabeçalhos e componentes dos jogos: `frontend/src/components/arcade-core.ts`, `arcade-action.ts`, `arcade-puzzles.ts`, `games-page.ts`, `games-2048.ts`, `games-memory.ts` e `games-termo.ts`.
- Rotas de convite de Pong: `frontend/src/catalog.ts` e `frontend/src/components/app-shell.ts`.
- Estilos: `frontend/styles/_arcade-refinement.scss` e `frontend/styles/_games-rework.scss`.
- Sinalização de Pong: `backend/app/call_pong.py`, `backend/app/call_signaling.py` e `backend/app/call_boundary.py`.
- Cobertura de navegador e servidor: `frontend/tests/games.spec.ts` e `backend/tests/test_games_pong.py`.

## Validação executada

- `npm.cmd run build` — concluído com sucesso.
- `npm.cmd run test:e2e -- frontend/tests/games.spec.ts --reporter=dot` — 29 testes aprovados.
- Checagem focada dos filtros responsivos — 12 testes aprovados.
- `pytest backend/tests/test_games_pong.py` — 7 testes aprovados; o ambiente mostra um aviso de depreciação do Starlette.
- Após reaplicar sobre a `main` atual, build aprovado, 29 testes de navegador aprovados e 117 testes combinados de Pong/Call aprovados (`test_games_pong.py`, `test_call_signaling.py`, `test_call_channel.py`, `test_call_voice.py`, `test_call_media.py`, `test_call_stage5.py` e `test_call_infrastructure.py`).
- A suíte de navegador verifica o catálogo e os dez caminhos de jogo, temas claro/escuro e larguras de 320, 390, 768, 1024, 1366 e 1920 px; também cobre interações de Snake, Termo, 2048, Memória, Digitação, Sudoku, Jogo da Velha e Pong.
- As telas compiladas foram conferidas no navegador em desktop e celular. O teste de Pong conecta duas páginas com um WebSocket simulado; os testes de servidor exercitam o relé real dentro do TestClient.
- `git diff --check` — sem erros de whitespace.

## Publicação e limitações conhecidas

- **Ainda não publicado.** Antes desta etapa, o Vercel apontava produção para `41de464cbcfaf9ee740f2daea8d0c0796b6468a5` no deploy `dpl_FdUc16aVFqfTCZ3YjGc6WdujtUUp` (`READY`).
- `main` desativa os deploys Git do Vercel (`vercel.json`); para este release, o deploy de produção precisa ser iniciado explicitamente pelo Vercel MCP após integrar o commit final.
- O modo de convite de Pong precisa do serviço de sinalização atualizado com o endpoint WebSocket `/games/pong/ws` e da origem pública presente na configuração permitida. O frontend e o servidor foram validados localmente, mas o link ainda não foi conferido entre dois navegadores na produção.
- As salas são temporárias, mantidas na memória do processo e expiram após duas horas. A solução pressupõe que os dois sockets da sala cheguem à mesma instância do serviço; se o serviço for escalado horizontalmente, será necessário compartilhar o estado das salas ou garantir afinidade.
- O workspace do Render precisa ser selecionado pelo usuário antes de listar ou alterar seus serviços; o deploy anterior do sinalizador ainda não está confirmado.

## Próximo passo

Depois da seleção do workspace Render, identificar o serviço e seu deploy atual, integrar o commit e publicar Vercel/Render; verificar o domínio público e uma partida de Pong entre dois navegadores.
