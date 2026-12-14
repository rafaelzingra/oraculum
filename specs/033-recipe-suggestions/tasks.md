# Tasks: Recipe Suggestions

**Input**: Documentos em `specs/033-recipe-suggestions/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/033-recipe-suggestions`, criada a partir da `spec/033-recipe-suggestions` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID.

## Phase 1: User Story 1 - Receitas possíveis (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Catálogo e casamento**: `recipes/catalog.json` (cerca de 30 receitas), `RecipeCatalog` com validação na subida e `RecipeMatcher` ([Solutions, Decisões Técnicas](solutions.md#decisões-técnicas)). Testes unitários primeiro.
- [x] T002 [US1] **Endpoint** `GET /families/me/recipes/suggestions`: `RecipeService` sobre o `PantryService`, `RecipeController`, matcher `/families/me/recipes/suggestions` (authenticated) no `SecurityConfig` (como `/families/me/pantry`) e testes de integração, incluindo 200 autenticado e 403 sem sessão ([Solutions, Contrato](solutions.md#contrato-de-api)).
- [x] T003 [US1] **Tela e navegação**: `services/recipes.ts`, `types/recipes.ts`, `RecipesPage` com lista, selos, aviso e estados; item "Recipes" em `Layouts.tsx` e view em `App.tsx`. Playwright com mocks em `frontend/tests/recipe-suggestions.spec.ts`.

## Phase 2: User Story 2 - Filtros, busca e detalhe (Priority: P2)

- [x] T004 [US2] **Abas, busca e detalhe expansível** na `RecipesPage` ([Solutions, Frontend](solutions.md#frontend)). Testes Playwright.

## Phase 3: Fechamento

- [x] T005 **Celular e backend real**: sem rolagem horizontal e alvos de 44 px a 360 px; `recipe-suggestions-integration.spec.ts`; ausência de escrita; screenshots no PR.

## Dependências

T001 antes de T002; T002 antes de T003; T004 depois de T003. T005 por último. O status no Product Vision é atualizado pelo script, não por task.
