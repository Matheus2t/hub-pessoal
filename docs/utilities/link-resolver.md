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
- HEAD primeiro; GET com `Range: bytes=0-0` para HEAD 405/501. Em URLs HTTPS/443 com caminho no host exato `shrtslug.biz` ou `www.shrtslug.biz`, também tenta GET se HEAD retornar 2xx sem redirecionamento, para lidar com respostas diferentes por método. A resposta não é lida, o GET não segue redirects automaticamente e a validação/pinagem DNS e IP continua igual. Essa compatibilidade não executa JavaScript nem resolve CAPTCHA, contagem regressiva ou redirects por script/meta refresh. No máximo 8 redirects, 12 s total, 3 s para connect e leitura, 4 chamadas concorrentes por processo.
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

## Produção atual — verificada em 30/11/2026

PR #266 foi integrada no commit `85a8f7e96dc39639f188f5dc381c67404060d1dd`. O deployment `dpl_G9ou6zddk9AERUsGKseU5ZxmmwcU` está `READY` e recebeu o alias `matheus2t.com.br`. `GET /api/utilities/capabilities` respondeu HTTP 200 com o resolvedor e o login administrativo habilitados e o Removedor desabilitado. `LINK_RESOLVER_ADMIN_ENABLED=true` está configurada somente em produção.

Sem login, a consulta limita-se aos seis encurtadores HTTPS/443 aprovados e não visita o host final. A sessão da conta administradora da Mente permite seguir outros domínios públicos, com validação Supabase Auth + `mind_is_admin` em cada requisição. Redes privadas/locais/reservadas, DNS misto e portas fora de 80/443 continuam bloqueados. Nenhuma URL externa real foi resolvida nesta etapa.

CI build/typecheck e testes Python passaram em Ubuntu e Windows. O comparativo Playwright registrou 118 falhas em cada revisão (base e candidata), sem falhas novas; o gate passou, mas não declara verdes as falhas compartilhadas. Testes locais: 124 Python focados; typecheck, build e `git diff --check` aprovados. Login real em produção e resolução com destino externo autorizado permanecem pendentes.

## Compatibilidade Shrtslug — candidata em validação (30/11/2026)

Foi relatado que uma análise do Shrtslug indicou ausência de redirecionamento HTTP; o URL específico não está disponível para reprodução. A branch `codex/shrink-head-get-fallback-2026-11-30` adiciona uma nova tentativa GET limitada ao host exato do Shrtslug, somente em HTTPS/443, somente para caminhos com slug e quando HEAD retorna 2xx sem `Location`. A resposta não é consumida; não há seguimento automático nem mudança nas regras de rede. O modo anônimo continua bloqueando Shrtslug fora da allowlist.

Validação local executada: `python -m compileall -q app/utilities/link_transport.py` e smoke controlado da camada de transporte passaram; o cenário confirmou HEAD 200 seguido por GET 302 com `Range: bytes=0-0`, sem ler o corpo, e confirmou que a URL raiz continua sem GET extra. `git diff --check` passou. A suíte pytest focada não rodou porque `pytest` não está instalado no ambiente; CI ainda pendente. Nenhum domínio externo foi consultado pela aplicação. Esta candidata ainda não foi publicada. Se o serviço depender de JavaScript, meta refresh, CAPTCHA ou interação, esta compatibilidade não o contorna.
## Evidência e limitações

Os testes em `backend/tests/test_link_*.py` cobrem política de URL/IP/DNS, backend HTTPCore controlado, redirects, respostas HTTP, loops/limites, timeout/TLS, integração ASGI e bloqueios. Um servidor TLS efêmero em loopback percorre a rota FastAPI, o resolvedor e o transporte com IP fixado: certificado confiado explicitamente valida sucesso; hostname incompatível e cadeia não confiável retornam `tls_error`. O backend do teste redireciona o socket validado para loopback, sem tráfego externo.

O Playwright cobre respostas controladas da API e, em teste separado, inicia a API real local para validar o caminho navegador→FastAPI→handshake TLS em loopback. Isso não é homologação contra destinos públicos. O limite de concorrência é por processo; o WAF é regional e não impõe cota global. A autenticação prova a conta administrativa, não a reputação do endereço. A ferramenta não prova que um link seja benigno ou livre de phishing.
