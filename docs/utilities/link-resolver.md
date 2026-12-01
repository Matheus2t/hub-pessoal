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

## Produção atual — verificada em 01/12/2026

PR #266 habilitou a sessão administrativa da Mente e PR #270 (0fb50ffa8069e6153fb48813c83c4ee919ede266) adicionou o GET limitado para Shrtslug. A branch `main` consultada está em `8c286134a00f3d9eb4372b56a3a53fb3521f6339`. O deployment de produção é `dpl_78izzKSRbQxd5W17ukqdRA2rUV2z` (READY), construído desse commit, com alias `matheus2t.com.br`. `GET /api/utilities/capabilities` respondeu HTTP 200 com resolvedor e login administrativo habilitados e Removedor desabilitado. A flag administrativa está configurada somente em produção.

Sem login, seguem aceitos apenas os seis encurtadores HTTPS/443 aprovados; Shrtslug não foi adicionado à allowlist anônima. A conta administradora da Mente pode analisar outros domínios públicos, sempre com validação Supabase Auth + mind_is_admin. Redes privadas, locais ou reservadas, DNS misto e portas fora de 80/443 continuam bloqueados.

## Compatibilidade Shrtslug — publicada em 30/11/2026

Para URL HTTPS/443 com caminho ou query nos hosts exatos shrtslug.biz e www.shrtslug.biz, se HEAD retornar 2xx sem Location, o transporte tenta GET com Range: bytes=0-0. Só os cabeçalhos são observados: corpo não lido, redirects não seguidos automaticamente, e cada destino continua sujeito à validação e pinagem DNS/IP. A raiz do domínio e outros hosts não recebem esse GET adicional. A mudança não altera os modos de login, limites ou allowlist pública anônima.

Validações: CI Python passou em Ubuntu e Windows; typecheck/build e validações de frontend passaram. A comparação Playwright registrou 118 falhas na base e 118 na candidata, sem falhas novas; as falhas preexistentes não são declaradas aprovadas. O ambiente local não tinha pytest; um smoke controlado confirmou HEAD 200 → GET 302 com Range limitado, sem ler o corpo, além de compileall e git diff --check aprovados.

Limite ainda não confirmado: o endereço Shrtslug relatado não foi reproduzido pela aplicação. Se o serviço usar JavaScript, meta refresh, CAPTCHA ou interação, essa mudança não executa nem contorna esses mecanismos. Próximo passo: testar o link diretamente na conta administradora, sem compartilhar URL ou credenciais; se continuar sem redirecionamento, registrar apenas o status/mensagem.

## Página intermediária do Shrtslug — em implementação em 01/12/2026

Na branch `codex/shrink-interstitial-status-2026-12-01`, uma resposta sem redirect HTTP dos hosts exatos `shrtslug.biz` e `www.shrtslug.biz` passa a retornar `unresolved` sem `final_url`. A interface não mostra nem copia o próprio link como destino e informa que encontrou uma etapa intermediária. A requisição HTTP continua limitada a cabeçalhos; JavaScript, conteúdo da página, CAPTCHA e etapas de anúncio não são executados ou ignorados. A lista anônima não foi ampliada e os bloqueios de DNS/IP/porta, body de 4 KiB, timeouts e concorrência permanecem iguais.

A documentação oficial do ShrtFly descreve uma etapa de anúncio monetizada e etapas verificadas no servidor, e documenta sua Developer API para criar links, sem documentar uma API pública de expansão ([etapas de links](https://help.shrtfly.com/hc/articles/23/how-to-bypass-shrtfly-links), [API](https://help.shrtfly.com/hc/articles/46/shrtfly-tools-api-full-page-script-telegram-bot-chrome-extension-and-wordpress-plugin)). A 2T continua seguindo redirects HTTP normais quando fornecidos pelo encurtador.

**Estado desta branch:** implementação preparada; pytest local e build frontend não executaram porque `pytest` e `tsc`/dependências npm não estão instalados neste ambiente. A publicação está pendente; produção continua no deployment `dpl_78izzKSRbQxd5W17ukqdRA2rUV2z`. **Próximos passos:** obter os checks da CI, integrar a branch, confirmar o novo deployment e atualizar este registro com evidência de produção. O link completo não foi fornecido, então o caso específico permanece sem reprodução.

## Evidência e limitações

Os testes em `backend/tests/test_link_*.py` cobrem política de URL/IP/DNS, backend HTTPCore controlado, redirects, respostas HTTP, loops/limites, timeout/TLS, integração ASGI e bloqueios. Um servidor TLS efêmero em loopback percorre a rota FastAPI, o resolvedor e o transporte com IP fixado: certificado confiado explicitamente valida sucesso; hostname incompatível e cadeia não confiável retornam `tls_error`. O backend do teste redireciona o socket validado para loopback, sem tráfego externo.

O Playwright cobre respostas controladas da API e, em teste separado, inicia a API real local para validar o caminho navegador→FastAPI→handshake TLS em loopback. Isso não é homologação contra destinos públicos. O limite de concorrência é por processo; o WAF é regional e não impõe cota global. A autenticação prova a conta administrativa, não a reputação do endereço. A ferramenta não prova que um link seja benigno ou livre de phishing.
