# 2T Learn V21 — simplificação da página do idioma

**Data:** 11/12/2026  
**Branch:** `codex/learn-home-layout-v21-20261211`  
**Base:** `main` em `86093f6cd523c732580bda7f11be1c2a349c3ef5`  
**Estado:** implementado na branch; sem merge ou publicação.

## Escopo e decisões

Reduzir ruído na página inicial de Inglês e Russo sem mudar conteúdo, regras linguísticas, avaliação, armazenamento ou progresso.

- O título da área selecionada mostra somente **English** ou **Русский**. A seleção de idioma continua em português e preserva o nome local junto ao idioma escolhido.
- As oito modalidades existentes continuam como destinos principais; os cartões foram substituídos por linhas simples com descrição e foco visível.
- **Plano diário** virou um atalho discreto no cabeçalho da área e mantém o estado atual da meta quando configurada.
- As três métricas existentes permanecem em uma única faixa compacta.
- O bloco visual A1–B1 e o link de trilha saíram da primeira tela; a rota da trilha fica em **Mais ferramentas**.
- O atalho **Atividades-ponte** saiu da página inicial. A rota e os dados V11 permanecem inalterados e acessíveis por URL direta.
- A conta e a ação de sair permanecem no cabeçalho.

## Arquivos

- `frontend/src/learn/home.ts`: conteúdo e destinos da página do idioma.
- `frontend/src/learn/page.ts`: títulos únicos por idioma.
- `frontend/styles/_learn-workspace-v20.scss`: linhas sem cartões, métricas compactas e ajustes responsivos.
- Testes Learn de layout, navegação, idioma e segurança pública atualizados.
- Handoff atualizado em `docs/learn-handoff-codex.md`.

## Validação e limitações

**Validação automatizada:** pendente de CI nesta branch.  
**Prévia Vercel:** não confirmada ainda.  
**Publicação:** não publicada; a `main` e o deployment de produção não foram alterados por esta branch.

Os testes automatizados não substituem inspeção visual em dispositivos reais nem avaliação com alunos. A mudança é de navegação e apresentação; não valida conteúdo pedagógico. O caminho V11 continua disponível por acesso direto, embora não seja destacado no hub.

## Próximos passos

1. Aguardar build, suíte Learn, regressões públicas, teclado e acessibilidade na PR de prévia.
2. Abrir a prévia da branch em desktop e mobile, nos temas claro/escuro.
3. Revisar o resultado visual com o usuário; só depois decidir sobre merge/publicação.
