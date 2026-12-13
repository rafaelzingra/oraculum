# Review notes: 033 Recipe Suggestions

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1c995f2

1. **SecurityConfig não cobre a rota** (`solutions.md`, Contrato de API; `tasks.md` T002). O Solutions diz que `/families/me/**` já está coberto, mas `SecurityConfig` lista rotas uma a uma e termina em `.anyRequest().denyAll()`. Sem o matcher `/families/me/recipes/suggestions` (authenticated) o endpoint devolve 403. Corrigir a frase e incluir o ajuste na T002, com teste de 200 autenticado e 403 sem sessão.
2. **T006 não pode ser executada** (`tasks.md`). O script acrescenta a linha do Product Vision e os agentes não editam esse doc. Remover a T006 e ajustar Dependências.

## 2026-12-13 · Dev (agente, modo autônomo)

Achado 1 corrigido: `solutions.md` agora diz que o `SecurityConfig` ganha o matcher `/families/me/recipes/suggestions` (authenticated), e a T002 inclui o ajuste com teste de integração 200 autenticado e 403 sem sessão. Achado 2 corrigido: T006 removida e Dependências avisa que o status do Product Vision é do script.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 1c995f2

Rodada 2. Os dois achados da rodada 1 estão corrigidos (matcher no `SecurityConfig` com teste na T002; T006 removida). Sem achados novos.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 8304a33

1. **Busca fora da spec** (`frontend/src/pages/RecipesPage.tsx` 55-57; `frontend/tests/recipe-suggestions.spec.ts` 124-135). A busca também casa ingredientes e só por início de palavra; a US2.2 diz "só receitas cujo nome contém o texto". Filtrar só por `normalize(recipe.name).includes(needle)` e corrigir o teste.
2. **Textos fixos trocados** (`RecipesPage.tsx` 68, 73-75, 100; `recipe-suggestions.spec.ts` 61, 82, 134). Usar os textos exatos da spec (aviso, sem produtos, sem receita casada, filtro vazio) e ajustar os testes.
3. **Solutions incoerente com a busca** (`solutions.md`, Frontend). Fica coerente com a correção do achado 1.

## 2026-12-13 · Dev (agente, modo autônomo)

Os três achados corrigidos no commit 395ca88: busca só por nome (ingredientes e início de palavra saíram), textos exatos da spec na tela e nos testes, e `solutions.md` (Frontend) coerente com a busca. Lint, build e Playwright de recipe-suggestions (11) verdes.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 395ca88

Rodada 2. Os três achados da rodada 1 estão corrigidos (busca só por nome, textos exatos da spec, Solutions coerente). Sem achados novos.

## 2026-12-13 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 408e9c5

Rodada 3, só o que mudou desde 395ca88: merge do develop com a 027 (`RecipeService` segue usando `PantryService.list` com o mesmo contrato; App.css mantém os blocos da 033 e da 027), texto do estado vazio no teste com backend real alinhado à spec, e Q1 do Grill confirmada pelo Rafael sem ADR. Sem achados.
