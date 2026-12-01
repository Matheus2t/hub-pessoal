# Desencurtador — preparação para produção

## Estado de produção verificado em 01/12/2026 — acesso administrativo publicado

- **Código publicado:** PR #270 foi integrada; a `main` atual está no commit `8c286134a00f3d9eb4372b56a3a53fb3521f6339`.
- **Deployment:** `dpl_78izzKSRbQxd5W17ukqdRA2rUV2z`, estado `READY`, alias `matheus2t.com.br`, construído do commit `8c286134a00f3d9eb4372b56a3a53fb3521f6339`.
- **Capabilities reais:** consultadas em 01/12; HTTP 200; `utilities_enabled=true`, `link_resolver_enabled=true`, `admin_login_enabled=true`, `background_remover_enabled=false`.
- **Acesso:** sem login, só seis encurtadores HTTPS/443 aprovados e sem acesso ao host final. A mesma conta administradora da Mente/Obsidian é verificada no Supabase Auth e no RPC `mind_is_admin` a cada consulta, permitindo seguir outros domínios públicos.
- **Limites e bloqueios:** `LINK_RESOLVER_ADMIN_ENABLED=true` somente em produção; body JSON até 4 KiB, leitura em até 3 s, connect/read até 3 s; modo admin até 8 redirects/12 s, anônimo até 4/8 s; 4 chamadas simultâneas por processo; WAF 5 chamadas/60 s/IP, regional. IPs privados/locais/reservados, DNS misto e portas fora de 80/443 continuam bloqueados.
- **Verificações:** 124 testes Python focados e `git diff --check` locais passaram. CI build/typecheck e suíte Python passaram em Ubuntu e Windows. Playwright comparativo: 118 falhas em cada revisão e 0 novas; as falhas compartilhadas persistem, portanto a suíte inteira não está declarada verde. Playwright local não iniciou por ausência do Edge e download Chromium 403. Nenhuma URL externa real foi resolvida.
- **Próximos passos:** testar o login real da conta administrativa na produção sem compartilhar credenciais; só resolver URL externa explicitamente autorizada; acompanhar WAF, custos, efeito de NAT e egress. O toggle `LINK_RESOLVER_ADMIN_ENABLED` continua como desligamento rápido.
- **Correção em andamento:** branch `codex/shrink-interstitial-status-2026-12-01` classifica páginas intermediárias do Shrtslug sem redirect HTTP como `unresolved`, evitando apresentar o próprio link como destino. A branch ainda não foi publicada. Checkpoint: `checkpoint/shrink-before-interstitial-status-2026-12-01`.
> As fotos de 18/11 e 29/11 abaixo descrevem somente o estado daquelas datas. O modo restrito foi liberado pela PR #192; esta branch acrescenta um modo amplo limitado ao administrador, sem abrir acesso genérico anônimo.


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

Flags de base e modo anônimo restrito:

```text
UTILITIES_ENABLED=true
LINK_RESOLVER_ENABLED=true
LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED=true
LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED=true
```

Flag para expor a navegação e a interface no build público:

```text
LINK_RESOLVER_PUBLIC_UI_ENABLED=true
```

No modo amplo administrativo, a flag `LINK_RESOLVER_ADMIN_ENABLED=true` é adicional às flags base e à confirmação de rate limit. Também exige `MIND_SUPABASE_URL` e `MIND_SUPABASE_PUBLISHABLE_KEY`, presentes em produção e validados pelo servidor. O token do usuário é conferido no Supabase Auth e no RPC `mind_is_admin` em toda consulta. Não há liberação ampla para visitantes anônimos: `LINK_RESOLVER_PUBLIC_ENABLED` e `LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED` não destravam esse caminho. A flag frontend sozinha nunca autoriza requisições. As flags `*_CONFIRMED` são confirmações explícitas de operação, não verificam automaticamente a configuração do painel. Se o WAF for removido, desligar os gates antes da mudança.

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

## Pendências operacionais após habilitar o modo administrativo

1. A PR #266 foi integrada e o deployment READY/capability administrativa foram confirmados em produção; o toggle `LINK_RESOLVER_ADMIN_ENABLED` é o desligamento rápido.
2. A política externa de egress continua não comprovada. O modo administrativo depende da validação de todos os A/AAAA, pinagem ao IP público, TLS e bloqueio de redes não públicas no código; isso não equivale a um filtro de egress da plataforma.
3. O WAF limita 5 solicitações por minuto por IP, mas é regional e não garante cota global. O semáforo de quatro chamadas também é por processo.
4. Acompanhar orçamento de função e comportamento do rate limit; a operação não é ilimitada nem se presume gratuita.
5. Login administrativo real e resolução com destino público autorizado ainda não foram homologados nesta etapa. Nenhuma URL foi resolvida.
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
