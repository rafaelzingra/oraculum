# Solutions: Feature 074 - Recipe Search by Ingredient

**Feature Branch**: `spec/074-recipe-search-by-ingredient`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Backend (parâmetro opcional e um campo novo na resposta) e frontend (página, serviço, textos). Sem banco, migration, dependência ou serviço novo. Sem `q`, o contrato e o comportamento são os de hoje.

## API

`GET /families/me/recipes/suggestions?q=<texto>` (mesma rota, mesma autenticação e isolamento por família).

- `q` ausente ou que normaliza para vazio: igual a hoje (só receitas com ao menos um ingrediente disponível, mesma ordem). Qualquer outro parâmetro continua `400 recipe.invalid`; `q` com mais de 80 caracteres também (`400`, `MUTATION_REJECTED`).
- `q` com texto: busca no catálogo inteiro (inclusive receitas com 0 ingredientes disponíveis). Resposta `200`: lista de `SuggestionResponse`, com o campo novo `matchedIngredient` (string ou `null`).
- Sem `q`, `matchedIngredient` vem `null`.

Campo novo em `SuggestionResponse`: `String matchedIngredient`. Os demais campos (`availableCount`, `missingCount`, `ingredients[].available`) seguem a regra de hoje, calculados contra a despensa.

Regra de busca (`RecipeMatcher.search`, classe pura, mesma `normalize` de hoje):

1. Dividir `q` normalizado em palavras (por espaço).
2. Uma palavra casa num texto se alguma palavra do texto normalizado começa com ela (`(" " + texto).contains(" " + palavra)`).
3. Receita entra se toda palavra casa no nome da receita ou no nome de algum ingrediente (básico ou não), sem usar aliases nem o modo de preparo.
4. Grupo "nome": todas as palavras casam no nome. Grupo "ingrediente": os demais. `matchedIngredient` = nome do primeiro ingrediente, na ordem do catálogo, que casa alguma palavra que o nome não cobre; só no grupo "ingrediente".
5. Ordem: grupo nome, depois grupo ingrediente; dentro de cada, a ordem de hoje (`missingCount`, proporção de disponíveis, nome). Cada receita aparece uma vez.

`RecipeService.suggestions(userId, q)` chama `match` (sem `q`) ou `search` (com `q`). A despensa vazia não impede a busca.

Erros: os de hoje, mais o `400` de `q` longa.

## Frontend

- `listRecipeSuggestions(q?: string)` adiciona `?q=` codificado quando há texto; o validador aceita `matchedIngredient` string ou ausente/nula. Tipo `RecipeSuggestion.matchedIngredient?: string | null`.
- `RecipesPage`: guarda `suggestions` (carga inicial) e `results` (busca). Com a busca vazia (após normalizar), usa `suggestions`; com texto, espera 300 ms sem digitar, chama a API e usa `results`; contador de requisição descarta respostas antigas; durante a chamada mantém a lista anterior. Filtros, contagens, "Mostrando", paginação (`${tab}|${query}`) e janela operam sobre a lista ativa. A busca local por nome sai (a normalização duplicada também).
- A caixa aparece sempre que a carga inicial não deu erro (Q5), com `maxLength={80}`; o aviso de despensa vazia ou sem combinação aparece abaixo dela só com a busca vazia e sem sugestões.
- Cartão: com `matchedIngredient`, mostra `recipes.found_in` na linha de baixo, antes do selo do que falta, e inclui no `aria-label` (`recipes.card_aria_found`: o de hoje mais ", {found}").
- Erro da busca: `Message` de erro; apagar o texto limpa o erro e volta às sugestões.

## Textos

Em `i18n/{pt,en}/recipes.ts`, com paridade: `recipes.search` passa a "Buscar receita ou ingrediente" / "Search recipe or ingredient"; novos `recipes.found_in` ("Leva {ingredient}" / "Has {ingredient}") e `recipes.card_aria_found`. Nenhum literal no código. A chave de mensagem do backend `recipe.invalid` já existe em pt e en.

## Testes

- Backend (`RecipeMatcherTest`, `RecipeIntegrationTest`): "leite" acha as 10 receitas com despensa vazia, sem repetição, nome antes de ingrediente, `matchedIngredient` só no segundo grupo; acento e maiúscula ("LEITÊ"); começo de palavra ("lei" sim, "ovo" não casa "novo"); duas palavras ("arroz leite"); ingrediente básico ("sal"); sem `q` ou `q=" "` igual a hoje; `q` com 81 caracteres e outro parâmetro dão `400`; isolamento entre famílias; paridade de mensagens.
- Playwright (`recipe-suggestions*.spec.ts`, ajustado sem enfraquecer): buscar "leite" mostra "Leva creme de leite"; despensa vazia com caixa visível e busca que acha; busca sem resultado; filtro junto com busca e contagens acompanhando; apagar volta às sugestões; resposta antiga descartada; 360 e 1440 px, dois temas e idiomas, sem rolagem horizontal.
- `tsc`, lint, paridade pt/en e `no-literal-text`.
