# 2T Obsidian — arquitetura em produção

## Nome e apresentação

O nome visível da área é **2T Obsidian**. A rota interna `/#/mente`, o banco
`public.mind_items`, o bucket `mind-pdfs` e o identificador local do IndexedDB são mantidos
para preservar links e dados existentes. A remoção do recurso de vídeos permanece vigente;
esta mudança não adiciona player, serviço ou integração de vídeo.

## Modelo de acesso

`/#/mente` é uma biblioteca pública com administração privada. Visitantes, sem login,
podem consultar todos os metadados, notas e PDFs publicados. A própria interface avisa
que esse conteúdo é público; links diretos dos PDFs também funcionam sem autenticação.
Publique somente materiais autorizados para distribuição pública.

O projeto Supabase existente `2T'Site` mantém `public.mind_items` com RLS ativo. A política
`mind_public_read` autoriza somente leitura pública. As operações de escrita e o Storage
dependem da identidade autenticada e da função administrativa privada; a UI não é a
fronteira de segurança. O cliente web contém apenas a publishable key. Nunca colocar
`service_role`, senha ou UID administrativo no bundle, nos testes ou neste repositório.

O bucket `mind-pdfs` é público, aceita `application/pdf` e limita arquivos a 25 MiB.
Consequentemente, todo objeto nele pode ser lido por qualquer pessoa que possua o link.
Excluir o item do catálogo também tenta remover o arquivo; se a limpeza falhar, a interface
informa que o PDF ainda pode estar publicado.

## Aplicação e persistência

- Com a configuração de nuvem de produção válida, leitura vem do Supabase sem sessão;
  login administrativo é necessário para criar, editar, favoritar, excluir, migrar ou
  exportar/restaurar backup do acervo publicado.
- A autorização é revalidada no Supabase. Uma conta que não consta na lista privada de
  administradores não recebe controles de escrita, e RLS/Storage continuam bloqueando-a.
- Em desenvolvimento e builds locais, sem configuração da nuvem, a aplicação usa IndexedDB
  e identifica explicitamente **Biblioteca local**. Em build público sem configuração válida,
  falha fechada: não lê rascunhos locais nem oferece controles de edição como se fossem
  conteúdo compartilhado.
- A migração local é explícita, copia IDs ainda ausentes e conserva os originais locais.
- Backups JSON incluem os PDFs, não são criptografados e devem ser guardados com cuidado.

## PDFs

A prévia usa o visualizador PDF nativo do navegador dentro de um `iframe`; os controles
compatíveis do próprio navegador oferecem navegação de páginas e zoom. O botão **Expandir
leitura** amplia o painel e mantém **Voltar à biblioteca** para restaurar a navegação. O build
de nuvem acrescenta à CSP somente a origem Supabase configurada em `connect-src` e `frame-src`.
Antes de criar o iframe, uma requisição HEAD pública valida disponibilidade, MIME e tamanho;
em erro, a interface explica o problema e mantém a abertura externa e o download disponíveis.
O link externo abre o URL público diretamente. O download anônimo busca o PDF público,
valida status, tipo, tamanho e assinatura antes de iniciar o download pelo nome original.
Se a prévia nativa não estiver disponível, o usuário pode abrir o arquivo em uma nova aba.

Uploads de substituição usam um caminho novo no Storage e só depois atualizam o registro;
assim, uma falha de banco não sobrescreve o PDF publicado anterior. A limpeza de objetos
antigos ou não vinculados só ocorre após consulta confirmando que nenhum registro aponta
para eles. Se não for possível confirmar o vínculo, o arquivo é preservado e a interface
indica a pendência, evitando exclusão de um objeto ainda usado.

## Coleção Livros

A aba **Livros** reutiliza os registros e o fluxo de PDF já existentes. Um PDF enviado com
essa aba selecionada recebe automaticamente a etiqueta reservada `Livro`; a coleção mostra
esses PDFs, que não entram no filtro **Documentos**. Documentos mantém PDFs sem o marcador
`Livro`. Ao editar outras etiquetas, o marcador é preservado. A inclusão, edição e exclusão
continuam restritas ao administrador autenticado no modo de nuvem.

