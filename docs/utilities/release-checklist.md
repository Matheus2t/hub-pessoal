# Checklist de liberação — Utilitários

## Estado verificado em 30/11/2026 — PR #266 integrada; produção `85a8f7e`

- [x] PR #266 integrada à `main` no commit `85a8f7e96dc39639f188f5dc381c67404060d1dd`; checkpoint prévio registrado na branch `checkpoint/shrink-admin-access-before-2026-11-30`.
- [x] Deployment `dpl_G9ou6zddk9AERUsGKseU5ZxmmwcU` (`READY`) com alias `matheus2t.com.br`.
- [x] Capabilities de produção HTTP 200: resolvedor e login administrativo habilitados; Removedor desabilitado.
- [x] `LINK_RESOLVER_ADMIN_ENABLED=true` configurada somente em produção; configuração da Mente já existia, sem ler os valores.
- [x] Modo anônimo limitado aos seis encurtadores HTTPS/443, sem visitar o host final.
- [x] WAF ativo no POST do resolvedor: 5 chamadas/60 s/IP, regional.
- [x] Proteções mantidas nos dois modos: bloqueio de IP privado/local/reservado, DNS misto e portas fora de 80/443; pinagem a IP validado e revalidação de cada salto.
- [x] Validação local: 124 testes Python focados, typecheck, build com flags de teste e `git diff --check` aprovados.
- [x] CI: build/typecheck e testes Python passaram em Ubuntu e Windows. Comparação Playwright: 118 falhas na base, 118 na candidata e zero novas; o gate comparativo passou, mas as falhas preexistentes permanecem.
- [x] Nenhuma URL externa real foi resolvida.

## Pendências da autenticação administrativa

- [x] Abrir PR, aguardar CI e integrar.
- [x] Configurar `LINK_RESOLVER_ADMIN_ENABLED=true` somente no ambiente de produção.
- [x] Confirmar deployment READY no domínio correto e `admin_login_enabled=true` nas capabilities.
- [x] Reaproveitar autorização server-side via Supabase Auth e `mind_is_admin`; não confiar no estado da UI.
- [x] Manter bloqueio de respostas DNS com endereços não públicos, revalidar cada redirect e conectar ao IP validado.
- [x] Confirmar que a regra WAF está ativa no projeto correto.
- [ ] Testar o login real da conta administrativa na UI de produção sem expor credenciais; resolução externa somente com URL de teste autorizada.
- [ ] Monitorar WAF, custos e efeito de NAT; contadores são regionais e o semáforo é por processo.
- [ ] Confirmar ou planejar política independente de egress e cota global; não foram comprovadas.
## Removedor de Fundo

- [ ] Política de upload, formato real, tamanho/dimensões e proteção contra arquivos maliciosos.
- [ ] Storage privado, URLs assinadas curtas, autorização dos trabalhos e limpeza automática comprovada.
- [ ] Worker isolado, limites GPU/CPU/memória/tempo, cancelamento e cotas de custo.
- [ ] Avaliação humana e técnica de qualidade antes de escolher modelo.
