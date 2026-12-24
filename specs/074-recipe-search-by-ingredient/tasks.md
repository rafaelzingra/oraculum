# Tasks: Recipe Search by Ingredient

**Input**: Documentos em `specs/074-recipe-search-by-ingredient/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/074-recipe-search-by-ingredient`, criada a partir da `spec/074-recipe-search-by-ingredient` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Busca (US1)

- [ ] T001 [US1] **API**: `q` em `RecipeController`, `RecipeService`, `RecipeMatcher.search` e `matchedIngredient` no DTO, com testes de backend ([Solutions, API](solutions.md#api)).
- [ ] T002 [US1] **Página**: serviço, tipo, `RecipesPage` (busca com espera e respostas antigas descartadas, caixa sempre visível, contagens sobre o resultado), cartão "Leva ..." e textos pt e en ([Solutions, Frontend](solutions.md#frontend) e [Textos](solutions.md#textos)).

## Phase 2: Fechamento

- [ ] T003 **Testes e gates**: Playwright e ajuste dos specs do Solutions (despensa vazia só com caixa e aviso, "leite", sem resultado, filtro junto, apagar volta, descarte de resposta antiga, cartão "Leva ..." em 360 px sem rolagem horizontal nem nome truncado, 360 e 1440 px nos dois temas e idiomas); paridade pt/en e `no-literal-text`; prints em 360 e 1440 px, nos dois temas (busca por "leite" e sem resultado); `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T002 antes de T003.
