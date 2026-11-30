# Plano de implementação — Utilitários 2T

## Fase 0 — Preparação (concluída)

- Inspecionar navegação, build, API, configuração e testes existentes.
- Registrar base, worktree e verificações iniciais em `scope.md`.
- Isolar o trabalho em `feature/2t-utilitarios-base`.

## Fase 1 — Arquitetura compartilhada (concluída nesta branch)

- Rotas locais, breadcrumbs, páginas-base e SCSS compartilhado.
- Flags independentes em build/frontend e FastAPI, todas desabilitadas por padrão.
- Endpoint de capacidades local, sem operações de ferramenta.
- Tipos TypeScript e modelos Pydantic futuros; testes de contrato e bloqueio.
- Documentação de arquitetura, escopo, segurança e release.

## Fase 2 — Motor do Desencurtador (implementado e integrado em `main`)

1. Definir política de esquemas, portas, limites e respostas.
2. Implementar cliente HTTP com redirecionamentos manuais e timeouts/budgets.
3. Fazer resolução DNS segura e conectar ao IP validado, revalidando cada salto.
4. Implementar bloqueio de SSRF/DNS rebinding, limite de saltos, corpo da requisição e concorrência local; rate limiting distribuído fica pendente de infraestrutura.
5. Integrar endpoint tipado local; reputação continua `false`.
6. Adicionar testes controlados para DNS/IP, redirects, loops, timeout, TLS/SNI, limites e guardas locais, sem destinos arbitrários.
7. Manter flags desativadas por padrão; Vercel retorna 404 sem as flags públicas independentes e confirmações operacionais.

Validação histórica da Fase 2 no GitHub Actions: suíte Python aprovada no Ubuntu (439 aprovados, 5 ignorados) e Windows (443 aprovados, 1 ignorado), além de typecheck, build e browser smoke tests. Naquela execução local, o sandbox bloqueou o socketpair e não houve handshake TLS real; a limitação foi superada nesta Fase 3 com servidor TLS controlado em loopback.

## Fase 3 — Interface do Desencurtador (implementada e integrada em `main`)

- Integrar página Lit ao endpoint local com estados por resposta, validação básica, cancelamento e limite do cliente.
- Apresentar somente destino final confirmado, status HTTP observado, avisos e saltos realmente registrados; sem navegação ou persistência de URLs.
- Manter loopback e flags locais; permitir apenas a preparação de um gate público explícito, desligado por padrão e sujeito a controles externos.
- Validar formulário, erros, responsividade, acessibilidade e fluxo completo com API FastAPI real e servidor TLS efêmero em loopback.
- Validação desta branch: typecheck e builds de prévia e produção aprovados; 89 testes Python focados aprovados; Playwright de prévia 12 aprovados e 1 ignorado, e gate de produção 2 aprovados e 2 testes locais ignorados. Layouts verificados em 320, 390, 768, 1024, 1366, 1440 e 1920 px, nos dois temas. TLS testado somente em loopback.

## Fase 4 — Upload e contratos de trabalhos do Removedor (não iniciada)

Selecionar armazenamento privado temporário, autorização, URLs assinadas, limites de arquivo e ciclo de vida. Implementar upload e estados sem ativar IA até revisar privacidade, custo e isolamento.

## Fase 5 — Worker de remoção de fundo (não iniciada)

Comparar modelos/candidatos, incluindo BiRefNet e alternativas, com conjunto de avaliação autorizado. Medir qualidade, bordas, cabelo/transparência, latência, GPU, memória e custo. Isolar processamento e validar limpeza/cancelamento.

## Fase 6 — Lançamento e acesso administrativo (publicado em 30/11/2026)

- A PR #266 foi integrada à `main` no commit `85a8f7e96dc39639f188f5dc381c67404060d1dd`. O checkpoint anterior à mudança é `checkpoint/shrink-admin-access-before-2026-11-30`, baseado em `da38441`.
- O deployment de produção `dpl_G9ou6zddk9AERUsGKseU5ZxmmwcU` ficou `READY` e recebeu o alias `matheus2t.com.br`. Capabilities confirmou HTTP 200 e `admin_login_enabled=true`; a flag administrativa está configurada somente em produção.
- O modo anônimo continua restrito aos seis encurtadores HTTPS/443, sem acessar o domínio final. A sessão da Mente, validada pelo Supabase Auth e `mind_is_admin` a cada consulta, pode seguir outros domínios públicos; redes privadas/locais/reservadas, DNS misto e portas fora de 80/443 permanecem bloqueados.
- CI: build/typecheck e suíte Python passaram em Ubuntu e Windows. No comparativo Playwright, base e candidata tiveram 118 falhas cada e nenhuma falha nova; as falhas preexistentes permanecem, portanto a suíte completa não está integralmente verde. Validação local: 124 testes Python focados e `git diff --check` passaram. Nenhuma URL externa real foi resolvida.
- Próximos passos: testar o login real na interface de produção sem compartilhar credenciais; usar um destino externo somente com autorização explícita; acompanhar WAF, cota e egress.
- A resolução ampla continua autenticada, nunca anônima. O WAF permanece regional; egress independente e cota global não foram comprovados.