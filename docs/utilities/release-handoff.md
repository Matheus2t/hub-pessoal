# 2T — Entrega operacional do Desencurtador de Links

Estado verificado em 01/12/2026 antes desta alteração: `main` em `8c286134a00f3d9eb4372b56a3a53fb3521f6339`; deployment `dpl_78izzKSRbQxd5W17ukqdRA2rUV2z` READY com alias `matheus2t.com.br`; capabilities HTTP 200 com `admin_login_enabled=true`. Checkpoint desta etapa: `checkpoint/shrink-before-interstitial-status-2026-12-01`, criado a partir de `main`. A implementação está na branch `codex/shrink-interstitial-status-2026-12-01`; publicação ainda não confirmada. As tentativas locais de pytest e build/typecheck não executaram porque `pytest` e `tsc`/dependências npm não estão instalados; validar pela CI antes do merge.

Comportamento publicado: sem login, apenas os seis encurtadores HTTPS/443 aprovados; Shrtslug permanece bloqueado nesse modo. Com a conta administradora da Mente, a consulta pode seguir outros domínios públicos, com autenticação validada no servidor. Redes privadas/locais/reservadas, DNS misto e portas fora de 80/443 continuam bloqueados. Para slugs Shrtslug em HTTPS/443, HEAD 2xx sem Location aciona GET com Range: bytes=0-0; corpo não é lido e o destino não é seguido automaticamente. WAF: 5/60 s por IP, regional; corpo de entrada 4 KiB, leitura 3 s, connect/read 3 s, 8 redirects/12 s no modo admin e concorrência de 4 por processo.

Validações da publicação de 30/11: CI Python passou em Ubuntu e Windows; typecheck/build e validações do frontend passaram. Playwright comparativo: 118 falhas na base, 118 na candidata, zero falhas novas; as falhas compartilhadas continuam preexistentes. Smoke local controlado, compileall e git diff --check passaram. A execução pytest local não estava disponível porque pytest não estava instalado; CI executou e aprovou a suíte daquela alteração.

Limitação e próximos passos desta etapa: respostas sem redirect HTTP do Shrtslug ficam como `unresolved` e a UI não oferece o próprio endereço para copiar como destino. A URL real do relato não foi consultada nem reproduzida. JavaScript, meta refresh, CAPTCHA e etapas de anúncio/interação não são executados nem ignorados. Checks locais ainda pendentes: pytest e build/typecheck não estão disponíveis por falta de dependências; aguardar CI. Depois, integrar e confirmar o deployment antes de marcar como publicado. O egress independente, rate limit global e custos/NAT continuam sem comprovação. `LINK_RESOLVER_ADMIN_ENABLED` segue como toggle de desligamento rápido.

> Os registros seguintes
> Os registros seguintes descrevem o plano de 18/11 e ficam como histórico. O estado acima substitui as fotografias anteriores do modo administrativo e da compatibilidade Shrtslug.


> Os registros seguintes descrevem o plano de 18/11 e ficam como histórico. O estado acima substitui a fotografia de 29/11 e o plano antigo de abrir o modo genérico sem autenticação.


**Situação registrada em 18/11/2026 (histórica):** código preparado; liberação pública ainda não autorizada naquele momento. A publicação restrita ocorreu depois pela PR #192. Este documento mantém abaixo os registros e o plano daquela data; o estado atual está no início. Não substitui `production-readiness.md`.

## Fotografia histórica após reconexão da Vercel (18/11/2026)

A conexão atual **consegue administrar/inspecionar o projeto correto**:
`matheus2t`, equipe `matheus2ts-projects`, projeto `prj_nNppFpQ5k2AUn0qNH7Hmrylw5FQ3`. O último deployment de produção consultado era READY no commit `9cc1817`.

O projeto está no plano **Hobby**. A consulta da configuração ativa do Firewall retornou `configured=false` (sem regra personalizada ativa; o firewall padrão permanece). Não há variáveis de infraestrutura de rate limiting distribuído entre os nomes cadastrados. A plataforma **não teve política de egress por destino comprovada**. Consequentemente, **o resolvedor público não pode ser habilitado** nesta fase. Não contratar recursos pagos nem alterar regras de WAF antes de validar custos e arquitetura.

A comparação de regressões feita com Playwright em `main` e na versão candidata registrou **48 falhas compartilhadas** e **7 adicionais, todas da homepage** por verificar somente dois acessos rápidos. O teste foi atualizado para as três entradas, incluindo a indisponibilidade do Desencurtador público, e a CI de frontend agora o executa. A regressão ampla não deve ser declarada integralmente aprovada enquanto houver falhas preexistentes; o workflow comparativo verifica especificamente novas falhas.

A etapa de publicação segura pode integrar uma **única PR consolidada** contendo as mudanças de #179/#180/#181/#185/#186 para evitar cinco deployments automáticos; os PRs de origem devem ser encerrados como substituídos, preservando a rastreabilidade. A API deve permanecer em 404, sem flags de liberação ativadas.

## Repositório e integração — fotografia histórica de 18/11

- Repositório: `Matheus2t/hub-pessoal`.
- Ordem de PRs empilhados: **#179 → #180 → #181 → #185 → #186**.
- O PR #186 contém entrada da homepage em **Acesso rápido**. Quando a flag pública está desligada, exibe **Em preparação** sem link; a navegação e o resolvedor continuam inacessíveis em produção.
- As alterações desta sequência são separadas dos PRs #182–#184 do Removedor de Fundo; **não integrar #182–#184** durante a liberação do Desencurtador.
- O `vercel.json` atual permite deploy automático de pushes para `main`. **Merge mesmo com a ferramenta desativada pode disparar um novo deployment**. Não integrar enquanto não houver condições de monitorar e reverter o site.