Não há tipo novo no banco, migration ou formato de arquivo novo: a coleção aceita o mesmo PDF
validado pelo sistema (até 25 MiB), com a mesma prévia, download, backup e regras de acesso.
Como toda a biblioteca publicada, livros e respectivos PDFs são públicos para leitura e
podem ser abertos por links diretos. Ainda não existe suporte a upload de DOC/DOCX nesta
coleção.

Implementação local nesta etapa:

- Aba e filtro **Livros**, marcador automático, preservação do marcador na edição e inclusão
  simultânea em **Documentos**.
- Arquivos alterados: `frontend/src/mind/page.ts`, `frontend/styles/_mind.scss`,
  `frontend/tests/mind.spec.ts`, `frontend/tests/mind-cloud.spec.ts` e esta documentação.

Validações desta etapa:

- `npm ci`: passou; 35 pacotes instalados e nenhuma vulnerabilidade reportada.
- Após rebase em `main` (`41de464`), `npm run build` passou em prévia local e com `VERCEL=1`
  (typecheck, esbuild e SCSS); `git diff --check origin/main...HEAD` passou.
- Playwright local com Chromium gerenciado pelo projeto: `frontend/tests/mind.spec.ts`, 9/9
  passaram na base rebased. O teste de Livros no build público sem configuração ficou como
  1 skip, conforme o estado `.mind-unavailable`. Os binários temporários foram removidos.
