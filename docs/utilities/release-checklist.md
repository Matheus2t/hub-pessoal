# Checklist de liberação — Utilitários

## Estado verificado em 30/11/2026 — produção `5a10d35`; `main` `da38441`

- [x] Modo público restrito publicado no deployment `dpl_DourCExWQJ6iBNnpeh9VtKK4VwdK` (`READY`, commit `5a10d35`) com alias `matheus2t.com.br`.
- [x] `main` em `da38441`; após o deployment, só `docs/market.md` mudou.
- [x] Página de produção acessível e API de capabilities respondendo HTTP 200 com o Desencurtador habilitado.
- [x] Regra WAF ativa e válida para `POST /api/utilities/links/resolve`: 5 requisições por 60 segundos por IP.
- [x] Allowlist de seis encurtadores HTTPS; a aplicação não visita o destino final e não afirma reputação.
- [x] Removedor de Fundo segue desabilitado em produção.
- [x] A branch `feature/shrink-admin-access` passou 124 testes Python focados, `npm run typecheck` e `npm run build`.
- [ ] Checks da PR ainda não foram executados. Playwright local não pôde iniciar: Edge ausente e download do Chromium bloqueado com HTTP 403.
- [ ] `LINK_RESOLVER_ADMIN_ENABLED` ainda não está configurada e a autenticação ampla não está publicada.
- [x] Nenhuma URL real foi resolvida; não foi fornecido alvo externo autorizado.

## Pendências da autenticação administrativa

- [ ] Abrir PR e aguardar CI do backend e frontend.
- [ ] Após integração, adicionar `LINK_RESOLVER_ADMIN_ENABLED=true` somente ao ambiente de produção.
- [ ] Confirmar deployment READY no domínio correto e `admin_login_enabled=true` via capabilities.
- [x] Reaproveitar autorização server-side via Supabase Auth e `mind_is_admin`; não confiar no estado da UI.
- [x] Manter bloqueio de todas as respostas DNS com endereços não públicos, revalidar cada redirect e conectar ao IP validado.
- [x] Confirmar que a regra WAF está ativa no projeto correto para o modo restrito atual.
- [ ] Monitorar o WAF, cotas/custos e efeito de NAT; contadores são regionais e o semáforo é por processo.
- [ ] Manter teste externo de resolução condicionado a um destino de teste autorizado.
- [ ] Confirmar deployment e rollback antes de declarar a etapa publicada.

## Removedor de Fundo

- [ ] Política de upload, formato real, tamanho/dimensões e proteção contra arquivos maliciosos.
- [ ] Storage privado, URLs assinadas curtas, autorização dos trabalhos e limpeza automática comprovada.
- [ ] Worker isolado, limites GPU/CPU/memória/tempo, cancelamento e cotas de custo.
- [ ] Avaliação humana e técnica de qualidade antes de escolher modelo.