## Descoberta de hospedagem — registro histórico antes da reconexão

Consultas de leitura executadas pelo conector Vercel:

| Recurso | Resultado |
| --- | --- |
| Equipe acessível | `matheus2ts-projects` (`team_dSOvL9KTwoa3AOEZ2YMhQKQa`), plano Hobby informado |
| Projetos enumerados nessa conexão | Apenas `dashboard-esportivo` |
| Busca por nome `matheus2t` ou repo `Matheus2t/hub-pessoal` | Sem resultado |
| Domínio `matheus2t.com.br` na equipe | Verificado; aponta para `prj_nNppFpQ5k2AUn0qNH7Hmrylw5FQ3` |
| GET do projeto por esse ID | 404 `Project not found` |
| Listar deployments desse projeto | 403 `forbidden` |
| Consultar regras de firewall | Sem acesso a configuração efetiva |

O registro do domínio **não comprova** permissão para operar o projeto, nem comprova o estado da hospedagem. Não utilizar `dashboard-esportivo` como destino substituto.

**Ação de acesso necessária:** no painel da Vercel, localizar o projeto associado ao domínio e verificar qual conta/equipe o administra. Habilitar para a conexão Vercel do ChatGPT o acesso àquele projeto, inclusive leitura de deployments, variáveis (somente nomes/metadados), firewall e, quando autorizado, edição das configurações relevantes. Não copiar tokens nem valores secretos para conversas, logs ou PRs.

## Portões críticos para produção

1. **Rate limiting e orçamento:** limite distribuído/global apropriado, comportamento fail-closed sob indisponibilidade, proteção contra rajadas, alertas e orçamento. O semáforo de quatro chamadas por processo não implementa esse controle. WAF por região, isoladamente, não é uma cota global rígida.
2. **Egress e SSRF:** revisar independentemente o pinning DNS/IP, TLS e a política real de saída da hospedagem. Endereço de origem estático não equivale a filtragem de destinos; documentar o controle existente ou escolher serviço isolado autorizado.
3. **Homologação:** testes públicos de baixo volume em destinos *explicitamente autorizados* e verificações do serviço real. A suíte em loopback comprova somente o comportamento controlado.
4. **Regressões:** comparar a `main` com a branch final sob **mesmo sistema, navegador e comandos**, com o workflow `.github/workflows/link-browser-regression.yml`. Registrar as falhas novas, corrigir regressões do Desencurtador e não considerar a suíte aprovada enquanto falhas relevantes permanecerem.
5. **Operação:** conferir projeto/branch/domínio, custo, CORS, CSP, privacidade, observabilidade e rollback antes de qualquer alteração de flags.

## Flags de liberação — referência histórica e gate administrativo atual

Os defaults no código são **falsos**. O modo anônimo restrito exige as flags base, `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED`, `LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED` e a flag de UI no build. O modo amplo desta etapa exige também `LINK_RESOLVER_ADMIN_ENABLED`, URL/chave publicável válidas da Mente e uma sessão administrativa verificada no servidor. As flags antigas `LINK_RESOLVER_PUBLIC_ENABLED` e `LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED` não liberam resolução ampla anônima:

```text
UTILITIES_ENABLED
LINK_RESOLVER_ENABLED
LINK_RESOLVER_PUBLIC_ENABLED
LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED
LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED
LINK_RESOLVER_PUBLIC_UI_ENABLED
LINK_RESOLVER_ADMIN_ENABLED
```

As flags `*_CONFIRMED` são declarações manuais, **não** testam se a infraestrutura está realmente protegida. Nunca ativá-las sem a evidência correspondente. O Removedor deve continuar desligado (`BACKGROUND_REMOVER_ENABLED=false`), sem endpoints de upload públicos.

## Plano anterior de expansão genérica — substituído pela etapa autenticada

1. Confirmar equipe, projeto, domínio, plano, variáveis não sensíveis, WAF, egress, disponibilidade e custos reais.
2. Revisar modelo de ameaças; implementar/validar rate limiting distribuído, egress e controles financeiros; homologar endpoints autorizados.
3. Concluir comparação Playwright baseline/candidato, regressões direcionadas, Python, typecheck, build e CI. Tratar novas falhas antes de integrar.
4. Revisar os diffs e HEADs dos PRs. Integrar **na ordem** #179, #180, #181, #185 e #186, reendereçando a base de cada PR para `main` quando seu predecessor tiver sido integrado; sem apagar commits, sem merge de Removedor. Validar deploy de código com o recurso **ainda desligado**.
5. Liberar a API/flag de UI somente depois de confirmação operacional; testar `https://matheus2t.com.br/#/utilitarios/desencurtador` com redirecionamento autorizado.
6. Observar latência, 429, 5xx, volume, consumo e alertas. Para rollback rápido, desativar primeiro as flags públicas; se necessário, reverter o merge e confirmar novo deployment.

## Limites para mudanças futuras

- Não publicar por outro projeto, domínio ou equipe.
- Não habilitar flags apenas para passar em testes.
- Não tratar firewall/egress presumidos como verificados.
- Não contratar serviços, ativar produtos pagos ou alterar DNS sem autorização.
- Não reproduzir os artefatos locais privados de Learn em commits.

**Fotografia histórica em 29/11:** modo público restrito publicado; expansão genérica anônima fechada. Em 30/11, a expansão autenticada pela conta administradora da Mente foi publicada pela PR #266. O estado atual e as pendências de homologação estão no início deste documento.
