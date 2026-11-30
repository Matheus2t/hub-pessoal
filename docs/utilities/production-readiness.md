# Desencurtador — preparação para produção

## Estado verificado em 30/11/2026 — antes da publicação da autenticação

- **Branch e código publicado:** `main` está em `da38441de6777c881611d9e468e7d4ee5919f9ce`; desde o deployment de produção, só `docs/market.md` mudou. O deployment atual é `dpl_DourCExWQJ6iBNnpeh9VtKK4VwdK` (`READY`, commit `5a10d35`) e recebeu o alias `matheus2t.com.br`.
- **Produção:** a página [Desencurtador](https://matheus2t.com.br/#/utilitarios/desencurtador) está acessível. `GET /api/utilities/capabilities` respondeu HTTP 200 com `utilities_enabled=true`, `link_resolver_enabled=true` e `background_remover_enabled=false`.
- **Modo efetivo:** sem login, somente os seis encurtadores HTTPS/443 aprovados; a aplicação não acessa o host final. A interface não afirma reputação ou segurança do destino.
- **Proteção operacional e limites:** WAF `deny` no POST com 5 requisições por 60 segundos por IP (regional, não global); body JSON até 4 KiB lido em até 3 s; até 4 consultas simultâneas por processo; modo restrito até 4 redirecionamentos e 8 s; connect/read até 3 s.
- **Flags de produção:** `UTILITIES_ENABLED`, `LINK_RESOLVER_ENABLED`, `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED`, `LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED`, `LINK_RESOLVER_PUBLIC_UI_ENABLED` e `MIND_CLOUD_ENABLED` estão configuradas. As variáveis de URL e chave publicável da Mente existem; valores não foram lidos nem copiados. `LINK_RESOLVER_ADMIN_ENABLED` ainda não estava configurada, então a autenticação ampla ainda não estava publicada.
- **Implementação desta branch:** `feature/shrink-admin-access` adiciona validação server-side do token da Mente e do RPC `mind_is_admin`, login/saída na UI e capability `admin_login_enabled`. O modo anônimo continua restrito; o modo amplo só é executado por uma sessão administrativa validada. Os bloqueios de rede e limites existentes permanecem.
- **Validações executadas:** 124 testes Python focados aprovados; `npm run typecheck` e `npm run build` aprovados. Playwright não executou: Edge não está instalado; o download de Chromium retornou HTTP 403. Nenhuma URL externa real foi resolvida. A publicação deste código ainda não foi confirmada.
- **Próximos passos:** enviar a branch para PR, aguardar os checks da CI; depois integrar, configurar `LINK_RESOLVER_ADMIN_ENABLED=true` somente em produção e confirmar deployment/capabilities no alias. Não testar domínios externos reais sem alvo explicitamente autorizado.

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

1. Manter a verificação do projeto/domínio correto antes de mudanças. Em 29/11, projeto, domínio, deployment e regra WAF ativa foram confirmados; plano, alertas e consumo atuais não foram reavaliados.
2. A política externa de egress continua não comprovada. O modo administrativo depende da validação de todos os A/AAAA, pinagem ao IP público, TLS e bloqueio de redes não públicas no código; isso não equivale a um filtro de egress da plataforma.
3. A regra WAF ativa limita 5 solicitações por minuto por IP, mas é regional e não garante uma cota global. O semáforo de quatro chamadas também é por processo.
4. Aprovar orçamento de função e rate limiting; a operação não é ilimitada nem se presume gratuita.
5. Antes de qualquer teste público de resolução, usar apenas endpoints de teste autorizados. Nenhuma URL foi resolvida nesta etapa.
6. Aguardar checks da PR e confirmar deployment/capabilities antes de declarar publicação. Verificar rollback e manter o toggle `LINK_RESOLVER_ADMIN_ENABLED` como desligamento rápido.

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
