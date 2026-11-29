# Instruções para agentes — Site Matheus / 2T

Antes de alterar o projeto:

1. Leia [docs/CONTEXTO-PROJETO.md](docs/CONTEXTO-PROJETO.md).
2. Consulte a documentação da área afetada e o código correspondente. A lista inicial está no contexto do projeto.
3. Confira a branch, os commits recentes e o estado atual dos arquivos. Não trate uma conversa, memória ou plano antigo como prova de que algo continua implementado ou pendente.
4. Delimite as mudanças ao pedido e preserve comportamentos existentes fora desse escopo.

## Fonte da verdade

- O código na branch trabalhada descreve o que está implementado nessa branch.
- Testes e evidências registram o que foi validado; um build bem-sucedido não prova funcionamento em produção.
- O endereço de produção e o deploy mais recente só confirmam publicação quando forem verificados diretamente.
- Planos, auditorias e handoffs descrevem o estado e a intenção na data indicada. Não os atualize retroativamente para parecerem atuais.
- Se fontes divergirem ou não houver evidência suficiente, registre **não confirmado** e investigue antes de decidir.

## Ao concluir uma tarefa

- Atualize o documento da área somente com decisões ou resultados confirmados que ajudem a próxima sessão.
- Registre o que mudou, arquivos relevantes, validações executadas e resultado de publicação quando aplicável. Separe claramente realizado, validado e publicado.
- Transfira pendências ainda abertas para o documento da área; evite criar listas paralelas para o mesmo trabalho.
- Não copie credenciais, tokens, dados pessoais desnecessários ou conteúdo sensível de conversas para o repositório.
- Para mudanças do projeto 2T, aplique a preferência persistente registrada em `docs/CONTEXTO-PROJETO.md`: implemente, valide e publique após criar checkpoint do estado anterior, salvo se o usuário pedir apenas análise/revisão ou disser para não publicar. Sempre confirme o resultado real do deploy.

## Restrições de tecnologia e produto

- Frontend: Lit, TypeScript, SCSS e esbuild.
- Backend: Python, FastAPI e Pydantic; a persistência existente usa MySQL, SQLAlchemy e Alembic.
- Não introduza React, Vite, Tailwind ou Django.
- Preserve a identidade 2T: minimalista, profissional e monocromática, salvo instrução específica do usuário.
- Evite refatorações fora do escopo e não substitua decisões documentadas sem evidência ou nova orientação do usuário.
