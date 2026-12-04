# Cotação do dólar no rodapé

## Objetivo

Exibir no rodapé a cotação comercial de referência do par USD/BRL, ao lado dos controles já existentes, sem criar uma nova área de navegação.

## Decisões

- A API FastAPI expõe `/api/currency/usd-brl` e consulta a AwesomeAPI no servidor.
- A resposta fica em cache por 60 segundos na API; o componente atualiza a cada 5 minutos.
- O frontend não bloqueia o restante do site se a fonte falhar: mostra `Dólar indisponível`.
- O valor exibido é o `bid` comercial e não representa PTAX, preço de liquidação ou recomendação financeira.

## Arquivos alterados

- `backend/app/currency.py`
- `backend/app/main.py`
- `frontend/src/components/dollar-quote.ts`
- `frontend/src/components/app-shell.ts`
- `frontend/styles/_polish.scss`

## Validação

Pendente nesta implementação: typecheck, build e testes automatizados.

## Publicação e rollback

Ainda não publicado. O rollback é a remoção do componente, da rota, do registro em `main.py` e dos estilos/documentação deste recurso.

## Limitações e próximos passos

- A fonte externa pode impor cache, limites ou indisponibilidade.
- Ainda não há indicador de variação intradiária nem escolha entre comercial e PTAX.
- Antes da publicação, validar o endpoint real, a responsividade em 320 px e o comportamento com a API indisponível.