- CI [46912133016](https://github.com/Matheus2t/hub-pessoal/actions/runs/46912133016):
  passou na revisão `b5ffa1b`. Os testes de classificação automática, preservação de `Livro`
  ao editar etiquetas e presença do PDF em **Documentos** passaram nos cenários local e de
  nuvem simulada.
- O código foi rebaseado em `main` atual, commit `41de464`. O Actions não registrou novo run
  para a revisão rebased `4c1838c`; a revalidação remota dessa base segue pendente.
- Comparação completa [46912133268](https://github.com/Matheus2t/hub-pessoal/actions/runs/46912133268):
  inconclusiva. Antes do ajuste abaixo, o Playwright do candidate terminou com código `1`
  (158 testes inesperados); o job baseline foi cancelado ao exceder 35 minutos e o comparador
  falhou. O candidate usou `VERCEL=1` sem configuração da biblioteca Mente. Nesse build,
  `scripts/frontend-build-defines.mjs` desliga o modo local e a interface mostra
  `.mind-unavailable`, portanto o teste de Livros expirou esperando um controle que deve estar
  indisponível nesse cenário. A comparação das identidades de falha com o candidate do PR #297
  [46910291911](https://github.com/Matheus2t/hub-pessoal/actions/runs/46910291911) encontrou
  uma falha adicional: somente o novo teste de Livros. O PR #297 já registrava 157 falhas na
  mesma suíte pública sem configuração da Mente.
- O teste de Livros agora pula esse cenário público sem biblioteca configurada; ele continua
  executando nos testes focados de prévia local e de nuvem simulada. O guard passou localmente
  nos dois modos; a comparação ampla segue sem baseline completo após o rebase.

## Implementação e publicação da coleção Livros — 2026-12-02

- O PR [#298](https://github.com/Matheus2t/hub-pessoal/pull/298) foi mesclado em `main` no commit `a0c88db72d659378f395287911eb5b86120bb268`. O checkpoint anterior permanece em `checkpoint/2t-obsidian-before-books-20261202` (`fde72b4`).
- A aba usa o marcador reservado `Livro` nos metadados existentes. PDFs enviados pela aba entram em Livros e continuam aparecendo em Documentos; não houve mudança de schema, migração, política, bucket ou formato de arquivo.
- Arquivos de implementação: `frontend/src/mind/page.ts`, `frontend/styles/_mind.scss`, `frontend/tests/mind.spec.ts` e `frontend/tests/mind-cloud.spec.ts`.

Validações:

- `npm ci`, build TypeScript/SCSS e `git diff --check`: passaram.
- Playwright focado da Mente no workspace: 9/9 passaram após o rebase.
- O fluxo com backend simulado passou no CI antes do rebase. O teste do build público sem backend foi ajustado para pular somente quando a interface está indisponível; esse caso foi reproduzido localmente.
- A comparação ampla de regressão permanece **inconclusiva**: a execução de baseline expirou e não houve execução completa após o ajuste final. A branch rebaseada também não tinha checks remotos registrados no último estado consultado; portanto, esses resultados não são apresentados como aprovação do commit final.

Publicação e confirmação:

- Deployment Vercel `dpl_BmVCDwWnwk3Gwpbobxn4HwsAaSZE`: **READY**, ambiente `production`, commit `a0c88db72d659378f395287911eb5b86120bb268`; aliases incluem `matheus2t.com.br`. O domínio consta como verificado.
- A leitura HTTP da página pública e de `/bundle.js` respondeu 200; o bundle servido contém os rótulos de Livros e Livro. A verificação interativa da interface em produção **não foi concluída**: o navegador do desktop foi bloqueado pelo Windows e o navegador local não resolveu o domínio. Nenhum upload ou alteração de conteúdo foi feito durante o smoke check.

A publicação foi manual porque o deploy automático continua desativado. Não houve reintrodução de vídeos, serviços ou integrações removidos. Pendências: concluir uma verificação interativa em navegador acessível e obter uma comparação ampla de regressão com baseline completo; melhorias de apresentação da coleção ficam para uma etapa posterior.
## Envio em lote de livros — 2026-12-10

Na coleção **Livros**, o controle agora informa **Adicionar livros em PDF** e aceita vários
arquivos PDF na mesma seleção. O input já permitia seleção múltipla; esta etapa tornou o fluxo
visível e adicionou acompanhamento e recuperação por arquivo. Os PDFs são processados em
sequência, cada arquivo válido recebe o marcador reservado `Livro` e cria seu próprio registro.
A interface mostra o progresso e resume os itens importados, inválidos ou com falha. Um item
inválido ou uma falha individual não interrompe os arquivos seguintes. Quando o resultado de
um registro na nuvem é incerto, a lista é recarregada antes de sugerir uma nova tentativa; se
um objeto puder permanecer no Storage sem vínculo confirmado, a interface informa a pendência
em vez de presumir que foi removido.

Os limites e o acesso existentes permanecem: somente PDF, até 25 MiB por arquivo, leitura
pública e escrita reservada ao administrador autenticado em produção. Não houve mudança de
schema, políticas, Storage ou dados; a coleção **Documentos** e o filtro `Livro` seguem iguais.

Arquivos: `frontend/src/mind/page.ts`, `frontend/tests/mind.spec.ts`,
`frontend/tests/mind-cloud.spec.ts` e esta documentação.

Checkpoint: `checkpoint/2t-obsidian-before-batch-books-20261210`, criado sobre o commit
`a2062739e9a7db0ba51a855b6b087a6631a77d8d` antes da implementação.

Validações:

- `npm run build` e `git diff --check` passaram localmente. O Playwright local não iniciou:
  o Chromium gerenciado pelo projeto não estava instalado neste ambiente.
- CI focado [48463882142](https://github.com/Matheus2t/hub-pessoal/actions/runs/48463882142)
  passou: build, typecheck e smoke tests; 22 testes da suíte local da Mente passaram, com 3
  skips esperados; 16 testes da Mente com API simulada passaram, incluindo importação parcial.
- A comparação completa [48463882154](https://github.com/Matheus2t/hub-pessoal/actions/runs/48463882154)
  ainda estava em execução na última consulta e não é contabilizada como aprovada.

Publicação e confirmação:

- PR [#319](https://github.com/Matheus2t/hub-pessoal/pull/319) mesclado por squash em `main`
  no commit `ec1a5c9c74606d43810bfe5aa6d9d24f7b615574`.
- Checkpoint preservado em `checkpoint/2t-obsidian-before-batch-books-20261210`.
- Deployment Vercel `dpl_L9asNjMNazqyXd8fFUPoQj2iyKX9`: **READY**, target `production`, no
  commit `ec1a5c9`; o alias `matheus2t.com.br` aponta para esse deployment.
- `GET /` e `/bundle.js` responderam HTTP 200. A interface publicada mostrou **Adicionar
  livros em PDF** na coleção Livros e o input confirmou o atributo `multiple`. Nenhum arquivo
  foi enviado para produção nem conteúdo do acervo foi alterado durante a conferência.

Estado: lote implementado, CI focado aprovado e publicado; seleção múltipla e CTA confirmados
na interface de produção. A comparação ampla permanece pendente.

## Importação de livros por pasta — 2026-12-10

Na coleção **Livros**, **Adicionar pasta de livros** abre um seletor de pasta que inclui PDFs
encontrados também nas subpastas. Os PDFs passam pelo mesmo processamento sequencial do envio
em lote: validação individual, marcador automático `Livro`, progresso e continuação após falhas.
Arquivos que não são PDF são ignorados. Os caminhos relativos servem apenas para identificar
o arquivo no progresso e em avisos; o acervo salva o nome do arquivo, sem armazenar o caminho
local da pasta. Se a pasta não contiver PDFs, a interface informa isso sem criar registros.
O seletor continua sujeito ao login administrativo já exigido para publicar.

A seleção de pastas usa o atributo `webkitdirectory`; navegadores antigos sem esse recurso
continuam podendo selecionar vários PDFs pelo botão de envio em lote existente. Não houve
mudança no formato, limite de 25 MiB por PDF, banco, políticas, Storage ou classificação dos
documentos.

Arquivos: `frontend/src/mind/page.ts`, `frontend/tests/mind-cloud.spec.ts` e esta
documentação.

Checkpoint: `checkpoint/2t-obsidian-before-folder-import-20261210`, criado antes da alteração
sobre `main` no commit `ae2adbbf06de35cae2313d6c98a3b5d826ecfeb4`. Antes desta mudança, a
produção estava **READY** no deployment `dpl_L9asNjMNazqyXd8fFUPoQj2iyKX9`, commit
`ec1a5c9c74606d43810bfe5aa6d9d24f7b615574`, associado a `matheus2t.com.br`.

Validações:

- `npm run build` (incluindo typecheck) e `git diff --check`: passaram localmente.
- CI [48466030397](https://github.com/Matheus2t/hub-pessoal/actions/runs/48466030397):
  passou. A suíte Mente local teve 22 testes aprovados e 3 skips esperados; a suíte da Mente
  com nuvem simulada teve 17 aprovados, incluindo o teste de seleção de pasta com PDFs em
  subpastas após o login.
- A comparação completa [48466030366](https://github.com/Matheus2t/hub-pessoal/actions/runs/48466030366)
  continuava em execução na última consulta e não é contabilizada como aprovação.

Publicação e confirmação:

- PR [#320](https://github.com/Matheus2t/hub-pessoal/pull/320) mesclado em `main` no commit
  `f46aeda3ed21b859e1b4c155a82001403dd0404b`.
- O checkpoint anterior permanece em `checkpoint/2t-obsidian-before-folder-import-20261210`.
- Deployment Vercel `dpl_AFknTi6pipVhEjBsBnv9AtZGQvxB`: **READY**, target `production`,
  fonte no commit `f46aeda`; aliases incluem `matheus2t.com.br`.
- A interface em `https://matheus2t.com.br/#/mente` mostrou **Adicionar pasta de livros**
  na coleção Livros. O input publicado confirmou `multiple`, `webkitdirectory` e filtro PDF.
  Nenhum arquivo foi enviado durante a verificação.

Estado: implementação, CI focado e publicação confirmados; a comparação ampla permanece
pendente.
## Leitor de livros em duas páginas — 2026-12-03

A aba **Livros** abre PDFs em um leitor próprio de duas páginas lado a lado. A primeira página aparece como capa; as seguintes avançam em pares, com animação de virada. Botões, setas do teclado, numeração e texto acessível acompanham a leitura. O leitor abre ampliado e permite voltar à biblioteca. Em **Documentos**, PDFs sem o marcador `Livro` mantêm a prévia nativa no iframe; livros ficam somente na coleção Livros.

O leitor usa `pdfjs-dist` empacotado sob demanda; o worker e a licença Apache são servidos pelo mesmo domínio. PDFs locais mantêm a validação existente. PDFs públicos são obtidos sem credenciais pelo fluxo existente e validados por status, MIME, tamanho e assinatura. XFA fica desativado, documentos malformados são interrompidos, imagens/canvas têm limites e o canvas não ativa links de anotação. Não houve alteração no backend, schema, armazenamento, políticas, classificação ou dados da biblioteca. Vídeos, serviços e integrações removidos continuam ausentes.

Arquivos: `frontend/src/mind/book-reader.ts`, `frontend/src/mind/page.ts`, `frontend/styles/_mind.scss`, `scripts/build-frontend.mjs`, `package.json`, `package-lock.json`, `frontend/tests/mind.spec.ts`, `frontend/tests/mind-cloud.spec.ts` e `frontend/tests/helpers/serve-built-site.ts`.

Checkpoint: `checkpoint/2t-obsidian-before-book-reader-20261203`, avançado para a base `d85acf4938f3712247797d8f6eeea5fa55c49b62` antes da implementação.

Validações:

- `npm audit`: zero vulnerabilidades reportadas para a instalação local.
- `npm run typecheck`, `npm run build` e `VERCEL=1 npm run build`: passaram.
- Playwright cloud com backend simulado: 15/15 passaram.
- Playwright local da Mente: 9/9 passaram numa execução anterior. A repetição após a última asserção de acessibilidade não concluiu: o Edge encerrou durante a inicialização no ambiente Windows.
- O teste de Livros no build público sem configuração da Mente foi pulado como esperado.
- `git diff --check`: passou.

Publicação e confirmação:

- PR [#308](https://github.com/Matheus2t/hub-pessoal/pull/308) mesclado em `630b81fe958acc354f52bf630a99712874439001`.
- Deployment Vercel `dpl_3bV2aywYgKmhuYMLymLGYpn26uUw`: **READY**, target `production`, no commit `630b81f`; `matheus2t.com.br` está associado ao deployment.
- No domínio de produção, `GET /`, `/book-reader.js`, `/pdf.worker.min.mjs` e `/pdfjs-LICENSE.txt` responderam `200`; a página raiz carrega o bundle principal.
- Verificação interativa em produção: a área pública abriu um livro já publicado na capa (`1 de 687`) e o controle avançou para as páginas `2–3 de 687`. Nenhum arquivo foi enviado nem item alterado durante a verificação.

Estado: implementado, validado localmente e na nuvem simulada, publicado e confirmado em produção. O leitor está restrito a Livros; Documentos conserva a visualização existente.

## Separação entre Livros e Documentos — 2026-12-04

A coleção **Documentos** filtra PDFs que não tenham o marcador reservado `Livro`. O painel de detalhes também é ocultado quando o item selecionado pertence a outra coleção, para não manter um livro aberto ao trocar para Documentos. A aba **Livros** continua classificando automaticamente os PDFs enviados por ela; PDFs comuns permanecem em Documentos e usam a prévia existente.

A mudança usa metadados existentes; não altera schema, API, armazenamento, permissões ou conteúdo. O suporte continua limitado ao upload de PDF; DOC/DOCX não foi adicionado.

Arquivos desta mudança: `frontend/src/mind/page.ts`, `frontend/tests/mind.spec.ts`, `frontend/tests/mind-cloud.spec.ts` e esta documentação.

Checkpoint: `checkpoint/2t-obsidian-before-documents-filter-20261204`, base `45bf1e36348274a2908c2239153632ad98c8b82e`.

Validações:

- `npm run build`, `VERCEL=1 npm run build` e `git diff --check`: passaram localmente.
- CI focado [47357138096](https://github.com/Matheus2t/hub-pessoal/actions/runs/47357138096), execução 726: passou, incluindo typecheck, build, smoke tests Chromium e verificações da Mente pública e do login/sincronização simulados.
- A comparação Playwright completa [47357137892](https://github.com/Matheus2t/hub-pessoal/actions/runs/47357137892) concluiu com sucesso: baseline e candidate tiveram 154 falhas existentes, sem falhas novas ou resolvidas.
- O Playwright local não chegou às asserções porque o Edge encerrou na inicialização; o Chromium não estava instalado e seu download falhou por resolução DNS.

Publicação e confirmação:

- PR [#311](https://github.com/Matheus2t/hub-pessoal/pull/311) mesclado em `main` no commit `b036bc38cca136990d539da12b580f11cc3b56b0`.
- Checkpoint anterior preservado em `checkpoint/2t-obsidian-before-documents-filter-20261204`.
- Deployment Vercel `dpl_J41Rva4zAKD1HDhri3SqJRBEoZgW`: **READY**, target `production`, no commit `b036bc3`; aliases incluem `matheus2t.com.br`.
- Verificação interativa em `https://matheus2t.com.br/#/mente`: Livros mostrou 2 itens; Documentos mostrou 2 itens e nenhum marcador `Livro`; nenhum leitor de livros estava ativo durante a consulta a Documentos. A verificação não abriu arquivos nem alterou o acervo.

Estado: implementado, CI focado aprovado, publicado e conferido no domínio de produção. O deploy foi manual; a configuração de deploy automático permanece desativada. Nenhum serviço ou integração removido foi reativado.
## Leitura de livros no celular — 2026-12-04

O leitor adapta a composição a telas estreitas: mostra uma página por vez para usar a largura disponível. O controle **Expandir leitura** fixa o leitor à tela do celular, respeitando as áreas seguras do aparelho; o mesmo controle ou a tecla Escape fecha a expansão. Toques no lado direito avançam uma página e no lado esquerdo voltam uma página. Setas na interface e teclado continuam disponíveis. No desktop, a dupla de páginas e a animação de livro permanecem.

O comportamento é somente de apresentação e navegação; a validação e a obtenção dos PDFs não mudam. Nenhum dado do acervo ou configuração de armazenamento é alterado.

Arquivos: `frontend/src/mind/book-reader.ts`, `frontend/tests/mind.spec.ts` e esta documentação.

Checkpoint desta etapa: `checkpoint/2t-obsidian-before-mobile-book-reader-20261204`, criado sobre `main` em `b3c766055277c169c137d78b0371d44a63a8cf47`.

Validações:

- `npm run build` e `git diff --check -- frontend/tests/mind.spec.ts docs/mind/architecture.md`: passaram localmente.
- CI focado [47373241366](https://github.com/Matheus2t/hub-pessoal/actions/runs/47373241366), execução 749: passou. O teste Playwright `leitor mobile expande em página única e vira páginas pelos lados da tela` passou no Chromium, junto com typecheck, build, smoke tests e validações da Mente.
- A comparação Playwright completa [47373241389](https://github.com/Matheus2t/hub-pessoal/actions/runs/47373241389) ainda está em execução; não é contabilizada como aprovada nesta etapa.

Publicação e confirmação:

- PR [#314](https://github.com/Matheus2t/hub-pessoal/pull/314) integrado em `main` no commit `c6eac2418afd158749ec388560e63d647346f20b`.
- Checkpoint preservado em `checkpoint/2t-obsidian-before-mobile-book-reader-20261204`, criado sobre `main` em `b3c766055277c169c137d78b0371d44a63a8cf47`.
- Deployment Vercel `dpl_BecomyudKsioUmiVkX8TTqy8n9WH`: **READY**, target `production`, no commit `c6eac24`; alias inclui `matheus2t.com.br`.
- Verificação no domínio de produção com viewport 390×820 confirmou que `/bundle.js` serve o controle de expansão, a regra mobile de 700 px, o tratamento de toque por coordenada e Escape. A interação com um PDF não foi exercitada no site: a visualização pública não apresentou ação para abrir um livro durante a checagem. Nenhum arquivo foi enviado nem dado alterado em produção. A interação completa está validada no Playwright do CI.

Estado: alteração implementada, teste mobile focado aprovado e deployment publicado. A comparação ampla de regressão permanece em execução. A verificação dinâmica do PDF em produção segue pendente até haver um livro selecionável na visualização pública.

## Re-publicação do leitor mobile após rollback reportado — 2026-12-04

A revisão do estado atual confirmou que `main` ainda contém a adaptação mobile do PR [#314](https://github.com/Matheus2t/hub-pessoal/pull/314). O deployment anterior associado ao domínio também apontava para esse código. Para garantir uma compilação atual servida em produção, foi feito um novo deployment explícito de `main`; nenhum arquivo da aplicação foi alterado nesta republicação.

Checkpoint antes da republicação: `checkpoint/2t-obsidian-mobile-reader-before-republish-20261204`, no commit `d55dc10e42faf9115cb9548b1117ed8af5310a1a`. Deployment anterior: `dpl_BecomyudKsioUmiVkX8TTqy8n9WH`.

Deployment atual: `dpl_7rgx2JtiJsXjXRz3wcuDG9yrd9kZ`, **READY** em `production`, commit `d55dc10`, alias `matheus2t.com.br`.

O CI focado [47373241366](https://github.com/Matheus2t/hub-pessoal/actions/runs/47373241366) aprovou o build e o teste Playwright de página única, expansão, toque à direita/esquerda e Escape. Após a republicação, `GET /bundle.js` no domínio confirmou os marcadores de expansão, breakpoint mobile, coordenada do toque e Escape. A visualização pública não apresentou ação para abrir um livro durante a conferência, então a interação com um PDF real em produção permanece **não confirmada**. Nenhum arquivo foi enviado ou dado alterado.

Estado atual: código mobile presente em `main`, teste mobile focado aprovado e novo deployment confirmado. A conferência visual do leitor aberto com PDF em produção continua pendente até haver um livro selecionável na sessão pública.

## Leitura maior em telas grandes — 2026-12-09

A partir de 1440 px de largura, o leitor pode ocupar até 1320 px e a área das páginas cresce até `min(78vh, 960px)`. Abaixo desse breakpoint, os limites atuais permanecem: a composição confortável de notebooks menores e o layout mobile não mudam. O canvas continua ajustando cada página à área disponível. Não houve mudança no PDF, no armazenamento, nos dados ou nas permissões.

Arquivos: `frontend/src/mind/book-reader.ts`, `frontend/styles/_mind.scss`, `frontend/tests/mind.spec.ts` e esta documentação.

Checkpoint: `checkpoint/2t-obsidian-before-large-book-reader-20261209`, sobre `main` no commit `acfd53af5fcc3a730a83d70943536e0f2b16b633`.

Validações:

- `npm run build` e `git diff --check` nos arquivos de código e teste passaram localmente.
- O Edge encerrou durante a inicialização do Playwright local, antes das asserções. O CI [48413334116](https://github.com/Matheus2t/hub-pessoal/actions/runs/48413334116) passou; a etapa `Validate homepage, Mente and closed public utility gates` executou `frontend/tests/mind.spec.ts`, incluindo o teste responsivo entre 1366×900 e 1920×1080.
- A comparação completa [48413334295](https://github.com/Matheus2t/hub-pessoal/actions/runs/48413334295) continuava em execução ao registrar esta etapa e não está contabilizada como aprovação.

Publicação e confirmação:

- PR [#316](https://github.com/Matheus2t/hub-pessoal/pull/316) integrado por squash em `main` no commit `ec7f5398c3324b22da37063cede18412bc85362f`.
- O checkpoint anterior permanece em `checkpoint/2t-obsidian-before-large-book-reader-20261209`.
- Deployment Vercel `dpl_D9vvaQkNXfEQCJBop1fzhGF1idB4`: **READY**, target `production`, código no commit `ec7f539`; o domínio `matheus2t.com.br` está associado ao deployment.
- `GET /`, `/styles.css`, `/bundle.js` e `/book-reader.js` no domínio responderam HTTP 200. A folha contém o limite de 1320 px e o módulo do leitor contém a altura ampliada para telas grandes.
- Na conferência interativa da produção em 1920×1080, um livro já publicado abriu e avançou da capa para as páginas 2–3 de 491, visíveis lado a lado e legíveis. Nenhum arquivo ou dado do acervo foi alterado.

Estado: mudança implementada, teste focado da Mente aprovado no CI, publicada e conferida com um livro em produção. A comparação completa de regressões permanece pendente.

## Manutenção e limites

- Projeto, banco, bucket e permissões não devem ser copiados de outro projeto Supabase.
- `docs/mind/public-read-admin-write.sql` registra a mudança já aplicada; não executar
  novamente manualmente em produção.
- `docs/mind/supabase-bootstrap.sql` foi desativado como script porque representava o
  modelo privado anterior e tornaria o bucket privado se executado.
- O advisory atual do Supabase também recomenda habilitar a proteção contra senhas vazadas
  no Auth. Essa configuração não foi alterada nesta revisão; verificar no painel antes de
  futuras mudanças de credencial administrativa.

## Redesign e publicação 2T Obsidian — 2026-12-02

A área usa o nome **2T Obsidian** e uma apresentação minimalista alinhada aos redesigns recentes do site. O título é visível e acessível; listas, busca, leitura, edição e controles foram ampliados para leitura confortável em telas grandes e pequenas. A rota, os IDs locais e o armazenamento publicados foram preservados.

Arquivos alterados nesta etapa:

- `frontend/src/mind/page.ts`, `frontend/styles/_mind.scss` e
  `frontend/src/catalog.ts`: identidade e apresentação.
- `frontend/src/components/app-shell.ts`: nome acessível do atalho no rodapé.
- `frontend/src/mind/cloud-auth.ts` e `frontend/src/mind/store.ts`: textos atualizados;
  IDs internos e armazenamento preservados.
- `frontend/tests/mind.spec.ts` e `frontend/tests/mind-cloud.spec.ts`: cobertura atualizada.

Validações:

- Build local TypeScript/SCSS após o rebase: passou.
- Playwright local da Mente: 8/8 passaram.
- Cloud simulada com API interceptada: 14/14 passaram.
- Build público sem cloud: 1/1 passou e bloqueou rascunhos locais.
- Comparação Playwright completa [46805142575](https://github.com/Matheus2t/hub-pessoal/actions/runs/46805142575): passou; baseline com 153 falhas, candidate com 152, zero novas falhas e uma resolvida.
- A validação estendida de calculadoras [46805142533](https://github.com/Matheus2t/hub-pessoal/actions/runs/46805142533) falhou em três casos reproduzidos na base sem esta mudança: `amortization saves interest and allows payment versus term`, `CLT shows annual provisions once and switches tax regime` e `finance chart polish keeps keyboard, period filters and negative-value axis`. Nenhum arquivo de calculadoras foi alterado.

Publicação e smoke real:

- PR [#294](https://github.com/Matheus2t/hub-pessoal/pull/294), commit de merge `aef6949d5b11de95c9f118b7723a218ae71a7c8c`.
- Deployment Vercel `dpl_AMAF81mve7P3zfboykWdEZbJoM3t`: **READY**, associado ao mesmo commit e ao domínio `matheus2t.com.br`.
- Em `https://matheus2t.com.br/#/mente`, o título e o acervo público carregaram. A prévia do PDF ficou visível com estado de documento aberto; o link externo usa nova aba com `noopener noreferrer`; o console do navegador registrou zero erros.
- Sem sessão, a ação de adicionar PDF abriu o login administrativo. O formulário foi cancelado sem envio, upload ou alteração de conteúdo.

O deploy automático permanece desativado; futuras publicações continuam explícitas. Não houve migration, alteração de RLS/Storage nem reintrodução de vídeos, serviços ou integrações removidos.
