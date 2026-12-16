# Solutions: Feature 033 - Recipe Suggestions

**Feature Branch**: `spec/033-recipe-suggestions`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q9).

## Objetivo

Módulo `recipe` no backend (catálogo em arquivo, casamento puro, um endpoint de leitura) e `RecipesPage` no frontend. Sem tabela nem migration.

## Contrato de API

Exige autenticação e família (como as demais `/families/me/**`; o `SecurityConfig` ganha o matcher explícito `/families/me/recipes/suggestions` (authenticated), como foi feito para `/families/me/pantry`, sem o qual a rota cai no `denyAll`). Erros no padrão `{ "error": string, "code": string }`. Sem autenticação: 403; sem família: 409.

### `GET /families/me/recipes/suggestions`

Sem parâmetros (parâmetro de consulta: 400). 200, só receitas com pelo menos um ingrediente não básico disponível, já ordenadas (Grill Q6):

```json
[{ "id": "strogonoff-de-frango", "name": "Strogonoff de frango",
   "prepMinutes": 30, "difficulty": "easy | medium | hard", "servings": 4,
   "availableCount": 4, "missingCount": 1,
   "ingredients": [{ "name": "Frango", "quantity": "500 g", "basic": false, "available": true }],
   "steps": ["Tempere o frango..."] }]
```

`availableCount` e `missingCount` contam só ingredientes não básicos. Lista vazia é 200 `[]`; o frontend diferencia "sem produtos" de "sem receitas casadas" pelo `GET /pantry` já existente (vazio = sem produtos).

## Decisões Técnicas

### Catálogo (`backend/src/main/resources/recipes/catalog.json`)

Lista de receitas com `id` (kebab-case), `name`, `prepMinutes` (>0), `difficulty`, `servings`, `ingredients [{name, quantity, aliases[], basic}]` (aliases em minúsculas sem acento, obrigatórios para não básicos) e `steps[]`. `RecipeCatalog` carrega no startup e falha a subida com mensagem clara se houver id duplicado, campo vazio ou dificuldade inválida. Cerca de 30 receitas, texto próprio.

### Casamento (`RecipeMatcher`, classe pura)

Entrada: catálogo e lista de itens da despensa (`name`, `status`) da 026. Normaliza (minúsculas, sem acento, não alfanumérico vira espaço). Um ingrediente está disponível se algum produto com status `in_stock` ou `running_low` contém algum apelido como sequência de palavras inteiras. Básicos: `available=true`, fora das contagens. Descarta receita com `availableCount = 0`. Ordem: `missingCount` asc, `availableCount/(availableCount+missingCount)` desc (comparação por produto cruzado, inteiros), `name` asc.

`RecipeService` obtém a despensa pelo `PantryService` da 026 (mesma estimativa, sem consulta nova) e chama o matcher; `RecipeController` expõe o endpoint.

### Frontend

`services/recipes.ts` e `types/recipes.ts`. `RecipesPage`: carrega o endpoint (e o `GET /pantry` só quando a lista vem vazia, para a mensagem), mostra o aviso, busca, abas com contagens calculadas no cliente (All = total; With what I have = `missingCount=0`; Missing ingredients = `missingCount>0`; Quick = `prepMinutes<=30`), cartões (nome, tempo, dificuldade, selo "N missing"/"You have everything") e detalhe expansível (`aria-expanded`). Busca só por nome (`normalize(recipe.name).includes(needle)`, sem acento nem maiúsculas, como o backend); ingredientes não entram. Em `Layouts.tsx`, "Recipes" vira `<a href="#recipes">`; `App.tsx` renderiza a página (`key={family.id}`). Componentes de `Visual.tsx`; estilos em `App.css`.

## Validação

- **Backend unitário** (`RecipeMatcherTest`, `RecipeCatalogTest`, sem Spring): apelido como palavra inteira ("arroz" não casa "arrozal"), acento e maiúsculas, `running_low` conta, `out_of_stock` não, básico, descarte com zero disponível, ordenação e desempate, catálogo real válido e catálogo inválido recusado.
- **Backend integração** (Testcontainers como nas demais): GET com produtos e compras reais, isolamento entre famílias, 403 sem sessão, 409 sem família, 400 com parâmetro, `[]` sem produtos.
- **Playwright com mocks** (`recipe-suggestions.spec.ts`, 360 px): lista e selos, abas e contagens, busca, detalhe, estados vazio (dois tipos), filtro vazio, falha e sessão expirada, nenhuma requisição de escrita, sem rolagem horizontal, alvos de 44 px.
- **Playwright com backend real** (`recipe-suggestions-integration.spec.ts`): criar produtos e compras por API e conferir uma receita e seus faltantes.

## Alternativas

- **API externa, tabela de receitas, cálculo no navegador:** descartadas (Grill Q1 e Q2).

## Riscos Técnicos

- **Nomes não reconhecidos e despensa estimada:** Grill K1 e K2, com o aviso na tela.
- **Qualidade do catálogo:** revisada nos testes de catálogo (campos e aliases) e na revisão do PR.
