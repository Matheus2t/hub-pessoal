# Games — redesign e checkpoint

Atualizado em 2 de dezembro de 2026.

## Estado

- Implementação isolada na branch `codex/games-redesign-20261202`, baseada em `fde72b497872470cd77f615e9a02593bd341ebf8` (`main`).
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
- A suíte de navegador verifica o catálogo e os dez caminhos de jogo, temas claro/escuro e larguras de 320, 390, 768, 1024, 1366 e 1920 px; também cobre interações de Snake, Termo, 2048, Memória, Digitação, Sudoku, Jogo da Velha e Pong.
- As telas compiladas foram conferidas no navegador em desktop e celular. O teste de Pong conecta duas páginas com um WebSocket simulado; os testes de servidor exercitam o relé real dentro do TestClient.
- `git diff --check` — sem erros de whitespace.

## Publicação e limitações conhecidas

- **Não publicado.** A verificação de produção não foi executada nesta etapa.
- O modo de convite de Pong precisa do serviço de sinalização atualizado com o endpoint WebSocket `/games/pong/ws` e da origem pública presente na configuração permitida. O frontend e o servidor foram validados localmente, mas o link ainda não foi conferido entre dois navegadores na produção.
- As salas são temporárias, mantidas na memória do processo e expiram após duas horas. A solução pressupõe que os dois sockets da sala cheguem à mesma instância do serviço; se o serviço for escalado horizontalmente, será necessário compartilhar o estado das salas ou garantir afinidade.
- A branch fornece o checkpoint reversível; nenhum deploy ou publicação foi iniciado.

## Próximo passo

Revisar a experiência e os ajustes visuais. Quando a publicação for solicitada, atualizar o serviço de sinalização e verificar uma partida real de Pong entre dois clientes, além do deploy do site.
