# Segurança dos Utilitários

## Estado verificado em 30/11/2026 — modo administrativo publicado

O deployment `dpl_G9ou6zddk9AERUsGKseU5ZxmmwcU` (`READY`, commit `85a8f7e`) recebeu o alias `matheus2t.com.br`. Capabilities respondeu HTTP 200 com resolvedor e `admin_login_enabled` habilitados; Removedor desabilitado. Sem login, somente os seis encurtadores HTTPS/443 aprovados são consultados e o host final não é acessado. A mesma conta administradora da Mente permite seguir outros domínios públicos depois da validação server-side Supabase Auth + `mind_is_admin`.

O acesso amplo não contorna bloqueios anti-SSRF: destinos privados, locais, reservados, respostas DNS mistas e portas fora de 80/443 continuam bloqueados. Permanecem body de 4 KiB, leitura em 3 s, connect/read até 3 s, 8 redirects/12 s no modo admin (4/8 s no anônimo) e 4 consultas simultâneas por processo. O WAF aplica 5 chamadas/60 s/IP por região, sem limite global rígido. Nenhuma URL externa real foi consultada.

CI build/typecheck e testes Python passaram em Ubuntu e Windows. O comparativo Playwright reportou 118 falhas compartilhadas em base e candidata e zero novas; falhas preexistentes continuam sem declaração de aprovação. Login real em produção, homologação com destino público autorizado e comprovação de egress independente seguem pendentes.


## Desencurtador — controles implementados

- Só HTTP/HTTPS e portas 80/443; URLs limitadas a 2048 caracteres. Credenciais, esquemas alternativos, hosts locais e notações ambíguas de IP são rejeitados.
- Literais IPv4/IPv6 e todos os resultados A/AAAA são validados. Se uma resposta DNS misturar IP público e não público, toda a consulta é bloqueada. Redes privadas, loopback, link-local, multicast, não especificadas, reservadas, mapeadas IPv4 e faixas especiais são negadas.
- O resolvedor valida DNS por salto e o transporte conecta diretamente a um dos IPs validados. `httpcore` ainda recebe o hostname original como origem, preservando `Host`, SNI e verificação do certificado. O backend recusa host/porta diferentes do destino validado.
- O cliente não usa proxy de ambiente e não segue redirects automaticamente. HEAD é usado primeiro; GET com `Range: bytes=0-0` é tentado apenas para 405/501. O corpo nunca é iterado.
- Cada destino de redirect passa pela mesma política. Loops, limite configurável de no máximo 8 redirects e deadline total de no máximo 12 segundos são tratados sem seguir o destino bloqueado. Timeout de conexão/leitura é no máximo 3 segundos.
- Corpo HTTP da API limitado a 4 KiB, com deadline de leitura de três segundos; cabeçalhos de resposta externa limitados a 16 KiB; até quatro chamadas simultâneas por processo. Não há banco, histórico, cookies do usuário nem persistência. O código de log registra só o tipo da falha, sem URL, query, cabeçalhos ou mensagem de exceção.
- A resposta sempre define `reputation_checked=false`; não declara que o destino é seguro. HTTP 404/500 são apresentados como status HTTP final efetivamente observado.
- A interface envia a URL à API 2T configurada (loopback durante a prévia local), com `credentials: omit`, `cache: no-store` e `referrerPolicy: no-referrer`; cancelamento aborta a requisição. Não abre o destino, não cria link clicável e não persiste a entrada. Respostas são interpoladas como texto pelo Lit.
- Localmente, a API exige as flags base, cliente loopback e Origin loopback quando fornecido. No Vercel, visitantes continuam restritos a `LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED` + confirmação de rate limit e à lista de seis hosts aprovados. A branch acrescenta `LINK_RESOLVER_ADMIN_ENABLED`: URLs de outros domínios só são processadas com bearer token validado no Supabase Auth e no RPC `mind_is_admin`. `LINK_RESOLVER_PUBLIC_ENABLED` e `LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED` não abrem um modo genérico anônimo. As flags de confirmação não verificam por si só a configuração operacional. A rota não aparece no OpenAPI.

## Evidência e limites restantes do resolvedor

- Os testes exercitam URLs/IPs/DNS sintéticos e um backend HTTPCore controlado. Um servidor TLS efêmero valida handshake real, SNI, Host, verificação de hostname/cadeia e pinagem do IP, sem tráfego externo.
- Em validação anterior à branch, GitHub Actions aprovou a suíte Python completa no Ubuntu (439 aprovados, 5 ignorados) e Windows (443 aprovados, 1 ignorado), além de typecheck, build e browser smoke tests. O sandbox Windows negou o socketpair do event loop padrão; naquele momento, os 104 testes direcionados foram executados com loop sem sockets e transports simulados.
- Nesta branch, typecheck/build passaram; 110 testes Python focados passaram fora do sandbox, com temp em `dist/pytest-temp`; 13 Playwright locais passaram (2 modos públicos ignorados), além dos dois testes públicos isolados. A validação responsiva usou 320, 390, 768, 1024, 1366 e 1920 px em tema claro/escuro. No PR #185, CI Ubuntu, Windows e frontend passou.
- A integração com TLS real é exclusivamente loopback; a ferramenta não foi homologada contra destinos públicos. A navegação, o backend e o TLS são verificados por suítes automatizadas distintas e pelo fluxo integrado de teste.
- Os testes dos builds públicos usaram fixtures locais e hostname simulado; não validaram resolução contra destinos reais. O estado atual do WAF foi verificado separadamente e consta no início deste documento; a política externa de egress não foi comprovada.
- A lista DNS é validada integralmente, mas no máximo quatro IPs são tentados por consulta. O limite de concorrência de quatro é por processo, não distribuído. O WAF está ativo no modo restrito; seus contadores são por região e não compõem um limite global estrito.
- Uma alteração de DNS após a validação não muda o IP conectado naquele salto. Cada redirect faz nova resolução e validação. Nenhum resolvedor atesta reputação, benignidade do conteúdo ou segurança da página final.

## Removedor — ainda não implementado

- Validar assinatura real do arquivo e decodificação; não confiar em extensão, nome ou `Content-Type` informado pelo cliente.
- Definir limites de tamanho, dimensões, pixels, quadros, memória, tempo e concorrência antes da implementação. Rejeitar arquivos malformados e bombas de descompressão.
- Processar em worker isolado, sem acesso geral à rede ou ao sistema de arquivos do host, com limites de CPU/GPU e timeout.
- Usar identificadores imprevisíveis e autorização vinculada ao proprietário. Upload e download devem ser privados, assinados, temporários e excluídos com política documentada.
- Medir custo por trabalho, impor cotas e desligar processamento ao atingir limites financeiros. Não presumir que plano gratuito seja ilimitado.

## Proteção estrutural do frontend

As flags começam desabilitadas. UI pública e API têm gates independentes. Visitantes anônimos permanecem no modo restrito; o modo amplo exige a conta administradora da Mente e valida a sessão no servidor em cada requisição. Ambos os caminhos mantêm a política anti-SSRF: todos os endereços A/AAAA devem ser públicos, cada salto é revalidado e o transporte usa IP fixado com TLS verificado. O modo amplo ainda não tem filtro de egress independente nem limite global de requisições confirmado; o WAF é externo ao código, regional e pode gerar custo após as cotas incluídas.
