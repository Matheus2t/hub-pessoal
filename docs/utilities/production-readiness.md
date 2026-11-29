# Desencurtador — preparação para produção

## Estado atual verificado em 29/11/2026

- **Branch e código:** a branch padrão está no commit `6d35371139bc3ceca474f545a556080bdb355179` (29/11/2026); esse commit altera somente `docs/market.md`. O código publicado do Desencurtador permanece igual ao integrado pela PR #192 (`005d91f`, 19/11/2026).
- **Checkpoint antes desta atualização documental:** `checkpoint/shrink-docs-before-2026-11-29-6d353` preserva `6d35371139bc3ceca474f545a556080bdb355179`. O alias atual aponta para `dpl_8Sat9FVnXh4qUXKffUz5bQCFCo8N` (`READY`, commit `806dff5`); o commit `6d353` só atualizou documentação de Mercado de Ações e não gerou novo deployment. A tentativa anterior de deploy em `33e232b` terminou em `ERROR`, mas foi substituída pelo deployment READY de `806dff5`. Esta etapa altera somente documentação; nenhum código ou flag foi alterado.
- **Produção:** o alias `matheus2t.com.br` aponta para `dpl_8Sat9FVnXh4qUXKffUz5bQCFCo8N` (`READY`, commit `806dff5`). A tentativa anterior em `33e232b` ficou `ERROR` e foi substituída pelo deployment atual. O commit atual de `main` (`6d353`) mudou somente documentação de Mercado de Ações. A página [Desencurtador](https://matheus2t.com.br/#/utilitarios/desencurtador) está acessível no alias READY.
- **API de capacidades:** após o deployment atual, `GET /api/utilities/capabilities` no domínio de produção respondeu HTTP 200 com `utilities_enabled=true`, `link_resolver_enabled=true` e `background_remover_enabled=false`. A interface mostra que aceita somente links HTTPS de `bit.ly`, `tinyurl.com`, `is.gd`, `v.gd`, `t.co` e `rb.gy`.
- **Proteção operacional:** o firewall ativo tem regra válida de `deny` para `POST /api/utilities/links/resolve`, limitada a 5 requisições por 60 segundos por IP. Isso não é uma cota global entre regiões.
- **Modo efetivo:** a allowlist de aplicação limita conexões aos encurtadores aprovados. O destino final não é consultado; é apenas apresentado como informado pelo encurtador, sem status HTTP final nem verificação de segurança/reputação. O modo público genérico para URLs arbitrárias continua fechado.
- **Limites mantidos:** no modo público restrito, até 4 redirecionamentos e 8 segundos; body JSON de 4 KiB com deadline de leitura de 3 segundos; connect/read de no máximo 3 segundos; até 4 consultas simultâneas por processo. As flags de origem permanecem desligadas por padrão.
- **Flags de produção:** a listagem sem valores confirmou as chaves `UTILITIES_ENABLED`, `LINK_RESOLVER_ENABLED`, `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED`, `LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED` e `LINK_RESOLVER_PUBLIC_UI_ENABLED` em produção. Valores secretos ou completos não foram copiados. A resposta de capabilities comprova o estado efetivo do runtime.
- **Verificações nesta etapa:** página pública e resposta de capabilities observadas; deployment, domínio, nomes das flags e regra WAF consultados; código e PR #192 conferidos. No merge da PR #192, os checks `production-health` e `frontend` passaram e o status Vercel foi `success`. Nesta etapa não executei testes de código nem enviei uma URL para resolução real.

> Os registros de 18/11 abaixo são históricos. Afirmativas de que o Desencurtador público estava bloqueado aplicavam-se ao modo genérico; foram superadas pela liberação restrita da PR #192.


## Classificação

> **Atualização após reconexão (18/11/2026):** a conta Vercel agora expõe o projeto `matheus2t` (`prj_nNppFpQ5k2AUn0qNH7Hmrylw5FQ3`) e seus deployments. Plano Hobby confirmado; firewall personalizado ativo **não configurado**. Não foram identificadas variáveis de um limitador distribuído e a política externa de egress não foi comprovada. A comparação Playwright entre `main` e versão candidata encontrou 48 falhas compartilhadas e 7 novas expectativas antigas da homepage, corrigidas no teste. A CI de frontend executa o teste de homepage e os gates públicos. O resolvedor permanecerá desativado após integrar o código; o restante deste documento inclui evidências históricas da implementação original.\n\n
**Status histórico em 18/11/2026:** pronto para integrar com a ferramenta desativada; não pronto para publicação pública naquela configuração.

Registro histórico de 18/11/2026: naquele ponto o código mantinha `404` por padrão e não havia configuração de produção. A PR #192 liberou depois o modo público restrito; o modo genérico continua sujeito aos gates próprios.

## Arquitetura avaliada em 18/11 — registro histórico

| Caminho | Segurança e operação | Custos / limitações | Decisão |
| --- | --- | --- | --- |
| FastAPI na Function Vercel existente | Reutiliza a API. O resolvedor valida todo A/AAAA, rejeita respostas mistas, fixa a conexão em IP validado, preserva Host/SNI e verifica TLS em cada salto. A proteção contra abuso nativa da aplicação ainda é concorrência por instância. | Saída padrão usa IPs dinâmicos. Não foi confirmado controle de egress por destino para o projeto. Rate limiting WAF é por região, portanto não é uma cota global rígida. | Avaliação de 18/11: código candidato, modo público desabilitado; egress e abuso ainda precisavam de decisão operacional. |
| Serviço de resolução isolado com política de egress | Permite limitar tráfego de saída a destinos públicos/portas autorizadas e isolar custos e concorrência do restante da API. | Exige escolher e operar um provedor; pode gerar custo recorrente. Nenhum serviço foi provisionado ou cotado nesta entrega. | Mais forte como isolamento, mas depende de autorização e escolha externa. |

Vercel Static IPs dão endereços de origem estáveis para allowlists; isso não é uma firewall de destinos. Secure Compute oferece controles de rede/egress mais fortes, mas é um recurso Enterprise com preço não confirmado. No modo genérico, a ferramenta recebe hostnames arbitrários, então uma lista estática de hosts permitidos não atende ao objetivo. Esse modo continua fechado.

## Controles implementados e conservados

- Somente HTTP/HTTPS e portas 80/443; rejeita credenciais, hostnames especiais, formatos ambíguos e endereços não públicos.
- Inspeciona todos os resultados DNS; qualquer endereço proibido bloqueia a consulta. Cada redirect repete a validação.
- Conecta diretamente ao IP validado, sem resolver novamente; Host, SNI e validação de certificado usam o hostname original. Sem proxy de ambiente, cookies, autenticação, redirects automáticos ou leitura de conteúdo.
- Máximo de oito redirects, doze segundos de resolução, três segundos de connect/read, até quatro IPs tentados, cabeçalhos de resposta até 16 KiB e body JSON até 4 KiB. A leitura do body tem deadline de três segundos.
- Quatro chamadas simultâneas por processo; concorrência local. Ao saturar, responde HTTP 429 com `Retry-After`. Isso não é rate limit distribuído.
- O limite de 4 KiB agora rejeita `Content-Length` excessivo antes de ler o corpo e confere cada chunk antes de copiá-lo ao buffer, inclusive quando o tamanho declarado é menor que o real.
- A API expõe `Retry-After` via CORS para que o frontend de desenvolvimento consiga mostrar o tempo indicado em respostas 429; o navegador não permite ler esse cabeçalho em respostas cross-origin sem `Access-Control-Expose-Headers`.
- Logs de erro registram só tipo da exceção. URLs recebidas no body não são persistidas nem logadas pela aplicação. A interface informa que a URL é enviada à API 2T, não abre o destino e não afirma que HTTPS atesta segurança ou reputação.
- `security.reputation_checked` permanece `false`. O Removedor de Fundo continua sem endpoint/upload público e é ocultado fora do loopback.

## Gates e modos de produção

Flags backend, todas necessárias no ambiente Vercel:

```text
UTILITIES_ENABLED=true
LINK_RESOLVER_ENABLED=true
LINK_RESOLVER_PUBLIC_ENABLED=true
LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED=true
LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED=true
```

Flag para expor a navegação e a interface no build público:

```text
LINK_RESOLVER_PUBLIC_UI_ENABLED=true
```

Os defaults no código são `false`; isso não descreve sozinho o ambiente de produção. O modo restrito usa `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED=true` junto das flags base e da confirmação de rate limit. O modo genérico continua dependendo de `LINK_RESOLVER_PUBLIC_ENABLED=true` e `LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED=true`. A flag frontend sozinha nunca autoriza requisições. As flags `*_CONFIRMED` são confirmações explícitas de operação, não verificam automaticamente a configuração do painel. Só podem ser ativadas depois de demonstrar que os controles correspondentes estão ativos e monitorados. Se o WAF ou a política de rede forem removidos, o ambiente precisa desligar primeiro os gates públicos.

O Vercel WAF oferece rate limiting por IP com fixed window nos planos documentados; contadores são por região e tráfego em várias regiões pode superar o limite por região. Hobby permite uma regra de rate limit no projeto e inclui uma cota publicada de um milhão de requests permitidos; a documentação também lista US$ 0,50 por milhão de requests permitidos. Confirmar preços atuais/consumo e a regra disponível no projeto antes de habilitar. A configuração de produção observada em 29/11 aplica a regra somente a `POST /api/utilities/links/resolve`, por IP e método, com 5 requisições por 60 segundos e ação `deny`. A proteção é regional, não uma cota global; monitoramento, consumo e impacto de NAT continuam relevantes.

## Evidências históricas da implementação

- `npm run build` (inclui typecheck) passou com o bundle habilitado apenas para a prévia local. O arquivo local `frontend/public/learn/progression-v12.json` foi restaurado byte a byte após cada build.
- Pytest completo: 453 testes passaram após a atualização CORS e seus testes. O teste específico do corpo HTTP e o novo teste de exposição CORS também passaram dentro da suíte.
- Playwright dos Utilitários: 13 passaram e 2 foram ignorados por pertencerem a builds públicos; incluiu 9 testes do desencurtador, integração FastAPI/TLS de loopback e responsividade em 320, 390, 768, 1024, 1366 e 1920 px nos dois temas. O caso HTTP 429 foi reproduzido, corrigido e passou isoladamente e na suíte.
- Builds públicos separados já verificados: acesso direto e parâmetro de prévia permanecem bloqueados por padrão (1 teste); a prévia explícita mostrou apenas o Desencurtador com capabilities simuladas (1 teste). Isso não verifica configuração nem deployment remoto.
- A regressão ampla Playwright executou 661 testes: 583 passaram, 33 foram ignorados e 45 falharam. Entre as falhas diagnosticadas, a integração usou uma API local ausente no teste amplo; o caso 429 revelou que a resposta de teste não expunha `Retry-After` via CORS. Ambos os testes do escopo foram corrigidos e passaram na suíte direcionada. Permaneceram falhas de outras áreas e verificações antigas fora do escopo; a regressão ampla, portanto, não está aprovada.
- `git diff --check` passou. No commit `c5c93f7`, os checks atualizados do PR #185 passaram: Pytest Windows, Pytest Ubuntu e frontend (typecheck, build e browser smoke).
- Nenhum teste com destino externo foi executado: a especificação exige endpoints especificamente autorizados e não foi fornecida uma lista de URLs/alvos. Não foi enviado tráfego a terceiros.
- A integração TLS existente usa servidor local controlado. Isso prova o handshake e a pinagem no teste, mas não substitui revisão independente de SSRF nem homologação externa.
- O conector Vercel no escopo disponível não encontrou o projeto `matheus2t` pelo nome nem pelo repositório `Matheus2t/hub-pessoal`. Não foi possível verificar o plano, regras WAF, flags, deployment, custo efetivo ou configurações de egress do projeto exato. Não foi consultado outro projeto como substituto.

## Pendências para manter o modo restrito e considerar o modo genérico

1. Manter a verificação do projeto/domínio correto antes de mudanças. Em 29/11, projeto, domínio, deployment e regra WAF ativa foram confirmados; plano, alertas e consumo atuais não foram reavaliados.
2. Para habilitar URLs arbitrárias, comprovar política de egress de rede. A allowlist de aplicação protege o modo restrito, mas não é uma política externa de egress.
3. Definir proteção contra abuso global e fail-closed antes de expandir o escopo. A regra WAF ativa limita 5 solicitações por minuto por IP, mas é regional e não garante uma cota global.
4. Aprovar orçamento de função e rate limiting; a operação não é ilimitada nem se presume gratuita.
5. Antes de qualquer teste público de resolução, usar apenas endpoints de teste autorizados. Nenhuma URL foi resolvida nesta auditoria.
6. Executar revisão de segurança independente e checklist de privacidade, CSP/CORS, monitoramento e rollback antes da ativação.

## Referências operacionais

- Vercel WAF Rate Limiting: https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting
- Vercel Backend Egress: https://vercel.com/academy/optimize-your-vercel-account/backend-egress
- Limites de Functions: https://vercel.com/docs/functions/limitations
- OWASP SSRF Prevention Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html


## Lançamento limitado V2 — registrado na PR #192

A PR #192 implementou um modo público restrito que evita acesso arbitrário à rede pela API. Esse modo
LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED (desativado por padrão) limita o tráfego externo
a URLs HTTPS/443 de uma lista fechada: bit.ly, tinyurl.com, is.gd, v.gd, t.co, rb.gy.

A aplicação valida cada URL, resolve todos os endereços DNS A/AAAA e utiliza transporte
IP-pinando antes de cada contato com o domínio aprovado. Quando a resposta do encurtador
redireciona para um domínio não autorizado, a API **não faz DNS nem HTTP nesse domínio**.
Apenas registra a URL do cabeçalho Location como "destination_identified", sem afirmar
HTTP final, existência, segurança ou reputação. O modo público tem máximo de quatro
redirecionamentos e oito segundos; o modo local permanece com o comportamento prévio.

Isso é um bloqueio de destinos **na aplicação**, não uma política de saída da rede da
Vercel. O modo amplo continua desativado até haver controles de rede e quotas globais
independentes. O modo limitado ainda exige WAF ativo por IP para reduzir abuso.
WAF regional por IP não é limite global; o plano Hobby pode suspender o serviço ao
exceder suas cotas de uso. Nenhum recurso pago ou compra é autorizado por este documento.

A PR #192 foi integrada após confirmação da regra WAF. Em 29/11 a UI e as capabilities foram observadas em produção; esta auditoria não fez um POST de resolução nem um teste com destino externo. Manter um desligamento rápido pelas flags e observar o WAF. O modo genérico exige evidências próprias antes de qualquer ativação.
