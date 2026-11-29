# Checklist de liberação — Utilitários

## Estado verificado em 29/11/2026 — `main` / `6d353`

- [x] PR #192 integrada; modo público restrito está publicado no alias atual `dpl_8Sat9FVnXh4qUXKffUz5bQCFCo8N` (`READY`, commit `806dff5`).
- [x] O commit atual de `main` (`6d353`) só alterou documentação de Mercado de Ações; a tentativa anterior de deploy em `33e232b` foi substituída pelo deploy READY em `806dff5`.
- [x] Página de produção acessível e API de capabilities respondendo HTTP 200 com o Desencurtador habilitado.
- [x] Regra WAF ativa e válida para `POST /api/utilities/links/resolve`: 5 requisições por 60 segundos por IP.
- [x] Allowlist de seis encurtadores HTTPS; a aplicação não visita o destino final e não afirma reputação.
- [x] Removedor de Fundo segue desabilitado em produção.
- [ ] Nenhuma resolução pública real foi executada nesta etapa; não foram fornecidos alvos autorizados para essa verificação.
- [ ] O modo genérico para URLs arbitrárias segue fechado até comprovar egress compatível, limites globais/financeiros e revisão operacional.

## Pendências para mudanças além do modo restrito publicado

- [ ] Concluir revisão independente de SSRF e confirmar política de egress compatível com a arquitetura escolhida.
- [x] Confirmar que a regra WAF está ativa no projeto correto para o modo restrito atual.
- [ ] Monitorar a regra, os limites do plano, o custo e o impacto de NAT; o WAF conta por região.
- [ ] Definir como o serviço falha fechado se os controles operacionais forem removidos ou ficarem indisponíveis.
- [ ] Confirmar orçamento de funções, tráfego de saída e rate limiting; não presumir custo zero.
- [ ] Definir privacidade, retenção, exclusão, limites, custos e suporte operacional.
- [ ] Testar produção no projeto e ambiente corretos; validar falhas e rollback.
- [ ] Confirmar CSP, CORS e configuração de domínio sem confiar em flags frontend como controle de segurança.
- [ ] Homologar apenas URLs externas de teste especificamente autorizadas; nenhum alvo foi fornecido nesta preparação.
- [ ] Obter aprovação explícita antes de ampliar o modo atual para URLs arbitrárias ou liberar outra ferramenta.

## Removedor de Fundo

- [ ] Política de upload, formato real, tamanho/dimensões e proteção contra arquivos maliciosos.
- [ ] Storage privado, URLs assinadas curtas, autorização dos trabalhos e limpeza automática comprovada.
- [ ] Worker isolado, limites GPU/CPU/memória/tempo, cancelamento e cotas de custo.
- [ ] Avaliação humana e técnica de qualidade antes de escolher modelo.
