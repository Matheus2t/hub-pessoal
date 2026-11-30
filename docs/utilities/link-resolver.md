# Motor local do Desencurtador

## Contrato

`POST /api/utilities/links/resolve`

```json
{"url":"https://example.org/short"}
```

A resposta contém `status`, URL original, última URL alcançada, status HTTP final, saltos observados e avisos. Estados: `resolved`, `invalid_url`, `blocked_url`, `timeout`, `redirect_loop`, `redirect_limit`, `tls_error`, `unresolved` e `service_unavailable`. HTTP 4xx/5xx são respostas finais válidas (`resolved`) e o código real aparece em `final_status_code`. `security.reputation_checked` permanece sempre `false`; não é uma avaliação de segurança do destino.

## Política e execução

- HTTP/HTTPS, portas 80/443, URL até 2048 caracteres; body JSON até 4 KiB.
- Valida DNS A/AAAA completo e rejeita a consulta se qualquer resultado não for público. Cada redirect é validado novamente.
- O transporte conecta a um IP validado, mas mantém o hostname original para Host, SNI e verificação TLS. Não usa proxy, não encaminha credenciais/cookies e não segue redirects automaticamente.
- HEAD primeiro; GET com `Range: bytes=0-0` somente para HEAD 405/501. Resposta não é lida. No máximo 8 redirects, 12 s total, 3 s para connect e leitura, 4 chamadas concorrentes por processo.
- URLs não são persistidas nem incluídas em logs. Falhas internas retornam `service_unavailable`; loga-se somente o tipo de exceção.

## Interface local (Fase 3)

- `utility-link-unshortener` consulta as capacidades antes de habilitar a análise e envia a URL informada para `POST /api/utilities/links/resolve`.
- A interface valida formato, esquema, credenciais embutidas e tamanho para orientar o usuário; a política de segurança autoritativa continua no backend.
- Só o estado `resolved` mostra e permite copiar o destino final. Destinos parciais não viram links nem são tratados como confirmação. HTTP 4xx/5xx são apresentados como códigos realmente observados.
- A tela permite cancelar, limita a espera no cliente, impede que uma resposta antiga substitua uma nova e não salva o endereço. O navegador não abre o destino nem faz requisição a ele.
- Exibe o percurso observado, avisos, protocolo e status HTTP. URLs são texto simples renderizado pelo Lit.

## Ativação local e modos públicos

Por padrão, todas as flags são `false`. Localmente, a API exige as flags base e origem loopback. No Vercel, o modo anônimo restrito usa `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED` e `LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED`: aceita somente HTTPS/443 nos seis encurtadores aprovados e não acessa o domínio final.

O modo amplo usa `LINK_RESOLVER_ADMIN_ENABLED`, as flags base e a confirmação do rate limit. Cada requisição com `Authorization: Bearer` é verificada no servidor pelo Supabase Auth e pela função `mind_is_admin`; a interface usa a mesma sessão administrativa da Mente. Só uma sessão administrativa válida permite seguir URLs HTTP/HTTPS de domínios públicos. O modo não usa `LINK_RESOLVER_PUBLIC_ENABLED` nem transforma o resolvedor genérico em acesso anônimo. Portas fora de 80/443, IPs privados/locais/reservados e respostas DNS que incluam qualquer IP não público continuam bloqueados.

A UI requer `LINK_RESOLVER_PUBLIC_UI_ENABLED=true` no build e consulta as capabilities reais da API, incluindo `admin_login_enabled`. O Removedor de Fundo continua sem endpoint público. A rota é omitida do OpenAPI.

O gate administrativo também requer `MIND_SUPABASE_URL` e `MIND_SUPABASE_PUBLISHABLE_KEY` válidos. O backend não guarda tokens, não os registra e valida a conta administrativa em cada consulta. As flags de confirmação são uma trava operacional, não detecção automática de WAF ou rede. O WAF do Vercel pode devolver HTTP 429 antes da função; o limite local de quatro consultas simultâneas também responde 429 e `Retry-After`, mas não é distribuído.

Não há persistência, histórico, consulta de reputação, autenticação de salas ou integração com banco.

## Produção antes da nova etapa — verificada em 30/11/2026

O deployment de produção `dpl_DourCExWQJ6iBNnpeh9VtKK4VwdK` (`READY`, commit `5a10d35`) recebeu os aliases `matheus2t.com.br` e `matheus2t.vercel.app`. `GET /api/utilities/capabilities` respondeu HTTP 200 com `utilities_enabled=true`, `link_resolver_enabled=true` e `background_remover_enabled=false`. O `main` consultado está em `da38441`; desde o deployment, só `docs/market.md` mudou. A produção permanece no modo restrito: seis encurtadores HTTPS, sem visita ao host final. O WAF ativo limita o POST a 5 requisições por 60 segundos por IP.

As flags de produção confirmadas são `UTILITIES_ENABLED`, `LINK_RESOLVER_ENABLED`, `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED`, `LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED`, `LINK_RESOLVER_PUBLIC_UI_ENABLED` e `MIND_CLOUD_ENABLED`. As variáveis de URL e chave publicável da Mente existem em produção; seus valores não foram lidos nem copiados. `LINK_RESOLVER_ADMIN_ENABLED` ainda não existia e a nova autenticação **não estava publicada** quando esta branch foi iniciada.

Na branch `feature/shrink-admin-access`, implementei autenticação administrativa no backend e na interface. Validações já executadas nesta branch: 124 testes Python focados, `npm run typecheck` e `npm run build`, todos aprovados. O Playwright não iniciou porque o Edge configurado não está instalado; o Chromium não pôde ser baixado (CDN respondeu 403). Nenhum destino externo real foi consultado. A publicação ainda não foi confirmada.

## Evidência e limitações

Os testes em `backend/tests/test_link_*.py` cobrem política de URL/IP/DNS, backend HTTPCore controlado, redirects, respostas HTTP, loops/limites, timeout/TLS, integração ASGI e bloqueios. Um servidor TLS efêmero em loopback percorre a rota FastAPI, o resolvedor e o transporte com IP fixado: certificado confiado explicitamente valida sucesso; hostname incompatível e cadeia não confiável retornam `tls_error`. O backend do teste redireciona o socket validado para loopback, sem tráfego externo.

O Playwright cobre respostas controladas da API e, em teste separado, inicia a API real local para validar o caminho navegador→FastAPI→handshake TLS em loopback. Isso não é homologação contra destinos públicos. O limite de concorrência é por processo; o WAF é regional e não impõe cota global. A autenticação prova a conta administrativa, não a reputação do endereço. A ferramenta não prova que um link seja benigno ou livre de phishing.
